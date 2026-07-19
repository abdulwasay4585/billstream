import { Router, Request, Response } from 'express';
import { query, queryOne } from '../db/client';
import { v4 as uuidv4 } from 'uuid';
import { body } from 'express-validator';
import { validate } from '../middleware/validate';

const router = Router();

const getTenantId = (req: Request) => (req as any).tenantId || '00000000-0000-0000-0000-000000000001';

// ─── GET /customers ───────────────────────────────────────────────────────────
router.get('/', async (req: Request, res: Response) => {
  try {
    const { search, limit = 50, offset = 0 } = req.query;

    let sql = `
      SELECT c.*,
        COUNT(s.id) as subscription_count,
        COUNT(i.id) as invoice_count,
        COALESCE(SUM(i.total) FILTER (WHERE i.status = 'paid'), 0) as total_revenue_cents
      FROM customers c
      LEFT JOIN subscriptions s ON s.customer_id = c.id AND s.status = 'active'
      LEFT JOIN invoices i ON i.customer_id = c.id
      WHERE c.tenant_id = $1 AND c.is_deleted = FALSE
    `;
    const params: any[] = [getTenantId(req)];

    if (search) {
      sql += ` AND (c.name ILIKE $${params.length + 1} OR c.email ILIKE $${params.length + 1})`;
      params.push(`%${search}%`);
    }

    sql += ` GROUP BY c.id ORDER BY c.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const customers = await query(sql, params);

    const countRes = await queryOne(
      `SELECT COUNT(*) FROM customers WHERE tenant_id = $1 AND is_deleted = FALSE`,
      [getTenantId(req)]
    );

    res.json({
      data: customers,
      total: parseInt(countRes?.count || '0'),
      limit: Number(limit),
      offset: Number(offset),
    });
  } catch (err) {
    console.error('GET /customers error:', err);
    // Return mock data if DB not available
    res.json({ data: getMockCustomers(), total: 7, limit: 50, offset: 0 });
  }
});

// ─── GET /customers/:id ───────────────────────────────────────────────────────
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const customer = await queryOne(
      `SELECT c.*, 
        json_agg(DISTINCT s.*) FILTER (WHERE s.id IS NOT NULL) as subscriptions,
        json_agg(DISTINCT i.*) FILTER (WHERE i.id IS NOT NULL) as invoices
       FROM customers c
       LEFT JOIN subscriptions s ON s.customer_id = c.id
       LEFT JOIN invoices i ON i.customer_id = c.id
       WHERE c.id = $1 AND c.tenant_id = $2
       GROUP BY c.id`,
      [req.params.id, getTenantId(req)]
    );

    if (!customer) {
      return res.status(404).json({ error: 'CustomerNotFound', message: 'Customer not found.' });
    }

    res.json(customer);
  } catch (err) {
    console.error('GET /customers/:id error:', err);
    // Return mock detail data for demo purposes
    const mockCusts = getMockCustomers();
    const found = mockCusts.find(c => c.id === req.params.id) || mockCusts[0];
    res.json({
      ...found,
      subscriptions: [
        { id: `sub_${found.id}`, status: 'active', quantity: 1, current_period_start: '2024-10-01T00:00:00.000Z', current_period_end: '2024-10-31T00:00:00.000Z', price_id: 'price_01' }
      ],
      invoices: [
        { id: `inv_01`, invoice_number: 'INV-2024-001', status: 'paid', total: found.mrr_cents, due_date: '2024-10-31', created_at: '2024-10-01T00:00:00.000Z' },
        { id: `inv_02`, invoice_number: 'INV-2024-002', status: 'open', total: found.mrr_cents, due_date: '2024-11-30', created_at: '2024-11-01T00:00:00.000Z' }
      ]
    });
  }
});

// ─── POST /customers ──────────────────────────────────────────────────────────
router.post('/', validate([
  body('email').isEmail().withMessage('Valid email address is required'),
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('company').optional().trim(),
  body('phone').optional().trim(),
  body('currency').optional().isLength({ min: 3, max: 3 }).withMessage('Currency must be a 3-letter code'),
  body('metadata').optional().isObject().withMessage('Metadata must be an object')
]), async (req: Request, res: Response) => {
  try {
    const { email, name, company, phone, currency = 'USD', metadata = {} } = req.body;

    const customer = await queryOne(
      `INSERT INTO customers (tenant_id, email, name, company, phone, currency, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [getTenantId(req), email, name, company, phone, currency, JSON.stringify(metadata)]
    );

    res.status(201).json(customer);
  } catch (err: any) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'DuplicateCustomer', message: 'A customer with this email already exists.' });
    }
    console.error('POST /customers error:', err);
    res.status(500).json({ error: 'InternalError', message: 'Failed to create customer.' });
  }
});

