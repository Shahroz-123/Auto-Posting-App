import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { hashResetValue, validateNewPassword } from "@/lib/password-reset";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: string;
      code?: string;
      token?: string;
      newPassword?: string;
    };

    const normalizedEmail = body.email?.toLowerCase().trim() ?? "";
    const code = body.code?.trim() ?? "";
    const token = body.token?.trim() ?? "";
    const newPassword = body.newPassword ?? "";

    const passwordError = validateNewPassword(newPassword);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    const now = new Date();
    let matchedTokenId: number | null = null;
    let matchedUserId: number | null = null;

    if (token) {
      const record = await prisma.passwordResetToken.findUnique({
        where: { tokenHash: hashResetValue(token) },
        include: { user: { select: { id: true, email: true } } },
      });

      if (
        !record ||
        record.usedAt !== null ||
        record.expiresAt <= now ||
        (normalizedEmail && record.user.email !== normalizedEmail)
      ) {
        return NextResponse.json(
          { error: "This password reset link is invalid or has expired." },
          { status: 400 }
        );
      }

      matchedTokenId = record.id;
      matchedUserId = record.user.id;
    } else if (normalizedEmail && code) {
      if (!/^\d{6}$/.test(code)) {
        return NextResponse.json(
          { error: "Enter the 6-digit verification code sent to your email." },
          { status: 400 }
        );
      }

      const user = await prisma.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });

      if (!user) {
        return NextResponse.json(
          { error: "Invalid or expired email verification code." },
          { status: 400 }
        );
      }

      const record = await prisma.passwordResetToken.findFirst({
        where: {
          userId: user.id,
          codeHash: hashResetValue(code),
          usedAt: null,
          expiresAt: { gt: now },
        },
        orderBy: { createdAt: "desc" },
      });

      if (!record) {
        return NextResponse.json(
          { error: "Invalid or expired email verification code." },
          { status: 400 }
        );
      }

      matchedTokenId = record.id;
      matchedUserId = user.id;
    } else {
      return NextResponse.json(
        { error: "Email verification code or reset token is required." },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: matchedUserId },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: matchedTokenId },
        data: { usedAt: now },
      }),
      prisma.passwordResetToken.updateMany({
        where: { userId: matchedUserId, usedAt: null },
        data: { usedAt: now },
      }),
    ]);

    return NextResponse.json(
      {
        message: "Password reset successful. You can now sign in with your new password.",
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[reset-password]", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
