'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { CATEGORIES } from '@/lib/categories';
import { useStore } from '@/lib/store';
import Icon, { type IconName } from './Icon';

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { href: '/tareas', label: 'Tareas', icon: 'list' },
  { href: '/favoritos', label: 'Favoritos', icon: 'star' },
  { href: '/calendario', label: 'Calendario', icon: 'calendar' },
];

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { tasks, user, category, setCategory } = useStore();

  const pending = tasks.filter((t) => !t.completed);
  const done = tasks.length - pending.length;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const counts: Record<string, number> = {
    '/tareas': pending.length,
    '/favoritos': tasks.filter((t) => t.favorite).length,
  };

  const link = (href: string, label: string, icon: IconName, count?: number) => (
    <Link key={href} href={href} className={`side-link${pathname === href ? ' active' : ''}`} onClick={onClose}>
      <Icon name={icon} size={17} />
      <span>{label}</span>
      {count ? <em>{count}</em> : null}
    </Link>
  );

  return (
    <>
      {open && <div className="scrim" onClick={onClose} />}
      <aside className={`sidebar${open ? ' open' : ''}`}>
        <div className="brand">
          <span className="brand-mark">
            <Icon name="check" size={15} />
          </span>
          TaskFlow
        </div>

        <nav className="side-nav" aria-label="Principal">
          {NAV.map((n) => link(n.href, n.label, n.icon, counts[n.href]))}
        </nav>

        <div className="side-label">Categorías</div>
        <nav className="side-nav" aria-label="Categorías">
          {CATEGORIES.map((c) => {
            const count = pending.filter((t) => t.category === c.name).length;
            return (
              <button
                key={c.name}
                className={`side-link${pathname === '/tareas' && category === c.name ? ' active' : ''}`}
                onClick={() => {
                  setCategory(c.name);
                  router.push('/tareas');
                  onClose();
                }}
              >
                <i className="dot" style={{ background: c.color }} />
                <span>{c.name}</span>
                {count ? <em>{count}</em> : null}
              </button>
            );
          })}
        </nav>

        <div className="side-foot">
          <div className="progress-mini">
            <div className="row">
              <span>Tu avance</span>
              <strong>{percent}%</strong>
            </div>
            <div className="bar">
              <span style={{ width: `${percent}%` }} />
            </div>
            <small className="muted">
              {done} de {tasks.length} completadas
            </small>
          </div>
          <nav className="side-nav" aria-label="Cuenta">
            {user.role === 'admin' && link('/admin', 'Administración', 'shield')}
            {link('/configuracion', 'Configuración', 'settings')}
          </nav>
        </div>
      </aside>
    </>
  );
}
