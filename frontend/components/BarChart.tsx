interface Point {
  key: string;
  label: string;
  completed: number;
}

// Gráfico de barras en SVG, sin librerías. Los colores salen de variables CSS (claro y oscuro).
export default function BarChart({ data, labelEvery = 1, todayLast = true }: { data: Point[]; labelEvery?: number; todayLast?: boolean }) {
  const W = 640;
  const H = 220;
  const pad = { top: 12, right: 8, bottom: 26, left: 28 };
  const max = Math.max(...data.map((d) => d.completed), 0);
  const top = Math.max(4, Math.ceil(max / 2) * 2);
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;
  const slot = plotW / data.length;
  const barW = Math.min(28, slot * 0.6);
  const ticks = [0, top / 2, top];

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Tareas completadas por periodo">
      {ticks.map((t) => {
        const y = pad.top + plotH - (t / top) * plotH;
        return (
          <g key={t}>
            <line x1={pad.left} x2={W - pad.right} y1={y} y2={y} className="grid" />
            <text x={pad.left - 8} y={y + 4} textAnchor="end" className="axis">
              {t}
            </text>
          </g>
        );
      })}
      {data.map((d, i) => {
        const isToday = todayLast && i === data.length - 1;
        const h = (d.completed / top) * plotH;
        const shown = Math.max(h, d.completed ? 2 : 3);
        const x = pad.left + i * slot + (slot - barW) / 2;
        return (
          <g key={d.key}>
            <rect x={x} y={pad.top + plotH - shown} width={barW} height={shown} rx={3} className={`col${d.completed || isToday ? '' : ' zero'}`}>
              <title>{`${d.label}: ${d.completed} ${d.completed === 1 ? 'tarea' : 'tareas'}`}</title>
            </rect>
            {(i % labelEvery === 0 || isToday) && (
              <text x={x + barW / 2} y={H - 8} textAnchor="middle" className={`axis${isToday ? ' today' : ''}`}>
                {isToday ? 'Hoy' : d.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
