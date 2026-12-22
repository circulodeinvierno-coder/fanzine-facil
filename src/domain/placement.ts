import type { FitMode, Rect, Rotation } from './types';

export interface ImagePlacementInput {
  /** Celda en coordenadas PDF (origen abajo a la izquierda), en la unidad que sea. */
  cell: Rect;
  imageWidth: number;
  imageHeight: number;
  /** Giro visual en sentido horario: 0, 90, 180 o 270. */
  rotation: Rotation;
  fit: FitMode;
}

export interface ImagePlacement {
  /** Esquina inferior izquierda donde pdf-lib ancla la imagen antes de rotar. */
  x: number;
  y: number;
  width: number;
  height: number;
  /**
   * Ángulo para pdf-lib (grados sexagesimales, sentido antihorario).
   * Un giro visual horario de 90° es un giro PDF de 270°.
   */
  pdfRotationDegrees: number;
  centerX: number;
  centerY: number;
}

/**
 * Coloca una imagen centrada en una celda, girada y ajustada (cover o contain).
 *
 * Estrategia: se calcula el tamaño de la imagen ya girada y se ajusta a la
 * celda. Luego se coloca su centro en el centro de la celda. Para "fill" la
 * imagen sobresale de la celda y el PDF la recorta con una ruta de recorte.
 * Para "contain" la imagen cabe entera.
 */
export function computeImagePlacement(input: ImagePlacementInput): ImagePlacement {
  const { cell, imageWidth, imageHeight, fit } = input;
  const rotation = (((input.rotation % 360) + 360) % 360) as Rotation;
  const isQuarterTurn = rotation === 90 || rotation === 270;

  // La "etapa" es el rectángulo sin girar que, al girar, ocupa la celda.
  const stageWidth = isQuarterTurn ? cell.height : cell.width;
  const stageHeight = isQuarterTurn ? cell.width : cell.height;

  const scale =
    fit === 'fill'
      ? Math.max(stageWidth / imageWidth, stageHeight / imageHeight)
      : Math.min(stageWidth / imageWidth, stageHeight / imageHeight);

  const width = imageWidth * scale;
  const height = imageHeight * scale;
  const pdfRotationDegrees = (360 - rotation) % 360;
  const radians = (pdfRotationDegrees * Math.PI) / 180;

  // Centro de la imagen respecto a su esquina de anclaje, ya rotada.
  const rotatedCenterX = Math.cos(radians) * (width / 2) - Math.sin(radians) * (height / 2);
  const rotatedCenterY = Math.sin(radians) * (width / 2) + Math.cos(radians) * (height / 2);

  const centerX = cell.x + cell.width / 2;
  const centerY = cell.y + cell.height / 2;

  return {
    x: centerX - rotatedCenterX,
    y: centerY - rotatedCenterY,
    width,
    height,
    pdfRotationDegrees,
    centerX,
    centerY,
  };
}

/** Caja envolvente de la imagen ya colocada (útil para pruebas y diagnósticos). */
export function placedImageBounds(placement: ImagePlacement): Rect {
  const radians = (placement.pdfRotationDegrees * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const corners = [
    [0, 0],
    [placement.width, 0],
    [placement.width, placement.height],
    [0, placement.height],
  ].map(([x, y]) => ({
    x: placement.x + cos * x! - sin * y!,
    y: placement.y + sin * x! + cos * y!,
  }));
  const xs = corners.map((point) => point.x);
  const ys = corners.map((point) => point.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}
