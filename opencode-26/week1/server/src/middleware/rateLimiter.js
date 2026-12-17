import rateLimit from 'express-rate-limit';

const readPositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const createRateLimiter = ({ windowMs, max, message }) => rateLimit({
  windowMs,
  max,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => res.status(429).json({
    success: false,
    error: message,
  }),
});

export const apiRateLimiter = createRateLimiter({
  windowMs: readPositiveInt(process.env.API_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  max: readPositiveInt(process.env.API_RATE_LIMIT_MAX, 100),
  message: 'Too many API requests. Please try again later.',
});

export const gmailRateLimiter = createRateLimiter({
  windowMs: readPositiveInt(process.env.GMAIL_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  max: readPositiveInt(process.env.GMAIL_RATE_LIMIT_MAX, 30),
  message: 'Too many Gmail requests. Please try again later.',
});

export const gmailSensitiveRateLimiter = createRateLimiter({
  windowMs: readPositiveInt(process.env.GMAIL_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  max: readPositiveInt(process.env.GMAIL_SENSITIVE_RATE_LIMIT_MAX, 10),
  message: 'Too many Gmail authorization or scan requests. Please try again later.',
});
