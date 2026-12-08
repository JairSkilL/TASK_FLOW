'use client';

import { useState } from 'react';
import { categoryColor, PRIORITIES } from '@/lib/categories';
import { dueLabel, isOverdue } from '@/lib/format';
import { useStore } from '@/lib/store';
import type { Task } from '@/lib/types';
import ConfirmDialog from './ConfirmDialog';
import Icon from './Icon';
import PriorityBars from './PriorityBars';
import RichText from './RichText';

function Ring({ done, total }: { done: number; total: number }) {
  const r = 5.5;
  const c = 2 * Math.PI * r;
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <circle cx="7" cy="7" r={r} fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <circle cx="7" cy="7" r={r} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray={`${(c * done) / total} ${c}`} transform="rotate(-90 7 7)" />
    </svg>
  );
}

export default function TaskItem({ task }: { task: Task }) {
  const { patchTask, openTask, removeTask } = useStore();
  const [confirm, setConfirm] = useState(false);
  const overdue = isOverdue(task);
  const subDone = task.subtasks.filter((s) => s.done).length;
  const priority = PRIORITIES.find((p) => p.key === task.priority);

  return (
    <li className={`task-row${task.completed ? ' done' : ''}`}>
      <button
        className="check"
        role="checkbox"
        aria-checked={task.completed}
        aria-label={task.completed ? 'Marcar como pendiente' : 'Marcar como completada'}
        onClick={() => patchTask(task._id, { completed: !task.completed })}
      >
        {task.completed && <Icon name="check" size={14} />}
      </button>
      <div
        className="task-main"
        role="button"
        tabIndex={0}
        onClick={() => openTask(task._id)}
        onKeyDown={(e) => e.key === 'Enter' && openTask(task._id)}
      >
        <span className="task-title">{task.title}</span>
        {task.description && (
          <div className="task-desc">
            <RichText text={task.description} font={task.font} />
          </div>
        )}
        <span className="task-meta">
          <span className="meta-item">
            <i className="dot" style={{ background: categoryColor(task.category) }} />
            {task.category}
          </span>
          <span className="meta-item">
            <PriorityBars priority={task.priority} />
            {priority?.label}
          </span>
          {task.dueDate && (
            <span className={`meta-item${overdue ? ' overdue' : ''}`}>
              <Icon name="clock" size={14} />
              {dueLabel(task)}
            </span>
          )}
          {task.subtasks.length > 0 && (
            <span className="meta-item">
              <Ring done={subDone} total={task.subtasks.length} />
              {subDone}/{task.subtasks.length}
            </span>
          )}
        </span>
      </div>
      <div className="task-actions">
        <button
          className={`icon-btn star${task.favorite ? ' on' : ''}`}
          aria-label={task.favorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
          aria-pressed={task.favorite}
          onClick={() => patchTask(task._id, { favorite: !task.favorite })}
        >
          <Icon name="star" size={18} />
        </button>
        <button className="icon-btn" aria-label="Editar tarea" onClick={() => openTask(task._id, true)}>
          <Icon name="pencil" size={18} />
        </button>
        <button className="icon-btn" aria-label="Eliminar tarea" onClick={() => setConfirm(true)}>
          <Icon name="trash" size={18} />
        </button>
      </div>
      {confirm && (
        <ConfirmDialog
          title="Eliminar tarea"
          message={`Se eliminará "${task.title}" con sus subtareas y archivos. Esta acción no se puede deshacer.`}
          confirmLabel="Eliminar"
          onCancel={() => setConfirm(false)}
          onConfirm={() => removeTask(task._id)}
        />
      )}
    </li>
  );
}
