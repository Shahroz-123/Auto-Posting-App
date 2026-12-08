/**
 * AES-256-GCM symmetric encryption for storing OAuth access & refresh tokens in PostgreSQL.
 * Encrypted format: "v1:<iv_base64url>:<authTag_base64url>:<ciphertext_base64url>"
 */

import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

const ALGORITHM = "aes-256-gcm";
const PREFIX = "v1:";

function getEncryptionKey(): Buffer {
  const raw = process.env.TOKEN_ENCRYPTION_KEY;
  if (!raw || !raw.trim()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("TOKEN_ENCRYPTION_KEY environment variable is required in production.");
    }
    // Development-only deterministic fallback derived from SESSION_SECRET
    const fallback = process.env.SESSION_SECRET ?? "markethub_dev_encryption_fallback";
    return createHash("sha256").update(fallback).digest();
  }

  // If 64-char hex string is provided, use directly as 32-byte key
  if (/^[0-9a-fA-F]{64}$/.test(raw.trim())) {
    return Buffer.from(raw.trim(), "hex");
  }

  // Otherwise derive a 32-byte key via SHA-256
  return createHash("sha256").update(raw.trim()).digest();
}

export function encryptToken(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${PREFIX}${iv.toString("base64url")}:${authTag.toString("base64url")}:${encrypted.toString("base64url")}`;
}

export function decryptToken(ciphertext: string): string {
  if (!ciphertext) return "";
  // Support graceful handling if an older unencrypted token exists in dev DB
  if (!ciphertext.startsWith(PREFIX)) {
    return ciphertext;
  }

  const parts = ciphertext.slice(PREFIX.length).split(":");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted token format.");
  }

  const [ivB64, tagB64, dataB64] = parts;
  const key = getEncryptionKey();
  const iv = Buffer.from(ivB64, "base64url");
  const authTag = Buffer.from(tagB64, "base64url");
  const encrypted = Buffer.from(dataB64, "base64url");

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString("utf8");
}

