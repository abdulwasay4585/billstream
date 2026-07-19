import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import rateLimit from 'express-rate-limit';
import { authenticate } from './middleware/auth';

import customersRouter from './routes/customers';
import invoicesRouter from './routes/invoices';
import subscriptionsRouter from './routes/subscriptions';
import productsRouter from './routes/products';
import analyticsRouter from './routes/analytics';
import webhooksRouter from './routes/webhooks';
import apiKeysRouter from './routes/apiKeys';
import authRouter from './routes/auth';
import ratingRouter from './routes/rating';
import paymentsRouter from './routes/payments';
import couponsRouter from './routes/coupons';
import financeRouter from './routes/finance';
import aiRouter from './routes/ai';
import { db, testConnection } from './db/client';

const app = express();
const PORT = process.env.PORT || 3001;

// ─── Rate Limiters ─────────────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: { error: 'TooManyRequests', message: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'TooManyRequests', message: 'Too many authentication attempts, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(helmet({ crossOriginEmbedderPolicy: false }));
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  process.env.FRONTEND_URL,
].filter(Boolean) as string[];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const isAllowed = allowedOrigins.includes(origin) || origin.endsWith('.onrender.com');
    if (isAllowed) {
      callback(null, true);
    } else {
      callback(null, false);
    }
  },
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(morgan('dev'));
app.use(globalLimiter);

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/health', async (_req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ status: 'ok', service: 'billing-core', timestamp: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'error', message: 'Database unavailable' });
  }
});

// ─── API Routes ───────────────────────────────────────────────────────────────
const API_PREFIX = '/api/v1';

app.use(`${API_PREFIX}/auth`, authLimiter, authRouter);

// Authenticate all core business APIs
app.use(`${API_PREFIX}/customers`, authenticate, customersRouter);
app.use(`${API_PREFIX}/invoices`, authenticate, invoicesRouter);
app.use(`${API_PREFIX}/subscriptions`, authenticate, subscriptionsRouter);
app.use(`${API_PREFIX}/products`, authenticate, productsRouter);
app.use(`${API_PREFIX}/analytics`, authenticate, analyticsRouter);
app.use(`${API_PREFIX}/webhooks`, authenticate, webhooksRouter);
app.use(`${API_PREFIX}/api-keys`, authenticate, apiKeysRouter);
app.use(`${API_PREFIX}/rating`, authenticate, ratingRouter);
app.use(`${API_PREFIX}/payments`, authenticate, paymentsRouter);
app.use(`${API_PREFIX}/coupons`, authenticate, couponsRouter);
app.use(`${API_PREFIX}/finance`, authenticate, financeRouter);
app.use(`${API_PREFIX}/ai`, authenticate, aiRouter);

// ─── 404 Handler ──────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Not Found', message: 'The requested endpoint does not exist.' });
});

// ─── Error Handler ────────────────────────────────────────────────────────────
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err.message || err);
  
  let safeMsg = 'An unexpected error occurred.';
  if (err.status && err.status < 500) {
    safeMsg = err.message;
  }
  
  res.status(err.status || 500).json({
    error: err.name || 'InternalServerError',
    message: safeMsg,
  });
});

// ─── Start ────────────────────────────────────────────────────────────────────
async function start() {
  await testConnection();
  app.listen(PORT, () => {
    console.log(`\n🚀 BillStream Billing Core running on http://localhost:${PORT}`);
    console.log(`📋 API docs: http://localhost:${PORT}/api/v1`);
    console.log(`💚 Health:   http://localhost:${PORT}/health\n`);
  });
}

start().catch(console.error);

export default app;
