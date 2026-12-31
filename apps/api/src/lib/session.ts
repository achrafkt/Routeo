import type { CookieOptions, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from './env.js';

export const SESSION_COOKIE = 'routeo_token';
const DURATION_SECONDS = 7 * 24 * 60 * 60;

const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.NODE_ENV === 'production',
  path: '/',
};

export function startSession(res: Response, userId: string): void {
  const token = jwt.sign({}, env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: userId,
    expiresIn: DURATION_SECONDS,
  });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: DURATION_SECONDS * 1000 });
}

export function endSession(res: Response): void {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}

/** Retourne l'identifiant de l'utilisateur, ou null si le jeton est invalide ou expiré. */
export function readSessionToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    return typeof payload === 'string' ? null : (payload.sub ?? null);
  } catch {
    return null;
  }
}
