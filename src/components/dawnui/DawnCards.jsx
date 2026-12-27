/**
 * DawnUI Card & Disclosure Components — React Port
 * Components:
 *  - TiltCard (DawnUI id: tilt-card, Set 10 / Collection 07)
 *  - AccordionItem (DawnUI id: accordion, Set 05 & Set 10)
 *  - ShowMore (DawnUI id: show-more, Set 08 / Collection 05)
 *
 * Source: https://dawnui.csuyincs.dpdns.org/
 * Required Notice: Copyright 2026 清晨方白晓 (Fang Baixiao in the morning)
 * License: PolyForm Noncommercial License 1.0.0
 */

import { useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { DawnSpring, clamp, createSpringRunner, useReducedMotion } from './spring';

/**
 * DawnUI Tilt Card (Set 10: tilt-card):
 * - When `interactive={true}` (e.g. Home entry & chapter cards): smooth critically-damped
 *   pointer tilt & glare with zero oscillation and zero `preserve-3d` backdrop flicker.
 * - When `interactive={false}` (all reading, quiz, exercise & explanation containers):
 *   renders a rock-steady flat DawnUI glass surface with ZERO 3D transform or wobble
 *   so clicking options and reading chemistry formulas never flashes or jitters.
 */
export function TiltCard({
  as = 'div',
  className = '',
  children,
  interactive = false,
  tiltStrength = 4,
  glareColor = 'rgba(255, 255, 255, 0.12)',
  onClick,
  ...rest
}) {
  const reduced = useReducedMotion();
  const cardRef = useRef(null);
  const glareRef = useRef(null);
  const stateRef = useRef(null);

  const enableTilt = Boolean(interactive && !reduced);

  useEffect(() => {
    if (!enableTilt) return;
    const isCoarse =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;
    if (isCoarse) return;

    // Critically damped springs: smooth tilt without dizzying bounce/jitter
    const rx = new DawnSpring(0, 170, 24);
    const ry = new DawnSpring(0, 170, 24);
    const gx = new DawnSpring(50, 180, 26);
    const gy = new DawnSpring(30, 180, 26);
    const gi = new DawnSpring(0, 150, 24);

    const runner = createSpringRunner((dt) => {
      rx.step(dt, false);
      ry.step(dt, false);
      gx.step(dt, false);
      gy.step(dt, false);
      gi.step(dt, false);

      const el = cardRef.current;
      if (el) {
        if (rx.rest && ry.rest && rx.x === 0 && ry.x === 0) {
          el.style.transform = '';
        } else {
          el.style.transform = `perspective(900px) rotateX(${rx.x.toFixed(2)}deg) rotateY(${ry.x.toFixed(2)}deg)`;
        }
      }
      const gl = glareRef.current;
      if (gl) {
        if (gi.x < 0.005) {
          gl.style.background = 'none';
        } else {
          const alpha = (gi.x * 0.11).toFixed(3);
          gl.style.background = `radial-gradient(65% 85% at ${gx.x.toFixed(1)}% ${gy.x.toFixed(
            1
          )}%, ${glareColor.replace(/[\d.]+\)$/, `${alpha})`)}, transparent 70%)`;
        }
      }
      return rx.rest && ry.rest && gx.rest && gy.rest && gi.rest;
    });

    stateRef.current = { rx, ry, gx, gy, gi, runner };
    return () => {
      runner.stop();
      stateRef.current = null;
    };
  }, [enableTilt, glareColor]);

  const Comp = as;

  // Flat rock-steady DawnUI surface for non-navigational reading / quiz / exercise cards
  if (!interactive) {
    return (
      <Comp className={`dawn-tilt-card dawn-surface ${className}`} onClick={onClick} {...rest}>
        <div className="dawn-tilt-content">{children}</div>
      </Comp>
    );
  }

  const handlePointerMove = (e) => {
    const st = stateRef.current;
    if (!st || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const u = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    const v = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
    st.ry.set(u * tiltStrength);
    st.rx.set(-v * tiltStrength);
    st.gx.set(((e.clientX - rect.left) / rect.width) * 100);
    st.gy.set(((e.clientY - rect.top) / rect.height) * 100);
    st.gi.set(1);
    st.runner.wake();
  };

  const handlePointerLeave = () => {
    const st = stateRef.current;
    if (!st) return;
    st.rx.set(0);
    st.ry.set(0);
    st.gi.set(0);
    st.runner.wake();
  };

  return (
    <div className="dawn-tilt-wrap">
      <Comp
        ref={cardRef}
        className={`dawn-tilt-card is-interactive ${className}`}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={onClick}
        {...rest}
      >
        <div className="dawn-tilt-glare" ref={glareRef} aria-hidden="true" />
        <div className="dawn-tilt-content">{children}</div>
      </Comp>
    </div>
  );
}

/**
 * DawnUI Accordion (Set 05 & Set 10):
 * Smooth spring-curve height reveal + flipping chevron, supports controlled single-open state.
 */
export function AccordionItem({
  id,
  isOpen,
  onToggle,
  headerLeft,
  headerRight,
  children,
  className = '',
}) {
  return (
    <div id={id} className={`dawn-acc-item ${isOpen ? 'is-open' : ''} ${className}`}>
      <button
        type="button"
        className="dawn-acc-trigger"
        aria-expanded={isOpen}
        onClick={onToggle}
      >
        <div className="acc-left">{headerLeft}</div>
        <div className="acc-right">
          {headerRight}
          <ChevronDown size={18} strokeWidth={2.2} className="dawn-acc-chev" aria-hidden="true" />
        </div>
      </button>

      <div className="dawn-acc-collapse">
        <div className="dawn-acc-inner">{isOpen ? children : null}</div>
      </div>
    </div>
  );
}

/**
 * DawnUI ShowMore (Set 08: show-more):
 * Expanding disclosure block with circular rotating chevron button for hints, notes, and solutions.
 */
export function ShowMore({
  isOpen,
  onToggle,
  label,
  icon,
  children,
  className = '',
}) {
  return (
    <div className={`dawn-showmore-box ${isOpen ? 'is-open' : ''} ${className}`}>
      <button
        type="button"
        className="dawn-showmore-btn"
        aria-expanded={isOpen}
        onClick={onToggle}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          {icon}
          <span>{label}</span>
        </span>
        <span className="dawn-showmore-circle" aria-hidden="true">
          <ChevronDown size={15} strokeWidth={2.4} />
        </span>
      </button>

      <div className="dawn-showmore-body">
        <div className="dawn-showmore-inner">
          {isOpen ? <div style={{ padding: '0 14px 14px' }}>{children}</div> : null}
        </div>
      </div>
    </div>
  );
}
