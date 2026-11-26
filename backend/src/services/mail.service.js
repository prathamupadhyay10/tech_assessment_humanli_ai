const nodemailer = require('nodemailer');
const config = require('../config/env');
const logger = require('../utils/logger');

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

let transporter;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.mail.host,
      port: config.mail.port,
      secure: config.mail.secure,
      auth: { user: config.mail.user, pass: config.mail.pass },
    });
  }
  return transporter;
}

// "Helpdesk Support <support@example.com>" -> { name, email }
function parseAddress(value) {
  const match = /^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/.exec(value);
  return match ? { name: match[1] || undefined, email: match[2] } : { email: value.trim() };
}

const escapeHtml = (text = '') =>
  String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

function layout({ heading, body, ctaUrl, ctaLabel }) {
  return `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1f2937">
    <h2 style="color:#0f766e;margin-bottom:8px">${escapeHtml(heading)}</h2>
    <p style="line-height:1.6">${body}</p>
    ${ctaUrl ? `<p><a href="${ctaUrl}" style="display:inline-block;background:#0f766e;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">${escapeHtml(ctaLabel)}</a></p>` : ''}
    <p style="font-size:12px;color:#6b7280;margin-top:24px">You are receiving this because you raised a ticket on Helpdesk.</p>
  </div>`;
}

async function sendWithBrevo({ to, subject, html }) {
  const response = await fetch(BREVO_URL, {
    method: 'POST',
    headers: {
      'api-key': config.mail.brevoApiKey,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender: parseAddress(config.mail.from),
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Brevo API responded with ${response.status} ${detail}`.trim());
  }
}

async function sendWithSmtp({ to, subject, html }) {
  await getTransporter().sendMail({ from: config.mail.from, to, subject, html });
}

async function sendMail({ to, subject, heading, body, ctaUrl, ctaLabel = 'View ticket' }) {
  if (!config.mail.enabled) {
    logger.debug(`Email skipped (mail not configured): "${subject}" -> ${to}`);
    return false;
  }

  const html = layout({ heading, body, ctaUrl, ctaLabel });
  const send = config.mail.provider === 'brevo' ? sendWithBrevo : sendWithSmtp;
  await send({ to, subject, html });

  logger.info(`Email sent via ${config.mail.provider}: "${subject}" -> ${to}`);
  return true;
}

module.exports = { sendMail, escapeHtml, parseAddress };
