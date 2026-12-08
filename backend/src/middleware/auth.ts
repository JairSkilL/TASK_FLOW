import type { NextFunction, Request, Response } from 'express';
import { User } from '../models/User';
import { HttpError } from '../utils/httpError';
import { COOKIE_NAME, verifyToken } from '../utils/token';

// Verifica la sesión en cada petición y consulta al usuario en la base de datos, así que
// desactivar una cuenta o cambiar su clave surte efecto de inmediato.
// allowPending: permite pasar a quien todavía debe cambiar su contraseña temporal.
export function authenticate(allowPending: boolean) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const raw: unknown = req.cookies?.[COOKIE_NAME];
    const session = typeof raw === 'string' ? verifyToken(raw) : null;
    const user = session ? await User.findById(session.userId) : null;

    if (!session || !user || user.tokenVersion !== session.version) {
      throw new HttpError(401, 'Debes iniciar sesión');
    }
    if (!user.active) throw new HttpError(403, 'Tu cuenta está desactivada. Contacta al administrador.', undefined, 'ACCOUNT_DISABLED');
    if (user.mustChangePassword && !allowPending) {
      throw new HttpError(403, 'Debes cambiar tu contraseña temporal', undefined, 'PASSWORD_CHANGE_REQUIRED');
    }

    res.locals.user = user;
    res.locals.userId = String(user._id);
    next();
  };
}

export function requireAdmin(_req: Request, res: Response, next: NextFunction): void {
  if (res.locals.user?.role !== 'admin') throw new HttpError(403, 'Acceso solo para administradores');
  next();
}
