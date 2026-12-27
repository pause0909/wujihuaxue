/**
 * DawnUI Controls — Buttons, Switches, Tabs & Multi-Select Chips — React Port
 * Components:
 *  - KeyPressButton (DawnUI id: key-press, Set 10 / Collection 07)
 *  - FollowButton (DawnUI id: follow-button, Set 08 / Collection 05)
 *  - HoldConfirmButton (DawnUI id: hold-to-confirm, Set 10 / Collection 07)
 *  - DownloadRingButton (DawnUI id: download-ring, Set 04 / Collection 01)
 *  - ElasticSwitch (DawnUI id: elastic-switch, Set 10 / Collection 07)
 *  - ElasticTabs (DawnUI id: elastic-tabs, Set 10 / Collection 07)
 *  - UnderlineTabs (DawnUI id: underline-tabs, Set 05 / Collection 02)
 *  - ChipSelect (DawnUI id: chip-select, Set 05 / Collection 02)
 *
 * Source: https://dawnui.csuyincs.dpdns.org/
 * Required Notice: Copyright 2026 清晨方白晓 (Fang Baixiao in the morning)
 * License: PolyForm Noncommercial License 1.0.0
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, Download, Trash2 } from 'lucide-react';
import { DawnSpring, clamp, createSpringRunner, useReducedMotion } from './spring';

const KEY_TUNES = {
  light: { k: 380, d: 28, travel: 2.5 },
  medium: { k: 300, d: 26, travel: 3.0 },
  heavy: { k: 220, d: 28, travel: 3.5 },
};

/**
 * DawnUI Key Press (Set 10: key-press):
 * Real mechanical key travel tuned light / medium / heavy with shortening wall shadow.
 */
export function KeyPressButton({
  variant = 'secondary', // 'primary' | 'secondary' | 'ghost' | 'danger'
  weight = 'medium',
  size = 'md', // 'md' | 'sm'
  className = '',
  children,
  disabled = false,
  onClick,
  type = 'button',
  ...rest
}) {
  const reduced = useReducedMotion();
  const btnRef = useRef(null);
  const stRef = useRef(null);
  const tune = KEY_TUNES[weight] || KEY_TUNES.medium;

  useEffect(() => {
    const s = new DawnSpring(0, tune.k, tune.d);
    const runner = createSpringRunner((dt) => {
      s.step(dt, reduced);
      const el = btnRef.current;
      if (el) {
        const t = clamp(s.x, 0, 1);
        const d = t * tune.travel;
        el.style.transform = reduced || d < 0.05 ? '' : `translateY(${d.toFixed(2)}px)`;
      }
      return s.rest;
    });
    stRef.current = { s, runner };
    return () => runner.stop();
  }, [reduced, tune.k, tune.d, tune.travel]);

  const pressDown = () => {
    if (disabled || !stRef.current) return;
    stRef.current.s.set(0.92);
    stRef.current.runner.wake();
  };

  const pressUp = () => {
    if (!stRef.current) return;
    stRef.current.s.set(0);
    stRef.current.runner.wake();
  };

  const cls = [
    'dawn-key',
    variant !== 'secondary' ? `is-${variant}` : '',
    size === 'sm' ? 'is-sm' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      ref={btnRef}
      type={type}
      disabled={disabled}
      className={cls}
      onPointerDown={pressDown}
      onPointerUp={pressUp}
      onPointerLeave={pressUp}
      onPointerCancel={pressUp}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') pressDown();
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') pressUp();
      }}
      onClick={onClick}
      {...rest}
    >
      {children}
    </button>
  );
}

/**
 * DawnUI Follow Button (Set 08: follow-button):
 * Plus morphs smoothly into checkmark while the pill width springs to fit the new text.
 */
