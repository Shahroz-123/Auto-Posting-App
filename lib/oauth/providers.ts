/**
 * Modular OAuth 2.0 Provider Registry for:
 * Facebook, Instagram, LinkedIn, YouTube (Google), TikTok, and X (Twitter).
 *
 * Uses official platform OAuth 2.0 endpoints only. Credentials are read exclusively
 * from environment variables.
 */

import {
  OAuthPlatformKey,
  OAuthProfileResult,
  OAuthProviderMeta,
  OAuthTokenResult,
} from "./types";

export const OAUTH_PROVIDERS: Record<OAuthPlatformKey, OAuthProviderMeta> = {
  facebook: {
    key: "facebook",
    enumName: "FACEBOOK",
    displayName: "Facebook",
    scopes: ["pages_show_list", "pages_read_engagement", "pages_manage_posts", "public_profile"],
    usesPKCE: false,
    supportsRefresh: false,
    supportsRevoke: true,
    portalName: "Meta for Developers",
    approvalNote: "Requires Meta App Review for pages_manage_posts in Live mode.",
  },
  instagram: {
    key: "instagram",
    enumName: "INSTAGRAM",
    displayName: "Instagram",
    scopes: ["instagram_basic", "instagram_content_publish", "pages_show_list"],
    usesPKCE: false,
    supportsRefresh: false,
    supportsRevoke: true,
    portalName: "Meta for Developers (Instagram Graph API)",
    approvalNote: "Requires Instagram Business/Creator account linked to a Facebook Page & Meta App Review.",
  },
  linkedin: {
    key: "linkedin",
    enumName: "LINKEDIN",
    displayName: "LinkedIn",
    scopes: ["openid", "profile", "email", "w_member_social"],
    usesPKCE: false,
    supportsRefresh: true,
    supportsRevoke: false,
    portalName: "LinkedIn Developer Portal",
    approvalNote: "Requires 'Share on LinkedIn' & 'Sign In with LinkedIn using OpenID Connect' products enabled.",
  },
  youtube: {
    key: "youtube",
    enumName: "YOUTUBE",
    displayName: "YouTube",
    scopes: [
      "https://www.googleapis.com/auth/youtube.readonly",
      "https://www.googleapis.com/auth/youtube.upload",
    ],
    usesPKCE: false,
    supportsRefresh: true,
    supportsRevoke: true,
    portalName: "Google Cloud Console",
    approvalNote: "Requires YouTube Data API v3 enabled and Google OAuth verification for public publishing.",
  },
  tiktok: {
    key: "tiktok",
    enumName: "TIKTOK",
    displayName: "TikTok",
    scopes: ["user.info.basic", "video.publish"],
    usesPKCE: true,
    supportsRefresh: true,
    supportsRevoke: true,
    portalName: "TikTok for Developers",
    approvalNote: "Requires TikTok Login Kit & Content Posting API approval.",
  },
  x: {
    key: "x",
    enumName: "X",
    displayName: "X (Twitter)",
    scopes: ["tweet.read", "tweet.write", "users.read", "offline.access"],
    usesPKCE: true,
    supportsRefresh: true,
    supportsRevoke: true,
    portalName: "X Developer Portal",
    approvalNote: "Requires OAuth 2.0 User Context with Read and Write permissions enabled.",
  },
};

export function isSupportedOAuthPlatform(value: string): value is OAuthPlatformKey {
  return value in OAUTH_PROVIDERS;
}

