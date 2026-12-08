const LOCALE = 'es-PE';

const time = (d: Date) => d.toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit', hour12: true });
const shortDate = (d: Date) => d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' }).replace('.', '');

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const sameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();
const dayDiff = (d: Date, now: Date) => Math.round((startOfDay(d).getTime() - startOfDay(now).getTime()) / 86400000);

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Una tarea sin hora se guarda a las 23:59 y se muestra solo con la fecha.
export const hasTime = (iso: string) => {
  const d = new Date(iso);
  return !(d.getHours() === 23 && d.getMinutes() === 59);
};
const weekday = (d: Date) => capitalize(d.toLocaleDateString(LOCALE, { weekday: 'long' }));

// "Hoy, 4:10 p. m." / "Mañana" / "8 dic, 9:00 a. m."
export function formatDue(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const diff = dayDiff(d, now);
  const day = diff === 0 ? 'Hoy' : diff === 1 ? 'Mañana' : diff === -1 ? 'Ayer' : shortDate(d);
  return hasTime(iso) ? `${day}, ${time(d)}` : day;
}

// "Venció el 6 dic" / "Hoy" / "Jueves" / "15 dic"
export function dueLabel(t: { completed: boolean; dueDate: string | null }, now = new Date()): string {
  if (!t.dueDate) return '';
  const d = new Date(t.dueDate);
  const diff = dayDiff(d, now);
  const clock = hasTime(t.dueDate) ? `, ${time(d)}` : '';
  if (isOverdue(t, now.getTime())) {
    const day = diff === 0 ? 'hoy' : `el ${shortDate(d)}`;
    return `Venció ${day}${clock}`;
  }
  const day = diff === 0 ? 'Hoy' : diff === 1 ? 'Mañana' : diff > 1 && diff < 7 ? weekday(d) : shortDate(d);
  return `${day}${clock}`;
}

// "mañana a las 9:00 a. m."
export function deadlineText(iso: string | null, now = new Date()): string {
  if (!iso) return '';
  const d = new Date(iso);
  const diff = dayDiff(d, now);
  const day = diff === 0 ? 'hoy' : diff === 1 ? 'mañana' : diff === -1 ? 'ayer' : `el ${shortDate(d)}`;
  return hasTime(iso) ? `${day} a las ${time(d)}` : day;
}

export function timeAgo(iso: string, now = Date.now()): string {
  const minutes = Math.floor((now - Date.parse(iso)) / 60000);
  if (minutes < 1) return 'Ahora';
  if (minutes < 60) return `Hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'Ayer' : `Hace ${days} días`;
}

export function greeting(now = new Date()): string {
  const h = now.getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
}

export const longDate = (d = new Date()) =>
  d.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });

// Valor para <input type="datetime-local"> en hora local.
export function toInputValue(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const fromInputValue = (value: string): string | null => (value ? new Date(value).toISOString() : null);

export const isOverdue = (t: { completed: boolean; dueDate: string | null }, now = Date.now()) =>
  !t.completed && t.dueDate !== null && Date.parse(t.dueDate) < now;

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

const pad2 = (n: number) => String(n).padStart(2, '0');

export function splitDue(iso: string | null): { date: string; time: string } {
  if (!iso) return { date: '', time: '' };
  const d = new Date(iso);
  return {
    date: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`,
    time: hasTime(iso) ? `${pad2(d.getHours())}:${pad2(d.getMinutes())}` : '',
  };
}

export function joinDue(date: string, clock: string): string | null {
  if (!date) return null;
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = clock ? clock.split(':').map(Number) : [23, 59];
  return new Date(y, m - 1, d, hh, mm).toISOString();
}