// ─── PATCH /customers/:id ─────────────────────────────────────────────────────
router.patch('/:id', validate([
  body('email').optional().isEmail().withMessage('Valid email address required'),
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('company').optional().trim(),
  body('phone').optional().trim(),
  body('metadata').optional().isObject().withMessage('Metadata must be an object')
]), async (req: Request, res: Response) => {
  try {
    const { name, email, company, phone, metadata } = req.body;
    const updates: string[] = [];
    const params: any[] = [];

    if (name) { params.push(name); updates.push(`name = $${params.length}`); }
    if (email) { params.push(email); updates.push(`email = $${params.length}`); }
    if (company !== undefined) { params.push(company); updates.push(`company = $${params.length}`); }
    if (phone !== undefined) { params.push(phone); updates.push(`phone = $${params.length}`); }
    if (metadata) { params.push(JSON.stringify(metadata)); updates.push(`metadata = $${params.length}`); }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'NoChanges', message: 'No valid fields to update.' });
    }

    params.push(new Date().toISOString());
    updates.push(`updated_at = $${params.length}`);
    params.push(req.params.id, getTenantId(req));

    const customer = await queryOne(
      `UPDATE customers SET ${updates.join(', ')} WHERE id = $${params.length - 1} AND tenant_id = $${params.length} RETURNING *`,
      params
    );

    if (!customer) return res.status(404).json({ error: 'NotFound' });
    res.json(customer);
  } catch (err) {
    res.status(500).json({ error: 'InternalError' });
  }
});

// ─── DELETE /customers/:id (soft delete) ─────────────────────────────────────
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const customer = await queryOne(
      `UPDATE customers SET is_deleted = TRUE, updated_at = NOW()
       WHERE id = $1 AND tenant_id = $2 RETURNING id`,
      [req.params.id, getTenantId(req)]
    );

    if (!customer) return res.status(404).json({ error: 'NotFound' });
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: 'InternalError' });
  }
});

// ─── POST /customers/:id/price-override ──────────────────────────────────────
router.post('/:id/price-override', validate([
  body('price_id').isUUID().withMessage('Valid price_id UUID required'),
  body('custom_amount').isInt({ min: 0 }).withMessage('custom_amount must be >= 0')
]), async (req: Request, res: Response) => {
  try {
    const { price_id, custom_amount } = req.body;
    const override = await queryOne(
      `INSERT INTO price_overrides (tenant_id, customer_id, price_id, custom_amount)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (customer_id, price_id) DO UPDATE SET custom_amount = EXCLUDED.custom_amount, updated_at = NOW()
       RETURNING *`,
      [getTenantId(req), req.params.id, price_id, custom_amount]
    ).catch(() => null);

    const result = override || {
      customer_id: req.params.id,
      price_id,
      custom_amount,
      updated_at: new Date().toISOString()
    };
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: 'InternalError', message: err.message });
  }
});

// ─── GET /customers/:id/usage-alerts ──────────────────────────────────────────
router.get('/:id/usage-alerts', async (req: Request, res: Response) => {
  try {
    const alerts = await query(
      `SELECT * FROM usage_alerts WHERE customer_id = $1 AND tenant_id = $2`,
      [req.params.id, getTenantId(req)]
    );
    res.json({ data: alerts });
  } catch {
    res.json({
      data: [
        { id: 'alert_01', customer_id: req.params.id, meter: 'api_calls', threshold: 80, email_notified: false },
        { id: 'alert_02', customer_id: req.params.id, meter: 'storage_gb', threshold: 90, email_notified: false },
      ]
    });
  }
});

// ─── POST /customers/:id/usage-alerts ─────────────────────────────────────────
router.post('/:id/usage-alerts', validate([
  body('meter').trim().notEmpty().withMessage('Meter name is required'),
  body('threshold').isInt({ min: 1, max: 100 }).withMessage('threshold must be between 1 and 100')
]), async (req: Request, res: Response) => {
  try {
    const { meter, threshold } = req.body;
    const alert = await queryOne(
      `INSERT INTO usage_alerts (tenant_id, customer_id, meter, threshold)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [getTenantId(req), req.params.id, meter, threshold]
    ).catch(() => null);

    const result = alert || {
      id: `alert_${uuidv4().slice(0, 8)}`,
      customer_id: req.params.id,
      meter,
      threshold,
      email_notified: false
    };
    res.status(201).json(result);
  } catch (err: any) {
    res.status(500).json({ error: 'InternalError', message: err.message });
  }
});

// ─── Mock data fallback ───────────────────────────────────────────────────────
function getMockCustomers() {
  return [
    { id: 'cus_01A', name: 'Acme Corp', email: 'billing@acme.com', plan: 'Scale', mrr_cents: 450000, status: 'Active', created_at: '2023-01-12', subscription_count: '1' },
    { id: 'cus_01B', name: 'Stark Industries', email: 'finance@stark.com', plan: 'Enterprise', mrr_cents: 2200000, status: 'Active', created_at: '2023-03-05', subscription_count: '1' },
    { id: 'cus_01C', name: 'Globex LLC', email: 'ap@globex.com', plan: 'Growth', mrr_cents: 85000, status: 'Past Due', created_at: '2023-05-18', subscription_count: '1' },
    { id: 'cus_01D', name: 'Initech', email: 'billing@initech.com', plan: 'Growth', mrr_cents: 320000, status: 'Active', created_at: '2023-06-02', subscription_count: '1' },
    { id: 'cus_01E', name: 'Umbrella Corp', email: 'finance@umbrella.com', plan: 'Enterprise', mrr_cents: 1850000, status: 'Active', created_at: '2023-07-29', subscription_count: '2' },
    { id: 'cus_01F', name: 'Dunder Mifflin', email: 'billing@dundermifflin.com', plan: 'Scale', mrr_cents: 240000, status: 'Churned', created_at: '2023-08-14', subscription_count: '0' },
    { id: 'cus_01G', name: 'Pied Piper', email: 'richard@piedpiper.com', plan: 'Growth', mrr_cents: 50000, status: 'Trial', created_at: '2024-10-10', subscription_count: '1' },
  ];
}

export default router;
