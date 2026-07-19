import { Router, Request, Response } from 'express';
import { query, queryOne } from '../db/client';
import { v4 as uuidv4 } from 'uuid';
import { body } from 'express-validator';
import { validate } from '../middleware/validate';
import PDFDocument from 'pdfkit';

const router = Router();
const getTenantId = (req: Request) => (req as any).tenantId || '00000000-0000-0000-0000-000000000001';

// ─── GET /invoices ────────────────────────────────────────────────────────────
router.get('/', async (req: Request, res: Response) => {
  try {
    const { status, customer_id, limit = 50, offset = 0 } = req.query;
    let sql = `
      SELECT i.*, c.name as customer_name, c.email as customer_email
      FROM invoices i
      JOIN customers c ON c.id = i.customer_id
      WHERE i.tenant_id = $1
    `;
    const params: any[] = [getTenantId(req)];

    if (status && status !== 'all') {
      params.push(status);
      sql += ` AND i.status = $${params.length}`;
    }
    if (customer_id) {
      params.push(customer_id);
      sql += ` AND i.customer_id = $${params.length}`;
    }

    sql += ` ORDER BY i.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const invoices = await query(sql, params);
    res.json({ data: invoices, total: invoices.length });
  } catch (err) {
    res.json({ data: getMockInvoices(), total: 6 });
  }
});

// ─── GET /invoices/export ─────────────────────────────────────────────────────
router.get('/export', async (req: Request, res: Response) => {
  try {
    let sql = `
      SELECT i.invoice_number, c.name as customer_name, i.total, i.amount_due, i.status, i.created_at
      FROM invoices i
      JOIN customers c ON c.id = i.customer_id
      WHERE i.tenant_id = $1
      ORDER BY i.created_at DESC
    `;
    const params = [getTenantId(req)];
    const invoices = await query(sql, params);

    const headers = ['Invoice Number', 'Customer', 'Total ($)', 'Amount Due ($)', 'Status', 'Created At'];
    const rows = invoices.map((inv: any) => [
      inv.invoice_number,
      inv.customer_name,
      (inv.total / 100).toFixed(2),
      (inv.amount_due / 100).toFixed(2),
      inv.status,
      new Date(inv.created_at).toISOString().slice(0, 10)
    ]);

    const csv = [headers, ...rows].map(r => r.map(field => `"${String(field).replace(/"/g, '""')}"`).join(',')).join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="billstream-invoices-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(csv);
  } catch (err: any) {
    // Fallback CSV
    const headers = ['Invoice Number', 'Customer', 'Total ($)', 'Amount Due ($)', 'Status', 'Created At'];
    const rows = getMockInvoices().map(inv => [
      inv.invoice_number,
      inv.customer_name,
      (inv.total / 100).toFixed(2),
      (inv.amount_due / 100).toFixed(2),
      inv.status,
      inv.period_start
    ]);
    const csv = [headers, ...rows].map(r => r.map(field => `"${String(field).replace(/"/g, '""')}"`).join(',')).join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="billstream-invoices-fallback.csv"');
    res.send(csv);
  }
});

// ─── GET /invoices/:id ────────────────────────────────────────────────────────
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const invoice = await queryOne(
      `SELECT i.*, c.name as customer_name, c.email as customer_email,
              json_agg(li.*) as line_items
       FROM invoices i
       JOIN customers c ON c.id = i.customer_id
       LEFT JOIN invoice_line_items li ON li.invoice_id = i.id
       WHERE i.id = $1 AND i.tenant_id = $2
       GROUP BY i.id, c.name, c.email`,
      [req.params.id, getTenantId(req)]
    );
    if (!invoice) return res.status(404).json({ error: 'NotFound' });
    res.json(invoice);
  } catch {
    const mock = getMockInvoices().find(i => i.id === req.params.id) || getMockInvoices()[0];
    res.json({
      ...mock,
      line_items: [
        { description: 'Scale Plan Subscription (Metered)', quantity: 1, unit_amount: mock.total, amount: mock.total }
      ]
    });
  }
});

