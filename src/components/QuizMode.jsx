import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Play,
  RotateCcw,
  Target,
} from 'lucide-react';
import {
  ChapterBar,
  ChipSelect,
  ElasticTabs,
  KeyPressButton,
  Odometer,
  TiltCard,
} from './dawnui';
import QuestionBlock from './QuestionBlock';
import { ChemText } from '../utils/katex';
import { isDue, recordKey, todayString } from '../utils/review';

function buildPool(chapters, selectedChIds, mode, records) {
  const today = todayString();
  const pool = [];
  chapters
    .filter((ch) => selectedChIds.includes(ch.id))
    .forEach((ch) => {
      ch.lessons.forEach((lesson) => {
        const key = recordKey(ch, lesson);
        const rec = records[key];
        const isWrong = Boolean(rec?.wrong);
        const isDueNow = isDue(rec?.review, today);

        if (mode === 'wrong') {
          if (isWrong && lesson.practice) {
            pool.push({
              id: `${key}::practice`,
              recordKey: key,
              chapter: ch,
              lesson,
              qType: 'practice',
              badge: '错题再练',
              question: lesson.practice,
            });
          }
          return;
        }
        if (mode === 'due') {
          if (isDueNow && lesson.check) {
            pool.push({
              id: `${key}::check`,
              recordKey: key,
              chapter: ch,
              lesson,
              qType: 'check',
              badge: '到期回忆',
              question: lesson.check,
            });
          }
          return;
        }

        if ((mode === 'practice' || mode === 'all') && lesson.practice) {
          pool.push({
            id: `${key}::practice`,
            recordKey: key,
            chapter: ch,
            lesson,
            qType: 'practice',
            badge: '独立练习',
            question: lesson.practice,
          });
        }
        if ((mode === 'check' || mode === 'all') && lesson.check) {
          pool.push({
            id: `${key}::check`,
            recordKey: key,
            chapter: ch,
            lesson,
            qType: 'check',
            badge: '闭卷回忆',
            question: lesson.check,
          });
        }
      });
    });
  return pool;
}

