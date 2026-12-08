'use client';

import { useMemo, useState, type DragEvent } from 'react';
import Icon from '@/components/Icon';
import { categoryColor } from '@/lib/categories';
import { capitalize, formatDue, sameDay, startOfDay, toInputValue } from '@/lib/format';
import { useStore } from '@/lib/store';
import type { Task } from '@/lib/types';

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MAX_CHIPS = 3;

const keyOf = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

// 6 semanas completas (lunes a domingo) que contienen el mes.
function monthGrid(year: number, month: number): Date[] {
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, i) => new Date(year, month, 1 - offset + i));
}

export default function CalendarPage() {
  const { tasks, patchTask, openTask, openCreate, toast } = useStore();
  const today = new Date();
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(startOfDay(today));
  const [dragOver, setDragOver] = useState<string | null>(null);

  const days = useMemo(() => monthGrid(cursor.getFullYear(), cursor.getMonth()), [cursor]);

  const byDay = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) {
      if (!t.dueDate) continue;
      const key = keyOf(new Date(t.dueDate));
      map.set(key, [...(map.get(key) ?? []), t]);
    }
    for (const list of map.values()) list.sort((a, b) => Date.parse(a.dueDate as string) - Date.parse(b.dueDate as string));
    return map;
  }, [tasks]);

  // Reprogramar: se mueve a otro día conservando la hora.
  async function drop(e: DragEvent, target: Date) {
    e.preventDefault();
    setDragOver(null);
    const task = tasks.find((t) => t._id === e.dataTransfer.getData('text/plain'));
    if (!task?.dueDate) return;
    const old = new Date(task.dueDate);
    if (sameDay(old, target)) return;
    const next = new Date(target.getFullYear(), target.getMonth(), target.getDate(), old.getHours(), old.getMinutes());
    setSelected(startOfDay(target));
    const saved = await patchTask(task._id, { dueDate: next.toISOString() });
    if (saved) toast(`"${task.title}" reprogramada al ${next.toLocaleDateString('es-PE', { day: 'numeric', month: 'long' })}`);
  }

  const chip = (t: Task) => (
    <button
      key={t._id}
      className={`cal-chip${t.completed ? ' done' : ''}`}
      style={{ ['--chip' as string]: categoryColor(t.category) }}
      draggable
      title={`${t.title} · ${formatDue(t.dueDate as string)}`}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', t._id);
        e.dataTransfer.effectAllowed = 'move';
      }}
      onClick={(e) => {
        e.stopPropagation();
        openTask(t._id);
      }}
    >
      {t.title}
    </button>
  );

  const selectedTasks = byDay.get(keyOf(selected)) ?? [];
  const isToday = sameDay(selected, today);
  const monthLabel = capitalize(cursor.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' }));
  const move = (n: number) => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + n, 1));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Calendario</h1>
          <p className="muted">Arrastra una tarea a otro día para reprogramarla.</p>
        </div>
      </div>

      <div className="cal-layout">
        <section className="panel cal">
          <div className="cal-head">
            <h2>{monthLabel}</h2>
            <div className="cal-nav">
              <button
                className="btn"
                onClick={() => {
                  setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
                  setSelected(startOfDay(today));
                }}
              >
                Hoy
              </button>
              <button className="icon-btn" onClick={() => move(-1)} aria-label="Mes anterior">
                <Icon name="left" />
              </button>
              <button className="icon-btn" onClick={() => move(1)} aria-label="Mes siguiente">
                <Icon name="right" />
              </button>
            </div>
          </div>

          <div className="cal-grid" role="grid" aria-label={monthLabel}>
            {WEEKDAYS.map((w) => (
              <div key={w} className="cal-weekday">
                {w}
              </div>
            ))}
            {days.map((d) => {
              const key = keyOf(d);
              const list = byDay.get(key) ?? [];
              const cls = [
                'cal-cell',
                d.getMonth() !== cursor.getMonth() ? 'other' : '',
                sameDay(d, today) ? 'today' : '',
                sameDay(d, selected) ? 'selected' : '',
                dragOver === key ? 'over' : '',
              ].join(' ');
              return (
                <div
                  key={key}
                  className={cls}
                  role="gridcell"
                  onClick={() => setSelected(startOfDay(d))}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    setDragOver(key);
                  }}
                  onDragLeave={() => setDragOver((k) => (k === key ? null : k))}
                  onDrop={(e) => drop(e, d)}
                >
                  <span className="cal-num">{d.getDate()}</span>
                  {list.slice(0, MAX_CHIPS).map(chip)}
                  {list.length > MAX_CHIPS && <span className="cal-more">+{list.length - MAX_CHIPS} más</span>}
                </div>
              );
            })}
          </div>
        </section>

        <aside className="panel day-panel">
          <h2>{isToday ? 'Hoy' : capitalize(selected.toLocaleDateString('es-PE', { weekday: 'long' }))}</h2>
          <p className="muted small">{capitalize(selected.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }))}</p>

          {selectedTasks.length === 0 ? (
            <p className="empty">No hay tareas para este día.</p>
          ) : (
            <ul className="day-list">
              {selectedTasks.map((t) => (
                <li key={t._id} className={t.completed ? 'done' : ''}>
                  <button
                    className="check"
                    role="checkbox"
                    aria-checked={t.completed}
                    aria-label={t.completed ? 'Marcar como pendiente' : 'Marcar como completada'}
                    onClick={() => patchTask(t._id, { completed: !t.completed })}
                  >
                    {t.completed && <Icon name="check" size={13} />}
                  </button>
                  <button className="day-task" onClick={() => openTask(t._id)}>
                    <span className="task-title">{t.title}</span>
                    <span className="task-meta">
                      <span className="meta-item">
                        <i className="dot" style={{ background: categoryColor(t.category) }} />
                        {t.category}
                      </span>
                      <span className="meta-item">
                        <Icon name="clock" size={13} />
                        {formatDue(t.dueDate as string)}
                      </span>
                    </span>
                  </button>
                  <button
                    className={`icon-btn star${t.favorite ? ' on' : ''}`}
                    aria-label={t.favorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                    onClick={() => patchTask(t._id, { favorite: !t.favorite })}
                  >
                    <Icon name="star" size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button
            className="btn block"
            onClick={() =>
              openCreate({ dueDate: toInputValue(new Date(selected.getFullYear(), selected.getMonth(), selected.getDate(), 9, 0).toISOString()) })
            }
          >
            <Icon name="plus" size={16} />
            Agregar tarea para este día
          </button>
          <p className="faint small">Las tareas sin fecha límite no aparecen en el calendario.</p>
        </aside>
      </div>
    </>
  );
}
