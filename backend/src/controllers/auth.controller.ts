import bcrypt from 'bcrypt';
import type { Request, Response } from 'express';
import { User } from '../models/User';
import { HttpError } from '../utils/httpError';
import { publicUser } from '../utils/publicUser';
import { COOKIE_NAME, cookieMaxAge, cookieOptions, signToken } from '../utils/token';
import { validateChangePassword, validateLogin, validateRegister } from '../validators';

const SALT_ROUNDS = 12;

function startSession(res: Response, user: { _id: unknown; tokenVersion: number }): void {
  res.cookie(COOKIE_NAME, signToken(String(user._id), user.tokenVersion), { ...cookieOptions, maxAge: cookieMaxAge });
}

// Hash de relleno: así el login tarda lo mismo exista o no el correo.
let dummyHash: string | null = null;

export async function register(req: Request, res: Response): Promise<void> {
  const { name, email, password, phone } = validateRegister(req.body);
  if (await User.exists({ email })) throw new HttpError(409, 'Ese correo ya está registrado');
  if (phone && (await User.exists({ phone }))) {
    throw new HttpError(409, 'Ese teléfono ya está registrado', { phone: 'Ese teléfono ya está registrado' });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ name, email, phone, passwordHash });

  startSession(res, user);
  res.status(201).json({ user: publicUser(user) });
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = validateLogin(req.body);
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user) {
    dummyHash ??= await bcrypt.hash('relleno-no-es-una-clave', SALT_ROUNDS);
    await bcrypt.compare(password, dummyHash);
    throw new HttpError(401, 'Correo o contraseña incorrectos');
  }
  if (!(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Correo o contraseña incorrectos');
  }
  if (!user.active) throw new HttpError(403, 'Tu cuenta está desactivada. Contacta al administrador.', undefined, 'ACCOUNT_DISABLED');

  startSession(res, user);
  res.json({ user: publicUser(user) });
}

export function logout(_req: Request, res: Response): void {
  res.clearCookie(COOKIE_NAME, cookieOptions);
  res.status(204).end();
}

export function me(_req: Request, res: Response): void {
  res.json({ user: publicUser(res.locals.user) });
}

// Con clave temporal (mustChangePassword) no se pide la actual: acaba de usarla para entrar.
export async function changePassword(req: Request, res: Response): Promise<void> {
  const mustChange: boolean = res.locals.user.mustChangePassword;
  const { currentPassword, newPassword } = validateChangePassword(req.body, !mustChange);

  const user = await User.findById(res.locals.userId).select('+passwordHash');
  if (!user) throw new HttpError(401, 'Debes iniciar sesión');

  if (!mustChange && !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new HttpError(400, 'Revisa los datos ingresados', { currentPassword: 'La contraseña actual no es correcta' });
  }
  if (await bcrypt.compare(newPassword, user.passwordHash)) {
    throw new HttpError(400, 'Revisa los datos ingresados', { newPassword: 'La nueva contraseña debe ser distinta a la actual' });
  }

  user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  user.mustChangePassword = false;
  user.tokenVersion += 1; // cierra las demás sesiones
  await user.save();

  startSession(res, user);
  res.json({ user: publicUser(user) });
}
