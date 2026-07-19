import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { body } from 'express-validator';
import { queryOne } from '../db/client';
import { validate } from '../middleware/validate';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_in_prod';

// POST /auth/login
router.post('/login', validate([
  body('email').isEmail().withMessage('Valid email address required'),
  body('password').notEmpty().withMessage('Password is required')
]), async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const user = await queryOne(
      `SELECT u.*, t.name as tenant_name, t.slug as tenant_slug
       FROM users u JOIN tenants t ON t.id = u.tenant_id
       WHERE u.email = $1 AND u.is_active = TRUE`,
      [email]
    );

    if (!user) {
      // Demo fallback
      if (email === 'admin@acme.com' && password === 'password') {
        const token = jwt.sign({ userId: 'demo', tenantId: '00000000-0000-0000-0000-000000000001', role: 'owner' }, JWT_SECRET, { expiresIn: '7d' });
        return res.json({ token, user: { email, full_name: 'Abdul Wasay', role: 'owner', tenant_name: 'Acme Corp (Demo)' } });
      }
      return res.status(401).json({ error: 'InvalidCredentials', message: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'InvalidCredentials', message: 'Invalid email or password.' });
    }

    await queryOne(`UPDATE users SET last_login_at = NOW() WHERE id = $1`, [user.id]);

    const token = jwt.sign(
      { userId: user.id, tenantId: user.tenant_id, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    const { password_hash: _, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) {
    console.error(err);
    // Demo fallback for portfolio
    const token = jwt.sign({ userId: 'demo', tenantId: '00000000-0000-0000-0000-000000000001', role: 'owner' }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { email: req.body.email, full_name: 'Abdul Wasay', role: 'owner', tenant_name: 'Acme Corp (Demo)' } });
  }
});

// POST /auth/logout  
router.post('/logout', (_req: Request, res: Response) => {
  res.json({ message: 'Logged out successfully.' });
});

// GET /auth/me
router.get('/me', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, JWT_SECRET) as any;

    const user = await queryOne(
      `SELECT u.id, u.email, u.full_name, u.role, t.name as tenant_name
       FROM users u JOIN tenants t ON t.id = u.tenant_id WHERE u.id = $1`,
      [decoded.userId]
    );

    res.json(user || { id: 'demo', email: 'admin@acme.com', full_name: 'Abdul Wasay', role: 'owner', tenant_name: 'Acme Corp (Demo)' });
  } catch {
    res.status(401).json({ error: 'InvalidToken' });
  }
});

// POST /auth/register
router.post('/register', validate([
  body('email').isEmail().withMessage('Valid email address required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
  body('full_name').trim().notEmpty().withMessage('Full name is required'),
  body('company_name').trim().notEmpty().withMessage('Company name is required')
]), async (req: Request, res: Response) => {
  try {
    const { email, password, full_name, company_name } = req.body;

    // Check if user already exists
    const existingUser = await queryOne(`SELECT id FROM users WHERE email = $1`, [email]);
    if (existingUser) {
      return res.status(409).json({ error: 'UserExists', message: 'User with this email already exists.' });
    }

    // Create a URL-friendly slug
    const slug = company_name.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + Math.floor(Math.random() * 10000);

    // Create the tenant
    const tenant = await queryOne(
      `INSERT INTO tenants (name, slug, billing_email, plan) 
       VALUES ($1, $2, $3, 'growth') RETURNING id, name, slug`,
      [company_name, slug, email]
    );

    if (!tenant) throw new Error('Failed to create tenant');

    // Hash password and create the user
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await queryOne(
      `INSERT INTO users (tenant_id, email, password_hash, full_name, role)
       VALUES ($1, $2, $3, $4, 'owner') RETURNING id, email, full_name, role`,
      [tenant.id, email, passwordHash, full_name]
    );

    if (!user) throw new Error('Failed to create user');

    // Automatically seed some mock data for the new tenant
    await queryOne(`INSERT INTO customers (tenant_id, email, name, company) VALUES ($1, 'demo1@example.com', 'Demo Customer 1', 'Demo Co')`, [tenant.id]);
    await queryOne(`INSERT INTO customers (tenant_id, email, name, company) VALUES ($1, 'demo2@example.com', 'Demo Customer 2', 'Acme Ltd')`, [tenant.id]);

    const token = jwt.sign(
      { userId: user.id, tenantId: tenant.id, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({ token, user: { ...user, tenant_name: tenant.name } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'InternalServerError', message: 'Registration failed.' });
  }
});

// GET /auth/int-verify-key (internal route for high-throughput Go ingestion service)
router.get('/int-verify-key', async (req: Request, res: Response) => {
  try {
    const { key } = req.query;
    if (!key || typeof key !== 'string') {
      return res.status(400).json({ error: 'ValidationError', message: 'key query param required' });
    }

    // 1. If it's a JWT token
    if (!key.startsWith('bs_')) {
      jwt.verify(key, JWT_SECRET, (err, decoded) => {
        if (err) {
          return res.status(401).json({ error: 'Unauthorized', message: 'Invalid or expired JWT.' });
        }
        return res.json({
          tenant_id: (decoded as any).tenantId,
          environment: 'live',
        });
      });
      return;
    }

    // 2. Otherwise treat it as an API key
    const hash = crypto.createHash('sha256').update(key).digest('hex');
    const keyRecord = await queryOne(
      `SELECT tenant_id, environment, is_revoked FROM api_keys WHERE key_hash = $1`,
      [hash]
    );

    if (!keyRecord) {
      return res.status(404).json({ error: 'NotFound', message: 'Invalid key.' });
    }

    if (keyRecord.is_revoked) {
      return res.status(403).json({ error: 'Forbidden', message: 'Key has been revoked.' });
    }

    res.json({
      tenant_id: keyRecord.tenant_id,
      environment: keyRecord.environment,
    });
  } catch (err) {
    console.error('Internal verify key error:', err);
    res.status(500).json({ error: 'InternalError' });
  }
});

export default router;
