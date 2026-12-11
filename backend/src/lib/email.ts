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

  if (env.NODE_ENV === "production") {
    throw new Error("SMTP_HOST, SMTP_USER and SMTP_PASS must be set in production");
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

    if (env.SENDGRID_API_KEY) {
      logger.info(`Email transport ready (https://api.sendgrid.com, from ${env.EMAIL_FROM})`);
      return;
    }

    if (env.BREVO_API_KEY) {
      const res = await fetch("https://api.brevo.com/v3/account", {
        headers: { "api-key": env.BREVO_API_KEY, accept: "application/json" },
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`Brevo API check failed (${res.status}): ${body}`);
      }
      logger.info(`Email transport ready (https://api.brevo.com, from ${env.EMAIL_FROM})`);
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

// HTTPS API path: Render free services cannot open outbound SMTP connections.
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

async function sendViaSendGridApi(mail: Mail): Promise<void> {
  const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.SENDGRID_API_KEY as string}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: mail.to }] }],
      from: senderFrom(),
      subject: mail.subject,
      content: [
        { type: "text/plain", value: mail.text },
        { type: "text/html", value: mail.html },
      ],
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`SendGrid API rejected email (${res.status}): ${body}`);
  }
}

async function sendViaBrevoApi(mail: Mail): Promise<void> {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": env.BREVO_API_KEY as string,
      "Content-Type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: senderFrom(),
      to: [{ email: mail.to }],
      subject: mail.subject,
      textContent: mail.text,
      htmlContent: mail.html,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Brevo API rejected email (${res.status}): ${body}`);
  }
}

/** Never throws: a failed email must not break sign-up or password reset. */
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

    if (env.SENDGRID_API_KEY) {
      logger.info(`Sending email via SendGrid API to ${mail.to}`);
      await sendViaSendGridApi(mail);
      logger.info(`Email sent to ${mail.to}: ${mail.subject}`);
      return;
    }

    if (env.BREVO_API_KEY) {
      logger.info(`Sending email via Brevo API to ${mail.to}`);
      await sendViaBrevoApi(mail);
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
    logger.error(`Failed to send email "${mail.subject}" to ${mail.to}`, err);
  }
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layout(heading: string, intro: string, buttonLabel: string, url: string) {
  const safeUrl = escapeHtml(url);
  return `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111">
  <h2 style="margin:0 0 12px">${escapeHtml(heading)}</h2>
  <p style="line-height:1.5">${escapeHtml(intro)}</p>
  <p style="margin:24px 0"><a href="${safeUrl}" style="background:#111;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none">${escapeHtml(buttonLabel)}</a></p>
  <p style="font-size:12px;color:#555;line-height:1.5">If the button does not work, copy this link into your browser:<br>${safeUrl}</p>
  <p style="font-size:12px;color:#555">If you did not request this, you can ignore this email.</p>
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
      "Verify email",
      url,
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
      "Reset password",
      url,
    ),
  });
}
