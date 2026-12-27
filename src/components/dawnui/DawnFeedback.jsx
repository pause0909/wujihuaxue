/**
 * DawnUI Progress, Quiz Feedback, Sheets, Toasts & Loaders — React Port
 * Components:
 *  - Odometer (DawnUI id: odometer, Set 04 / Collection 01)
 *  - ChapterBar (DawnUI id: chapter-bar, Set 17 / Collection 11)
 *  - StepProgress (DawnUI id: step-progress, Set 05 / Collection 02)
 *  - QuizOption (DawnUI id: radio-hop + field-check + chip-select, Set 05 & Set 08)
 *  - BottomSheet (DawnUI id: bottom-sheet, Set 08 & Set 10)
 *  - ToastStack (DawnUI id: toast-stack, Set 05 / Collection 02)
 *  - OrbitDots (DawnUI id: orbit-dots, Set 05 / Collection 02)
 *  - SkeletonLoad (DawnUI id: skeleton-load, Set 05 / Collection 02)
 *
 * Source: https://dawnui.csuyincs.dpdns.org/
 * Required Notice: Copyright 2026 清晨方白晓 (Fang Baixiao in the morning)
 * License: PolyForm Noncommercial License 1.0.0
 */

import { useEffect, useState } from 'react';
import { Bell, Check, X } from 'lucide-react';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * DawnUI Odometer (Set 04: odometer):
 * Mechanical rolling digit columns (`transition: transform .68s cubic-bezier(.3, 1.4, .5, 1)`).
 */
export function Odometer({ value = 0, suffix = '', className = '' }) {
  const num = Number.isFinite(Number(value)) ? Math.max(0, Math.round(Number(value))) : 0;
  const chars = String(num).split('');

  return (
    <span className={`dawn-odometer ${className}`} aria-label={`${num}${suffix}`}>
      {chars.map((ch, idx) => {
        const d = Number(ch);
        return (
          <span key={idx} className="dawn-odo-col" aria-hidden="true">
            <span
              className="dawn-odo-strip"
              style={{ transform: `translateY(${-d * 10}%)` }}
            >
              {DIGITS.map((dg) => (
                <span key={dg}>{dg}</span>
              ))}
            </span>
          </span>
        );
      })}
      {suffix && <span aria-hidden="true">{suffix}</span>}
    </span>
  );
}

/**
 * DawnUI Chapter Bar (Set 17: chapter-bar):
 * Segmented progress bar across chapters or questions; hovering a segment thickens it
 * and floats a tooltip with that segment's label and percentage.
 */
