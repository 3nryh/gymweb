import nodemailer, { type Transporter } from "nodemailer";
import { env } from "../env";
import { logger } from "./logger";

let transporterPromise: Promise<Transporter> | null = null;

async function createTransporter(): Promise<Transporter> {
  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
    const port = env.SMTP_PORT ?? 587;
    return nodemailer.createTransport({
      host: env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    });
  }

  // Development fallback: a free throwaway Ethereal inbox. Nothing real is ever sent.
  const account = await nodemailer.createTestAccount();
  logger.info(`No SMTP configured. Using an Ethereal test inbox (${account.user})`);
  return nodemailer.createTransport({
    host: account.smtp.host,
    port: account.smtp.port,
    secure: account.smtp.secure,
    auth: { user: account.user, pass: account.pass },
  });
}

function getTransporter() {
  transporterPromise ??= createTransporter();
  return transporterPromise;
}

/** Logs at startup whether real email delivery is configured and reachable. */
export async function verifyEmailTransport(): Promise<void> {
  try {
    if (env.MAILJET_API_KEY && env.MAILJET_SECRET_KEY) {
      logger.info(`Email transport ready (https://api.mailjet.com, from ${env.EMAIL_FROM})`);
      return;
    }

    if (env.RESEND_API_KEY) {
      logger.info(`Email transport ready (https://api.resend.com, from ${env.EMAIL_FROM})`);
      return;
    }

    const transporter = await getTransporter();
    if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
      logger.info(`Checking SMTP transport ${env.SMTP_HOST}:${env.SMTP_PORT ?? 587}`);
    }
    await transporter.verify();
    if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
      logger.info(
        `Email transport ready (smtp://${env.SMTP_HOST}:${env.SMTP_PORT ?? 587}, from ${env.EMAIL_FROM})`,
      );
    } else {
      logger.warn("SMTP not configured; verification emails will only appear as Ethereal previews");
    }
  } catch (err) {
    transporterPromise = null;
    logger.error("Email transport verification failed", err);
  }
}

type Mail = { to: string; subject: string; text: string; html: string };

function senderFrom(): { name?: string; email: string } {
  const match = env.EMAIL_FROM.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (match) {
    const name = match[1].replace(/^"|"$/g, "").trim();
    return { ...(name ? { name } : {}), email: match[2].trim() };
  }
  return { email: env.EMAIL_FROM.trim() };
}

// HTTPS API paths: Render free services cannot open outbound SMTP connections.
async function sendViaMailjetApi(mail: Mail): Promise<void> {
  const auth = Buffer.from(`${env.MAILJET_API_KEY}:${env.MAILJET_SECRET_KEY}`).toString("base64");
  const res = await fetch("https://api.mailjet.com/v3.1/send", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      Messages: [
        {
          From: senderFrom(),
          To: [{ Email: mail.to }],
          Subject: mail.subject,
          TextPart: mail.text,
          HTMLPart: mail.html,
        },
      ],
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Mailjet API rejected email (${res.status}): ${body}`);
  }
}

async function sendViaResendApi(mail: Mail): Promise<void> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY as string}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `${env.EMAIL_FROM}`,
      to: [mail.to],
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Resend API rejected email (${res.status}): ${body}`);
  }
}

/** Never throws: a failed email must not break sign-up, payments or the scheduled jobs. */
export async function sendEmail(mail: Mail): Promise<void> {
  try {
    if (env.MAILJET_API_KEY && env.MAILJET_SECRET_KEY) {
      logger.info(`Sending email via Mailjet API to ${mail.to}`);
      await sendViaMailjetApi(mail);
      logger.info(`Email sent to ${mail.to}: ${mail.subject}`);
      return;
    }

    if (env.RESEND_API_KEY) {
      logger.info(`Sending email via Resend API to ${mail.to}`);
      await sendViaResendApi(mail);
      logger.info(`Email sent to ${mail.to}: ${mail.subject}`);
      return;
    }

    const transporter = await getTransporter();
    if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
      logger.info(
        `Sending email via SMTP ${env.SMTP_HOST}:${env.SMTP_PORT ?? 587} to ${mail.to}`,
      );
    }
    const info = await transporter.sendMail({ from: env.EMAIL_FROM, ...mail });
    const preview = nodemailer.getTestMessageUrl(info);
    if (preview) logger.info(`Email preview (open in browser): ${preview}`);
    else logger.info(`Email sent to ${mail.to}: ${mail.subject}`);
  } catch (err) {
    transporterPromise = null; // allow a retry next time
    logger.error(`Failed to send email to ${mail.to}`, err);
  }
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

type Cta = { label: string; url: string };

function layout(heading: string, intro: string, cta?: Cta, footnote?: string) {
  const button = cta
    ? `<p style="margin:24px 0"><a href="${escapeHtml(cta.url)}" style="background:#111;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none">${escapeHtml(cta.label)}</a></p>
  <p style="font-size:12px;color:#555;line-height:1.5">If the button does not work, copy this link into your browser:<br>${escapeHtml(cta.url)}</p>`
    : "";
  return `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111">
  <h2 style="margin:0 0 12px">${escapeHtml(heading)}</h2>
  <p style="line-height:1.5">${escapeHtml(intro)}</p>
  ${button}
  ${footnote ? `<p style="font-size:12px;color:#555">${escapeHtml(footnote)}</p>` : ""}
</div>`;
}

export function sendVerificationEmail(to: string, name: string, url: string) {
  return sendEmail({
    to,
    subject: "Verify your email address",
    text: `Hi ${name},\n\nVerify your email by opening this link:\n${url}\n\nIf you did not sign up, ignore this email.`,
    html: layout(
      "Verify your email",
      `Hi ${name}, confirm your email address to activate your account.`,
      { label: "Verify email", url },
      "If you did not request this, you can ignore this email.",
    ),
  });
}

export function sendPasswordResetEmail(to: string, name: string, url: string) {
  return sendEmail({
    to,
    subject: "Reset your password",
    text: `Hi ${name},\n\nReset your password by opening this link:\n${url}\n\nIf you did not ask for this, ignore this email.`,
    html: layout(
      "Reset your password",
      `Hi ${name}, we received a request to reset your password.`,
      { label: "Reset password", url },
      "If you did not request this, you can ignore this email.",
    ),
  });
}

/** Generic message used for receipts and reminders. */
export function sendNotificationEmail(input: {
  to: string;
  name: string;
  subject: string;
  heading: string;
  message: string;
  cta?: Cta;
}) {
  return sendEmail({
    to: input.to,
    subject: input.subject,
    text: `Hi ${input.name},\n\n${input.message}${input.cta ? `\n\n${input.cta.label}: ${input.cta.url}` : ""}`,
    html: layout(input.heading, `Hi ${input.name}, ${input.message}`, input.cta),
  });
}