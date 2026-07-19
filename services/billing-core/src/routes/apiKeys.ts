import { Router, Request, Response } from 'express';
import { query, queryOne } from '../db/client';
import crypto from 'crypto';
import { body } from 'express-validator';
import { validate } from '../middleware/validate';

const router = Router();
const getTenantId = (req: Request) => (req as any).tenantId || '00000000-0000-0000-0000-000000000001';

function generateKey(env: string): { raw: string; prefix: string; hash: string } {
  const raw = `bs_${env}_sk_${crypto.randomBytes(24).toString('base64url')}`;
  const prefix = raw.substring(0, 18) + '...';
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  return { raw, prefix, hash };
}

// ─── GET /api-keys ────────────────────────────────────────────────────────────
router.get('/', async (req: Request, res: Response) => {
  try {
    const keys = await query(
      `SELECT id, name, key_prefix, environment, is_revoked, last_used_at, created_at
       FROM api_keys WHERE tenant_id = $1 ORDER BY created_at DESC`,
      [getTenantId(req)]
    );
    res.json({ data: keys.length > 0 ? keys : getMockKeys() });
  } catch {
    res.json({ data: getMockKeys() });
  }
});

// ─── POST /api-keys ───────────────────────────────────────────────────────────
router.post('/', validate([
  body('name').trim().notEmpty().withMessage('API Key name is required'),
  body('environment').optional().isIn(['live', 'test']).withMessage('Environment must be live or test')
]), async (req: Request, res: Response) => {
  try {
    const { name, environment = 'live' } = req.body;

    const { raw, prefix, hash } = generateKey(environment);

    const key = await queryOne(
      `INSERT INTO api_keys (tenant_id, name, key_hash, key_prefix, environment)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, name, key_prefix, environment, created_at`,
      [getTenantId(req), name, hash, prefix, environment]
    );

    // Only return the raw key once at creation time
    res.status(201).json({ ...key, key: raw, message: 'Store this key safely — it will not be shown again.' });
  } catch (err) {
    res.status(500).json({ error: 'InternalError' });
  }
});

// ─── DELETE /api-keys/:id (revoke) ────────────────────────────────────────────
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await queryOne(
      `UPDATE api_keys SET is_revoked = TRUE WHERE id = $1 AND tenant_id = $2`,
      [req.params.id, getTenantId(req)]
    );
    res.json({ revoked: true, id: req.params.id });
  } catch {
    res.status(500).json({ error: 'InternalError' });
  }
});

// ─── GET /api-keys/logs ───────────────────────────────────────────────────────
router.get('/logs', async (_req: Request, res: Response) => {
  // In a real system these come from ClickHouse
  const now = new Date();
  const logs = [
    { method: 'POST', path: '/api/v1/events', status: 202, latency_ms: 1.2, ts: new Date(now.getTime() - 60000).toISOString(), key_env: 'live' },
    { method: 'POST', path: '/api/v1/subscriptions', status: 201, latency_ms: 18, ts: new Date(now.getTime() - 120000).toISOString(), key_env: 'live' },
    { method: 'GET', path: '/api/v1/invoices/inv_01JX', status: 200, latency_ms: 4, ts: new Date(now.getTime() - 180000).toISOString(), key_env: 'live' },
    { method: 'POST', path: '/api/v1/customers', status: 422, latency_ms: 9, ts: new Date(now.getTime() - 240000).toISOString(), key_env: 'live' },
    { method: 'DELETE', path: '/api/v1/coupons/cpn_01JX', status: 404, latency_ms: 3, ts: new Date(now.getTime() - 300000).toISOString(), key_env: 'test' },
    { method: 'POST', path: '/api/v1/events', status: 202, latency_ms: 0.9, ts: new Date(now.getTime() - 360000).toISOString(), key_env: 'live' },
  ];
  res.json({ data: logs });
});

function getMockKeys() {
  return [
    { id: 'key_01', name: 'Production Key', key_prefix: 'bs_live_sk_01JXKM...', environment: 'live', is_revoked: false, last_used_at: new Date(Date.now() - 120000).toISOString(), created_at: '2024-01-12' },
    { id: 'key_02', name: 'Staging Key', key_prefix: 'bs_test_sk_01JXKM...', environment: 'test', is_revoked: false, last_used_at: new Date(Date.now() - 3600000).toISOString(), created_at: '2024-03-05' },
  ];
}

export default router;
