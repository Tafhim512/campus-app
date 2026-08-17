'use client';
import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';
import { initials, colorFor } from '@/lib/format';

// ─────────────────────────── Toast ───────────────────────────
const ToastCtx = createContext(() => {});
export function useToast() {
  return useContext(ToastCtx);
}
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((msg, kind = 'ok') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toast-wrap">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            {t.kind === 'ok' && <CheckCircle2 size={16} />}
            {t.kind === 'err' && <AlertTriangle size={16} />}
            {t.kind === 'info' && <Info size={16} />}
            <span>{t.msg}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ─────────────────────────── Avatar ───────────────────────────
export function Avatar({ src, name, size = 40, ring = false, className = '' }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.38) };
  if (src) {
    return (
      <img
        src={src}
        alt={name || ''}
        className={`avatar ${ring ? 'av-ring' : ''} ${className}`}
        style={style}
        loading="lazy"
      />
    );
  }
  return (
    <div
      className={`avatar ${ring ? 'av-ring' : ''} ${className}`}
      style={{ ...style, background: colorFor(name || '?') }}
    >
      {initials(name || '?')}
    </div>
  );
}

// ─────────────────────────── Sheet / Modal ───────────────────────────
export function Sheet({ open, onClose, title, children, max }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    if (open) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="overlay" onMouseDown={onClose}>
      <div
        className="sheet"
        style={max ? { maxWidth: max } : undefined}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="sheet-head">
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
          <b className="h2">{title}</b>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

// ─────────────────────────── Spinner / Skeleton ───────────────────────────
export function Spinner({ size = 24 }) {
  return (
    <span
      className="spin"
      style={{
        width: size,
        height: size,
        border: '3px solid var(--border-strong)',
        borderTopColor: 'var(--accent)',
        borderRadius: '50%',
        display: 'inline-block',
      }}
    />
  );
}

export function Skeleton({ h = 12, w = '100%', r = 8, style = {} }) {
  return <div className="skeleton" style={{ height: h, width: w, borderRadius: r, ...style }} />;
}

export function SkPost() {
  return (
    <div className="card card-pad sk-card">
      <div className="row gap-3" style={{ marginBottom: 12 }}>
        <Skeleton w={40} h={40} r={999} />
        <div className="flex-1">
          <Skeleton w="40%" />
          <Skeleton w="25%" style={{ marginTop: 6 }} />
        </div>
      </div>
      <Skeleton w="80%" />
      <Skeleton w="100%" style={{ marginTop: 6 }} />
      <Skeleton w="60%" style={{ marginTop: 6 }} />
    </div>
  );
}

// ─────────────────────────── Empty state ───────────────────────────
export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="empty">
      {Icon && (
        <div className="em-ic">
          <Icon size={26} />
        </div>
      )}
      <b>{title}</b>
      {text && <span className="meta" style={{ maxWidth: 320 }}>{text}</span>}
      {action}
    </div>
  );
}

// ─────────────────────────── Faculty rating bars ───────────────────────────
export function RatingBars({ stats, dims }) {
  return (
    <div>
      {dims.map((d) => (
        <div className="rating-row" key={d.key}>
          <span className="lbl">{d.label}</span>
          <div className="rating-bar">
            <div className="rating-fill" style={{ width: `${(stats[d.key] || 0) * 20}%` }} />
          </div>
          <span className="rating-val">{(stats[d.key] || 0).toFixed(1)}</span>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────── Verified badge ───────────────────────────
export function Verified({ status }) {
  if (status === 'verified') {
    return <span className="pill pill-ok" title="Verified against an official source">✓ Verified</span>;
  }
  if (status === 'needs-verification') {
    return <span className="pill pill-muted" title="Research-derived — not yet confirmed">Not verified</span>;
  }
  return <span className="pill pill-muted">{status}</span>;
}
