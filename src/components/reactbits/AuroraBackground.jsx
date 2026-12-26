/**
 * AuroraBackground — inspired by React Bits Aurora (https://github.com/DavidHDev/react-bits)
 * Licensed under MIT + Commons Clause v1.0, Copyright (c) 2026 David Haz.
 * Deep midnight blue-black gradient + 2 drifting soft luminous orbs + fine film grain overlay.
 */
import './reactbits.css';

export default function AuroraBackground({ theme = 'indigo' }) {
  return (
    <div className={`rb-aurora rb-aurora--${theme}`} aria-hidden="true">
      <div className="rb-aurora-orb rb-aurora-orb-1" />
      <div className="rb-aurora-orb rb-aurora-orb-2" />
      <div className="rb-aurora-grain" />
    </div>
  );
}
