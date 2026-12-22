import { useEffect, useState } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import type { FormatId, ImpositionResult } from '../domain/types';
import {
  BINDINGS,
  BINDING_OPTIONS,
  CUT_VARIANTS,
  CUT_VARIANT_ORDER,
  FORMAT_INFO,
  MAX_LEAVES,
  MIN_LEAVES,
  PAPER_STOCKS,
  STOCK_ORDER,
  parseLeaves,
  type CutVariantInfo,
} from '../domain/formats';
import { InfoTip, Jargon } from './Tooltip';
import { FormatArt } from './FormatArt';
import { CreepPanel } from './CreepPanel';
import type { ZineProjectApi } from '../state/useZineProject';

interface FormatStepProps {
  project: ZineProjectApi;
  imposition: ImpositionResult;
}

const FORMAT_ORDER: FormatId[] = ['classic', 'cutfold', 'minibook'];

const CARD_GUIDES: Record<'classic' | 'cutfold' | 'minibook', string[]> = {
  classic: ['Imprime la hoja por una cara.', 'Corta solo la ranura del centro.', 'Dobla, empuja los extremos y aplana.'],
  cutfold: ['Marca los dobleces y abre la hoja.', 'Haz el corte de la variante elegida.', 'Dobla en acordeón y junta las páginas.'],
  minibook: ['Imprime a doble cara y por el borde corto.', 'Dobla cada hoja por la mitad.', 'Une con grapas o hilo y apila en orden.'],
};

const SHORT_VARIANT_GUIDES: Record<keyof typeof CUT_VARIANTS, string[]> = {
  center: ['Marca los dobleces.', 'Corta la ranura central.', 'Dobla y empuja los extremos.'],
  lateral: ['Marca los dobleces.', 'Corta desde el primer doblez hasta el borde.', 'Dobla en acordeón.'],
  tcut: ['Marca los dobleces.', 'Corta la T: ranura central + tallo.', 'Dobla en acordeón.'],
  multicut: ['Marca los dobleces.', 'Haz los tres cortes verticales.', 'Dobla en acordeón.'],
};

function cardGuide(format: FormatId, project: ZineProjectApi): { label: string; steps: string[] } {
  if (format === 'cutfold') {
    const variant = CUT_VARIANTS[project.settings.cutVariant];
    return { label: `Guía rápida · ${variant.name.toLowerCase()}`, steps: SHORT_VARIANT_GUIDES[project.settings.cutVariant] };
  }
  if (format === 'minibook') {
    const steps = [...CARD_GUIDES.minibook];
    steps[2] = project.settings.binding === 'saddle' ? 'Anida las hojas y grapa el lomo.' : 'Cose los cuadernillos y apílalos.';
    return { label: 'Guía rápida', steps };
  }
  return { label: 'Guía rápida', steps: CARD_GUIDES.classic };
}

