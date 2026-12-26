/**
 * GradientText — adapted from React Bits GradientText (https://github.com/DavidHDev/react-bits)
 * Licensed under MIT + Commons Clause v1.0, Copyright (c) 2026 David Haz.
 */
import './reactbits.css';

export default function GradientText({
  children,
  as: Tag = 'span',
  className = '',
  variant = 'indigo',
}) {
  return (
    <Tag className={`rb-gradient-text rb-gradient-text--${variant} ${className}`.trim()}>
      {children}
    </Tag>
  );
}