export function FollowButton({
  active = false,
  offLabel = '标记为已弄懂',
  onLabel = '已吃透本节概念与公式',
  onClick,
  className = '',
}) {
  const reduced = useReducedMotion();
  const btnRef = useRef(null);

  const handleClick = (e) => {
    const el = btnRef.current;
    const w0 = el ? el.offsetWidth : 0;
    onClick?.(e);
    if (el && !reduced && el.animate) {
      requestAnimationFrame(() => {
        const w1 = el.offsetWidth;
        if (w0 && w1 && w0 !== w1) {
          el.animate([{ width: `${w0}px` }, { width: `${w1}px` }], {
            duration: 460,
            easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
          });
        }
        el.animate([{ transform: 'scale(0.94)' }, { transform: 'none' }], {
          duration: 300,
          easing: 'ease-out',
        });
      });
    }
  };

  return (
    <button
      ref={btnRef}
      type="button"
      className={`dawn-follow ${active ? 'is-on' : ''} ${className}`}
      aria-pressed={active}
      onClick={handleClick}
    >
      <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
        <path d={active ? 'M5 12.5L9.5 17M9.5 17L19 7.5' : 'M12 5L12 19M5 12L19 12'} />
      </svg>
      <span>{active ? onLabel : offLabel}</span>
    </button>
  );
}

/**
 * DawnUI Hold to Confirm (Set 10: hold-to-confirm):
 * Rising sloshing liquid fills the button on press-and-hold; drains if released early;
 * fires `onConfirm` with a firm spring pop when filled.
 */
export function HoldConfirmButton({
  label = '按住 1.2 秒清空全部本地记录',
  holdingLabel = '继续按住确认清空…',
  doneLabel = '已清空全部记录',
  holdSeconds = 1.15,
  onConfirm,
  className = '',
}) {
  const reduced = useReducedMotion();
  const btnRef = useRef(null);
  const liqRef = useRef(null);
  const topLayerRef = useRef(null);
  const [phase, setPhase] = useState('idle'); // 'idle' | 'holding' | 'done'
  const stRef = useRef(null);

  useEffect(() => {
    const lv = new DawnSpring(0, 170, 19);
    const tilt = new DawnSpring(0, 70, 2.2);
    const sq = new DawnSpring(1, 420, 12);
    let held = false;
    let goal = 0;
    let ph = 0;
    let prev = 0;
    let confirmed = false;

    const runner = createSpringRunner((dt) => {
      if (held && !confirmed) {
        goal = Math.min(1.04, goal + dt / holdSeconds);
        if (lv.x >= 0.985 || (reduced && goal >= 1)) {
          confirmed = true;
          held = false;
          sq.set(1, 4.2);
          setPhase('done');
          onConfirm?.();
          setTimeout(() => {
            confirmed = false;
            goal = 0;
            lv.set(0);
            setPhase('idle');
            runner.wake();
          }, 1300);
        }
      }

      lv.set(goal);
      lv.step(dt, reduced);
      sq.step(dt, reduced);

      const vel = (lv.x - prev) / Math.max(dt, 0.001);
      prev = lv.x;
      tilt.set(clamp(vel * 5, -6, 6));
      tilt.step(dt, reduced);
      ph += dt * 5.5;

      const btn = btnRef.current;
      const liq = liqRef.current;
      const top = topLayerRef.current;
      if (btn) {
        btn.style.transform = reduced ? '' : `scale(${sq.x.toFixed(4)})`;
      }
      if (liq && btn) {
        const w = btn.offsetWidth || 260;
        const h = btn.offsetHeight || 44;
        const y0 = h * (1 - clamp(lv.x, 0, 1.05));
        const pts = [];
        for (let i = 0; i <= 12; i++) {
          const x = (i / 12) * w;
          const u = i / 12 - 0.5;
          const ripple =
            !reduced && lv.x > 0.02 && lv.x < 0.98 ? Math.sin(ph + i * 0.8) * 2.2 : 0;
          const y = y0 + u * tilt.x * 1.6 + ripple;
          pts.push(`${x.toFixed(1)}px ${y.toFixed(1)}px`);
        }
        pts.push(`${w}px ${h}px`, `0px ${h}px`);
        const clip = `polygon(${pts.join(',')})`;
        liq.style.clipPath = clip;
        if (top) top.style.clipPath = clip;
      }

      return !held && lv.rest && sq.rest && tilt.rest;
    });

    stRef.current = {
      start() {
        if (confirmed) return;
        held = true;
        sq.set(0.96);
        setPhase('holding');
        runner.wake();
      },
      cancel() {
        if (!held) return;
        held = false;
        sq.set(1);
        if (!confirmed) {
          goal = 0;
          setPhase('idle');
        }
        runner.wake();
      },
      stop: () => runner.stop(),
    };

    return () => runner.stop();
  }, [holdSeconds, onConfirm, reduced]);

  const text = phase === 'done' ? doneLabel : phase === 'holding' ? holdingLabel : label;

  return (
    <button
      ref={btnRef}
      type="button"
      className={`dawn-hold-btn ${className}`}
      onPointerDown={() => stRef.current?.start()}
      onPointerUp={() => stRef.current?.cancel()}
      onPointerLeave={() => stRef.current?.cancel()}
      onPointerCancel={() => stRef.current?.cancel()}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          stRef.current?.start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          stRef.current?.cancel();
        }
      }}
    >
      <span className="dawn-hold-liquid" ref={liqRef} style={{ clipPath: 'inset(100% 0 0 0)' }} />
      <span className="dawn-hold-layer">
        {phase === 'done' ? <Check size={16} strokeWidth={2.6} /> : <Trash2 size={15} strokeWidth={2} />}
        <span>{text}</span>
      </span>
      <span
        className="dawn-hold-layer is-top"
        ref={topLayerRef}
        style={{ clipPath: 'inset(100% 0 0 0)' }}
        aria-hidden="true"
      >
        {phase === 'done' ? <Check size={16} strokeWidth={2.6} /> : <Trash2 size={15} strokeWidth={2} />}
        <span>{text}</span>
      </span>
    </button>
  );
}

