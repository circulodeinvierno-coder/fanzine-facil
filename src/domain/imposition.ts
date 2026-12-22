import type {
  CutVariant,
  Face,
  FormatId,
  ImpositionResult,
  Rect,
  Rotation,
  Settings,
  SheetCell,
  SheetGuide,
  SheetSide,
} from './types';
import {
  CLASSIC_PAGES,
  CUTFOLD_PAGES,
  clampLeaves,
  normalizeRotation,
  pageCountFor,
  signatureSizes,
} from './formats';
import { PAPER_SIZES, effectiveMarginMm, getContentRect, roundMm } from './paper';
import { assessCreep } from './creep';

interface PageMapEntry {
  col: number;
  row: number;
  /** Número de página en orden de lectura, 1-based. */
  page: number;
  rotation: Rotation;
}

/**
 * Fanzine clásico de una hoja: rejilla 4×2, fila superior invertida 180°.
 *
 * Fila superior (girada 180°):  5 · 4 · 3 · 2
 * Fila inferior (normal):       6 · 7 · 8 · 1
 *
 * La página 1 es la portada y la 8 la contraportada.
 */
export const CLASSIC_PAGE_MAP: readonly PageMapEntry[] = [
  { col: 0, row: 0, page: 5, rotation: 180 },
  { col: 1, row: 0, page: 4, rotation: 180 },
  { col: 2, row: 0, page: 3, rotation: 180 },
  { col: 3, row: 0, page: 2, rotation: 180 },
  { col: 0, row: 1, page: 6, rotation: 0 },
  { col: 1, row: 1, page: 7, rotation: 0 },
  { col: 2, row: 1, page: 8, rotation: 0 },
  { col: 3, row: 1, page: 1, rotation: 0 },
];

/**
 * En las variantes de tira, cada pareja de paneles consecutivos forma una hoja
 * del libro: se pliega con la cara impresa hacia fuera. Por eso, dentro de cada
 * pareja, el segundo panel va girado 180° respecto del primero. El primero de
 * cada pareja toma su orientación de la fila en la que está.
 */
function stripPageMap(path: ReadonlyArray<readonly [col: number, row: number]>): PageMapEntry[] {
  const map: PageMapEntry[] = [];
  for (let pair = 0; pair < path.length / 2; pair += 1) {
    const first = path[pair * 2]!;
    const second = path[pair * 2 + 1]!;
    const firstRotation: Rotation = first[1] === 0 ? 180 : 0;
    map.push({ col: first[0], row: first[1], page: pair * 2 + 1, rotation: firstRotation });
    map.push({
      col: second[0],
      row: second[1],
      page: pair * 2 + 2,
      rotation: normalizeRotation(firstRotation + 180),
    });
  }
  return map;
}

/** Corte lateral (3 paneles): tira T4 → T3 → T2 → T1 → B1 → B2 → B3 → B4. */
const LATERAL_PAGE_MAP = stripPageMap([
  [3, 0],
  [2, 0],
  [1, 0],
  [0, 0],
  [0, 1],
  [1, 1],
  [2, 1],
  [3, 1],
]);

/** Corte en T: tira T2 → T1 → B1 → B2 → B3 → B4 → T4 → T3. */
const TCUT_PAGE_MAP = stripPageMap([
  [1, 0],
  [0, 0],
  [0, 1],
  [1, 1],
  [2, 1],
  [3, 1],
  [3, 0],
  [2, 0],
]);

/** Multicorte: tira T1 → B1 → B2 → T2 → T3 → B3 → B4 → T4. */
const MULTICUT_PAGE_MAP = stripPageMap([
  [0, 0],
  [0, 1],
  [1, 1],
  [1, 0],
  [2, 0],
  [2, 1],
  [3, 1],
  [3, 0],
]);

