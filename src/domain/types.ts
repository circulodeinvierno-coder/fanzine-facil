export type FormatId = 'classic' | 'cutfold' | 'minibook';

export type CutVariant = 'center' | 'lateral' | 'tcut' | 'multicut';

export type Binding = 'saddle' | 'sewn';

export type PaperId = 'letter' | 'a4' | 'legal' | 'a3';

export type MarginId = 'none' | 'minimum' | 'standard' | 'safe';

export type FitMode = 'fill' | 'contain';

export type PaperStockId = 'ordinary' | 'heavy' | 'card';

export type Rotation = 0 | 90 | 180 | 270;

export interface Settings {
  format: FormatId;
  cutVariant: CutVariant;
  /** Hojas físicas (pliegos) del minilibro. Cada una produce 4 páginas. */
  leaves: number;
  binding: Binding;
  stock: PaperStockId;
  paper: PaperId;
  margin: MarginId;
  cutMarks: boolean;
  foldMarks: boolean;
  fitMode: FitMode;
  title: string;
}

/** Una cara lógica en orden de lectura (no una celda de la hoja). */
export interface Face {
  id: string;
  assetId: string | null;
  rotation: Rotation;
  fit: FitMode;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SheetCell extends Rect {
  rotation: Rotation;
  /** Índice 0-based de la cara lógica en orden de lectura. */
  faceIndex: number;
  /** Número de página 1-based en orden de lectura. */
  pageNumber: number;
}

export interface SheetGuide {
  kind: 'cut' | 'fold';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export type SideKind = 'single' | 'outside' | 'inside';

export interface SheetSide {
  id: string;
  /** Número de pliego físico, 1-based. */
  sheetNumber: number;
  /** Cara del pliego: 1 o 2. */
  sideNumber: number;
  sideTotal: number;
  sideKind: SideKind;
  /** Etiqueta principal, p. ej. "Hoja única" o "Pliego 2 · Cara exterior". */
  title: string;
  /** Etiqueta corta para pestañas, p. ej. "Pliego 2 · Exterior". */
  shortTitle: string;
  signatureNumber?: number;
  sheetInSignature?: number;
  sheetsInSignature?: number;
  cells: SheetCell[];
  guides: SheetGuide[];
  /** Rectángulo de recorte (área de diseño, dentro de los márgenes). */
  trim: Rect;
}

export interface CreepSignature {
  signatureNumber: number;
  sheetCount: number;
  firstPage: number;
  lastPage: number;
  /** Desplazamiento por hoja dentro del cuadernillo (0 = la más externa). */
  perSheetCreepMm: number[];
  maxCreepMm: number;
}

export type CreepLevel = 'ok' | 'warn' | 'danger';

export interface CreepAssessment {
  stock: PaperStockId;
  caliperMm: number;
  maxCreepMm: number;
  level: CreepLevel;
  warnThresholdMm: number;
  dangerThresholdMm: number;
  warnFromSheets: number;
  dangerFromSheets: number;
  signatures: CreepSignature[];
}

export interface ImpositionResult {
  format: FormatId;
  pageCount: number;
  sheetCount: number;
  sideCount: number;
  sheetWidthMm: number;
  sheetHeightMm: number;
  marginMm: number;
  trim: Rect;
  finalPage: { widthMm: number; heightMm: number };
  pageAspect: number;
  sides: SheetSide[];
  creep: CreepAssessment | null;
  signatureCount: number;
}

export interface Asset {
  id: string;
  name: string;
  kind: 'image' | 'pdf';
  /** URL de miniatura para la interfaz. */
  previewUrl: string;
  width: number;
  height: number;
  /** Solo imágenes: archivo ya normalizado (JPEG/PNG) listo para incrustar. */
  printBlob?: Blob;
  printMime?: 'image/jpeg' | 'image/png';
  /** Solo PDF: origen y página (1-based) para renderizar en alta resolución al exportar. */
  pdfSourceId?: string;
  pdfPageNumber?: number;
  pdfPageCount?: number;
}

export interface PdfSource {
  id: string;
  name: string;
  bytes: Uint8Array;
}