export function ChapterBar({ segments = [], onSelectSegment, className = '' }) {
  const [hoverIdx, setHoverIdx] = useState(-1);
  const activeSeg = hoverIdx >= 0 ? segments[hoverIdx] : null;
  const tipLeft =
    hoverIdx >= 0 && segments.length > 0
      ? ((hoverIdx + 0.5) / segments.length) * 100
      : 50;

  return (
    <div
      className={`dawn-chapbar ${className}`}
      onMouseLeave={() => setHoverIdx(-1)}
    >
      <div
        className="dawn-chapbar-tip"
        style={{
          left: `${Math.min(88, Math.max(12, tipLeft))}%`,
          opacity: activeSeg ? 1 : 0,
        }}
        aria-hidden={!activeSeg}
      >
        {activeSeg ? `${activeSeg.label} · ${Math.round((activeSeg.ratio || 0) * 100)}%` : ''}
      </div>

      <div className="dawn-chapbar-segs" role="group" aria-label="分章节掌握进度条">
        {segments.map((seg, i) => {
          const pct = Math.max(0, Math.min(100, (seg.ratio || 0) * 100));
          return (
            <button
              key={seg.id || i}
              type="button"
              className={`dawn-chapbar-seg ${hoverIdx === i ? 'is-hover' : ''}`}
              aria-label={`${seg.label}，进度 ${Math.round(pct)}%`}
              onMouseEnter={() => setHoverIdx(i)}
              onFocus={() => setHoverIdx(i)}
              onBlur={() => setHoverIdx(-1)}
              onClick={() => onSelectSegment?.(seg, i)}
            >
              <span className="dawn-chapbar-fill" style={{ width: `${pct}%` }} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * DawnUI Step Progress (Set 05: step-progress):
 * Connected step dots with animated progress line, active pulse, and spring-pop checkmarks.
 * statuses: array of 'pending' | 'current' | 'done' | 'wrong'
 */
export function StepProgress({ statuses = [], className = '' }) {
  if (!statuses.length) return null;
  const completedCount = statuses.filter((s) => s === 'done' || s === 'wrong').length;
  const linePct =
    statuses.length > 1
      ? (Math.min(completedCount, statuses.length - 1) / (statuses.length - 1)) * 100
      : completedCount > 0
        ? 100
        : 0;

  return (
    <div className={`dawn-steps ${className}`} aria-label={`步骤进度 ${completedCount}/${statuses.length}`}>
      <i className="dawn-steps-line" aria-hidden="true">
        <b style={{ width: `${linePct}%` }} />
      </i>
      {statuses.map((st, idx) => (
        <span
          key={idx}
          className={`dawn-step-dot ${
            st === 'done'
              ? 'is-done'
              : st === 'wrong'
                ? 'is-wrong'
                : st === 'current'
                  ? 'is-cur'
                  : ''
          }`}
        >
          {st === 'done' ? (
            <Check size={12} strokeWidth={3} />
          ) : st === 'wrong' ? (
            <X size={12} strokeWidth={3} />
          ) : (
            <span>{idx + 1}</span>
          )}
        </span>
      ))}
    </div>
  );
}

/**
 * DawnUI Quiz Option (RadioHop + FieldCheck + ChipSelect):
 * Tactile choice button locked to green correct (animated stroke draw + bounce + glow)
 * or red wrong (DawnUI e8shake + red X) once answered.
 */
export function QuizOption({
  letter,
  children,
  state = 'idle', // 'idle' | 'selected' | 'correct' | 'wrong' | 'dim'
  animateBounce = false,
  disabled = false,
  onClick,
  className = '',
}) {
  const cls = [
    'dawn-qopt',
    state === 'selected' ? 'is-picked-multi' : '',
    state === 'correct' ? 'is-correct' : '',
    state === 'correct' && animateBounce ? 'is-bounce' : '',
    state === 'wrong' ? 'is-wrong' : '',
    state === 'dim' ? 'is-dim' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type="button" className={cls} disabled={disabled} onClick={onClick}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 11, minWidth: 0, flex: 1 }}>
        {letter !== undefined && letter !== null && (
          <span className="dawn-qopt-radio" aria-hidden="true">
            {letter}
          </span>
        )}
        <span style={{ minWidth: 0, lineHeight: 1.6 }}>{children}</span>
      </span>

      {state === 'correct' && (
        <span className="dawn-qopt-mark" aria-hidden="true">
          <svg
            className="dawn-check-draw"
            viewBox="0 0 24 24"
            width="15"
            height="15"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12.5L9.5 17L19 7.5" pathLength="1" />
          </svg>
        </span>
      )}

      {state === 'wrong' && (
        <span className="dawn-qopt-mark" aria-hidden="true">
          <X size={14} strokeWidth={3} />
        </span>
      )}
    </button>
  );
}

/**
 * DawnUI Bottom Sheet (Set 08 & Set 10):
 * Elastic spring drawer (bottom sheet on mobile, right sheet on desktop), Esc-dismissible.
 */
export function BottomSheet({ open = false, title = '', onClose, children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <>
      <div
        className={`dawn-sheet-backdrop ${open ? 'is-open' : ''}`}
        onClick={onClose}
        aria-hidden={!open}
      />
      <aside
        className={`dawn-sheet-panel ${open ? 'is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title || '弹层面板'}
        aria-hidden={!open}
      >
        <div className="dawn-sheet-handle" aria-hidden="true" />
        <div className="dawn-sheet-head">
          <h2>{title}</h2>
          <button
            type="button"
            className="dawn-key is-ghost is-sm"
            style={{ marginBottom: 0 }}
            onClick={onClose}
            aria-label="关闭"
          >
            <X size={15} strokeWidth={2.2} />
            <span>关闭</span>
          </button>
        </div>
        <div className="dawn-sheet-body">{children}</div>
      </aside>
    </>
  );
}

/**
 * DawnUI Toast Stack (Set 05: toast-stack):
 * New toasts drop in from top and push older toasts behind with spring depth scaling.
 */
export function ToastStack({ toasts = [] }) {
  if (!toasts.length) return null;
  return (
    <div className="dawn-toast-stack" role="status" aria-live="polite">
      {toasts.slice(0, 3).map((t, i) => (
        <div
          key={t.id}
          className={`dawn-toast-item ${t.tone === 'ok' ? 'is-ok' : t.tone === 'err' ? 'is-err' : ''}`}
          style={{
            transform: `translateY(${i * 10}px) scale(${1 - i * 0.06})`,
            opacity: i > 2 ? 0 : 1 - i * 0.28,
            zIndex: 10 - i,
          }}
        >
          <span className="dawn-toast-badge" aria-hidden="true">
            {t.tone === 'ok' ? (
              <Check size={14} strokeWidth={2.6} />
            ) : t.tone === 'err' ? (
              <X size={14} strokeWidth={2.6} />
            ) : (
              <Bell size={13} strokeWidth={2.2} />
            )}
          </span>
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * DawnUI Orbit Dots (Set 05: orbit-dots):
 * Three satellites orbiting a pulsing core — ideal atomic-orbital loading indicator.
 */
export function OrbitDots({ size = 56, label = '正在加载…' }) {
  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
      <svg
        className="dawn-orbit"
        viewBox="0 0 100 100"
        width={size}
        height={size}
        role="img"
        aria-label={label}
      >
        <circle cx="50" cy="50" r="16" className="o" />
        <circle cx="50" cy="50" r="30" className="o" />
        <circle cx="50" cy="50" r="44" className="o" />
        <circle cx="50" cy="50" r="6" className="core" />
        <g style={{ animationDuration: '1.4s' }}>
          <circle cx="50" cy="34" r="3.6" fill="#f8fafc" />
        </g>
        <g style={{ animationDuration: '2.4s', animationDirection: 'reverse' }}>
          <circle cx="50" cy="20" r="4.4" fill="var(--dawn-accent)" />
        </g>
        <g style={{ animationDuration: '3.6s' }}>
          <circle cx="50" cy="6" r="3.2" fill="var(--dawn-accent-2)" />
        </g>
      </svg>
      {label && <span style={{ fontSize: 13, color: 'var(--dawn-dim)' }}>{label}</span>}
    </div>
  );
}

/**
 * DawnUI Skeleton Load (Set 05: skeleton-load):
 * Shimmering placeholder card while heavy 3D/WebGL resources initialize.
 */
export function SkeletonLoad({ lines = 3 }) {
  return (
    <div className="dawn-skeleton" aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="dawn-skel-bar"
          style={{ width: `${i === 0 ? 58 : i === lines - 1 ? 74 : 92}%` }}
        />
      ))}
    </div>
  );
}
