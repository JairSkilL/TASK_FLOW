import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { Attachment } from '../models/Attachment';
import { Notification } from '../models/Notification';
import { Task, type ISubtask } from '../models/Task';
import { clearDeadlineNotifications, notifyCompleted } from '../services/notifications';
import { HttpError } from '../utils/httpError';
import { param } from '../utils/http';
import { validateSubtask, validateTaskCreate, validateTaskUpdate } from '../validators';

const MAX_SUBTASKS = 30;

// Busca por id Y propietario. Una tarea ajena responde 404, igual que una inexistente.
export async function findOwnTask(req: Request, res: Response) {
  const id = param(req, 'id');
  const task = isValidObjectId(id) ? await Task.findOne({ _id: id, user: res.locals.userId }) : null;
  if (!task) throw new HttpError(404, 'Tarea no encontrada');
  return task;
}

const subtasksOf = (task: { subtasks: unknown }) => task.subtasks as unknown as ISubtask[];

export async function listTasks(_req: Request, res: Response): Promise<void> {
  const tasks = await Task.find({ user: res.locals.userId }).sort({ createdAt: -1 }).limit(2000);
  res.json({ tasks });
}

export async function getTask(req: Request, res: Response): Promise<void> {
  res.json({ task: await findOwnTask(req, res) });
}

export async function createTask(req: Request, res: Response): Promise<void> {
  const data = validateTaskCreate(req.body);
  // El propietario sale de la sesión, nunca del cuerpo de la petición.
  const task = await Task.create({
    ...data,
    completedAt: data.completed ? new Date() : null,
    user: res.locals.userId,
  });
  res.status(201).json({ task });
}

export async function updateTask(req: Request, res: Response): Promise<void> {
  const data = validateTaskUpdate(req.body);
  if (Object.keys(data).length === 0) throw new HttpError(400, 'No hay cambios que guardar');

  const task = await findOwnTask(req, res);
  const wasCompleted = task.completed;
  const oldDue = task.dueDate ? task.dueDate.getTime() : null;

  const { completed, ...rest } = data;
  task.set(rest);
  if (completed !== undefined && completed !== wasCompleted) {
    task.completed = completed;
    task.completedAt = completed ? new Date() : null;
  }
  await task.save();

  const newDue = task.dueDate ? task.dueDate.getTime() : null;
  if (task.completed !== wasCompleted || newDue !== oldDue) await clearDeadlineNotifications(task._id);
  if (task.completed && !wasCompleted) await notifyCompleted(res.locals.user, task);

  res.json({ task });
}

export async function deleteTask(req: Request, res: Response): Promise<void> {
  const task = await findOwnTask(req, res);
  await Promise.all([
    Attachment.deleteMany({ task: task._id }),
    Notification.deleteMany({ task: task._id }),
  ]);
  await task.deleteOne();
  res.status(204).end();
}

export async function addSubtask(req: Request, res: Response): Promise<void> {
  const { title } = validateSubtask(req.body, true);
  const task = await findOwnTask(req, res);
  if (subtasksOf(task).length >= MAX_SUBTASKS) {
    throw new HttpError(400, `Máximo ${MAX_SUBTASKS} subtareas por tarea`);
  }
  subtasksOf(task).push({ id: randomUUID(), title: title as string, done: false });
  await task.save();
  res.status(201).json({ task });
}

export async function updateSubtask(req: Request, res: Response): Promise<void> {
  const data = validateSubtask(req.body, false);
  const task = await findOwnTask(req, res);
  const sub = subtasksOf(task).find((s) => s.id === param(req, 'subId'));
  if (!sub) throw new HttpError(404, 'Subtarea no encontrada');

  if (data.title !== undefined) sub.title = data.title;
  if (data.done !== undefined) sub.done = data.done;
  await task.save();
  res.json({ task });
}

export async function deleteSubtask(req: Request, res: Response): Promise<void> {
  const task = await findOwnTask(req, res);
  const list = subtasksOf(task);
  const index = list.findIndex((s) => s.id === param(req, 'subId'));
  if (index === -1) throw new HttpError(404, 'Subtarea no encontrada');

  list.splice(index, 1);
  await task.save();
  res.json({ task });
}
