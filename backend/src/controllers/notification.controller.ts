import type { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { Notification } from '../models/Notification';
import { syncNotifications } from '../services/notifications';
import { HttpError } from '../utils/httpError';
import { param, parseTz } from '../utils/http';

const toJSON = (n: {
  _id: unknown;
  type: string;
  task?: unknown;
  title: string;
  dueDate?: Date | null;
  count?: number;
  read: boolean;
  createdAt?: Date;
}) => ({
  _id: String(n._id),
  type: n.type,
  task: n.task ? String(n.task) : null,
  title: n.title,
  dueDate: n.dueDate ?? null,
  count: n.count ?? null,
  read: n.read,
  createdAt: n.createdAt,
});

export async function listNotifications(req: Request, res: Response): Promise<void> {
  const user = res.locals.user;
  await syncNotifications(user, parseTz(req));
  const [items, unread] = await Promise.all([
    Notification.find({ user: user._id }).sort({ createdAt: -1 }).limit(30),
    Notification.countDocuments({ user: user._id, read: false }),
  ]);
  res.json({ notifications: items.map(toJSON), unread });
}

export async function markAllRead(_req: Request, res: Response): Promise<void> {
  await Notification.updateMany({ user: res.locals.userId, read: false }, { read: true });
  res.status(204).end();
}

export async function markRead(req: Request, res: Response): Promise<void> {
  const id = param(req, 'id');
  if (!isValidObjectId(id)) throw new HttpError(404, 'Aviso no encontrado');
  await Notification.updateOne({ _id: id, user: res.locals.userId }, { read: true });
  res.status(204).end();
}
