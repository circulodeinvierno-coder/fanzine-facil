import { useMemo } from 'react';
import type { Asset, Face, ImpositionResult, Settings, SheetSide } from '../domain/types';
import { pageShortLabel } from '../domain/imposition';
import { FaceArt } from './FaceArt';

interface SheetPreviewProps {
  side: SheetSide;
  imposition: ImpositionResult;
  faces: readonly Face[];
  assets: readonly Asset[];
  settings: Settings;
  className?: string;
  showTags?: boolean;
}

/** Línea de leyenda para las guías de la hoja. */
export function SheetLegend({ settings }: { settings: Settings }) {
  if (!settings.cutMarks && !settings.foldMarks) {
    return <p className="preview-legend preview-legend--off">Sin marcas: el PDF saldrá solo con tus páginas.</p>;
  }
  return (
    <div className="preview-legend" aria-label="Leyenda de líneas">
      {settings.cutMarks && (
        <span><i className="legend-line legend-cut" /> corte (línea roja continua)</span>
      )}
      {settings.foldMarks && (
        <span><i className="legend-line legend-fold" /> doblez (línea azul discontinua)</span>
      )}
    </div>
  );
}

/**
 * Vista fiel de una cara impresa: celdas en su posición real, giros de la
 * imposición, imágenes con su encaje y guías de corte/plegado.
 */
export function SheetPreview({ side, imposition, faces, assets, settings, className = '', showTags = true }: SheetPreviewProps) {
  const assetMap = useMemo(() => new Map(assets.map((asset) => [asset.id, asset])), [assets]);
  const W = imposition.sheetWidthMm;
  const H = imposition.sheetHeightMm;
  const trim = side.trim;

  const cropMarks: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  if (settings.cutMarks) {
    const gap = 1.5;
    const length = 4;
    const left = trim.x;
    const right = trim.x + trim.width;
    const top = trim.y;
    const bottom = trim.y + trim.height;
    cropMarks.push(
      { x1: left - gap - length, y1: top, x2: left - gap, y2: top },
      { x1: right + gap, y1: top, x2: right + gap + length, y2: top },
      { x1: left - gap - length, y1: bottom, x2: left - gap, y2: bottom },
      { x1: right + gap, y1: bottom, x2: right + gap + length, y2: bottom },
      { x1: left, y1: top - gap - length, x2: left, y2: top - gap },
      { x1: right, y1: top - gap - length, x2: right, y2: top - gap },
      { x1: left, y1: bottom + gap, x2: left, y2: bottom + gap + length },
      { x1: right, y1: bottom + gap, x2: right, y2: bottom + gap + length },
    );
  }

  const cutGuides = settings.cutMarks ? side.guides.filter((guide) => guide.kind === 'cut') : [];
  const foldGuides = settings.foldMarks ? side.guides.filter((guide) => guide.kind === 'fold') : [];

  return (
    <div className={`sheet-frame ${className}`}>
      <div className="sheet-paper" style={{ aspectRatio: `${W} / ${H}` }}>
        {side.cells.map((cell) => {
          const face = faces[cell.faceIndex] ?? null;
          const asset = face?.assetId ? assetMap.get(face.assetId) ?? null : null;
          const totalRotation = face ? (((cell.rotation + face.rotation) % 360) as Face['rotation']) : 0;
          return (
            <div
              key={cell.faceIndex}
              className="sheet-cell"
              style={{
                left: `${(cell.x / W) * 100}%`,
                top: `${(cell.y / H) * 100}%`,
                width: `${(cell.width / W) * 100}%`,
                height: `${(cell.height / H) * 100}%`,
              }}
            >
              <FaceArt
                face={face}
                asset={asset}
                rotation={totalRotation}
                fit={face?.fit}
                emptyLabel={face ? 'Vacía' : 'Vacía'}
              />
              {showTags && (
                <span className={`sheet-cell-tag ${!asset ? 'is-empty' : ''}`}>
                  {pageShortLabel(cell.faceIndex, imposition.pageCount)}
                </span>
              )}
            </div>
          );
        })}

        <svg
          className="sheet-guides"
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {cropMarks.map((mark, index) => (
            <line
              key={`crop-${index}`}
              x1={mark.x1}
              y1={mark.y1}
              x2={mark.x2}
              y2={mark.y2}
              stroke="#0a0a0a"
              strokeWidth="1.8"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {foldGuides.map((guide, index) => (
            <line
              key={`fold-${index}`}
              x1={guide.x1}
              y1={guide.y1}
              x2={guide.x2}
              y2={guide.y2}
              stroke="#2f3bff"
              strokeWidth="2.2"
              strokeDasharray="6 4"
              strokeLinecap="butt"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {cutGuides.map((guide, index) => (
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
          {cutGuides.map((guide, index) => {
            const midX = (guide.x1 + guide.x2) / 2;
            const midY = (guide.y1 + guide.y2) / 2;
            const badge = Math.max(W, H) * 0.02;
            return (
              <g key={`scissor-${index}`} transform={`translate(${midX} ${midY})`}>
                <rect
                  x={-badge}
                  y={-badge}
                  width={badge * 2}
                  height={badge * 2}
                  fill="#c8ff2e"
                  stroke="#0a0a0a"
                  strokeWidth="1.8"
                  vectorEffect="non-scaling-stroke"
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={Math.max(W, H) * 0.027}
                  fill="#0a0a0a"
                  style={{ fontFamily: 'sans-serif' }}
                >
                  ✂
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
