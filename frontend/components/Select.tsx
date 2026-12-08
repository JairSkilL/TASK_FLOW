'use client';

export interface Option {
  value: string;
  label: string;
  color?: string;
}

// <select> nativo con un punto de color a la izquierda.
export default function Select({
  value,
  onChange,
  options,
  label,
  square = false,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  label: string;
  square?: boolean;
}) {
  const current = options.find((o) => o.value === value);
  return (
    <span className="sel">
      {current?.color && <i className={`dot${square ? ' square' : ''}`} style={{ background: current.color }} />}
      <select className="select" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </span>
  );
}
