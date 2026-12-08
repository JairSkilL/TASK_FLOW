'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Avatar from '@/components/Avatar';
import Icon, { type IconName } from '@/components/Icon';
import Switch from '@/components/Switch';
import { api } from '@/lib/api';
import { applyTheme, getThemePref, setThemePref, type ThemePref } from '@/lib/theme';
import { useStore } from '@/lib/store';
import type { NotificationPrefs, User } from '@/lib/types';

const THEMES: { key: ThemePref; label: string; icon: IconName }[] = [
  { key: 'light', label: 'Claro', icon: 'sun' },
  { key: 'dark', label: 'Oscuro', icon: 'moon' },
  { key: 'system', label: 'Según el sistema', icon: 'monitor' },
];

const OPTIONS: { key: keyof NotificationPrefs; title: string; text: string }[] = [
  { key: 'dueSoon', title: 'Fecha límite cercana', text: 'Cuando una tarea vence en las próximas 48 horas.' },
  { key: 'overdue', title: 'Tareas atrasadas', text: 'Cuando una tarea pendiente ya pasó su fecha.' },
  { key: 'summary', title: 'Resumen de pendientes', text: 'Un aviso al día con cuántas actividades te faltan.' },
  { key: 'completed', title: 'Tarea completada', text: 'Una confirmación cada vez que terminas una tarea.' },
  { key: 'browser', title: 'Avisos del navegador', text: 'Muestra los avisos nuevos aunque estés en otra pestaña.' },
];

export default function SettingsPage() {
  const router = useRouter();
  const { user, setUser, toast, fail } = useStore();
  const [theme, setTheme] = useState<ThemePref>(getThemePref);

  function chooseTheme(pref: ThemePref) {
    setTheme(pref);
    setThemePref(pref);
    applyTheme(pref);
  }

  async function toggle(key: keyof NotificationPrefs, value: boolean) {
    if (key === 'browser' && value) {
      if (!('Notification' in window)) return toast('Tu navegador no admite avisos', 'error');
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') return toast('Permite las notificaciones en tu navegador para activarlas', 'error');
    }
    try {
      const { user: updated } = await api<{ user: User }>('/account/settings', 'PATCH', { notifications: { [key]: value } });
      setUser(updated);
      if (key === 'dueSoon' || key === 'overdue' || key === 'summary') window.dispatchEvent(new Event('tf:notifications'));
    } catch (e) {
      fail(e);
    }
  }

  async function logout() {
    await api('/auth/logout', 'POST').catch(() => undefined);
    router.replace('/login');
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Configuración</h1>
          <p className="muted">Ajusta la apariencia y los avisos de TaskFlow.</p>
        </div>
      </div>

      <div className="settings">
        <section className="panel">
          <h2>Apariencia</h2>
          <p className="muted small">Elige cómo se ve TaskFlow en este dispositivo.</p>
          <div className="theme-grid">
            {THEMES.map((t) => (
              <button key={t.key} className={`theme-card${theme === t.key ? ' on' : ''}`} aria-pressed={theme === t.key} onClick={() => chooseTheme(t.key)}>
                <span className={`theme-preview ${t.key}`}>
                  <i />
                  <b />
                </span>
                <span className="theme-label">
                  <Icon name={t.icon} size={15} />
                  {t.label}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="panel">
          <h2>Notificaciones</h2>
          <p className="muted small">Qué avisos quieres ver en la campana de la barra superior.</p>
          <ul className="options">
            {OPTIONS.map((o) => (
              <li key={o.key}>
                <div>
                  <strong>{o.title}</strong>
                  <p className="muted small">{o.text}</p>
                </div>
                <Switch checked={user.settings.notifications[o.key]} label={o.title} onChange={(v) => toggle(o.key, v)} />
              </li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <h2>Cuenta</h2>
          <div className="account-row">
            <Avatar user={user} size={40} />
            <div className="account-info">
              <strong>{user.name}</strong>
              <span className="muted small">{user.email}</span>
            </div>
            <Link href="/perfil" className="btn">
              Editar perfil
            </Link>
          </div>
          <button className="btn btn-danger-outline" onClick={logout}>
            <Icon name="logout" size={16} />
            Cerrar sesión
          </button>
        </section>
      </div>
    </>
  );
}
