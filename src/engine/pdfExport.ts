import {
  PDFDocument,
  StandardFonts,
  clip,
  closePath,
  degrees,
  endPath,
  lineTo,
  moveTo,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  type PDFFont,
  type PDFImage,
  type PDFPage,
} from 'pdf-lib';
import type { Asset, Face, ImpositionResult, PdfSource, SheetSide, Settings } from '../domain/types';
import { effectiveMarginMm, mmToPt, roundMm } from '../domain/paper';
import { computeImagePlacement } from '../domain/placement';
import { openPdfSource, renderPdfForPrint } from './assetLoader';
import type { PDFDocumentProxy } from 'pdfjs-dist';

export interface ExportProgress {
  label: string;
  detail: string;
  percent: number;
}

export interface ExportInput {
  settings: Settings;
  faces: readonly Face[];
  assets: readonly Asset[];
  pdfSources: readonly PdfSource[];
  imposition: ImpositionResult;
  onProgress?: (progress: ExportProgress) => void;
}

interface PreparedImage {
  bytes: Uint8Array;
  width: number;
  height: number;
  mime: 'image/jpeg' | 'image/png';
}

interface ExportAsset {
  asset: Asset;
  prepared: PreparedImage;
}

const CUT_COLOR = rgb(0.84, 0.23, 0.12);
const FOLD_COLOR = rgb(0.14, 0.34, 0.85);
const MARK_COLOR = rgb(0.12, 0.11, 0.1);
const LEGEND_COLOR = rgb(0.3, 0.28, 0.25);

function normalizeAngle(value: number): 0 | 90 | 180 | 270 {
  const angle = ((value % 360) + 360) % 360;
  return (angle === 90 || angle === 180 || angle === 270 ? angle : 0) as 0 | 90 | 180 | 270;
}

function toPdfY(pageHeightPt: number, yMm: number): number {
  return pageHeightPt - mmToPt(yMm);
}

/** Dibuja una línea definida en mm con origen arriba a la izquierda. */
function drawGuideLine(
  page: PDFPage,
  pageHeightPt: number,
  line: { x1: number; y1: number; x2: number; y2: number },
  color: ReturnType<typeof rgb>,
  thickness: number,
  dashArray?: number[],
): void {
  page.drawLine({
    start: { x: mmToPt(line.x1), y: toPdfY(pageHeightPt, line.y1) },
    end: { x: mmToPt(line.x2), y: toPdfY(pageHeightPt, line.y2) },
    thickness,
    color,
    opacity: 1,
    ...(dashArray ? { dashArray } : {}),
  });
}

function drawCropMarks(page: PDFPage, pageHeightPt: number, side: SheetSide, markMm: number): void {
  const { trim } = side;
  const gap = 1.5;
  const length = 4;
  const left = trim.x;
  const right = trim.x + trim.width;
  const top = trim.y;
  const bottom = trim.y + trim.height;
  const horizontal = [
    { x1: left - gap - length, y1: top, x2: left - gap, y2: top },
    { x1: right + gap, y1: top, x2: right + gap + length, y2: top },
    { x1: left - gap - length, y1: bottom, x2: left - gap, y2: bottom },
    { x1: right + gap, y1: bottom, x2: right + gap + length, y2: bottom },
  ];
  const vertical = [
    { x1: left, y1: top - gap - length, x2: left, y2: top - gap },
    { x1: right, y1: top - gap - length, x2: right, y2: top - gap },
    { x1: left, y1: bottom + gap, x2: left, y2: bottom + gap + length },
    { x1: right, y1: bottom + gap, x2: right, y2: bottom + gap + length },
  ];
  for (const line of [...horizontal, ...vertical]) {
    drawGuideLine(page, pageHeightPt, line, MARK_COLOR, markMm, undefined);
  }
}

function drawLegend(
  page: PDFPage,
  pageHeightPt: number,
  side: SheetSide,
  settings: Settings,
  font: PDFFont,
): void {
  if (!settings.cutMarks && !settings.foldMarks) return;
  const parts: string[] = [];
  if (settings.cutMarks) parts.push('Corte: linea roja continua');
  if (settings.foldMarks) parts.push('Doblez: linea azul discontinua');
  const text = parts.join('   |   ');
  const baselineY = toPdfY(pageHeightPt, side.trim.y + side.trim.height + side.trim.y * 0.58);
  page.drawText(text, {
    x: mmToPt(side.trim.x),
    y: baselineY,
    size: 5.2,
    font,
    color: LEGEND_COLOR,
  });
}

