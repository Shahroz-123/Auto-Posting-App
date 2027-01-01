import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail } from "@/lib/email";
import {
  generateResetCredentials,
  RESET_TOKEN_TTL_MINUTES,
} from "@/lib/password-reset";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string };
    const normalizedEmail = body.email?.toLowerCase().trim() ?? "";

    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, name: true, email: true, role: true },
    });

    // Always return a uniform response to avoid leaking whether an account exists
    if (!user) {
      return NextResponse.json(
        {
          message:
            "If an account exists for this email, a 6-digit verification code and reset link have been sent.",
        },
        { status: 200 }
      );
    }

    // Invalidate any previous unused reset tokens for this user
    await prisma.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    });

    const { rawToken, tokenHash, code, codeHash, expiresAt } =
      generateResetCredentials();

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        codeHash,
        expiresAt,
      },
    });

    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin
    ).replace(/\/+$/, "");
    const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(
      rawToken
    )}&email=${encodeURIComponent(user.email)}`;

    const emailResult = await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      role: user.role,
      code,
      resetUrl,
      expiresInMinutes: RESET_TOKEN_TTL_MINUTES,
    });

    return NextResponse.json(
      {
        message: emailResult.delivered
          ? "Verification code and reset link sent to your email address."
          : "Verification code and reset link generated (check server console in dev mode, or configure Gmail SMTP in .env).",
        deliveryMode: emailResult.provider,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    console.error("[forgot-password]", err);
    const msg =
      err instanceof Error ? err.message : "Failed to process password reset request.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
