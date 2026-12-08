import type { Request, Response } from 'express';
import { User } from '../models/User';
import { HttpError } from '../utils/httpError';
import { publicUser } from '../utils/publicUser';
import { validateProfile, validateSettings } from '../validators';

export async function updateProfile(req: Request, res: Response): Promise<void> {
  const data = validateProfile(req.body);
  const user = res.locals.user;

  if (data.phone && data.phone !== user.phone && (await User.exists({ phone: data.phone }))) {
    throw new HttpError(409, 'Revisa los datos ingresados', { phone: 'Ese teléfono ya está registrado' });
  }

  if (data.name !== undefined) user.name = data.name;
  if (data.avatar !== undefined) user.avatar = data.avatar;
  if (data.phone !== undefined) user.phone = data.phone ?? undefined;
  await user.save();

  res.json({ user: publicUser(user) });
}

export async function updateSettings(req: Request, res: Response): Promise<void> {
  const changes = validateSettings(req.body);
  const user = res.locals.user;

  for (const [key, value] of Object.entries(changes)) {
    user.set(`settings.notifications.${key}`, value);
  }
  await user.save();

  res.json({ user: publicUser(user) });
}
