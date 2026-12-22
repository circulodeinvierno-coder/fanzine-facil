import type { Binding, CutVariant, FitMode, FormatId, PaperStockId, Rotation, Settings } from './types';
import { PAPER_SIZES } from './paper';

export const MIN_LEAVES = 1;
export const MAX_LEAVES = 36;
export const MAX_PAGES = MAX_LEAVES * 4;
/** Cuadernillos del minilibro cosido. */
export const SEWN_SIGNATURE_SHEETS = 4;

export const CLASSIC_PAGES = 8;
export const CUTFOLD_PAGES = 8;

export interface FormatInfo {
  id: FormatId;
  name: string;
  kicker: string;
  summary: string;
  facts: string;
  difficulty: string;
}

export const FORMAT_INFO: Record<FormatId, FormatInfo> = {
  classic: {
    id: 'classic',
    name: 'Fanzine clásico',
    kicker: '1 hoja · 8 caras',
    summary: 'Una sola hoja, una ranura en el centro y unas cuantas dobleces. El formato perfecto para empezar.',
    facts: '8 caras en una hoja',
    difficulty: 'El más fácil',
  },
  cutfold: {
    id: 'cutfold',
    name: 'Cortado y plegado',
    kicker: '1 hoja · 8 caras',
    summary: 'La misma hoja, cuatro maneras distintas de cortarla y plegarla. Elige la que mejor te salga.',
    facts: '4 variantes de corte',
    difficulty: 'Un poco de origami',
  },
  minibook: {
    id: 'minibook',
    name: 'Minilibro',
    kicker: 'Hasta 36 hojas',
    summary: 'Para historias más largas: se imprime a doble cara, se dobla y se une con grapas o hilo.',
    facts: 'Hasta 144 páginas',
    difficulty: 'Con grapas o costura',
  },
};

export interface CutVariantInfo {
  id: CutVariant;
  name: string;
  tagline: string;
  description: string;
  steps: string[];
  tip: string;
}

export const CUT_VARIANTS: Record<CutVariant, CutVariantInfo> = {
  center: {
    id: 'center',
    name: 'Corte central',
    tagline: 'La ranura de siempre',
    description:
      'Un solo corte horizontal en el centro, entre las dos columnas del medio. Es el mismo pliegue del fanzine clásico.',
    steps: [
      'Marca todos los dobleces y abre la hoja.',
      'Corta solo la ranura del centro (la línea roja).',
      'Dobla por la mitad a lo largo y empuja los extremos hacia dentro hasta que se forme el libro.',
    ],
    tip: 'El corte no debe llegar a los bordes: si cortas de más, la hoja se separa.',
  },
  lateral: {
    id: 'lateral',
    name: 'Corte lateral',
    tagline: 'Tres paneles',
    description:
      'El corte horizontal atraviesa tres paneles y llega hasta el borde derecho. La hoja se abre como una tira larga que se pliega en acordeón.',
    steps: [
      'Marca todos los dobleces y abre la hoja.',
      'Corta la ranura horizontal desde el primer doblez hasta el borde derecho.',
      'Dobla en acordeón siguiendo las líneas punteadas y junta las páginas en orden.',
    ],
    tip: 'Antes de plegar, comprueba que la tira tiene ocho paneles y que ninguno se ha separado.',
  },
  tcut: {
    id: 'tcut',
    name: 'Corte en T',
    tagline: 'Ranura con tallo',
    description:
      'Una ranura horizontal en el centro más un corte vertical que baja desde el borde superior. Juntos forman una T.',
    steps: [
      'Marca todos los dobleces y abre la hoja.',
      'Corta la ranura central y el tallo vertical de la T.',
      'Dobla en acordeón: las páginas 1 y 8 quedan libres por fuera, como portada y contraportada.',
    ],
    tip: 'Corta el tallo desde el borde superior hacia el centro y detente justo donde empieza la ranura.',
  },
  multicut: {
    id: 'multicut',
    name: 'Multicorte',
    tagline: 'Tres ranuras',
    description:
      'Tres cortes verticales cortos, alternados arriba y abajo, convierten la hoja en una tira en zigzag.',
    steps: [
      'Marca todos los dobleces y abre la hoja.',
      'Haz los tres cortes verticales: dos desde arriba y uno desde abajo.',
      'Dobla en acordeón siguiendo las líneas punteadas y colapsa la tira en un libro.',
    ],
    tip: 'Cada corte termina en la mitad de la hoja. No los prolongues más allá de la línea de doblez central.',
  },
};

export const CUT_VARIANT_ORDER: CutVariant[] = ['center', 'lateral', 'tcut', 'multicut'];

export interface StockInfo {
  id: PaperStockId;
  label: string;
  shortLabel: string;
  caliperMm: number;
  description: string;
}

