import { NextRequest, NextResponse } from "next/server";
import { SocialPlatform } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { encryptToken } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import {
  OAUTH_PROVIDERS,
  exchangeCodeForToken,
  fetchPlatformProfile,
  getRedirectUri,
  isSupportedOAuthPlatform,
} from "@/lib/oauth/providers";
import {
  clearOAuthStateCookieHeader,
  readAndValidateOAuthState,
} from "@/lib/oauth/state";

function redirectWithStatus(
  origin: string,
  params: Record<string, string>
): NextResponse {
  const url = new URL("/social-accounts", origin);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  return NextResponse.redirect(url, {
    headers: {
      "Set-Cookie": clearOAuthStateCookieHeader(),
    },
  });
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ platform: string }> }
) {
  const origin = req.nextUrl.origin;
  const { platform: rawPlatform } = await context.params;
  const platform = rawPlatform.toLowerCase();

  if (!isSupportedOAuthPlatform(platform)) {
    return redirectWithStatus(origin, {
      error: `Unsupported OAuth platform: ${rawPlatform}`,
    });
  }

  const meta = OAUTH_PROVIDERS[platform];
  const sp = req.nextUrl.searchParams;

  // Handle provider-side OAuth denial or error
  const oauthError = sp.get("error");
  if (oauthError) {
    const desc = sp.get("error_description") || sp.get("error_reason") || oauthError;
    return redirectWithStatus(origin, {
      error: `${meta.displayName} authorization failed: ${desc}`,
    });
  }

  const code = sp.get("code");
  const state = sp.get("state");

  if (!code || !state) {
    return redirectWithStatus(origin, {
      error: `${meta.displayName} callback is missing authorization code or state.`,
    });
  }

  // Validate CSRF state + PKCE cookie
  const statePayload = await readAndValidateOAuthState(state, platform);
  if (!statePayload) {
    return redirectWithStatus(origin, {
      error: "Invalid or expired OAuth state (CSRF validation failed). Please try connecting again.",
    });
  }

  // Verify authenticated user matches the user who initiated OAuth
  const session = await getSession();
  if (!session || session.userId !== statePayload.userId) {
    return redirectWithStatus(origin, {
      error: "Session mismatch during OAuth callback. Please sign in and try again.",
    });
  }

  try {
    const redirectUri = getRedirectUri(platform, origin);

    // 1. Exchange authorization code for access + refresh tokens
    const tokenResult = await exchangeCodeForToken({
      platform,
      code,
      redirectUri,
      codeVerifier: statePayload.codeVerifier,
    });

    // 2. Fetch authorized account profile from official platform API
    const profile = await fetchPlatformProfile(platform, tokenResult.accessToken);
    const effectiveAccessToken = profile.overrideAccessToken || tokenResult.accessToken;

    // 3. Encrypt sensitive tokens before storing in PostgreSQL
    const encryptedAccessToken = encryptToken(effectiveAccessToken);
    const encryptedRefreshToken = tokenResult.refreshToken
      ? encryptToken(tokenResult.refreshToken)
      : null;

    const tokenExpiresAt = tokenResult.expiresIn
      ? new Date(Date.now() + tokenResult.expiresIn * 1000)
      : null;

    const grantedScope = tokenResult.scope || meta.scopes.join(" ");
    const platformEnum = meta.enumName as SocialPlatform;

    // 4. Upsert SocialAccount + OAuthCredential scoped to userId + platformAccountId
    //    (Allows connecting multiple distinct accounts per platform)
    const existing = await prisma.socialAccount.findFirst({
      where: {
        userId: session.userId,
        platform: platformEnum,
        platformAccountId: profile.platformAccountId,
      },
      include: { credential: true },
    });

    if (existing) {
      await prisma.socialAccount.update({
        where: { id: existing.id },
        data: {
          accountName: profile.accountName,
          avatarUrl: profile.avatarUrl ?? existing.avatarUrl,
          profileUrl: profile.profileUrl ?? existing.profileUrl,
          companyId: statePayload.companyId ?? existing.companyId,
          connected: true,
        },
      });

      if (existing.credential) {
        await prisma.oAuthCredential.update({
          where: { id: existing.credential.id },
          data: {
            accessToken: encryptedAccessToken,
            refreshToken: encryptedRefreshToken ?? existing.credential.refreshToken,
            tokenExpiresAt,
            scope: grantedScope,
            companyId: statePayload.companyId ?? existing.credential.companyId,
          },
        });
      } else {
        await prisma.oAuthCredential.create({
          data: {
            userId: session.userId,
            companyId: statePayload.companyId ?? existing.companyId,
            socialAccountId: existing.id,
            platform: platformEnum,
            accessToken: encryptedAccessToken,
            refreshToken: encryptedRefreshToken,
            tokenExpiresAt,
            scope: grantedScope,
          },
        });
      }
    } else {
      await prisma.socialAccount.create({
        data: {
          userId: session.userId,
          companyId: statePayload.companyId ?? null,
          platform: platformEnum,
          platformAccountId: profile.platformAccountId,
          accountName: profile.accountName,
          avatarUrl: profile.avatarUrl ?? null,
          profileUrl: profile.profileUrl ?? null,
          connected: true,
          credential: {
            create: {
              userId: session.userId,
              companyId: statePayload.companyId ?? null,
              platform: platformEnum,
              accessToken: encryptedAccessToken,
              refreshToken: encryptedRefreshToken,
              tokenExpiresAt,
              scope: grantedScope,
            },
          },
        },
      });
    }

    return redirectWithStatus(origin, {
      connected: platform,
      account: profile.accountName,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "OAuth connection failed.";
    console.error(`[oauth/${platform}/callback]`, err);
    return redirectWithStatus(origin, {
      error: `${meta.displayName} connection failed: ${msg}`,
    });
  }
}
