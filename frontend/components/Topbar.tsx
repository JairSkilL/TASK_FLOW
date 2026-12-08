'use client';

import Link from 'next/link';
import { useStore } from '@/lib/store';
import Avatar from './Avatar';
import Icon from './Icon';
import NotificationBell from './NotificationBell';
import SearchBox from './SearchBox';

export default function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user, openCreate } = useStore();
  return (
    <header className="topbar">
      <button className="icon-btn menu-btn" onClick={onMenu} aria-label="Abrir menú">
        <Icon name="menu" size={20} />
      </button>
      <SearchBox />
      <div className="topbar-right">
        <button className="btn create" onClick={() => openCreate()}>
          <Icon name="plus" size={16} />
          <span>Crear</span>
        </button>
        <NotificationBell />
        <Link href="/perfil" className="profile-link" aria-label="Mi perfil">
          <Avatar user={user} size={32} />
        </Link>
      </div>
    </header>
  );
}
