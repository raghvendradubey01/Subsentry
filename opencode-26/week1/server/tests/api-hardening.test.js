import { describe, expect, it, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import helmet from 'helmet';
import cors from 'cors';
import errorHandler from '../src/middleware/errorHandler.js';
import { createRateLimiter } from '../src/middleware/rateLimiter.js';

describe('API hardening middleware', () => {
  it('sets Helmet security headers', async () => {
    const app = express();
    app.use(helmet());
    app.get('/', (_req, res) => res.json({ ok: true }));
    const response = await request(app).get('/');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBe('SAMEORIGIN');
  });

  it('allows configured CORS origins and rejects unlisted origins', async () => {
    const allowedOrigins = ['http://localhost:3000', 'https://staging.example.com'];
    const app = express();
    app.use(cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error('Origin not allowed by CORS'));
      },
    }));
    app.use(errorHandler);
    app.get('/', (_req, res) => res.json({ ok: true }));

    const allowed = await request(app).get('/').set('Origin', allowedOrigins[0]);
    expect(allowed.headers['access-control-allow-origin']).toBe(allowedOrigins[0]);
    const rejected = await request(app).get('/').set('Origin', 'https://untrusted.example');
    expect(rejected.headers['access-control-allow-origin']).toBeUndefined();
    expect(rejected.status).toBe(500);
  });

  it('normalizes Mongoose validation and cast errors into 400 JSON responses', async () => {
    const app = express();
    app.get('/validation', (_req, _res, next) => next(new mongoose.Error.ValidationError()));
    app.get('/cast', (_req, _res, next) => next(new mongoose.Error.CastError('ObjectId', 'bad', '_id')));
    app.use(errorHandler);

    const validation = await request(app).get('/validation');
    expect(validation.status).toBe(400);
    expect(validation.body).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } });
    const cast = await request(app).get('/cast');
    expect(cast.status).toBe(400);
    expect(cast.body).toMatchObject({ success: false, error: { code: 'INVALID_IDENTIFIER' } });
  });

  it('hides internal messages and stack traces in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const app = express();
    app.get('/', (_req, _res, next) => next(new Error('sensitive database detail')));
    app.use(errorHandler);
    const response = await request(app).get('/');
    expect(response.status).toBe(500);
    expect(JSON.stringify(response.body)).not.toContain('sensitive database detail');
    expect(response.body.error.stack).toBeUndefined();
    vi.unstubAllEnvs();
  });

  it('returns structured 429 JSON when the configured request threshold is exceeded', async () => {
    const app = express();
    app.use(createRateLimiter({
      windowMs: 60_000,
      max: 1,
      message: 'Too many requests. Please try again later.',
    }));
    app.get('/', (_req, res) => res.json({ success: true }));

    expect((await request(app).get('/')).status).toBe(200);
    const limited = await request(app).get('/');
    expect(limited.status).toBe(429);
    expect(limited.body).toEqual({
      success: false,
      error: 'Too many requests. Please try again later.',
    });
  });

  it('forwards rejected async route handlers to the global error handler', async () => {
    const app = express();
    app.get('/', async () => {
      throw new Error('async failure');
    });
    app.use(errorHandler);
    const response = await request(app).get('/');
    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
  });
});