function drawFaceImage(
  page: PDFPage,
  pageHeightPt: number,
  cell: SheetSide['cells'][number],
  face: Face,
  image: PDFImage,
  asset: Asset,
): void {
  const cellXpt = mmToPt(cell.x);
  const cellWpt = mmToPt(cell.width);
  const cellHpt = mmToPt(cell.height);
  const cellYpt = pageHeightPt - mmToPt(cell.y + cell.height);

  // La celda ya viene en coordenadas PDF (origen abajo a la izquierda).
  const pdfCell = { x: cellXpt, y: cellYpt, width: cellWpt, height: cellHpt };
  const totalRotation = normalizeAngle(cell.rotation + face.rotation);
  const placement = computeImagePlacement({
    cell: pdfCell,
    imageWidth: asset.width,
    imageHeight: asset.height,
    rotation: totalRotation,
    fit: face.fit,
  });

  const left = mmToPt(cell.x);
  const right = mmToPt(cell.x + cell.width);
  const top = pageHeightPt - mmToPt(cell.y);
  const bottom = pageHeightPt - mmToPt(cell.y + cell.height);

  // Recorte rectangular a la celda: así "Llenar la cara" nunca invade otra página.
  page.pushOperators(
    pushGraphicsState(),
    moveTo(left, bottom),
    lineTo(right, bottom),
    lineTo(right, top),
    lineTo(left, top),
    closePath(),
    clip(),
    endPath(),
  );

  page.drawImage(image, {
    x: placement.x,
    y: placement.y,
    width: placement.width,
    height: placement.height,
    rotate: degrees(placement.pdfRotationDegrees),
    opacity: 1,
  });

  page.pushOperators(popGraphicsState());
}

function longSideForPrint(imposition: ImpositionResult): number {
  const maxMm = Math.max(imposition.finalPage.widthMm, imposition.finalPage.heightMm);
  const target = Math.ceil((maxMm / 25.4) * 300);
  return Math.max(1600, Math.min(2800, target));
}

async function preparePdfAssets(
  input: ExportInput,
  usedAssets: Asset[],
  targetLongSide: number,
  onProgress?: (progress: ExportProgress) => void,
): Promise<Map<string, ExportAsset>> {
  const prepared = new Map<string, ExportAsset>();
  const pdfAssets = usedAssets.filter((asset) => asset.kind === 'pdf');
  const sourceMap = new Map(input.pdfSources.map((source) => [source.id, source]));
  const groups = new Map<string, Asset[]>();
  for (const asset of pdfAssets) {
    if (!asset.pdfSourceId) continue;
    const list = groups.get(asset.pdfSourceId) ?? [];
    list.push(asset);
    groups.set(asset.pdfSourceId, list);
  }

  let renderedCount = 0;
  const totalPdfPages = pdfAssets.length;

  for (const [sourceId, assets] of groups) {
    const source = sourceMap.get(sourceId);
    if (!source) continue;
    let document: PDFDocumentProxy | null = null;
    try {
      document = await openPdfSource(source.bytes);
      for (const asset of assets) {
        const pageNumber = asset.pdfPageNumber ?? 1;
        onProgress?.({
          label: 'Preparando imágenes',
          detail: `${asset.name} en alta resolución…`,
          percent: 10 + Math.round((renderedCount / Math.max(1, totalPdfPages)) * 42),
        });
        const rendered = await renderPdfForPrint(document, pageNumber, targetLongSide);
        prepared.set(asset.id, {
          asset,
          prepared: {
            bytes: rendered.bytes,
            width: rendered.width,
            height: rendered.height,
            mime: 'image/jpeg',
          },
        });
        renderedCount += 1;
      }
    } catch (error) {
      const sourceName = source.name;
      const detail = error instanceof Error ? error.message : 'error desconocido';
      throw new Error(`No se pudo preparar el PDF «${sourceName}»: ${detail}`);
    } finally {
      if (document) await document.destroy().catch(() => undefined);
    }
  }

  for (const asset of usedAssets) {
    if (asset.kind !== 'image') continue;
    if (!asset.printBlob) throw new Error(`La imagen «${asset.name}» no tiene datos para imprimir.`);
    const buffer = await asset.printBlob.arrayBuffer();
    prepared.set(asset.id, {
      asset,
      prepared: {
        bytes: new Uint8Array(buffer),
        width: asset.width,
        height: asset.height,
        mime: asset.printMime ?? 'image/jpeg',
      },
    });
  }

  return prepared;
}

/**
 * Genera el PDF final listo para imprimir. Cada cara del resultado es una
 * página física del PDF, en el mismo orden en que debe imprimirse.
 */
