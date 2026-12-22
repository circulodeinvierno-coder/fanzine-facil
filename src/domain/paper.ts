import type { MarginId, PaperId, Rect, Settings } from './types';

export interface PaperSize {
  id: PaperId;
  name: string;
  shortName: string;
  widthMm: number;
  heightMm: number;
  inches: string;
  note: string;
}

/**
 * Todos los formatos se imprimen en hoja horizontal (apaisada).
 * El ancho es siempre la dimensión mayor.
 */
export const PAPER_SIZES: Record<PaperId, PaperSize> = {
  letter: {
    id: 'letter',
    name: 'Carta',
    shortName: 'Carta',
    widthMm: 279.4,
    heightMm: 215.9,
    inches: '8,5 × 11 in',
    note: 'La hoja más común en casa y en copisterías de América.',
  },
  a4: {
    id: 'a4',
    name: 'A4',
    shortName: 'A4',
    widthMm: 297,
    heightMm: 210,
    inches: '210 × 297 mm',
    note: 'El estándar en Europa y en muchas impresoras láser.',
  },
  legal: {
    id: 'legal',
    name: 'Oficio / Legal',
    shortName: 'Oficio',
    widthMm: 355.6,
    heightMm: 215.9,
    inches: '8,5 × 14 in',
    note: 'Un poco más larga que la Carta. Úsala solo si tu impresora la acepta.',
  },
  a3: {
    id: 'a3',
    name: 'A3',
    shortName: 'A3',
    widthMm: 420,
    heightMm: 297,
    inches: '297 × 420 mm',
    note: 'Para páginas más grandes. Normalmente se imprime en copistería.',
  },
};

export const PAPER_ORDER: PaperId[] = ['letter', 'a4', 'legal', 'a3'];

export interface MarginOption {
  id: MarginId;
  label: string;
  mm: number;
  description: string;
}

export const MARGIN_OPTIONS: Record<MarginId, MarginOption> = {
  none: {
    id: 'none',
    label: 'Sin margen',
    mm: 0,
    description: 'El diseño llega hasta el borde de la hoja. Ideal para copistería o si tu impresora imprime sin bordes.',
  },
  minimum: {
    id: 'minimum',
    label: 'Mínimo',
    mm: 3,
    description: 'Solo 3 mm de aire. El diseño ocupa casi toda la hoja.',
  },
  standard: {
    id: 'standard',
    label: 'Estándar',
    mm: 6,
    description: '6 mm. Un equilibrio cómodo entre tamaño y espacio para recortar.',
  },
  safe: {
    id: 'safe',
    label: 'Seguro para corte',
    mm: 10,
    description: '10 mm. Deja espacio de sobra para las marcas y para recortar sin miedo.',
  },
};

export const MARGIN_ORDER: MarginId[] = ['none', 'minimum', 'standard', 'safe'];

/** Espacio mínimo que necesitan las marcas de corte y plegado. */
export const MARKS_MIN_MARGIN_MM = 6;

export function marginMm(margin: MarginId): number {
  return MARGIN_OPTIONS[margin].mm;
}

/**
 * Margen real que se reserva. Si hay marcas activas nunca baja de 6 mm,
 * aunque el usuario haya elegido "Sin margen": así las marcas caben en la hoja.
 */
export function effectiveMarginMm(settings: Pick<Settings, 'margin' | 'cutMarks' | 'foldMarks'>): number {
  const marksActive = settings.cutMarks || settings.foldMarks;
  return Math.max(marginMm(settings.margin), marksActive ? MARKS_MIN_MARGIN_MM : 0);
}

export function getContentRect(paper: PaperId, margin: number): Rect {
  const size = PAPER_SIZES[paper];
  return {
    x: margin,
    y: margin,
    width: Math.max(0, size.widthMm - margin * 2),
    height: Math.max(0, size.heightMm - margin * 2),
  };
}

export function mmToPt(mm: number): number {
  return (mm * 72) / 25.4;
}

export function roundMm(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatMm(value: number): string {
  return `${value.toLocaleString('es-CL', { maximumFractionDigits: 1, minimumFractionDigits: 0 })} mm`;
}

export function formatPaperSize(paper: PaperId): string {
  const size = PAPER_SIZES[paper];
  return `${size.widthMm} × ${size.heightMm} mm`;
}
