import { Router, Request, Response } from 'express';
import { queryOne } from '../db/client';
import { v4 as uuidv4 } from 'uuid';
import { body } from 'express-validator';
import { validate } from '../middleware/validate';

const router = Router();
const getTenantId = (req: Request) => (req as any).tenantId || '00000000-0000-0000-0000-000000000001';

// ─── Simulated card data pool ─────────────────────────────────────────────────
const DEMO_CARDS = [
  { brand: 'Visa', last4: '4242', exp: '12/27', country: 'US' },
  { brand: 'Mastercard', last4: '5555', exp: '08/26', country: 'GB' },
  { brand: 'Amex', last4: '0005', exp: '03/28', country: 'US' },
  { brand: 'Visa', last4: '4000', exp: '11/26', country: 'DE' },
];

// ─── POST /payments/charge ───────────────────────────────────────────────────
// Simulates triggering a Stripe payment charge for an invoice
router.post('/charge', validate([
  body('invoice_id').isUUID().withMessage('Valid invoice_id UUID required'),
  body('amount_cents').isInt({ min: 1 }).withMessage('amount_cents must be >= 1'),
  body('currency').optional().isLength({ min: 3, max: 3 }).withMessage('Currency must be a 3-letter code'),
  body('customer_id').isUUID().withMessage('Valid customer_id UUID required')
]), async (req: Request, res: Response) => {
  try {
    const { invoice_id, amount_cents, currency = 'USD', customer_id } = req.body;

    // Simulate a ~5% failure rate for realism
    const isFailure = Math.random() < 0.05;

    if (isFailure) {
      return res.status(402).json({
        error: 'PaymentFailed',
        code: 'card_declined',
        decline_code: 'insufficient_funds',
        message: 'Your card has insufficient funds.',
        invoice_id,
        gateway: 'stripe',
        gateway_request_id: `req_${uuidv4().replace(/-/g, '').slice(0, 14)}`,
      });
    }

    const card = DEMO_CARDS[Math.floor(Math.random() * DEMO_CARDS.length)];
    const chargeId = `ch_${uuidv4().replace(/-/g, '').slice(0, 24)}`;
    const balanceTxId = `txn_${uuidv4().replace(/-/g, '').slice(0, 24)}`;
    const now = new Date().toISOString();

    // Update invoice status to paid in DB (best-effort)
    await queryOne(
      `UPDATE invoices SET status = 'paid', amount_due = 0, updated_at = NOW()
       WHERE id = $1 AND tenant_id = $2`,
      [invoice_id, getTenantId(req)]
    ).catch(() => null);

    res.json({
      success: true,
      charge_id: chargeId,
      balance_transaction: balanceTxId,
      amount: amount_cents,
      amount_captured: amount_cents,
      currency: currency.toLowerCase(),
      status: 'succeeded',
      gateway: 'stripe',
      gateway_environment: 'live',
      payment_method: {
        type: 'card',
        card: {
          brand: card.brand,
          last4: card.last4,
          exp_month: card.exp.split('/')[0],
          exp_year: `20${card.exp.split('/')[1]}`,
          country: card.country,
          funding: 'credit',
        },
      },
      invoice_id,
      customer_id,
      receipt_url: `https://pay.stripe.com/receipts/${chargeId}`,
      created: now,
      metadata: {
        billstream_invoice_id: invoice_id,
        billstream_tenant: getTenantId(req),
      },
    });
  } catch (err: any) {
    console.error('Payment charge error:', err);
    res.status(500).json({ error: 'PaymentError', message: err.message });
  }
});

// ─── POST /payments/sync-accounting ─────────────────────────────────────────
// Simulates syncing a paid invoice to NetSuite / QuickBooks
router.post('/sync-accounting', validate([
  body('invoice_id').isUUID().withMessage('Valid invoice_id UUID required'),
  body('amount_cents').isInt({ min: 1 }).withMessage('amount_cents must be >= 1'),
  body('currency').optional().isLength({ min: 3, max: 3 }).withMessage('Currency must be a 3-letter code'),
  body('customer_name').trim().notEmpty().withMessage('customer_name is required'),
  body('erp').optional().isIn(['netsuite', 'quickbooks']).withMessage('ERP must be netsuite or quickbooks')
]), async (req: Request, res: Response) => {
  try {
    const { invoice_id, amount_cents, currency = 'USD', customer_name, erp = 'netsuite' } = req.body;

    // Simulate a processing delay (already handled client-side)
    const journalEntryId = `JE-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 90000 + 10000))}`;
    const glCode = '4000'; // Revenue account
    const arCode = '1200'; // Accounts Receivable
    const now = new Date().toISOString();

    const erpName = erp === 'quickbooks' ? 'QuickBooks Online' : 'NetSuite';
    const erpRef = erp === 'quickbooks'
      ? `QB-${uuidv4().replace(/-/g, '').slice(0, 8).toUpperCase()}`
      : `NS-${uuidv4().replace(/-/g, '').slice(0, 8).toUpperCase()}`;

    res.json({
      success: true,
      sync_id: uuidv4(),
      erp: erpName,
      erp_reference: erpRef,
      journal_entry_id: journalEntryId,
      journal_entry: {
        id: journalEntryId,
        memo: `BillStream invoice sync — ${invoice_id}`,
        created_at: now,
        lines: [
          {
            account: arCode,
            account_name: 'Accounts Receivable',
            debit: amount_cents,
            credit: 0,
            description: `AR — ${customer_name || 'Customer'} invoice payment`,
          },
          {
            account: glCode,
            account_name: 'SaaS Revenue',
            debit: 0,
            credit: amount_cents,
            description: 'Recognized SaaS subscription revenue',
          },
        ],
        currency: currency.toUpperCase(),
        exchange_rate: 1.0,
        period: now.split('T')[0].slice(0, 7), // YYYY-MM
      },
      invoice_id,
      synced_at: now,
      status: 'posted',
    });
  } catch (err: any) {
    res.status(500).json({ error: 'AccountingSyncError', message: err.message });
  }
});

// ─── GET /payments/history ────────────────────────────────────────────────────
// Returns simulated payment history
router.get('/history', async (_req: Request, res: Response) => {
  const now = Date.now();
  res.json({
    data: [
      { id: `ch_${uuidv4().replace(/-/g, '').slice(0, 16)}`, amount: 450000, status: 'succeeded', customer: 'Acme Corp', card_last4: '4242', brand: 'Visa', created_at: new Date(now - 86400000).toISOString() },
      { id: `ch_${uuidv4().replace(/-/g, '').slice(0, 16)}`, amount: 1220000, status: 'succeeded', customer: 'Stark Industries', card_last4: '5555', brand: 'Mastercard', created_at: new Date(now - 2 * 86400000).toISOString() },
      { id: `ch_${uuidv4().replace(/-/g, '').slice(0, 16)}`, amount: 85000, status: 'failed', customer: 'Globex LLC', card_last4: '0000', brand: 'Visa', created_at: new Date(now - 4 * 86400000).toISOString(), failure_code: 'card_declined' },
      { id: `ch_${uuidv4().replace(/-/g, '').slice(0, 16)}`, amount: 320000, status: 'succeeded', customer: 'Initech', card_last4: '0005', brand: 'Amex', created_at: new Date(now - 5 * 86400000).toISOString() },
    ],
  });
});

export default router;
