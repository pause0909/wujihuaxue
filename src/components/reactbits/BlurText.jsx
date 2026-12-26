/**
 * BlurText — adapted from React Bits (https://github.com/DavidHDev/react-bits)
 * Licensed under MIT + Commons Clause v1.0, Copyright (c) 2026 David Haz.
 * Lightweight zero-dependency version with prefers-reduced-motion support.
 */
import { useMemo } from 'react';
import './reactbits.css';

export default function BlurText({
  text = '',
  as: Tag = 'span',
  className = '',
  stepDelay = 28,
}) {
  const segments = useMemo(() => {
    const str = String(text ?? '');
    return Array.from(str);
  }, [text]);

  return (
    <Tag className={`rb-blur-text ${className}`.trim()} aria-label={text}>
      {segments.map((char, i) => (
        <span
          key={`${i}-${char}`}
          aria-hidden="true"
          className="rb-blur-char"
          style={{ animationDelay: `${Math.min(i * stepDelay, 420)}ms` }}
        >
          {char === ' ' ? '\u00A0' : char}
        </span>
      ))}
    </Tag>
  );
}
