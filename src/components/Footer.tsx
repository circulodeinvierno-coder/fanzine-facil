import { BrandMark } from './Brand';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-brand">
          <BrandMark size={34} />
          <div>
            <strong>Fanzine Fácil</strong>
            <p>Hecho para makers, docentes y curiosos. Sin cuentas, sin costos de servidor y sin que tus archivos salgan de tu navegador.</p>
          </div>
        </div>
        <p className="footer-meta">
          Proyecto de código abierto · React + TypeScript + Vite · PDFs con pdf-lib y PDF.js
        </p>
      </div>
    </footer>
  );
}
