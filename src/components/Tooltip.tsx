import type { ReactNode } from 'react';
import { Info } from 'lucide-react';

interface InfoTipProps {
  /** Texto accesible del botón; también es el contenido si no se pasa children. */
  label: string;
  children?: ReactNode;
}

/** Botón de información con burbuja accesible (hover y foco). */
export function InfoTip({ label, children }: InfoTipProps) {
  return (
    <span className="tip">
      <button type="button" className="tip-trigger" aria-label={`Más información: ${label}`}>
        <Info size={13} strokeWidth={2.4} aria-hidden="true" />
      </button>
      <span role="tooltip" className="tip-bubble">
        {children ?? label}
      </span>
    </span>
  );
}

interface JargonProps {
  term: string;
  definition: string;
  children?: ReactNode;
}

/** Palabra técnica con explicación de una línea; nunca queda sin contexto. */
export function Jargon({ term, definition, children }: JargonProps) {
  return (
    <span className="jargon">
      <span className="jargon-word">{children ?? term}</span>
      <InfoTip label={term}>{definition}</InfoTip>
    </span>
  );
}
