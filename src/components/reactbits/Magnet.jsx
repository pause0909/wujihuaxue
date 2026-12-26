/**
 * Magnet — adapted from React Bits Magnet (https://github.com/DavidHDev/react-bits)
 * Licensed under MIT + Commons Clause v1.0, Copyright (c) 2026 David Haz.
 * Subtle pointer attraction on fine-pointer desktop devices; disabled on touch & reduced motion.
 */
import { useRef, useState } from 'react';

export default function Magnet({ children, padding = 28, strength = 0.22, className = '' }) {
  const ref = useRef(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const handlePointerMove = (e) => {
    if (reduced || e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const maxX = rect.width / 2 + padding;
    const maxY = rect.height / 2 + padding;
    if (Math.abs(dx) < maxX && Math.abs(dy) < maxY) {
      setActive(true);
      setPos({ x: dx * strength, y: dy * strength });
    }
  };

  const handlePointerLeave = () => {
    setActive(false);
    setPos({ x: 0, y: 0 });
  };

  return (
    <span
      ref={ref}
      className={`rb-magnet ${className}`.trim()}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        display: 'inline-flex',
        transform: `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`,
        transition: active
          ? 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)'
          : 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {children}
    </span>
  );
}
