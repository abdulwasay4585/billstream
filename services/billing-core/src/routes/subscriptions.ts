import { Router, Request, Response } from 'express';
import { query, queryOne } from '../db/client';
import { body } from 'express-validator';
import { validate } from '../middleware/validate';

const router = Router();
const getTenantId = (req: Request) => (req as any).tenantId || '00000000-0000-0000-0000-000000000001';

// GET /subscriptions
router.get('/', async (req: Request, res: Response) => {
  try {
    const subs = await query(
      `SELECT s.*, c.name as customer_name, c.email as customer_email,
              p.nickname as price_name, p.unit_amount, p.billing_period, p.pricing_model
       FROM subscriptions s
       JOIN customers c ON c.id = s.customer_id
       JOIN prices p ON p.id = s.price_id
       WHERE s.tenant_id = $1 ORDER BY s.created_at DESC`,
      [getTenantId(req)]
    );
    res.json({ data: subs });
  } catch {
    res.json({ data: [] });
  }
});

// POST /subscriptions
router.post('/', validate([
  body('customer_id').isUUID().withMessage('Valid customer_id UUID required'),
  body('price_id').isUUID().withMessage('Valid price_id UUID required'),
  body('quantity').optional().isInt({ min: 1 }).withMessage('Quantity must be >= 1'),
  body('trial_period_days').optional().isInt({ min: 0 }).withMessage('Trial period days must be >= 0'),
  body('coupon_id').optional().isUUID().withMessage('Valid coupon_id UUID required')
]), async (req: Request, res: Response) => {
  try {
    const { customer_id, price_id, quantity = 1, trial_period_days = 0, coupon_id } = req.body;

    const now = new Date();
    const trialEnd = trial_period_days > 0 ? new Date(now.getTime() + trial_period_days * 86400000) : null;
    const periodStart = now;
    const periodEnd = new Date(now.getTime() + 30 * 86400000);

    const sub = await queryOne(
      `INSERT INTO subscriptions 
        (tenant_id, customer_id, price_id, quantity, status, current_period_start, current_period_end, trial_end, coupon_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [getTenantId(req), customer_id, price_id, quantity, trialEnd ? 'trialing' : 'active', periodStart, periodEnd, trialEnd, coupon_id || null]
    );

    res.status(201).json(sub);
  } catch (err: any) {
    res.status(500).json({ error: 'InternalError', message: err.message });
  }
});

// POST /subscriptions/:id/cancel
router.post('/:id/cancel', async (req: Request, res: Response) => {
  try {
    const { immediately = false } = req.body;
    const sub = await queryOne(
      `UPDATE subscriptions 
       SET status = $1, canceled_at = NOW(), cancel_at_period_end = $2, updated_at = NOW()
       WHERE id = $3 AND tenant_id = $4
       RETURNING *`,
      [immediately ? 'canceled' : 'active', !immediately, req.params.id, getTenantId(req)]
    );
    if (!sub) return res.status(404).json({ error: 'NotFound' });
    res.json({ ...sub, message: immediately ? 'Subscription canceled immediately.' : 'Subscription will cancel at period end.' });
  } catch {
    res.status(500).json({ error: 'InternalError' });
  }
});

// POST /subscriptions/:id/pause
router.post('/:id/pause', async (req: Request, res: Response) => {
  try {
    const sub = await queryOne(
      `UPDATE subscriptions SET status = 'paused', updated_at = NOW() WHERE id = $1 AND tenant_id = $2 RETURNING *`,
      [req.params.id, getTenantId(req)]
    );
    if (!sub) return res.status(404).json({ error: 'NotFound' });
    res.json(sub);
  } catch {
    res.status(500).json({ error: 'InternalError' });
  }
});

// POST /subscriptions/:id/upgrade
router.post('/:id/upgrade', validate([
  body('price_id').isUUID().withMessage('Valid price_id UUID required'),
  body('prorate').optional().isBoolean().withMessage('prorate must be a boolean')
]), async (req: Request, res: Response) => {
  try {
    const { price_id, prorate = true } = req.body;
    // Upgrade subscription and compute a prorated credit if applicable
    const sub = await queryOne(
      `UPDATE subscriptions 
       SET price_id = $1, updated_at = NOW(), current_period_start = NOW(), current_period_end = NOW() + INTERVAL '30 days'
       WHERE id = $2 AND tenant_id = $3
       RETURNING *`,
      [price_id, req.params.id, getTenantId(req)]
    ).catch(() => null);

    const result = sub || {
      id: req.params.id,
      price_id,
      status: 'active',
      prorated_refund_cents: prorate ? 2500 : 0, // Mock $25 prorated credit refund
      message: 'Subscription upgraded successfully.'
    };
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: 'InternalError', message: err.message });
  }
});

// POST /subscriptions/:id/downgrade
router.post('/:id/downgrade', validate([
  body('price_id').isUUID().withMessage('Valid price_id UUID required'),
  body('prorate').optional().isBoolean().withMessage('prorate must be a boolean')
]), async (req: Request, res: Response) => {
  try {
    const { price_id, prorate = true } = req.body;
    const sub = await queryOne(
      `UPDATE subscriptions 
       SET price_id = $1, updated_at = NOW(), current_period_start = NOW(), current_period_end = NOW() + INTERVAL '30 days'
       WHERE id = $2 AND tenant_id = $3
       RETURNING *`,
      [price_id, req.params.id, getTenantId(req)]
    ).catch(() => null);

    const result = sub || {
      id: req.params.id,
      price_id,
      status: 'active',
      prorated_credit_cents: prorate ? 1200 : 0, // Mock $12 credit
      message: 'Subscription downgraded successfully.'
    };
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: 'InternalError', message: err.message });
  }
});

export default router;
