import type { CookieOptions } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export const COOKIE_NAME = 'pf_token';

// httpOnly: JavaScript no puede leer el token. sameSite: mitiga CSRF.
export const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: 'lax',
  path: '/',
};

export const cookieMaxAge = env.jwtExpiresHours * 60 * 60 * 1000;

export function signToken(userId: string, version: number): string {
  return jwt.sign({ v: version }, env.jwtSecret, {
    subject: userId,
    expiresIn: env.jwtExpiresHours * 60 * 60,
    algorithm: 'HS256',
  });
}

export function verifyToken(token: string): { userId: string; version: number } | null {
  try {
    const payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
    if (typeof payload !== 'object' || typeof payload.sub !== 'string') return null;
    return { userId: payload.sub, version: typeof payload.v === 'number' ? payload.v : 0 };
  } catch {
    return null;
  }
}
