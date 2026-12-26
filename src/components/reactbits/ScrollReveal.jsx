/**
 * ScrollReveal — inspired by React Bits AnimatedContent (https://github.com/DavidHDev/react-bits)
 * Licensed under MIT + Commons Clause v1.0, Copyright (c) 2026 David Haz.
 * Smooth fade-up on viewport entry with staggered delay; instant under prefers-reduced-motion.
 */
import { useEffect, useRef, useState } from 'react';
import './reactbits.css';

export default function ScrollReveal({
  as: Tag = 'div',
  children,
  delay = 0,
  className = '',
  ...rest
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
    return !('IntersectionObserver' in window);
  });

  useEffect(() => {
    if (visible || !ref.current) return;
    const el = ref.current;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.02, rootMargin: '0px 0px 80px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [visible]);

  return (
    <Tag
      ref={ref}
      className={`rb-reveal ${visible ? 'is-visible' : ''} ${className}`.trim()}
      style={{ '--rb-delay': `${Math.min(delay, 320)}ms` }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