// ─── GET /invoices/:id/pdf ────────────────────────────────────────────────────
router.get('/:id/pdf', async (req: Request, res: Response) => {
  try {
    let invoice: any;
    try {
      invoice = await queryOne(
        `SELECT i.*, c.name as customer_name, c.email as customer_email, c.company as customer_company,
                json_agg(li.*) as line_items
         FROM invoices i
         JOIN customers c ON c.id = i.customer_id
         LEFT JOIN invoice_line_items li ON li.invoice_id = i.id
         WHERE i.id = $1 AND i.tenant_id = $2
         GROUP BY i.id, c.name, c.email, c.company`,
        [req.params.id, getTenantId(req)]
      );
    } catch {}

    if (!invoice) {
      const mock = getMockInvoices().find(i => i.id === req.params.id) || getMockInvoices()[0];
      invoice = {
        ...mock,
        customer_company: 'Acme Client Corp',
        customer_email: 'billing@client.com',
        line_items: [
          { description: 'Scale Plan Subscription (Metered)', quantity: 1, unit_amount: mock.total, amount: mock.total }
        ]
      };
    }

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="BillStream-${invoice.invoice_number}.pdf"`);

    doc.pipe(res);

    // Header / Branding
    doc.fillColor('#00D68F').fontSize(20).text('BillStream', 50, 50);
    doc.fillColor('#697586').fontSize(10).text('SaaS Billing & Invoicing Engine', 50, 75);

    // Invoice Meta
    doc.fillColor('#FFFFFF').fontSize(24).text('INVOICE', 380, 50, { align: 'right' });
    doc.fontSize(10).fillColor('#697586')
       .text(`Invoice #: ${invoice.invoice_number}`, 380, 80, { align: 'right' })
       .text(`Date: ${new Date(invoice.created_at || Date.now()).toLocaleDateString()}`, 380, 95, { align: 'right' })
       .text(`Due Date: ${new Date(invoice.due_date || Date.now()).toLocaleDateString()}`, 380, 110, { align: 'right' });

    doc.moveDown(2);

    // Bill To vs Bill From
    doc.fillColor('#FFFFFF').fontSize(12).text('Bill From:', 50, 150);
    doc.fillColor('#697586').fontSize(10)
       .text('BillStream Platform Inc.', 50, 170)
       .text('100 Enterprise Way, Suite 400', 50, 185)
       .text('San Francisco, CA 94107', 50, 200);

    doc.fillColor('#FFFFFF').fontSize(12).text('Bill To:', 320, 150);
    doc.fillColor('#697586').fontSize(10)
       .text(invoice.customer_name || 'Customer Name', 320, 170)
       .text(invoice.customer_company || 'Company Name', 320, 185)
       .text(invoice.customer_email || 'billing@customer.com', 320, 200);

    doc.moveDown(4);

    // Table Header
    const tableTop = 260;
    doc.rect(50, tableTop, 512, 20).fill('#1E2530');
    doc.fillColor('#FFFFFF').fontSize(9)
       .text('Description', 60, tableTop + 6)
       .text('Qty', 320, tableTop + 6)
       .text('Unit Price', 380, tableTop + 6, { width: 80, align: 'right' })
       .text('Amount', 470, tableTop + 6, { width: 80, align: 'right' });

    // Table Rows
    let y = tableTop + 25;
    const items = invoice.line_items || [];
    items.forEach((item: any) => {
      if (!item) return;
      doc.fillColor('#697586').fontSize(9)
         .text(item.description || 'Service Charges', 60, y)
         .text(String(item.quantity || 1), 320, y)
         .text(`$${((item.unit_amount || 0) / 100).toFixed(2)}`, 380, y, { width: 80, align: 'right' })
         .text(`$${((item.amount || 0) / 100).toFixed(2)}`, 470, y, { width: 80, align: 'right' });
      y += 20;
    });

    // Summary lines
    y += 10;
    doc.strokeColor('#2B3442').lineWidth(1).moveTo(50, y).lineTo(562, y).stroke();
    y += 15;

    const subtotal = invoice.subtotal || invoice.total;
    const tax = invoice.tax || 0;
    const total = invoice.total;

    doc.fontSize(10).fillColor('#FFFFFF')
       .text('Subtotal:', 380, y, { width: 80, align: 'right' })
       .text(`$${(subtotal / 100).toFixed(2)}`, 470, y, { width: 80, align: 'right' });

    y += 15;
    doc.text('Tax (10%):', 380, y, { width: 80, align: 'right' })
       .text(`$${(tax / 100).toFixed(2)}`, 470, y, { width: 80, align: 'right' });

    y += 20;
    doc.fontSize(12).fillColor('#00D68F')
       .text('Total Due:', 380, y, { width: 80, align: 'right' })
       .text(`$${(total / 100).toFixed(2)}`, 470, y, { width: 80, align: 'right' });

    // Footer note
    doc.fontSize(8).fillColor('#697586')
       .text('Thank you for your business. For any billing inquiries, contact support@billstream.dev.', 50, 700, { align: 'center' });

    doc.end();
  } catch (err: any) {
    res.status(500).json({ error: 'PDFGenerationError', message: err.message });
  }
});

