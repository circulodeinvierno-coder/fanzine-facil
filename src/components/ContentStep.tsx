import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  rectIntersection,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  AlertTriangle,
  Check,
  Copy,
  FileText,
  GripVertical,
  ImagePlus,
  Loader2,
  Lock,
  RefreshCw,
  RotateCw,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import type { Asset, Face, Rotation } from '../domain/types';
import type { ProjectAnalysis } from '../domain/analysis';
import { pageLabel } from '../domain/imposition';
import { importFiles, type ImportProgress } from '../engine/assetLoader';
import { nextRotationValue } from '../state/projectReducer';
import type { ZineProjectApi } from '../state/useZineProject';
import { ConfirmDialog } from './ConfirmDialog';
import { FaceArt } from './FaceArt';

interface ContentStepProps {
  project: ZineProjectApi;
  imposition: { pageCount: number; pageAspect: number };
  analysis: ProjectAnalysis;
  notify: (message: string, tone?: 'info' | 'success' | 'error') => void;
}

type DragData =
  | { type: 'face'; index: number }
  | { type: 'asset'; assetId: string; index: number };

type ActiveDrag =
  | { type: 'face'; index: number }
  | { type: 'asset'; assetId: string }
  | null;

const collisionDetection: CollisionDetection = (args) => {
  const pointerHits = pointerWithin(args);
  return pointerHits.length > 0 ? pointerHits : rectIntersection(args);
};

/* ------------------------------------------------------------------ */
/* Tarjeta de cara (celda lógica en orden de lectura)                  */
/* ------------------------------------------------------------------ */

interface FaceCardProps {
  face: Face;
  index: number;
  totalPages: number;
  pageAspect: number;
  asset: Asset | null;
  onRotate: (index: number) => void;
  onDuplicate: (index: number) => void;
  onClear: (index: number) => void;
  onCycleFit: (index: number) => void;
}