export function getProviderCredentials(platform: OAuthPlatformKey): {
  clientId: string;
  clientSecret: string;
} | null {
  let clientId = "";
  let clientSecret = "";

  switch (platform) {
    case "facebook":
      clientId = process.env.FACEBOOK_APP_ID ?? "";
      clientSecret = process.env.FACEBOOK_APP_SECRET ?? "";
      break;
    case "instagram":
      clientId = process.env.INSTAGRAM_APP_ID || process.env.FACEBOOK_APP_ID || "";
      clientSecret = process.env.INSTAGRAM_APP_SECRET || process.env.FACEBOOK_APP_SECRET || "";
      break;
    case "linkedin":
      clientId = process.env.LINKEDIN_CLIENT_ID ?? "";
      clientSecret = process.env.LINKEDIN_CLIENT_SECRET ?? "";
      break;
    case "youtube":
      clientId = process.env.GOOGLE_CLIENT_ID ?? "";
      clientSecret = process.env.GOOGLE_CLIENT_SECRET ?? "";
      break;
    case "tiktok":
      clientId = process.env.TIKTOK_CLIENT_KEY ?? "";
      clientSecret = process.env.TIKTOK_CLIENT_SECRET ?? "";
      break;
    case "x":
      clientId = process.env.X_CLIENT_ID ?? "";
      clientSecret = process.env.X_CLIENT_SECRET ?? "";
      break;
  }

  if (!clientId.trim() || !clientSecret.trim()) {
    return null;
  }

  return { clientId: clientId.trim(), clientSecret: clientSecret.trim() };
}

export function getRedirectUri(platform: OAuthPlatformKey, origin?: string): string {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || origin || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
  return `${baseUrl}/api/oauth/${platform}/callback`;
}

/** Build official OAuth 2.0 authorization URL */
export function buildAuthorizationUrl(params: {
  platform: OAuthPlatformKey;
  state: string;
  redirectUri: string;
  codeChallenge?: string;
}): string {
  const creds = getProviderCredentials(params.platform);
  if (!creds) {
    throw new Error(`Missing OAuth credentials for ${params.platform}`);
  }

  const meta = OAUTH_PROVIDERS[params.platform];
  const url = new URL(
    params.platform === "facebook" || params.platform === "instagram"
      ? "https://www.facebook.com/v21.0/dialog/oauth"
      : params.platform === "linkedin"
      ? "https://www.linkedin.com/oauth/v2/authorization"
      : params.platform === "youtube"
      ? "https://accounts.google.com/o/oauth2/v2/auth"
      : params.platform === "tiktok"
      ? "https://www.tiktok.com/v2/auth/authorize/"
      : "https://twitter.com/i/oauth2/authorize"
  );

  if (params.platform === "tiktok") {
    url.searchParams.set("client_key", creds.clientId);
    url.searchParams.set("scope", meta.scopes.join(","));
  } else {
    url.searchParams.set("client_id", creds.clientId);
    url.searchParams.set(
      "scope",
      params.platform === "facebook" || params.platform === "instagram"
        ? meta.scopes.join(",")
        : meta.scopes.join(" ")
    );
  }

  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("state", params.state);

  if (params.platform === "youtube") {
    url.searchParams.set("access_type", "offline");
    url.searchParams.set("prompt", "consent");
    url.searchParams.set("include_granted_scopes", "true");
  }

  if (meta.usesPKCE && params.codeChallenge) {
    url.searchParams.set("code_challenge", params.codeChallenge);
    url.searchParams.set("code_challenge_method", "S256");
  }

  return url.toString();
}

/** Exchange authorization code for access + refresh tokens */
export async function exchangeCodeForToken(params: {
  platform: OAuthPlatformKey;
  code: string;
  redirectUri: string;
  codeVerifier?: string;
}): Promise<OAuthTokenResult> {
  const creds = getProviderCredentials(params.platform);
  if (!creds) {
    throw new Error(`Missing OAuth credentials for ${params.platform}`);
  }

  let res: Response;

  if (params.platform === "facebook" || params.platform === "instagram") {
    const tokenUrl = new URL("https://graph.facebook.com/v21.0/oauth/access_token");
    tokenUrl.searchParams.set("client_id", creds.clientId);
    tokenUrl.searchParams.set("client_secret", creds.clientSecret);
    tokenUrl.searchParams.set("redirect_uri", params.redirectUri);
    tokenUrl.searchParams.set("code", params.code);
    res = await fetch(tokenUrl.toString(), { method: "GET" });
  } else if (params.platform === "x") {
    const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString("base64");
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      code: params.code,
      redirect_uri: params.redirectUri,
      code_verifier: params.codeVerifier || "",
    });
    res = await fetch("https://api.twitter.com/2/oauth2/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${basic}`,
      },
      body: body.toString(),
    });
  } else if (params.platform === "tiktok") {
    const body = new URLSearchParams({
      client_key: creds.clientId,
      client_secret: creds.clientSecret,
      code: params.code,
      grant_type: "authorization_code",
      redirect_uri: params.redirectUri,
      code_verifier: params.codeVerifier || "",
    });
    res = await fetch("https://open.tiktokapis.com/v2/oauth/token/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
  } else {
    const endpoint =
      params.platform === "linkedin"
        ? "https://www.linkedin.com/oauth/v2/accessToken"
        : "https://oauth2.googleapis.com/token";

    const body = new URLSearchParams({
      grant_type: "authorization_code",
      code: params.code,
      redirect_uri: params.redirectUri,
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
    });
    res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    throw new Error(
      data.error_description || data.error?.message || data.error || `Token exchange failed (${res.status})`
    );
  }

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || null,
    expiresIn: typeof data.expires_in === "number" ? data.expires_in : null,
    scope: data.scope || OAUTH_PROVIDERS[params.platform].scopes.join(" "),
  };
}

