import { useEffect, useMemo, useRef, useState } from 'react';
import Fuse from 'fuse.js';
import {
  BookOpen,
  Calculator,
  ChevronDown,
  History,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { APPENDIX_CATEGORIES, APPENDIX_ITEMS } from './appendixData';
import { KeyPressButton, TiltCard } from '../dawnui';
import { ChemText } from '../../utils/katex';

const CATEGORY_LABELS = Object.fromEntries(APPENDIX_CATEGORIES.map((c) => [c.id, c.label]));

const DEMO_SCRIPT = [
  {
    step: 1,
    target: 'search',
    caption: '第 1 步：把光标移到顶部 Fuse.js 模糊搜索框，准备查「醋酸」的电离常数。',
    action: 'focusSearch',
    waitMs: 950,
  },
  {
    step: 2,
    target: 'search',
    caption: '第 2 步：输入物质名「醋酸」（也支持输 HAc、CH3COOH 或符号 Ka）。',
    action: 'typeQuery',
    text: '醋酸',
    waitMs: 1100,
  },
  {
    step: 3,
    target: 'card-ab-hac',
    caption: '第 3 步：搜索结果实时出现！点击「醋酸（乙酸）」展开完整附录数据行与 KaTeX 印刷公式。',
    action: 'expandHac',
    waitMs: 1200,
  },
  {
    step: 4,
    target: 'fill-ab-hac-0',
    caption: '第 4 步：点击 Ka⊖ = 1.76 × 10⁻⁵ 右侧的「填入计算器」，自动呼唤悬浮科学计算器并填好数据！',
    action: 'fillCalc',
    waitMs: 1300,
  },
];

export default function AppendixSearchView({
  toolsState,
  onUpdateTools,
  onFillCalculator,
}) {
  const [expandedId, setExpandedId] = useState(null);

  // 演示模式状态
  const [demoActive, setDemoActive] = useState(false);
  const [demoPaused, setDemoPaused] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState(1);
  const [demoStepIdx, setDemoStepIdx] = useState(-1);
  const [demoHighlight, setDemoHighlight] = useState(null);
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0, visible: false, pressing: false });

  const searchInputRef = useRef(null);
  const demoPausedRef = useRef(demoPaused);
  const demoSpeedRef = useRef(demoSpeed);
  const demoCancelRef = useRef(false);
  demoPausedRef.current = demoPaused;
  demoSpeedRef.current = demoSpeed;

  const query = toolsState.appendixQuery || '';
  const category = toolsState.appendixCategory || 'all';
  const recentSearches = toolsState.recentSearches || [];

  const fuse = useMemo(
    () =>
      new Fuse(APPENDIX_ITEMS, {
        includeScore: true,
        threshold: 0.38,
        ignoreLocation: true,
        keys: [
          { name: 'name', weight: 0.38 },
          { name: 'plainFormula', weight: 0.34 },
          { name: 'aliases', weight: 0.2 },
          { name: 'note', weight: 0.08 },
        ],
      }),
    []
  );

  const filteredItems = useMemo(() => {
    const q = query.trim();
    const baseList = q ? fuse.search(q).map((r) => r.item) : APPENDIX_ITEMS;
    if (category === 'all') return baseList;
    return baseList.filter((item) => item.category === category);
  }, [fuse, query, category]);

  const commitRecentSearch = (term) => {
    const t = String(term || '').trim();
    if (!t) return;
    const nextRecent = [t, ...recentSearches.filter((x) => x !== t)].slice(0, 10);
    onUpdateTools({ recentSearches: nextRecent });
  };

  const handleQueryChange = (nextQ) => {
    onUpdateTools({ appendixQuery: nextQ });
  };

  const stopDemo = () => {
    demoCancelRef.current = true;
    setDemoActive(false);
    setDemoPaused(false);
    setDemoStepIdx(-1);
    setDemoHighlight(null);
    setCursorPos((p) => ({ ...p, visible: false, pressing: false }));
  };

  useEffect(() => {
    return () => {
      demoCancelRef.current = true;
    };
  }, []);

  const sleepDemo = async (ms) => {
    const stepMs = 40;
    let elapsed = 0;
    while (elapsed < ms) {
      if (demoCancelRef.current) return false;
      if (!demoPausedRef.current) {
        elapsed += stepMs * demoSpeedRef.current;
      }
      await new Promise((r) => setTimeout(r, stepMs));
    }
    return !demoCancelRef.current;
  };

  const moveCursorToSelector = (selector) => {
    const el = document.querySelector(selector);
    if (!el) return null;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const rect = el.getBoundingClientRect();
    setCursorPos({
      x: rect.left + Math.min(rect.width * 0.55, rect.width - 18),
      y: rect.top + rect.height * 0.52,
      visible: true,
      pressing: false,
    });
    return el;
  };

  const runAppendixDemo = async () => {
    demoCancelRef.current = false;
    setDemoActive(true);
    setDemoPaused(false);
    setExpandedId(null);
    onUpdateTools({ appendixCategory: 'all', appendixQuery: '' });

    for (let i = 0; i < DEMO_SCRIPT.length; i += 1) {
      if (demoCancelRef.current) break;
      const item = DEMO_SCRIPT[i];
      setDemoStepIdx(i);
      setDemoHighlight(item.target);

      const selector =
        item.target === 'search'
          ? '[data-appendix-demo="search"]'
          : `[data-appendix-demo="${item.target}"]`;

      await sleepDemo(180);
      if (demoCancelRef.current) break;
      moveCursorToSelector(selector);
      // 每个操作先停半秒让观众看清点哪里
      if (!(await sleepDemo(580))) break;

      setCursorPos((p) => ({ ...p, pressing: true }));
      await sleepDemo(220);
      if (demoCancelRef.current) break;

      if (item.action === 'focusSearch') {
        searchInputRef.current?.focus();
      } else if (item.action === 'typeQuery') {
        let typed = '';
        for (const ch of item.text) {
          if (demoCancelRef.current) break;
          typed += ch;
          onUpdateTools({ appendixQuery: typed });
          if (!(await sleepDemo(280))) break;
        }
        commitRecentSearch(item.text);
      } else if (item.action === 'expandHac') {
        setExpandedId('ab-hac');
      } else if (item.action === 'fillCalc') {
        onFillCalculator({
          expr: '-log(sqrt(1.76e-5 * 0.1))',
          label: '醋酸 Ka⊖ = 1.76 × 10⁻⁵（0.1 mol·L⁻¹ 弱酸 pH）',
          openMode: 'calc',
        });
      }

      setCursorPos((p) => ({ ...p, pressing: false }));
      if (!(await sleepDemo(item.waitMs))) break;
    }

    if (!demoCancelRef.current) {
      setDemoHighlight(null);
      setCursorPos((p) => ({ ...p, visible: false, pressing: false }));
      setDemoActive(false);
    }
  };

  const activeCaption =
    demoStepIdx >= 0 && DEMO_SCRIPT[demoStepIdx] ? DEMO_SCRIPT[demoStepIdx].caption : '';

  return (
    <div
      className="appendix-view rb-page-enter"
      onPointerDown={(e) => {
        if (demoActive && !e.target.closest('.demo-control-bar')) {
          stopDemo();
        }
      }}
    >
      {/* 虚拟光标 */}
      {cursorPos.visible && (
        <div
          className={`demo-virtual-cursor ${cursorPos.pressing ? 'is-pressing' : ''}`}
          style={{ left: cursorPos.x, top: cursorPos.y }}
          aria-hidden="true"
        >
          <span className="demo-cursor-ripple" />
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path
              d="M5 3.5L22 12.2L14.3 14.7L11.2 22.5L5 3.5Z"
              fill="#fb923c"
              stroke="#0f172a"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}

      <TiltCard className="appendix-hero" tiltStrength={2.2}>
        <div style={{ minWidth: 0, flex: '1 1 280px' }}>
          <div className="home-eyebrow" style={{ marginBottom: 6 }}>
            <BookOpen size={13} strokeWidth={2} />
            <span>Fuse.js 模糊检索 · KaTeX 课本印刷版 · 一键联动悬浮计算器</span>
          </div>
          <h1 className="dawn-grad-title" style={{ fontSize: 26, marginBottom: 6 }}>
            化学附录数据速查
          </h1>
          <p style={{ fontSize: 13.5, color: 'var(--dawn-dim)', lineHeight: 1.6 }}>
            收录标准电极电势、酸碱与配位平衡常数、溶度积与标准热力学数据共 {APPENDIX_ITEMS.length} 组。支持中文名、化学式、符号模糊匹配，点结果可一键填入计算器。
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <KeyPressButton
            variant="primary"
            weight="light"
            size="sm"
            id="btnAppendixDemo"
            style={{ marginBottom: 0 }}
            onClick={() => (demoActive ? stopDemo() : runAppendixDemo())}
          >
            <Sparkles size={14} strokeWidth={2.2} />
            <span>{demoActive ? '退出演示' : '演示怎么查并算'}</span>
          </KeyPressButton>
          <KeyPressButton
            variant="secondary"
            weight="light"
            size="sm"
            style={{ marginBottom: 0 }}
            onClick={() => onFillCalculator({ openOnly: true })}
          >
            <Calculator size={14} strokeWidth={2} />
            <span>呼唤计算器</span>
          </KeyPressButton>
        </div>
      </TiltCard>

      {/* 演示控制条与实时解说字幕 */}
      {demoActive && (
        <>
          <div className="demo-control-bar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span className="appendix-cat-pill">附录搜索实时演示</span>
              <button
                type="button"
                className="demo-lesson-btn"
                onClick={() => setDemoPaused((p) => !p)}
              >
                {demoPaused ? <Play size={12} /> : <Pause size={12} />} {demoPaused ? '继续' : '暂停'}
              </button>
              <button type="button" className="demo-lesson-btn" onClick={runAppendixDemo}>
                <RotateCcw size={12} /> 重播
              </button>
            </div>
            <div className="demo-speed-group">
              {[0.5, 1, 2].map((sp) => (
                <button
                  key={sp}
                  type="button"
                  className={`demo-lesson-btn ${demoSpeed === sp ? 'is-active' : ''}`}
                  onClick={() => setDemoSpeed(sp)}
                >
                  {sp}x
                </button>
              ))}
              <button type="button" className="demo-lesson-btn" onClick={stopDemo}>
                <X size={12} /> 退出
              </button>
            </div>
          </div>
          {activeCaption && (
            <div className="demo-subtitle-bar" role="status" aria-live="polite">
              <span className="demo-subtitle-step">
                操作演示 {demoStepIdx + 1} / {DEMO_SCRIPT.length}（点击页面任意处可随时退出接管）
              </span>
              <span className="demo-subtitle-text">{activeCaption}</span>
            </div>
          )}
        </>
      )}

      {/* 顶部 Fuse.js 搜索框 */}
      <div
        className={`appendix-search-bar ${demoHighlight === 'search' ? 'is-demo-target' : ''}`}
        data-appendix-demo="search"
      >
        <Search size={18} strokeWidth={2} style={{ color: 'var(--dawn-accent)', flexShrink: 0 }} />
        <input
          ref={searchInputRef}
          id="appendixSearchInput"
          type="text"
          value={query}
          placeholder="输入物质名、化学式或符号（如：醋酸、Fe3+、AgCl、H2O、Ka、φ）…"
          onChange={(e) => handleQueryChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && query.trim()) {
              commitRecentSearch(query);
              if (filteredItems[0]) setExpandedId(filteredItems[0].id);
            }
          }}
        />
        {query && (
          <button
            type="button"
            className="calc-icon-btn"
            aria-label="清空搜索"
            onClick={() => handleQueryChange('')}
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* 类别筛选 + 结果计数 */}
      <div className="appendix-filter-row">
        <div className="chem-tpl-tabs" role="tablist" aria-label="按附录类别筛选">
          {APPENDIX_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={category === c.id}
              className={`calc-mode-pill ${category === c.id ? 'is-active' : ''}`}
              onClick={() => onUpdateTools({ appendixCategory: c.id })}
            >
              {c.label}
            </button>
          ))}
        </div>
        <span style={{ fontSize: 12.5, color: 'var(--dawn-mu)' }}>
          匹配到 <strong style={{ color: 'var(--dawn-hi)' }}>{filteredItems.length}</strong> 条数据
        </span>
      </div>

      {/* 最近搜索自动留存 */}
      {recentSearches.length > 0 && (
        <div className="appendix-recent-row">
          <History size={13} />
          <span>最近搜索：</span>
          {recentSearches.map((term) => (
            <button
              key={term}
              type="button"
              className="appendix-recent-chip"
              onClick={() => {
                handleQueryChange(term);
                commitRecentSearch(term);
              }}
            >
              {term}
            </button>
          ))}
        </div>
      )}

      {/* 结果列表 */}
      {filteredItems.length === 0 ? (
        <div className="empty-state glass-card">
          <p style={{ fontWeight: 700, color: 'var(--dawn-hi)', marginBottom: 4 }}>
            没有找到与「{query}」匹配的附录条目
          </p>
          <p style={{ fontSize: 13 }}>
            试试切换「全部数据」或输入化学式，如 HAc、Fe3+、AgCl、CO2、NH3。
          </p>
        </div>
      ) : (
        <div className="appendix-list">
          {filteredItems.map((item) => {
            const isOpen = expandedId === item.id;
            return (
              <div
                key={item.id}
                data-appendix-demo={`card-${item.id}`}
                className={`appendix-row-card ${isOpen ? 'is-open' : ''} ${
                  demoHighlight === `card-${item.id}` ? 'is-demo-target' : ''
                }`}
              >
                <button
                  type="button"
                  className="appendix-row-head"
                  aria-expanded={isOpen}
                  onClick={() => {
                    setExpandedId(isOpen ? null : item.id);
                    if (query.trim()) commitRecentSearch(query.trim());
                  }}
                >
                  <div className="appendix-row-main">
                    <div className="appendix-row-title">
                      <span>{item.name}</span>
                      <ChemText text={item.formula} />
                      <span className="appendix-cat-pill">
                        {CATEGORY_LABELS[item.category] || item.category}
                      </span>
                    </div>
                    <div className="appendix-row-summary">
                      <ChemText text={item.summaryLatex} />
                    </div>
                  </div>
                  <ChevronDown
                    size={18}
                    style={{
                      flexShrink: 0,
                      color: 'var(--dawn-mu)',
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 200ms var(--dawn-spring)',
                    }}
                  />
                </button>

                {isOpen && (
                  <div className="appendix-row-detail">
                    {item.equationLatex && (
                      <div className="appendix-eq-box">
                        <ChemText text={item.equationLatex} />
                      </div>
                    )}

                    <div className="appendix-val-table">
                      {item.values.map((val, vIdx) => (
                        <div key={`${item.id}-${vIdx}`} className="appendix-val-row">
                          <div className="appendix-val-info">
                            <small>{val.label}</small>
                            <ChemText text={val.latex} />
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              data-appendix-demo={`fill-${item.id}-${vIdx}`}
                              className={`appendix-fill-btn ${
                                demoHighlight === `fill-${item.id}-${vIdx}` ? 'is-demo-target' : ''
                              }`}
                              onClick={() => {
                                commitRecentSearch(query.trim() || item.name);
                                onFillCalculator({
                                  expr: val.calcExpr,
                                  label: `${item.name} · ${val.label}`,
                                  openMode: 'calc',
                                });
                              }}
                            >
                              <Calculator size={13} />
                              <span>填入计算器</span>
                            </button>
                            {val.templateHint && (
                              <button
                                type="button"
                                className="appendix-fill-btn"
                                onClick={() => {
                                  commitRecentSearch(query.trim() || item.name);
                                  onFillCalculator({
                                    templateHint: val.templateHint,
                                    label: `${item.name} 已带入化学模板`,
                                    openMode: 'templates',
                                  });
                                }}
                              >
                                <Sparkles size={13} />
                                <span>带入模板</span>
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {item.note && <div className="appendix-note">{item.note}</div>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
