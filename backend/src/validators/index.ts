import { HttpError } from '../utils/httpError';

export const CATEGORIES = ['Trabajo', 'Personal', 'Estudios', 'Hogar', 'Otros'] as const;
export const PRIORITIES = ['low', 'medium', 'high'] as const;
export const FONTS = ['default', 'serif', 'mono', 'hand'] as const;

type Body = Record<string, unknown>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const asObject = (body: unknown): Body =>
  body && typeof body === 'object' && !Array.isArray(body) ? (body as Body) : {};

// Solo acepta cadenas: un objeto como {"$ne": null} se trata como vacío (evita inyección NoSQL).
const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

function check(errors: Record<string, string>): void {
  if (Object.keys(errors).length > 0) throw new HttpError(400, 'Revisa los datos ingresados', errors);
}

// Devuelve solo dígitos con código de país. Un número de 9 dígitos que empieza con 9 se toma como Perú (51).
export function normalizePhone(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-().]/g, '').replace(/^\+/, '').replace(/^00/, '');
  if (!/^\d+$/.test(cleaned)) return null;
  const full = cleaned.length === 9 && cleaned.startsWith('9') ? `51${cleaned}` : cleaned;
  return full.length >= 10 && full.length <= 15 ? full : null;
}

export function passwordError(password: string): string | null {
  // bcrypt ignora todo lo que pase de 72 bytes.
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    return 'La contraseña debe tener entre 8 y 72 caracteres';
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'La contraseña debe incluir letras y números';
  return null;
}

export function validateRegister(body: unknown) {
  const data = asObject(body);
  const name = text(data.name);
  const email = text(data.email).toLowerCase();
  const password = typeof data.password === 'string' ? data.password : '';
  const phoneRaw = text(data.phone);
  const errors: Record<string, string> = {};
  let phone: string | undefined;

  if (name.length < 2 || name.length > 60) errors.name = 'El nombre debe tener entre 2 y 60 caracteres';
  if (!EMAIL_RE.test(email) || email.length > 254) errors.email = 'Ingresa un correo válido';
  const pwd = passwordError(password);
  if (pwd) errors.password = pwd;
  if (phoneRaw) {
    const normalized = normalizePhone(phoneRaw);
    if (normalized) phone = normalized;
    else errors.phone = 'Ingresa un teléfono válido, con código de país';
  }

  check(errors);
  return { name, email, password, phone };
}

export function validateLogin(body: unknown) {
  const data = asObject(body);
  const email = text(data.email).toLowerCase();
  const password = typeof data.password === 'string' ? data.password : '';
  const errors: Record<string, string> = {};

  if (!EMAIL_RE.test(email)) errors.email = 'Ingresa un correo válido';
  if (!password) errors.password = 'Ingresa tu contraseña';

  check(errors);
  return { email, password };
}

export function validateChangePassword(body: unknown, requireCurrent: boolean) {
  const data = asObject(body);
  const currentPassword = typeof data.currentPassword === 'string' ? data.currentPassword : '';
  const newPassword = typeof data.newPassword === 'string' ? data.newPassword : '';
  const errors: Record<string, string> = {};

  if (requireCurrent && !currentPassword) errors.currentPassword = 'Ingresa tu contraseña actual';
  const pwd = passwordError(newPassword);
  if (pwd) errors.newPassword = pwd;

  check(errors);
  return { currentPassword, newPassword };
}

export interface TaskFields {
  title: string;
  description: string;
  font: (typeof FONTS)[number];
  priority: (typeof PRIORITIES)[number];
  category: (typeof CATEGORIES)[number];
  dueDate: Date | null;
  completed: boolean;
  favorite: boolean;
}