/** Retrieve official account profile from platform API */
export async function fetchPlatformProfile(
  platform: OAuthPlatformKey,
  accessToken: string
): Promise<OAuthProfileResult> {
  switch (platform) {
    case "facebook": {
      const pagesRes = await fetch(
        `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,picture{url}&access_token=${encodeURIComponent(
          accessToken
        )}`
      );
      const pagesJson = await pagesRes.json().catch(() => ({}));
      const firstPage = Array.isArray(pagesJson.data) ? pagesJson.data[0] : null;
      if (firstPage) {
        return {
          platformAccountId: String(firstPage.id),
          accountName: firstPage.name,
          avatarUrl: firstPage.picture?.data?.url || null,
          profileUrl: `https://facebook.com/${firstPage.id}`,
          overrideAccessToken: firstPage.access_token || null,
        };
      }

      const meRes = await fetch(
        `https://graph.facebook.com/v21.0/me?fields=id,name,picture{url}&access_token=${encodeURIComponent(
          accessToken
        )}`
      );
      const meJson = await meRes.json().catch(() => ({}));
      if (!meRes.ok || meJson.error) {
        throw new Error(meJson.error?.message || "Failed to fetch Facebook profile");
      }
      return {
        platformAccountId: String(meJson.id),
        accountName: meJson.name,
        avatarUrl: meJson.picture?.data?.url || null,
        profileUrl: `https://facebook.com/${meJson.id}`,
      };
    }

    case "instagram": {
      const res = await fetch(
        `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,instagram_business_account{id,username,profile_picture_url}&access_token=${encodeURIComponent(
          accessToken
        )}`
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) {
        throw new Error(json.error?.message || "Failed to fetch Instagram Business account");
      }
      const pageWithIg = (json.data || []).find((p: any) => p.instagram_business_account);
      if (!pageWithIg?.instagram_business_account) {
        throw new Error(
          "No Instagram Business Account linked to your Facebook Pages. Link an IG Professional account to a Page first."
        );
      }
      const ig = pageWithIg.instagram_business_account;
      return {
        platformAccountId: String(ig.id),
        accountName: ig.username ? `@${ig.username}` : pageWithIg.name,
        avatarUrl: ig.profile_picture_url || null,
        profileUrl: ig.username ? `https://instagram.com/${ig.username}` : null,
        overrideAccessToken: pageWithIg.access_token || null,
      };
    }

    case "linkedin": {
      const res = await fetch("https://api.linkedin.com/v2/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.message || "Failed to fetch LinkedIn user profile");
      }
      return {
        platformAccountId: String(json.sub),
        accountName: json.name || json.email || "LinkedIn Member",
        avatarUrl: json.picture || null,
        profileUrl: "https://www.linkedin.com",
      };
    }

    case "youtube": {
      const res = await fetch(
        "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true",
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) {
        throw new Error(json.error?.message || "Failed to fetch YouTube channel");
      }
      const channel = json.items?.[0];
      if (!channel) {
        throw new Error("No YouTube channel found on this Google account.");
      }
      return {
        platformAccountId: String(channel.id),
        accountName: channel.snippet?.title || "YouTube Channel",
        avatarUrl: channel.snippet?.thumbnails?.default?.url || null,
        profileUrl: `https://www.youtube.com/channel/${channel.id}`,
      };
    }

    case "tiktok": {
      const res = await fetch(
        "https://open.tiktokapis.com/v2/user/info/?fields=open_id,union_id,avatar_url,display_name",
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok || (json.error && json.error.code !== "ok")) {
        throw new Error(json.error?.message || "Failed to fetch TikTok profile");
      }
      const user = json.data?.user;
      return {
        platformAccountId: String(user?.open_id || "tiktok_user"),
        accountName: user?.display_name || "TikTok Account",
        avatarUrl: user?.avatar_url || null,
        profileUrl: "https://www.tiktok.com",
      };
    }

    case "x": {
      const res = await fetch("https://api.twitter.com/2/users/me?user.fields=profile_image_url,username", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.errors) {
        throw new Error(json.detail || json.errors?.[0]?.message || "Failed to fetch X profile");
      }
      const u = json.data;
      return {
        platformAccountId: String(u.id),
        accountName: u.username ? `@${u.username}` : u.name,
        avatarUrl: u.profile_image_url || null,
        profileUrl: u.username ? `https://x.com/${u.username}` : "https://x.com",
      };
    }
  }
}