/**
 * DawnUI Download Ring (Set 04: download-ring):
 * Shrinks to a progress ring, sweeps SVG stroke, then pops into a green checkmark.
 */
export function DownloadRingButton({ label = '导出学习记录 JSON', onDownload, className = '' }) {
  const reduced = useReducedMotion();
  const [stage, setStage] = useState('idle'); // 'idle' | 'load' | 'done'
  const [prog, setProg] = useState(0);
  const CIRC = 2 * Math.PI * 13;

  const handleClick = () => {
    if (stage !== 'idle') return;
    onDownload?.();
    if (reduced) {
      setStage('done');
      setTimeout(() => setStage('idle'), 1400);
      return;
    }
    setStage('load');
    setProg(0);
    setTimeout(() => {
      const t0 = performance.now();
      const dur = 680;
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        setProg(eased);
        if (p < 1) {
          requestAnimationFrame(tick);
        } else {
          setStage('done');
          setTimeout(() => {
            setStage('idle');
            setProg(0);
          }, 1500);
        }
      };
      requestAnimationFrame(tick);
    }, 220);
  };

  return (
    <button
      type="button"
      className={`dawn-dl-btn ${stage !== 'idle' ? 'is-load' : ''} ${
        stage === 'done' ? 'is-done' : ''
      } ${className}`}
      onClick={handleClick}
    >
      <span className="dawn-dl-txt">
        <Download size={15} strokeWidth={2.2} />
        <span>{label}</span>
      </span>
      <svg className="dawn-dl-ring" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
        <circle cx="20" cy="20" r="13" className="bg" />
        <circle
          cx="20"
          cy="20"
          r="13"
          className="fg"
          strokeDasharray={CIRC}
          strokeDashoffset={CIRC * (1 - prog)}
        />
      </svg>
      <span className="dawn-dl-ok" aria-hidden="true">
        <Check size={19} strokeWidth={2.8} />
      </span>
    </button>
  );
}

/**
 * DawnUI Elastic Switch (Set 10: elastic-switch / GooeySwitch):
 * Two independent springs drive the knob's left and right edges (leading k=520 d=34,
 * trailing k=150 d=19) so the thumb genuinely stretches across the track and gathers.
 */
