'use client';

import { useRef, type KeyboardEvent } from 'react';
import { FONTS } from '@/lib/categories';
import type { FontKey } from '@/lib/types';

interface Props {
  value: string;
  font: FontKey;
  onChange: (value: string) => void;
  onFontChange: (font: FontKey) => void;
  max?: number;
  rows?: number;
  autoFocus?: boolean;
}

// Editor de texto con negrita (**), cursiva (*) y tipo de letra. Guarda texto plano.
export default function RichEditor({ value, font, onChange, onFontChange, max = 2000, rows = 5, autoFocus }: Props) {
  const area = useRef<HTMLTextAreaElement>(null);

  // Envuelve la selección con el marcador; si ya lo tiene, lo quita.
  function wrap(marker: string) {
    const el = area.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const selected = value.slice(s, e);
    const m = marker.length;
    const wrapped = selected.length >= m * 2 && selected.startsWith(marker) && selected.endsWith(marker);
    const inner = wrapped ? selected.slice(m, -m) : selected;
    const next = wrapped
      ? value.slice(0, s) + inner + value.slice(e)
      : value.slice(0, s) + marker + inner + marker + value.slice(e);
    const from = wrapped ? s : s + m;
    onChange(next.slice(0, max));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(from, from + inner.length);
    });
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!(e.ctrlKey || e.metaKey)) return;
    if (e.key === 'b') {
      e.preventDefault();
      wrap('**');
    } else if (e.key === 'i') {
      e.preventDefault();
      wrap('*');
    }
  }

  return (
    <div className="editor">
      <div className="editor-bar">
        <button className="fmt" type="button" title="Negrita (Ctrl+B)" aria-label="Negrita" onMouseDown={(e) => e.preventDefault()} onClick={() => wrap('**')}>
          <b>B</b>
        </button>
        <button className="fmt" type="button" title="Cursiva (Ctrl+I)" aria-label="Cursiva" onMouseDown={(e) => e.preventDefault()} onClick={() => wrap('*')}>
          <i>I</i>
        </button>
        <select className="select font-pick" aria-label="Tipo de letra" value={font} onChange={(e) => onFontChange(e.target.value as FontKey)}>
          {FONTS.map((f) => (
            <option key={f.key} value={f.key}>
              {f.label}
            </option>
          ))}
        </select>
        <span className="editor-hint">Selecciona texto y aplica el formato</span>
        <span className="editor-count">
          {value.length}/{max}
        </span>
      </div>
      <textarea
        ref={area}
        className={`editor-area font-${font}`}
        value={value}
        rows={rows}
        maxLength={max}
        autoFocus={autoFocus}
        placeholder="Describe qué necesitas realizar..."
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
      />
    </div>
  );
}
