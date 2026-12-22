import { describe, expect, it } from 'vitest';
import { assessCreep, creepLevelFor, sheetsToReach, CREEP_DANGER_MM, CREEP_WARN_MM } from './creep';
import { PAPER_STOCKS, clampLeaves, parseLeaves, signatureSizes } from './formats';
import { impose } from './imposition';
import { DEFAULT_SETTINGS } from './formats';
import type { Settings } from './types';

function withSettings(patch: Partial<Settings>): Settings {
  return { ...DEFAULT_SETTINGS, ...patch };
}

describe('creep: fórmula y umbrales', () => {
  it('la hoja más externa no se mueve y cada hoja interior suma un grosor', () => {
    const creep = assessCreep('minibook', 5, 'saddle', 'ordinary')!;
    expect(creep.caliperMm).toBe(0.1);
    expect(creep.signatures).toHaveLength(1);
    expect(creep.signatures[0]!.perSheetCreepMm).toEqual([0, 0.1, 0.2, 0.3, 0.4]);
    expect(creep.maxCreepMm).toBe(0.4);
    expect(creep.level).toBe('ok');
  });

  it.each([
    [5, 0.4, 'ok'],
    [6, 0.5, 'warn'],
    [15, 1.4, 'warn'],
    [16, 1.5, 'danger'],
    [36, 3.5, 'danger'],
  ] as const)('papel de 80 g, %i hojas grapadas → %.1f mm (%s)', (leaves, mm, level) => {
    const creep = assessCreep('minibook', leaves, 'saddle', 'ordinary')!;
    expect(creep.maxCreepMm).toBe(mm);
    expect(creep.level).toBe(level);
  });

  it('los umbrales se cumplen justo en el límite', () => {
    expect(creepLevelFor(CREEP_WARN_MM - 0.01)).toBe('ok');
    expect(creepLevelFor(CREEP_WARN_MM)).toBe('warn');
    expect(creepLevelFor(CREEP_DANGER_MM - 0.01)).toBe('warn');
    expect(creepLevelFor(CREEP_DANGER_MM)).toBe('danger');
  });

  it('calcula desde cuántas hojas por cuadernillo aparece cada aviso', () => {
    expect(sheetsToReach(CREEP_WARN_MM, PAPER_STOCKS.ordinary.caliperMm)).toBe(6);
    expect(sheetsToReach(CREEP_DANGER_MM, PAPER_STOCKS.ordinary.caliperMm)).toBe(16);
    expect(sheetsToReach(CREEP_WARN_MM, PAPER_STOCKS.heavy.caliperMm)).toBe(5);
    expect(sheetsToReach(CREEP_WARN_MM, PAPER_STOCKS.card.caliperMm)).toBe(3);
    expect(sheetsToReach(CREEP_WARN_MM, 0)).toBe(Number.POSITIVE_INFINITY);
  });

  it('el papel grueso y la cartulina disparan el aviso antes', () => {
    expect(assessCreep('minibook', 4, 'saddle', 'heavy')!.level).toBe('ok'); // 0.45 mm
    expect(assessCreep('minibook', 5, 'saddle', 'heavy')!.maxCreepMm).toBe(0.6);
    expect(assessCreep('minibook', 5, 'saddle', 'heavy')!.level).toBe('warn');
    expect(assessCreep('minibook', 3, 'saddle', 'card')!.maxCreepMm).toBe(0.5);
    expect(assessCreep('minibook', 3, 'saddle', 'card')!.level).toBe('warn');
  });
});