export function pageMapFor(variant: CutVariant): readonly PageMapEntry[] {
  switch (variant) {
    case 'center':
      return CLASSIC_PAGE_MAP;
    case 'lateral':
      return LATERAL_PAGE_MAP;
    case 'tcut':
      return TCUT_PAGE_MAP;
    case 'multicut':
      return MULTICUT_PAGE_MAP;
  }
}

function horizontal(
  kind: SheetGuide['kind'],
  y: number,
  x1: number,
  x2: number,
): SheetGuide {
  return { kind, x1, y1: y, x2, y2: y };
}

function vertical(
  kind: SheetGuide['kind'],
  x: number,
  y1: number,
  y2: number,
): SheetGuide {
  return { kind, x1: x, y1, x2: x, y2 };
}

/**
 * Guías de corte y plegado de la hoja 4×2 (formatos clásico y cortado y plegado).
 * Las coordenadas están en milímetros, con origen arriba a la izquierda.
 */
export function buildFoldGuides(
  variant: CutVariant,
  trim: Rect,
): SheetGuide[] {
  const cw = trim.width / 4;
  const ch = trim.height / 2;
  const x = [trim.x, trim.x + cw, trim.x + cw * 2, trim.x + cw * 3, trim.x + trim.width];
  const top = trim.y;
  const mid = trim.y + ch;
  const bottom = trim.y + trim.height;

  switch (variant) {
    case 'center':
      return [
        // Ranura central: solo entre las dos columnas del medio.
        horizontal('cut', mid, x[1]!, x[3]!),
        // Dobleces verticales completos.
        vertical('fold', x[1]!, top, bottom),
        vertical('fold', x[2]!, top, bottom),
        vertical('fold', x[3]!, top, bottom),
        // El centro de las columnas exteriores sí se dobla.
        horizontal('fold', mid, x[0]!, x[1]!),
        horizontal('fold', mid, x[3]!, x[4]!),
      ];
    case 'lateral':
      return [
        // Corte horizontal a través de tres paneles, hasta el borde derecho.
        horizontal('cut', mid, x[1]!, x[4]!),
        vertical('fold', x[1]!, top, bottom),
        vertical('fold', x[2]!, top, bottom),
        vertical('fold', x[3]!, top, bottom),
        horizontal('fold', mid, x[0]!, x[1]!),
      ];
    case 'tcut':
      return [
        // Barra horizontal de la T.
        horizontal('cut', mid, x[1]!, x[3]!),
        // Tallo de la T: desde el borde superior hasta el centro.
        vertical('cut', x[2]!, top, mid),
        vertical('fold', x[1]!, top, bottom),
        vertical('fold', x[3]!, top, bottom),
        // El doblez central solo existe en la mitad inferior.
        vertical('fold', x[2]!, mid, bottom),
        horizontal('fold', mid, x[0]!, x[1]!),
        horizontal('fold', mid, x[3]!, x[4]!),
      ];
    case 'multicut':
      return [
        // Dos cortes desde arriba (izquierda y derecha) y uno desde abajo (centro).
        vertical('cut', x[1]!, top, mid),
        vertical('cut', x[3]!, top, mid),
        vertical('cut', x[2]!, mid, bottom),
        // El resto de esas líneas son dobleces.
        vertical('fold', x[1]!, mid, bottom),
        vertical('fold', x[3]!, mid, bottom),
        vertical('fold', x[2]!, top, mid),
        // El pliegue horizontal completo.
        horizontal('fold', mid, x[0]!, x[4]!),
      ];
  }
}

function mapToCells(
  map: readonly PageMapEntry[],
  trim: Rect,
): SheetCell[] {
  const cw = trim.width / 4;
  const ch = trim.height / 2;
  return map
    .map((entry) => ({
      x: trim.x + entry.col * cw,
      y: trim.y + entry.row * ch,
      width: cw,
      height: ch,
      rotation: entry.rotation,
      faceIndex: entry.page - 1,
      pageNumber: entry.page,
    }))
    .sort((a, b) => a.faceIndex - b.faceIndex);
}

