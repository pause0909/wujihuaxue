/**
 * CountUp — adapted from React Bits CountUp (https://github.com/DavidHDev/react-bits)
 * Licensed under MIT + Commons Clause v1.0, Copyright (c) 2026 David Haz.
 */
import { useEffect, useRef, useState } from 'react';

export default function CountUp({ to = 0, duration = 520, className = '' }) {
  const [display, setDisplay] = useState(to);
  const prevRef = useRef(0);

  useEffect(() => {
    const target = Number(to) || 0;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      prevRef.current = target;
      setDisplay(target);
      return;
    }

    const from = prevRef.current;
    prevRef.current = target;
    if (from === target) {
      setDisplay(target);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (target - from) * eased));
      if (t < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [to, duration]);

  return <span className={`num-tab ${className}`.trim()}>{display}</span>;
}