export async function exportZinePdf(input: ExportInput): Promise<{ blob: Blob; fileName: string; pageCount: number }> {
  const { settings, faces, assets, imposition } = input;
  const report = input.onProgress;

  report?.({ label: 'Revisando el proyecto', detail: 'Contando páginas y preparando el PDF…', percent: 4 });
  const facesSafe = Array.from({ length: imposition.pageCount }, (_, index) => faces[index] ?? null);
  const usedIds = new Set<string>();
  for (const face of facesSafe) {
    if (face?.assetId) usedIds.add(face.assetId);
  }
  if (usedIds.size === 0) {
    throw new Error('Todavía no hay ninguna página con contenido. Sube al menos una imagen o un PDF.');
  }

  const assetMap = new Map(assets.map((asset) => [asset.id, asset]));
  const usedAssets = [...usedIds].map((id) => assetMap.get(id)).filter((asset): asset is Asset => Boolean(asset));
  const targetLongSide = longSideForPrint(imposition);

  const prepared = await preparePdfAssets(input, usedAssets, targetLongSide, report);

  report?.({ label: 'Armando el PDF', detail: 'Acomodando las páginas en cada hoja…', percent: 58 });
  const pdf = await PDFDocument.create();
  const title = settings.title.trim() || 'Mi fanzine';
  pdf.setTitle(title);
  pdf.setAuthor('Fanzine Fácil');
  pdf.setSubject('Fanzine imposado listo para imprimir');
  pdf.setCreator('Fanzine Fácil');
  pdf.setProducer('Fanzine Fácil · pdf-lib');
  pdf.setCreationDate(new Date());
  pdf.setModificationDate(new Date());

  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const embedded = new Map<string, PDFImage>();
  for (const asset of usedAssets) {
    const entry = prepared.get(asset.id);
    if (!entry) continue;
    const image =
      entry.prepared.mime === 'image/png'
        ? await pdf.embedPng(entry.prepared.bytes)
        : await pdf.embedJpg(entry.prepared.bytes);
    embedded.set(asset.id, image);
  }

  const pageW = mmToPt(imposition.sheetWidthMm);
  const pageH = mmToPt(imposition.sheetHeightMm);

  for (let sideIndex = 0; sideIndex < imposition.sides.length; sideIndex += 1) {
    const side = imposition.sides[sideIndex]!;
    const page = pdf.addPage([pageW, pageH]);

    for (const cell of side.cells) {
      const face = facesSafe[cell.faceIndex];
      if (!face?.assetId) continue;
      const image = embedded.get(face.assetId);
      const asset = assetMap.get(face.assetId);
      if (!image || !asset) continue;
      if (!prepared.has(face.assetId)) continue;
      drawFaceImage(page, pageH, cell, face, image, asset);
    }

    if (settings.cutMarks) {
      drawCropMarks(page, pageH, side, 0.45);
    }
    for (const guide of side.guides) {
      if (guide.kind === 'cut' && settings.cutMarks) {
        drawGuideLine(page, pageH, guide, CUT_COLOR, 0.75);
      } else if (guide.kind === 'fold' && settings.foldMarks) {
        drawGuideLine(page, pageH, guide, FOLD_COLOR, 0.6, [3, 2]);
      }
    }
    drawLegend(page, pageH, side, settings, font);

    if (sideIndex % 8 === 0) {
      report?.({
        label: 'Armando el PDF',
        detail: `Hoja ${sideIndex + 1} de ${imposition.sides.length}…`,
        percent: 58 + Math.round(((sideIndex + 1) / imposition.sides.length) * 34),
      });
    }
  }

  report?.({ label: 'Guardando', detail: 'Empaquetando el PDF final…', percent: 95 });
  const bytes = await pdf.save();
  report?.({ label: 'Listo', detail: 'Tu PDF está preparado.', percent: 100 });

  const slug = slugify(title) || 'fanzine';
  const fileName = `${slug}-${settings.format}-${settings.paper}.pdf`;
  return {
    blob: new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }),
    fileName,
    pageCount: imposition.sides.length,
  };
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/** Resumen de los ajustes efectivos para mostrarlo antes de exportar. */
export function exportSummary(input: Pick<ExportInput, 'settings' | 'imposition'>): {
  pages: number;
  printedSides: number;
  sheetSize: string;
  finalPageSize: string;
} {
  return {
    pages: input.imposition.pageCount,
    printedSides: input.imposition.sideCount,
    sheetSize: `${roundMm(input.imposition.sheetWidthMm)} × ${roundMm(input.imposition.sheetHeightMm)} mm`,
    finalPageSize: `${roundMm(input.imposition.finalPage.widthMm)} × ${roundMm(input.imposition.finalPage.heightMm)} mm`,
  };
}

/** Margen efectivo, reexportado para que la UI y el PDF usen la misma cifra. */
export function effectiveMargin(settings: Settings): number {
  return effectiveMarginMm(settings);
}
