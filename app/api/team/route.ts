import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { UserRole } from "@prisma/client";
import { getSession } from "@/lib/auth";
import bcrypt from "bcryptjs";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatar: true,
        createdAt: true,
        companyMembers: {
          include: { company: true },
        },
        _count: {
          select: {
            authoredPosts: true,
            assignedTasks: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json(users);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const { name, email, role, password } = body;

    if (!name?.trim() || !email?.trim()) {
      return NextResponse.json({ error: "Name and email are required" }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return NextResponse.json({ error: "A user with this email already exists" }, { status: 409 });
    }

    const safeRole = role?.toUpperCase() === "ADMIN" ? UserRole.ADMIN : UserRole.USER;
    const passwordHash = password ? await bcrypt.hash(password, 12) : "";

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: safeRole,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatar: true,
        createdAt: true,
      },
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const { userId, role, assignCompanyId, removeCompanyId } = body as {
      userId: number;
      role?: "ADMIN" | "USER";
      assignCompanyId?: number;
      removeCompanyId?: number;
    };

    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    if (role) {
      if (userId === session.userId && role !== "ADMIN") {
        return NextResponse.json(
          { error: "You cannot demote your own Admin account." },
          { status: 400 }
        );
      }
      const nextRole = role === "ADMIN" ? UserRole.ADMIN : UserRole.USER;
      await prisma.user.update({
        where: { id: Number(userId) },
        data: { role: nextRole },
      });
    }

    if (assignCompanyId) {
      await prisma.companyMember.upsert({
        where: {
          userId_companyId: {
            userId: Number(userId),
            companyId: Number(assignCompanyId),
          },
        },
        update: {},
        create: {
          userId: Number(userId),
          companyId: Number(assignCompanyId),
          role: "Member",
        },
      });
    }

    if (removeCompanyId) {
      await prisma.companyMember.deleteMany({
        where: {
          userId: Number(userId),
          companyId: Number(removeCompanyId),
        },
      });
    }

    const updatedUser = await prisma.user.findUnique({
      where: { id: Number(userId) },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatar: true,
        createdAt: true,
        companyMembers: {
          include: { company: true },
        },
      },
    });

    return NextResponse.json(updatedUser);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    if (Number(id) === session.userId) {
      return NextResponse.json(
        { error: "You cannot delete your own active Admin account." },
        { status: 400 }
      );
    }

    await prisma.user.delete({
      where: { id: Number(id) },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