function buildOneSheetFormat(settings: Settings): ImpositionResult {
  const format: FormatId = settings.format;
  const paper = PAPER_SIZES[settings.paper];
  const margin = effectiveMarginMm(settings);
  const trim = getContentRect(settings.paper, margin);
  const variant = format === 'cutfold' ? settings.cutVariant : 'center';
  const map = format === 'cutfold' ? pageMapFor(variant) : CLASSIC_PAGE_MAP;
  const cells = mapToCells(map, trim);
  const guides = buildFoldGuides(variant, trim);
  const cw = trim.width / 4;
  const ch = trim.height / 2;
  const pageCount = format === 'cutfold' ? CUTFOLD_PAGES : CLASSIC_PAGES;
  const title = format === 'cutfold' ? CUT_TITLES[variant] : 'Hoja única · cara impresa';

  const side: SheetSide = {
    id: 'sheet-1-side-1',
    sheetNumber: 1,
    sideNumber: 1,
    sideTotal: 1,
    sideKind: 'single',
    title,
    shortTitle: 'Hoja única',
    cells,
    guides,
    trim,
  };

  return {
    format,
    pageCount,
    sheetCount: 1,
    sideCount: 1,
    sheetWidthMm: paper.widthMm,
    sheetHeightMm: paper.heightMm,
    marginMm: margin,
    trim,
    finalPage: { widthMm: roundMm(cw), heightMm: roundMm(ch) },
    pageAspect: cw / ch,
    sides: [side],
    creep: null,
    signatureCount: 1,
  };
}

const CUT_TITLES: Record<CutVariant, string> = {
  center: 'Corte central · cara impresa',
  lateral: 'Corte lateral · cara impresa',
  tcut: 'Corte en T · cara impresa',
  multicut: 'Multicorte · cara impresa',
};

interface SignaturePlan {
  signatureNumber: number;
  sizes: number[];
}

function sideTitle(sideKind: 'outside' | 'inside' | 'single', sheetNumber: number): string {
  if (sideKind === 'outside') return `Pliego ${sheetNumber} · Cara exterior`;
  if (sideKind === 'inside') return `Pliego ${sheetNumber} · Cara interior`;
  return `Hoja ${sheetNumber}`;
}

function sideShortTitle(sideKind: 'outside' | 'inside' | 'single', sheetNumber: number): string {
  if (sideKind === 'outside') return `Pliego ${sheetNumber} · Exterior`;
  if (sideKind === 'inside') return `Pliego ${sheetNumber} · Interior`;
  return `Hoja ${sheetNumber}`;
}

