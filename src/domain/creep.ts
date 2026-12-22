import type { Binding, CreepAssessment, CreepLevel, CreepSignature, FormatId, PaperStockId } from './types';
import { PAPER_STOCKS, clampLeaves, signatureSizes } from './formats';

/** A partir de aquí ya conviene avisar. */
export const CREEP_WARN_MM = 0.5;
/** A partir de aquí el desplazamiento puede comerse texto o dibujos. */
export const CREEP_DANGER_MM = 1.5;

const EPSILON = 1e-9;

export function creepLevelFor(maxCreepMm: number): CreepLevel {
  if (maxCreepMm + EPSILON >= CREEP_DANGER_MM) return 'danger';
  if (maxCreepMm + EPSILON >= CREEP_WARN_MM) return 'warn';
  return 'ok';
}

export function roundCreep(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Primera cantidad de hojas por cuadernillo con la que se alcanza un umbral.
 * El desplazamiento máximo de un cuadernillo de n hojas es (n - 1) × grosor.
 */
export function sheetsToReach(thresholdMm: number, caliperMm: number): number {
  if (caliperMm <= 0) return Number.POSITIVE_INFINITY;
  return Math.ceil(thresholdMm / caliperMm - EPSILON) + 1;
}

export interface CreepOptions {
  /** Permite recalcular con otro grosor (útil en pruebas). */
  caliperMm?: number;
}

/**
 * Calcula el creep del minilibro.
 *
 * - Grapado: un solo cuadernillo con todas las hojas.
 * - Cosido: cuadernillos de hasta 4 hojas; el creep se reinicia en cada uno.
 *
 * La hoja más externa de un cuadernillo no se desplaza (0 mm). Cada hoja
 * hacia dentro añade un grosor de papel. El desplazamiento máximo es el de
 * la hoja más interna: (n - 1) × calibre.
 */
export function assessCreep(
  format: FormatId,
  leaves: number,
  binding: Binding,
  stock: PaperStockId,
  options: CreepOptions = {},
): CreepAssessment | null {
  if (format !== 'minibook') return null;

  const caliperMm = options.caliperMm ?? PAPER_STOCKS[stock].caliperMm;
  const totalLeaves = clampLeaves(leaves);
  const sizes = signatureSizes(totalLeaves, binding);

  let pagesBefore = 1;
  const signatures: CreepSignature[] = sizes.map((sheetCount, index) => {
    const perSheetCreepMm = Array.from({ length: sheetCount }, (_, i) => roundCreep(i * caliperMm));
    const firstPage = pagesBefore;
    const lastPage = pagesBefore + sheetCount * 4 - 1;
    pagesBefore = lastPage + 1;
    return {
      signatureNumber: index + 1,
      sheetCount,
      firstPage,
      lastPage,
      perSheetCreepMm,
      maxCreepMm: roundCreep(perSheetCreepMm[perSheetCreepMm.length - 1] ?? 0),
    };
  });

  const maxCreepMm = signatures.reduce((max, signature) => Math.max(max, signature.maxCreepMm), 0);

  return {
    stock,
    caliperMm,
    maxCreepMm,
    level: creepLevelFor(maxCreepMm),
    warnThresholdMm: CREEP_WARN_MM,
    dangerThresholdMm: CREEP_DANGER_MM,
    warnFromSheets: sheetsToReach(CREEP_WARN_MM, caliperMm),
    dangerFromSheets: sheetsToReach(CREEP_DANGER_MM, caliperMm),
    signatures,
  };
}

export function creepLevelLabel(level: CreepLevel): string {
  switch (level) {
    case 'danger':
      return 'Conviene ajustar';
    case 'warn':
      return 'Ojo con el interior';
    default:
      return 'Sin problema';
  }
}
