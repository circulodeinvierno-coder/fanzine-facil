import { ArrowRight, Lock } from 'lucide-react';
import { Brand } from './Brand';

interface HeaderProps {
  mode: 'landing' | 'wizard';
  onHome: () => void;
  onStart?: () => void;
}

export function Header({ mode, onHome, onStart }: HeaderProps) {
  return (
    <header className={`site-header ${mode === 'wizard' ? 'site-header--wizard' : ''}`}>
      <div className="site-header-inner">
        <Brand onClick={onHome} compact={mode === 'wizard'} />
        {mode === 'landing' ? (
          <>
            <nav className="landing-nav" aria-label="Secciones">
              <a href="#formatos">Formatos</a>
              <a href="#como-funciona">Cómo funciona</a>
              <a href="#preguntas">Preguntas</a>
            </nav>
            <button type="button" className="btn btn-primary btn-small header-cta" onClick={onStart}>
              Crear mi fanzine <ArrowRight size={16} aria-hidden="true" />
            </button>
          </>
        ) : (
          <span className="privacy-pill">
            <Lock size={14} aria-hidden="true" /> Tus archivos se quedan en este navegador
          </span>
        )}
      </div>
    </header>
  );
}
