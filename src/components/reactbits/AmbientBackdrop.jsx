/**
 * AmbientBackdrop — inspired by React Bits Aurora & Particles (https://github.com/DavidHDev/react-bits)
 * Licensed under MIT + Commons Clause v1.0, Copyright (c) 2026 David Haz.
 * Ultra-light CSS gradient aura + sparse SVG molecular dots, zero continuous JS rAF cost.
 */
import './reactbits.css';

const DOTS = [
  { cx: '8%', cy: '24%', r: 3.5, delay: '0s', dur: '16s' },
  { cx: '19%', cy: '66%', r: 2.5, delay: '-4s', dur: '20s' },
  { cx: '34%', cy: '18%', r: 3, delay: '-8s', dur: '18s' },
  { cx: '52%', cy: '74%', r: 2.5, delay: '-2s', dur: '22s' },
  { cx: '68%', cy: '28%', r: 4, delay: '-6s', dur: '19s' },
  { cx: '82%', cy: '62%', r: 3, delay: '-11s', dur: '21s' },
  { cx: '92%', cy: '22%', r: 2.5, delay: '-3s', dur: '17s' },
];

export default function AmbientBackdrop({ variant = 'paper' }) {
  return (
    <div className={`rb-ambient rb-ambient--${variant}`} aria-hidden="true">
      <div className="rb-ambient-glow rb-ambient-glow-a" />
      <div className="rb-ambient-glow rb-ambient-glow-b" />
      <svg className="rb-ambient-particles" viewBox="0 0 1200 260" preserveAspectRatio="none">
        {DOTS.map((d, i) => (
          <circle
            key={i}
            cx={d.cx}
            cy={d.cy}
            r={d.r}
            className="rb-ambient-dot"
            style={{ animationDelay: d.delay, animationDuration: d.dur }}
          />
        ))}
      </svg>
    </div>
  );
}