describe('creep en el minilibro', () => {
  it('el cosido reinicia el creep en cada cuadernillo de 4 hojas', () => {
    const saddle = assessCreep('minibook', 36, 'saddle', 'ordinary')!;
    const sewn = assessCreep('minibook', 36, 'sewn', 'ordinary')!;
    expect(saddle.maxCreepMm).toBe(3.5);
    expect(saddle.level).toBe('danger');
    expect(sewn.signatures).toHaveLength(9);
    expect(sewn.maxCreepMm).toBe(0.3);
    expect(sewn.level).toBe('ok');
    expect(sewn.signatures.every((signature) => signature.sheetCount === 4)).toBe(true);
  });

  it('el cosido con cartulina sí avisa: 4 hojas dan 0,75 mm', () => {
    const creep = assessCreep('minibook', 8, 'sewn', 'card')!;
    expect(creep.maxCreepMm).toBe(0.75);
    expect(creep.level).toBe('warn');
    expect(creep.signatures).toHaveLength(2);
    expect(creep.signatures.every((signature) => signature.perSheetCreepMm.length === 4)).toBe(true);
  });

  it('la última hoja de un cuadernillo de 5 hojas es la más afectada', () => {
    const creep = assessCreep('minibook', 5, 'sewn', 'ordinary')!;
    expect(creep.signatures.map((signature) => signature.sheetCount)).toEqual([4, 1]);
    expect(creep.signatures.map((signature) => signature.maxCreepMm)).toEqual([0.3, 0]);
    expect(creep.maxCreepMm).toBe(0.3);
  });

  it('los formatos de una hoja no tienen creep', () => {
    expect(assessCreep('classic', 36, 'saddle', 'ordinary')).toBeNull();
    expect(assessCreep('cutfold', 36, 'saddle', 'ordinary')).toBeNull();
  });

  it('la imposición y el cálculo de creep usan el mismo número de hojas', () => {
    for (const binding of ['saddle', 'sewn'] as const) {
      for (const leaves of [1, 5, 8, 17, 36]) {
        const result = impose(withSettings({ format: 'minibook', leaves, binding }));
        const creep = assessCreep('minibook', leaves, binding, 'ordinary')!;
        const sideSheets = new Set(result.sides.map((side) => `${side.signatureNumber}-${side.sheetInSignature}`));
        expect(sideSheets.size).toBe(leaves);
        const signatureSheets = creep.signatures.reduce((sum, signature) => sum + signature.sheetCount, 0);
        expect(signatureSheets).toBe(leaves);
        // Cada cuadernillo del cálculo aparece en la imposición.
        for (const signature of creep.signatures) {
          const imposed = result.sides.filter((side) => side.signatureNumber === signature.signatureNumber);
          expect(imposed.every((side) => side.sheetsInSignature === signature.sheetCount)).toBe(true);
        }
      }
    }
  });
});

describe('validación de hojas', () => {
  it('acepta enteros entre 1 y 36', () => {
    expect(parseLeaves('1')).toEqual({ value: 1, valid: true });
    expect(parseLeaves(' 12 ')).toEqual({ value: 12, valid: true });
    expect(parseLeaves('36')).toEqual({ value: 36, valid: true });
  });

  it('rechaza vacío, decimales, cero, negativos y más de 36', () => {
    expect(parseLeaves('').valid).toBe(false);
    expect(parseLeaves('2,5').valid).toBe(false);
    expect(parseLeaves('-3').valid).toBe(false);
    expect(parseLeaves('0')).toMatchObject({ valid: false, value: 1 });
    expect(parseLeaves('37')).toMatchObject({ valid: false, value: 36 });
    expect(parseLeaves('37').message).toContain('36');
  });

  it('normaliza valores fuera de rango', () => {
    expect(clampLeaves(0)).toBe(1);
    expect(clampLeaves(37)).toBe(36);
    expect(clampLeaves(Number.NaN)).toBe(1);
  });

  it('los tamaños de cuadernillo son correctos', () => {
    expect(signatureSizes(1, 'saddle')).toEqual([1]);
    expect(signatureSizes(36, 'saddle')).toEqual([36]);
    expect(signatureSizes(4, 'sewn')).toEqual([4]);
    expect(signatureSizes(5, 'sewn')).toEqual([4, 1]);
    expect(signatureSizes(36, 'sewn')).toEqual([4, 4, 4, 4, 4, 4, 4, 4, 4]);
  });
});
