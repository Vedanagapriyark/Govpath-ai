import type { NextFunction, Request, Response } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifySessionToken } from '../lib/authCrypto.ts';
import { findUserByUid, getOrCreateFirebaseUser } from '../db/repository.ts';

export interface AuthenticatedDbUser {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: string;
}

export interface AuthRequest extends Request {
  dbUser?: AuthenticatedDbUser;
}

async function resolveUserFromToken(token: string): Promise<AuthenticatedDbUser | null> {
  // 1. Check local HMAC session token (email/password users)
  if (token.startsWith('gp_')) {
    const session = verifySessionToken(token);
    if (!session) return null;
    const dbRow = await findUserByUid(session.uid);
    if (!dbRow) return null;
    return {
      id: dbRow.id,
      uid: dbRow.uid,
      email: dbRow.email,
      name: dbRow.name,
      role: dbRow.role,
    };
  }

  // 2. Verify Firebase ID Token (Google Sign-In users)
  const decoded = await adminAuth.verifyIdToken(token);
  if (!decoded.uid || !decoded.email) return null;
  const dbRow = await getOrCreateFirebaseUser(decoded.uid, decoded.email, decoded.name);
  return {
    id: dbRow.id,
    uid: dbRow.uid,
    email: dbRow.email,
    name: dbRow.name,
    role: dbRow.role,
  };
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token missing.' });
    return;
  }

  try {
    const user = await resolveUserFromToken(token);
    if (!user) {
      res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
      return;
    }
    req.dbUser = user;
    next();
  } catch (error) {
    console.error('Auth verification failed:', error);
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
};

export const optionalAuth = async (req: AuthRequest, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    next();
    return;
  }

  try {
    const user = await resolveUserFromToken(token);
    if (user) {
      req.dbUser = user;
    }
  } catch {
    // Proceed unauthenticated for optional routes
  }
  next();
};

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.dbUser || req.dbUser.role !== 'admin') {
    res.status(403).json({ error: 'Administrator permission required.' });
    return;
  }
  next();
};
