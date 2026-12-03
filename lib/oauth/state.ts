/**
 * Signed OAuth state + PKCE verifier cookie helper to prevent CSRF attacks.
 */

import { createHmac, createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";

const STATE_COOKIE = "mh_oauth_state";
const SECRET = process.env.SESSION_SECRET ?? "markethub_dev_secret";

export interface OAuthStatePayload {
  state: string;
  platform: string;
  userId: number;
  companyId?: number | null;
  codeVerifier?: string;
  issuedAt: number;
}

export function generateRandomState(): string {
  return randomBytes(24).toString("hex");
}

export function generatePKCEPair(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = randomBytes(32).toString("base64url");
  const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url");
  return { codeVerifier, codeChallenge };
}

function signState(payload: OAuthStatePayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", SECRET).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function verifySignedState(token: string): OAuthStatePayload | null {
  try {
    const [data, sig] = token.split(".");
    if (!data || !sig) return null;
    const expected = createHmac("sha256", SECRET).update(data).digest("base64url");
    if (sig !== expected) return null;
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf-8")) as OAuthStatePayload;
    // 10-minute expiration window
    if (Date.now() - parsed.issuedAt > 10 * 60 * 1000) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function buildOAuthStateCookieHeader(payload: OAuthStatePayload): string {
  const token = signState(payload);
  return `${STATE_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600`;
}

export function clearOAuthStateCookieHeader(): string {
  return `${STATE_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export async function readAndValidateOAuthState(
  returnedState: string | null,
  expectedPlatform: string
): Promise<OAuthStatePayload | null> {
  if (!returnedState) return null;
  const store = await cookies();
  const cookieVal = store.get(STATE_COOKIE)?.value;
  if (!cookieVal) return null;

  const parsed = verifySignedState(cookieVal);
  if (!parsed) return null;
  if (parsed.state !== returnedState) return null;
  if (parsed.platform !== expectedPlatform) return null;
  return parsed;
}

