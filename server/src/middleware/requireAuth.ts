import { NextFunction, Request, Response } from 'express';
import { verifyToken } from '../auth';

export interface AuthenticatedRequest extends Request {
  userId?: string;
  userEmail?: string;
}

export const requireAuth = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Nicht angemeldet.' });
    return;
  }

  const token = header.slice('Bearer '.length);
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Sitzung abgelaufen. Bitte erneut anmelden.' });
    return;
  }

  req.userId = payload.sub;
  req.userEmail = payload.email;
  next();
};
