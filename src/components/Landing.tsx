import type { CSSProperties } from 'react';
import {
  ArrowRight,
  Check,
  Download,
  Eye,
  Gauge,
  Layers,
  LayoutGrid,
  Lock,
  Scissors,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import type { FormatId } from '../domain/types';
import { CUT_VARIANT_ORDER, FORMAT_INFO } from '../domain/formats';
import { FormatArt } from './FormatArt';
import { Footer } from './Footer';
import { Header } from './Header';
import { InfoTip, Jargon } from './Tooltip';

interface LandingProps {
  onHome: () => void;
  onStart: (format?: FormatId) => void;
}

const HOW_IT_WORKS = [
  {
    number: '01',
    icon: <Layers size={22} aria-hidden="true" />,
    title: 'Elige tu formato',
    copy: 'Fanzine clásico de una hoja, una de las cuatro variantes de corte o un minilibro de hasta 36 hojas.',
  },
  {
    number: '02',
    icon: <UploadCloud size={22} aria-hidden="true" />,
    title: 'Sube tus páginas',
    copy: 'Un PDF multipágina o varias imágenes. Las repartimos en orden y las reordenas arrastrando.',
  },
  {
    number: '03',
    icon: <Download size={22} aria-hidden="true" />,
    title: 'Descarga e imprime',
    copy: 'Revisa la hoja y el recorrido de lectura. Descarga un PDF listo para casa o copistería.',
  },
];

const FEATURES = [
  {
    icon: <LayoutGrid size={22} aria-hidden="true" />,
    title: (
      <>
        <Jargon term="Imposición" definition="La forma de acomodar las páginas en la hoja para que, al doblar, queden en el orden correcto.">
          Imposición
        </Jargon>{' '}
        automática
      </>
    ),
    copy: 'Acomodamos cada página en la hoja y la giramos 180° cuando toca. Tú no tienes que averiguar qué va dónde.',
  },
  {
    icon: <Gauge size={22} aria-hidden="true" />,
    title: (
      <>
        Aviso de{' '}
        <Jargon term="Creep" definition="Cuánto se corre hacia afuera la parte interior del cuadernillo por el grosor del papel.">
          creep
        </Jargon>
      </>
    ),
    copy: 'Si tu minilibro es muy grueso, te decimos cuánto se corre el interior y cómo reducirlo antes de imprimir.',
  },
  {
    icon: <Scissors size={22} aria-hidden="true" />,
    title: 'Cortes y dobleces claros',
    copy: 'Línea roja continua para cortar, línea azul discontinua para doblar. Sin códigos ni símbolos raros.',
  },
  {
    icon: <Eye size={22} aria-hidden="true" />,
    title: 'Mira antes de imprimir',
    copy: 'Cambia entre la hoja que sale de la impresora y el recorrido en orden de lectura. Corrige ahí mismo.',
  },
];

const FAQS = [
  {
    question: '¿Necesito saber de imprenta?',
    answer:
      'No. Elegimos la orientación, las páginas que van en cada hoja y los giros por ti. Solo tienes que imprimir, cortar y doblar siguiendo las líneas.',
  },
  {
    question: '¿Se suben mis archivos a algún servidor?',
    answer:
      'No. Los PDFs y las imágenes se leen, se acomodan y se exportan dentro de tu navegador. No hay cuentas, servidores ni copias remotas.',
  },
  {
    question: '¿Puedo imprimir en casa?',
    answer:
      'Sí, con Carta o A4 y una impresora común. Elige las marcas de corte y plegado para saber por dónde cortar. Para A3 o tiradas grandes, mejor una copistería.',
  },
  {
    question: '¿Qué diferencia hay entre hoja, cara impresa y página?',
    answer:
      'Una hoja es el papel físico. Cada hoja se imprime por sus dos caras (las caras impresas) y, al doblarla por la mitad, cada cara contiene dos páginas. En el minilibro, 1 hoja = 2 caras impresas = 4 páginas.',
  },
  {
    question: '¿Qué es el creep y por qué me avisa?',
    answer:
      'Al doblar muchas hojas una dentro de otra, las de adentro se van corriendo hacia afuera por el grosor del papel. Ese desplazamiento es el creep. Te avisamos cuánto mide y cómo reducirlo (por ejemplo, cosiendo en cuadernillos de 4 hojas).',
  },
  {
    question: '¿Cuántas páginas tiene el fanzine clásico?',
    answer:
      'Ocho caras en una sola hoja: portada, seis páginas interiores y contraportada. Se imprime por una cara, se corta una ranura central y se dobla.',
  },
];

export function Landing({ onHome, onStart }: LandingProps) {
  return (
    <div className="landing">
      <Header mode="landing" onHome={onHome} onStart={() => onStart()} />

      <main>
        <section className="hero">
          <div className="hero-inner">
            <div className="hero-copy">
              <p className="eyebrow">
                <Sparkles size={15} aria-hidden="true" /> 00 // Fanzines para todo el mundo
              </p>
              <h1>
                Tu primer fanzine,
                <br />
                <span className="hero-highlight">sin misterio.</span>
              </h1>
              <p className="hero-lead">
                Sube tus páginas, elige cómo quieres doblarlo y descarga un PDF listo para imprimir.
                Nosotros hacemos las cuentas difíciles; tú pones las ideas.
              </p>
              <div className="hero-actions">
                <button type="button" className="btn btn-primary btn-large" onClick={() => onStart()}>
                  Crear mi fanzine <ArrowRight size={19} aria-hidden="true" />
                </button>
                <a href="#formatos" className="btn btn-secondary btn-large">
                  Ver los 3 formatos
                </a>
              </div>
              <ul className="hero-checks" aria-label="Ventajas">
                <li><Check size={16} aria-hidden="true" /> Sin registro</li>
                <li><Check size={16} aria-hidden="true" /> Sin subir archivos</li>
                <li><Check size={16} aria-hidden="true" /> Listo para casa o copistería</li>
              </ul>
            </div>

            <div className="hero-art" aria-hidden="true">
              <div className="hero-blob" />
              <div className="hero-paper">
                <span className="hero-tape">hecho en casa</span>
                <FormatArt format="classic" showLegend={false} />
              </div>
              <div className="hero-note hero-note--top">
                <strong>1 hoja</strong>
                <span>8 caras</span>
              </div>
              <div className="hero-note hero-note--bottom">
                <Scissors size={18} />
                <span>un corte, varias dobleces</span>
              </div>
              <div className="hero-stamp">
                <Lock size={15} />
                <strong>100% en tu navegador</strong>
              </div>
            </div>
          </div>
        </section>

        <div className="brutal-ticker" aria-hidden="true">
          <div className="brutal-ticker-track">
            {[0, 1].map((group) => (
              <span className="brutal-ticker-group" key={group}>
                <b>Fanzine Fácil</b>
                <i>✦</i>
                <span>Una hoja</span>
                <i>✦</i>
                <span>Ocho caras</span>
                <i>✦</i>
                <span>Cero imprenta</span>
                <i>✦</i>
                <span>100 % en tu navegador</span>
                <i>✦</i>
                <span>PDF listo para imprimir</span>
                <i>✦</i>
              </span>
            ))}
          </div>
        </div>

        <section className="section section--how" id="como-funciona">
          <div className="section-inner">
            <div className="section-heading">
              <p className="eyebrow">01 // Así de simple</p>
              <h2>Tres pasos y una hoja de papel</h2>
              <p>No hay cuenta que crear, ni programa que instalar, ni configuración de impresora que descifrar.</p>
            </div>
            <ol className="how-grid">
              {HOW_IT_WORKS.map((step, index) => (
                <li key={step.number} className="how-card" style={{ '--step-index': index } as CSSProperties}>
                  <span className="how-number">{step.number}</span>
                  <span className="how-icon">{step.icon}</span>
                  <h3>{step.title}</h3>
                  <p>{step.copy}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="section" id="formatos">
          <div className="section-inner">
            <div className="section-heading section-heading--split">
              <div>
                <p className="eyebrow">02 // Elige tu formato</p>
                <h2>Tres formatos, cero complicaciones</h2>
              </div>
              <p>
                Todos se imprimen en hoja horizontal y producen páginas verticales. Puedes cambiar de formato
                cuando quieras: tus páginas se conservan.
              </p>
            </div>

            <div className="landing-format-grid">
              {(['classic', 'cutfold', 'minibook'] as FormatId[]).map((format, index) => {
                const info = FORMAT_INFO[format];
                return (
                  <article key={format} className={`landing-format-card landing-format-card--${format}`}>
                    <div className="landing-format-art">
                      <span className="format-index">0{index + 1}</span>
                      <FormatArt format={format} cutVariant="center" binding="saddle" showLegend={false} />
                    </div>
                    <div className="landing-format-body">
                      <div className="format-meta">
                        <span className="tag tag--solid">{info.kicker}</span>
                        <span className="tag tag--soft">{info.difficulty}</span>
                      </div>
                      <h3>{info.name}</h3>
                      <p>{info.summary}</p>
                      {format === 'cutfold' && (
                        <div className="variant-pills" aria-label="Variantes de corte incluidas">
                          {CUT_VARIANT_ORDER.map((variant) => (
                            <span key={variant} className="mini-pill">
                              {variant === 'center' ? 'central' : variant === 'lateral' ? 'lateral' : variant === 'tcut' ? 'en T' : 'multicorte'}
                            </span>
                          ))}
                        </div>
                      )}
                      <button type="button" className="btn btn-secondary landing-format-cta" onClick={() => onStart(format)}>
                        Empezar con este formato <ArrowRight size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="section section--features">
          <div className="section-inner">
            <div className="section-heading">
              <p className="eyebrow">03 // Lo complicado, resuelto</p>
              <h2>Lo difícil lo hacemos nosotros</h2>
              <p>Las cuentas de imprenta se quedan de este lado. Tú solo ves líneas claras, vistas previas y un botón para descargar.</p>
            </div>
            <div className="feature-grid">
              {FEATURES.map((feature, index) => (
                <article key={index} className="feature-card">
                  <span className="feature-icon">{feature.icon}</span>
                  <h3>{feature.title}</h3>
                  <p>{feature.copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section section--privacy">
          <div className="section-inner">
            <div className="privacy-panel">
              <div className="privacy-icon">
                <Lock size={28} aria-hidden="true" />
              </div>
              <div className="privacy-copy">
                <p className="eyebrow eyebrow--light">04 // Privacidad sin letra chica</p>
                <h2>Tus páginas son tuyas. De verdad.</h2>
                <p>
                  Todo el procesamiento ocurre en tu navegador: leer el PDF, dibujar las imágenes, calcular las
                  hojas y armar el archivo final. No hay servidor que reciba tus archivos, no hay cuentas y no
                  hay letra chica.
                </p>
              </div>
              <ul className="privacy-list">
                <li><Check size={17} aria-hidden="true" /> Funciona sin conexión después de cargar</li>
                <li><Check size={17} aria-hidden="true" /> Sin marcas de agua ni límites de páginas</li>
                <li><Check size={17} aria-hidden="true" /> Código abierto, sin dependencias nativas</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="section" id="preguntas">
          <div className="section-inner faq-layout">
            <div className="section-heading faq-heading">
              <p className="eyebrow">05 // Dudas frecuentes</p>
              <h2>Preguntas de quienes nunca hicieron un fanzine</h2>
              <p>
                Si te queda alguna duda, escríbenos cuando abras el proyecto en GitHub. Mientras tanto, aquí están
                las respuestas cortas.
              </p>
              <InfoTip label="Más ayuda">
                Todas las palabras técnicas de la app tienen una explicación de una línea junto a ellas. Búscalas
                con el icono de información.
              </InfoTip>
            </div>
            <div className="faq-list">
              {FAQS.map((faq) => (
                <details key={faq.question} className="faq-item">
                  <summary>{faq.question}</summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="section section--final">
          <div className="section-inner">
            <div className="final-cta">
              <div>
                <p className="eyebrow">06 // Ya casi está</p>
                <h2>¿Empezamos por una hoja?</h2>
                <p>Elige un formato, sube lo que tengas y mira cómo se arma. Puedes cambiarlo todo antes de descargar.</p>
              </div>
              <button type="button" className="btn btn-primary btn-large" onClick={() => onStart()}>
                Crear mi fanzine <ArrowRight size={19} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
