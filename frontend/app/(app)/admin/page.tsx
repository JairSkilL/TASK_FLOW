'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from '@/components/ConfirmDialog';
import Icon from '@/components/Icon';
import Modal from '@/components/Modal';
import { api } from '@/lib/api';
import { useStore } from '@/lib/store';
import type { AdminUser } from '@/lib/types';

const formatPhone = (p: string | null) => (p ? `+${p}` : '—');

export default function AdminPage() {
  const router = useRouter();
  const { user, toast, fail } = useStore();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState<AdminUser | null>(null);
  const [issued, setIssued] = useState<{ user: AdminUser; password: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (user.role !== 'admin') router.replace('/dashboard');
  }, [user.role, router]);

  // Búsqueda con pequeña espera para no consultar en cada tecla.
  const load = useCallback(
    async (term: string) => {
      try {
        const data = await api<{ users: AdminUser[] }>(`/admin/users?q=${encodeURIComponent(term)}`);
        setUsers(data.users);
      } catch (e) {
        fail(e);
      } finally {
        setLoading(false);
      }
    },
    [fail],
  );

  useEffect(() => {
    if (user.role !== 'admin') return;
    const timer = setTimeout(() => load(q), 250);
    return () => clearTimeout(timer);
  }, [q, load, user.role]);

  async function generate(target: AdminUser) {
    setResetting(null);
    try {
      const data = await api<{ temporaryPassword: string; user: AdminUser }>(`/admin/users/${target.id}/temp-password`, 'POST');
      setCopied(false);
      setIssued({ user: data.user, password: data.temporaryPassword });
      setUsers((list) => list.map((u) => (u.id === data.user.id ? data.user : u)));
    } catch (e) {
      fail(e);
    }
  }

  async function toggleActive(target: AdminUser) {
    try {
      const { user: updated } = await api<{ user: AdminUser }>(`/admin/users/${target.id}/active`, 'PATCH', { active: !target.active });
      setUsers((list) => list.map((u) => (u.id === updated.id ? updated : u)));
      toast(updated.active ? 'Cuenta activada' : 'Cuenta desactivada');
    } catch (e) {
      fail(e);
    }
  }

  async function copy() {
    if (!issued) return;
    try {
      await navigator.clipboard.writeText(issued.password);
      setCopied(true);
    } catch {
      toast('No se pudo copiar. Selecciona la clave y cópiala manualmente.', 'error');
    }
  }

  if (user.role !== 'admin') return null;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Administración</h1>
          <p className="muted">Usuarios registrados, claves temporales y estado de las cuentas.</p>
        </div>
      </div>

      <div className="search wide">
        <Icon name="search" size={16} />
        <input value={q} placeholder="Buscar por teléfono, correo o nombre" aria-label="Buscar usuarios" onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Teléfono</th>
              <th>Estado</th>
              <th className="right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <strong>{u.name}</strong>
                  <span className="muted small block-text">{u.email}</span>
                </td>
                <td>
                  {u.phone ? (
                    <a className="phone" href={`https://wa.me/${u.phone}`} target="_blank" rel="noopener noreferrer" title="Abrir chat de WhatsApp">
                      {formatPhone(u.phone)}
                    </a>
                  ) : (
                    <span className="faint">—</span>
                  )}
                </td>
                <td>
                  <span className={`status ${u.active ? 'on' : 'off'}`}>{u.active ? 'Activo' : 'Desactivado'}</span>
                  {u.mustChangePassword && <span className="muted small block-text">Debe cambiar su clave</span>}
                </td>
                <td className="right">
                  {u.role === 'admin' ? (
                    <span className="faint small">Administrador</span>
                  ) : (
                    <div className="row-gap end">
                      <button className="btn" onClick={() => setResetting(u)}>
                        <Icon name="key" size={15} />
                        Generar clave temporal
                      </button>
                      <button className="btn" onClick={() => toggleActive(u)}>
                        {u.active ? 'Desactivar' : 'Activar'}
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && users.length === 0 && <p className="empty">No se encontraron usuarios.</p>}
      </div>

      {resetting && (
        <ConfirmDialog
          title="Generar clave temporal"
          message={`Se reemplazará la contraseña de ${resetting.name}, se cerrarán sus sesiones y tendrá que crear una nueva al entrar.`}
          confirmLabel="Generar clave"
          danger={false}
          onCancel={() => setResetting(null)}
          onConfirm={() => generate(resetting)}
        />
      )}

      {issued && (
        <Modal title="Clave temporal generada" onClose={() => setIssued(null)}>
          <p className="muted modal-text">
            Cópiala ahora y envíasela a <strong>{issued.user.name}</strong>. Por seguridad no volverá a mostrarse.
          </p>
          <div className="secret">
            <code>{issued.password}</code>
            <button className="btn" onClick={copy}>
              <Icon name={copied ? 'check' : 'copy'} size={15} />
              {copied ? 'Copiada' : 'Copiar'}
            </button>
          </div>
          <div className="modal-actions">
            {issued.user.phone && (
              <a className="btn" href={`https://wa.me/${issued.user.phone}`} target="_blank" rel="noopener noreferrer">
                <Icon name="message" size={15} />
                Abrir WhatsApp
              </a>
            )}
            <button className="btn btn-primary" onClick={() => setIssued(null)}>
              Listo
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
