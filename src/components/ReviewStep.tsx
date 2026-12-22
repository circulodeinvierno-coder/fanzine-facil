import { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Info,
  LayoutGrid,
  Loader2,
  PencilLine,
  SlidersHorizontal,
  TriangleAlert,
} from 'lucide-react';
import type { ImpositionResult, Rotation } from '../domain/types';
import type { ProjectAnalysis } from '../domain/analysis';
import { CUT_VARIANTS, FIT_OPTIONS, FORMAT_INFO, PAPER_STOCKS } from '../domain/formats';
import { MARGIN_OPTIONS, PAPER_SIZES } from '../domain/paper';
import type { ExportProgress } from '../engine/pdfExport';
import { nextRotationValue } from '../state/projectReducer';
import type { ZineProjectApi } from '../state/useZineProject';
import { ReadingPreview } from './ReadingPreview';
import { SheetLegend, SheetPreview } from './SheetPreview';

export interface ExportUiState {
  status: 'idle' | 'exporting' | 'success' | 'error';
  progress: ExportProgress | null;
  error: string | null;
  result: { fileName: string; pageCount: number; bytes: number } | null;
}

interface ReviewStepProps {
  project: ZineProjectApi;
  imposition: ImpositionResult;
  analysis: ProjectAnalysis;
  exportState: ExportUiState;
  onExport: () => void;
  onGoContent: (preferredIndex?: number) => void;
  onGoFormat: () => void;
  onGoPaper: () => void;
}

