import { Router, Request, Response } from 'express';
import { query, queryOne } from '../db/client';
import { body } from 'express-validator';
import { validate } from '../middleware/validate';
import { v4 as uuidv4 } from 'uuid';

const router = Router();
const getTenantId = (req: Request) => (req as any).tenantId || '00000000-0000-0000-0000-000000000001';

// ─── Mock coupons in memory (fallback when DB unavailable) ────────────────────
const memCoupons: any[] = [
  { id: 'coupon_01', code: 'LAUNCH20', type: 'percentage', value: 20, duration: 'repeating', duration_months: 3, active: true, redemptions: 14, max_redemptions: 100, created_at: '2024-01-01T00:00:00Z' },
  { id: 'coupon_02', code: 'FIXED50', type: 'fixed', value: 5000, duration: 'once', active: true, redemptions: 5, max_redemptions: null, created_at: '2024-02-15T00:00:00Z' },
  { id: 'coupon_03', code: 'ANNUAL10', type: 'percentage', value: 10, duration: 'forever', active: true, redemptions: 31, max_redemptions: null, created_at: '2024-03-01T00:00:00Z' },
];

// ─── GET /coupons ─────────────────────────────────────────────────────────────
router.get('/', async (req: Request, res: Response) => {
  try {
    const coupons = await query(
      `SELECT * FROM coupons WHERE tenant_id = $1 ORDER BY created_at DESC`,
      [getTenantId(req)]
    );
    res.json({ data: coupons });
  } catch {
    res.json({ data: memCoupons });
  }
});

// ─── GET /coupons/:id ─────────────────────────────────────────────────────────
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const coupon = await queryOne(
      `SELECT * FROM coupons WHERE id = $1 AND tenant_id = $2`,
      [req.params.id, getTenantId(req)]
    );
    if (!coupon) return res.status(404).json({ error: 'CouponNotFound' });
    res.json(coupon);
  } catch {
    const found = memCoupons.find(c => c.id === req.params.id);
    if (!found) return res.status(404).json({ error: 'CouponNotFound' });
    res.json(found);
  }
});

// ─── POST /coupons ────────────────────────────────────────────────────────────
router.post('/', validate([
  body('code').trim().notEmpty().withMessage('Coupon code is required'),
  body('type').isIn(['percentage', 'fixed']).withMessage('type must be percentage or fixed'),
  body('value').isFloat({ min: 0 }).withMessage('value must be >= 0'),
  body('duration').isIn(['once', 'repeating', 'forever']).withMessage('duration must be once, repeating, or forever'),
  body('duration_months').optional().isInt({ min: 1 }).withMessage('duration_months must be >= 1'),
  body('max_redemptions').optional().isInt({ min: 1 }).withMessage('max_redemptions must be >= 1'),
]), async (req: Request, res: Response) => {
  try {
    const { code, type, value, duration, duration_months, max_redemptions } = req.body;
    const coupon = await queryOne(
      `INSERT INTO coupons (tenant_id, code, type, value, duration, duration_months, max_redemptions)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [getTenantId(req), code.toUpperCase(), type, value, duration, duration_months || null, max_redemptions || null]
    );
    res.status(201).json(coupon);
  } catch (err: any) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'DuplicateCoupon', message: 'A coupon with this code already exists.' });
    }
    // Fallback: create in memory and return
    const newCoupon = {
      id: `coupon_${uuidv4().slice(0, 8)}`,
      code: req.body.code.toUpperCase(),
      type: req.body.type,
      value: req.body.value,
      duration: req.body.duration,
      duration_months: req.body.duration_months || null,
      max_redemptions: req.body.max_redemptions || null,
      active: true,
      redemptions: 0,
      created_at: new Date().toISOString(),
    };
    memCoupons.unshift(newCoupon);
    res.status(201).json(newCoupon);
  }
});

// ─── POST /coupons/:id/apply ─────────────────────────────────────────────────
router.post('/:id/apply', validate([
  body('subscription_id').isUUID().withMessage('Valid subscription_id required'),
]), async (req: Request, res: Response) => {
  try {
    const { subscription_id } = req.body;
    const coupon = await queryOne(
      `UPDATE coupons SET redemptions = redemptions + 1 WHERE id = $1 AND tenant_id = $2 AND active = TRUE RETURNING *`,
      [req.params.id, getTenantId(req)]
    );
    if (!coupon) {
      // Fallback
      const mem = memCoupons.find(c => c.id === req.params.id);
      if (!mem) return res.status(404).json({ error: 'CouponNotFound' });
      mem.redemptions += 1;
      return res.json({ success: true, coupon: mem, subscription_id, applied_at: new Date().toISOString() });
    }
    res.json({ success: true, coupon, subscription_id, applied_at: new Date().toISOString() });
  } catch {
    const mem = memCoupons.find(c => c.id === req.params.id);
    if (!mem) return res.status(404).json({ error: 'CouponNotFound' });
    res.json({ success: true, coupon: mem, subscription_id: req.body.subscription_id, applied_at: new Date().toISOString() });
  }
});

// ─── DELETE /coupons/:id (deactivate) ────────────────────────────────────────
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const coupon = await queryOne(
      `UPDATE coupons SET active = FALSE, updated_at = NOW() WHERE id = $1 AND tenant_id = $2 RETURNING id`,
      [req.params.id, getTenantId(req)]
    );
    if (!coupon) {
      const idx = memCoupons.findIndex(c => c.id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'CouponNotFound' });
      memCoupons[idx].active = false;
      return res.json({ archived: true, id: req.params.id });
    }
    res.json({ archived: true, id: req.params.id });
  } catch {
    res.status(500).json({ error: 'InternalError' });
  }
});

export default router;
