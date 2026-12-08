'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api';
import type { User } from '@/lib/types';
import Icon from './Icon';

const ADMIN_WHATSAPP = (process.env.NEXT_PUBLIC_ADMIN_WHATSAPP ?? '').replace(/\D/g, '');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register';
  const router = useRouter();
  const [values, setValues] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [help, setHelp] = useState(false);
  const [helpPhone, setHelpPhone] = useState('');

  const digits = (s: string) => s.replace(/\D/g, '');

  function validate() {
    const found: Record<string, string> = {};
    if (isRegister && values.name.trim().length < 2) found.name = 'Escribe tu nombre';
    if (!EMAIL_RE.test(values.email.trim())) found.email = 'Ingresa un correo válido';
    if (isRegister && values.phone.trim() && (digits(values.phone).length < 9 || digits(values.phone).length > 15)) {
      found.phone = 'Ingresa un teléfono válido, con código de país';
    }
    if (!values.password) found.password = 'Ingresa tu contraseña';
    if (isRegister) {
      if (values.password.length < 8 || !/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) {
        found.password = 'Mínimo 8 caracteres, con letras y números';
      }
      if (values.confirm !== values.password) found.confirm = 'Las contraseñas no coinciden';
    }
    return found;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    setSending(true);
    try {
      const { name, email, phone, password } = values;
      const body = isRegister ? { name, email, password, ...(phone.trim() ? { phone } : {}) } : { email, password };
      const { user } = await api<{ user: User }>(`/auth/${mode}`, 'POST', body);
      router.replace(user.mustChangePassword ? '/cambiar-clave' : '/dashboard');
    } catch (e) {
      const error = e as ApiError;
      setErrors(error.errors);
      setMessage(error.message);
      setSending(false);
    }
  }

  const set = (key: keyof typeof values, value: string) => setValues({ ...values, [key]: value });

  const input = (key: keyof typeof values, label: string, type: string, autoComplete: string, hint?: string) => (
    <label className="field">
      <span>{label}</span>
      <input
        name={key}
        type={type}
        autoComplete={autoComplete}
        value={values[key]}
        aria-invalid={Boolean(errors[key])}
        onChange={(e) => set(key, e.target.value)}
      />
      {errors[key] ? <small className="field-error">{errors[key]}</small> : hint && <small className="faint">{hint}</small>}
    </label>
  );

  const passwordField = (key: 'password' | 'confirm', label: string, autoComplete: string) => (
    <label className="field">
      <span>{label}</span>
      <span className="password-wrap">
        <input
          name={key}
          type={showPassword ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={values[key]}
          aria-invalid={Boolean(errors[key])}
          onChange={(e) => set(key, e.target.value)}
        />
        {key === 'password' && (
          <button type="button" className="icon-btn" aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShowPassword(!showPassword)}>
            <Icon name={showPassword ? 'eyeOff' : 'eye'} size={17} />
          </button>
        )}
      </span>
      {errors[key] && <small className="field-error">{errors[key]}</small>}
    </label>
  );

  const helpText = `Hola, olvidé mi contraseña de TaskFlow.${values.email.trim() ? ` Mi correo es ${values.email.trim()}.` : ''} Mi teléfono es ${helpPhone.trim()}.`;
  const helpUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(helpText)}`;

  return (
    <main className="auth">
      <form className="auth-card" onSubmit={submit} noValidate>
        <div className="brand">
          <span className="brand-mark">
            <Icon name="check" size={15} />
          </span>
          TaskFlow
        </div>
        <div>
          <h1>{isRegister ? 'Crea tu cuenta' : 'Inicia sesión'}</h1>
          <p className="muted">{isRegister ? 'Organiza tus tareas en un solo lugar.' : 'Bienvenido de nuevo.'}</p>
        </div>

        {message && (
          <p className="form-alert" role="alert">
            {message}
          </p>
        )}

        {isRegister && input('name', 'Nombre completo', 'text', 'name')}
        {input('email', 'Correo electrónico', 'email', 'email')}
        {isRegister && input('phone', 'Teléfono (opcional)', 'tel', 'tel', 'Con código de país, por ejemplo +51 987 654 321')}
        {passwordField('password', 'Contraseña', isRegister ? 'new-password' : 'current-password')}
        {isRegister && passwordField('confirm', 'Confirmar contraseña', 'new-password')}

        <button className="btn btn-primary block" type="submit" disabled={sending}>
          {sending ? 'Un momento…' : isRegister ? 'Crear cuenta' : 'Entrar'}
        </button>

        {!isRegister && ADMIN_WHATSAPP && (
          <div className="help">
            <button type="button" className="link" onClick={() => setHelp(!help)} aria-expanded={help}>
              ¿Olvidaste tu contraseña? Pedir ayuda
            </button>
            {help && (
              <div className="help-box">
                <p className="muted small">
                  Escríbenos por WhatsApp desde el número con el que te registraste. Verificaremos tu cuenta y te daremos una clave temporal.
                </p>
                <input
                  type="tel"
                  value={helpPhone}
                  placeholder="Tu teléfono registrado"
                  aria-label="Tu teléfono registrado"
                  onChange={(e) => setHelpPhone(e.target.value)}
                />
                <a
                  className={`btn block${digits(helpPhone).length < 9 ? ' disabled' : ''}`}
                  href={digits(helpPhone).length < 9 ? undefined : helpUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-disabled={digits(helpPhone).length < 9}
                >
                  <Icon name="message" size={16} />
                  Abrir WhatsApp
                </a>
              </div>
            )}
          </div>
        )}

        <p className="muted center small">
          {isRegister ? '¿Ya tienes cuenta? ' : '¿No tienes cuenta? '}
          <Link href={isRegister ? '/login' : '/registro'}>{isRegister ? 'Inicia sesión' : 'Regístrate'}</Link>
        </p>
      </form>
    </main>
  );
}
