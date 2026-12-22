import { Check } from 'lucide-react';

export type WizardStep = 1 | 2 | 3 | 4;

const STEPS: Array<{ id: WizardStep; label: string; short: string }> = [
  { id: 1, label: 'Formato', short: 'Formato' },
  { id: 2, label: 'Papel y ajustes', short: 'Papel' },
  { id: 3, label: 'Contenido', short: 'Páginas' },
  { id: 4, label: 'Revisar y descargar', short: 'Revisar' },
];

interface WizardStepperProps {
  current: WizardStep;
  onSelect: (step: WizardStep) => void;
}

export function WizardStepper({ current, onSelect }: WizardStepperProps) {
  return (
    <nav className="wizard-stepper-wrap" aria-label="Pasos para crear tu fanzine">
      <ol className="wizard-stepper">
        {STEPS.map((step) => {
          const state = step.id === current ? 'current' : step.id < current ? 'done' : 'todo';
          return (
            <li key={step.id} className={`wizard-step wizard-step--${state}`}>
              <button
                type="button"
                className="wizard-step-button"
                onClick={() => onSelect(step.id)}
                aria-current={state === 'current' ? 'step' : undefined}
                aria-label={`Paso ${step.id} de 4: ${step.label}${state === 'done' ? ' (completado)' : ''}`}
              >
                <span className="wizard-step-number" aria-hidden="true">
                  {state === 'done' ? <Check size={15} /> : step.id}
                </span>
                <span className="wizard-step-label">
                  <small>Paso {step.id}</small>
                  <strong>{step.label}</strong>
                </span>
              </button>
              {step.id < STEPS.length && <span className="wizard-step-line" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
      <p className="wizard-stepper-summary" aria-hidden="true">
        {STEPS.map((step) => step.short).join(' · ')}
      </p>
    </nav>
  );
}
