import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Download,
  FlaskConical,
  Search,
  X,
} from 'lucide-react';
import { stripChemToPlain } from '../utils/katex';

export default function TopNav({
  chapters,
  breadcrumbs,
  canGoBack,
  onGoBack,
  onSelectResult,
  onOpenBackup,
}) {
  const [query, setQuery] = useState('');
  const [openDrop, setOpenDrop] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpenDrop(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const searchIndex = useMemo(() => {
    const list = [];
    chapters.forEach((ch, chIdx) => {
      ch.lessons.forEach((l) => {
        const hay = stripChemToPlain(
          [
            ch.title,
            l.title,
            l.explain,
            l.formula,
            l.remember,
            l.check?.question,
            l.example?.question,
            l.practice?.question,
          ]
            .filter(Boolean)
            .join(' ')
        ).toLowerCase();
        list.push({
          chId: ch.id,
          lessonId: l.id,
          chapterLabel: `第 ${chIdx + 1} 章 ${ch.title}`,
          title: stripChemToPlain(l.title),
          sub: stripChemToPlain(l.formula || l.remember || '').slice(0, 64),
          hay,
        });
      });
    });
    return list;
  }, [chapters]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return searchIndex.filter((it) => it.hay.includes(q)).slice(0, 10);
  }, [query, searchIndex]);

  return (
    <header className="topbar layered-wj-topbar">
      <div className="layered-wj-topbar-inner">
        <div className="nav-left-group">
          {canGoBack && (
            <button
              type="button"
              className="text-button back-btn"
              onClick={onGoBack}
              aria-label="返回上一级"
              title="返回上一级"
            >
              <ArrowLeft size={15} strokeWidth={2.2} />
              <span>返回</span>
            </button>
          )}

          <nav className="breadcrumbs" aria-label="面包屑导航">
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <span key={idx} className="crumb-wrap">
                  {idx > 0 && <ChevronRight size={14} strokeWidth={2} className="crumb-sep" />}
                  {isLast || !crumb.onClick ? (
                    <span className="crumb-current">{crumb.label}</span>
                  ) : (
                    <button type="button" className="crumb-link" onClick={crumb.onClick}>
                      {crumb.label}
                    </button>
                  )}
                </span>
              );
            })}
          </nav>
        </div>

        <div className="nav-search-wrap" ref={boxRef}>
          <div className="nav-search-box">
            <Search size={15} strokeWidth={2} className="nav-search-icon" />
            <input
              type="text"
              className="nav-search-input"
              placeholder="搜知识点、公式、例题或练习…"
              value={query}
              onFocus={() => setOpenDrop(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpenDrop(true);
              }}
              aria-label="搜索知识点和题目"
            />
            {query && (
              <button
                type="button"
                className="nav-search-clear"
                aria-label="清除搜索"
                onClick={() => setQuery('')}
              >
                <X size={14} strokeWidth={2} />
              </button>
            )}
          </div>

          {openDrop && query.trim() && (
            <div className="search-dropdown glass-card" role="listbox" aria-label="搜索结果">
              {results.length > 0 ? (
                results.map((item) => (
                  <button
                    key={`${item.chId}-${item.lessonId}`}
                    type="button"
                    className="search-result-row"
                    onClick={() => {
                      onSelectResult(item);
                      setOpenDrop(false);
                      setQuery('');
                    }}
                  >
                    <span className="search-kind-tag">
                      <FlaskConical size={12} strokeWidth={2} />
                      <span>{item.chapterLabel}</span>
                    </span>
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

        <button
          className="text-button backup-nav-btn"
          id="backup-button"
          type="button"
          onClick={onOpenBackup}
          aria-label="备份学习记录"
          title="备份学习记录"
        >
          <Download size={15} strokeWidth={2} />
          <span>备份</span>
        </button>
      </div>
    </header>
  );
}