export function ElasticSwitch({ checked = false, onChange, label, className = '' }) {
  const reduced = useReducedMotion();
  const knobRef = useRef(null);
  const fillRef = useRef(null);
  const dotRef = useRef(null);
  const stRef = useRef(null);

  const L0 = 3;
  const L1 = 23;
  const KD = 22;

  useEffect(() => {
    const startX = checked ? L1 : L0;
    const a = new DawnSpring(startX, 520, 34);
    const b = new DawnSpring(startX + KD, 520, 34);
    const press = new DawnSpring(0, 420, 24);
    let currentOn = checked;

    const apply = () => {
      const t = clamp((a.x + b.x - KD - 2 * L0) / 2 / (L1 - L0), 0, 1);
      const sp = press.x * 5;
      const left = Math.min(a.x, b.x - KD) - (currentOn ? sp : 0);
      const right = Math.max(b.x, a.x + KD) + (currentOn ? 0 : sp);
      if (knobRef.current) {
        knobRef.current.style.transform = `translateX(${left.toFixed(2)}px)`;
        knobRef.current.style.width = `${Math.max(KD, right - left).toFixed(2)}px`;
      }
      if (fillRef.current) {
        fillRef.current.style.opacity = t.toFixed(3);
      }
      if (dotRef.current) {
        dotRef.current.style.opacity = t.toFixed(3);
        dotRef.current.style.transform = `scale(${(0.5 + 0.5 * t).toFixed(3)})`;
      }
    };

    const runner = createSpringRunner((dt) => {
      a.step(dt, reduced);
      b.step(dt, reduced);
      press.step(dt, reduced);
      apply();
      return a.rest && b.rest && press.rest;
    });

    apply();
    stRef.current = {
      setTarget(on) {
        currentOn = on;
        if (on) {
          b.k = 520; b.d = 34;
          a.k = 150; a.d = 19;
        } else {
          a.k = 520; a.d = 34;
          b.k = 150; b.d = 19;
        }
        a.set(on ? L1 : L0);
        b.set((on ? L1 : L0) + KD);
        runner.wake();
      },
      setPress(val) {
        press.set(val);
        runner.wake();
      },
      stop: () => runner.stop(),
    };
    return () => runner.stop();
  }, [reduced]);

  useEffect(() => {
    stRef.current?.setTarget(checked);
  }, [checked]);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={`dawn-switch ${className}`}
      onPointerDown={() => stRef.current?.setPress(1)}
      onPointerUp={() => stRef.current?.setPress(0)}
      onPointerLeave={() => stRef.current?.setPress(0)}
      onClick={() => onChange?.(!checked)}
    >
      <span className="dawn-switch-track" aria-hidden="true">
        <span className="dawn-switch-fill" ref={fillRef} />
        <span className="dawn-switch-knob" ref={knobRef}>
          <i className="dawn-switch-dot" ref={dotRef} />
        </span>
      </span>
      {label && <span>{label}</span>}
    </button>
  );
}

/**
 * DawnUI Elastic Tabs (Set 10: elastic-tabs):
 * Dual-spring leading/trailing pill edges (leading k=520 d=38, trailing k=150 d=21).
 * The highlight pill genuinely stretches ahead and gathers smoothly on every tab change.
 */
export function ElasticTabs({ tabs = [], activeId, onChange, className = '', ariaLabel = '选项卡' }) {
  const reduced = useReducedMotion();
  const trackRef = useRef(null);
  const pillRef = useRef(null);
  const btnRefs = useRef([]);
  const stRef = useRef(null);
  const prevIdxRef = useRef(Math.max(0, tabs.findIndex((t) => t.id === activeId)));

  useEffect(() => {
    const a = new DawnSpring(0, 520, 38);
    const b = new DawnSpring(0, 520, 38);
    let initialized = false;

    const apply = () => {
      if (!pillRef.current) return;
      const w = Math.max(24, b.x - a.x);
      pillRef.current.style.transform = `translateX(${a.x.toFixed(2)}px)`;
      pillRef.current.style.width = `${w.toFixed(2)}px`;
    };

    const runner = createSpringRunner((dt) => {
      a.step(dt, reduced);
      b.step(dt, reduced);
      apply();
      return a.rest && b.rest;
    });

    stRef.current = {
      moveTo(left, right, dirRight, immediate = false) {
        if (!initialized || immediate || reduced) {
          a.snap(left);
          b.snap(right);
          initialized = true;
          apply();
          return;
        }
        if (dirRight) {
          b.k = 520; b.d = 38;
          a.k = 150; a.d = 21;
        } else {
          a.k = 520; a.d = 38;
          b.k = 150; b.d = 21;
        }
        a.set(left);
        b.set(right);
        runner.wake();
      },
      stop: () => runner.stop(),
    };

    return () => runner.stop();
  }, [reduced]);

  useLayoutEffect(() => {
    const idx = Math.max(0, tabs.findIndex((t) => t.id === activeId));
    const el = btnRefs.current[idx];
    if (el && stRef.current) {
      const left = el.offsetLeft;
      const right = left + el.offsetWidth;
      const dirRight = idx >= prevIdxRef.current;
      stRef.current.moveTo(left, right, dirRight, false);
      prevIdxRef.current = idx;
    }
  }, [activeId, tabs]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const idx = Math.max(0, tabs.findIndex((t) => t.id === activeId));
      const el = btnRefs.current[idx];
      if (el && stRef.current) {
        stRef.current.moveTo(el.offsetLeft, el.offsetLeft + el.offsetWidth, true, true);
      }
    });
    ro.observe(track);
    return () => ro.disconnect();
  }, [activeId, tabs]);

  const handleKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (idx + 1) % tabs.length;
      onChange?.(tabs[next].id);
      btnRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (idx - 1 + tabs.length) % tabs.length;
      onChange?.(tabs[prev].id);
      btnRefs.current[prev]?.focus();
    }
  };

  return (
    <div className={`dawn-etabs ${className}`} ref={trackRef} role="tablist" aria-label={ariaLabel}>
      <span className="dawn-etabs-pill" ref={pillRef} aria-hidden="true" />
      {tabs.map((tab, idx) => {
        const isActive = tab.id === activeId;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`dawn-etab-btn ${isActive ? 'is-active' : ''}`}
            onClick={() => onChange?.(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge}
          </button>
        );
      })}
    </div>
  );
}

