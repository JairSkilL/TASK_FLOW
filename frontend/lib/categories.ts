import type { FontKey, Priority } from './types';

export const CATEGORIES = [
  { name: 'Trabajo', color: 'var(--c-trabajo)' },
  { name: 'Personal', color: 'var(--c-personal)' },
  { name: 'Estudios', color: 'var(--c-estudios)' },
  { name: 'Hogar', color: 'var(--c-hogar)' },
  { name: 'Otros', color: 'var(--c-otros)' },
];

export const categoryColor = (name: string) => CATEGORIES.find((c) => c.name === name)?.color ?? 'var(--c-otros)';

export const PRIORITIES: { key: Priority; label: string }[] = [
  { key: 'high', label: 'Alta' },
  { key: 'medium', label: 'Media' },
  { key: 'low', label: 'Baja' },
];

export const FONTS: { key: FontKey; label: string }[] = [
  { key: 'default', label: 'Normal' },
  { key: 'serif', label: 'Serif' },
  { key: 'mono', label: 'Monoespaciada' },
  { key: 'hand', label: 'Manuscrita' },
];
