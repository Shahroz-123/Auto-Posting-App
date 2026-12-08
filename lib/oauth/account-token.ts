import { SocialPlatform } from "@prisma/client";
import { decryptToken, encryptToken } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { OAUTH_PROVIDERS, refreshPlatformToken } from "./providers";
import { OAuthPlatformKey, PublishPlatformKey } from "./types";

const PLATFORM_ENUM_TO_KEY: Partial<Record<SocialPlatform, PublishPlatformKey>> = {
  FACEBOOK: "facebook",
  INSTAGRAM: "instagram",
  LINKEDIN: "linkedin",
  YOUTUBE: "youtube",
  TIKTOK: "tiktok",
  X: "x",
  WHATSAPP: "whatsapp",
};

export function toOAuthPlatformKey(platform: SocialPlatform): OAuthPlatformKey | null {
  const key = PLATFORM_ENUM_TO_KEY[platform];
  return key && key !== "whatsapp" ? key : null;
}

export function toPublishPlatformKey(platform: SocialPlatform): PublishPlatformKey | null {
  return PLATFORM_ENUM_TO_KEY[platform] ?? null;
}

export type ValidTokenResult =
  | {
      ok: true;
      accessToken: string;
      platformKey: PublishPlatformKey;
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
    if (account.platform === "WHATSAPP" && process.env.WHATSAPP_ACCESS_TOKEN) {
      return {
        ok: true,
        accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
        platformKey: "whatsapp",
        platformAccountId:
          account.platformAccountId || process.env.WHATSAPP_PHONE_NUMBER_ID || null,
        accountName: account.accountName,
      };
    }
    return {
      ok: false,
      error: `No OAuth credentials stored for ${account.platform} (${account.accountName}). Please reconnect.`,
    };
  }

  const publishKey = toPublishPlatformKey(account.platform);
  if (!publishKey) {
    return {
      ok: false,
      error: `Platform ${account.platform} does not support automated publishing.`,
    };
  }

  if (publishKey === "whatsapp") {
    return {
      ok: true,
      accessToken: decryptToken(account.credential.accessToken),
      platformKey: "whatsapp",
      platformAccountId:
        account.platformAccountId || process.env.WHATSAPP_PHONE_NUMBER_ID || null,
      accountName: account.accountName,
    };
  }

  const platformKey = publishKey;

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
