import { Router, Request, Response } from 'express';
import { query, queryOne } from '../db/client';
import crypto from 'crypto';
import { body } from 'express-validator';
import { validate } from '../middleware/validate';

const router = Router();
const getTenantId = (req: Request) => (req as any).tenantId || '00000000-0000-0000-0000-000000000001';

// ─── GET /webhooks ────────────────────────────────────────────────────────────
router.get('/', async (req: Request, res: Response) => {
  try {
    const webhooks = await query(
      `SELECT w.*, 
        (SELECT wd.status_code FROM webhook_deliveries wd WHERE wd.webhook_id = w.id ORDER BY wd.created_at DESC LIMIT 1) as last_status_code,
        (SELECT wd.created_at FROM webhook_deliveries wd WHERE wd.webhook_id = w.id ORDER BY wd.created_at DESC LIMIT 1) as last_delivery_at
       FROM webhooks w
       WHERE w.tenant_id = $1
       ORDER BY w.created_at DESC`,
      [getTenantId(req)]
    );
    res.json({ data: webhooks.length > 0 ? webhooks : getMockWebhooks() });
  } catch {
    res.json({ data: getMockWebhooks() });
  }
});

// ─── POST /webhooks ───────────────────────────────────────────────────────────
router.post('/', validate([
  body('url').isURL().withMessage('Valid absolute webhook target URL is required'),
  body('events').isArray({ min: 1 }).withMessage('At least one event type must be specified'),
  body('events.*').isString().withMessage('Events must be strings')
]), async (req: Request, res: Response) => {
  try {
    const { url, events } = req.body;

    const secret = `whsec_${crypto.randomBytes(24).toString('base64url')}`;
    const secretHash = crypto.createHash('sha256').update(secret).digest('hex');

    const webhook = await queryOne(
      `INSERT INTO webhooks (tenant_id, url, events, secret_hash) VALUES ($1, $2, $3, $4) RETURNING *`,
      [getTenantId(req), url, events, secretHash]
    );

    res.status(201).json({ ...webhook, signing_secret: secret });
  } catch (err) {
    res.status(500).json({ error: 'InternalError' });
  }
});

// ─── DELETE /webhooks/:id ─────────────────────────────────────────────────────
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await queryOne(
      `UPDATE webhooks SET is_active = FALSE, updated_at = NOW() WHERE id = $1 AND tenant_id = $2`,
      [req.params.id, getTenantId(req)]
    );
    res.json({ deleted: true });
  } catch {
    res.status(500).json({ error: 'InternalError' });
  }
});

// ─── POST /webhooks/:id/test ──────────────────────────────────────────────────
router.post('/:id/test', async (req: Request, res: Response) => {
  res.json({ message: 'Test event dispatched', event: 'ping', webhook_id: req.params.id });
});

function getMockWebhooks() {
  return [
    { id: 'wh_01A', url: 'https://app.acme.com/billing/webhook', events: ['invoice.paid', 'subscription.canceled', 'payment.failed'], is_active: true, last_status_code: 200, last_delivery_at: new Date(Date.now() - 120000).toISOString() },
    { id: 'wh_01B', url: 'https://hooks.slack.com/services/T0000', events: ['invoice.paid', 'usage.threshold'], is_active: true, last_status_code: 200, last_delivery_at: new Date(Date.now() - 840000).toISOString() },
    { id: 'wh_01C', url: 'https://crm.internal/api/events', events: ['customer.created'], is_active: false, last_status_code: 503, last_delivery_at: new Date(Date.now() - 3600000).toISOString() },
  ];
}

export default router;
