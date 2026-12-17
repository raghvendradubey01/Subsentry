import rateLimit from 'express-rate-limit';

const readPositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const createLimiter = ({ windowMs, max, message }) => rateLimit({
  windowMs,
  limit: max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, error: message },
  handler: (_req, res) => res.status(429).json({
    success: false,
    error: message,
  }),
});

export const apiRateLimiter = createLimiter({
  windowMs: readPositiveInt(process.env.API_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  max: readPositiveInt(process.env.API_RATE_LIMIT_MAX, 100),
  message: 'Too many API requests. Please try again later.',
});

export const gmailRateLimiter = createLimiter({
  windowMs: readPositiveInt(process.env.GMAIL_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  max: readPositiveInt(process.env.GMAIL_RATE_LIMIT_MAX, 30),
  message: 'Too many Gmail requests. Please try again later.',
});

export const gmailSensitiveRateLimiter = createLimiter({
  windowMs: readPositiveInt(process.env.GMAIL_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  max: readPositiveInt(process.env.GMAIL_SENSITIVE_RATE_LIMIT_MAX, 10),
  message: 'Too many Gmail authorization or scan requests. Please try again later.',
});
