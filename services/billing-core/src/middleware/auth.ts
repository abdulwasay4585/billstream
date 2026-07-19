import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { queryOne } from '../db/client';

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_change_in_prod';
export const DEMO_TENANT = '00000000-0000-0000-0000-000000000001';

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    tenantId: string;
    role: string;
  };
  tenantId?: string;
  isApiKey?: boolean;
}

export const authenticate = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  let authHeader = req.headers.authorization;

  if (!authHeader && req.query.token) {
    authHeader = `Bearer ${req.query.token}`;
  }

  if (!authHeader) {
    return res.status(401).json({ error: 'Unauthorized', message: 'Authentication required.' });
  }

  // 1. JWT Token Authentication
  if (authHeader.startsWith('Bearer ') && !authHeader.includes('_sk_')) {
    const token = authHeader.split(' ')[1];
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
      if (err) {
        return res.status(403).json({ error: 'Forbidden', message: 'Invalid or expired token.' });
      }
      req.user = decoded as any;
      req.tenantId = (decoded as any).tenantId;
      req.isApiKey = false;
      next();
    });
    return;
  }

  // 2. Developer API Key Authentication
  if (authHeader.startsWith('Bearer ') || authHeader.startsWith('ApiKey ')) {
    const rawKey = authHeader.split(' ')[1];
    if (!rawKey.startsWith('bs_')) {
      return res.status(401).json({ error: 'Unauthorized', message: 'Invalid key format.' });
    }

    try {
      const hash = crypto.createHash('sha256').update(rawKey).digest('hex');
      const keyRecord = await queryOne(
        `SELECT tenant_id, environment, is_revoked FROM api_keys WHERE key_hash = $1`,
        [hash]
      );

      if (!keyRecord) {
        return res.status(401).json({ error: 'Unauthorized', message: 'Invalid API key.' });
      }

      if (keyRecord.is_revoked) {
        return res.status(403).json({ error: 'Forbidden', message: 'This API key has been revoked.' });
      }

      req.tenantId = keyRecord.tenant_id;
      req.isApiKey = true;
      
      // Update last used timestamp asynchronously
      queryOne(`UPDATE api_keys SET last_used_at = NOW() WHERE key_hash = $1`, [hash]).catch(() => null);

      next();
    } catch (err) {
      console.error('API key auth error:', err);
      res.status(500).json({ error: 'InternalError' });
    }
    return;
  }

  return res.status(401).json({ error: 'Unauthorized', message: 'Invalid authentication format.' });
};
