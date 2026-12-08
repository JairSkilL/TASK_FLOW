'use client';

import { useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api';
import type { User } from '@/lib/types';
import Icon from './Icon';

// Formulario de cambio de contraseña. Se usa en el perfil (pide la actual) y en la
// pantalla obligatoria tras una clave temporal (no la pide).
export default function PasswordForm({ askCurrent, onDone }: { askCurrent: boolean; onDone: (user: User) => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const rules = [
    { ok: next.length >= 8, text: '8 caracteres o más' },
    { ok: /[A-Za-z]/.test(next), text: 'Una letra' },
    { ok: /\d/.test(next), text: 'Un número' },
  ];

  async function submit(e: FormEvent) {
    e.preventDefault();
    setMessage('');
    const found: Record<string, string> = {};
    if (askCurrent && !current) found.currentPassword = 'Ingresa tu contraseña actual';
    if (!rules.every((r) => r.ok)) found.newPassword = 'La contraseña no cumple los requisitos';
    if (repeat !== next) found.repeat = 'Las contraseñas no coinciden';
    setErrors(found);
    if (Object.keys(found).length) return;

    setSending(true);
    try {
      const { user } = await api<{ user: User }>('/auth/change-password', 'POST', { currentPassword: current, newPassword: next });
      setCurrent('');
      setNext('');
      setRepeat('');
      onDone(user);
    } catch (err) {
      const error = err as ApiError;
      setErrors(error.errors);
      setMessage(error.errors && Object.keys(error.errors).length ? '' : error.message);
    } finally {
      setSending(false);
    }
  }

  const field = (label: string, value: string, set: (v: string) => void, error: string | undefined, auto: string) => (
    <label className="field">
      <span>{label}</span>
      <span className="password-wrap">
        <input type={show ? 'text' : 'password'} value={value} autoComplete={auto} aria-invalid={Boolean(error)} onChange={(e) => set(e.target.value)} />
        <button type="button" className="icon-btn" aria-label={show ? 'Ocultar contraseñas' : 'Mostrar contraseñas'} onClick={() => setShow(!show)}>
          <Icon name={show ? 'eyeOff' : 'eye'} size={17} />
        </button>
      </span>
      {error && <small className="field-error">{error}</small>}
    </label>
  );

  return (
    <form className="form" onSubmit={submit} noValidate>
      {message && (
        <p className="form-alert" role="alert">
          {message}
        </p>
      )}
      {askCurrent && field('Contraseña actual', current, setCurrent, errors.currentPassword, 'current-password')}
      {field('Nueva contraseña', next, setNext, errors.newPassword, 'new-password')}
      <ul className="rules">
        {rules.map((r) => (
          <li key={r.text} className={r.ok ? 'ok' : ''}>
            <Icon name={r.ok ? 'check' : 'x'} size={12} />
            {r.text}
          </li>
        ))}
      </ul>
      {field('Repite la nueva contraseña', repeat, setRepeat, errors.repeat, 'new-password')}
      <button className="btn btn-primary block" type="submit" disabled={sending}>
        {sending ? 'Guardando…' : 'Actualizar contraseña'}
      </button>
    </form>
  );
}
