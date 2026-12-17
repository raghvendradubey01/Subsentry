import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import subscriptionRoutes from './routes/subscription.routes.js';
import gmailRoutes from './routes/gmail.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';
import alertsRoutes from './routes/alerts.routes.js';
import attachUser from './middleware/attachUser.js';
import { apiRateLimiter, gmailRateLimiter, gmailSensitiveRateLimiter } from './middleware/rateLimiter.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    // Requests without an Origin header (CLI/server-to-server/health checks) are not browser CORS requests.
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origin not allowed by CORS'));
  },
}));
app.use(express.json());
app.use(attachUser);

// General API protection, followed by a stricter Gmail-specific limiter.
app.use('/api', apiRateLimiter);
app.use('/api/gmail', gmailRateLimiter);
app.use('/api/gmail/auth', gmailSensitiveRateLimiter);
app.use('/api/gmail/save', gmailSensitiveRateLimiter);
app.use('/api/gmail/sync', gmailSensitiveRateLimiter);

app.get('/', (_, res) => {
  res.send('SubSentry API running');
});

app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/gmail', gmailRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/alerts', alertsRoutes);

app.use(errorHandler);

export default app;
