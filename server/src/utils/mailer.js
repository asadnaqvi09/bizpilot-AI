import { env } from '../config/env.js';
import { AppError } from './AppError.js';
import { logger } from './logger.js';

let transporterPromise;

// nodemailer ko pehli dafa zaroorat par load karo (baghair install ke server phir bhi chalta hai)
function getTransporter() {
  transporterPromise ??= import('nodemailer').then(({ default: nodemailer }) =>
    nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    }),
  );
  return transporterPromise;
}

function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
}

export async function sendVerificationOtp({ to, name, otp, expiresInMinutes }) {
  // Tareeqa 2: terminal mein OTP (SMTP set nahi)
  if (!env.SMTP_HOST) {
    console.log(`\n=========== DEV OTP ===========\n  To:   ${to}\n  Code: ${otp}\n  (expires in ${expiresInMinutes} min)\n===============================\n`);
    return;
  }

  // Tareeqa 1: asli email
  const subject = `${otp} is your BizPilot AI verification code`;
  const text = `Hi ${name},\n\nYour BizPilot AI verification code is ${otp}.\nIt expires in ${expiresInMinutes} minutes.\n\nIf you did not try to create an account, you can ignore this email.`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:24px">
    <h2 style="margin:0 0 8px;color:#0f172a">Verify your email</h2>
    <p style="color:#475569">Hi ${escapeHtml(name)}, use this code to finish creating your BizPilot AI account.</p>
    <p style="font-size:34px;letter-spacing:10px;font-weight:700;color:#2563eb;margin:20px 0">${otp}</p>
    <p style="color:#64748b;font-size:13px">It expires in ${expiresInMinutes} minutes. If you did not try to create an account, ignore this email.</p>
  </div>`;
  try {
    const transporter = await getTransporter();
    await transporter.sendMail({ from: env.MAIL_FROM, to, subject, text, html });
  } catch (error) {
    logger.error({ err: error }, 'Failed to send verification email');
    throw new AppError(502, 'We could not send the verification email. Please try again in a moment.');
  }
}