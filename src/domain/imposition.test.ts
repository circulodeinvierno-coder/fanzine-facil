import { describe, expect, it } from 'vitest';
import type { Settings, SheetSide } from './types';
import { DEFAULT_SETTINGS } from './formats';
import { CLASSIC_PAGE_MAP, impose, pageLabel, pageMapFor, pageShortLabel } from './imposition';

function withSettings(patch: Partial<Settings>): Settings {
  return { ...DEFAULT_SETTINGS, ...patch };
}

interface MappedCell {
  faceIndex: number;
  pageNumber: number;
  rotation: number;
  row: number;
  col: number;
}

/** Celdas ordenadas por fila (arriba→abajo) y luego por columna (izquierda→derecha). */
function cellsByPosition(side: SheetSide): MappedCell[] {
  return side.cells
    .map((cell) => ({
      faceIndex: cell.faceIndex,
      pageNumber: cell.pageNumber,
      rotation: cell.rotation,
      row: Math.round((cell.y - side.trim.y) / cell.height),
      col: Math.round((cell.x - side.trim.x) / cell.width),
    }))
    .sort((a, b) => a.row - b.row || a.col - b.col);
}

/** Celdas ordenadas por orden de lectura (faceIndex). */
function pagesByFace(side: SheetSide): MappedCell[] {
  return cellsByPosition(side).sort((a, b) => a.faceIndex - b.faceIndex);
}