/**
 * DawnUI Underline Tabs (Set 05: underline-tabs):
 * Dual-spring stretching underline fitting each tab label width.
 */
export function UnderlineTabs({ tabs = [], activeId, onChange, className = '', ariaLabel = '标签页' }) {
  const reduced = useReducedMotion();
  const lineRef = useRef(null);
  const btnRefs = useRef([]);
  const stRef = useRef(null);
  const prevIdxRef = useRef(Math.max(0, tabs.findIndex((t) => t.id === activeId)));

  useEffect(() => {
    const a = new DawnSpring(0, 480, 34);
    const b = new DawnSpring(0, 480, 34);
    let init = false;
    const apply = () => {
      if (!lineRef.current) return;
      lineRef.current.style.transform = `translateX(${a.x.toFixed(2)}px)`;
      lineRef.current.style.width = `${Math.max(16, b.x - a.x).toFixed(2)}px`;
    };
    const runner = createSpringRunner((dt) => {
      a.step(dt, reduced);
      b.step(dt, reduced);
      apply();
      return a.rest && b.rest;
    });
    stRef.current = {
      moveTo(left, right, dirRight) {
        if (!init || reduced) {
          a.snap(left);
          b.snap(right);
          init = true;
          apply();
          return;
        }
        if (dirRight) {
          b.k = 500; b.d = 35;
          a.k = 160; a.d = 21;
        } else {
          a.k = 500; a.d = 35;
          b.k = 160; b.d = 21;
        }
        a.set(left);
        b.set(right);
        runner.wake();
      },
      stop: () => runner.stop(),
    };
    return () => runner.stop();
  }, [reduced]);

  useLayoutEffect(() => {
    const idx = Math.max(0, tabs.findIndex((t) => t.id === activeId));
    const el = btnRefs.current[idx];
    if (el && stRef.current) {
      stRef.current.moveTo(el.offsetLeft, el.offsetLeft + el.offsetWidth, idx >= prevIdxRef.current);
      prevIdxRef.current = idx;
    }
  }, [activeId, tabs]);

  return (
    <div className={`dawn-utabs ${className}`} role="tablist" aria-label={ariaLabel}>
      {tabs.map((tab, idx) => {
        const isActive = tab.id === activeId;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`dawn-utab-btn ${isActive ? 'is-active' : ''}`}
            onClick={() => onChange?.(tab.id)}
          >
            {tab.label}
            {tab.badge}
          </button>
        );
      })}
      <i className="dawn-utabs-line" ref={lineRef} aria-hidden="true" />
    </div>
  );
}

/**
 * DawnUI Chip Select (Set 05: chip-select):
 * Multi-select chip where the checkmark slides open with `--dawn-spring`.
 */
export function ChipSelect({ selected = false, onClick, children, className = '' }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`dawn-chip ${selected ? 'is-on' : ''} ${className}`}
      onClick={onClick}
    >
      <span className="dawn-chip-chk" aria-hidden="true">
        <Check size={13} strokeWidth={3} />
      </span>
      <span>{children}</span>
    </button>
  );
}
