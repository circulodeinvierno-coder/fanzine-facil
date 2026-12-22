import { CircleCheck, OctagonAlert, TriangleAlert } from 'lucide-react';
import type { Binding, CreepAssessment, PaperStockId } from '../domain/types';
import { assessCreep, creepLevelLabel } from '../domain/creep';
import { BINDINGS, PAPER_STOCKS } from '../domain/formats';
import { InfoTip, Jargon } from './Tooltip';

interface CreepPanelProps {
  creep: CreepAssessment;
  leaves: number;
  binding: Binding;
  stock: PaperStockId;
}

function formatNumber(value: number): string {
  return value.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function CreepPanel({ creep, leaves, binding, stock }: CreepPanelProps) {
  const { level, maxCreepMm, warnFromSheets, dangerFromSheets, caliperMm, signatures } = creep;
  const scaleMax = Math.max(2, Math.ceil((maxCreepMm + 0.2) / 0.5) * 0.5);
  const markerPercent = Math.min(100, (maxCreepMm / scaleMax) * 100);
  const warnPercent = (creep.warnThresholdMm / scaleMax) * 100;
  const dangerPercent = (creep.dangerThresholdMm / scaleMax) * 100;

  const sewnAlternative = binding === 'saddle' ? assessCreep('minibook', leaves, 'sewn', stock) : null;
  const ordinaryAlternative =
    binding === 'sewn' && stock !== 'ordinary' ? assessCreep('minibook', leaves, 'sewn', 'ordinary') : null;

  let recommendation: string;
  if (level === 'ok') {
    recommendation =
      binding === 'sewn'
        ? `Cada cuadernillo tiene 4 hojas como máximo, así que el desplazamiento se reinicia en cada uno. Va perfecto con ${PAPER_STOCKS[stock].shortLabel}.`
        : `Con ${leaves} ${leaves === 1 ? 'hoja' : 'hojas'} y papel de ${PAPER_STOCKS[stock].shortLabel}, el interior casi no se corre. No necesitas hacer nada más.`;
  } else if (binding === 'saddle' && sewnAlternative && sewnAlternative.maxCreepMm < maxCreepMm) {
    const lower = sewnAlternative.level === 'ok' ? 'y el aviso desaparece' : 'y el aviso baja de nivel';
    recommendation = `Cambia a Cosido: repartimos las hojas en cuadernillos de 4 y el desplazamiento baja de ${formatNumber(maxCreepMm)} mm a ${formatNumber(sewnAlternative.maxCreepMm)} mm. ${lower[0]!.toUpperCase()}${lower.slice(1)}.`;
  } else if (binding === 'sewn' && ordinaryAlternative && ordinaryAlternative.maxCreepMm < maxCreepMm) {
    recommendation = `Prueba con papel común de 80 g/m²: con cuadernillos de 4 hojas el desplazamiento baja a ${formatNumber(ordinaryAlternative.maxCreepMm)} mm. También puedes dejar 4–5 mm libres cerca del lomo en las páginas centrales.`;
  } else {
    recommendation =
      'Deja 4–5 mm libres cerca del lomo en las páginas centrales y evita poner texto importante en ese borde. Si puedes, imprime una prueba con pocas hojas antes de la tirada final.';
  }

  const title =
    binding === 'sewn' && signatures.length > 1
      ? `${signatures.length} cuadernillos · ${BINDINGS[binding].shortName.toLowerCase()}`
      : BINDINGS[binding].name;

  return (
    <div className={`creep-panel creep-panel--${level}`} aria-live="polite">
      <div className="creep-head">
        <div>
          <span className="eyebrow eyebrow--tight">Aviso automático</span>
          <h4>
            <Jargon term="Creep" definition="Cuánto se corre hacia afuera la parte interior del cuadernillo por el grosor del papel.">
              Creep
            </Jargon>{' '}
            en tu minilibro
          </h4>
        </div>
        <span className={`creep-badge creep-badge--${level}`}>
          {level === 'ok' && <CircleCheck size={15} aria-hidden="true" />}
          {level === 'warn' && <TriangleAlert size={15} aria-hidden="true" />}
          {level === 'danger' && <OctagonAlert size={15} aria-hidden="true" />}
          {creepLevelLabel(level)}
        </span>
      </div>

      <div className="creep-metrics">
        <div className="creep-metric">
          <span className="creep-metric-label">Desplazamiento máximo estimado</span>
          <strong className="creep-metric-value">{formatNumber(maxCreepMm)} mm</strong>
        </div>
        <div className="creep-metric creep-metric--small">
          <span className="creep-metric-label">Grosor por hoja</span>
          <strong>{formatNumber(caliperMm)} mm</strong>
        </div>
        <div className="creep-metric creep-metric--small">
          <span className="creep-metric-label">Encuadernación</span>
          <strong>{title}</strong>
        </div>
      </div>

      <div
        className="creep-gauge"
        role="img"
        aria-label={`Desplazamiento de ${formatNumber(maxCreepMm)} milímetros. Aviso desde ${formatNumber(creep.warnThresholdMm)} milímetros y alerta fuerte desde ${formatNumber(creep.dangerThresholdMm)} milímetros.`}
      >
        <div className="creep-gauge-track">
          <div className="creep-gauge-zone creep-gauge-zone--ok" style={{ width: `${warnPercent}%` }} />
          <div className="creep-gauge-zone creep-gauge-zone--warn" style={{ width: `${Math.max(0, dangerPercent - warnPercent)}%` }} />
          <div className="creep-gauge-zone creep-gauge-zone--danger" style={{ width: `${Math.max(0, 100 - dangerPercent)}%` }} />
          <span className="creep-gauge-threshold" style={{ left: `${warnPercent}%` }} data-label={`aviso ${formatNumber(creep.warnThresholdMm)}`} />
          <span className="creep-gauge-threshold" style={{ left: `${dangerPercent}%` }} data-label={`fuerte ${formatNumber(creep.dangerThresholdMm)}`} />
          <span className={`creep-gauge-marker creep-gauge-marker--${level}`} style={{ left: `${markerPercent}%` }}>
            <span>{formatNumber(maxCreepMm)} mm</span>
          </span>
        </div>
      </div>

      <p className="creep-copy">
        {level === 'ok' && 'El interior del cuadernillo se corre muy poco: no vas a notar diferencias en el margen.'}
        {level === 'warn' && 'El interior del cuadernillo se corre hacia afuera. El margen del lomo puede quedar desigual y comerse un poco de texto o dibujo.'}
        {level === 'danger' && 'El interior del cuadernillo se corre bastante. Si no lo compensas, el margen del lomo puede quedar muy desigual o cortar contenido.'}
      </p>

      <div className="creep-tip">
        <strong>Qué hacer:</strong> {recommendation}
      </div>

      <p className="creep-footnote">
        Con papel de {PAPER_STOCKS[stock].shortLabel}, el aviso aparece desde {warnFromSheets} {warnFromSheets === 1 ? 'hoja' : 'hojas'} por cuadernillo
        y la alerta fuerte desde {dangerFromSheets}.{' '}
        <InfoTip label="Cómo se calcula el creep">
          La hoja más externa de un cuadernillo no se mueve. Cada hoja hacia dentro suma el grosor del papel. El máximo es
          (hojas del cuadernillo − 1) × grosor. En el cosido, cada cuadernillo de 4 hojas reinicia la cuenta.
        </InfoTip>
      </p>
    </div>
  );
}
