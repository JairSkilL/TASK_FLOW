'use client';

import Icon from './Icon';

// Fecha y hora opcionales; la hora solo se habilita cuando hay fecha.
export default function DueFields({
  date,
  time,
  onDate,
  onTime,
}: {
  date: string;
  time: string;
  onDate: (v: string) => void;
  onTime: (v: string) => void;
}) {
  return (
    <div className="grid-2">
      <label className="field">
        <span>
          Fecha límite <small className="faint">opcional</small>
        </span>
        <span className="input-icon">
          <Icon name="calendar" size={16} />
          <input type="date" value={date} min="2000-01-01" max="2100-12-31" onChange={(e) => onDate(e.target.value)} />
        </span>
      </label>
      <label className="field">
        <span>
          Hora <small className="faint">opcional</small>
        </span>
        <span className="input-icon">
          <Icon name="clock" size={16} />
          <input type="time" value={time} disabled={!date} onChange={(e) => onTime(e.target.value)} />
        </span>
      </label>
    </div>
  );
}