type PreviewMode = 'sheet' | 'read';

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString('es-CL', { maximumFractionDigits: 1 })} MB`;
}

export function ReviewStep({
  project,
  imposition,
  analysis,
  exportState,
  onExport,
  onGoContent,
  onGoFormat,
  onGoPaper,
}: ReviewStepProps) {
  const { settings, faces, assets, patchSettings } = project;
  const [previewMode, setPreviewMode] = useState<PreviewMode>('sheet');
  const [selectedSideIndex, setSelectedSideIndex] = useState(0);
  const [readingIndex, setReadingIndex] = useState(0);

  const busy = exportState.status === 'exporting';
  const sideIndex = Math.min(selectedSideIndex, imposition.sides.length - 1);
  const side = imposition.sides[sideIndex]!;
  const safeReadingIndex = Math.min(readingIndex, Math.max(0, imposition.pageCount - 1));

  const baseRotations = useMemo(() => {
    const rotations: Rotation[] = Array.from({ length: imposition.pageCount }, () => 0);
    for (const candidate of imposition.sides) {
      for (const cell of candidate.cells) {
        rotations[cell.faceIndex] = cell.rotation;
      }
    }
    return rotations;
  }, [imposition]);

  const baseRotationForPage = (index: number): Rotation => baseRotations[index] ?? 0;

  const sheetCreep = useMemo(() => {
    if (!imposition.creep || !side.signatureNumber || !side.sheetInSignature) return null;
    const signature = imposition.creep.signatures.find((item) => item.signatureNumber === side.signatureNumber);
    return signature?.perSheetCreepMm[side.sheetInSignature - 1] ?? null;
  }, [imposition.creep, side]);

  const formatName = FORMAT_INFO[settings.format].name;
  const variantName = settings.format === 'cutfold' ? CUT_VARIANTS[settings.cutVariant].name : null;
  const fitName = FIT_OPTIONS.find((option) => option.id === settings.fitMode)?.name ?? '';
  const creep = imposition.creep;
  const showSewnShortcut = Boolean(
    settings.format === 'minibook' && settings.binding === 'saddle' && creep && (creep.level === 'warn' || creep.level === 'danger'),
  );

  const hasAnyContent = analysis.filledFaces > 0;
  const downloadDisabled = busy || !hasAnyContent;

  const sideDescription =
    side.sideKind === 'outside'
      ? 'Cara exterior del pliego. Se imprime primero.'
      : side.sideKind === 'inside'
        ? 'Cara interior del pliego. Si imprimes a doble cara, gira la hoja por el borde corto.'
        : settings.format === 'minibook'
          ? 'Cara impresa del pliego.'
          : settings.format === 'cutfold'
            ? 'Cara única. Imprime a una cara y sigue las líneas de corte y doblez.'
            : 'Cara única del fanzine clásico. Imprime a una cara y sigue la ranura central.';

  const closeReadingAndFix = (index: number) => {
    onGoContent(index);
  };

  const handleRotateInReading = (index: number) => {
    const face = faces[index];
    if (!face) return;
    project.rotateFace(index, nextRotationValue(face.rotation));
  };

  const handleCycleFitInReading = (index: number) => {
    project.cycleFit(index);
  };

  return (
    <div className="step-body review-step">
      <div className="step-heading">
        <p className="eyebrow">Paso 4 de 4</p>
        <h2>Revisa y descarga tu fanzine</h2>
        <p>
          Mira la hoja tal como saldrá de la impresora y recorre las páginas en orden de lectura. Si algo no te
          convence, corrígelo aquí antes de descargar.
        </p>
      </div>

      <div className="review-layout">
        <section className={`preview-card ${busy ? 'is-busy' : ''}`} aria-label="Vista previa del fanzine" aria-busy={busy}>
          <div className="preview-tabs" role="tablist" aria-label="Tipo de vista previa">
            <button
              type="button"
              role="tab"
              id="tab-sheet"
              aria-selected={previewMode === 'sheet'}
              aria-controls="panel-preview"
              className={`preview-tab ${previewMode === 'sheet' ? 'is-active' : ''}`}
              onClick={() => setPreviewMode('sheet')}
            >
              <LayoutGrid size={17} aria-hidden="true" /> Ver la hoja
              <span className="tab-note">lo que se imprime</span>
            </button>
            <button
              type="button"
              role="tab"
              id="tab-read"
              aria-selected={previewMode === 'read'}
              aria-controls="panel-preview"
              className={`preview-tab ${previewMode === 'read' ? 'is-active' : ''}`}
              onClick={() => setPreviewMode('read')}
            >
              <BookOpen size={17} aria-hidden="true" /> Hojear en orden
              <span className="tab-note">cómo se lee</span>
            </button>
          </div>

          <div id="panel-preview" role="tabpanel" aria-labelledby={previewMode === 'sheet' ? 'tab-sheet' : 'tab-read'}>
            {previewMode === 'sheet' ? (
              <div className="sheet-view">
                <div className="side-nav">
                  {imposition.sides.length > 1 ? (
                    <>
                      <button
                        type="button"
                        className="side-arrow"
                        onClick={() => setSelectedSideIndex(Math.max(0, sideIndex - 1))}
                        disabled={sideIndex === 0}
                        aria-label="Cara impresa anterior"
                      >
                        <ChevronLeft size={18} aria-hidden="true" />
                      </button>
                      <label className="side-select-wrap">
                        <span className="visually-hidden">Elegir hoja o cara impresa</span>
                        <select
                          className="side-select"
                          value={sideIndex}
                          onChange={(event) => setSelectedSideIndex(Number(event.target.value))}
                        >
                          {imposition.sides.map((option, index) => (
                            <option key={option.id} value={index}>
                              {option.title}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="button"
                        className="side-arrow"
                        onClick={() => setSelectedSideIndex(Math.min(imposition.sides.length - 1, sideIndex + 1))}
                        disabled={sideIndex === imposition.sides.length - 1}
                        aria-label="Cara impresa siguiente"
                      >
                        <ChevronRight size={18} aria-hidden="true" />
                      </button>
                      <span className="side-count">
                        {sideIndex + 1} / {imposition.sides.length}
                      </span>
                    </>
                  ) : (
                    <span className="single-side-label">
                      <LayoutGrid size={15} aria-hidden="true" /> {side.title}
                    </span>
                  )}
                </div>

                <div className="sheet-stage">
                  <SheetPreview
                    side={side}
                    imposition={imposition}
                    faces={faces}
                    assets={assets}
                    settings={settings}
                  />
                </div>

                <div className="sheet-meta">
                  <SheetLegend settings={settings} />
                  <p className="sheet-meta-line">
                    <strong>{PAPER_SIZES[settings.paper].name} horizontal</strong>
                    <span>{imposition.sheetWidthMm} × {imposition.sheetHeightMm} mm</span>
                    <span>Página final: {imposition.finalPage.widthMm} × {imposition.finalPage.heightMm} mm</span>
                  </p>
                  <p className="sheet-description">{sideDescription}</p>
                  {sheetCreep !== null && (
                    <p className={`sheet-creep ${creep?.level === 'ok' ? '' : 'is-warn'}`}>
                      <Info size={14} aria-hidden="true" />
                      {sheetCreep === 0
                        ? 'Este pliego es el más externo de su cuadernillo: no se desplaza por el creep.'
                        : `Este pliego se desplaza ${sheetCreep.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} mm por el grosor del papel.`}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <ReadingPreview
                faces={faces}
                assets={assets}
                pageCount={imposition.pageCount}
                pageAspect={imposition.pageAspect}
                currentIndex={safeReadingIndex}
                onIndexChange={setReadingIndex}
                onCorrect={closeReadingAndFix}
                onRotate={handleRotateInReading}
                onCycleFit={handleCycleFitInReading}
                baseRotationForPage={baseRotationForPage}
              />
            )}
          </div>
        </section>

        <aside className="export-panel" aria-label="Resumen y descarga">
          <div className="export-card">
            <p className="eyebrow eyebrow--tight">Descarga</p>
            <h3>Tu PDF listo para imprimir</h3>

            <label className="title-field" htmlFor="zine-title">
              <span>Título del fanzine</span>
              <input
                id="zine-title"
                type="text"
                value={settings.title}
                maxLength={70}
                placeholder="Mi fanzine"
                onChange={(event) => patchSettings({ title: event.target.value })}
                disabled={busy}
              />
            </label>

            <dl className="export-summary">
              <div>
                <dt>Formato</dt>
                <dd>
                  {formatName}
                  {variantName && <small>{variantName}</small>}
                </dd>
              </div>
              <div>
                <dt>Páginas</dt>
                <dd>
                  {imposition.pageCount}
                  <small>
                    {imposition.pageCount === 8 && settings.format !== 'minibook'
                      ? 'portada + 6 interiores + contraportada'
                      : settings.format === 'minibook'
                        ? `${settings.leaves} ${settings.leaves === 1 ? 'hoja' : 'hojas'} · ${settings.binding === 'saddle' ? 'grapado' : 'cosido'}`
                        : 'ocho caras en una hoja'}
                  </small>
                </dd>
              </div>
              <div>
                <dt>Caras impresas</dt>
                <dd>
                  {imposition.sideCount}
                  <small>{imposition.sideCount === 1 ? 'una sola cara' : 'doble cara, gira por el borde corto'}</small>
                </dd>
              </div>
              <div>
                <dt>Hoja</dt>
                <dd>
                  {PAPER_SIZES[settings.paper].shortName} · {imposition.sheetWidthMm} × {imposition.sheetHeightMm} mm
                  <small>margen real: {imposition.marginMm} mm</small>
                </dd>
              </div>
              <div>
                <dt>Página final</dt>
                <dd>
                  {imposition.finalPage.widthMm} × {imposition.finalPage.heightMm} mm
                  <small>vertical</small>
                </dd>
              </div>
              <div>
                <dt>Marcas</dt>
                <dd>
                  {settings.cutMarks || settings.foldMarks
                    ? [settings.cutMarks ? 'corte' : null, settings.foldMarks ? 'plegado' : null].filter(Boolean).join(' y ')
                    : 'sin marcas'}
                  <small>{MARGIN_OPTIONS[settings.margin].label}</small>
                </dd>
              </div>
              <div>
                <dt>Encaje</dt>
                <dd>{fitName}<small>editable cara por cara</small></dd>
              </div>
              {settings.format === 'minibook' && (
                <div>
                  <dt>Papel y unión</dt>
                  <dd>
                    {PAPER_STOCKS[settings.stock].shortLabel}
                    <small>{settings.binding === 'saddle' ? 'grapado al lomo' : `cosido en ${imposition.signatureCount} ${imposition.signatureCount === 1 ? 'cuadernillo' : 'cuadernillos'}`}</small>
                  </dd>
                </div>
              )}
            </dl>

            <div className="review-issues">
              {!hasAnyContent && (
                <div className="review-issue review-issue--warning">
                  <TriangleAlert size={17} aria-hidden="true" />
                  <div>
                    <strong>Aún no hay páginas con contenido.</strong>
                    <span>Sube al menos una imagen o un PDF para poder descargar.</span>
                    <button type="button" className="inline-action" onClick={() => onGoContent()}>
                      Ir a Contenido
                    </button>
                  </div>
                </div>
              )}

              {hasAnyContent && analysis.emptyFaces > 0 && (
                <div className="review-issue review-issue--warning">
                  <TriangleAlert size={17} aria-hidden="true" />
                  <div>
                    <strong>
                      {analysis.coverEmpty
                        ? 'La portada está vacía.'
                        : `Faltan ${analysis.emptyFaces} ${analysis.emptyFaces === 1 ? 'cara' : 'caras'} por completar.`}
                    </strong>
                    <span>
                      Se imprimirán en blanco. Puedes completarlas ahora o descargar así.
                    </span>
                    <button type="button" className="inline-action" onClick={() => onGoContent()}>
                      Completar páginas
                    </button>
                  </div>
                </div>
              )}

              {analysis.emptyFaces === 0 && hasAnyContent && (
                <div className="review-issue review-issue--success">
                  <CheckCircle2 size={17} aria-hidden="true" />
                  <div>
                    <strong>Todas las caras están completas.</strong>
                    <span>No hay páginas vacías en este formato.</span>
                  </div>
                </div>
              )}

              {analysis.unusedAssets.length > 0 && (
                <div className="review-issue review-issue--info">
                  <Info size={17} aria-hidden="true" />
                  <div>
                    <strong>
                      {analysis.unusedAssets.length} {analysis.unusedAssets.length === 1 ? 'página queda' : 'páginas quedan'} sin usar.
                    </strong>
                    <span>No se incluirán en el PDF. Puedes quitarlas o usarlas en otro formato.</span>
                  </div>
                </div>
              )}

              {creep && (creep.level === 'warn' || creep.level === 'danger') && (
                <div className={`review-issue review-issue--${creep.level === 'danger' ? 'danger' : 'warning'}`}>
                  <TriangleAlert size={17} aria-hidden="true" />
                  <div>
                    <strong>El creep puede notarse en el lomo.</strong>
                    <span>
                      {creep.maxCreepMm.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} mm
                      de desplazamiento máximo con {PAPER_STOCKS[settings.stock].shortLabel}.{' '}
                      {showSewnShortcut
                        ? 'Pasar a cosido reparte las hojas en cuadernillos de 4 y lo reduce mucho.'
                        : 'Deja 4–5 mm extra cerca del lomo o usa papel más delgado.'}
                    </span>
                    {showSewnShortcut && (
                      <button
                        type="button"
                        className="inline-action"
                        onClick={() => patchSettings({ binding: 'sewn' })}
                        disabled={busy}
                      >
                        Cambiar a cosido
                      </button>
                    )}
                  </div>
                </div>
              )}

              {creep && creep.level === 'ok' && (
                <div className="review-issue review-issue--success">
                  <CheckCircle2 size={17} aria-hidden="true" />
                  <div>
                    <strong>Creep bajo control.</strong>
                    <span>
                      Desplazamiento máximo estimado: {creep.maxCreepMm.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} mm.
                    </span>
                  </div>
                </div>
              )}
            </div>

            {exportState.status === 'exporting' && exportState.progress && (
              <div className="export-progress" role="status" aria-live="polite">
                <div className="export-progress-head">
                  <Loader2 size={17} className="spin" aria-hidden="true" />
                  <strong>{exportState.progress.label}</strong>
                  <span>{exportState.progress.percent}%</span>
                </div>
                <div className="progress-track" aria-hidden="true">
                  <span style={{ width: `${exportState.progress.percent}%` }} />
                </div>
                <p>{exportState.progress.detail}</p>
              </div>
            )}

            {exportState.status === 'error' && exportState.error && (
              <div className="export-error" role="alert">
                <TriangleAlert size={18} aria-hidden="true" />
                <div>
                  <strong>No se pudo generar el PDF.</strong>
                  <span>{exportState.error}</span>
                </div>
              </div>
            )}

            {exportState.status === 'success' && exportState.result && (
              <div className="export-success" role="status">
                <CheckCircle2 size={19} aria-hidden="true" />
                <div>
                  <strong>¡PDF descargado!</strong>
                  <span>
                    {exportState.result.fileName} · {exportState.result.pageCount}{' '}
                    {exportState.result.pageCount === 1 ? 'cara impresa' : 'caras impresas'} · {formatBytes(exportState.result.bytes)}
                  </span>
                </div>
              </div>
            )}

            <button
              type="button"
              className="btn btn-primary btn-export"
              onClick={onExport}
              disabled={downloadDisabled}
            >
              {busy ? (
                <>
                  <Loader2 size={19} className="spin" aria-hidden="true" /> Generando PDF…
                </>
              ) : (
                <>
                  <Download size={19} aria-hidden="true" />{' '}
                  {exportState.status === 'success' ? 'Descargar de nuevo' : 'Descargar PDF listo para imprimir'}
                </>
              )}
            </button>
            {!hasAnyContent && (
              <p className="export-hint export-hint--warn">El botón se activa cuando agregas al menos una página.</p>
            )}
            {analysis.emptyFaces > 0 && hasAnyContent && !busy && (
              <p className="export-hint">
                Las {analysis.emptyFaces} {analysis.emptyFaces === 1 ? 'cara vacía' : 'caras vacías'} se imprimirán en blanco.
              </p>
            )}

            <div className="print-tips">
              <strong>Antes de imprimir</strong>
              <ul>
                <li>Elige «Tamaño real» o «100 %». Nunca «Ajustar a la página».</li>
                {settings.format === 'minibook' && <li>A doble cara, gira por el borde corto.</li>}
                {settings.paper === 'a3' && <li>El A3 suele requerir copistería o plotter.</li>}
                <li>Imprime una prueba en blanco y negro antes de la tirada final.</li>
              </ul>
            </div>

            <div className="export-actions">
              <button type="button" className="btn btn-quiet btn-small" onClick={() => onGoContent()} disabled={busy}>
                <PencilLine size={15} aria-hidden="true" /> Editar páginas
              </button>
              <button type="button" className="btn btn-quiet btn-small" onClick={onGoPaper} disabled={busy}>
                <SlidersHorizontal size={15} aria-hidden="true" /> Ajustar papel
              </button>
              <button type="button" className="btn btn-quiet btn-small" onClick={onGoFormat} disabled={busy}>
                Cambiar formato
              </button>
            </div>

            <p className="export-privacy">
              El PDF se genera en tu navegador. Tus páginas no viajan a ningún servidor.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
