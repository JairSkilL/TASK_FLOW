'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { categoryColor } from '@/lib/categories';
import { useStore } from '@/lib/store';
import Icon from './Icon';

export default function SearchBox() {
  const { tasks, openTask } = useStore();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        input.current?.focus();
        setOpen(true);
      }
    };
    const onDown = (e: MouseEvent) => wrap.current && !wrap.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onDown);
    };
  }, []);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    return tasks.filter((t) => t.title.toLowerCase().includes(term) || t.description.toLowerCase().includes(term)).slice(0, 8);
  }, [q, tasks]);

  return (
    <div className="search" ref={wrap}>
      <Icon name="search" size={16} />
      <input
        ref={input}
        value={q}
        placeholder="Buscar tareas"
        aria-label="Buscar tareas"
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => e.key === 'Escape' && (setQ(''), setOpen(false), e.currentTarget.blur())}
      />
      <kbd>Ctrl K</kbd>
      {open && q.trim() && (
        <ul className="search-results">
          {results.length === 0 && <li className="muted empty-row">Sin resultados</li>}
          {results.map((t) => (
            <li key={t._id}>
              <button
                onClick={() => {
                  openTask(t._id);
                  setOpen(false);
                  setQ('');
                }}
              >
                <i className="dot" style={{ background: categoryColor(t.category) }} />
                <span className={t.completed ? 'done-text' : ''}>{t.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
