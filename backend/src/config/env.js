const isTest = process.env.NODE_ENV === 'test';

// Tests must never pick up real credentials (DB, mail keys) from a local .env file.
if (!isTest) require('dotenv').config();

const required = ['MONGODB_URI', 'JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);

// Tests spin up an in-memory MongoDB, so the URI is injected at runtime.
if (missing.length && !isTest) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}

const toInt = (value, fallback) => {
  const parsed = parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const splitList = (value) =>
  (value || '')
    .split(',')
    .map((item) => item.trim().replace(/\/$/, ''))
    .filter(Boolean);

const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest,
  port: toInt(process.env.PORT, 5000),
  mongoUri: process.env.MONGODB_URI,
  dnsServers: splitList(process.env.DNS_SERVERS),

  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  },
  bcryptSaltRounds: toInt(process.env.BCRYPT_SALT_ROUNDS, 12),

  // Only needed when the frontend is hosted on a different domain than the API.
  // When Express serves the React build itself, requests are same-origin.
  corsOrigins: splitList(process.env.CORS_ORIGINS || 'http://localhost:5173'),
  // Used for links in emails. Render sets RENDER_EXTERNAL_URL automatically.
  clientUrl: (process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173').replace(/\/$/, ''),

  rateLimit: {
    windowMs: toInt(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    max: toInt(process.env.RATE_LIMIT_MAX, 300),
    authMax: toInt(process.env.AUTH_RATE_LIMIT_MAX, 20),
  },

  mail: {
    // "brevo" sends over HTTPS (works on hosts that block SMTP ports, e.g. Render free tier),
    // "smtp" uses nodemailer with any SMTP server (Gmail app password, Mailtrap, ...).
    provider: (process.env.MAIL_PROVIDER || (process.env.BREVO_API_KEY ? 'brevo' : 'smtp')).toLowerCase(),
    brevoApiKey: process.env.BREVO_API_KEY,
    host: process.env.SMTP_HOST,
    port: toInt(process.env.SMTP_PORT, 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM || 'Helpdesk Support <no-reply@helpdesk.local>',
  },
};

config.mail.enabled =
  config.mail.provider === 'brevo'
    ? Boolean(config.mail.brevoApiKey)
    : Boolean(config.mail.host && config.mail.user && config.mail.pass);

if (config.isProduction && config.jwt.secret && config.jwt.secret.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters long in production');
}

module.exports = config;