function parseTask(body: unknown, requireTitle: boolean): Partial<TaskFields> {
  const data = asObject(body);
  const out: Partial<TaskFields> = {};
  const errors: Record<string, string> = {};

  if (data.title !== undefined || requireTitle) {
    const title = text(data.title);
    if (!title || title.length > 120) errors.title = 'El título es obligatorio (máximo 120 caracteres)';
    else out.title = title;
  }

  if (data.description !== undefined) {
    if (typeof data.description !== 'string') errors.description = 'La descripción debe ser texto';
    else {
      const description = data.description.replace(/\r\n/g, '\n').trim();
      if (description.length > 2000) errors.description = 'La descripción admite máximo 2000 caracteres';
      else out.description = description;
    }
  }

  if (data.font !== undefined) {
    const font = FONTS.find((f) => f === data.font);
    if (font) out.font = font;
    else errors.font = 'Tipo de letra no válido';
  }
  if (data.priority !== undefined) {
    const priority = PRIORITIES.find((p) => p === data.priority);
    if (priority) out.priority = priority;
    else errors.priority = 'Prioridad no válida';
  }
  if (data.category !== undefined) {
    const category = CATEGORIES.find((c) => c === data.category);
    if (category) out.category = category;
    else errors.category = 'Categoría no válida';
  }

  if (data.dueDate !== undefined) {
    if (data.dueDate === null || data.dueDate === '') out.dueDate = null;
    else if (typeof data.dueDate === 'string') {
      const date = new Date(data.dueDate);
      const year = date.getFullYear();
      if (Number.isNaN(date.getTime()) || year < 2000 || year > 2100) errors.dueDate = 'Fecha no válida';
      else out.dueDate = date;
    } else errors.dueDate = 'Fecha no válida';
  }

  for (const key of ['completed', 'favorite'] as const) {
    if (data[key] === undefined) continue;
    if (typeof data[key] === 'boolean') out[key] = data[key] as boolean;
    else errors[key] = 'Debe ser true o false';
  }

  check(errors);
  return out;
}

export const validateTaskCreate = (body: unknown) => parseTask(body, true) as Partial<TaskFields> & { title: string };
export const validateTaskUpdate = (body: unknown) => parseTask(body, false);

export function validateSubtask(body: unknown, requireTitle: boolean) {
  const data = asObject(body);
  const out: { title?: string; done?: boolean } = {};
  const errors: Record<string, string> = {};

  if (data.title !== undefined || requireTitle) {
    const title = text(data.title);
    if (!title || title.length > 120) errors.title = 'El título es obligatorio (máximo 120 caracteres)';
    else out.title = title;
  }
  if (data.done !== undefined) {
    if (typeof data.done === 'boolean') out.done = data.done;
    else errors.done = 'Debe ser true o false';
  }
  if (!requireTitle && out.title === undefined && out.done === undefined) errors.title = 'No hay cambios que guardar';

  check(errors);
  return out;
}

const AVATAR_RE = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/;

function isValidAvatar(value: string): boolean {
  if (value.length > 300_000) return false;
  const match = AVATAR_RE.exec(value);
  if (!match) return false;
  const head = Buffer.from(match[2].slice(0, 24), 'base64');
  const isJpeg = head[0] === 0xff && head[1] === 0xd8;
  const isPng = head.subarray(0, 4).toString('hex') === '89504e47';
  const isWebp = head.subarray(0, 4).toString('latin1') === 'RIFF' && head.subarray(8, 12).toString('latin1') === 'WEBP';
  return isJpeg || isPng || isWebp;
}

export function validateProfile(body: unknown) {
  const data = asObject(body);
  const out: { name?: string; phone?: string | null; avatar?: string | null } = {};
  const errors: Record<string, string> = {};

  if (data.name !== undefined) {
    const name = text(data.name);
    if (name.length < 2 || name.length > 60) errors.name = 'El nombre debe tener entre 2 y 60 caracteres';
    else out.name = name;
  }
  if (data.phone !== undefined) {
    const raw = text(data.phone);
    if (!raw) out.phone = null;
    else {
      const phone = normalizePhone(raw);
      if (phone) out.phone = phone;
      else errors.phone = 'Ingresa un teléfono válido, con código de país';
    }
  }
  if (data.avatar !== undefined) {
    if (data.avatar === null) out.avatar = null;
    else if (typeof data.avatar === 'string' && isValidAvatar(data.avatar)) out.avatar = data.avatar;
    else errors.avatar = 'La imagen no es válida o pesa demasiado';
  }

  check(errors);
  return out;
}

export const NOTIFICATION_KEYS = ['dueSoon', 'overdue', 'summary', 'completed', 'browser'] as const;

export function validateSettings(body: unknown) {
  const source = asObject(asObject(body).notifications);
  const out: Partial<Record<(typeof NOTIFICATION_KEYS)[number], boolean>> = {};
  const errors: Record<string, string> = {};

  for (const key of NOTIFICATION_KEYS) {
    if (source[key] === undefined) continue;
    if (typeof source[key] === 'boolean') out[key] = source[key] as boolean;
    else errors[key] = 'Debe ser true o false';
  }
  if (Object.keys(out).length === 0) errors.notifications = 'No hay cambios que guardar';

  check(errors);
  return out;
}

export function validateActive(body: unknown) {
  const { active } = asObject(body);
  if (typeof active !== 'boolean') {
    throw new HttpError(400, 'Revisa los datos ingresados', { active: 'Debe ser true o false' });
  }
  return { active };
}
