import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { Asset, PdfSource } from '../domain/types';

export interface ImportProgress {
  label: string;
  detail: string;
  percent?: number;
}

export interface ImportResult {
  assets: Asset[];
  pdfSources: PdfSource[];
  errors: string[];
}

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const THUMB_LONG_SIDE = 560;
const PRINT_LONG_SIDE = 3200;

let pdfjsPromise: Promise<typeof import('pdfjs-dist')> | null = null;
let workerConfigured = false;

async function getPdfjs(): Promise<typeof import('pdfjs-dist')> {
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      const pdfjs = await import('pdfjs-dist');
      if (!workerConfigured) {
        const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
        workerConfigured = true;
      }
      return pdfjs;
    })();
  }
  return pdfjsPromise;
}

function uid(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('No se pudo preparar la imagen.'));
      },
      type,
      quality,
    );
  });
}

function makeCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

/** Carga una imagen del navegador (JPG, PNG o WEBP) y espera a que esté lista. */
async function loadImageElement(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.decoding = 'async';
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Dibuja una imagen en un canvas blanco (sin transparencias) y la devuelve como JPEG. */
async function rasterizeToJpeg(
  image: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  longSide: number,
  quality: number,
): Promise<{ blob: Blob; width: number; height: number }> {
  const scale = Math.min(1, longSide / Math.max(sourceWidth, sourceHeight));
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));
  const canvas = makeCanvas(width, height);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Tu navegador no permite procesar imágenes.');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, width, height);
  const blob = await canvasToBlob(canvas, 'image/jpeg', quality);
  canvas.width = 0;
  canvas.height = 0;
  return { blob, width, height };
}

async function importImage(file: File, onProgress?: (progress: ImportProgress) => void): Promise<Asset> {
  if (!IMAGE_TYPES.has(file.type)) {
    throw new Error(`«${file.name}» no es JPG, PNG ni WEBP.`);
  }
  onProgress?.({ label: file.name, detail: 'Preparando imagen…' });
  const image = await loadImageElement(file);
  const naturalWidth = image.naturalWidth || image.width;
  const naturalHeight = image.naturalHeight || image.height;
  if (!naturalWidth || !naturalHeight) throw new Error(`No se pudo leer «${file.name}».`);

  const print = await rasterizeToJpeg(image, naturalWidth, naturalHeight, PRINT_LONG_SIDE, 0.94);
  const thumb = await rasterizeToJpeg(image, naturalWidth, naturalHeight, THUMB_LONG_SIDE, 0.82);
  const previewUrl = URL.createObjectURL(thumb.blob);

  return {
    id: uid('img'),
    name: file.name,
    kind: 'image',
    previewUrl,
    width: print.width,
    height: print.height,
    printBlob: print.blob,
    printMime: 'image/jpeg',
  };
}

async function renderPdfPageToJpeg(
  page: Awaited<ReturnType<PDFDocumentProxy['getPage']>>,
  longSide: number,
  quality: number,
): Promise<{ blob: Blob; width: number; height: number }> {
  const baseViewport = page.getViewport({ scale: 1 });
  const scale = longSide / Math.max(baseViewport.width, baseViewport.height);
  const viewport = page.getViewport({ scale });
  const canvas = makeCanvas(viewport.width, viewport.height);
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('Tu navegador no permite procesar PDFs.');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvas, canvasContext: context, viewport }).promise;
  const blob = await canvasToBlob(canvas, 'image/jpeg', quality);
  const result = { blob, width: canvas.width, height: canvas.height };
  canvas.width = 0;
  canvas.height = 0;
  return result;
}

async function importPdf(
  file: File,
  onProgress?: (progress: ImportProgress) => void,
): Promise<{ assets: Asset[]; source: PdfSource }> {
  const label = file.name;
  onProgress?.({ label, detail: 'Abriendo PDF…' });
  const pdfjs = await getPdfjs();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data: bytes.slice() });
  const document = await loadingTask.promise;

  try {
    if (document.numPages > 400) {
      throw new Error(`«${file.name}» tiene más de 400 páginas. Divide el PDF antes de subirlo.`);
    }
    const sourceId = uid('pdf');
    const assets: Asset[] = [];
    const baseName = file.name.replace(/\.pdf$/i, '') || 'documento';

    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      onProgress?.({
        label,
        detail: `Leyendo página ${pageNumber} de ${document.numPages}…`,
        percent: Math.round(((pageNumber - 1) / document.numPages) * 100),
      });
      const page = await document.getPage(pageNumber);
      const baseViewport = page.getViewport({ scale: 1 });
      const rendered = await renderPdfPageToJpeg(page, THUMB_LONG_SIDE, 0.8);
      const previewUrl = URL.createObjectURL(rendered.blob);
      assets.push({
        id: uid('pdfpage'),
        name: `${baseName} · pág. ${pageNumber}`,
        kind: 'pdf',
        previewUrl,
        width: baseViewport.width,
        height: baseViewport.height,
        pdfSourceId: sourceId,
        pdfPageNumber: pageNumber,
        pdfPageCount: document.numPages,
      });
      page.cleanup();
    }

    return { assets, source: { id: sourceId, name: file.name, bytes } };
  } finally {
    await loadingTask.destroy();
  }
}

/** Convierte archivos del usuario (imágenes y/o PDFs) en caras utilizables. */
export async function importFiles(
  files: File[],
  onProgress?: (progress: ImportProgress) => void,
): Promise<ImportResult> {
  const assets: Asset[] = [];
  const pdfSources: PdfSource[] = [];
  const errors: string[] = [];

  for (const file of files) {
    try {
      if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
        const result = await importPdf(file, onProgress);
        assets.push(...result.assets);
        pdfSources.push(result.source);
      } else if (IMAGE_TYPES.has(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name)) {
        assets.push(await importImage(file, onProgress));
      } else {
        throw new Error(`«${file.name}» no es un PDF ni una imagen compatible.`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : `No se pudo leer «${file.name}».`;
      errors.push(message);
    }
  }

  return { assets, pdfSources, errors };
}

/** Abre un PDF ya cargado para renderizar páginas en alta resolución al exportar. */
export async function openPdfSource(bytes: Uint8Array): Promise<PDFDocumentProxy> {
  const pdfjs = await getPdfjs();
  return pdfjs.getDocument({ data: bytes.slice() }).promise;
}

/** Renderiza una página de PDF a JPEG de alta resolución. */
export async function renderPdfForPrint(
  document: PDFDocumentProxy,
  pageNumber: number,
  longSide: number,
): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const page = await document.getPage(pageNumber);
  try {
    const rendered = await renderPdfPageToJpeg(page, longSide, 0.92);
    return {
      bytes: new Uint8Array(await rendered.blob.arrayBuffer()),
      width: rendered.width,
      height: rendered.height,
    };
  } finally {
    page.cleanup();
  }
}

export function revokeAsset(asset: Asset): void {
  if (asset.previewUrl.startsWith('blob:')) {
    URL.revokeObjectURL(asset.previewUrl);
  }
}

export function describeImportError(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
