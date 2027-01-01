import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { ensurePersonalWorkspace } from "@/lib/workspace";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.role !== "ADMIN") {
      await ensurePersonalWorkspace(session.userId, session.name, session.email);
    }

    const where =
      session.role === "ADMIN"
        ? {}
        : {
            members: {
              some: { userId: session.userId },
            },
          };

    const companies = await prisma.company.findMany({
      where,
      include: {
        socialAccounts: true,
        _count: {
          select: {
            posts: true,
            tasks: true,
          },
        },
      },
      orderBy: { id: "asc" },
    });
    return NextResponse.json(companies);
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

    const body = await req.json();
    const { name, industry, initials, website } = body;

    if (!name?.trim() || !industry?.trim() || !initials?.trim()) {
      return NextResponse.json(
        { error: "name, industry, and initials are required" },
        { status: 400 }
      );
    }

    const company = await prisma.company.create({
      data: {
        name: name.trim(),
        industry: industry.trim(),
        initials: initials.trim().slice(0, 4).toUpperCase(),
        website: website || null,
        members: {
          create: {
            userId: session.userId,
            role: session.role === "ADMIN" ? "Admin" : "Owner",
          },
        },
      },
      include: {
        socialAccounts: true,
      },
    });

    return NextResponse.json(company, { status: 201 });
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
      return NextResponse.json(
        { error: "Forbidden: Only admins can delete companies" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Company ID is required" }, { status: 400 });
    }

    await prisma.company.delete({
      where: { id: Number(id) },
    });

    return NextResponse.json({
      success: true,
      message: "Company and all associated data deleted from database.",
    });
  } catch (error: any) {
    console.error("Delete company error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
