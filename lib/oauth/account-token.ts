import { SocialPlatform } from "@prisma/client";
import { decryptToken, encryptToken } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { OAUTH_PROVIDERS, refreshPlatformToken } from "./providers";
import { OAuthPlatformKey } from "./types";

const PLATFORM_ENUM_TO_KEY: Partial<Record<SocialPlatform, OAuthPlatformKey>> = {
  FACEBOOK: "facebook",
  INSTAGRAM: "instagram",
  LINKEDIN: "linkedin",
  YOUTUBE: "youtube",
  TIKTOK: "tiktok",
  X: "x",
};

export function toOAuthPlatformKey(platform: SocialPlatform): OAuthPlatformKey | null {
  return PLATFORM_ENUM_TO_KEY[platform] ?? null;
}

export type ValidTokenResult =
  | {
      ok: true;
      accessToken: string;
      platformKey: OAuthPlatformKey;
      platformAccountId: string | null;
      accountName: string;
    }
  | {
      ok: false;
      error: string;
      expired?: boolean;
    };

/**
 * Retrieves a decrypted, valid access token for a connected SocialAccount.
 * Automatically refreshes the token if expired and a refresh token is available.
 */
export async function getValidAccountToken(
  socialAccountId: number,
  expectedUserId?: number
): Promise<ValidTokenResult> {
  const account = await prisma.socialAccount.findUnique({
    where: { id: socialAccountId },
    include: { credential: true },
  });

  if (!account) {
    return { ok: false, error: "Social account not found." };
  }

  if (expectedUserId !== undefined && account.userId !== expectedUserId) {
    return { ok: false, error: "Forbidden: You do not own this social account." };
  }

  if (!account.connected) {
    return {
      ok: false,
      error: `${account.platform} account (${account.accountName}) is disconnected. Please reconnect it.`,
    };
  }

  if (!account.credential?.accessToken) {
    return {
      ok: false,
      error: `No OAuth credentials stored for ${account.platform} (${account.accountName}). Please reconnect.`,
    };
  }

  const platformKey = toOAuthPlatformKey(account.platform);
  if (!platformKey) {
    return {
      ok: false,
      error: `Platform ${account.platform} does not support OAuth 2.0 publishing.`,
    };
  }

  const meta = OAUTH_PROVIDERS[platformKey];
  const expiresAt = account.credential.tokenExpiresAt;
  const isExpiredOrExpiring =
    expiresAt !== null && expiresAt.getTime() <= Date.now() + 60_000;

  if (!isExpiredOrExpiring) {
    return {
      ok: true,
      accessToken: decryptToken(account.credential.accessToken),
      platformKey,
      platformAccountId: account.platformAccountId,
      accountName: account.accountName,
    };
  }

  // Token is expired or expiring soon — attempt refresh if supported
  if (!meta.supportsRefresh || !account.credential.refreshToken) {
    return {
      ok: false,
      expired: true,
      error: `${meta.displayName} access token for "${account.accountName}" has expired. Please reconnect your account.`,
    };
  }

  try {
    const plainRefresh = decryptToken(account.credential.refreshToken);
    const refreshed = await refreshPlatformToken(platformKey, plainRefresh);

    const newExpiresAt = refreshed.expiresIn
      ? new Date(Date.now() + refreshed.expiresIn * 1000)
      : null;

    await prisma.oAuthCredential.update({
      where: { id: account.credential.id },
      data: {
        accessToken: encryptToken(refreshed.accessToken),
        refreshToken: refreshed.refreshToken
          ? encryptToken(refreshed.refreshToken)
          : account.credential.refreshToken,
        tokenExpiresAt: newExpiresAt,
        scope: refreshed.scope ?? account.credential.scope,
      },
    });

    return {
      ok: true,
      accessToken: refreshed.accessToken,
      platformKey,
      platformAccountId: account.platformAccountId,
      accountName: account.accountName,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Token refresh failed.";
    return {
      ok: false,
      expired: true,
      error: `${meta.displayName} token refresh failed (${msg}). Please reconnect "${account.accountName}".`,
    };
  }
}
