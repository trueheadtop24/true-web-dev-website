import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export type AuthUser = {
  userId: string;
  email: string;
  role: 'admin' | 'customer';
};

export type AuthedRequest = Request & { auth?: AuthUser };

export function signToken(payload: AuthUser, jwtSecret: string) {
  return jwt.sign(payload, jwtSecret, { expiresIn: '7d' });
}

export function requireAuth(jwtSecret: string) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing Authorization header' });
      return;
    }

    const token = header.slice('Bearer '.length);
    try {
      const decoded = jwt.verify(token, jwtSecret) as AuthUser;
      req.auth = decoded;
      next();
    } catch {
      res.status(401).json({ error: 'Invalid token' });
    }
  };
}

export function requireAdmin(jwtSecret: string) {
  const base = requireAuth(jwtSecret);
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    base(req, res, () => {
      if (req.auth?.role !== 'admin') {
        res.status(403).json({ error: 'Admin only' });
        return;
      }
      next();
    });
  };
}