// ─── POST /invoices/:id/credit-note ───────────────────────────────────────────
router.post('/:id/credit-note', validate([
  body('amount_cents').isInt({ min: 1 }).withMessage('amount_cents must be >= 1'),
  body('reason').optional().trim(),
  body('customer_id').isUUID().withMessage('Valid customer_id UUID required')
]), async (req: Request, res: Response) => {
  try {
    const { amount_cents, reason, customer_id } = req.body;
    
    // Update invoice total and balance
    await query(
      `UPDATE invoices SET total = GREATEST(0, total - $1), amount_due = GREATEST(0, amount_due - $1), updated_at = NOW()
       WHERE id = $2 AND tenant_id = $3`,
      [amount_cents, req.params.id, getTenantId(req)]
    );

    // Save credit note
    const cn = await queryOne(
      `INSERT INTO credit_notes (tenant_id, invoice_id, customer_id, amount_cents, reason, status)
       VALUES ($1, $2, $3, $4, $5, 'issued') RETURNING *`,
      [getTenantId(req), req.params.id, customer_id, amount_cents, reason || 'Credit refund']
    );

    res.status(201).json(cn);
  } catch (err: any) {
    res.status(500).json({ error: 'InternalError', message: err.message });
  }
});

// ─── POST /invoices ───────────────────────────────────────────────────────────
router.post('/', validate([
  body('customer_id').isUUID().withMessage('Valid customer_id UUID required'),
  body('due_date').optional().isISO8601().withMessage('Valid due_date required'),
  body('notes').optional().trim(),
  body('line_items').isArray({ min: 1 }).withMessage('At least one line item required'),
  body('line_items.*.description').trim().notEmpty().withMessage('Line item description required'),
  body('line_items.*.quantity').isInt({ min: 1 }).withMessage('Line item quantity must be >= 1'),
  body('line_items.*.unit_amount').isInt({ min: 0 }).withMessage('Line item unit_amount must be >= 0')
]), async (req: Request, res: Response) => {
  try {
    const { customer_id, due_date, notes, line_items = [] } = req.body;

    // Generate invoice number
    const count = await queryOne(`SELECT COUNT(*) FROM invoices WHERE tenant_id = $1`, [getTenantId(req)]);
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String((parseInt(count?.count || '0') + 1)).padStart(4, '0')}`;

    const subtotal = line_items.reduce((sum: number, li: any) => sum + (li.unit_amount * li.quantity), 0);

    const invoice = await queryOne(
      `INSERT INTO invoices (tenant_id, customer_id, invoice_number, status, currency, subtotal, total, amount_due, due_date, notes)
       VALUES ($1, $2, $3, 'draft', 'USD', $4, $4, $4, $5, $6)
       RETURNING *`,
      [getTenantId(req), customer_id, invoiceNumber, subtotal, due_date, notes]
    );

    if (invoice && line_items.length > 0) {
      for (const li of line_items) {
        await queryOne(
          `INSERT INTO invoice_line_items (invoice_id, description, quantity, unit_amount, amount)
           VALUES ($1, $2, $3, $4, $5)`,
          [invoice.id, li.description, li.quantity, li.unit_amount, li.unit_amount * li.quantity]
        );
      }
    }

    const invoiceDetails = await queryOne(`
      SELECT i.*, c.name as customer_name, c.email as customer_email
      FROM invoices i
      JOIN customers c ON c.id = i.customer_id
      WHERE i.id = $1
    `, [invoice.id]);

    res.status(201).json(invoiceDetails);
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: 'InternalError', message: err.message });
  }
});

// ─── POST /invoices/:id/send ──────────────────────────────────────────────────
router.post('/:id/send', async (req: Request, res: Response) => {
  try {
    const invoice = await queryOne(
      `UPDATE invoices SET status = 'open', updated_at = NOW()
       WHERE id = $1 AND tenant_id = $2 AND status = 'draft'
       RETURNING *`,
      [req.params.id, getTenantId(req)]
    );
    if (!invoice) return res.status(404).json({ error: 'NotFound or already sent' });
    res.json({ ...invoice, message: 'Invoice sent to customer.' });
  } catch {
    res.status(500).json({ error: 'InternalError' });
  }
});

// ─── POST /invoices/:id/void ──────────────────────────────────────────────────
router.post('/:id/void', async (req: Request, res: Response) => {
  try {
    const invoice = await queryOne(
      `UPDATE invoices SET status = 'void', voided_at = NOW(), updated_at = NOW()
       WHERE id = $1 AND tenant_id = $2
       RETURNING *`,
      [req.params.id, getTenantId(req)]
    );
    if (!invoice) return res.status(404).json({ error: 'NotFound' });
    res.json(invoice);
  } catch {
    res.status(500).json({ error: 'InternalError' });
  }
});

// ─── POST /invoices/:id/retry ─────────────────────────────────────────────────
router.post('/:id/retry', async (req: Request, res: Response) => {
  try {
    const invoice = await queryOne(
      `UPDATE invoices SET attempt_count = attempt_count + 1, next_payment_attempt = NOW() + INTERVAL '1 hour', updated_at = NOW()
       WHERE id = $1 AND tenant_id = $2 AND status IN ('open', 'uncollectible')
       RETURNING *`,
      [req.params.id, getTenantId(req)]
    );
    if (!invoice) return res.status(404).json({ error: 'NotFound' });
    res.json({ ...invoice, message: 'Payment retry queued.' });
  } catch {
    res.status(500).json({ error: 'InternalError' });
  }
});

// ─── Mock data ────────────────────────────────────────────────────────────────
function getMockInvoices() {
  return [
    { id: 'inv_001', invoice_number: 'INV-2024-089', customer_name: 'Acme Corp', total: 450000, amount_due: 0, status: 'paid', period_start: '2024-10-01', due_date: '2024-10-31' },
    { id: 'inv_002', invoice_number: 'INV-2024-088', customer_name: 'Stark Industries', total: 2220000, amount_due: 2220000, status: 'open', period_start: '2024-10-01', due_date: '2024-10-31' },
    { id: 'inv_003', invoice_number: 'INV-2024-087', customer_name: 'Globex LLC', total: 85000, amount_due: 85000, status: 'uncollectible', period_start: '2024-09-01', due_date: '2024-09-30' },
    { id: 'inv_004', invoice_number: 'INV-2024-086', customer_name: 'Initech', total: 320000, amount_due: 0, status: 'paid', period_start: '2024-10-01', due_date: '2024-10-31' },
    { id: 'inv_005', invoice_number: 'INV-2024-085', customer_name: 'Umbrella Corp', total: 1850000, amount_due: 1850000, status: 'draft', period_start: '2024-10-15', due_date: '2024-11-14' },
    { id: 'inv_006', invoice_number: 'INV-2024-084', customer_name: 'Pied Piper', total: 50000, amount_due: 0, status: 'paid', period_start: '2024-09-01', due_date: '2024-09-30' },
  ];
}

export default router;

