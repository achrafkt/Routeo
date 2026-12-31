import type { Role } from '@prisma/client';
import type { RequestHandler } from 'express';
import { ApiError } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import { readSessionToken, SESSION_COOKIE } from '../lib/session.js';

const unauthenticated = () => new ApiError(401, 'UNAUTHENTICATED', 'Authentification requise');

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token: unknown = req.cookies?.[SESSION_COOKIE];
  const userId = typeof token === 'string' ? readSessionToken(token) : null;
  if (!userId) throw unauthenticated();

  // Relu en base : un compte supprimé ou un rôle modifié prend effet immédiatement.
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, agencyId: true, carrierId: true },
  });
  if (!user) throw unauthenticated();

  req.user = user;
  next();
};

/** À placer après requireAuth. */
export function requireRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) throw unauthenticated();
    if (!roles.includes(req.user.role)) {
      throw new ApiError(403, 'FORBIDDEN', 'Accès refusé');
    }
    next();
  };
}
