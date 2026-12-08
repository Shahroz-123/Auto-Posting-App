export type OAuthPlatformKey =
  | "facebook"
  | "instagram"
  | "linkedin"
  | "youtube"
  | "tiktok"
  | "x";

export type PublishPlatformKey = OAuthPlatformKey | "whatsapp";

export interface OAuthTokenResult {
  accessToken: string;
  refreshToken?: string | null;
  expiresIn?: number | null;
  scope?: string | null;
}

export interface OAuthProfileResult {
  platformAccountId: string;
  accountName: string;
  avatarUrl?: string | null;
  profileUrl?: string | null;
  /** Optional page/channel-specific access token (e.g. Facebook Page token) */
  overrideAccessToken?: string | null;
}

export interface OAuthProviderMeta {
  key: OAuthPlatformKey;
  enumName: "FACEBOOK" | "INSTAGRAM" | "LINKEDIN" | "YOUTUBE" | "TIKTOK" | "X";
  displayName: string;
  scopes: string[];
  usesPKCE: boolean;
  supportsRefresh: boolean;
  supportsRevoke: boolean;
  portalName: string;
  approvalNote: string;
}

export interface PublishPayload {
  caption: string;
  hashtags?: string | null;
  mediaUrl?: string | null;
  platformAccountId?: string | null;
}

export interface PublishResult {
  success: boolean;
  externalId?: string;
  externalUrl?: string;
  errorMessage?: string;
}