function LeafCountField({ project }: { project: ZineProjectApi }) {
  const { leaves } = project.settings;
  const [input, setInput] = useState(String(leaves));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setInput(String(leaves));
    setError(null);
  }, [leaves]);

  const apply = (raw: string) => {
    setInput(raw);
    const parsed = parseLeaves(raw);
    if (parsed.valid) {
      setError(null);
      project.patchSettings({ leaves: parsed.value });
    } else {
      setError(parsed.message ?? 'Revisa el número de hojas.');
    }
  };

  const step = (delta: number) => {
    const next = Math.min(MAX_LEAVES, Math.max(MIN_LEAVES, leaves + delta));
    setInput(String(next));
    setError(null);
    project.patchSettings({ leaves: next });
  };

  const pages = leaves * 4;
  const printedSides = leaves * 2;

  return (
    <div className="field-block">
      <div className="field-heading">
        <label htmlFor="leaf-count" className="field-label">¿Cuántas hojas quieres?</label>
        <InfoTip label="Hojas y páginas">
          Una hoja es un pliego de papel que se imprime por las dos caras. Al doblarlo por la mitad produce 4 páginas:
          portada, dos interiores y contraportada.
        </InfoTip>
      </div>

      <div className="leaf-control">
        <button
          type="button"
          className="leaf-step"
          onClick={() => step(-1)}
          disabled={leaves <= MIN_LEAVES}
          aria-label="Quitar una hoja"
        >
          <Minus size={18} aria-hidden="true" />
        </button>
        <div className="leaf-input-wrap">
          <input
            id="leaf-count"
            className={`leaf-input ${error ? 'has-error' : ''}`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={input}
            onChange={(event) => apply(event.target.value)}
            onBlur={() => {
              if (error) {
                setInput(String(leaves));
                setError(null);
              }
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') (event.target as HTMLInputElement).blur();
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'leaf-error leaf-help' : 'leaf-help'}
          />
          <span className="leaf-suffix">hojas</span>
        </div>
        <button
          type="button"
          className="leaf-step"
          onClick={() => step(1)}
          disabled={leaves >= MAX_LEAVES}
          aria-label="Agregar una hoja"
        >
          <Plus size={18} aria-hidden="true" />
        </button>
      </div>

      {error ? (
        <p className="field-error" id="leaf-error" role="alert">{error}</p>
      ) : (
        <p className="field-help" id="leaf-help">
          Mínimo {MIN_LEAVES} hoja · máximo {MAX_LEAVES} hojas (hasta {MAX_LEAVES * 4} páginas).
        </p>
      )}

      <div className="leaf-presets" aria-label="Cantidades frecuentes">
        {[1, 4, 8, 16, 36].map((preset) => (
          <button
            key={preset}
            type="button"
            className={`leaf-preset ${leaves === preset ? 'is-active' : ''}`}
            onClick={() => step(preset - leaves)}
          >
            {preset} {preset === 1 ? 'hoja' : 'hojas'}
          </button>
        ))}
      </div>

      <div className="leaf-summary" aria-live="polite">
        <span><strong>{leaves}</strong> {leaves === 1 ? 'hoja' : 'hojas'}</span>
        <span aria-hidden="true">→</span>
        <span><strong>{printedSides}</strong> caras impresas</span>
        <span aria-hidden="true">→</span>
        <span><strong>{pages}</strong> páginas</span>
      </div>
    </div>
  );
}

function CutVariantOption({
  variant,
  selected,
  onSelect,
}: {
  variant: CutVariantInfo;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      className={`variant-option ${selected ? 'is-active' : ''}`}
      onClick={onSelect}
      aria-pressed={selected}
    >
      <span className="variant-option-art" aria-hidden="true">
        <FormatArt format="cutfold" cutVariant={variant.id} showLegend={false} />
      </span>
      <span className="variant-option-copy">
        <strong>{variant.name}</strong>
        <span>{variant.tagline}</span>
      </span>
      {selected && (
        <span className="variant-check" aria-hidden="true">
          <Check size={13} />
        </span>
      )}
    </button>
  );
}

export function FormatStep({ project, imposition }: FormatStepProps) {
  const { settings, patchSettings } = project;
  const selectedVariant = CUT_VARIANTS[settings.cutVariant];

  return (
    <div className="step-body">
      <div className="step-heading">
        <p className="eyebrow">Paso 1 de 4</p>
        <h2>Elige cómo quieres tu fanzine</h2>
        <p>
          Empieza por el formato. Cada tarjeta te muestra un esquema real de la hoja y una guía rápida de tres pasos.
          No te preocupes: puedes cambiarlo más adelante sin perder tus páginas.
        </p>
      </div>

      <div className="format-grid" role="group" aria-label="Formatos disponibles">
        {FORMAT_ORDER.map((format) => {
          const info = FORMAT_INFO[format];
          const selected = settings.format === format;
          const guide = cardGuide(format, project);
          return (
            <button
              key={format}
              type="button"
              className={`format-card ${selected ? 'is-selected' : ''}`}
              onClick={() => patchSettings({ format })}
              aria-pressed={selected}
            >
              <span className="format-card-art">
                <FormatArt format={format} cutVariant={settings.cutVariant} binding={settings.binding} showLegend={false} />
              </span>
              <span className="format-card-meta">
                <span className="tag tag--solid">{info.kicker}</span>
                <span className="tag tag--soft">{info.difficulty}</span>
              </span>
              <span className="format-card-title">
                <strong>{info.name}</strong>
                <span className={`format-radio ${selected ? 'is-selected' : ''}`} aria-hidden="true">
                  {selected && <Check size={14} />}
                </span>
              </span>
              <span className="format-card-copy">{info.summary}</span>
              <span className="format-card-guide">
                <span className="format-card-guide-title">{guide.label}</span>
                <span className="mini-steps">
                  {guide.steps.map((line, index) => (
                    <span className="mini-step" key={line}>
                      <span className="mini-step-number">{index + 1}</span>
                      {line}
                    </span>
                  ))}
                </span>
              </span>
              <span className={`format-card-cta ${selected ? 'is-selected' : ''}`}>
                {selected ? 'Formato elegido' : 'Elegir este formato'}
              </span>
            </button>
          );
        })}
      </div>

      <section className="selected-format-panel" aria-live="polite">
        {settings.format === 'classic' && (
          <div className="format-detail-grid">
            <div>
              <p className="eyebrow eyebrow--tight">Tu elección</p>
              <h3>Fanzine clásico: una hoja, un corte, ocho caras</h3>
              <p>
                Es el formato de toda la vida. La fila de arriba se imprime girada 180° porque, al doblar, esas
                páginas quedan del derecho. La portada va abajo a la derecha y la contraportada en el centro.
              </p>
              <ol className="step-list">
                <li><span>1</span> Imprime la hoja por una sola cara, sin escalar (100 %).</li>
                <li><span>2</span> Marca todos los dobleces, abre la hoja y corta solo la ranura roja del centro.</li>
                <li><span>3</span> Dobla a lo largo, empuja los extremos hacia dentro y aplana el libro.</li>
              </ol>
              <div className="callout callout--info">
                <strong>Dato útil:</strong> este formato es la variante «Corte central» de Cortado y plegado. Si
                quieres probar cortes en T o multicorte, elige ese formato arriba.
              </div>
            </div>
            <div className="format-detail-facts">
              <div className="fact-card">
                <span>Hojas a imprimir</span>
                <strong>1</strong>
                <small>por una sola cara</small>
              </div>
              <div className="fact-card">
                <span>Caras del fanzine</span>
                <strong>8</strong>
                <small>portada + 6 páginas + contraportada</small>
              </div>
              <div className="fact-card">
                <span>Página final</span>
                <strong>{imposition.finalPage.widthMm} × {imposition.finalPage.heightMm} mm</strong>
                <small>con el papel y margen elegidos</small>
              </div>
            </div>
          </div>
        )}

        {settings.format === 'cutfold' && (
          <div>
            <p className="eyebrow eyebrow--tight">Tu elección</p>
            <h3>Cortado y plegado: elige tu variante</h3>
            <p className="panel-lead">
              La hoja es la misma; cambia dónde cortas. Toca una variante para ver su guía y su esquema.
            </p>
            <div className="variant-grid" role="group" aria-label="Variantes de corte">
              {CUT_VARIANT_ORDER.map((variantId) => (
                <CutVariantOption
                  key={variantId}
                  variant={CUT_VARIANTS[variantId]}
                  selected={settings.cutVariant === variantId}
                  onSelect={() => patchSettings({ cutVariant: variantId })}
                />
              ))}
            </div>
            <div className="variant-detail-grid">
              <div>
                <p className="eyebrow eyebrow--tight">{selectedVariant.tagline}</p>
                <h4>{selectedVariant.name}</h4>
                <p>{selectedVariant.description}</p>
              </div>
              <div>
                <ol className="step-list step-list--compact">
                  {selectedVariant.steps.map((line, index) => (
                    <li key={line}><span>{index + 1}</span> {line}</li>
                  ))}
                </ol>
                <div className="callout callout--tip">
                  <strong>Consejo:</strong> {selectedVariant.tip}
                </div>
              </div>
            </div>
          </div>
        )}

        {settings.format === 'minibook' && (
          <div>
            <p className="eyebrow eyebrow--tight">Tu elección</p>
            <h3>Minilibro: más páginas, doble cara y encuadernación</h3>
            <p className="panel-lead">
              Cada hoja se imprime por sus dos caras y, al doblarla, se convierte en 4 páginas. Elige cuántas hojas
              y cómo quieres unirlas.
            </p>

            <div className="minibook-config">
              <div className="minibook-controls">
                <LeafCountField project={project} />

                <fieldset className="field-block field-block--plain">
                  <legend className="field-label">Encuadernación</legend>
                  <div className="binding-grid">
                    {BINDING_OPTIONS.map((option) => {
                      const selected = settings.binding === option.id;
                      return (
                        <label key={option.id} className={`choice-card ${selected ? 'is-selected' : ''}`}>
                          <input
                            type="radio"
                            name="binding"
                            value={option.id}
                            checked={selected}
                            onChange={() => patchSettings({ binding: option.id })}
                          />
                          <span className="choice-radio" aria-hidden="true" />
                          <span className="choice-copy">
                            <strong>{option.name}</strong>
                            <span>{option.description}</span>
                            <small>{BINDINGS[option.id].detail}</small>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset className="field-block field-block--plain">
                  <legend className="field-label">
                    Papel a usar{' '}
                    <InfoTip label="Por qué importa el papel">
                      El grosor del papel cambia cuánto se corre el interior del cuadernillo (el creep) y también
                      cuánto cuesta doblarlo.
                    </InfoTip>
                  </legend>
                  <div className="stock-grid">
                    {STOCK_ORDER.map((stockId) => {
                      const stock = PAPER_STOCKS[stockId];
                      const selected = settings.stock === stockId;
                      return (
                        <label key={stockId} className={`stock-option ${selected ? 'is-selected' : ''}`}>
                          <input
                            type="radio"
                            name="stock"
                            value={stockId}
                            checked={selected}
                            onChange={() => patchSettings({ stock: stockId })}
                          />
                          <span className="stock-radio" aria-hidden="true" />
                          <span>
                            <strong>{stock.shortLabel}</strong>
                            <small>{stock.caliperMm.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} mm por hoja</small>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <p className="field-help">{PAPER_STOCKS[settings.stock].description}</p>
                </fieldset>

                <div className="minibook-guide">
                  <h4>Guía de armado</h4>
                  <ol className="step-list step-list--compact">
                    <li><span>1</span> Imprime todas las caras a doble cara, girando por el <Jargon term="borde corto" definition="Es el lado más corto de la hoja. Al imprimir a doble cara, la impresora gira la hoja por ese lado para que las páginas no queden al revés.">borde corto</Jargon>.</li>
                    <li><span>2</span> Dobla cada hoja por la mitad, con las páginas hacia fuera.</li>
                    {settings.binding === 'saddle' ? (
                      <li><span>3</span> Anida todas las hojas en orden (la 1 por fuera) y grapa dos veces por el lomo.</li>
                    ) : (
                      <li><span>3</span> Cose cada cuadernillo por el lomo y apílalos en orden: 1, 2, 3…</li>
                    )}
                  </ol>
                </div>
              </div>

              <div className="minibook-creep">
                {imposition.creep && (
                  <CreepPanel
                    creep={imposition.creep}
                    leaves={settings.leaves}
                    binding={settings.binding}
                    stock={settings.stock}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
