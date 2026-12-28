import type { Binding, CutVariant, FormatId } from '../domain/types';
import { DEFAULT_SETTINGS } from '../domain/formats';
import { PAPER_SIZES } from '../domain/paper';
import { impose } from '../domain/imposition';

const INTERIOR_FILLS = ['#f2f0e9', '#ffd6e6', '#2f3bff', '#8ff5ff', '#f0ffc2', '#f2f0e9'];
const DISPLAY_FONT = "'Archivo Black', Impact, sans-serif";

function paletteFor(pageNumber: number, totalPages: number, index: number): string {
  if (pageNumber === 1) return '#ff4fa3';
  if (pageNumber === totalPages) return '#c8ff2e';
  return INTERIOR_FILLS[index % INTERIOR_FILLS.length]!;
}

function inkFor(fill: string): string {
  return fill === '#2f3bff' ? '#f2f0e9' : '#0a0a0a';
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
      <rect
        x="0.7"
        y="0.7"
        width={paper.widthMm - 1.4}
        height={paper.heightMm - 1.4}
        fill="#fbfaf4"
        stroke="#0a0a0a"
        strokeWidth="1.8"
      />
      {cells.map((cell, index) => {
        const cx = cell.x + cell.width / 2;
        const cy = cell.y + cell.height / 2;
        const fill = paletteFor(cell.pageNumber, totalPages, index);
        const fontSize = Math.min(cell.width, cell.height) * 0.34;
        return (
          <g key={cell.faceIndex}>
            <rect
              x={cell.x + 0.9}
              y={cell.y + 0.9}
              width={cell.width - 1.8}
              height={cell.height - 1.8}
              fill={fill}
              stroke="rgba(10,10,10,0.35)"
              strokeWidth="0.8"
            />
            <g transform={`rotate(${cell.rotation} ${cx} ${cy})`}>
              <text
                x={cx}
                y={cy}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={fontSize}
                fontFamily={DISPLAY_FONT}
                fontWeight="400"
                fill={inkFor(fill)}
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
            stroke="#2f3bff"
            strokeWidth="2.2"
            strokeDasharray="4 3"
            strokeLinecap="butt"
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
            stroke="#ff1f5a"
            strokeWidth="2.8"
            strokeLinecap="butt"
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
      <rect x="44" y="12" width="116" height="94" fill="#fbfaf4" stroke="#0a0a0a" strokeWidth="1.4" />
      <rect x="36" y="18" width="116" height="94" fill="#f2f0e9" stroke="#0a0a0a" strokeWidth="1.4" />
      <rect x="28" y="24" width="124" height="96" fill="#fbfaf4" stroke="#0a0a0a" strokeWidth="2" />
      {/* Portada */}
      <rect x="31" y="27" width="58" height="90" fill="#ff4fa3" stroke="#0a0a0a" strokeWidth="1.4" />
      <text x="60" y="54" textAnchor="middle" fontFamily={DISPLAY_FONT} fontSize="14" fontWeight="400" fill="#0a0a0a">
        MINI
      </text>
      <text x="60" y="69" textAnchor="middle" fontFamily={DISPLAY_FONT} fontSize="14" fontWeight="400" fill="#0a0a0a">
        LIBRO
      </text>
      <rect x="43" y="82" width="34" height="3.5" fill="#0a0a0a" opacity="0.8" />
      <rect x="48" y="90" width="24" height="3.5" fill="#0a0a0a" opacity="0.5" />
      {/* Interior */}
      <rect x="91" y="27" width="58" height="90" fill="#fbfaf4" stroke="#0a0a0a" strokeWidth="1.4" />
      {[42, 52, 62, 72, 82, 92, 102].map((y, index) => (
        <rect
          key={y}
          x="99"
          y={y}
          width={index % 3 === 2 ? 30 : 42}
          height="2.8"
          fill="#0a0a0a"
          opacity={index === 0 ? 0.85 : 0.22}
        />
      ))}
      <line x1="90" y1="26" x2="90" y2="118" stroke="#0a0a0a" strokeWidth="2" />
      {binding === 'saddle' ? (
        <>
          <rect x="85" y="34" width="10" height="3.6" fill="#0a0a0a" />
          <rect x="85" y="106" width="10" height="3.6" fill="#0a0a0a" />
        </>
      ) : (
        <>
          <rect x="86" y="33" width="8" height="8" fill="#2f3bff" />
          <rect x="86" y="70" width="8" height="8" fill="#2f3bff" />
          <rect x="86" y="105" width="8" height="8" fill="#2f3bff" />
          <line x1="90" y1="33" x2="90" y2="113" stroke="#c8ff2e" strokeWidth="2.2" strokeDasharray="2.5 2.5" />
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
