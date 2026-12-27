/**
 * DawnUI Navigation Components — React Port
 * Components:
 *  - SiblingCrumbs (DawnUI id: sibling-crumbs, Set 07 / Collection 04)
 *  - ExpandingSearch (DawnUI id: expanding-search + command-search + no-dead-end-search)
 *  - BackToTop (DawnUI id: back-to-top, Set 08 / Collection 05)
 *
 * Source: https://dawnui.csuyincs.dpdns.org/
 * Required Notice: Copyright 2026 清晨方白晓 (Fang Baixiao in the morning)
 * License: PolyForm Noncommercial License 1.0.0
 */

import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Check, ChevronDown, ChevronRight, Search, Sparkles, X } from 'lucide-react';
import { useReducedMotion } from './spring';

/**
 * DawnUI Sibling Crumbs:
 * Every crumb with `siblings` can open an inline menu to move sideways.
 * Keyboard: ← → move between crumbs, ↓ open siblings, ↑ ↓ select, Enter confirm, Esc close.
 */
export function SiblingCrumbs({ crumbs = [] }) {
  const [openIdx, setOpenIdx] = useState(-1);
  const [focusIdx, setFocusIdx] = useState(0);
  const navRef = useRef(null);
  const btnRefs = useRef([]);

  useEffect(() => {
    const onDocDown = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenIdx(-1);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, []);

  const openMenuAt = (idx) => {
    const crumb = crumbs[idx];
    if (!crumb?.siblings?.length) return;
    const activeI = Math.max(
      0,
      crumb.siblings.findIndex((s) => s.active)
    );
    setFocusIdx(activeI);
    setOpenIdx(idx);
  };

  const handleKeyDown = (e, idx) => {
    const crumb = crumbs[idx];
    const siblings = crumb?.siblings || [];
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setOpenIdx(-1);
      btnRefs.current[Math.min(crumbs.length - 1, idx + 1)]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setOpenIdx(-1);
      btnRefs.current[Math.max(0, idx - 1)]?.focus();
    } else if (e.key === 'ArrowDown') {
      if (siblings.length) {
        e.preventDefault();
        if (openIdx !== idx) {
          openMenuAt(idx);
        } else {
          setFocusIdx((f) => (f + 1) % siblings.length);
        }
      }
    } else if (e.key === 'ArrowUp' && openIdx === idx && siblings.length) {
      e.preventDefault();
      setFocusIdx((f) => (f - 1 + siblings.length) % siblings.length);
    } else if (e.key === 'Enter' && openIdx === idx && siblings[focusIdx]) {
      e.preventDefault();
      siblings[focusIdx].onSelect?.();
      setOpenIdx(-1);
    } else if (e.key === 'Escape' && openIdx !== -1) {
      e.preventDefault();
      setOpenIdx(-1);
      btnRefs.current[idx]?.focus();
    }
  };

  return (
    <nav className="dawn-crumbs" ref={navRef} aria-label="旁支面包屑导航">
      {crumbs.map((crumb, idx) => {
        const isLast = idx === crumbs.length - 1;
        const hasSiblings = Boolean(crumb.siblings?.length > 1);
        const isOpen = openIdx === idx;

        return (
          <span key={`${crumb.label}-${idx}`} className="dawn-crumb-node">
            {idx > 0 && <ChevronRight size={14} strokeWidth={2} className="dawn-crumb-sep" />}
            <button
              ref={(el) => {
                btnRefs.current[idx] = el;
              }}
              type="button"
              className={`dawn-crumb-btn ${isLast ? 'is-current' : ''} ${isOpen ? 'is-open' : ''}`}
              aria-haspopup={hasSiblings ? 'listbox' : undefined}
              aria-expanded={hasSiblings ? isOpen : undefined}
              onClick={() => {
                if (hasSiblings) {
                  if (isOpen) setOpenIdx(-1);
                  else openMenuAt(idx);
                } else if (crumb.onClick) {
                  crumb.onClick();
                }
              }}
              onKeyDown={(e) => handleKeyDown(e, idx)}
            >
              <span>{crumb.label}</span>
              {hasSiblings && <ChevronDown size={13} strokeWidth={2.2} className="dawn-crumb-caret" />}
            </button>

            {isOpen && hasSiblings && (
              <div className="dawn-crumb-menu" role="listbox" aria-label={`${crumb.label} 同级切换`}>
                {crumb.siblings.map((sib, sIdx) => (
                  <button
                    key={`${sib.label}-${sIdx}`}
                    type="button"
                    role="option"
                    aria-selected={Boolean(sib.active)}
                    className={`dawn-crumb-item ${sib.active ? 'is-active' : ''} ${
                      focusIdx === sIdx ? 'is-focus' : ''
                    }`}
                    onMouseEnter={() => setFocusIdx(sIdx)}
                    onClick={() => {
                      sib.onSelect?.();
                      setOpenIdx(-1);
                    }}
                  >
                    <span>{sib.label}</span>
                    {sib.active && <Check size={14} strokeWidth={2.4} />}
                  </button>
                ))}
              </div>
            )}
          </span>
        );
      })}
    </nav>
  );
}

