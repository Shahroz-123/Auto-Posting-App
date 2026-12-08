import { NextResponse } from "next/server";
import { PostStatus, PublishStatus, SocialPlatform } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getValidAccountToken } from "@/lib/oauth/account-token";
import { publishToPlatform } from "@/lib/oauth/publish";

function isAuthorizedCron(req: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return true;
  const auth = req.headers.get("authorization");
  return auth === `Bearer ${secret}`;
}

export async function GET(req: Request) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return handleCronPublish();
}

export async function POST(req: Request) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return handleCronPublish();
}

async function handleCronPublish() {
  try {
    const now = new Date();

    const scheduledPosts = await prisma.post.findMany({
      where: {
        status: PostStatus.SCHEDULED,
        scheduledAt: {
          lte: now,
        },
      },
      include: {
        company: {
          include: {
            socialAccounts: true,
          },
        },
      },
    });

    const results = [];

    for (const post of scheduledPosts) {
      let hasSuccess = false;
      const logs = [];

      // Prefer author's connected accounts; fall back to company-linked connected accounts
      const authorAccounts = post.authorId
        ? await prisma.socialAccount.findMany({
            where: { userId: post.authorId, connected: true },
          })
        : [];

      for (const platform of post.platforms) {
        const connectedAccount =
          authorAccounts.find((a) => a.platform === platform && a.connected) ??
          post.company.socialAccounts.find((a) => a.platform === platform && a.connected);

        let status: PublishStatus = PublishStatus.FAILED;
        let externalId: string | null = null;
        let externalUrl: string | null = null;
        let errorMessage: string | null = null;

        if (!connectedAccount) {
          errorMessage = `No connected ${platform} account found for ${post.company.name}.`;
        } else {
          const tokenRes = await getValidAccountToken(connectedAccount.id);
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

      await prisma.post.update({
        where: { id: post.id },
        data: {
          status: hasSuccess ? PostStatus.PUBLISHED : PostStatus.FAILED,
          publishedAt: hasSuccess ? new Date() : null,
        },
      });

      results.push({
        postId: post.id,
        company: post.company.name,
        published: hasSuccess,
        logsCount: logs.length,
      });
    }

    return NextResponse.json({
      success: true,
      processedCount: scheduledPosts.length,
      results,
      executedAt: now.toISOString(),
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Cron auto-publish error";
    console.error("Cron auto-publish error:", err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
