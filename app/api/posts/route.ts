import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SocialPlatform, PostStatus } from "@prisma/client";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let where: any = {};
    if (session.role !== "ADMIN") {
      const memberships = await prisma.companyMember.findMany({
        where: { userId: session.userId },
        select: { companyId: true },
      });
      const companyIds = memberships.map((m) => m.companyId);
      where = {
        OR: [
          { authorId: session.userId },
          ...(companyIds.length > 0 ? [{ companyId: { in: companyIds } }] : []),
        ],
      };
    }

    const posts = await prisma.post.findMany({
      where,
      include: {
        company: true,
        author: {
          select: { id: true, name: true, email: true, role: true },
        },
        publishLogs: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(posts);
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
    const { companyId, caption, hashtags, platforms, status, scheduledAt, mediaUrl } = body;

    if (!companyId || !caption?.trim()) {
      return NextResponse.json(
        { error: "companyId and caption are required" },
        { status: 400 }
      );
    }

    if (session.role !== "ADMIN") {
      const membership = await prisma.companyMember.findUnique({
        where: {
          userId_companyId: {
            userId: session.userId,
            companyId: Number(companyId),
          },
        },
      });
      if (!membership) {
        return NextResponse.json({ error: "Forbidden: Workspace access denied." }, { status: 403 });
      }
    }

    const prismaPlatforms = (platforms || []).map((p: string) =>
      p.toUpperCase() as SocialPlatform
    );

    let prismaStatus: PostStatus = PostStatus.DRAFT;
    if (status === "scheduled") prismaStatus = PostStatus.SCHEDULED;
    else if (status === "publishing" || status === "published") prismaStatus = PostStatus.PUBLISHED;

    if (prismaStatus === PostStatus.SCHEDULED) {
      if (!scheduledAt) {
        return NextResponse.json(
          { error: "scheduledAt is required when scheduling a post" },
          { status: 400 }
        );
      }
      const parsedDate = new Date(scheduledAt);
      if (Number.isNaN(parsedDate.getTime()) || parsedDate.getTime() <= Date.now()) {
        return NextResponse.json(
          { error: "Scheduled time must be in the future" },
          { status: 400 }
        );
      }
    }

    const newPost = await prisma.post.create({
      data: {
        companyId: Number(companyId),
        authorId: session.userId,
        caption: caption.trim(),
        hashtags: hashtags || null,
        platforms: prismaPlatforms,
        status: prismaStatus,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        publishedAt: prismaStatus === PostStatus.PUBLISHED ? new Date() : null,
        mediaUrl: mediaUrl || null,
      },
      include: {
        company: true,
        author: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    return NextResponse.json(newPost, { status: 201 });
  } catch (error: any) {
    console.error("Failed to create post:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Post ID is required" }, { status: 400 });
    }

    const post = await prisma.post.findUnique({
      where: { id: Number(id) },
      select: { authorId: true, companyId: true },
    });
    if (!post) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }
    if (session.role !== "ADMIN") {
      const membership = await prisma.companyMember.findUnique({
        where: { userId_companyId: { userId: session.userId, companyId: post.companyId } },
      });
      if (!membership && post.authorId !== session.userId) {
        return NextResponse.json({ error: "Forbidden: Workspace access denied." }, { status: 403 });
      }
    }

    await prisma.post.delete({
      where: { id: Number(id) },
    });

    return NextResponse.json({ success: true, message: "Post deleted from database." });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
