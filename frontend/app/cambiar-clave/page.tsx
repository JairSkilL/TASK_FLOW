'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Icon from '@/components/Icon';
import PasswordForm from '@/components/PasswordForm';
import { api } from '@/lib/api';
import type { User } from '@/lib/types';

// Pantalla obligatoria: quien entró con una clave temporal no puede usar la app hasta cambiarla.
export default function ChangePasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    api<{ user: User }>('/auth/me')
      .then(({ user }) => (user.mustChangePassword ? setReady(true) : router.replace('/dashboard')))
      .catch(() => router.replace('/login'));
  }, [router]);

  async function logout() {
    await api('/auth/logout', 'POST').catch(() => undefined);
    router.replace('/login');
  }

  if (!ready) return <div className="boot muted">Cargando…</div>;

  return (
    <main className="auth">
      <div className="auth-card">
        <div className="brand">
          <span className="brand-mark">
            <Icon name="check" size={15} />
          </span>
          TaskFlow
        </div>
        <div>
          <h1>Crea una nueva contraseña</h1>
          <p className="muted">Entraste con una clave temporal. Por seguridad, elige una contraseña propia para continuar.</p>
        </div>
        <PasswordForm askCurrent={false} onDone={() => router.replace('/dashboard')} />
        <button className="link center" onClick={logout}>
          Cerrar sesión
        </button>
      </div>
    </main>
  );
}
