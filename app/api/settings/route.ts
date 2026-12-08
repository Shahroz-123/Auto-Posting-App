import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

function getOAuthGatewayStatus() {
  return {
    facebook: Boolean(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET),
    instagram: Boolean(
      (process.env.INSTAGRAM_APP_ID || process.env.FACEBOOK_APP_ID) &&
        (process.env.INSTAGRAM_APP_SECRET || process.env.FACEBOOK_APP_SECRET)
    ),
    linkedin: Boolean(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET),
    youtube: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    tiktok: Boolean(process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET),
    x: Boolean(process.env.X_CLIENT_ID && process.env.X_CLIENT_SECRET),
    whatsapp: Boolean(
      process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
    ),
  };
}

async function canAccessCompany(userId: number, role: string, companyId: number) {
  if (role === "ADMIN") return true;
  const membership = await prisma.companyMember.findUnique({
    where: { userId_companyId: { userId, companyId } },
  });
  return Boolean(membership);
}

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const companyIdParam = searchParams.get("companyId");
    const companyId = companyIdParam ? Number(companyIdParam) : null;

    let setting = null;
    if (companyId && !Number.isNaN(companyId)) {
      const allowed = await canAccessCompany(session.userId, session.role, companyId);
      if (!allowed) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      setting = await prisma.workspaceSetting.findUnique({
        where: { companyId },
      });
    }

    return NextResponse.json({
      setting: setting ?? {
        companyId: companyId ?? null,
        timezone: "Asia/Karachi (GMT+05:00)",
        autoRetryFailed: true,
        smartTiming: true,
        defaultHashtags: "#Marketing #DigitalMarketing #BusinessGrowth",
        emailAlerts: true,
      },
      oauthGateways: getOAuthGatewayStatus(),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const companyId = body.companyId ? Number(body.companyId) : null;

    if (!companyId || Number.isNaN(companyId)) {
      return NextResponse.json(
        { error: "A valid companyId is required to save workspace settings." },
        { status: 400 }
      );
    }

    const allowed = await canAccessCompany(session.userId, session.role, companyId);
    if (!allowed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const data = {
      timezone:
        typeof body.timezone === "string" && body.timezone.trim()
          ? body.timezone.trim()
          : "Asia/Karachi (GMT+05:00)",
      autoRetryFailed:
        typeof body.autoRetryFailed === "boolean" ? body.autoRetryFailed : true,
      smartTiming:
        typeof body.smartTiming === "boolean" ? body.smartTiming : true,
      defaultHashtags:
        typeof body.defaultHashtags === "string" ? body.defaultHashtags.trim() : null,
      emailAlerts:
        typeof body.emailAlerts === "boolean" ? body.emailAlerts : true,
    };

    const setting = await prisma.workspaceSetting.upsert({
      where: { companyId },
      update: data,
      create: {
        companyId,
        ...data,
      },
    });

    return NextResponse.json({
      setting,
      oauthGateways: getOAuthGatewayStatus(),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

