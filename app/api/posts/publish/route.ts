import { NextResponse } from "next/server";
import { PostStatus, PublishStatus, SocialPlatform } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getValidAccountToken } from "@/lib/oauth/account-token";
import { publishToPlatform } from "@/lib/oauth/publish";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      postId?: number | string;
      socialAccountIds?: number[];
    };
    const { postId, socialAccountIds } = body;

    if (!postId) {
      return NextResponse.json({ error: "postId is required" }, { status: 400 });
    }

    const post = await prisma.post.findUnique({
      where: { id: Number(postId) },
      include: {
        company: true,
      },
    });

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // Resolve target connected accounts:
    // 1. If specific socialAccountIds were selected, use those (scoped to user unless ADMIN)
    // 2. Otherwise match user's connected accounts for each platform in post.platforms
    const targetAccounts =
      Array.isArray(socialAccountIds) && socialAccountIds.length > 0
        ? await prisma.socialAccount.findMany({
            where: {
              id: { in: socialAccountIds.map(Number) },
              ...(session.role !== "ADMIN" ? { userId: session.userId } : {}),
            },
          })
        : await prisma.socialAccount.findMany({
            where: {
              userId: session.userId,
              connected: true,
              platform: { in: post.platforms },
            },
          });

    const logs = [];
    let hasSuccess = false;

    if (Array.isArray(socialAccountIds) && socialAccountIds.length > 0) {
      for (const account of targetAccounts) {
        const tokenRes = await getValidAccountToken(
          account.id,
          session.role === "ADMIN" ? undefined : session.userId
        );

        let status: PublishStatus = PublishStatus.FAILED;
        let externalId: string | null = null;
        let externalUrl: string | null = null;
        let errorMessage: string | null = null;

        if (!tokenRes.ok) {
          errorMessage = tokenRes.error;
        } else {
          const pubRes = await publishToPlatform(
            tokenRes.platformKey,
            tokenRes.accessToken,
            {
              caption: post.caption,
              hashtags: post.hashtags,
              mediaUrl: post.mediaUrl,
              platformAccountId: tokenRes.platformAccountId,
            }
          );

          if (pubRes.success) {
            status = PublishStatus.SUCCESS;
            externalId = pubRes.externalId ?? null;
            externalUrl = pubRes.externalUrl ?? null;
            hasSuccess = true;
          } else {
            errorMessage = pubRes.errorMessage ?? "Platform publishing failed.";
          }
        }

        const log = await prisma.publishLog.create({
          data: {
            postId: post.id,
            platform: account.platform,
            status,
            externalId,
            externalUrl,
            errorMessage,
            publishedAt: status === PublishStatus.SUCCESS ? new Date() : null,
          },
        });
        logs.push(log);
      }
    } else {
      for (const platform of post.platforms) {
        const matchingAccount = targetAccounts.find(
          (a) => a.platform === platform && a.connected
        );

        let status: PublishStatus = PublishStatus.FAILED;
        let externalId: string | null = null;
        let externalUrl: string | null = null;
        let errorMessage: string | null = null;

        if (!matchingAccount) {
          errorMessage = `No connected ${platform} account found. Connect your ${platform} account in Social Accounts first.`;
        } else {
          const tokenRes = await getValidAccountToken(
            matchingAccount.id,
            session.role === "ADMIN" ? undefined : session.userId
          );

          if (!tokenRes.ok) {
            errorMessage = tokenRes.error;
          } else {
            const pubRes = await publishToPlatform(
              tokenRes.platformKey,
              tokenRes.accessToken,
              {
                caption: post.caption,
                hashtags: post.hashtags,
                mediaUrl: post.mediaUrl,
                platformAccountId: tokenRes.platformAccountId,
              }
            );

            if (pubRes.success) {
              status = PublishStatus.SUCCESS;
              externalId = pubRes.externalId ?? null;
              externalUrl = pubRes.externalUrl ?? null;
              hasSuccess = true;
            } else {
              errorMessage = pubRes.errorMessage ?? "Platform publishing failed.";
            }
          }
        }

        const log = await prisma.publishLog.create({
          data: {
            postId: post.id,
            platform: platform as SocialPlatform,
            status,
            externalId,
            externalUrl,
            errorMessage,
            publishedAt: status === PublishStatus.SUCCESS ? new Date() : null,
          },
        });
        logs.push(log);
      }
    }

    const nextStatus = hasSuccess ? PostStatus.PUBLISHED : PostStatus.FAILED;

    const updatedPost = await prisma.post.update({
      where: { id: post.id },
      data: {
        status: nextStatus,
        publishedAt: hasSuccess ? new Date() : null,
      },
      include: {
        company: true,
        publishLogs: true,
      },
    });

    const successCount = logs.filter((l) => l.status === PublishStatus.SUCCESS).length;
    const failedCount = logs.length - successCount;

    return NextResponse.json(
      {
        success: hasSuccess,
        post: updatedPost,
        logs,
        message: hasSuccess
          ? `Published to ${successCount} channel(s)${
              failedCount > 0 ? ` (${failedCount} failed)` : ""
            }.`
          : logs[0]?.errorMessage ||
            "Publishing failed: no connected or authorized social accounts succeeded.",
      },
      { status: hasSuccess ? 200 : 400 }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Publishing error";
    console.error("Publishing error:", err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
