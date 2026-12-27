/**
 * DawnUI Spring Physics Engine — React Port
 * Source: DawnUI Set 07 / Set 10 (https://dawnui.csuyincs.dpdns.org/)
 * Required Notice: Copyright 2026 清晨方白晓 (Fang Baixiao in the morning)
 * License: PolyForm Noncommercial License 1.0.0
 * https://polyformproject.org/licenses/noncommercial/1.0.0
 */

import { useEffect, useState } from 'react';

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(prefersReducedMotion);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    onChange();
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);
  return reduced;
}

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Damped harmonic spring matching DawnUI's Set 10 (dim_1.Spring) integrator.
 * Supports stiffness (k) and damping (d), 240Hz sub-stepping for stability,
 * velocity preservation on retarget, and instant snap under reduced motion.
 */
export class DawnSpring {
  constructor(initial = 0, stiffness = 220, damping = 22) {
    this.x = initial;
    this.t = initial;
    this.v = 0;
    this.k = stiffness;
    this.d = damping;
  }

  set(target, vel) {
    this.t = target;
    if (vel !== undefined) this.v = vel;
    return this;
  }

  snap(val) {
    this.x = val;
    this.t = val;
    this.v = 0;
    return this;
  }

  step(dt, reduced = false) {
    if (reduced) {
      this.x = this.t;
      this.v = 0;
      return this.x;
    }
    if (this.x === this.t && this.v === 0) return this.x;
    const clampedDt = Math.min(0.05, Math.max(0.001, dt));
    const n = Math.max(1, Math.ceil(clampedDt * 240));
    const h = clampedDt / n;
    for (let i = 0; i < n; i++) {
      const a = -this.k * (this.x - this.t) - this.d * this.v;
      this.v += a * h;
      this.x += this.v * h;
    }
    const eps = Math.max(1, Math.abs(this.t)) * 3e-4;
    if (Math.abs(this.x - this.t) < eps && Math.abs(this.v) < eps * 12) {
      this.x = this.t;
      this.v = 0;
    }
    return this.x;
  }

  get rest() {
    return this.x === this.t && this.v === 0;
  }
}

/**
 * Creates an on-demand rAF runner that ticks until `onFrame(dt)` returns `true` (all settled).
 * Zero idle CPU usage once springs come to rest.
 */
export function createSpringRunner(onFrame) {
  let rafId = 0;
  let lastTs = 0;

  const loop = (ts) => {
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 1 / 60;
    lastTs = ts;
    const done = onFrame(dt);
    if (done) {
      rafId = 0;
      lastTs = 0;
    } else {
      rafId = requestAnimationFrame(loop);
    }
  };

  return {
    wake() {
      if (!rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(loop);
      }
    },
    stop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        lastTs = 0;
      }
    },
  };
}
