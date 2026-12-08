import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  OAUTH_PROVIDERS,
  buildAuthorizationUrl,
  getProviderCredentials,
  getRedirectUri,
  isSupportedOAuthPlatform,
} from "@/lib/oauth/providers";
import {
  buildOAuthStateCookieHeader,
  generatePKCEPair,
  generateRandomState,
} from "@/lib/oauth/state";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ platform: string }> }
) {
  const { platform: rawPlatform } = await context.params;
  const platform = rawPlatform.toLowerCase();

  const session = await getSession();
  if (!session) {
    const loginUrl = new URL("/login", req.nextUrl.origin);
    loginUrl.searchParams.set("from", "/social-accounts");
    return NextResponse.redirect(loginUrl);
  }

  if (!isSupportedOAuthPlatform(platform)) {
    const errUrl = new URL("/social-accounts", req.nextUrl.origin);
    errUrl.searchParams.set("error", `Unsupported OAuth platform: ${rawPlatform}`);
    return NextResponse.redirect(errUrl);
  }

  const meta = OAUTH_PROVIDERS[platform];
  const creds = getProviderCredentials(platform);
  if (!creds) {
    const msg = `${meta.displayName} OAuth credentials are not configured. Set the required environment variables from .env.example (${meta.portalName}).`;
    if (req.nextUrl.searchParams.get("format") === "json") {
      return NextResponse.json({ error: msg }, { status: 400 });
    }
    const errUrl = new URL("/social-accounts", req.nextUrl.origin);
    errUrl.searchParams.set("error", msg);
    return NextResponse.redirect(errUrl);
  }

  const companyIdParam = req.nextUrl.searchParams.get("companyId");
  const companyId =
    companyIdParam && !Number.isNaN(Number(companyIdParam))
      ? Number(companyIdParam)
      : null;

  const state = generateRandomState();
  const pkce = meta.usesPKCE ? generatePKCEPair() : undefined;
  const redirectUri = getRedirectUri(platform, req.nextUrl.origin);

  const authUrl = buildAuthorizationUrl({
    platform,
    state,
    redirectUri,
    codeChallenge: pkce?.codeChallenge,
  });

  const cookieHeader = buildOAuthStateCookieHeader({
    state,
    platform,
    userId: session.userId,
    companyId,
    codeVerifier: pkce?.codeVerifier,
    issuedAt: Date.now(),
  });

  return NextResponse.redirect(authUrl, {
    headers: {
      "Set-Cookie": cookieHeader,
    },
  });
}
