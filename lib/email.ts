import nodemailer from "nodemailer";

export interface PasswordResetEmailParams {
  to: string;
  name: string;
  role: string;
  code: string;
  resetUrl: string;
  expiresInMinutes: number;
}

export interface EmailSendResult {
  delivered: boolean;
  provider: "smtp" | "console";
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildResetEmailHtml(params: PasswordResetEmailParams): string {
  const safeName = escapeHtml(params.name);
  const safeRole = escapeHtml(params.role);
  const safeUrl = escapeHtml(params.resetUrl);
  const safeCode = escapeHtml(params.code);

  return `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #111827; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px;">
      <div style="margin-bottom: 20px;">
        <span style="display: inline-block; background: #15803d; color: #ffffff; font-weight: 700; font-size: 16px; padding: 6px 12px; border-radius: 8px;">MarketHub</span>
      </div>
      <h2 style="margin: 0 0 12px; font-size: 20px; color: #111827;">Password Reset Verification</h2>
      <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #374151;">
        Hi ${safeName} (${safeRole}), we received a request to reset the password for your MarketHub account.
      </p>
      <p style="margin: 0 0 8px; font-size: 13px; font-weight: 600; color: #374151;">Your 6-digit verification code:</p>
      <div style="margin: 0 0 20px; padding: 14px 20px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; font-size: 28px; font-weight: 800; letter-spacing: 6px; text-align: center; color: #166534;">
        ${safeCode}
      </div>
      <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #374151;">
        You can enter this verification code on the password reset page, or click the button below:
      </p>
      <div style="margin: 0 0 20px; text-align: center;">
        <a href="${safeUrl}" style="display: inline-block; background: #15803d; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 24px; border-radius: 10px;">
          Reset Password
        </a>
      </div>
      <p style="margin: 0 0 8px; font-size: 12px; color: #6b7280;">
        This verification code and link expire in ${params.expiresInMinutes} minutes.
      </p>
      <p style="margin: 0; font-size: 12px; color: #6b7280;">
        If you did not request a password reset, you can safely ignore this email.
      </p>
    </div>
  `;
}

export async function sendPasswordResetEmail(
  params: PasswordResetEmailParams
): Promise<EmailSendResult> {
  const defaultFrom =
    process.env.EMAIL_FROM?.trim() ||
    process.env.SMTP_USER?.trim() ||
    "MarketHub <no-reply@markethub.local>";
  const subject = "MarketHub Password Reset Verification Code";
  const text = [
    `Hi ${params.name} (${params.role}),`,
    "",
    `Your MarketHub password reset verification code is: ${params.code}`,
    `Or reset directly using this link: ${params.resetUrl}`,
    "",
    `This verification expires in ${params.expiresInMinutes} minutes.`,
    "If you did not request this, you can safely ignore this email.",
  ].join("\n");
  const html = buildResetEmailHtml(params);

  const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const smtpUser = process.env.SMTP_USER?.trim() || "";
  const smtpPass = (process.env.SMTP_PASS?.trim() || "").replace(/\s+/g, "");

  if (smtpUser && smtpPass) {
    const port = Number(process.env.SMTP_PORT || "587");
    const secure = process.env.SMTP_SECURE === "true" || port === 465;

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port,
      secure,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: process.env.EMAIL_FROM?.trim() || `MarketHub <${smtpUser}>` || defaultFrom,
      to: params.to,
      subject,
      text,
      html,
    });

    return { delivered: true, provider: "smtp" };
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Gmail SMTP is not configured. Set SMTP_USER and SMTP_PASS (Gmail App Password) in environment variables."
    );
  }

  console.info(
    [
      "",
      "================ [DEV EMAIL PREVIEW - PASSWORD RESET] ================",
      `To:      ${params.to} (${params.role})`,
      `Code:    ${params.code}`,
      `Link:    ${params.resetUrl}`,
      `Expires: ${params.expiresInMinutes} minutes`,
      "======================================================================",
      "",
    ].join("\n")
  );

  return { delivered: false, provider: "console" };
}
