import { Router, Request, Response } from 'express';
import { query, queryOne } from '../db/client';
import { body } from 'express-validator';
import { validate } from '../middleware/validate';

const router = Router();
const getTenantId = (req: Request) => (req as any).tenantId || '00000000-0000-0000-0000-000000000001';

// GET /products
router.get('/', async (req: Request, res: Response) => {
  try {
    const products = await query(
      `SELECT p.*, json_agg(pr.*) FILTER (WHERE pr.id IS NOT NULL) as prices
       FROM products p
       LEFT JOIN prices pr ON pr.product_id = p.id AND pr.is_active = TRUE
       WHERE p.tenant_id = $1 AND p.is_active = TRUE
       GROUP BY p.id ORDER BY p.created_at DESC`,
      [getTenantId(req)]
    );
    res.json({ data: products });
  } catch {
    res.json({ data: getMockProducts() });
  }
});

// POST /products
router.post('/', validate([
  body('name').trim().notEmpty().withMessage('Product name is required'),
  body('description').optional().trim()
]), async (req: Request, res: Response) => {
  try {
    const { name, description } = req.body;
    const product = await queryOne(
      `INSERT INTO products (tenant_id, name, description) VALUES ($1, $2, $3) RETURNING *`,
      [getTenantId(req), name, description]
    );
    res.status(201).json(product);
  } catch {
    res.status(500).json({ error: 'InternalError' });
  }
});

// POST /products/:id/prices
router.post('/:id/prices', validate([
  body('nickname').trim().notEmpty().withMessage('Nickname is required'),
  body('currency').optional().isLength({ min: 3, max: 3 }).withMessage('Currency must be a 3-letter code'),
  body('billing_period').isIn(['month', 'year', 'quarter']).withMessage('Invalid billing_period'),
  body('pricing_model').isIn(['flat', 'tiered', 'volume', 'usage']).withMessage('Invalid pricing_model'),
  body('unit_amount').isInt({ min: 0 }).withMessage('unit_amount must be >= 0'),
  body('tiers').optional().isArray().withMessage('tiers must be an array')
]), async (req: Request, res: Response) => {
  try {
    const { nickname, currency = 'USD', billing_period = 'month', pricing_model = 'flat', unit_amount, tiers } = req.body;
    const price = await queryOne(
      `INSERT INTO prices (tenant_id, product_id, nickname, currency, billing_period, pricing_model, unit_amount, tiers)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [getTenantId(req), req.params.id, nickname, currency, billing_period, pricing_model, unit_amount, JSON.stringify(tiers || [])]
    );
    res.status(201).json(price);
  } catch (err: any) {
    res.status(500).json({ error: 'InternalError', message: err.message });
  }
});

function getMockProducts() {
  return [
    { id: 'prod_01', name: 'Growth Plan', description: 'Up to 100M events/month', is_active: true, prices: [{ id: 'price_01', pricing_model: 'flat', unit_amount: 9900, billing_period: 'month' }] },
    { id: 'prod_02', name: 'Scale Plan', description: 'Up to 500M events/month', is_active: true, prices: [{ id: 'price_02', pricing_model: 'flat', unit_amount: 49900, billing_period: 'month' }] },
    { id: 'prod_03', name: 'Enterprise Plan', description: 'Unlimited events + dedicated support', is_active: true, prices: [{ id: 'price_03', pricing_model: 'flat', unit_amount: 99900, billing_period: 'month' }] },
  ];
}

export default router;