describe('fanzine clásico de una hoja', () => {
  const result = impose(withSettings({ format: 'classic', cutMarks: false, foldMarks: false, margin: 'none' }));

  it('produce una sola cara con ocho caras lógicas', () => {
    expect(result.pageCount).toBe(8);
    expect(result.sheetCount).toBe(1);
    expect(result.sideCount).toBe(1);
    expect(result.sides[0]!.cells).toHaveLength(8);
    expect(result.creep).toBeNull();
  });

  it('respeta el mapa 4×2 con la fila superior invertida 180°', () => {
    const side = result.sides[0]!;
    const byFace = pagesByFace(side);
    expect(byFace.map((cell) => cell.pageNumber)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    // Fila superior (girada), de izquierda a derecha: 5, 4, 3, 2
    const rowTop = cellsByPosition(side).filter((cell) => cell.row === 0).map((cell) => cell.pageNumber);
    const rowBottom = cellsByPosition(side).filter((cell) => cell.row === 1).map((cell) => cell.pageNumber);
    expect(rowTop).toEqual([5, 4, 3, 2]);
    // Fila inferior: 6, 7, 8, 1
    expect(rowBottom).toEqual([6, 7, 8, 1]);
    expect(cellsByPosition(side).filter((cell) => cell.row === 0).every((cell) => cell.rotation === 180)).toBe(true);
    expect(cellsByPosition(side).filter((cell) => cell.row === 1).every((cell) => cell.rotation === 0)).toBe(true);
    // La portada está abajo a la derecha.
    const cover = byFace.find((cell) => cell.pageNumber === 1)!;
    expect({ row: cover.row, col: cover.col }).toEqual({ row: 1, col: 3 });
  });

  it('dibuja una única ranura de corte central y los dobleces justos', () => {
    const side = result.sides[0]!;
    const cuts = side.guides.filter((guide) => guide.kind === 'cut');
    const folds = side.guides.filter((guide) => guide.kind === 'fold');
    const midY = side.trim.y + side.trim.height / 2;
    const cw = side.trim.width / 4;
    expect(cuts).toHaveLength(1);
    expect(cuts[0]).toMatchObject({
      x1: side.trim.x + cw,
      x2: side.trim.x + cw * 3,
      y1: midY,
      y2: midY,
    });
    expect(folds).toHaveLength(5);
    // El centro de las columnas exteriores es doblez, no corte.
    const horizontalFolds = folds.filter((fold) => fold.y1 === fold.y2);
    expect(horizontalFolds).toHaveLength(2);
    expect(horizontalFolds[0]).toMatchObject({ x1: side.trim.x, x2: side.trim.x + cw });
    expect(horizontalFolds[1]).toMatchObject({ x1: side.trim.x + cw * 3, x2: side.trim.x + cw * 4 });
  });

  it('ninguna guía sale del área de diseño', () => {
    const side = result.sides[0]!;
    for (const guide of side.guides) {
      expect(Math.min(guide.x1, guide.x2)).toBeGreaterThanOrEqual(side.trim.x - 1e-9);
      expect(Math.max(guide.x1, guide.x2)).toBeLessThanOrEqual(side.trim.x + side.trim.width + 1e-9);
      expect(Math.min(guide.y1, guide.y2)).toBeGreaterThanOrEqual(side.trim.y - 1e-9);
      expect(Math.max(guide.y1, guide.y2)).toBeLessThanOrEqual(side.trim.y + side.trim.height + 1e-9);
    }
  });

  it('etiqueta portada, páginas 1–6 y contraportada', () => {
    expect(Array.from({ length: 8 }, (_, index) => pageLabel(index, 8))).toEqual([
      'Portada',
      'Página 1',
      'Página 2',
      'Página 3',
      'Página 4',
      'Página 5',
      'Página 6',
      'Contraportada',
    ]);
    expect(pageShortLabel(0, 8)).toBe('Portada');
    expect(pageShortLabel(7, 8)).toBe('Contraportada');
  });
});

describe('márgenes y marcas', () => {
  it('sin marcas respeta el margen elegido, incluido 0', () => {
    const result = impose(withSettings({ format: 'classic', margin: 'none', cutMarks: false, foldMarks: false }));
    expect(result.marginMm).toBe(0);
    expect(result.trim).toMatchObject({ x: 0, y: 0, width: 297, height: 210 });
  });

  it('con cualquier marca activa reserva al menos 6 mm aunque se pida sin margen', () => {
    const onlyCut = impose(withSettings({ format: 'classic', margin: 'none', cutMarks: true, foldMarks: false }));
    const onlyFold = impose(withSettings({ format: 'classic', margin: 'none', cutMarks: false, foldMarks: true }));
    expect(onlyCut.marginMm).toBe(6);
    expect(onlyFold.marginMm).toBe(6);
  });

  it('con margen grande mantiene el margen pedido', () => {
    const result = impose(withSettings({ format: 'classic', margin: 'safe', cutMarks: true, foldMarks: true }));
    expect(result.marginMm).toBe(10);
  });
});

describe('cortado y plegado: cuatro variantes', () => {
  const variants = ['center', 'lateral', 'tcut', 'multicut'] as const;

  it.each(variants)('%s usa las ocho páginas una sola vez', (variant) => {
    const result = impose(
      withSettings({ format: 'cutfold', cutVariant: variant, cutMarks: false, foldMarks: false, margin: 'none' }),
    );
    const side = result.sides[0]!;
    expect(result.pageCount).toBe(8);
    expect(new Set(side.cells.map((cell) => cell.faceIndex))).toEqual(new Set([0, 1, 2, 3, 4, 5, 6, 7]));
    expect(side.cells).toHaveLength(8);
    expect(side.guides.some((guide) => guide.kind === 'cut')).toBe(true);
    expect(side.guides.some((guide) => guide.kind === 'fold')).toBe(true);
  });

  it('corte central coincide con el fanzine clásico', () => {
    const center = pageMapFor('center');
    expect(center).toEqual(CLASSIC_PAGE_MAP);
  });

  it('corte lateral ordena la tira T4 → T3 → T2 → T1 → B1 → B2 → B3 → B4', () => {
    const result = impose(withSettings({ format: 'cutfold', cutVariant: 'lateral', cutMarks: false, foldMarks: false, margin: 'none' }));
    const side = result.sides[0]!;
    const byFace = pagesByFace(side);
    expect(byFace.map((cell) => `${cell.row}${cell.col}`)).toEqual(['03', '02', '01', '00', '10', '11', '12', '13']);
    // El corte horizontal llega hasta el borde derecho del área de diseño.
    const cut = side.guides.find((guide) => guide.kind === 'cut')!;
    expect(cut.x2).toBeCloseTo(side.trim.x + side.trim.width, 6);
    expect(cut.x1).toBeCloseTo(side.trim.x + side.trim.width / 4, 6);
  });

  it('corte en T ordena la tira T2 → T1 → B1 → B2 → B3 → B4 → T4 → T3', () => {
    const result = impose(withSettings({ format: 'cutfold', cutVariant: 'tcut', cutMarks: false, foldMarks: false, margin: 'none' }));
    const side = result.sides[0]!;
    expect(pagesByFace(side).map((cell) => `${cell.row}${cell.col}`)).toEqual([
      '01', '00', '10', '11', '12', '13', '03', '02',
    ]);
    const cuts = side.guides.filter((guide) => guide.kind === 'cut');
    expect(cuts).toHaveLength(2);
    const stem = cuts.find((guide) => guide.x1 === guide.x2)!;
    const bar = cuts.find((guide) => guide.y1 === guide.y2)!;
    const cw = side.trim.width / 4;
    const ch = side.trim.height / 2;
    expect(stem).toMatchObject({ x1: side.trim.x + cw * 2, y1: side.trim.y, y2: side.trim.y + ch });
    expect(bar).toMatchObject({ x1: side.trim.x + cw, x2: side.trim.x + cw * 3, y1: side.trim.y + ch });
  });

  it('multicorte ordena la tira T1 → B1 → B2 → T2 → T3 → B3 → B4 → T4', () => {
    const result = impose(withSettings({ format: 'cutfold', cutVariant: 'multicut', cutMarks: false, foldMarks: false, margin: 'none' }));
    const side = result.sides[0]!;
    expect(pagesByFace(side).map((cell) => `${cell.row}${cell.col}`)).toEqual([
      '00', '10', '11', '01', '02', '12', '13', '03',
    ]);
    const cuts = side.guides.filter((guide) => guide.kind === 'cut');
    expect(cuts).toHaveLength(3);
    expect(cuts.every((guide) => guide.x1 === guide.x2)).toBe(true);
  });

  it.each(variants)('%s: dentro de cada pareja de tira las rotaciones difieren 180°', (variant) => {
    const map = pageMapFor(variant);
    if (variant === 'center') return;
    for (let pair = 0; pair < 4; pair += 1) {
      const first = map.find((entry) => entry.page === pair * 2 + 1)!;
      const second = map.find((entry) => entry.page === pair * 2 + 2)!;
      expect(Math.abs(first.rotation - second.rotation)).toBe(180);
    }
  });
});

describe('minilibro: imposición', () => {
  function sidePages(side: SheetSide): [number, number] {
    const sorted = [...side.cells].sort((a, b) => a.x - b.x);
    return [sorted[0]!.pageNumber, sorted[1]!.pageNumber];
  }

  it('1 hoja = 4 páginas: [4|1] y [2|3]', () => {
    const result = impose(withSettings({ format: 'minibook', leaves: 1, binding: 'saddle' }));
    expect(result.pageCount).toBe(4);
    expect(result.sheetCount).toBe(1);
    expect(result.sideCount).toBe(2);
    expect(result.sides.map(sidePages)).toEqual([[4, 1], [2, 3]]);
  });

  it('2 hojas grapadas: [8|1], [2|7], [6|3], [4|5]', () => {
    const result = impose(withSettings({ format: 'minibook', leaves: 2, binding: 'saddle' }));
    expect(result.sides.map(sidePages)).toEqual([[8, 1], [2, 7], [6, 3], [4, 5]]);
    expect(result.sides.map((side) => side.sideKind)).toEqual(['outside', 'inside', 'outside', 'inside']);
    expect(result.sides.map((side) => side.sheetNumber)).toEqual([1, 1, 2, 2]);
  });

  it.each([1, 2, 3, 5, 8, 16, 36])('con %i hojas cada página aparece exactamente una vez', (leaves) => {
    const result = impose(withSettings({ format: 'minibook', leaves, binding: 'saddle' }));
    const pages = result.sides.flatMap((side) => side.cells.map((cell) => cell.pageNumber)).sort((a, b) => a - b);
    expect(pages).toHaveLength(leaves * 4);
    expect(pages).toEqual(Array.from({ length: leaves * 4 }, (_, index) => index + 1));
    expect(result.sides).toHaveLength(leaves * 2);
    expect(result.sides.every((side) => side.cells.length === 2)).toBe(true);
    expect(result.sides[0]!.cells.map((cell) => cell.pageNumber)).toEqual([leaves * 4, 1]);
    expect(result.sides[1]!.cells.map((cell) => cell.pageNumber)).toEqual([2, leaves * 4 - 1]);
  });

  it('36 hojas es el tope y produce 144 páginas / 72 caras impresas', () => {
    const result = impose(withSettings({ format: 'minibook', leaves: 36, binding: 'saddle' }));
    expect(result.pageCount).toBe(144);
    expect(result.sheetCount).toBe(36);
    expect(result.sideCount).toBe(72);
    expect(result.signatureCount).toBe(1);
  });

  it('el minilibro dibuja un doblez central en cada cara y ninguna guía de corte', () => {
    const result = impose(withSettings({ format: 'minibook', leaves: 3, binding: 'saddle' }));
    for (const side of result.sides) {
      expect(side.guides).toHaveLength(1);
      expect(side.guides[0]).toMatchObject({
        kind: 'fold',
        x1: side.trim.x + side.trim.width / 2,
        x2: side.trim.x + side.trim.width / 2,
        y1: side.trim.y,
        y2: side.trim.y + side.trim.height,
      });
    }
  });

  describe('cosido: cuadernillos de 4 hojas', () => {
    it('5 hojas se reparten en cuadernillos de 4 + 1', () => {
      const result = impose(withSettings({ format: 'minibook', leaves: 5, binding: 'sewn' }));
      expect(result.signatureCount).toBe(2);
      expect(result.sides).toHaveLength(10);
      expect(result.sides.filter((side) => side.signatureNumber === 1).map((side) => side.sheetNumber)).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
      expect(result.sides.filter((side) => side.signatureNumber === 2).map((side) => side.sheetNumber)).toEqual([5, 5]);
      // Cuadernillo 1: 16 páginas normales.
      expect(result.sides.slice(0, 8).map(sidePages)).toEqual([
        [16, 1], [2, 15], [14, 3], [4, 13], [12, 5], [6, 11], [10, 7], [8, 9],
      ]);
      // Cuadernillo 2: páginas 17–20.
      expect(result.sides.slice(8).map(sidePages)).toEqual([[20, 17], [18, 19]]);
      const pages = result.sides.flatMap((side) => side.cells.map((cell) => cell.pageNumber)).sort((a, b) => a - b);
      expect(pages).toEqual(Array.from({ length: 20 }, (_, index) => index + 1));
    });

    it('36 hojas cosidas forman 9 cuadernillos de 4 y usan las 144 páginas', () => {
      const result = impose(withSettings({ format: 'minibook', leaves: 36, binding: 'sewn' }));
      expect(result.signatureCount).toBe(9);
      expect(result.sides).toHaveLength(72);
      const bySignature = new Map<number, number>();
      for (const side of result.sides) {
        bySignature.set(side.signatureNumber!, (bySignature.get(side.signatureNumber!) ?? 0) + 1);
      }
      expect([...bySignature.values()]).toEqual([8, 8, 8, 8, 8, 8, 8, 8, 8]);
      const pages = result.sides.flatMap((side) => side.cells.map((cell) => cell.pageNumber)).sort((a, b) => a - b);
      expect(new Set(pages).size).toBe(144);
    });

    it.each([4, 8, 12, 36])('%i hojas cosidas: todas las páginas aparecen una vez', (leaves) => {
      const result = impose(withSettings({ format: 'minibook', leaves, binding: 'sewn' }));
      const pages = result.sides.flatMap((side) => side.cells.map((cell) => cell.pageNumber)).sort((a, b) => a - b);
      expect(pages).toEqual(Array.from({ length: leaves * 4 }, (_, index) => index + 1));
    });
  });

  it('un número de hojas fuera de rango se normaliza al límite más cercano', () => {
    expect(impose(withSettings({ format: 'minibook', leaves: 0 })).pageCount).toBe(4);
    expect(impose(withSettings({ format: 'minibook', leaves: 999 })).pageCount).toBe(144);
  });
});
