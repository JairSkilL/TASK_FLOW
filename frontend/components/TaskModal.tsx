'use client';

import { useRef, useState, type FormEvent } from 'react';
import { api, uploadFile } from '@/lib/api';
import { CATEGORIES, PRIORITIES } from '@/lib/categories';
import { ACCEPT, extOf, fileProblem, MAX_FILES } from '@/lib/files';
import { formatSize, joinDue } from '@/lib/format';
import { useStore } from '@/lib/store';
import type { FontKey, Priority, Task } from '@/lib/types';
import DueFields from './DueFields';
import Icon from './Icon';
import Modal from './Modal';
import RichEditor from './RichEditor';
import Select from './Select';

const PRIORITY_COLOR: Record<Priority, string> = { high: 'var(--danger)', medium: 'var(--warn)', low: 'var(--ok)' };
const MAX_SUBTASKS = 30;

function CreateForm() {
  const { addTask, replaceTask, closeCreate, createDefaults, toast, fail } = useStore();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [font, setFont] = useState<FontKey>('default');
  const [category, setCategory] = useState('Personal');
  const [priority, setPriority] = useState<Priority>('medium');
  const [date, setDate] = useState((createDefaults.dueDate ?? '').slice(0, 10));
  const [clock, setClock] = useState((createDefaults.dueDate ?? '').slice(11, 16));
  const [subs, setSubs] = useState<string[]>([]);
  const [subText, setSubText] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  function addSub() {
    const value = subText.trim();
    if (!value || subs.length >= MAX_SUBTASKS) return;
    setSubs((list) => [...list, value.slice(0, 120)]);
    setSubText('');
  }

  function pick(list: FileList | null) {
    if (!list) return;
    const next = [...files];
    for (const file of Array.from(list)) {
      const problem = fileProblem(file);
      if (problem) toast(problem, 'error');
      else if (next.length >= MAX_FILES) toast(`Máximo ${MAX_FILES} archivos por tarea`, 'error');
      else next.push(file);
    }
    setFiles(next);
    if (picker.current) picker.current.value = '';
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return setError('Escribe un nombre para la tarea');
    setSending(true);
    const task = await addTask({ title, description, font, category, priority, dueDate: joinDue(date, clock) });
    if (task) {
      let latest: Task | null = null;
      try {
        for (const s of subs) latest = (await api<{ task: Task }>(`/tasks/${task._id}/subtasks`, 'POST', { title: s })).task;
        if (latest) replaceTask(latest);
        for (const f of files) await uploadFile(task._id, f);
      } catch (err) {
        fail(err);
      }
      closeCreate();
    }
    setSending(false);
  }

  return (
    <Modal title="Crear nueva tarea" onClose={closeCreate} width={540}>
      <form className="form" onSubmit={submit} noValidate>
        <label className="field">
          <span>Nombre de la tarea</span>
          <input
            value={title}
            maxLength={120}
            autoFocus
            placeholder="Ej. Terminar proyecto de programación"
            aria-invalid={Boolean(error)}
            onChange={(e) => {
              setTitle(e.target.value);
              setError('');
            }}
          />
          {error && <small className="field-error">{error}</small>}
        </label>

        <div className="field">
          <span>Descripción</span>
          <RichEditor value={description} font={font} onChange={setDescription} onFontChange={setFont} rows={5} />
        </div>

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
          <span>
            Subtareas <small className="faint">divide la tarea en pasos pequeños</small>
          </span>
          <div className="add-row">
            <input
              value={subText}
              maxLength={120}
              placeholder="Ej. Diseñar la página principal"
              aria-label="Nueva subtarea"
              onChange={(e) => setSubText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSub();
                }
              }}
            />
            <button type="button" className="btn btn-soft" onClick={addSub}>
              Agregar
            </button>
          </div>
          {subs.length > 0 && (
            <ul className="chosen">
              {subs.map((s, i) => (
                <li key={i}>
                  <span className="ring-empty" />
                  <span>{s}</span>
                  <button type="button" className="icon-btn" aria-label={`Quitar ${s}`} onClick={() => setSubs((l) => l.filter((_, j) => j !== i))}>
                    <Icon name="x" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="field">
          <span>
            Archivos <small className="faint">PDF, imágenes o documentos, máx. 5 MB c/u</small>
          </span>
          <button type="button" className="attach-btn" onClick={() => picker.current?.click()}>
            <Icon name="paperclip" size={16} />
            Adjuntar archivos
          </button>
          <input ref={picker} type="file" multiple hidden accept={ACCEPT} aria-label="Archivos" onChange={(e) => pick(e.target.files)} />
          {files.length > 0 && (
            <ul className="chosen">
              {files.map((f, i) => (
                <li key={i}>
                  <span className="filetype sm">{extOf(f.name).slice(0, 4)}</span>
                  <span className="grow">{f.name}</span>
                  <small className="faint">{formatSize(f.size)}</small>
                  <button type="button" className="icon-btn" aria-label={`Quitar ${f.name}`} onClick={() => setFiles((l) => l.filter((_, j) => j !== i))}>
                    <Icon name="x" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button className="btn btn-primary btn-lg block" type="submit" disabled={sending}>
          <Icon name="plus" size={18} />
          {sending ? 'Creando…' : 'Crear'}
        </button>
      </form>
    </Modal>
  );
}

export default function TaskModal() {
  const { createOpen } = useStore();
  return createOpen ? <CreateForm /> : null;
}
