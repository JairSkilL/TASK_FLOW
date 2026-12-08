'use client';

import { useRef, useState, type FormEvent } from 'react';
import Avatar from '@/components/Avatar';
import Icon from '@/components/Icon';
import PasswordForm from '@/components/PasswordForm';
import { api, ApiError } from '@/lib/api';
import { cropToSquare } from '@/lib/imageCrop';
import { useStore } from '@/lib/store';
import type { User } from '@/lib/types';

export default function ProfilePage() {
  const { user, setUser, tasks, toast, fail } = useStore();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ? `+${user.phone}` : '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const done = tasks.filter((t) => t.completed).length;

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const { user: updated } = await api<{ user: User }>('/account/profile', 'PATCH', { name, phone });
      setUser(updated);
      setPhone(updated.phone ? `+${updated.phone}` : '');
      toast('Perfil actualizado');
    } catch (err) {
      const error = err as ApiError;
      if (Object.keys(error.errors ?? {}).length) setErrors(error.errors);
      else fail(err);
    } finally {
      setSaving(false);
    }
  }

  async function saveAvatar(avatar: string | null) {
    try {
      const { user: updated } = await api<{ user: User }>('/account/profile', 'PATCH', { avatar });
      setUser(updated);
      toast(avatar ? 'Foto actualizada' : 'Ahora se muestra tu inicial');
    } catch (err) {
      fail(err);
    }
  }

  async function pickPhoto(files: FileList | null) {
    const picked = files?.[0];
    if (file.current) file.current.value = '';
    if (!picked) return;
    if (!/^image\/(jpeg|png|webp)$/.test(picked.type)) return toast('Usa una imagen JPG, PNG o WebP', 'error');
    try {
      await saveAvatar(await cropToSquare(picked));
    } catch {
      toast('No se pudo leer la imagen', 'error');
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Perfil</h1>
          <p className="muted">Administra tus datos y la seguridad de tu cuenta.</p>
        </div>
      </div>

      <div className="two-col">
        <section className="panel">
          <h2>Información general</h2>
          <div className="profile-top">
            <Avatar user={user} size={76} />
            <div>
              <strong>{user.name}</strong>
              <p className="muted small">
                Miembro desde el{' '}
                {user.createdAt ? new Date(user.createdAt).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'}
              </p>
              <div className="row-gap">
                <button className="btn" onClick={() => file.current?.click()}>
                  <Icon name="camera" size={15} />
                  Cambiar foto
                </button>
                <button className="btn" onClick={() => saveAvatar(null)} disabled={!user.avatar}>
                  Usar mi inicial
                </button>
              </div>
              <input ref={file} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(e) => pickPhoto(e.target.files)} />
              <p className="faint small">JPG, PNG o WebP. Se recorta en cuadrado automáticamente.</p>
            </div>
          </div>

          <div className="mini-stats">
            <div>
              <span className="muted small">Tareas creadas</span>
              <strong>{tasks.length}</strong>
            </div>
            <div>
              <span className="muted small">Completadas</span>
              <strong>{done}</strong>
            </div>
            <div>
              <span className="muted small">Pendientes</span>
              <strong>{tasks.length - done}</strong>
            </div>
          </div>

          <form className="form" onSubmit={saveProfile} noValidate>
            <label className="field">
              <span>Nombre completo</span>
              <input value={name} maxLength={60} aria-invalid={Boolean(errors.name)} onChange={(e) => setName(e.target.value)} />
              {errors.name && <small className="field-error">{errors.name}</small>}
            </label>
            <label className="field">
              <span>Correo electrónico</span>
              <input value={user.email} disabled />
              <small className="faint">El correo es tu identificador y no se puede cambiar.</small>
            </label>
            <label className="field">
              <span>Número de celular (opcional)</span>
              <input type="tel" value={phone} placeholder="+51 987 654 321" aria-invalid={Boolean(errors.phone)} onChange={(e) => setPhone(e.target.value)} />
              {errors.phone ? <small className="field-error">{errors.phone}</small> : <small className="faint">Sirve para recuperar tu acceso por WhatsApp.</small>}
            </label>
            <div>
              <button className="btn btn-primary" type="submit" disabled={saving}>
                Guardar cambios
              </button>
            </div>
          </form>
        </section>

        <section className="panel">
          <h2>Cambiar contraseña</h2>
          <PasswordForm askCurrent onDone={(updated) => { setUser(updated); toast('Contraseña actualizada'); }} />
        </section>
      </div>
    </>
  );
}
