import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Info,
  TriangleAlert,
  X,
} from 'lucide-react';
import type { FormatId } from './domain/types';
import { analyzeProject } from './domain/analysis';
import { impose } from './domain/imposition';
import { exportZinePdf } from './engine/pdfExport';
import { useZineProject } from './state/useZineProject';
import { Landing } from './components/Landing';
import { Header } from './components/Header';
import { WizardStepper, type WizardStep } from './components/WizardStepper';
import { FormatStep } from './components/FormatStep';
import { PaperStep } from './components/PaperStep';
import { ContentStep } from './components/ContentStep';
import { ReviewStep, type ExportUiState } from './components/ReviewStep';
import { ConfirmDialog } from './components/ConfirmDialog';

type ToastTone = 'info' | 'success' | 'error';
interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

const IDLE_EXPORT: ExportUiState = { status: 'idle', progress: null, error: null, result: null };

const NEXT_LABEL: Record<1 | 2 | 3, string> = {
  1: 'Siguiente: papel y ajustes',
  2: 'Siguiente: subir páginas',
  3: 'Siguiente: revisar y descargar',
};

export default function App() {
  const project = useZineProject();
  const { settings, faces, assets, pdfSources } = project;
  const [view, setView] = useState<'landing' | 'wizard'>('landing');
  const [step, setStep] = useState<WizardStep>(1);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [exportState, setExportState] = useState<ExportUiState>(IDLE_EXPORT);
  const toastId = useRef(0);
  const exportingRef = useRef(false);

  const imposition = useMemo(() => impose(settings), [settings]);
  const analysis = useMemo(
    () => analyzeProject(settings, faces, assets),
    [settings, faces, assets],
  );

  const notify = useCallback((message: string, tone: ToastTone = 'info') => {
    toastId.current += 1;
    setToast({ id: toastId.current, message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), toast.tone === 'error' ? 6000 : 3800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: view === 'wizard' ? 'smooth' : 'auto' });
  }, [view, step]);

  // Si el proyecto cambia después de exportar, el aviso de éxito ya no aplica.
  useEffect(() => {
    setExportState((previous) =>
      previous.status === 'success' || previous.status === 'error' ? IDLE_EXPORT : previous,
    );
  }, [settings, faces, assets]);

  useEffect(() => {
    if (view !== 'wizard' || assets.length === 0) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [view, assets.length]);

  const startWizard = (format?: FormatId) => {
    if (format) {
      project.patchSettings({ format });
    }
    setStep(1);
    setView('wizard');
  };

  const goHome = () => {
    if (assets.length > 0) {
      setConfirmLeave(true);
      return;
    }
    setView('landing');
  };

  const handleBrandHome = () => {
    if (view === 'landing') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    goHome();
  };

  const goToStep = (next: WizardStep) => {
    if (exportingRef.current) return;
    setStep(next);
  };

  const goBack = () => {
    if (exportingRef.current) return;
    if (step === 1) {
      goHome();
      return;
    }
    setStep((step - 1) as WizardStep);
  };

  const goNext = () => {
    if (exportingRef.current) return;
    if (step < 4) setStep((step + 1) as WizardStep);
  };

  const handleExport = async () => {
    if (exportingRef.current) return;
    if (analysis.filledFaces === 0) {
      notify('Agrega al menos una página con contenido antes de descargar.', 'error');
      return;
    }

    exportingRef.current = true;
    setExportState({
      status: 'exporting',
      progress: { label: 'Preparando', detail: 'Revisando páginas y archivos…', percent: 2 },
      error: null,
      result: null,
    });

    try {
      const { blob, fileName, pageCount } = await exportZinePdf({
        settings,
        faces,
        assets,
        pdfSources,
        imposition,
        onProgress: (progress) =>
          setExportState((previous) => ({
            ...previous,
            status: 'exporting',
            progress,
          })),
      });

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      anchor.rel = 'noopener';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 15000);

      setExportState({
        status: 'success',
        progress: { label: 'Listo', detail: 'PDF descargado.', percent: 100 },
        error: null,
        result: { fileName, pageCount, bytes: blob.size },
      });
      notify(`PDF listo: ${fileName}`, 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Ocurrió un error inesperado al generar el PDF.';
      setExportState({ status: 'error', progress: null, error: message, result: null });
      notify('No se pudo generar el PDF. Revisa el detalle en el panel de descarga.', 'error');
    } finally {
      exportingRef.current = false;
    }
  };

  const exportBusy = exportState.status === 'exporting';

  return (
    <>
      {view === 'landing' ? (
        <Landing onHome={handleBrandHome} onStart={startWizard} />
      ) : (
        <div className="wizard-view">
          <Header mode="wizard" onHome={handleBrandHome} />
          <main className="wizard-main" id="contenido">
            <div className="wizard-shell">
              <WizardStepper current={step} onSelect={goToStep} />

              {step === 1 && <FormatStep project={project} imposition={imposition} />}
              {step === 2 && <PaperStep project={project} imposition={imposition} />}
              {step === 3 && (
                <ContentStep
                  project={project}
                  imposition={imposition}
                  analysis={analysis}
                  notify={notify}
                />
              )}
              {step === 4 && (
                <ReviewStep
                  project={project}
                  imposition={imposition}
                  analysis={analysis}
                  exportState={exportState}
                  onExport={() => {
                    void handleExport();
                  }}
                  onGoContent={() => goToStep(3)}
                  onGoFormat={() => goToStep(1)}
                  onGoPaper={() => goToStep(2)}
                />
              )}

              <div className={`step-nav ${step === 4 ? 'step-nav--end' : ''}`}>
                {step === 4 ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => goToStep(3)}
                      disabled={exportBusy}
                    >
                      <ArrowLeft size={17} aria-hidden="true" /> Volver a Contenido
                    </button>
                    <p className="step-nav-note">
                      La descarga se hace desde el panel de la derecha.
                    </p>
                  </>
                ) : (
                  <>
                    <button type="button" className="btn btn-secondary" onClick={goBack}>
                      <ArrowLeft size={17} aria-hidden="true" /> {step === 1 ? 'Volver al inicio' : 'Atrás'}
                    </button>
                    <p className="step-nav-note">
                      {step === 1 && 'Puedes cambiar de formato cuando quieras.'}
                      {step === 2 && 'Todo se recalcula solo al cambiar el papel.'}
                      {step === 3 && 'Las caras vacías se imprimirán en blanco.'}
                    </p>
                    <button type="button" className="btn btn-primary" onClick={goNext}>
                      {NEXT_LABEL[step as 1 | 2 | 3]} <ArrowRight size={17} aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </main>
          <footer className="wizard-footer">
            <span>Fanzine Fácil</span>
            <span>Tus archivos viven solo en esta pestaña. Si la cierras, el proyecto se borra.</span>
          </footer>
        </div>
      )}

      {toast && (
        <div
          key={toast.id}
          className={`toast toast--${toast.tone}`}
          role={toast.tone === 'error' ? 'alert' : 'status'}
          aria-live={toast.tone === 'error' ? 'assertive' : 'polite'}
        >
          <span className="toast-icon" aria-hidden="true">
            {toast.tone === 'success' && <CheckCircle2 size={19} />}
            {toast.tone === 'info' && <Info size={19} />}
            {toast.tone === 'error' && <TriangleAlert size={19} />}
          </span>
          <span className="toast-message">{toast.message}</span>
          <button type="button" className="toast-close" onClick={() => setToast(null)} aria-label="Cerrar aviso">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      <ConfirmDialog
        open={confirmLeave}
        title="¿Volver al inicio?"
        confirmLabel="Sí, volver al inicio"
        cancelLabel="Seguir aquí"
        onConfirm={() => {
          setConfirmLeave(false);
          setView('landing');
        }}
        onCancel={() => setConfirmLeave(false)}
      >
        <p>
          Tus páginas siguen cargadas en esta pestaña, así que puedes retomar el proyecto cuando quieras. Si
          cierras o recargas la página, se perderán.
        </p>
      </ConfirmDialog>
    </>
  );
}
