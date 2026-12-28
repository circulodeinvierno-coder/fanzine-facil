interface BrandProps {
  onClick?: () => void;
  compact?: boolean;
}

export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="brand-mark">
      <rect width="64" height="64" rx="15" fill="#0a0a0a" />
      <path d="M14 18h36v32H14z" fill="#f2f0e9" />
      <path d="M14 34h18v16H14z" fill="#ff4fa3" />
      <path d="M32 18h18v16H32z" fill="#2f3bff" />
      <path d="M23 18v32M41 18v32M14 34h36" stroke="#0a0a0a" strokeWidth="2" strokeDasharray="4 3" fill="none" />
      <circle cx="49" cy="49" r="9" fill="#c8ff2e" stroke="#0a0a0a" strokeWidth="2.5" />
      <path d="M45 49l3 3 5-6" fill="none" stroke="#0a0a0a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Brand({ onClick, compact = false }: BrandProps) {
  const content = (
    <>
      <BrandMark size={compact ? 32 : 38} />
      <span className="brand-text">
        <span className="brand-name">Fanzine Fácil</span>
        {!compact && <span className="brand-tagline">de la idea al papel</span>}
      </span>
    </>
  );

  if (onClick) {
    return (
      <button type="button" className="brand brand--button" onClick={onClick} aria-label="Fanzine Fácil, volver al inicio">
        {content}
      </button>
    );
  }
  return <div className="brand">{content}</div>;
}
