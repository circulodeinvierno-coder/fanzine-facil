import type { Asset, Face, FormatId, Settings } from './types';
import { effectiveMarginMm, MARGIN_OPTIONS, marginMm } from './paper';
import { MAX_LEAVES, MIN_LEAVES, PAPER_STOCKS, pageCountFor } from './formats';

export interface ProjectAnalysis {
  totalFaces: number;
  filledFaces: number;
  emptyFaces: number;
  emptyFaceIndexes: number[];
  coverEmpty: boolean;
  backCoverEmpty: boolean;
  unusedAssets: Asset[];
  usedAssetIds: Set<string>;
  duplicateFaceCount: number;
  marginWasRaisedForMarks: boolean;
}

export function analyzeProject(settings: Settings, faces: readonly Face[], assets: readonly Asset[]): ProjectAnalysis {
  const totalFaces = pageCountFor(settings);
  const normalized = Array.from({ length: totalFaces }, (_, index) => faces[index] ?? null);
  const emptyFaceIndexes = normalized.flatMap((face, index) => (face?.assetId ? [] : [index]));
  const usedAssetIds = new Set<string>();
  let duplicateFaceCount = 0;
  for (const face of normalized) {
    if (!face?.assetId) continue;
    if (usedAssetIds.has(face.assetId)) duplicateFaceCount += 1;
    usedAssetIds.add(face.assetId);
  }
  const unusedAssets = assets.filter((asset) => !usedAssetIds.has(asset.id));

  return {
    totalFaces,
    filledFaces: totalFaces - emptyFaceIndexes.length,
    emptyFaces: emptyFaceIndexes.length,
    emptyFaceIndexes,
    coverEmpty: !normalized[0]?.assetId,
    backCoverEmpty: !normalized[totalFaces - 1]?.assetId,
    unusedAssets,
    usedAssetIds,
    duplicateFaceCount,
    marginWasRaisedForMarks: effectiveMarginMm(settings) > marginMm(settings.margin),
  };
}

export type IssueTone = 'warning' | 'danger' | 'info' | 'success';

export interface ProjectIssue {
  id: string;
  tone: IssueTone;
  title: string;
  detail: string;
  action?: 'content' | 'format' | 'settings' | 'export';
  actionLabel?: string;
}

export function leavesValidationMessage(leaves: number): string | null {
  if (!Number.isInteger(leaves)) return 'Usa un número entero de hojas.';
  if (leaves < MIN_LEAVES) return `El mínimo es ${MIN_LEAVES} hoja (4 páginas).`;
  if (leaves > MAX_LEAVES) return `El máximo es ${MAX_LEAVES} hojas (144 páginas).`;
  return null;
}

export interface SummaryStats {
  pages: number;
  sheets: number;
  signatures: number;
  printedSides: number;
  pagesPerSheet: number;
  stockLabel: string;
  bindingLabel: string;
}

export function summaryFor(settings: Settings, signatureCount: number, printedSides: number): SummaryStats {
  const pages = pageCountFor(settings);
  return {
    pages,
    sheets: settings.format === 'minibook' ? settings.leaves : 1,
    signatures: signatureCount,
    printedSides,
    pagesPerSheet: settings.format === 'minibook' ? 4 : 8,
    stockLabel: PAPER_STOCKS[settings.stock].label,
    bindingLabel: settings.format === 'minibook' ? (settings.binding === 'saddle' ? 'Grapado al lomo' : 'Cosido') : 'Sin encuadernación',
  };
}

export function marginSummary(settings: Settings): string {
  const effective = effectiveMarginMm(settings);
  const base = marginMm(settings.margin);
  if (effective === base) return `${MARGIN_OPTIONS[settings.margin].label} (${effective} mm)`;
  return `${MARGIN_OPTIONS[settings.margin].label} (${effective} mm efectivos: las marcas necesitan 6 mm)`;
}

export function formatLabel(format: FormatId): string {
  switch (format) {
    case 'classic':
      return 'Fanzine clásico';
    case 'cutfold':
      return 'Cortado y plegado';
    case 'minibook':
      return 'Minilibro';
  }
}
