import type { Binding, CutVariant, FormatId } from '../domain/types';
import { DEFAULT_SETTINGS } from '../domain/formats';
import { PAPER_SIZES } from '../domain/paper';
import { impose } from '../domain/imposition';

const PASTELS = ['#d9e5ff', '#dcf1e3', '#f9e6b7', '#f1dcf6', '#ffdfd3', '#d7eef2'];

function paletteFor(pageNumber: number, totalPages: number, index: number): string {
  if (pageNumber === 1) return '#ff6a45';
  if (pageNumber === totalPages) return '#f5c84b';
  return PASTELS[index % PASTELS.length]!;
}

interface SheetArtProps {
  format: 'classic' | 'cutfold';
  cutVariant?: CutVariant;
}

/**
 * Diagrama pequeño y fiel de la hoja: celdas, números de página, cortes
 * (rojo continuo) y dobleces (azul discontinuo). Se usa en tarjetas y guías.
 */
function SheetArt({ format, cutVariant = 'center' }: SheetArtProps) {
  const result = impose({
    ...DEFAULT_SETTINGS,
    format,
    cutVariant,
    paper: 'a4',
    margin: 'standard',
    cutMarks: true,
    foldMarks: true,
  });
  const side = result.sides[0]!;
  const paper = PAPER_SIZES.a4;
  const totalPages = result.pageCount;
  const cells = [...side.cells].sort((a, b) => a.faceIndex - b.faceIndex);

  return (
    <svg
      className="sheet-art"
      viewBox={`0 0 ${paper.widthMm} ${paper.heightMm}`}
      role="img"
      aria-label={`Hoja de ejemplo: páginas 1 a ${totalPages}, con líneas de corte y doblez`}
    >
      <rect x="0.6" y="0.6" width={paper.widthMm - 1.2} height={paper.heightMm - 1.2} rx="2.4" fill="#fffdf8" stroke="#1d1b18" strokeWidth="1.4" />
      {cells.map((cell, index) => {
        const cx = cell.x + cell.width / 2;
        const cy = cell.y + cell.height / 2;
        const fill = paletteFor(cell.pageNumber, totalPages, index);
        return (
          <g key={cell.faceIndex}>
            <rect
              x={cell.x + 0.7}
              y={cell.y + 0.7}
              width={cell.width - 1.4}
              height={cell.height - 1.4}
              fill={fill}
              stroke="rgba(29,27,24,0.18)"
              strokeWidth="0.5"
            />
            <g transform={`rotate(${cell.rotation} ${cx} ${cy})`}>
              <text
                x={cx}
                y={cy + 1.3}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={Math.min(cell.width, cell.height) * 0.36}
                fontFamily="'Fraunces Variable', Georgia, serif"
                fontWeight="650"
                fill="#1d1b18"
              >
                {cell.pageNumber}
              </text>
            </g>
          </g>
        );
      })}
      {side.guides
        .filter((guide) => guide.kind === 'fold')
        .map((guide, index) => (
          <line
            key={`fold-${index}`}
            x1={guide.x1}
            y1={guide.y1}
            x2={guide.x2}
            y2={guide.y2}
            stroke="#2456d8"
            strokeWidth="1.8"
            strokeDasharray="4 3"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      {side.guides
        .filter((guide) => guide.kind === 'cut')
        .map((guide, index) => (
          <line
            key={`cut-${index}`}
            x1={guide.x1}
            y1={guide.y1}
            x2={guide.x2}
            y2={guide.y2}
            stroke="#e43d1f"
            strokeWidth="2.2"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
    </svg>
  );
}

function MinibookArt({ binding = 'saddle' }: { binding?: Binding }) {
  return (
    <svg
      className="sheet-art minibook-art"
      viewBox="0 0 180 128"
      role="img"
      aria-label={binding === 'saddle' ? 'Minilibro grapado al lomo' : 'Minilibro cosido por cuadernillos'}
    >
      <rect x="44" y="12" width="116" height="94" rx="4" fill="#fffdf8" stroke="#1d1b18" strokeWidth="1.2" />
      <rect x="36" y="18" width="116" height="94" rx="4" fill="#f9f2e4" stroke="#1d1b18" strokeWidth="1.2" />
      <rect x="28" y="24" width="124" height="96" rx="4" fill="#fffdf8" stroke="#1d1b18" strokeWidth="1.5" />
      {/* Portada */}
      <rect x="31" y="27" width="58" height="90" rx="2" fill="#ff6a45" />
      <text x="60" y="54" textAnchor="middle" fontFamily="'Fraunces Variable', Georgia, serif" fontSize="15" fontWeight="700" fill="#1d1b18">
        MINI
      </text>
      <text x="60" y="69" textAnchor="middle" fontFamily="'Fraunces Variable', Georgia, serif" fontSize="15" fontWeight="700" fill="#1d1b18">
        LIBRO
      </text>
      <rect x="43" y="82" width="34" height="3" rx="1.5" fill="#1d1b18" opacity="0.75" />
      <rect x="48" y="90" width="24" height="3" rx="1.5" fill="#1d1b18" opacity="0.45" />
      {/* Interior */}
      <rect x="91" y="27" width="58" height="90" rx="2" fill="#fffdf8" />
      {[42, 52, 62, 72, 82, 92, 102].map((y, index) => (
        <rect
          key={y}
          x="99"
          y={y}
          width={index % 3 === 2 ? 30 : 42}
          height="2.6"
          rx="1.3"
          fill="#1d1b18"
          opacity="0.2"
        />
      ))}
      <line x1="90" y1="26" x2="90" y2="118" stroke="#1d1b18" strokeWidth="1.6" />
      {binding === 'saddle' ? (
        <>
          <rect x="86" y="34" width="8" height="3.2" rx="1" fill="#1d1b18" />
          <rect x="86" y="106" width="8" height="3.2" rx="1" fill="#1d1b18" />
        </>
      ) : (
        <>
          <rect x="86.5" y="33" width="7" height="8" rx="1.3" fill="#2456d8" />
          <rect x="86.5" y="70" width="7" height="8" rx="1.3" fill="#2456d8" />
          <rect x="86.5" y="105" width="7" height="8" rx="1.3" fill="#2456d8" />
          <line x1="90" y1="33" x2="90" y2="113" stroke="#f5c84b" strokeWidth="1.8" strokeDasharray="2.5 2.5" />
        </>
      )}
    </svg>
  );
}

interface FormatArtProps {
  format: FormatId;
  cutVariant?: CutVariant;
  binding?: Binding;
  showLegend?: boolean;
  className?: string;
}

/** Ilustración lista para tarjetas de formato y mini guías. */
export function FormatArt({ format, cutVariant = 'center', binding = 'saddle', showLegend = true, className = '' }: FormatArtProps) {
  return (
    <div className={`format-art ${className}`}>
      {format === 'minibook' ? <MinibookArt binding={binding} /> : <SheetArt format={format} cutVariant={cutVariant} />}
      {showLegend && format !== 'minibook' && (
        <div className="art-legend" aria-hidden="true">
          <span><i className="legend-line legend-cut" /> corte</span>
          <span><i className="legend-line legend-fold" /> doblez</span>
        </div>
      )}
      {showLegend && format === 'minibook' && (
        <div className="art-legend" aria-hidden="true">
          <span><i className="legend-dot legend-saddle" /> {binding === 'saddle' ? 'grapas en el lomo' : 'hilo en el lomo'}</span>
        </div>
      )}
    </div>
  );
}