/**
 * DawnUI Expanding Search + Command Search + No-Dead-End Search:
 * Press `/` anywhere (outside inputs) to expand; ↑/↓/Enter to navigate results; Esc to collapse.
 * Shows quick fallback topics when a query has no exact hit so search never dead-ends.
 */
export function ExpandingSearch({
  placeholder = '搜知识点、公式或题号…',
  items = [],
  quickPicks = [],
  onSelect,
  renderBadge,
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const onDocDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onGlobalKey = (e) => {
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag !== 'input' && tag !== 'textarea' && !document.activeElement?.isContentEditable) {
          e.preventDefault();
          setOpen(true);
          inputRef.current?.focus();
        }
      }
    };
    document.addEventListener('mousedown', onDocDown);
    document.addEventListener('keydown', onGlobalKey);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      document.removeEventListener('keydown', onGlobalKey);
    };
  }, []);

  const q = query.trim().toLowerCase();
  const matched = q ? items.filter((it) => it.hay.includes(q)).slice(0, 10) : [];
  const listToShow = q ? (matched.length > 0 ? matched : quickPicks.slice(0, 4)) : [];
  const isFallback = Boolean(q && matched.length === 0 && quickPicks.length > 0);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  const pickItem = (item) => {
    onSelect?.(item);
    setOpen(false);
    setQuery('');
    inputRef.current?.blur();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      setQuery('');
      inputRef.current?.blur();
    } else if (e.key === 'ArrowDown' && listToShow.length) {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % listToShow.length);
    } else if (e.key === 'ArrowUp' && listToShow.length) {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + listToShow.length) % listToShow.length);
    } else if (e.key === 'Enter' && listToShow[activeIdx]) {
      e.preventDefault();
      pickItem(listToShow[activeIdx]);
    }
  };

  return (
    <div className="dawn-search-wrap" ref={wrapRef}>
      <div className={`dawn-search-pill ${open ? 'is-open' : ''}`}>
        <button
          type="button"
          className="dawn-search-trigger"
          aria-label="展开搜索"
          onClick={() => {
            setOpen(true);
            inputRef.current?.focus();
          }}
        >
          <Search size={15} strokeWidth={2.2} />
        </button>
        <input
          ref={inputRef}
          type="text"
          className="dawn-search-input"
          placeholder={placeholder}
          value={query}
          aria-label="搜索知识点和题目"
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
        />
        {query ? (
          <button
            type="button"
            className="dawn-search-clear"
            aria-label="清除搜索"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
          >
            <X size={13} strokeWidth={2.4} />
          </button>
        ) : (
          !open && <span className="dawn-search-kbd" aria-hidden="true">/</span>
        )}
      </div>

      {open && q && (
        <div className="dawn-search-drop" role="listbox" aria-label="搜索结果">
          {isFallback && (
            <div
              style={{
                padding: '6px 10px 8px',
                fontSize: 12,
                color: 'var(--dawn-mu)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                borderBottom: '1px solid var(--dawn-ln)',
                marginBottom: 4,
              }}
            >
              <Sparkles size={13} strokeWidth={2} />
              <span>未精确命中「{query}」，为你推荐高频章节入口（↑↓ 选定回车直达）：</span>
            </div>
          )}

          {listToShow.length > 0 ? (
            listToShow.map((item, i) => (
              <button
                key={item.key || `${item.title}-${i}`}
                type="button"
                role="option"
                aria-selected={i === activeIdx}
                className={`dawn-search-row ${i === activeIdx ? 'is-active' : ''}`}
                style={{ animationDelay: `${Math.min(i, 6) * 28}ms` }}
                onMouseEnter={() => setActiveIdx(i)}
                onClick={() => pickItem(item)}
              >
                {renderBadge ? renderBadge(item) : null}
                <span className="search-res-text">
                  <strong>{item.title}</strong>
                  <small>{item.sub}</small>
                </span>
              </button>
            ))
          ) : (
            <div className="search-empty">未找到与「{query}」匹配的知识点或题目</div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * DawnUI Back to Top (Set 08):
 * Circular scroll-progress ring fills as page scrolls; clicking launches the arrow upward.
 */
export function BackToTop() {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const [shooting, setShooting] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const onScroll = () => {
      const top = window.scrollY || document.documentElement.scrollTop || 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setProgress(Math.min(1, Math.max(0, top / max)));
      setVisible(top > 240);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const R = 20;
  const CIRC = 2 * Math.PI * R;

  const handleClick = () => {
    if (!reduced) {
      setShooting(true);
      setTimeout(() => setShooting(false), 750);
    }
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <button
      type="button"
      className={`dawn-btt ${visible ? 'is-visible' : ''} ${shooting ? 'is-shooting' : ''}`}
      onClick={handleClick}
      aria-label="回到顶部"
      title="回到顶部"
    >
      <svg className="dawn-btt-ring" viewBox="0 0 46 46" width="46" height="46" aria-hidden="true">
        <circle cx="23" cy="23" r={R} className="t" />
        <circle
          cx="23"
          cy="23"
          r={R}
          className="p"
          strokeDasharray={CIRC}
          strokeDashoffset={CIRC * (1 - progress)}
        />
      </svg>
      <span className="dawn-btt-arrow" aria-hidden="true">
        <ArrowUp size={17} strokeWidth={2.4} />
      </span>
    </button>
  );
}
