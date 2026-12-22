import nodemailer from 'nodemailer';
import env from '../config/env.js';
import { logger } from '../utils/logger.js';

// In-memory store for the Dev Mailbox (keeps last 50 emails)
const devMailbox = [];
const MAX_MAILBOX_SIZE = 50;

export function getDevMailbox() {
  return [...devMailbox];
}

export function clearDevMailbox() {
  devMailbox.length = 0;
}

let transporter = null;

if (env.EMAIL_TRANSPORT === 'smtp' && env.SMTP_HOST) {
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT || 587,
    secure: env.SMTP_PORT === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });
}

export async function sendEmail({ to, subject, html, text, type = 'general' }) {
  const emailRecord = {
    id: `email-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    to,
    from: env.EMAIL_FROM,
    subject,
    html,
    text: text || html.replace(/<[^>]*>/g, ''),
    type,
    sentAt: new Date().toISOString(),
  };

  // Always record in dev mailbox if not in production
  if (env.NODE_ENV !== 'production') {
    devMailbox.unshift(emailRecord);
    if (devMailbox.length > MAX_MAILBOX_SIZE) {
      devMailbox.pop();
    }
  }

  if (env.EMAIL_TRANSPORT === 'brevo') {
    try {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: { email: env.EMAIL_FROM, name: 'Que' },
          to: [{ email: to }], subject, htmlContent: html, textContent: emailRecord.text,
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error('Brevo HTTP ' + response.status);
      return { success: true, id: emailRecord.id };
    } catch (error) {
      logger.error('Email delivery failed', { type, error: error.message });
      return { success: false, id: emailRecord.id };
    }
  }

  if (transporter) {
    try {
      await transporter.sendMail({
        from: env.EMAIL_FROM,
        to,
        subject,
        html,
        text: emailRecord.text,
      });
      logger.info('Email sent via SMTP', { to, subject, type });
      return { success: true, id: emailRecord.id };
    } catch (err) {
      logger.error('SMTP email sending failed', { error: err.message, to, subject });
      return { success: false, error: err.message, id: emailRecord.id };
    }
  } else {
    if (env.NODE_ENV === 'production') {
      logger.warn('Email delivery is not configured', { type });
      return { success: false, id: emailRecord.id };
    }
    // Console transport
    logger.info(`📧 [Dev Email] To: ${to} | Subject: ${subject}`);
    return { success: true, id: emailRecord.id };
  }
}

// ── Email Templates ──
export async function sendVerificationEmail(email, name, token) {
  const verifyUrl = `${env.CLIENT_ORIGIN}/verify-email/${token}`;
  const subject = 'Verify your Que account';
  const html = `
    <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; padding: 24px;">
      <h2 style="color: #6366f1;">Welcome to Que, ${name}!</h2>
      <p>Thank you for signing up. Please verify your email address to activate your account and start managing or joining queues.</p>
      <div style="margin: 28px 0;">
        <a href="${verifyUrl}" style="background-color: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">
          Verify Email Address
        </a>
      </div>
      <p style="color: #6b7280; font-size: 14px;">Or copy and paste this link into your browser:</p>
      <p style="color: #4b5563; font-size: 13px; word-break: break-all;">${verifyUrl}</p>
      <p style="color: #9ca3af; font-size: 12px; margin-top: 32px;">This link will expire in 24 hours. If you did not create an account, you can ignore this email.</p>
    </div>
  `;

  return sendEmail({ to: email, subject, html, type: 'verify_email' });
}

export async function sendPasswordResetEmail(email, token) {
  const resetUrl = `${env.CLIENT_ORIGIN}/reset-password/${token}`;
  const subject = 'Reset your Que password';
  const html = `
    <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; padding: 24px;">
      <h2 style="color: #6366f1;">Password Reset Request</h2>
      <p>We received a request to reset the password for your Que account.</p>
      <div style="margin: 28px 0;">
        <a href="${resetUrl}" style="background-color: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">
          Reset Password
        </a>
      </div>
      <p style="color: #6b7280; font-size: 14px;">Or copy and paste this link into your browser:</p>
      <p style="color: #4b5563; font-size: 13px; word-break: break-all;">${resetUrl}</p>
      <p style="color: #9ca3af; font-size: 12px; margin-top: 32px;">This link will expire in 1 hour. If you did not request a password reset, your account is still secure.</p>
    </div>
  `;

  return sendEmail({ to: email, subject, html, type: 'reset_password' });
}