export default function QuizMode({
  chapters,
  records,
  initialChapterId = null,
  initialMode = 'practice',
  savedSession = null,
  onSessionChange,
  wrongCount,
  dueCount,
  onRecordResult,
  onOpenWrongBook,
  onExit,
}) {
  const allQuestionsMap = useMemo(() => {
    const full = buildPool(
      chapters,
      chapters.map((c) => c.id),
      'all',
      records
    );
    return new Map(full.map((q) => [q.id, q]));
  }, [chapters, records]);

  const restoredQuestions = useMemo(() => {
    if (!savedSession || !Array.isArray(savedSession.questionIds)) return [];
    return savedSession.questionIds.map((id) => allQuestionsMap.get(id)).filter(Boolean);
  }, [savedSession, allQuestionsMap]);

  const hasSavedActive =
    savedSession &&
    (savedSession.phase === 'playing' || savedSession.phase === 'summary') &&
    restoredQuestions.length > 0;

  const [phase, setPhase] = useState(() => (hasSavedActive ? savedSession.phase : 'setup'));
  const [selectedChapters, setSelectedChapters] = useState(() => {
    if (savedSession?.selectedChapters?.length) return savedSession.selectedChapters;
    return initialChapterId ? [initialChapterId] : chapters.map((c) => c.id);
  });
  const [mode, setMode] = useState(() => savedSession?.mode || initialMode);
  const [countChoice, setCountChoice] = useState(() => savedSession?.countChoice || 10);

  const [questions, setQuestions] = useState(() => (hasSavedActive ? restoredQuestions : []));
  const [currentIdx, setCurrentIdx] = useState(() =>
    hasSavedActive
      ? Math.min(Math.max(0, savedSession.currentIdx || 0), restoredQuestions.length - 1)
      : 0
  );
  const [pickedMap, setPickedMap] = useState(() =>
    hasSavedActive && savedSession.pickedMap ? savedSession.pickedMap : {}
  );
  const [showWrongReview, setShowWrongReview] = useState(() =>
    Boolean(hasSavedActive && savedSession.showWrongReview)
  );

  useEffect(() => {
    const correctNow = questions.reduce(
      (acc, q, i) => acc + (pickedMap[i] === q.question.answer ? 1 : 0),
      0
    );
    const answeredNow = Object.keys(pickedMap).length;
    onSessionChange?.({
      phase,
      selectedChapters,
      mode,
      countChoice,
      questionIds: questions.map((q) => q.id),
      currentIdx,
      pickedMap,
      showWrongReview,
      total: questions.length,
      answeredCount: answeredNow,
      correctCount: correctNow,
    });
  }, [
    phase,
    selectedChapters,
    mode,
    countChoice,
    questions,
    currentIdx,
    pickedMap,
    showWrongReview,
    onSessionChange,
  ]);

  const availablePool = useMemo(
    () => buildPool(chapters, selectedChapters, mode, records),
    [chapters, selectedChapters, mode, records]
  );

  const modeTabs = useMemo(
    () => [
      { id: 'practice', label: '独立练习 (54)' },
      { id: 'check', label: '闭卷回忆 (54)' },
      { id: 'all', label: '混合全部 (108)' },
      { id: 'wrong', label: `仅刷错题 (${wrongCount})` },
      { id: 'due', label: `今日待复习 (${dueCount})` },
    ],
    [wrongCount, dueCount]
  );

  const countTabs = useMemo(
    () => [
      { id: '5', label: '5 题速测' },
      { id: '10', label: '10 题标准' },
      { id: '20', label: '20 题强化' },
      { id: '999', label: `全部 (${availablePool.length})` },
    ],
    [availablePool.length]
  );

  const toggleChapter = (id) => {
    setSelectedChapters((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const handleStart = () => {
    if (!availablePool.length) return;
    const shuffled = [...availablePool].sort(() => Math.random() - 0.5);
    const chosen = countChoice >= 999 ? shuffled : shuffled.slice(0, countChoice);
    setQuestions(chosen);
    setCurrentIdx(0);
    setPickedMap({});
    setShowWrongReview(false);
    setPhase('playing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const total = questions.length;
  const correctCount = questions.reduce(
    (acc, q, i) => acc + (pickedMap[i] === q.question.answer ? 1 : 0),
    0
  );
  const wrongItems = questions
    .map((q, i) => ({ q, i, picked: pickedMap[i] }))
    .filter(({ q, picked }) => Number.isInteger(picked) && picked !== q.question.answer);

  const currentQ = questions[currentIdx];
  const currentPicked = pickedMap[currentIdx];
  const isLocked = Number.isInteger(currentPicked);

  const handlePick = (optIdx) => {
    if (isLocked || !currentQ) return;
    setPickedMap((prev) => ({ ...prev, [currentIdx]: optIdx }));
    const isRight = optIdx === currentQ.question.answer;
    onRecordResult?.(currentQ.recordKey, isRight, mode === 'due' ? 'due' : 'lesson');
  };

  const handleNext = () => {
    if (currentIdx + 1 < total) {
      setCurrentIdx((i) => i + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setPhase('summary');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (phase === 'setup') {
    return (
      <div className="quiz-shell rb-page-enter">
        <TiltCard className="quiz-setup-card" tiltStrength={2.5} glareColor="rgba(45, 212, 191, 0.16)">
          <div className="quiz-setup-head">
            <span className="mol3d-icon-badge" aria-hidden="true">
              <Target size={20} strokeWidth={2} />
            </span>
            <div>
              <h1 className="dawn-grad-title">一题一屏 · 沉浸刷题模式</h1>
              <p>自选章节与题量，选对变绿、选错变红并滑出解析，自动同步到间隔复习与错题本。</p>
            </div>
          </div>

          <div className="quiz-setup-section">
            <div className="quiz-setup-label">
              <span>1. 选择章节范围</span>
              <KeyPressButton
                variant="ghost"
                weight="light"
                size="sm"
                style={{ marginBottom: 0 }}
                onClick={() =>
                  setSelectedChapters(
                    selectedChapters.length === chapters.length
                      ? [chapters[0].id]
                      : chapters.map((c) => c.id)
                  )
                }
              >
                {selectedChapters.length === chapters.length ? '只选第一章' : '全选五章'}
              </KeyPressButton>
            </div>
            <div className="quiz-chip-grid">
              {chapters.map((ch, idx) => (
                <ChipSelect
                  key={ch.id}
                  selected={selectedChapters.includes(ch.id)}
                  onClick={() => toggleChapter(ch.id)}
                >
                  0{idx + 1} {ch.title}
                </ChipSelect>
              ))}
            </div>
          </div>

          <div className="quiz-setup-section">
            <div className="quiz-setup-label">
              <span>2. 选择题型范围</span>
            </div>
            <ElasticTabs
              tabs={modeTabs}
              activeId={mode}
              onChange={setMode}
              ariaLabel="题型范围"
            />
          </div>

          <div className="quiz-setup-section">
            <div className="quiz-setup-label">
              <span>3. 选择本轮题量（当前匹配：{availablePool.length} 题）</span>
            </div>
            <ElasticTabs
              tabs={countTabs}
              activeId={String(countChoice)}
              onChange={(id) => setCountChoice(Number(id))}
              ariaLabel="本轮题量"
            />
          </div>

          <div className="quiz-setup-actions">
            <KeyPressButton
              variant="primary"
              weight="light"
              disabled={availablePool.length === 0}
              onClick={handleStart}
            >
              <Play size={16} strokeWidth={2.2} />
              <span>
                {availablePool.length === 0
                  ? '当前筛选暂无题目'
                  : `开始刷题（${Math.min(countChoice, availablePool.length)} 题）`}
              </span>
            </KeyPressButton>
            <KeyPressButton variant="secondary" weight="light" onClick={onExit}>
              返回总览
            </KeyPressButton>
          </div>
        </TiltCard>
      </div>
    );
  }

  if (phase === 'summary') {
    const pct = total ? Math.round((correctCount / total) * 100) : 0;
    return (
      <div className="quiz-shell rb-page-enter">
        <TiltCard className="quiz-setup-card" tiltStrength={2.5} glareColor="rgba(16, 185, 129, 0.16)">
          <div className="quiz-summary-left">
            <div className="quiz-trophy-badge" aria-hidden="true">
              <Award size={24} strokeWidth={2} />
            </div>
            <div>
              <h1 style={{ fontSize: 26 }}>
                本轮刷题完成 · 得分 <Odometer value={correctCount} /> / {total}（
                <Odometer value={pct} suffix="%" />）
              </h1>
              <p style={{ color: 'var(--ink-2)', marginTop: 4 }}>
                答对 {correctCount} 题，答错 {wrongItems.length} 题，记忆间隔与错题本已自动更新。
              </p>
            </div>
          </div>

          <div className="quiz-setup-actions">
            {wrongItems.length > 0 && (
              <KeyPressButton
                variant="primary"
                weight="light"
                onClick={() => setShowWrongReview((v) => !v)}
              >
                <AlertCircle size={15} strokeWidth={2.2} />
                <span>{showWrongReview ? '收起本轮错题' : `错题回顾 (${wrongItems.length})`}</span>
              </KeyPressButton>
            )}
            <KeyPressButton variant="secondary" weight="light" onClick={onOpenWrongBook}>
              打开全局错题本
            </KeyPressButton>
            <KeyPressButton variant="ghost" weight="light" onClick={() => setPhase('setup')}>
              <RotateCcw size={14} strokeWidth={2} />
              <span>重新选题再练</span>
            </KeyPressButton>
          </div>

          {showWrongReview && wrongItems.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 10 }}>
              {wrongItems.map(({ q, i }) => (
                <div key={q.id} className="example-box">
                  <div className="source" style={{ marginTop: 0 }}>
                    第 {i + 1} 题 · {q.chapter.title} · {q.lesson.title}（{q.badge}）
                  </div>
                  <p className="question">
                    <ChemText text={q.question.question} />
                  </p>
                  <div className="feedback wrong">
                    <strong>
                      正确答案 {String.fromCharCode(65 + q.question.answer)}：
                      <ChemText text={q.question.options[q.question.answer]} />
                    </strong>
                    <br />
                    <ChemText text={q.question.feedback} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </TiltCard>
      </div>
    );
  }

  const pct = total ? Math.round((correctCount / total) * 100) : 0;
  const questionSegments = questions.map((q, i) => ({
    id: q.id,
    label: `第 ${i + 1} 题 · ${q.lesson.title}`,
    ratio: Number.isInteger(pickedMap[i]) ? 1 : i === currentIdx ? 0.35 : 0,
  }));

  return (
    <div className="quiz-shell rb-page-enter">
      <div className="quiz-score-bar glass-card quiz-top-bar">
        <div className="quiz-score-metrics">
          <div className="quiz-metric">
            <span>题目进度</span>
            <strong>
              <Odometer value={currentIdx + 1} /> / {total}
            </strong>
          </div>
          <div className="quiz-metric is-ok">
            <span>答对</span>
            <strong>
              <Odometer value={correctCount} />
            </strong>
          </div>
          <div className="quiz-metric is-err">
            <span>答错</span>
            <strong>
              <Odometer value={wrongItems.length} />
            </strong>
          </div>
          <div className="quiz-metric">
            <span>得分</span>
            <strong>
              <Odometer value={pct} suffix="%" />
            </strong>
          </div>
        </div>
        <div className="quiz-track-wrap" style={{ minWidth: 200 }}>
          <ChapterBar
            segments={questionSegments}
            onSelectSegment={(_, idx) => setCurrentIdx(idx)}
          />
        </div>
      </div>

      {currentQ && (
        <TiltCard
          key={currentQ.id}
          className="quiz-single-card rb-page-enter"
          tiltStrength={2}
          glareColor="rgba(45, 212, 191, 0.14)"
        >
          <div className="quiz-card-meta">
            <span className="chapter-num-pill">{currentQ.chapter.title}</span>
            <span className="meta-pill">{currentQ.lesson.title}</span>
            <span className="meta-pill">{currentQ.badge}</span>
          </div>

          <QuestionBlock
            question={currentQ.question}
            selected={currentPicked}
            onAnswer={handlePick}
          />

          <div className="quiz-single-footer">
            <KeyPressButton variant="secondary" weight="light" onClick={() => setPhase('setup')}>
              重新配置
            </KeyPressButton>
            {isLocked && (
              <KeyPressButton variant="primary" weight="light" onClick={handleNext}>
                <span>{currentIdx + 1 < total ? '下一题' : '查看总分与错题回顾'}</span>
                <ArrowRight size={15} strokeWidth={2} />
              </KeyPressButton>
            )}
          </div>
        </TiltCard>
      )}
    </div>
  );
}
