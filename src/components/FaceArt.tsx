import type { Asset, Face, FitMode, Rotation } from '../domain/types';

interface FaceArtProps {
  face?: Pick<Face, 'rotation' | 'fit'> | null;
  asset?: Asset | null;
  /** Giro total visual (horario). Si no se indica, usa el de la cara. */
  rotation?: Rotation;
  fit?: FitMode;
  emptyLabel?: string;
  className?: string;
}

/**
 * Dibuja una cara (imagen) dentro de un contenedor con proporción fija.
 * El giro y el encaje usan la misma lógica que la exportación PDF:
 * primero se gira la imagen y luego se llena o se ajusta a la cara.
 */
export function FaceArt({ face, asset, rotation, fit, emptyLabel = 'Vacía', className = '' }: FaceArtProps) {
  const totalRotation = rotation ?? face?.rotation ?? 0;
  const totalFit = fit ?? face?.fit ?? 'fill';
  const isQuarterTurn = totalRotation === 90 || totalRotation === 270;

  if (!asset) {
    return (
      <div className={`face-art face-art--empty ${className}`} aria-hidden="true">
        <span className="face-empty-mark">{emptyLabel}</span>
      </div>
    );
  }

  return (
    <div className={`face-art ${className}`}>
      <div
        className={`face-stage ${isQuarterTurn ? 'is-quarter-turn' : ''}`}
        style={{ transform: `translate(-50%, -50%) rotate(${totalRotation}deg)` }}
      >
        <img
          src={asset.previewUrl}
          alt={asset.name}
          className={`face-image face-image--${totalFit}`}
          draggable={false}
        />
      </div>
    </div>
  );
}
