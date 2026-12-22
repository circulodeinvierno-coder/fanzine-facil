import { useEffect, useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, PencilLine, RotateCw } from 'lucide-react';
import type { Asset, Face, Rotation } from '../domain/types';
import { pageLabel, pageShortLabel } from '../domain/imposition';
import { FaceArt } from './FaceArt';

interface ReadingPreviewProps {
  faces: readonly Face[];
  assets: readonly Asset[];
  pageCount: number;
  pageAspect: number;
  currentIndex: number;
  onIndexChange: (index: number) => void;
  onCorrect: (index: number) => void;
  onRotate: (index: number) => void;
  onCycleFit: (index: number) => void;
  /** Giro base que lleva la página en la hoja impresa (0 si no lleva). */
  baseRotationForPage: (index: number) => Rotation;
}

/** Recorrido en orden de lectura: portada → páginas → contraportada. */
export function ReadingPreview({
  faces,
  assets,
  pageCount,
  pageAspect,
  currentIndex,
  onIndexChange,
  onCorrect,
  onRotate,
  onCycleFit,
  baseRotationForPage,
}: ReadingPreviewProps) {
  const safeIndex = Math.min(Math.max(0, currentIndex), Math.max(0, pageCount - 1));
  const assetMap = useMemo(() => new Map(assets.map((asset) => [asset.id, asset])), [assets]);
  const face = faces[safeIndex] ?? null;
  const asset = face?.assetId ? assetMap.get(face.assetId) ?? null : null;
  const stripRef = useRef<HTMLDivElement>(null);
  const activeThumbRef = useRef<HTMLButtonElement>(null);

  const goPrev = () => onIndexChange(Math.max(0, safeIndex - 1));
  const goNext = () => onIndexChange(Math.min(pageCount - 1, safeIndex + 1));

  useEffect(() => {
    const strip = stripRef.current;
    const button = activeThumbRef.current;
    if (!strip || !button) return;
    const target = button.offsetLeft - strip.clientWidth / 2 + button.clientWidth / 2;
    strip.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }, [safeIndex]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onIndexChange(Math.max(0, safeIndex - 1));
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        onIndexChange(Math.min(pageCount - 1, safeIndex + 1));
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [safeIndex, pageCount, onIndexChange]);

  const baseRotation = baseRotationForPage(safeIndex);
  const hasPrevious = safeIndex > 0;
  const hasNext = safeIndex < pageCount - 1;

  return (
    <div className="reading-view">
      <div className="reading-head">
        <div>
          <span className="eyebrow eyebrow--tight">Así se lee tu fanzine</span>
          <h3>{pageLabel(safeIndex, pageCount)}</h3>
        </div>
        <span className="reading-counter">
          {safeIndex + 1} <span>/ {pageCount}</span>
        </span>
      </div>

      <div className="reading-stage">
        <button
          type="button"
          className="reading-arrow"
          onClick={goPrev}
          disabled={!hasPrevious}
          aria-label="Página anterior"
        >
          <ChevronLeft size={24} aria-hidden="true" />
        </button>

        <div className="reading-page-wrap">
          <div className="reading-page" style={{ aspectRatio: `${pageAspect}` }}>
            {asset && face ? (
              <FaceArt face={face} asset={asset} emptyLabel="Vacía" />
            ) : (
              <div className="reading-empty">
                <ImageOff size={30} aria-hidden="true" />
                <strong>{safeIndex === 0 ? 'La portada está vacía' : safeIndex === pageCount - 1 ? 'La contraportada está vacía' : 'Esta página está vacía'}</strong>
                <span>Se imprimirá en blanco. Puedes agregar una imagen cuando quieras.</span>
              </div>
            )}
          </div>
          <p className="reading-caption">
            {pageLabel(safeIndex, pageCount)} · cara {safeIndex + 1} de {pageCount}
            {face?.assetId && (
              <span className="reading-fit">
                {' '}· ajuste: {face.fit === 'fill' ? 'llena la cara' : 'completa'}
              </span>
            )}
          </p>
          {baseRotation !== 0 && (
            <p className="reading-note">
              En la hoja esta página se imprime girada {baseRotation}°. Al doblar y leer el fanzine queda como la ves aquí.
            </p>
          )}
        </div>

        <button
          type="button"
          className="reading-arrow"
          onClick={goNext}
          disabled={!hasNext}
          aria-label="Página siguiente"
        >
          <ChevronRight size={24} aria-hidden="true" />
        </button>
      </div>

      {face?.assetId && (
        <div className="reading-actions">
          <button type="button" className="btn btn-quiet btn-small" onClick={() => onRotate(safeIndex)}>
            <RotateCw size={15} aria-hidden="true" /> Girar 90°
          </button>
          <button type="button" className="btn btn-quiet btn-small" onClick={() => onCycleFit(safeIndex)}>
            Cambiar a {face.fit === 'fill' ? 'Ajustar completa' : 'Llenar la cara'}
          </button>
          <button type="button" className="btn btn-quiet btn-small" onClick={() => onCorrect(safeIndex)}>
            <PencilLine size={15} aria-hidden="true" /> Corregir en Contenido
          </button>
        </div>
      )}

      <div className="reading-strip" ref={stripRef} aria-label="Páginas en orden de lectura">
        {Array.from({ length: pageCount }, (_, index) => {
          const thumbFace = faces[index] ?? null;
          const thumbAsset = thumbFace?.assetId ? assetMap.get(thumbFace.assetId) ?? null : null;
          const isActive = index === safeIndex;
          return (
            <button
              key={thumbFace?.id ?? index}
              ref={isActive ? activeThumbRef : undefined}
              type="button"
              className={`reading-thumb ${isActive ? 'is-active' : ''}`}
              onClick={() => onIndexChange(index)}
              aria-label={`${pageLabel(index, pageCount)}, cara ${index + 1} de ${pageCount}`}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="reading-thumb-art" style={{ aspectRatio: `${pageAspect}` }}>
                <FaceArt face={thumbFace} asset={thumbAsset} emptyLabel="" />
              </span>
              <span className="reading-thumb-label">{pageShortLabel(index, pageCount)}</span>
            </button>
          );
        })}
      </div>
      <p className="reading-hint">Consejo: usa las flechas ← → del teclado para hojear más rápido.</p>
    </div>
  );
}
