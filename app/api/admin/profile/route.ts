import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSessionCookie, getSession } from "@/lib/auth";

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const {
      currentPassword = "",
      newEmail = "",
      newPassword = "",
    } = body as {
      currentPassword?: string;
      newEmail?: string;
      newPassword?: string;
    };

    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (!user) {
      return NextResponse.json({ error: "Admin user not found." }, { status: 404 });
    }

    if (user.passwordHash) {
      if (!currentPassword) {
        return NextResponse.json(
          { error: "Current password is required to update credentials." },
          { status: 400 }
        );
      }
      const valid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!valid) {
        return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
      }
    }

    const trimmedEmail = newEmail.toLowerCase().trim();
    const emailChanged = Boolean(trimmedEmail && trimmedEmail !== user.email);
    const passwordChanged = Boolean(newPassword);

    if (!emailChanged && !passwordChanged) {
      return NextResponse.json(
        { error: "Provide a new email or a new password to update." },
        { status: 400 }
      );
    }

    if (emailChanged) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        return NextResponse.json({ error: "Invalid email address." }, { status: 400 });
      }
      const existing = await prisma.user.findUnique({ where: { email: trimmedEmail } });
      if (existing && existing.id !== user.id) {
        return NextResponse.json(
          { error: "Another account with this email already exists." },
          { status: 409 }
        );
      }
    }

    if (passwordChanged && newPassword.length < 8) {
      return NextResponse.json(
        { error: "New password must be at least 8 characters." },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(emailChanged ? { email: trimmedEmail } : {}),
        ...(passwordChanged ? { passwordHash: await bcrypt.hash(newPassword, 12) } : {}),
      },
      select: { id: true, name: true, email: true, role: true },
    });

    const cookie = await createSessionCookie({
      userId: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
    });

    return NextResponse.json(
      {
        message: "Admin credentials updated successfully.",
        user: updated,
      },
      {
        status: 200,
        headers: { "Set-Cookie": cookie },
      }
    );
  } catch (error: any) {
    console.error("[admin/profile PATCH]", error);
    return NextResponse.json({ error: error.message || "Internal server error." }, { status: 500 });
  }
}

