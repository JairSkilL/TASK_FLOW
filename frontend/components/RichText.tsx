import type { ReactNode } from 'react';
import type { FontKey } from '@/lib/types';

// Convierte **negrita** y *cursiva* en elementos de React (nunca HTML), así no hay riesgo de inyección.
function inline(line: string): ReactNode[] {
  return line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part, i) => {
    if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>;
    return part;
  });
}

export const stripFormat = (text: string) => text.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1');

export default function RichText({ text, font }: { text: string; font: FontKey }) {
  return (
    <div className={`rich font-${font}`}>
      {text.split('\n').map((line, i) => (
        <p key={i}>{line ? inline(line) : <br />}</p>
      ))}
    </div>
  );
}
