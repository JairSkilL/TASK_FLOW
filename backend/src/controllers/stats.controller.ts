import type { Request, Response } from 'express';
import { Task } from '../models/Task';
import { dayKey, parseTz } from '../utils/http';

const DAY = 86400000;
const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const RANGES = { week: 7, month: 30, year: 12 } as const;

interface Bucket {
  key: string;
  label: string;
}

const utcMs = (key: string) => Date.parse(`${key}T00:00:00Z`);
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

// Lista de periodos (días o meses) que terminan "offset" periodos antes de hoy.
function buckets(range: keyof typeof RANGES, todayKey: string, offset: number): Bucket[] {
  const count = RANGES[range];
  const list: Bucket[] = [];
  if (range === 'year') {
    const today = new Date(utcMs(todayKey));
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - i - offset * count, 1));
      list.push({ key: d.toISOString().slice(0, 7), label: MONTHS[d.getUTCMonth()] });
    }
    return list;
  }
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(utcMs(todayKey) - (i + offset * count) * DAY);
    list.push({ key: isoDay(d.getTime()), label: range === 'week' ? WEEKDAYS[d.getUTCDay()] : String(d.getUTCDate()) });
  }
  return list;
}

export async function getStats(req: Request, res: Response): Promise<void> {
  const tz = parseTz(req);
  const range = (req.query.range === 'month' || req.query.range === 'year' ? req.query.range : 'week') as keyof typeof RANGES;
  const now = Date.now();
  const todayKey = dayKey(now, tz);

  const tasks = await Task.find({ user: res.locals.userId }).select('completed completedAt dueDate priority').lean();

  const doneKeys: string[] = [];
  let overdue = 0;
  let highPending = 0;
  for (const t of tasks) {
    if (t.completed && t.completedAt) doneKeys.push(dayKey(t.completedAt.getTime(), tz));
    if (!t.completed) {
      if (t.dueDate && t.dueDate.getTime() < now) overdue++;
      if (t.priority === 'high') highPending++;
    }
  }
  const days = new Set(doneKeys);

  // Serie del periodo elegido y total del periodo anterior para comparar.
  const keyOf = (k: string) => (range === 'year' ? k.slice(0, 7) : k);
  const counts = new Map<string, number>();
  for (const k of doneKeys) counts.set(keyOf(k), (counts.get(keyOf(k)) ?? 0) + 1);
  const series = buckets(range, todayKey, 0).map((b) => ({ ...b, completed: counts.get(b.key) ?? 0 }));
  const previous = buckets(range, todayKey, 1).reduce((sum, b) => sum + (counts.get(b.key) ?? 0), 0);

  // Racha: días seguidos con al menos una tarea completada. Si hoy aún no hay, cuenta desde ayer.
  let current = 0;
  let cursor = utcMs(todayKey);
  if (!days.has(todayKey)) cursor -= DAY;
  while (days.has(isoDay(cursor))) {
    current++;
    cursor -= DAY;
  }
  let best = 0;
  let run = 0;
  let last = 0;
  for (const k of [...days].sort()) {
    const ms = utcMs(k);
    run = last && ms - last === DAY ? run + 1 : 1;
    best = Math.max(best, run);
    last = ms;
  }

  // Últimos 7 días terminando hoy, para los indicadores de la racha.
  const week = Array.from({ length: 7 }, (_, i) => {
    const key = isoDay(utcMs(todayKey) - (6 - i) * DAY);
    return { label: 'DLMMJVS'[new Date(utcMs(key)).getUTCDay()], done: days.has(key), today: key === todayKey };
  });

  const last7 = buckets('week', todayKey, 0).reduce((sum, b) => sum + (counts.get(b.key) ?? 0), 0);
  const completed = tasks.filter((t) => t.completed).length;

  res.json({
    totals: {
      total: tasks.length,
      completed,
      pending: tasks.length - completed,
      overdue,
      highPending,
      completedToday: doneKeys.filter((k) => k === todayKey).length,
      completedLast7: last7,
    },
    range: { key: range, completed: series.reduce((s, b) => s + b.completed, 0), previous, series },
    streak: { current, best: Math.max(best, current), week },
  });
}
