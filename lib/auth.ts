/**
 * Lightweight cookie-based session auth helpers.
 * Uses an HTTP-only cookie named "mh_session" containing a
 * base64url-encoded JSON payload: { userId, role, name, email }
 * signed with SESSION_SECRET using HMAC-SHA256 via Web Crypto API
 * (compatible with both Next.js Edge Middleware and Node.js Runtime).
 */

import { cookies } from "next/headers";
import { NextRequest } from "next/server";

const SECRET = process.env.SESSION_SECRET ?? "markethub_dev_secret";
const COOKIE_NAME = "mh_session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  userId: number;
  name: string;
  email: string;
  role: string;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getKey(): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

// ─── Sign / Verify ───────────────────────────────────────────────────────────

async function sign(payload: SessionPayload): Promise<string> {
  const enc = new TextEncoder();
  const data = toBase64Url(enc.encode(JSON.stringify(payload)));
  const key = await getKey();
  const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  const sig = toBase64Url(new Uint8Array(sigBuf));
  return `${data}.${sig}`;
}

async function verify(token: string): Promise<SessionPayload | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [data, sig] = parts;
    const enc = new TextEncoder();
    const key = await getKey();
    const sigBytes = fromBase64Url(sig);
    const valid = await crypto.subtle.verify("HMAC", key, sigBytes as BufferSource, enc.encode(data));
    if (!valid) return null;
    const jsonBytes = fromBase64Url(data);
    return JSON.parse(new TextDecoder().decode(jsonBytes));
  } catch {
    return null;
  }
}

// ─── Set / Get / Delete session cookie ───────────────────────────────────────

export async function createSessionCookie(payload: SessionPayload): Promise<string> {
  const token = await sign(payload);
  return `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE}`;
}

export function clearSessionCookie(): string {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

/** Read session from server-side cookies() – use in Server Components / Route Handlers */
export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verify(token);
}

/** Read session from a Next.js middleware request */
export async function getSessionFromRequest(req: NextRequest): Promise<SessionPayload | null> {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verify(token);
}
