'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { CATEGORIES, categoryColor, PRIORITIES } from '@/lib/categories';
import { capitalize, dueLabel, isOverdue, joinDue, splitDue } from '@/lib/format';
import { useStore } from '@/lib/store';
import type { FontKey, Priority, Task } from '@/lib/types';
import Attachments from './Attachments';
import ConfirmDialog from './ConfirmDialog';
import DueFields from './DueFields';
import Icon from './Icon';
import PriorityBars from './PriorityBars';
import RichEditor from './RichEditor';
import RichText from './RichText';
import Select from './Select';
import Subtasks from './Subtasks';

const PRIORITY_COLOR: Record<Priority, string> = { high: 'var(--danger)', medium: 'var(--warn)', low: 'var(--ok)' };

function EditForm({ task, onDone }: { task: Task; onDone: () => void }) {
  const { patchTask } = useStore();
  const initial = splitDue(task.dueDate);
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description);
  const [font, setFont] = useState<FontKey>(task.font);
  const [category, setCategory] = useState(task.category);
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [date, setDate] = useState(initial.date);
  const [clock, setClock] = useState(initial.time);

  async function save() {
    const value = title.trim();
    if (!value) return;
    const patch: Record<string, unknown> = {};
    if (value !== task.title) patch.title = value;
    if (description.trim() !== task.description) patch.description = description;
    if (font !== task.font) patch.font = font;
    if (category !== task.category) patch.category = category;
    if (priority !== task.priority) patch.priority = priority;
    const due = joinDue(date, clock);
    if (due !== task.dueDate && (due === null || task.dueDate === null || Date.parse(due) !== Date.parse(task.dueDate))) patch.dueDate = due;
    if (Object.keys(patch).length) await patchTask(task._id, patch);
    onDone();
  }

  return (
    <div className="form edit-form">
      <label className="field">
        <span>Nombre de la tarea</span>
        <input value={title} maxLength={120} aria-label="Título" onChange={(e) => setTitle(e.target.value)} />
      </label>
      <div className="grid-2">
        <div className="field">
          <span>Categoría</span>
          <Select label="Categoría" value={category} onChange={setCategory} options={CATEGORIES.map((c) => ({ value: c.name, label: c.name, color: c.color }))} />
        </div>
        <div className="field">
          <span>Prioridad</span>
          <Select
            label="Prioridad"
            square
            value={priority}
            onChange={(v) => setPriority(v as Priority)}
            options={PRIORITIES.map((p) => ({ value: p.key, label: p.label, color: PRIORITY_COLOR[p.key] }))}
          />
        </div>
      </div>
      <DueFields date={date} time={clock} onDate={setDate} onTime={setClock} />
      <div className="field">
        <span>Descripción</span>
        <RichEditor value={description} font={font} onChange={setDescription} onFontChange={setFont} rows={5} />
      </div>
      <div className="row-gap end">
        <button className="btn" onClick={onDone}>
          Cancelar
        </button>
        <button className="btn btn-primary" onClick={save}>
          Guardar cambios
        </button>
      </div>
    </div>
  );
}

function Panel({ task }: { task: Task }) {
  const { patchTask, removeTask, openTask, openEdit } = useStore();
  const [editing, setEditing] = useState(openEdit);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !confirm && openTask(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirm, openTask]);

  const priority = PRIORITIES.find((p) => p.key === task.priority);

  return (
    <div className="overlay right" onMouseDown={(e) => e.target === e.currentTarget && openTask(null)}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Detalle de la tarea" style={{ '--cat': categoryColor(task.category) } as CSSProperties}>
        <header className="drawer-head">
          <button className="btn" onClick={() => patchTask(task._id, { completed: !task.completed })}>
            <Icon name="check" size={16} />
            {task.completed ? 'Marcar como pendiente' : 'Marcar como completada'}
          </button>
          <div className="drawer-tools">
            <button
              className={`icon-btn star${task.favorite ? ' on' : ''}`}
              aria-label={task.favorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
              aria-pressed={task.favorite}
              onClick={() => patchTask(task._id, { favorite: !task.favorite })}
            >
              <Icon name="star" />
            </button>
            <button className={`icon-btn${editing ? ' active' : ''}`} aria-label="Editar tarea" aria-pressed={editing} onClick={() => setEditing((v) => !v)}>
              <Icon name="pencil" />
            </button>
            <button className="icon-btn" aria-label="Eliminar tarea" onClick={() => setConfirm(true)}>
              <Icon name="trash" />
            </button>
            <button className="icon-btn" aria-label="Cerrar" onClick={() => openTask(null)}>
              <Icon name="x" />
            </button>
          </div>
        </header>

        <div className="drawer-body">
          {editing ? (
            <EditForm key={task._id} task={task} onDone={() => setEditing(false)} />
          ) : (
            <>
              <h2 className={`drawer-title${task.completed ? ' done' : ''}`}>{task.title}</h2>
              <div className="tags">
                <span className="meta-item">
                  <i className="dot" style={{ background: categoryColor(task.category) }} />
                  {task.category}
                </span>
                <span className="meta-item">
                  <PriorityBars priority={task.priority} />
                  {priority?.label}
                </span>
                {task.dueDate && (
                  <span className={`meta-item${isOverdue(task) ? ' overdue' : ''}`}>
                    <Icon name="clock" size={14} />
                    {dueLabel(task)}
                  </span>
                )}
              </div>
              {task.description && <RichText text={task.description} font={task.font} />}
            </>
          )}

          <Subtasks task={task} />
          <Attachments taskId={task._id} />

          <p className="faint small drawer-foot">
            Creada el {capitalize(new Date(task.createdAt).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' }))}
          </p>
        </div>
      </aside>

      {confirm && (
        <ConfirmDialog
          title="Eliminar tarea"
          message={`Se eliminará "${task.title}" con sus subtareas y archivos. Esta acción no se puede deshacer.`}
          confirmLabel="Eliminar"
          onCancel={() => setConfirm(false)}
          onConfirm={() => removeTask(task._id)}
        />
      )}
    </div>
  );
}

export default function TaskDrawer() {
  const { tasks, openedId } = useStore();
  const task = tasks.find((t) => t._id === openedId);
  return task ? <Panel key={task._id} task={task} /> : null;
}
