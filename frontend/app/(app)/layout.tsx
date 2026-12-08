import type { ReactNode } from 'react';
import AppShell from '@/components/AppShell';
import { AppProvider } from '@/lib/store';

export default function PrivateLayout({ children }: { children: ReactNode }) {
  return (
    <AppProvider>
      <AppShell>{children}</AppShell>
    </AppProvider>
  );
}
