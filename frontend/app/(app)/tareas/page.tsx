'use client';

import { useMemo, useState } from 'react';
import Icon from '@/components/Icon';
import TaskList from '@/components/TaskList';
import { CATEGORIES, PRIORITIES } from '@/lib/categories';
import { stripFormat } from '@/components/RichText';
import { useStore } from '@/lib/store';
import type { Priority } from '@/lib/types';

const STATES = { all: 'Todas', pending: 'Pendientes', completed: 'Completadas' } as const;
type State = keyof typeof STATES;
type Sort = 'recent' | 'due' | 'priority';

const WEIGHT: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export default function TasksPage() {
  const { tasks, category, setCategory, openCreate } = useStore();
  const [state, setState] = useState<State>('all');
  const [priority, setPriority] = useState<Priority | null>(null);
  const [sort, setSort] = useState<Sort>('recent');
  const [q, setQ] = useState('');

  const counts = useMemo(() => {
    const pending = tasks.filter((t) => !t.completed).length;
    return { all: tasks.length, pending, completed: tasks.length - pending };
  }, [tasks]);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = tasks.filter(
      (t) =>
        (state === 'all' || t.completed === (state === 'completed')) &&
        (!category || t.category === category) &&
        (!priority || t.priority === priority) &&
        (!term || t.title.toLowerCase().includes(term) || stripFormat(t.description).toLowerCase().includes(term)),
    );
    if (sort === 'due') {
      const due = (d: string | null) => (d ? Date.parse(d) : Infinity);
      list.sort((a, b) => due(a.dueDate) - due(b.dueDate));
    } else if (sort === 'priority') {
      list.sort((a, b) => WEIGHT[a.priority] - WEIGHT[b.priority]);
    }
    return list; // 'recent': ya llegan de la más nueva a la más antigua
  }, [tasks, state, category, priority, sort, q]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Tareas</h1>
          <p className="muted">Organiza, filtra y completa tus actividades.</p>
        </div>
        <button className="btn btn-primary btn-lg" onClick={() => openCreate()}>
          <Icon name="plus" size={18} />
          Nueva tarea
        </button>
      </div>

      <section className="filters">
        <label className="filter-search">
          <Icon name="search" size={17} />
          <input value={q} placeholder="Buscar por nombre o descripción" aria-label="Buscar por nombre o descripción" onChange={(e) => setQ(e.target.value)} />
        </label>

        <div className="filter-row">
          <span className="filter-label">Estado</span>
          <div className="chips" role="group" aria-label="Estado">
            {(Object.keys(STATES) as State[]).map((key) => (
              <button key={key} className={`pill${state === key ? ' on' : ''}`} aria-pressed={state === key} onClick={() => setState(key)}>
                {STATES[key]} <em>{counts[key]}</em>
              </button>
            ))}
          </div>
        </div>

        <div className="filter-row">
          <span className="filter-label">Categoría</span>
          <div className="chips" role="group" aria-label="Categoría">
            <button className={`pill${!category ? ' on' : ''}`} aria-pressed={!category} onClick={() => setCategory(null)}>
              Todas
            </button>
            {CATEGORIES.map((c) => (
              <button key={c.name} className={`pill${category === c.name ? ' on' : ''}`} aria-pressed={category === c.name} onClick={() => setCategory(c.name)}>
                <i className="dot" style={{ background: c.color }} />
                {c.name}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-row">
          <span className="filter-label">Prioridad</span>
          <div className="chips" role="group" aria-label="Prioridad">
            <button className={`pill${!priority ? ' on' : ''}`} aria-pressed={!priority} onClick={() => setPriority(null)}>
              Todas
            </button>
            {PRIORITIES.map((p) => (
              <button key={p.key} className={`pill${priority === p.key ? ' on' : ''}`} aria-pressed={priority === p.key} onClick={() => setPriority(p.key)}>
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="list-bar">
        <span className="muted">
          {visible.length} {visible.length === 1 ? 'tarea' : 'tareas'}
        </span>
        <label className="sort">
          <span className="muted">Ordenar por</span>
          <select className="select" value={sort} aria-label="Ordenar" onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="recent">Más recientes</option>
            <option value="due">Fecha límite</option>
            <option value="priority">Prioridad</option>
          </select>
        </label>
      </div>

      <TaskList tasks={visible} empty={tasks.length === 0 ? 'Aún no tienes tareas. Crea la primera con "Nueva tarea".' : 'No hay tareas con estos filtros.'} />
    </>
  );
}
