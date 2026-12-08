import type { Types } from 'mongoose';
import { Notification, type INotification } from '../models/Notification';
import { Task } from '../models/Task';
import { notificationPrefs } from '../utils/publicUser';
import { dayKey } from '../utils/http';
import type { IUser } from '../models/User';

const HOUR = 60 * 60 * 1000;
const SOON_WINDOW = 48 * HOUR;

type Candidate = Pick<INotification, 'key' | 'type' | 'title'> &
  Partial<Pick<INotification, 'task' | 'dueDate' | 'count'>>;

async function createOnce(user: Types.ObjectId, data: Candidate): Promise<void> {
  try {
    await Notification.create({ user, ...data });
  } catch (error) {
    // 11000 = ya existía (índice único usuario + clave).
    if ((error as { code?: number }).code !== 11000) throw error;
  }
}

// Aviso inmediato al completar una tarea.
export async function notifyCompleted(
  user: { _id: Types.ObjectId; settings: IUser['settings'] },
  task: { _id: Types.ObjectId; title: string },
): Promise<void> {
  if (!notificationPrefs(user).completed) return;
  await createOnce(user._id, {
    key: `completed:${task._id}:${Date.now()}`,
    type: 'completed',
    task: task._id,
    title: task.title,
  });
}

// Quita los avisos de fecha límite de una tarea (al completarla o cambiar su fecha).
export async function clearDeadlineNotifications(taskId: Types.ObjectId | string): Promise<void> {
  await Notification.deleteMany({ task: taskId, type: { $in: ['due', 'overdue'] } });
}

// Crea los avisos que correspondan en este momento: fecha límite cercana (48 h),
// tareas atrasadas y resumen diario de pendientes. Se llama al consultar las notificaciones.
export async function syncNotifications(
  user: { _id: Types.ObjectId; settings: IUser['settings'] },
  tz: number,
): Promise<void> {
  const prefs = notificationPrefs(user);
  const now = Date.now();
  const wanted: Candidate[] = [];

  if (prefs.dueSoon || prefs.overdue) {
    const tasks = await Task.find({ user: user._id, completed: false, dueDate: { $ne: null } })
      .select('title dueDate')
      .lean();
    for (const task of tasks) {
      if (!task.dueDate) continue;
      const due = task.dueDate.getTime();
      const base = { task: task._id, title: task.title, dueDate: task.dueDate };
      if (due < now && prefs.overdue) wanted.push({ ...base, type: 'overdue', key: `overdue:${task._id}:${due}` });
      else if (due >= now && due - now <= SOON_WINDOW && prefs.dueSoon) {
        wanted.push({ ...base, type: 'due', key: `due:${task._id}:${due}` });
      }
    }
  }

  if (prefs.summary) {
    const pending = await Task.countDocuments({ user: user._id, completed: false });
    if (pending > 0) {
      wanted.push({ type: 'summary', key: `summary:${dayKey(now, tz)}`, title: '', count: pending });
    }
  }

  if (wanted.length === 0) return;
  const found = await Notification.find({ user: user._id, key: { $in: wanted.map((w) => w.key) } })
    .select('key')
    .lean();
  const existing = new Set(found.map((n) => n.key));
  for (const item of wanted) {
    if (!existing.has(item.key)) await createOnce(user._id, item);
  }
}
