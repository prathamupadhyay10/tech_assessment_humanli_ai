const rateLimit = require('express-rate-limit');
const config = require('../config/env');

const handler = (req, res, next, options) =>
  res.status(options.statusCode).json({ success: false, message: options.message });

const skip = () => config.isTest;

const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  limit: config.rateLimit.max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: 'Too many requests, please slow down and try again later.',
  handler,
  skip,
});

// Much stricter on login/register to make brute forcing passwords painful.
const authLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  limit: config.rateLimit.authMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: 'Too many login attempts. Please try again in a few minutes.',
  handler,
  skip,
});

module.exports = { apiLimiter, authLimiter };