/** Grosores orientativos por hoja (calibre). */
export const PAPER_STOCKS: Record<PaperStockId, StockInfo> = {
  ordinary: {
    id: 'ordinary',
    label: 'Papel común · 80 g/m²',
    shortLabel: '80 g',
    caliperMm: 0.1,
    description: 'El de fotocopias. Se dobla fácil y es el más barato.',
  },
  heavy: {
    id: 'heavy',
    label: 'Papel grueso · 120 g/m²',
    shortLabel: '120 g',
    caliperMm: 0.15,
    description: 'Más cuerpo y mejor tacto; también ocupa más espacio en el lomo.',
  },
  card: {
    id: 'card',
    label: 'Cartulina · 200 g/m²',
    shortLabel: '200 g',
    caliperMm: 0.25,
    description: 'Muy rígida. Puede costar doblarla en libros pequeños y aumenta el creep.',
  },
};

export const STOCK_ORDER: PaperStockId[] = ['ordinary', 'heavy', 'card'];

export interface BindingInfo {
  id: Binding;
  name: string;
  shortName: string;
  description: string;
  detail: string;
}

export const BINDINGS: Record<Binding, BindingInfo> = {
  saddle: {
    id: 'saddle',
    name: 'Grapado al lomo',
    shortName: 'Grapado',
    description: 'Todas las hojas se anidan y se grapan por el centro.',
    detail: 'Rápido y económico. Cuantas más hojas, más se nota el creep.',
  },
  sewn: {
    id: 'sewn',
    name: 'Cosido',
    shortName: 'Cosido',
    description: 'Hacemos cuadernillos de 4 hojas, se cosen por el lomo y se apilan en orden.',
    detail: 'Más resistente y con mucho menos creep. Ideal si te pasas de 8 hojas.',
  },
};

export interface BindingOption {
  id: Binding;
  name: string;
  shortName: string;
  description: string;
}

export const BINDING_OPTIONS: BindingOption[] = [
  { id: 'saddle', name: BINDINGS.saddle.name, shortName: BINDINGS.saddle.shortName, description: BINDINGS.saddle.description },
  { id: 'sewn', name: BINDINGS.sewn.name, shortName: BINDINGS.sewn.shortName, description: BINDINGS.sewn.description },
];

export const FIT_OPTIONS: { id: FitMode; name: string; tag: string; description: string }[] = [
  {
    id: 'fill',
    name: 'Llenar la cara',
    tag: 'Recomendado',
    description: 'La imagen ocupa toda la página. Lo que sobra se recorta solo: sin bordes ni marcos blancos.',
  },
  {
    id: 'contain',
    name: 'Ajustar completa',
    tag: 'Sin recortes',
    description: 'La imagen entra entera. Si no tiene la misma proporción que la página, quedan franjas blancas.',
  },
];

export const DEFAULT_SETTINGS: Settings = {
  format: 'classic',
  cutVariant: 'center',
  leaves: 4,
  binding: 'saddle',
  stock: 'ordinary',
  paper: 'a4',
  margin: 'standard',
  cutMarks: true,
  foldMarks: true,
  fitMode: 'fill',
  title: 'Mi fanzine',
};

export function normalizeRotation(value: number): Rotation {
  const normalized = ((value % 360) + 360) % 360;
  return (normalized === 90 || normalized === 180 || normalized === 270 ? normalized : 0) as Rotation;
}

export function nextRotation(value: Rotation): Rotation {
  return normalizeRotation(value + 90);
}

/** Número de caras lógicas del proyecto (también es el número de páginas). */
export function pageCountFor(settings: Pick<Settings, 'format' | 'leaves'>): number {
  if (settings.format === 'minibook') {
    return clampLeaves(settings.leaves) * 4;
  }
  return CLASSIC_PAGES;
}

export function slotCount(settings: Pick<Settings, 'format' | 'leaves'>): number {
  return pageCountFor(settings);
}

export function clampLeaves(value: number): number {
  if (!Number.isFinite(value)) return MIN_LEAVES;
  return Math.min(MAX_LEAVES, Math.max(MIN_LEAVES, Math.round(value)));
}

export function parseLeaves(raw: string): { value: number; valid: boolean; message?: string } {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { value: MIN_LEAVES, valid: false, message: 'Escribe un número de hojas.' };
  }
  if (!/^\d+$/.test(trimmed)) {
    return { value: MIN_LEAVES, valid: false, message: 'Usa un número entero, sin comas ni puntos.' };
  }
  const value = Number(trimmed);
  if (value < MIN_LEAVES) {
    return { value: MIN_LEAVES, valid: false, message: `El mínimo es ${MIN_LEAVES} hoja.` };
  }
  if (value > MAX_LEAVES) {
    return { value: MAX_LEAVES, valid: false, message: `El máximo es ${MAX_LEAVES} hojas (${MAX_PAGES} páginas).` };
  }
  return { value, valid: true };
}

/** Cuántas hojas tiene cada cuadernillo (para el cálculo de creep y la imposición). */
export function signatureSizes(leaves: number, binding: Binding): number[] {
  const total = clampLeaves(leaves);
  if (binding === 'saddle') return [total];
  const sizes: number[] = [];
  let remaining = total;
  while (remaining > 0) {
    const nextSize = Math.min(SEWN_SIGNATURE_SHEETS, remaining);
    sizes.push(nextSize);
    remaining -= nextSize;
  }
  return sizes;
}

export function describePaper(settings: Settings): string {
  return `${PAPER_SIZES[settings.paper].shortName} horizontal`;
}

export function clampLeavesInput(value: number): number {
  return clampLeaves(value);
}
