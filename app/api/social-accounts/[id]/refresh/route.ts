import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getValidAccountToken } from "@/lib/oauth/account-token";
import { OAUTH_PROVIDERS } from "@/lib/oauth/providers";
import { toOAuthPlatformKey } from "@/lib/oauth/account-token";

/**
 * POST /api/social-accounts/[id]/refresh
 * Refreshes an OAuth 2.0 access token using the stored encrypted refresh token.
 */
export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const accountId = Number(id);
    if (!id || Number.isNaN(accountId)) {
      return NextResponse.json({ error: "Invalid account ID." }, { status: 400 });
    }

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

    const platformKey = toOAuthPlatformKey(account.platform);
    if (!platformKey || !OAUTH_PROVIDERS[platformKey].supportsRefresh) {
      return NextResponse.json(
        { error: `${account.platform} does not support token refresh. Please reconnect via OAuth.` },
        { status: 400 }
      );
    }

    const result = await getValidAccountToken(
      accountId,
      session.role === "ADMIN" ? undefined : session.userId
    );

    if (!result.ok) {
      return NextResponse.json({ error: result.error, expired: result.expired }, { status: 400 });
    }

    const updated = await prisma.socialAccount.findUnique({
      where: { id: accountId },
      include: {
        credential: {
          select: { tokenExpiresAt: true, scope: true, updatedAt: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      tokenExpiresAt: updated?.credential?.tokenExpiresAt ?? null,
      scope: updated?.credential?.scope ?? null,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to refresh token.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
