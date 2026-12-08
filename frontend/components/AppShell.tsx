'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { applyTheme, getThemePref } from '@/lib/theme';
import Sidebar from './Sidebar';
import TaskDrawer from './TaskDrawer';
import TaskModal from './TaskModal';
import Toasts from './Toasts';
import Topbar from './Topbar';

export default function AppShell({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();

  useEffect(() => setMenu(false), [pathname]);

  // Si el tema es "Según el sistema", acompaña los cambios del dispositivo.
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => getThemePref() === 'system' && applyTheme('system');
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  return (
    <div className="shell">
      <Sidebar open={menu} onClose={() => setMenu(false)} />
      <div className="main">
        <Topbar onMenu={() => setMenu(true)} />
        <main className="content">{children}</main>
      </div>
      <TaskDrawer />
      <TaskModal />
      <Toasts />
    </div>
  );
}
