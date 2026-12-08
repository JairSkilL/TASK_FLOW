'use client';

import { useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { useStore } from '@/lib/store';
import type { Task } from '@/lib/types';
import Icon from './Icon';

export default function Subtasks({ task }: { task: Task }) {
  const { replaceTask, fail } = useStore();
  const [title, setTitle] = useState('');
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);

  const total = task.subtasks.length;
  const done = task.subtasks.filter((s) => s.done).length;
  const percent = total ? Math.round((done / total) * 100) : 0;

  async function call(method: string, path: string, body?: unknown) {
    setBusy(true);
    try {
      const { task: updated } = await api<{ task: Task }>(`/tasks/${task._id}/subtasks${path}`, method, body);
      replaceTask(updated);
      return true;
    } catch (e) {
      fail(e);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function add(e: FormEvent) {
    e.preventDefault();
    const value = title.trim();
    if (!value) return setAdding(false);
    if (await call('POST', '', { title: value })) setTitle('');
  }

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h3>Subtareas</h3>
          <p className="muted small">{total ? `${done} de ${total} completadas` : 'Divide la tarea en pasos pequeños'}</p>
        </div>
        {total > 0 && <strong className="card-figure">{percent}%</strong>}
      </div>

      {total > 0 && (
        <div className="segbar" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Progreso de subtareas">
          {task.subtasks.map((s) => (
            <span key={s.id} className={s.done ? 'on' : ''} />
          ))}
        </div>
      )}

      <ul className="sub-list">
        {task.subtasks.map((s) => (
          <li key={s.id} className={s.done ? 'done' : ''}>
            <button
              className="check round"
              role="checkbox"
              aria-checked={s.done}
              aria-label={s.done ? 'Marcar como pendiente' : 'Marcar como hecha'}
              disabled={busy}
              onClick={() => call('PATCH', `/${s.id}`, { done: !s.done })}
            >
              {s.done && <Icon name="check" size={14} />}
            </button>
            <input
              key={s.title}
              className="sub-title"
              defaultValue={s.title}
              maxLength={120}
              aria-label="Título de la subtarea"
              onBlur={(e) => {
                const value = e.target.value.trim();
                if (value && value !== s.title) call('PATCH', `/${s.id}`, { title: value });
                else e.target.value = s.title;
              }}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            />
            <button className="icon-btn sub-del" aria-label="Eliminar subtarea" disabled={busy} onClick={() => call('DELETE', `/${s.id}`)}>
              <Icon name="trash" size={16} />
            </button>
          </li>
        ))}
      </ul>

      {adding ? (
        <form className="add-row" onSubmit={add}>
          <input
            autoFocus
            value={title}
            maxLength={120}
            placeholder="Escribe la subtarea y presiona Enter"
            aria-label="Nueva subtarea"
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && (setTitle(''), setAdding(false))}
          />
          <button type="submit" className="btn btn-soft">
            Agregar
          </button>
        </form>
      ) : (
        <button className="add-dashed" onClick={() => setAdding(true)}>
          <Icon name="plus" size={16} />
          Agregar subtarea
        </button>
      )}
    </section>
  );
}