function FaceCard({
  face,
  index,
  totalPages,
  pageAspect,
  asset,
  onRotate,
  onDuplicate,
  onClear,
  onCycleFit,
}: FaceCardProps) {
  const dragData: DragData = { type: 'face', index };
  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    isDragging,
  } = useDraggable({ id: face.id, data: dragData });
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: face.id, data: dragData });
  const label = pageLabel(index, totalPages);
  const hasAsset = Boolean(face.assetId && asset);

  const setRefs = useCallback(
    (node: HTMLElement | null) => {
      setDragRef(node);
      setDropRef(node);
    },
    [setDragRef, setDropRef],
  );

  return (
    <article
      ref={setRefs}
      className={`face-card ${hasAsset ? '' : 'is-empty'} ${isOver ? 'is-over' : ''} ${isDragging ? 'is-dragging' : ''}`}
      aria-label={`${label}, cara ${index + 1} de ${totalPages}`}
    >
      <div className="face-card-head">
        <div className="face-card-title">
          <span className="face-card-index">Cara {index + 1}</span>
          <strong>{label}</strong>
        </div>
        <button
          type="button"
          className="drag-handle"
          aria-label={`Arrastrar ${label} para intercambiar de sitio`}
          title={hasAsset ? 'Arrastra para intercambiar con otra cara' : 'Esta cara está vacía: arrastra aquí una página'}
          disabled={!hasAsset}
          {...(hasAsset ? listeners : {})}
          {...(hasAsset ? attributes : {})}
        >
          <GripVertical size={17} aria-hidden="true" />
        </button>
      </div>

      <div className="face-card-art" style={{ aspectRatio: `${pageAspect}` }}>
        {hasAsset && asset ? (
          <>
            <FaceArt face={face} asset={asset} />
            <button
              type="button"
              className="fit-chip"
              onClick={() => onCycleFit(index)}
              title={`Ajuste actual: ${face.fit === 'fill' ? 'llenar la cara' : 'ajustar completa'}. Toca para cambiar.`}
              aria-label={`Cambiar ajuste de ${label}. Actual: ${face.fit === 'fill' ? 'llenar la cara' : 'ajustar completa'}`}
            >
              {face.fit === 'fill' ? 'Llenar' : 'Completa'}
            </button>
          </>
        ) : (
          <div className="face-card-empty">
            <ImagePlus size={24} aria-hidden="true" />
            <span>
              {index === 0 ? 'Portada vacía' : index === totalPages - 1 ? 'Contraportada vacía' : 'Vacía'}
            </span>
            <small>Arrastra una página aquí</small>
          </div>
        )}
      </div>

      <div className="face-card-actions">
        <button
          type="button"
          className="icon-button"
          onClick={() => onRotate(index)}
          disabled={!hasAsset}
          title="Girar 90°"
          aria-label={`Girar ${label} 90 grados. Giro actual: ${face.rotation} grados.`}
        >
          <RotateCw size={16} aria-hidden="true" />
          <span className="rotation-badge">{face.rotation}°</span>
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={() => onDuplicate(index)}
          disabled={!hasAsset}
          title="Duplicar en la primera cara vacía"
          aria-label={`Duplicar ${label} en la primera cara vacía`}
        >
          <Copy size={16} aria-hidden="true" />
          <span>Duplicar</span>
        </button>
        <button
          type="button"
          className="icon-button icon-button--danger"
          onClick={() => onClear(index)}
          disabled={!hasAsset}
          title="Quitar la página de esta cara"
          aria-label={`Quitar la página de ${label}`}
        >
          <Trash2 size={16} aria-hidden="true" />
          <span>Quitar</span>
        </button>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Página sin usar                                                     */
/* ------------------------------------------------------------------ */

function UnusedCard({
  asset,
  index,
  onRemove,
}: {
  asset: Asset;
  index: number;
  onRemove: (assetId: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    isDragging,
  } = useDraggable({
    id: `asset:${asset.id}`,
    data: { type: 'asset', assetId: asset.id, index } satisfies DragData,
  });

  return (
    <div className={`unused-card ${isDragging ? 'is-dragging' : ''}`}>
      <button
        type="button"
        ref={setNodeRef}
        className="unused-thumb"
        aria-label={`Arrastrar ${asset.name} a una cara`}
        title="Arrastra esta página a una cara"
        {...listeners}
        {...attributes}
      >
        <FaceArt face={{ rotation: 0, fit: 'fill' }} asset={asset} emptyLabel="" />
      </button>
      <div className="unused-meta">
        <span className="unused-name" title={asset.name}>{asset.name}</span>
        <button
          type="button"
          className="unused-remove"
          onClick={() => onRemove(asset.id)}
          aria-label={`Eliminar ${asset.name} de la lista`}
          title="Eliminar de la lista"
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Paso de contenido                                                   */
/* ------------------------------------------------------------------ */

export function ContentStep({ project, imposition, analysis, notify }: ContentStepProps) {
  const {
    faces,
    assets,
    unusedCount,
    addAssets,
    swapFaces,
    assignAsset,
    clearFace,
    rotateFace,
    cycleFit,
    duplicateFace,
    autoAssign,
    fillEmptyFromUnused,
    removeAsset,
    clearAllAssets,
  } = project;

  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const [fileDragOver, setFileDragOver] = useState(false);
  const [onlyEmpty, setOnlyEmpty] = useState(false);
  const [activeDrag, setActiveDrag] = useState<ActiveDrag>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const assetMap = useMemo(() => new Map(assets.map((asset) => [asset.id, asset])), [assets]);
  const pageCount = imposition.pageCount;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const handleFiles = useCallback(
    async (fileList: File[] | FileList | null) => {
      const files = Array.from(fileList ?? []);
      if (files.length === 0) return;
      if (fileInputRef.current) fileInputRef.current.value = '';
      setProgress({ label: 'Preparando archivos…', detail: 'Leyendo lo que subiste…' });
      try {
        const result = await importFiles(files, (update) => setProgress(update));
        if (result.assets.length > 0) {
          addAssets(result.assets, result.pdfSources);
        }
        if (result.errors.length > 0) {
          const first = result.errors[0]!;
          const extra = result.errors.length > 1 ? ` (y ${result.errors.length - 1} más)` : '';
          notify(`${first}${extra}`, 'error');
        } else if (result.assets.length > 0) {
          const count = result.assets.length;
          notify(`${count} ${count === 1 ? 'página lista' : 'páginas listas'}.`, 'success');
        }
      } finally {
        setProgress(null);
      }
    },
    [addAssets, notify],
  );

  const openFilePicker = () => fileInputRef.current?.click();

  const onFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    void handleFiles(event.target.files);
  };

  const onFileDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setFileDragOver(false);
    if (progress) return;
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      void handleFiles(event.dataTransfer.files);
    }
  };

  const onFileDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (progress) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    if (!fileDragOver) setFileDragOver(true);
  };

  const onDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current as DragData | undefined;
    if (!data) return;
    if (data.type === 'face') setActiveDrag({ type: 'face', index: data.index });
    else setActiveDrag({ type: 'asset', assetId: data.assetId });
  };

  const onDragEnd = (event: DragEndEvent) => {
    setActiveDrag(null);
    const activeData = event.active.data.current as DragData | undefined;
    const overData = event.over?.data.current as DragData | { type: 'unused' } | undefined;
    if (!activeData || !overData) return;

    if (activeData.type === 'face') {
      if (overData.type === 'unused') {
        clearFace(activeData.index);
        notify(`${pageLabel(activeData.index, pageCount)} quedó vacía; la página pasó a «Sin usar».`, 'info');
      } else if (overData.type === 'face' && overData.index !== activeData.index) {
        swapFaces(activeData.index, overData.index);
        notify(`Intercambiaste ${pageLabel(activeData.index, pageCount)} y ${pageLabel(overData.index, pageCount)}.`, 'info');
      }
    } else if (overData.type === 'face') {
      assignAsset(overData.index, activeData.assetId);
    }
  };

  const handleRotate = (index: number) => {
    const face = faces[index];
    if (!face) return;
    rotateFace(index, nextRotationValue(face.rotation) as Rotation);
  };

  const handleDuplicate = (index: number) => {
    const target = duplicateFace(index);
    if (target < 0) {
      notify('No hay caras vacías para duplicar. Libera una o elige un formato con más páginas.', 'error');
    } else {
      notify(`Duplicada en ${pageLabel(target, pageCount)}.`, 'success');
    }
  };

  const handleAutoAssign = () => {
    autoAssign();
    setOnlyEmpty(false);
    notify('Páginas repartidas en orden de carga. Las que sobran quedaron en «Sin usar».', 'success');
  };

  const handleFillEmpty = () => {
    fillEmptyFromUnused();
    notify('Rellenamos las caras vacías con las páginas que estaban sin usar.', 'success');
  };

  const handleRemoveAsset = (assetId: string) => {
    removeAsset(assetId);
    notify('Página eliminada de la lista.', 'info');
  };

  const handleClearAll = () => {
    clearAllAssets();
    setConfirmClear(false);
    setOnlyEmpty(false);
    notify('Listo: puedes empezar de nuevo cuando quieras.', 'info');
  };

  const visibleIndexes = faces
    .map((_, index) => index)
    .filter((index) => !onlyEmpty || !faces[index]?.assetId);

  const activeDragFace = activeDrag?.type === 'face' ? faces[activeDrag.index] ?? null : null;
  const activeDragAsset =
    activeDrag?.type === 'face'
      ? activeDragFace?.assetId
        ? assetMap.get(activeDragFace.assetId) ?? null
        : null
      : activeDrag?.type === 'asset'
        ? assetMap.get(activeDrag.assetId) ?? null
        : null;

  const announcements: Announcements = {
    onDragStart: ({ active }) => {
      const data = active.data.current as DragData | undefined;
      return data?.type === 'face'
        ? `Levantaste ${pageLabel(data.index, pageCount)}.`
        : `Levantaste ${assetMap.get(data?.assetId ?? '')?.name ?? 'una página'}.`;
    },
    onDragOver: ({ over }) => {
      const data = over?.data.current as DragData | { type: 'unused' } | undefined;
      if (!data) return 'Fuera de una zona para soltar.';
      if (data.type === 'unused') return 'Sobre la bandeja de páginas sin usar.';
      return data.type === 'face'
        ? `Sobre ${pageLabel(data.index, pageCount)}.`
        : 'Sobre una página sin usar.';
    },
    onDragEnd: ({ over }) => {
      const data = over?.data.current as DragData | { type: 'unused' } | undefined;
      if (!data) return 'Movimiento cancelado.';
      if (data.type === 'unused') return 'Soltado en la bandeja de páginas sin usar.';
      return 'Página colocada.';
    },
    onDragCancel: () => 'Movimiento cancelado.',
  };

  const uploadedSummary =
    assets.length === 0
      ? 'Aún no has subido páginas.'
      : `${assets.length} ${assets.length === 1 ? 'página cargada' : 'páginas cargadas'}.`;

  return (
    <div className="step-body">
      <div className="step-heading">
        <p className="eyebrow">Paso 3 de 4</p>
        <h2>Sube tus páginas y ponlas en orden</h2>
        <p>
          Aceptamos un PDF de varias páginas o varias imágenes. Las repartimos en orden automáticamente. Arrastra
          una tarjeta sobre otra para intercambiarlas, o usa los botones para girar, duplicar o quitar.
        </p>
      </div>

      <div
        className={`upload-zone ${fileDragOver ? 'is-over' : ''} ${progress ? 'is-loading' : ''}`}
        onDragOver={onFileDragOver}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFileDragOver(false);
        }}
        onDrop={onFileDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="visually-hidden"
          accept="application/pdf,image/jpeg,image/png,image/webp,.pdf,.jpg,.jpeg,.png,.webp"
          multiple
          onChange={onFileInput}
          tabIndex={-1}
        />
        {progress ? (
          <div className="upload-progress" role="status" aria-live="polite">
            <span className="upload-progress-icon"><Loader2 size={26} className="spin" aria-hidden="true" /></span>
            <div className="upload-progress-copy">
              <strong>Procesando «{progress.label}»</strong>
              <span>{progress.detail}</span>
              <div className="progress-track" aria-hidden="true">
                <span style={{ width: `${progress.percent ?? 12}%` }} />
              </div>
            </div>
          </div>
        ) : (
          <>
            <span className="upload-icon"><UploadCloud size={28} aria-hidden="true" /></span>
            <div className="upload-copy">
              <strong>{assets.length > 0 ? '¿Tienes más páginas? Súbelas aquí' : 'Arrastra tus archivos o elige cuáles subir'}</strong>
              <span>Un PDF multipágina o varias imágenes JPG, PNG o WEBP. {uploadedSummary}</span>
            </div>
            <button type="button" className="btn btn-primary" onClick={openFilePicker}>
              <UploadCloud size={17} aria-hidden="true" /> {assets.length > 0 ? 'Agregar páginas' : 'Elegir archivos'}
            </button>
          </>
        )}
        {!progress && (
          <p className="upload-privacy">
            <Lock size={13} aria-hidden="true" /> Se procesan en tu navegador; nada se sube a internet.
          </p>
        )}
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={() => setActiveDrag(null)}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable:
              'Para mover una página, enfoca su manija de arrastre con Tab, pulsa Espacio, muévete con las flechas y pulsa Espacio para soltar. Pulsa Escape para cancelar.',
          },
        }}
      >
        <div className="content-toolbar">
          <div className="content-stats" aria-live="polite">
            <span className="stat-pill stat-pill--strong">
              <Check size={14} aria-hidden="true" /> {analysis.filledFaces} de {analysis.totalFaces} caras con contenido
            </span>
            <span className={`stat-pill ${analysis.emptyFaces > 0 ? 'stat-pill--warn' : 'stat-pill--ok'}`}>
              {analysis.emptyFaces > 0 ? `${analysis.emptyFaces} ${analysis.emptyFaces === 1 ? 'vacía' : 'vacías'}` : 'Todo completo'}
            </span>
            {unusedCount > 0 && (
              <span className="stat-pill">{unusedCount} sin usar</span>
            )}
          </div>
          <div className="content-tools">
            <label className={`filter-toggle ${onlyEmpty ? 'is-active' : ''}`}>
              <input
                type="checkbox"
                checked={onlyEmpty}
                onChange={(event) => setOnlyEmpty(event.target.checked)}
              />
              Ver solo vacías
            </label>
            <button
              type="button"
              className="btn btn-secondary btn-small"
              onClick={handleAutoAssign}
              disabled={assets.length === 0}
              title="Reemplaza la asignación actual por el orden de carga"
            >
              <RefreshCw size={15} aria-hidden="true" /> Reparto automático
            </button>
            <button
              type="button"
              className="btn btn-quiet btn-small"
              onClick={() => setConfirmClear(true)}
              disabled={assets.length === 0 && analysis.filledFaces === 0}
            >
              <Trash2 size={15} aria-hidden="true" /> Quitar todo
            </button>
          </div>
        </div>

        {(analysis.emptyFaces > 0 || unusedCount > 0) && (
          <div className="content-notices">
            {analysis.emptyFaces > 0 && (
              <div className={`notice ${analysis.coverEmpty ? 'notice--warning' : 'notice--info'}`} role="status">
                <AlertTriangle size={18} aria-hidden="true" />
                <div>
                  <strong>
                    {analysis.coverEmpty
                      ? 'La portada está vacía.'
                      : `Faltan ${analysis.emptyFaces} ${analysis.emptyFaces === 1 ? 'cara' : 'caras'} por completar.`}
                  </strong>
                  <span>
                    {unusedCount > 0
                      ? `Tienes ${unusedCount} ${unusedCount === 1 ? 'página' : 'páginas'} sin usar. Puedes colocarlas en las caras vacías ahora mismo.`
                      : 'Puedes subir más archivos o dejar algunas en blanco: se imprimirán vacías.'}
                  </span>
                </div>
                {unusedCount > 0 && (
                  <button type="button" className="btn btn-secondary btn-small" onClick={handleFillEmpty}>
                    Rellenar vacías
                  </button>
                )}
              </div>
            )}
            {analysis.emptyFaces === 0 && unusedCount > 0 && (
              <div className="notice notice--info" role="status">
                <FileText size={18} aria-hidden="true" />
                <div>
                  <strong>Te sobran {unusedCount} {unusedCount === 1 ? 'página' : 'páginas'}.</strong>
                  <span>Quedaron en «Sin usar». Puedes arrastrarlas a cualquier cara o quitarlas de la lista.</span>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="face-grid" role="list" aria-label="Caras del fanzine en orden de lectura">
          {visibleIndexes.map((index) => {
            const face = faces[index];
            if (!face) return null;
            return (
              <FaceCard
                key={face.id}
                face={face}
                index={index}
                totalPages={pageCount}
                pageAspect={imposition.pageAspect}
                asset={face.assetId ? assetMap.get(face.assetId) ?? null : null}
                onRotate={handleRotate}
                onDuplicate={handleDuplicate}
                onClear={clearFace}
                onCycleFit={cycleFit}
              />
            );
          })}
        </div>

        {visibleIndexes.length === 0 && (
          <div className="empty-filter-state">
            <Check size={26} aria-hidden="true" />
            <strong>No hay caras vacías.</strong>
            <span>Desmarca «Ver solo vacías» para ver todas las páginas.</span>
          </div>
        )}

        <UnusedTray
          assets={analysis.unusedAssets}
          activeDrag={activeDrag}
          onRemove={handleRemoveAsset}
        />

        <DragOverlay dropAnimation={null}>
          {activeDrag ? (
            <div className="drag-ghost">
              {activeDrag.type === 'face' && activeDragFace && (
                <div className="drag-ghost-copy">
                  <span>{pageLabel(activeDrag.index, pageCount)}</span>
                  <span className="drag-ghost-art" style={{ aspectRatio: `${imposition.pageAspect}` }}>
                    <FaceArt face={activeDragFace} asset={activeDragAsset} emptyLabel="Vacía" />
                  </span>
                </div>
              )}
              {activeDrag.type === 'asset' && activeDragAsset && (
                <div className="drag-ghost-copy">
                  <span>{activeDragAsset.name}</span>
                  <span className="drag-ghost-art" style={{ aspectRatio: `${imposition.pageAspect}` }}>
                    <FaceArt face={{ rotation: 0, fit: 'fill' }} asset={activeDragAsset} emptyLabel="" />
                  </span>
                </div>
              )}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <p className="content-footnote">
        <GripVertical size={15} aria-hidden="true" /> Arrastra desde la manija <span className="inline-grip">⋮⋮</span> de
        cada tarjeta. Suelta sobre otra cara para intercambiarlas, o sobre «Sin usar» para vaciarla. En pantallas
        táctiles también funciona manteniendo pulsada la manija.
      </p>

      <ConfirmDialog
        open={confirmClear}
        title="¿Quitar todas las páginas y empezar de nuevo?"
        confirmLabel="Sí, quitar todo"
        tone="danger"
        onConfirm={handleClearAll}
        onCancel={() => setConfirmClear(false)}
      >
        <p>
          Se vaciarán todas las caras y se eliminarán las páginas cargadas de este proyecto. El formato, el papel y
          los ajustes se conservan. Esta acción no se puede deshacer.
        </p>
      </ConfirmDialog>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Bandeja de páginas sin usar                                         */
/* ------------------------------------------------------------------ */

function UnusedTray({
  assets,
  activeDrag,
  onRemove,
}: {
  assets: Asset[];
  activeDrag: ActiveDrag;
  onRemove: (assetId: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: 'unused-tray', data: { type: 'unused' } });
  const draggingFace = activeDrag?.type === 'face';

  return (
    <section
      ref={setNodeRef}
      className={`unused-tray ${isOver ? 'is-over' : ''} ${draggingFace ? 'is-target' : ''}`}
      aria-label="Páginas sin usar"
    >
      <div className="unused-head">
        <div>
          <h3>Sin usar <span className="count-badge">{assets.length}</span></h3>
          <p>
            {draggingFace
              ? 'Suelta aquí la tarjeta que arrastras para quitar esa página de su cara.'
              : 'Aquí aparecen las páginas que sobran. Arrastra una a cualquier cara para colocarla.'}
          </p>
        </div>
        {assets.length > 0 && <span className="unused-hint">Arrastra la miniatura a una cara</span>}
      </div>
      {assets.length > 0 ? (
        <div className="unused-list">
          {assets.map((asset, index) => (
            <UnusedCard key={asset.id} asset={asset} index={index} onRemove={onRemove} />
          ))}
        </div>
      ) : (
        <div className="unused-empty">
          <ImagePlus size={20} aria-hidden="true" />
          <span>{draggingFace ? 'Suelta aquí para vaciar la cara.' : 'No hay páginas sin usar.'}</span>
        </div>
      )}
    </section>
  );
}
