'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { deadlineText, timeAgo } from '@/lib/format';
import { useStore } from '@/lib/store';
import type { AppNotification } from '@/lib/types';
import Icon, { type IconName } from './Icon';

function describe(n: AppNotification): { icon: IconName; title: string; body: string; meta: string } {
  switch (n.type) {
    case 'due':
      return { icon: 'clock', title: '¡Tienes una tarea pendiente!', body: n.title, meta: `Fecha límite: ${deadlineText(n.dueDate)}` };
    case 'overdue':
      return { icon: 'alert', title: 'Tarea atrasada', body: n.title, meta: `Venció ${deadlineText(n.dueDate)}` };
    case 'summary': {
      const count = n.count ?? 0;
      return {
        icon: 'list',
        title: `Tienes ${count} ${count === 1 ? 'actividad pendiente' : 'actividades pendientes'}`,
        body: 'Revisa tu lista para organizar el día.',
        meta: '',
      };
    }
    default:
      return { icon: 'check', title: '¡Tarea completada!', body: n.title, meta: '' };
  }
}

export default function NotificationBell() {
  const { user, tasks, openTask } = useStore();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const seen = useRef(new Set<string>());
  const first = useRef(true);
  const browserOn = useRef(false);
  browserOn.current = user.settings.notifications.browser;

  const load = useCallback(async () => {
    try {
      const data = await api<{ notifications: AppNotification[]; unread: number }>(
        `/notifications?tz=${new Date().getTimezoneOffset()}`,
      );
      setItems(data.notifications);
      setUnread(data.unread);

      // Avisos del navegador: solo para novedades (al abrir, solo las de los últimos 2 minutos).
      let fresh = data.notifications.filter((n) => !n.read && !seen.current.has(n._id));
      if (first.current) fresh = fresh.filter((n) => Date.now() - Date.parse(n.createdAt) < 120000);
      first.current = false;
      data.notifications.forEach((n) => seen.current.add(n._id));
      if (browserOn.current && 'Notification' in window && Notification.permission === 'granted') {
        for (const n of fresh) {
          const d = describe(n);
          new Notification('TaskFlow', { body: [d.title, d.body, d.meta].filter(Boolean).join('\n') });
        }
      }
    } catch {
      /* si falla, se reintenta en el siguiente ciclo */
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 60000);
    window.addEventListener('focus', load);
    window.addEventListener('tf:notifications', load);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', load);
      window.removeEventListener('tf:notifications', load);
    };
  }, [load]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => wrap.current && !wrap.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, []);

  async function readAll() {
    setItems((list) => list.map((n) => ({ ...n, read: true })));
    setUnread(0);
    await api('/notifications/read-all', 'POST').catch(() => undefined);
  }

  async function click(n: AppNotification) {
    if (!n.read) {
      setItems((list) => list.map((x) => (x._id === n._id ? { ...x, read: true } : x)));
      setUnread((u) => Math.max(0, u - 1));
      api(`/notifications/${n._id}/read`, 'PATCH').catch(() => undefined);
    }
    if (n.task && tasks.some((t) => t._id === n.task)) {
      openTask(n.task);
      setOpen(false);
    }
  }

  return (
    <div className="notif" ref={wrap}>
      <button className="icon-btn" aria-label={`Notificaciones${unread ? `, ${unread} sin leer` : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="bell" size={19} />
        {unread > 0 && <span className="badge-count">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="notif-panel" role="dialog" aria-label="Notificaciones">
          <div className="notif-head">
            <strong>Notificaciones</strong>
            {unread > 0 && (
              <button className="link" onClick={readAll}>
                Marcar todas como leídas
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="empty">No tienes notificaciones.</p>
          ) : (
            <ul>
              {items.map((n) => {
                const d = describe(n);
                return (
                  <li key={n._id}>
                    <button className={n.read ? '' : 'unread'} onClick={() => click(n)}>
                      <span className="notif-icon">
                        <Icon name={d.icon} size={15} />
                      </span>
                      <span className="notif-text">
                        <span className="notif-title">{d.title}</span>
                        <span className="notif-body">{d.body}</span>
                        {d.meta && <span className="notif-meta">{d.meta}</span>}
                        <span className="notif-time">{timeAgo(n.createdAt)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
