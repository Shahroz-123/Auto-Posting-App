import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const [
      users,
      companies,
      recentPosts,
      totalPosts,
      scheduledPosts,
      publishedPosts,
      draftPosts,
      completedTasks,
      pendingTasks,
    ] = await Promise.all([
      prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          avatar: true,
          createdAt: true,
          companyMembers: {
            include: {
              company: {
                select: { id: true, name: true, initials: true },
              },
            },
          },
          _count: {
            select: {
              authoredPosts: true,
              assignedTasks: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.company.findMany({
        include: {
          socialAccounts: {
            orderBy: { id: "asc" },
          },
          members: {
            include: {
              user: {
                select: { id: true, name: true, email: true, role: true },
              },
            },
          },
          _count: {
            select: {
              posts: true,
              tasks: true,
              socialAccounts: true,
            },
          },
        },
        orderBy: { id: "asc" },
      }),
      prisma.post.findMany({
        include: {
          company: { select: { id: true, name: true, initials: true } },
          author: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.post.count(),
      prisma.post.count({ where: { status: "SCHEDULED" } }),
      prisma.post.count({ where: { status: "PUBLISHED" } }),
      prisma.post.count({ where: { status: "DRAFT" } }),
      prisma.task.count({ where: { completed: true } }),
      prisma.task.count({ where: { completed: false } }),
    ]);

    const connectedSocialAccounts = companies.reduce(
      (sum, c) => sum + c.socialAccounts.filter((a) => a.connected).length,
      0
    );

    return NextResponse.json({
      stats: {
        totalUsers: users.length,
        adminCount: users.filter((u) => u.role === "ADMIN").length,
        userCount: users.filter((u) => u.role === "USER").length,
        totalCompanies: companies.length,
        connectedSocialAccounts,
        totalPosts,
        scheduledPosts,
        publishedPosts,
        draftPosts,
        completedTasks,
        pendingTasks,
      },
      users,
      companies,
      recentPosts,
    });
  } catch (error: any) {
    console.error("[admin/dashboard GET]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

