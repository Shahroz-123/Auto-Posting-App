import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { decryptToken } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import {
  OAUTH_PROVIDERS,
  getProviderCredentials,
  revokePlatformToken,
} from "@/lib/oauth/providers";
import { toOAuthPlatformKey } from "@/lib/oauth/account-token";

/**
 * GET /api/social-accounts
 * Returns the authenticated user's connected social accounts (NEVER exposing tokens)
 * along with OAuth provider configuration metadata.
 */
export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const companyIdParam = searchParams.get("companyId");
    const companyId =
      companyIdParam && !Number.isNaN(Number(companyIdParam))
        ? Number(companyIdParam)
        : undefined;

    const accounts = await prisma.socialAccount.findMany({
      where: {
        userId: session.userId,
        ...(companyId !== undefined ? { companyId } : {}),
      },
      select: {
        id: true,
        userId: true,
        companyId: true,
        platform: true,
        platformAccountId: true,
        accountName: true,
        avatarUrl: true,
        profileUrl: true,
        connected: true,
        createdAt: true,
        updatedAt: true,
        company: {
          select: { id: true, name: true, initials: true },
        },
        credential: {
          select: {
            tokenExpiresAt: true,
            scope: true,
            refreshToken: true,
            updatedAt: true,
          },
        },
      },
      orderBy: [{ platform: "asc" }, { createdAt: "desc" }],
    });

    const safeAccounts = accounts.map((acc) => {
      const expiresAt = acc.credential?.tokenExpiresAt ?? null;
      const isExpired = expiresAt !== null && expiresAt.getTime() <= Date.now();
      const isExpiringSoon =
        expiresAt !== null &&
        !isExpired &&
        expiresAt.getTime() <= Date.now() + 24 * 60 * 60 * 1000;

      return {
        id: acc.id,
        userId: acc.userId,
        companyId: acc.companyId,
        platform: acc.platform,
        platformAccountId: acc.platformAccountId,
        accountName: acc.accountName,
        avatarUrl: acc.avatarUrl,
        profileUrl: acc.profileUrl,
        connected: acc.connected,
        createdAt: acc.createdAt,
        updatedAt: acc.updatedAt,
        company: acc.company,
        tokenExpiresAt: expiresAt,
        scope: acc.credential?.scope ?? null,
        hasRefreshToken: Boolean(acc.credential?.refreshToken),
        isExpired,
        isExpiringSoon,
      };
    });

    const providers = Object.values(OAUTH_PROVIDERS).map((p) => ({
      key: p.key,
      enumName: p.enumName,
      displayName: p.displayName,
      scopes: p.scopes,
      usesPKCE: p.usesPKCE,
      supportsRefresh: p.supportsRefresh,
      supportsRevoke: p.supportsRevoke,
      portalName: p.portalName,
      approvalNote: p.approvalNote,
      configured: Boolean(getProviderCredentials(p.key)),
    }));

    return NextResponse.json({
      accounts: safeAccounts,
      providers,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to load social accounts.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

/**
 * DELETE /api/social-accounts?id=<accountId>
 * Disconnects an account, revokes OAuth token where supported, and removes stored credentials.
 */
export async function DELETE(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const idParam = searchParams.get("id");
    const hardDelete = searchParams.get("hard") === "true";

    if (!idParam || Number.isNaN(Number(idParam))) {
      return NextResponse.json({ error: "Valid account id is required." }, { status: 400 });
    }

    const accountId = Number(idParam);
    const account = await prisma.socialAccount.findUnique({
      where: { id: accountId },
      include: { credential: true },
    });

    if (!account) {
      return NextResponse.json({ error: "Social account not found." }, { status: 404 });
    }

    if (account.userId !== session.userId && session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Best-effort token revocation on the official platform
    const platformKey = toOAuthPlatformKey(account.platform);
    if (platformKey && account.credential?.accessToken) {
      try {
        const plainToken = decryptToken(account.credential.accessToken);
        await revokePlatformToken(platformKey, plainToken);
      } catch (revokeErr) {
        console.warn(`[social-accounts DELETE] Token revoke warning:`, revokeErr);
      }
    }

    // Invalidate/remove stored OAuth tokens
    if (account.credential) {
      await prisma.oAuthCredential.delete({
        where: { id: account.credential.id },
      });
    }

    if (hardDelete) {
      await prisma.socialAccount.delete({ where: { id: accountId } });
      return NextResponse.json({
        success: true,
        message: "Social account removed and tokens invalidated.",
      });
    }

    await prisma.socialAccount.update({
      where: { id: accountId },
      data: { connected: false },
    });

    return NextResponse.json({
      success: true,
      message: "Social account disconnected and tokens invalidated.",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to disconnect account.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