/** Refresh an expired access token where the platform supports refresh tokens */
export async function refreshPlatformToken(
  platform: OAuthPlatformKey,
  refreshToken: string
): Promise<OAuthTokenResult> {
  const creds = getProviderCredentials(platform);
  if (!creds) {
    throw new Error(`Missing OAuth credentials for ${platform}`);
  }

  let res: Response;

  if (platform === "x") {
    const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString("base64");
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    });
    res = await fetch("https://api.twitter.com/2/oauth2/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${basic}`,
      },
      body: body.toString(),
    });
  } else if (platform === "tiktok") {
    const body = new URLSearchParams({
      client_key: creds.clientId,
      client_secret: creds.clientSecret,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    });
    res = await fetch("https://open.tiktokapis.com/v2/oauth/token/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
  } else if (platform === "linkedin" || platform === "youtube") {
    const endpoint =
      platform === "linkedin"
        ? "https://www.linkedin.com/oauth/v2/accessToken"
        : "https://oauth2.googleapis.com/token";
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
    });
    res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
  } else {
    throw new Error(`${OAUTH_PROVIDERS[platform].displayName} requires user re-authorization.`);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    throw new Error(
      data.error_description || data.error?.message || data.error || `Token refresh failed (${res.status})`
    );
  }

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || refreshToken,
    expiresIn: typeof data.expires_in === "number" ? data.expires_in : null,
    scope: data.scope || null,
  };
}

/** Revoke token with the platform when disconnecting (best-effort) */
export async function revokePlatformToken(
  platform: OAuthPlatformKey,
  accessToken: string
): Promise<boolean> {
  try {
    const creds = getProviderCredentials(platform);
    if (platform === "youtube") {
      const res = await fetch(
        `https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(accessToken)}`,
        { method: "POST" }
      );
      return res.ok;
    }
    if (platform === "x" && creds) {
      const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString("base64");
      const body = new URLSearchParams({ token: accessToken, token_type_hint: "access_token" });
      const res = await fetch("https://api.twitter.com/2/oauth2/revoke", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: `Basic ${basic}`,
        },
        body: body.toString(),
      });
      return res.ok;
    }
    if (platform === "tiktok" && creds) {
      const body = new URLSearchParams({
        client_key: creds.clientId,
        client_secret: creds.clientSecret,
        token: accessToken,
      });
      const res = await fetch("https://open.tiktokapis.com/v2/oauth/revoke/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });
      return res.ok;
    }
    if (platform === "facebook" || platform === "instagram") {
      const res = await fetch(
        `https://graph.facebook.com/v21.0/me/permissions?access_token=${encodeURIComponent(accessToken)}`,
        { method: "DELETE" }
      );
      return res.ok;
    }
    return false;
  } catch {
    return false;
  }
}

