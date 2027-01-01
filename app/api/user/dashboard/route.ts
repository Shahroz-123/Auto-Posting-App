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

    await ensurePersonalWorkspace(session.userId, session.name, session.email);

    // Fetch companies where this user is a member
    const memberships = await prisma.companyMember.findMany({
      where: { userId: session.userId },
      select: { companyId: true },
    });
    const memberCompanyIds = memberships.map((m) => m.companyId);

    const companyWhere =
      memberCompanyIds.length > 0 ? { id: { in: memberCompanyIds } } : { id: -1 };

    const [companies, posts, tasks] = await Promise.all([
      prisma.company.findMany({
        where: companyWhere,
        include: {
          socialAccounts: {
            include: {
              credential: {
                select: { id: true, platform: true, updatedAt: true },
              },
            },
            orderBy: { id: "asc" },
          },
          _count: {
            select: { posts: true, tasks: true },
          },
        },
        orderBy: { id: "asc" },
      }),
      prisma.post.findMany({
        where: {
          OR: [
            { authorId: session.userId },
            ...(memberCompanyIds.length > 0
              ? [{ companyId: { in: memberCompanyIds } }]
              : []),
          ],
        },
        include: {
          company: { select: { id: true, name: true, initials: true } },
          publishLogs: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.task.findMany({
        where: {
          OR: [
            { assignedToId: session.userId },
            ...(memberCompanyIds.length > 0
              ? [{ companyId: { in: memberCompanyIds } }]
              : []),
          ],
        },
        include: {
          company: { select: { id: true, name: true, initials: true } },
        },
        orderBy: { dueDate: "asc" },
        take: 10,
      }),
    ]);

    const connectedAccountsCount = companies.reduce(
      (sum, c) => sum + c.socialAccounts.filter((a) => a.connected).length,
      0
    );

    const scheduledPosts = posts.filter((p) => p.status === "SCHEDULED").length;
    const publishedPosts = posts.filter((p) => p.status === "PUBLISHED").length;
    const draftPosts = posts.filter((p) => p.status === "DRAFT").length;
    const pendingTasks = tasks.filter((t) => !t.completed).length;

    return NextResponse.json({
      user: {
        id: session.userId,
        name: session.name,
        email: session.email,
        role: session.role,
      },
      stats: {
        myCompanies: companies.length,
        connectedAccounts: connectedAccountsCount,
        scheduledPosts,
        publishedPosts,
        draftPosts,
        pendingTasks,
      },
      companies,
      posts,
      tasks,
    });
  } catch (error: any) {
    console.error("[user/dashboard GET]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

