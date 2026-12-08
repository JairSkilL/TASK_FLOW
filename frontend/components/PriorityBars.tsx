import type { Priority } from '@/lib/types';

const LEVEL: Record<Priority, number> = { high: 3, medium: 2, low: 1 };

export default function PriorityBars({ priority }: { priority: Priority }) {
  const n = LEVEL[priority];
  return (
    <svg className={`prio prio-${priority}`} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <rect key={i} x={1 + i * 5} y={13 - (i + 1) * 4} width="3.2" height={(i + 1) * 4} rx="1" className={i < n ? 'on' : ''} />
      ))}
    </svg>
  );
}
