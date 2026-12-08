'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import BarChart from '@/components/BarChart';
import Icon from '@/components/Icon';
import { api } from '@/lib/api';
import PriorityBars from '@/components/PriorityBars';
import { CATEGORIES, categoryColor, PRIORITIES } from '@/lib/categories';
import { dueLabel, firstName, greeting, isOverdue, longDate } from '@/lib/format';
import { useStore } from '@/lib/store';
import type { Stats } from '@/lib/types';

const RANGES = [
  { key: 'week', label: 'Semana', subtitle: 'últimos 7 días' },
  { key: 'month', label: 'Mes', subtitle: 'últimos 30 días' },
  { key: 'year', label: 'Año', subtitle: 'últimos 12 meses' },
] as const;

export default function DashboardPage() {
  const { user, tasks, openTask, fail } = useStore();
  const [range, setRange] = useState<(typeof RANGES)[number]['key']>('week');
  const [stats, setStats] = useState<Stats | null>(null);

  // Se vuelve a pedir cuando cambian las tareas (completar, crear, reprogramar...).
  useEffect(() => {
    let alive = true;
    api<Stats>(`/stats?range=${range}&tz=${new Date().getTimezoneOffset()}`)
      .then((data) => alive && setStats(data))
      .catch(fail);
    return () => {
      alive = false;
    };
  }, [range, tasks, fail]);

  const upcoming = useMemo(
    () =>
      tasks
        .filter((t) => !t.completed && t.dueDate)
        .sort((a, b) => Date.parse(a.dueDate as string) - Date.parse(b.dueDate as string))
        .slice(0, 5),
    [tasks],
  );

  const current = RANGES.find((r) => r.key === range)!;
  const totals = stats?.totals;
  const percent = totals?.total ? Math.round((totals.completed / totals.total) * 100) : 0;
  const delta = stats ? stats.range.completed - stats.range.previous : 0;
  const pendingNow = tasks.filter((t) => !t.completed).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>
            {greeting()}, {firstName(user.name)}
          </h1>
          <p className="muted">
            Hoy es {longDate()}.{' '}
            {pendingNow === 0 ? 'No tienes tareas pendientes.' : `Tienes ${pendingNow} ${pendingNow === 1 ? 'tarea pendiente' : 'tareas pendientes'}.`}
          </p>
        </div>
        <div className="seg" role="tablist" aria-label="Periodo">
          {RANGES.map((r) => (
            <button key={r.key} role="tab" aria-selected={range === r.key} className={range === r.key ? 'on' : ''} onClick={() => setRange(r.key)}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <section className="stat-row" aria-label="Resumen">
        <div className="stat">
          <span className="stat-label">Total de tareas</span>
          <strong>{totals?.total ?? '–'}</strong>
          <span className="muted small">{totals ? `${totals.highPending} de prioridad alta pendientes` : ' '}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Pendientes</span>
          <strong>{totals?.pending ?? '–'}</strong>
          <span className="muted small">
            {totals ? (totals.overdue ? `${totals.overdue} ${totals.overdue === 1 ? 'vencida' : 'vencidas'}` : 'Ninguna vencida') : ' '}
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">Completadas · {current.label.toLowerCase()}</span>
          <strong>{stats?.range.completed ?? '–'}</strong>
          <span className="muted small">
            {stats ? (delta === 0 ? 'Igual que el periodo anterior' : `${delta > 0 ? '+' : ''}${delta} vs. periodo anterior`) : ' '}
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">Progreso</span>
          <strong>{totals ? `${percent}%` : '–'}</strong>
          <span className="muted small">{totals ? `${totals.completed} de ${totals.total} en total` : ' '}</span>
        </div>
      </section>

      <div className="dash-grid">
        <div className="dash-col">
          <section className="panel">
            <div>
              <h2>Productividad</h2>
              <p className="muted">
                {stats && stats.range.completed === 0 ? `Aún no completas tareas en los ${current.subtitle}` : `Tareas completadas en los ${current.subtitle}.`}
              </p>
            </div>
            {stats && <BarChart data={stats.range.series} labelEvery={range === 'month' ? 5 : 1} todayLast={range !== 'year'} />}
          </section>

          <section className="panel">
            <div className="section-head">
              <h2>Próximas fechas límite</h2>
              <Link href="/calendario" className="link-quiet">
                Ver calendario
              </Link>
            </div>
            {upcoming.length === 0 ? (
              <p className="empty">Ninguna tarea pendiente tiene fecha límite.</p>
            ) : (
              <ul className="upcoming">
                {upcoming.map((t) => {
                  const d = new Date(t.dueDate as string);
                  const late = isOverdue(t);
                  const today = !late && d.toDateString() === new Date().toDateString();
                  return (
                    <li key={t._id}>
                      <button onClick={() => openTask(t._id)}>
                        <span className={`datebox${late ? ' late' : ''}${today ? ' today' : ''}`}>
                          <strong>{d.getDate()}</strong>
                          <small>{d.toLocaleDateString('es-PE', { month: 'short' }).replace('.', '').replace(/^./, (c) => c.toUpperCase())}</small>
                        </span>
                        <span className="up-main">
                          <span className="up-title">{t.title}</span>
                          <span className="task-meta">
                            <span className="meta-item">
                              <i className="dot" style={{ background: categoryColor(t.category) }} />
                              {t.category}
                            </span>
                            <span className="meta-item">
                              <PriorityBars priority={t.priority} />
                              {PRIORITIES.find((p) => p.key === t.priority)?.label}
                            </span>
                          </span>
                        </span>
                        <span className={`up-when${late ? ' overdue' : ''}${today ? ' strong' : ''}`}>{dueLabel(t)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="dash-col">
          <section className="panel">
            <div className="section-head">
              <h2>Racha</h2>
              <span className="muted small">
                Mejor: {stats?.streak.best ?? 0} {stats?.streak.best === 1 ? 'día' : 'días'}
              </span>
            </div>
            <div className="streak-main">
              <span className="streak-icon">
                <Icon name="flame" size={26} />
              </span>
              <strong>{stats?.streak.current ?? 0}</strong>
              <span className="muted">{stats?.streak.current === 1 ? 'día seguido' : 'días seguidos'}</span>
            </div>
            <div className="week" aria-label="Últimos 7 días">
              {stats?.streak.week.map((d, i) => (
                <div key={i} className={`week-day${d.today ? ' today' : ''}`}>
                  <span className={`week-dot${d.done ? ' done' : ''}${d.today ? ' today' : ''}`}>{d.done && <Icon name="check" size={14} />}</span>
                  <small>{d.label}</small>
                </div>
              ))}
            </div>
            <p className="muted small streak-hint">
              {stats?.totals.completedToday
                ? 'Hoy ya sumaste a tu racha.'
                : stats && stats.streak.current > 0
                  ? 'Completa una tarea hoy para mantener tu racha.'
                  : 'Completa una tarea hoy para empezar una racha.'}
            </p>
          </section>

          <section className="panel">
            <h2>Avance por categoría</h2>
            <ul className="cat-progress">
              {CATEGORIES.map((c) => {
                const all = tasks.filter((t) => t.category === c.name);
                if (all.length === 0) return null;
                const done = all.filter((t) => t.completed).length;
                return (
                  <li key={c.name}>
                    <div className="cat-line">
                      <span className="meta-item">
                        <i className="dot" style={{ background: c.color }} />
                        {c.name}
                      </span>
                      <span className="muted small">
                        {done} de {all.length}
                      </span>
                    </div>
                    <div className="bar">
                      <span style={{ width: `${(done / all.length) * 100}%`, background: c.color }} />
                    </div>
                  </li>
                );
              })}
              {tasks.length === 0 && <li className="muted small">Crea tareas para ver tu avance.</li>}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