function buildMinibook(settings: Settings): ImpositionResult {
  const paper = PAPER_SIZES[settings.paper];
  const margin = effectiveMarginMm(settings);
  const trim = getContentRect(settings.paper, margin);
  const leaves = clampLeaves(settings.leaves);
  const pageCount = leaves * 4;
  const sizes = signatureSizes(leaves, settings.binding);
  const cw = trim.width / 2;
  const ch = trim.height;
  const sides: SheetSide[] = [];

  const plans: SignaturePlan[] = sizes.map((size, index) => ({
    signatureNumber: index + 1,
    sizes: [size],
  }));

  let globalSheet = 0;
  let pagesBefore = 1;

  for (const plan of plans) {
    const sheetsInSignature = plan.sizes[0]!;
    const localPageCount = sheetsInSignature * 4;
    const firstPage = pagesBefore;

    for (let sheetInSig = 0; sheetInSig < sheetsInSignature; sheetInSig += 1) {
      globalSheet += 1;
      const base = firstPage - 1;

      // [izquierda, derecha] de cada cara, con numeración global.
      const outsidePages: [number, number] = [
        base + localPageCount - sheetInSig * 2,
        base + 1 + sheetInSig * 2,
      ];
      const insidePages: [number, number] = [
        base + 2 + sheetInSig * 2,
        base + localPageCount - 1 - sheetInSig * 2,
      ];

      const buildSide = (
        sideNumber: 1 | 2,
        sideKind: 'outside' | 'inside',
        pages: [number, number],
      ): SheetSide => {
        const cells: SheetCell[] = pages.map((page, index) => ({
          x: trim.x + index * cw,
          y: trim.y,
          width: cw,
          height: ch,
          rotation: 0,
          faceIndex: page - 1,
          pageNumber: page,
        }));
        const guides: SheetGuide[] = [
          vertical('fold', trim.x + cw, trim.y, trim.y + trim.height),
        ].map((guide) => ({ ...guide }));
        return {
          id: `sheet-${globalSheet}-side-${sideNumber}`,
          sheetNumber: globalSheet,
          sideNumber,
          sideTotal: 2,
          sideKind,
          title: sideTitle(sideKind, globalSheet),
          shortTitle: sideShortTitle(sideKind, globalSheet),
          signatureNumber: plan.signatureNumber,
          sheetInSignature: sheetInSig + 1,
          sheetsInSignature,
          cells,
          guides,
          trim,
        };
      };

      sides.push(buildSide(1, 'outside', outsidePages));
      sides.push(buildSide(2, 'inside', insidePages));
    }

    pagesBefore += localPageCount;
  }

  const creep = assessCreep('minibook', leaves, settings.binding, settings.stock);

  return {
    format: 'minibook',
    pageCount,
    sheetCount: leaves,
    sideCount: sides.length,
    sheetWidthMm: paper.widthMm,
    sheetHeightMm: paper.heightMm,
    marginMm: margin,
    trim,
    finalPage: { widthMm: roundMm(cw), heightMm: roundMm(ch) },
    pageAspect: cw / ch,
    sides,
    creep,
    signatureCount: sizes.length,
  };
}

/**
 * Motor de imposición: decide qué página va en cada celda de cada cara impresa.
 * Para el minilibro devuelve las caras en el orden exacto en que deben imprimirse.
 */
export function impose(settings: Settings): ImpositionResult {
  if (settings.format === 'minibook') {
    return buildMinibook(settings);
  }
  return buildOneSheetFormat(settings);
}

/** Etiqueta legible de una página (índice 0-based) en orden de lectura. */
export function pageLabel(pageIndex: number, totalPages: number): string {
  if (pageIndex <= 0) return 'Portada';
  if (pageIndex >= totalPages - 1) return 'Contraportada';
  return `Página ${pageIndex}`;
}

/** Etiqueta compacta para fichas y etiquetas sobre la vista previa. */
export function pageShortLabel(pageIndex: number, totalPages: number): string {
  if (pageIndex <= 0) return 'Portada';
  if (pageIndex >= totalPages - 1) return 'Contraportada';
  return `Pág. ${pageIndex}`;
}

export function createEmptyFaces(count: number, fit: Face['fit'] = 'fill'): Face[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `face-${index + 1}-${Math.random().toString(36).slice(2, 8)}`,
    assetId: null,
    rotation: 0,
    fit,
  }));
}

function newFaceId(): string {
  return `face-${Math.random().toString(36).slice(2, 10)}`;
}

/** Ajusta la lista de caras al número de páginas del formato sin perder contenido. */
export function resizeFaces(faces: Face[], count: number, fit: Face['fit'] = 'fill'): Face[] {
  if (faces.length === count) return faces;
  if (faces.length > count) return faces.slice(0, count);
  const extra: Face[] = Array.from({ length: count - faces.length }, () => ({
    id: newFaceId(),
    assetId: null,
    rotation: 0,
    fit,
  }));
  return [...faces, ...extra];
}

export function countFilledFaces(faces: readonly Face[]): number {
  return faces.reduce((count, face) => count + (face.assetId ? 1 : 0), 0);
}

export function blankFaceIndexes(faces: readonly Face[]): number[] {
  return faces.flatMap((face, index) => (face.assetId ? [] : [index]));
}

export function getPageCountForSettings(settings: Pick<Settings, 'format' | 'leaves'>): number {
  return pageCountFor(settings);
}
