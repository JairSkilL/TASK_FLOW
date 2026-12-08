import bcrypt from 'bcrypt';
import { randomInt } from 'node:crypto';
import type { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { User } from '../models/User';
import { HttpError } from '../utils/httpError';
import { param } from '../utils/http';
import { validateActive } from '../validators';

const SALT_ROUNDS = 12;
// Sin caracteres que se confunden al leerlos (0/O, 1/l/I).
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toJSON = (u: {
  _id: unknown;
  name: string;
  email: string;
  phone?: string;
  role: string;
  active: boolean;
  mustChangePassword: boolean;
  createdAt?: Date;
}) => ({
  id: String(u._id),
  name: u.name,
  email: u.email,
  phone: u.phone ?? null,
  role: u.role,
  active: u.active,
  mustChangePassword: u.mustChangePassword,
  createdAt: u.createdAt ?? null,
});

function randomPassword(): string {
  for (;;) {
    const candidate = Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
    if (/[A-Za-z]/.test(candidate) && /\d/.test(candidate)) return candidate;
  }
}

// El admin solo gestiona usuarios comunes, nunca a otros administradores.
async function findManagedUser(req: Request) {
  const id = param(req, 'id');
  const user = isValidObjectId(id) ? await User.findById(id) : null;
  if (!user) throw new HttpError(404, 'Usuario no encontrado');
  if (user.role === 'admin') throw new HttpError(403, 'No puedes modificar a otro administrador');
  return user;
}

export async function listUsers(req: Request, res: Response): Promise<void> {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 60) : '';
  const filter: Record<string, unknown> = {};

  if (q) {
    const digits = q.replace(/\D/g, '');
    const like = new RegExp(escapeRegex(q), 'i');
    const conditions: Record<string, unknown>[] = [{ email: like }, { name: like }];
    if (digits.length >= 3) conditions.push({ phone: new RegExp(escapeRegex(digits)) });
    filter.$or = conditions;
  }

  const users = await User.find(filter).sort({ createdAt: -1 }).limit(100);
  res.json({ users: users.map(toJSON) });
}

// Genera una clave temporal aleatoria. Se guarda solo el hash y el texto plano se devuelve
// una única vez en esta respuesta. El usuario deberá cambiarla en su próximo inicio de sesión.
export async function createTempPassword(req: Request, res: Response): Promise<void> {
  const user = await findManagedUser(req);
  const temporaryPassword = randomPassword();

  user.passwordHash = await bcrypt.hash(temporaryPassword, SALT_ROUNDS);
  user.mustChangePassword = true;
  user.tokenVersion += 1; // cierra las sesiones abiertas de ese usuario
  await user.save();

  res.setHeader('Cache-Control', 'no-store');
  res.json({ temporaryPassword, user: toJSON(user) });
}

export async function setActive(req: Request, res: Response): Promise<void> {
  const { active } = validateActive(req.body);
  const user = await findManagedUser(req);
  user.active = active;
  await user.save();
  res.json({ user: toJSON(user) });
}
