import { createHash, randomBytes, randomInt } from "crypto";

export const RESET_TOKEN_TTL_MINUTES = 15;

export function hashResetValue(value: string): string {
  return createHash("sha256").update(value.trim()).digest("hex");
}

export function generateResetCredentials(): {
  rawToken: string;
  tokenHash: string;
  code: string;
  codeHash: string;
  expiresAt: Date;
} {
  const rawToken = randomBytes(32).toString("hex");
  const code = String(randomInt(100000, 1000000));
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);

  return {
    rawToken,
    tokenHash: hashResetValue(rawToken),
    code,
    codeHash: hashResetValue(code),
    expiresAt,
  };
}

export function validateNewPassword(password: string): string | null {
  if (!password || password.length < 8) {
    return "Password must be at least 8 characters.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must contain at least one uppercase letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must contain at least one number.";
  }
  return null;
}
