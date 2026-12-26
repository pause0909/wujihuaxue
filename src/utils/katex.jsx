import { useEffect, useState } from 'react';

const SUB_MAP = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
  '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋',
};
const SUP_MAP = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻',
};

function escapeHtml(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function fallbackFormatExpr(expr) {
  let out = expr
    .replace(/\\ce\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g, (_, inner) =>
      inner
        .replace(/<=>/g, '⇌')
        .replace(/->/g, '→')
        .replace(/\^(\d*[+-])/g, (__, c) => [...c].map((ch) => SUP_MAP[ch] || ch).join(''))
        .replace(/([A-Za-z)\]])(\d+)/g, (__, a, n) => a + [...n].map((ch) => SUB_MAP[ch] || ch).join(''))
    )
    .replace(/\\Delta/g, 'Δ')
    .replace(/\\ominus/g, '⊖')
    .replace(/\\circ/g, '°')
    .replace(/\\cdot/g, '·')
    .replace(/\\times/g, '×')
    .replace(/\\approx/g, '≈')
    .replace(/\\le\b/g, '≤')
    .replace(/\\ge\b/g, '≥')
    .replace(/\\pm/g, '±')
    .replace(/\\varphi/g, 'φ')
    .replace(/\\nu/g, 'ν')
    .replace(/\\xi/g, 'ξ')
    .replace(/\\eta/g, 'η')
    .replace(/\\lambda/g, 'λ')
    .replace(/\\theta/g, 'θ')
    .replace(/\\pi/g, 'π')
    .replace(/\\sigma/g, 'σ')
    .replace(/\\psi/g, 'ψ')
    .replace(/\\alpha/g, 'α')
    .replace(/\\beta/g, 'β')
    .replace(/\\gamma/g, 'γ')
    .replace(/\\delta/g, 'δ')
    .replace(/\\propto/g, '∝')
    .replace(/\\ll/g, '≪')
    .replace(/\\gg/g, '≫')
    .replace(/\\uparrow/g, '↑')
    .replace(/\\downarrow/g, '↓')
    .replace(/\\mathrm\{([^}]*)\}/g, '$1')
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\ln\b/g, 'ln')
    .replace(/\\lg\b/g, 'lg')
    .replace(/\\sin\b/g, 'sin')
    .replace(/\\;/g, ' ')
    .replace(/\\,/g, ' ')
    .replace(/\\ /g, ' ')
    .replace(/[{}]/g, '');
  return escapeHtml(out);
}

function renderSegment(segment) {
  if (!segment || segment.indexOf('$') === -1) return escapeHtml(segment);
  const hasKatex = typeof window !== 'undefined' && window.katex && typeof window.katex.renderToString === 'function';

  // Split by $$...$$ or $...$ so non-math text is safely HTML-escaped while math renders via KaTeX
  const tokens = segment.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g);
  return tokens
    .map((tok) => {
      if (tok.startsWith('$$') && tok.endsWith('$$') && tok.length > 4) {
        const expr = tok.slice(2, -2).trim();
        if (!hasKatex) return `<span class="katex-fallback-block">${fallbackFormatExpr(expr)}</span>`;
        try {
          return window.katex.renderToString(expr, { displayMode: true, throwOnError: false, strict: false });
        } catch {
          return fallbackFormatExpr(expr);
        }
      }
      if (tok.startsWith('$') && tok.endsWith('$') && tok.length > 2) {
        const expr = tok.slice(1, -1).trim();
        if (!hasKatex) return `<span class="katex-fallback">${fallbackFormatExpr(expr)}</span>`;
        try {
          return window.katex.renderToString(expr, { displayMode: false, throwOnError: false, strict: false });
        } catch {
          return fallbackFormatExpr(expr);
        }
      }
      return escapeHtml(tok);
    })
    .join('');
}

export function renderChemHtml(raw) {
  if (raw === null || raw === undefined) return '';
  return renderSegment(String(raw));
}

export function chemHtml(raw) {
  return { __html: renderChemHtml(raw) };
}

export function stripChemToPlain(raw) {
  return String(raw || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\$\$?/g, '')
    .replace(/\\ce\{([^}]*)\}/g, '$1')
    .replace(/\\(?:mathrm|text|operatorname)\{([^}]*)\}/g, '$1')
    .replace(/\\Delta/g, 'Δ')
    .replace(/\\ominus/g, '⊖')
    .replace(/\\circ/g, '°')
    .replace(/\\cdot/g, '·')
    .replace(/\\times/g, '×')
    .replace(/\\varphi/g, 'φ')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}^_]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const listeners = new Set();
let katexReadyState =
  typeof window !== 'undefined' && Boolean(window.katex && typeof window.katex.renderToString === 'function');

if (typeof window !== 'undefined' && !katexReadyState) {
  const markReady = () => {
    if (window.katex && typeof window.katex.renderToString === 'function') {
      katexReadyState = true;
      listeners.forEach((fn) => fn(true));
      listeners.clear();
    }
  };
  window.addEventListener('load', markReady, { once: true });
  const timer = window.setInterval(() => {
    if (window.katex && typeof window.katex.renderToString === 'function') {
      window.clearInterval(timer);
      markReady();
    }
  }, 60);
  window.setTimeout(() => window.clearInterval(timer), 8000);
}

export function useKatexReady() {
  const [ready, setReady] = useState(katexReadyState);
  useEffect(() => {
    if (katexReadyState) {
      setReady(true);
      return;
    }
    const cb = () => setReady(true);
    listeners.add(cb);
    return () => listeners.delete(cb);
  }, []);
  return ready;
}

export function ChemText({ text, as: Tag = 'span', className, style }) {
  useKatexReady();
  return <Tag className={className} style={style} dangerouslySetInnerHTML={chemHtml(text)} />;
}
