import { Check, Crop, Image as ImageIcon, Scissors } from 'lucide-react';
import type { ImpositionResult } from '../domain/types';
import {
  FIT_OPTIONS,
  FORMAT_INFO,
  CUT_VARIANTS,
  PAPER_STOCKS,
} from '../domain/formats';
import {
  MARKS_MIN_MARGIN_MM,
  MARGIN_OPTIONS,
  MARGIN_ORDER,
  PAPER_ORDER,
  PAPER_SIZES,
  effectiveMarginMm,
  marginMm,
} from '../domain/paper';
import { InfoTip, Jargon } from './Tooltip';
import type { ZineProjectApi } from '../state/useZineProject';

interface PaperStepProps {
  project: ZineProjectApi;
  imposition: ImpositionResult;
}

function markersLabel(cutMarks: boolean, foldMarks: boolean): string {
  if (cutMarks && foldMarks) return 'Corte y plegado';
  if (cutMarks) return 'Solo corte';
  if (foldMarks) return 'Solo plegado';
  return 'Sin marcas';
}

export function PaperStep({ project, imposition }: PaperStepProps) {
  const { settings, patchSettings } = project;
  const info = FORMAT_INFO[settings.format];
  const effectiveMargin = effectiveMarginMm(settings);
  const raisedForMarks = effectiveMargin > marginMm(settings.margin);
  const variant = CUT_VARIANTS[settings.cutVariant];
  const fitLabel = FIT_OPTIONS.find((option) => option.id === settings.fitMode)?.name ?? '';

  const formatSummary =
    settings.format === 'minibook'
      ? `Minilibro · ${settings.binding === 'saddle' ? 'grapado' : 'cosido'} · ${settings.leaves} ${settings.leaves === 1 ? 'hoja' : 'hojas'}`
      : settings.format === 'cutfold'
        ? `Cortado y plegado · ${variant.name.toLowerCase()}`
        : 'Fanzine clásico';

  return (
    <div className="step-body">
      <div className="step-heading">
        <p className="eyebrow">Paso 2 de 4</p>
        <h2>Elige el papel y los acabados</h2>
        <p>
          Estos ajustes cambian el tamaño final de las páginas y lo que sale impreso en la hoja. Verás el resumen
          actualizarse a la derecha mientras eliges.
        </p>
      </div>

      <div className="settings-layout">
        <div className="settings-main">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Tamaño de hoja</h3>
                <p>La hoja siempre se imprime en horizontal. Las páginas finales quedan verticales.</p>
              </div>
              <span className="panel-step">01</span>
            </div>
            <div className="paper-grid" role="radiogroup" aria-label="Tamaño de papel">
              {PAPER_ORDER.map((paperId) => {
                const paper = PAPER_SIZES[paperId];
                const selected = settings.paper === paperId;
                return (
                  <label key={paperId} className={`paper-option ${selected ? 'is-selected' : ''}`}>
                    <input
                      type="radio"
                      name="paper-size"
                      value={paperId}
                      checked={selected}
                      onChange={() => patchSettings({ paper: paperId })}
                    />
                    <span className="paper-shape-wrap" aria-hidden="true">
                      <span className="paper-shape" style={{ aspectRatio: `${paper.widthMm} / ${paper.heightMm}` }} />
                      <span className="paper-orient" />
                    </span>
                    <span className="paper-option-body">
                      <span className="paper-option-title">
                        <strong>{paper.name}</strong>
                        {selected && <span className="option-check"><Check size={13} /></span>}
                      </span>
                      <span className="paper-dim">{paper.inches}</span>
                      <small>{paper.note}</small>
                    </span>
                  </label>
                );
              })}
            </div>
            <div className="orientation-note">
              <span className="orientation-icon" aria-hidden="true">
                <span className="orientation-sheet" />
              </span>
              <p>
                <strong>Hoja horizontal → página vertical.</strong> Tu página final medirá aproximadamente{' '}
                <strong>{imposition.finalPage.widthMm} × {imposition.finalPage.heightMm} mm</strong> con el margen
                actual.
              </p>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Márgenes</h3>
                <p>Es el espacio en blanco entre el borde de la hoja y tus páginas. Elige lo que tu impresora permita.</p>
              </div>
              <span className="panel-step">02</span>
            </div>
            <div className="margin-grid" role="radiogroup" aria-label="Margen de la hoja">
              {MARGIN_ORDER.map((marginId) => {
                const option = MARGIN_OPTIONS[marginId];
                const selected = settings.margin === marginId;
                return (
                  <label key={marginId} className={`margin-option ${selected ? 'is-selected' : ''}`}>
                    <input
                      type="radio"
                      name="margin"
                      value={marginId}
                      checked={selected}
                      onChange={() => patchSettings({ margin: marginId })}
                    />
                    <span className="margin-radio" aria-hidden="true">{selected && <Check size={12} />}</span>
                    <strong>{option.label}</strong>
                    <span className="margin-mm">{option.mm} mm</span>
                  </label>
                );
              })}
            </div>
            <p className="field-help">{MARGIN_OPTIONS[settings.margin].description}</p>
            {raisedForMarks && (
              <div className="callout callout--info">
                <strong>Margen ajustado automáticamente:</strong> pediste {marginMm(settings.margin)} mm, pero las
                marcas activas necesitan al menos {MARKS_MIN_MARGIN_MM} mm. Reservamos {effectiveMargin} mm para que
                quepan sin salirse de la hoja.
              </div>
            )}
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Marcas de corte y plegado</h3>
                <p>Son las guías que te dicen dónde cortar y dónde doblar. Si las apagas, la hoja sale limpia.</p>
              </div>
              <span className="panel-step">03</span>
            </div>

            <div className="toggle-list">
              <div className="toggle-row">
                <span className="toggle-icon toggle-icon--cut" aria-hidden="true">
                  <Scissors size={19} />
                </span>
                <div className="toggle-copy">
                  <strong>
                    <Jargon term="Marcas de corte" definition="Líneas y esquinas que indican por dónde cortar la hoja o recortar el área de diseño.">
                      Marcas de corte
                    </Jargon>
                  </strong>
                  <span>Incluye la línea roja de corte, las esquinas de recorte y las tijeras de la vista previa.</span>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={settings.cutMarks}
                    onChange={(event) => patchSettings({ cutMarks: event.target.checked })}
                    aria-label="Mostrar marcas de corte"
                  />
                  <span className="switch-track" aria-hidden="true" />
                </label>
              </div>

              <div className="toggle-row">
                <span className="toggle-icon toggle-icon--fold" aria-hidden="true">
                  <Crop size={19} />
                </span>
                <div className="toggle-copy">
                  <strong>
                    <Jargon term="Marcas de plegado" definition="Líneas azules discontinuas que indican por dónde doblar la hoja.">
                      Marcas de plegado
                    </Jargon>
                  </strong>
                  <span>Línea azul discontinua en cada doblez. Muy útil si vas a doblar a mano.</span>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={settings.foldMarks}
                    onChange={(event) => patchSettings({ foldMarks: event.target.checked })}
                    aria-label="Mostrar marcas de plegado"
                  />
                  <span className="switch-track" aria-hidden="true" />
                </label>
              </div>
            </div>

            {raisedForMarks && (
              <p className="field-help field-help--strong">
                Las marcas están activas, así que el margen real será de {effectiveMargin} mm.
              </p>
            )}
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Cómo encajar las imágenes</h3>
                <p>
                  Esta es la opción principal para todas las caras. Después puedes cambiarla cara por cara en
                  Contenido.
                </p>
              </div>
              <span className="panel-step">04</span>
            </div>
            <div className="fit-grid" role="radiogroup" aria-label="Modo de encaje de imagen">
              {FIT_OPTIONS.map((option) => {
                const selected = settings.fitMode === option.id;
                return (
                  <label key={option.id} className={`fit-option ${selected ? 'is-selected' : ''}`}>
                    <input
                      type="radio"
                      name="fit-mode"
                      value={option.id}
                      checked={selected}
                      onChange={() => patchSettings({ fitMode: option.id })}
                    />
                    <span className={`fit-demo fit-demo--${option.id}`} aria-hidden="true">
                      <span className="fit-demo-page">
                        <span className="fit-demo-image" />
                      </span>
                    </span>
                    <span className="fit-option-body">
                      <span className="fit-option-title">
                        <strong>{option.name}</strong>
                        <span className="tag tag--soft">{option.tag}</span>
                        {selected && <span className="option-check"><Check size={13} /></span>}
                      </span>
                      <span>{option.description}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            <p className="field-help">
              <ImageIcon size={14} aria-hidden="true" /> Cambiar esta opción aplica el mismo encaje a todas las caras.
              Si una imagen necesita otro trato, ajústala en su tarjeta.
            </p>
          </section>
        </div>

        <aside className="settings-aside" aria-label="Resumen de tu plan">
          <div className="summary-card">
            <p className="eyebrow eyebrow--tight">Tu plan</p>
            <h3>Resumen en un vistazo</h3>
            <dl className="summary-list">
              <div>
                <dt>Formato</dt>
                <dd>{formatSummary}</dd>
              </div>
              <div>
                <dt>Hoja</dt>
                <dd>
                  {PAPER_SIZES[settings.paper].name} · {PAPER_SIZES[settings.paper].widthMm} × {PAPER_SIZES[settings.paper].heightMm} mm
                  <small>horizontal</small>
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
                <dt>Contenido</dt>
                <dd>
                  {imposition.pageCount} páginas
                  <small>{imposition.sideCount} {imposition.sideCount === 1 ? 'cara impresa' : 'caras impresas'}</small>
                </dd>
              </div>
              {settings.format === 'minibook' && (
                <div>
                  <dt>Hojas y unión</dt>
                  <dd>
                    {settings.leaves} {settings.leaves === 1 ? 'hoja' : 'hojas'}
                    <small>
                      {settings.binding === 'saddle' ? 'grapado al lomo' : `cosido en ${imposition.signatureCount} ${imposition.signatureCount === 1 ? 'cuadernillo' : 'cuadernillos'}`}
                    </small>
                  </dd>
                </div>
              )}
              <div>
                <dt>Margen real</dt>
                <dd>
                  {effectiveMargin} mm
                  <small>{raisedForMarks ? 'ajustado por las marcas' : MARGIN_OPTIONS[settings.margin].label.toLowerCase()}</small>
                </dd>
              </div>
              <div>
                <dt>Marcas</dt>
                <dd>{markersLabel(settings.cutMarks, settings.foldMarks)}</dd>
              </div>
              <div>
                <dt>Encaje</dt>
                <dd>{fitLabel}</dd>
              </div>
              {settings.format === 'minibook' && (
                <div>
                  <dt>Papel del minilibro</dt>
                  <dd>{PAPER_STOCKS[settings.stock].label}</dd>
                </div>
              )}
            </dl>

            <div className="aside-tip">
              <strong>Consejo para imprimir en casa</strong>
              <p>
                {settings.paper === 'a3'
                  ? 'El A3 suele necesitar copistería. Si vas a probar en casa, cambia a Carta o A4; el diseño se recalcula solo.'
                  : 'En el diálogo de impresión elige «Tamaño real» o «100 %», nunca «Ajustar a la página». Y si imprimes a doble cara, gira por el borde corto.'}
              </p>
            </div>
            <p className="summary-foot">
              {info.name} · {info.kicker}
              <InfoTip label="¿Puedo cambiar esto después?">
                Sí. Puedes volver a este paso cuando quieras; las páginas que ya subiste se conservan.
              </InfoTip>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
