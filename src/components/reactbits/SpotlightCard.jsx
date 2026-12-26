/**
 * SpotlightCard — adapted from React Bits (https://github.com/DavidHDev/react-bits)
 * Licensed under MIT + Commons Clause v1.0, Copyright (c) 2026 David Haz.
 */
import { useRef } from 'react';
import './reactbits.css';

export default function SpotlightCard({
  as: Tag = 'div',
  children,
  className = '',
  spotlightColor = 'rgba(129, 140, 248, 0.16)',
  ...rest
}) {
  const cardRef = useRef(null);

  const handlePointerMove = (e) => {
    if (e.pointerType !== 'mouse' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty('--rb-mouse-x', `${e.clientX - rect.left}px`);
    cardRef.current.style.setProperty('--rb-mouse-y', `${e.clientY - rect.top}px`);
    cardRef.current.style.setProperty('--rb-spotlight-color', spotlightColor);
  };

  return (
    <Tag
      ref={cardRef}
      onPointerMove={handlePointerMove}
      className={`rb-spotlight-card ${className}`.trim()}
      {...rest}
    >
      {children}
    </Tag>
  );
}
