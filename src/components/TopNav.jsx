import { useMemo } from 'react';
import { ArrowLeft, FlaskConical, RotateCcw } from 'lucide-react';
import { ExpandingSearch, KeyPressButton, SiblingCrumbs } from './dawnui';
import { stripChemToPlain } from '../utils/katex';

export default function TopNav({
  chapters,
  breadcrumbs,
  canGoBack,
  onGoBack,
  onSelectResult,
  onOpenReset,
}) {
  const { searchIndex, quickPicks } = useMemo(() => {
    const list = [];
    const picks = [];
    chapters.forEach((ch, chIdx) => {
      ch.lessons.forEach((l, lIdx) => {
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
        const entry = {
          key: `${ch.id}-${l.id}`,
          chId: ch.id,
          lessonId: l.id,
          chapterLabel: `第 ${chIdx + 1} 章 ${ch.title}`,
          title: stripChemToPlain(l.title),
          sub: stripChemToPlain(l.formula || l.remember || '').slice(0, 64),
          hay,
        };
        list.push(entry);
        if (lIdx === 0) picks.push(entry);
      });
    });
    return { searchIndex: list, quickPicks: picks };
  }, [chapters]);

  return (
    <header className="topbar layered-wj-topbar">
      <div className="layered-wj-topbar-inner">
        <div className="nav-left-group">
          {canGoBack && (
            <KeyPressButton
              variant="secondary"
              weight="light"
              size="sm"
              className="back-btn"
              style={{ marginBottom: 0 }}
              onClick={onGoBack}
              aria-label="返回上一级"
              title="返回上一级"
            >
              <ArrowLeft size={15} strokeWidth={2.2} />
              <span>返回</span>
            </KeyPressButton>
          )}

          <SiblingCrumbs crumbs={breadcrumbs} />
        </div>

        <ExpandingSearch
          placeholder="搜知识点、公式、例题或练习…"
          items={searchIndex}
          quickPicks={quickPicks}
          onSelect={onSelectResult}
          renderBadge={(item) => (
            <span className="search-kind-tag">
              <FlaskConical size={12} strokeWidth={2} />
              <span>{item.chapterLabel}</span>
            </span>
          )}
        />

        <KeyPressButton
          variant="ghost"
          weight="light"
          size="sm"
          id="btnResetProgress"
          style={{ marginBottom: 0 }}
          onClick={onOpenReset}
          aria-label="重置进度"
          title="重置全部学习进度（需二次确认）"
        >
          <RotateCcw size={15} strokeWidth={2} />
          <span>重置进度</span>
        </KeyPressButton>
      </div>
    </header>
  );
}
