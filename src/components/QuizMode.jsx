import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Play,
  RotateCcw,
  Target,
} from 'lucide-react';
import SpotlightCard from './reactbits/SpotlightCard';
import GradientText from './reactbits/GradientText';
import Magnet from './reactbits/Magnet';
import CountUp from './reactbits/CountUp';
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
  wrongCount,
  dueCount,
  onRecordResult,
  onOpenWrongBook,
  onExit,
}) {
  const [phase, setPhase] = useState('setup'); // 'setup' | 'playing' | 'summary'
  const [selectedChapters, setSelectedChapters] = useState(() =>
    initialChapterId ? [initialChapterId] : chapters.map((c) => c.id)
  );
  const [mode, setMode] = useState(initialMode); // 'practice' | 'check' | 'all' | 'wrong' | 'due'
  const [countChoice, setCountChoice] = useState(10);

  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [pickedMap, setPickedMap] = useState({});
  const [showWrongReview, setShowWrongReview] = useState(false);

  const availablePool = useMemo(
    () => buildPool(chapters, selectedChapters, mode, records),
    [chapters, selectedChapters, mode, records]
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
  const answeredCount = Object.keys(pickedMap).length;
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
        <SpotlightCard className="quiz-setup-card glass-card" spotlightColor="rgba(45, 212, 191, 0.16)">
          <div className="quiz-setup-head">
            <span className="mol3d-icon-badge" aria-hidden="true">
              <Target size={20} strokeWidth={2} />
            </span>
            <div>
              <h1>
                <GradientText variant="teal">一题一屏 · 沉浸刷题模式</GradientText>
              </h1>
              <p>自选章节与题量，选对变绿、选错变红并滑出解析，自动同步到间隔复习与错题本。</p>
            </div>
          </div>

          <div className="quiz-setup-section">
            <div className="quiz-setup-label">
              <span>1. 选择章节范围</span>
              <button
                type="button"
                className="mini-toggle-btn"
                onClick={() =>
                  setSelectedChapters(
                    selectedChapters.length === chapters.length
                      ? [chapters[0].id]
                      : chapters.map((c) => c.id)
                  )
                }
              >
                {selectedChapters.length === chapters.length ? '只选第一章' : '全选五章'}
              </button>
            </div>
            <div className="quiz-chip-grid">
              {chapters.map((ch, idx) => {
                const on = selectedChapters.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    className={`quiz-pill ${on ? 'is-active' : ''}`}
                    onClick={() => toggleChapter(ch.id)}
                  >
                    0{idx + 1} {ch.title}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="quiz-setup-section">
            <div className="quiz-setup-label">
              <span>2. 选择题型范围</span>
            </div>
            <div className="quiz-chip-grid">
              <button
                type="button"
                className={`quiz-pill ${mode === 'practice' ? 'is-active' : ''}`}
                onClick={() => setMode('practice')}
              >
                独立练习（54 题）
              </button>
              <button
                type="button"
                className={`quiz-pill ${mode === 'check' ? 'is-active' : ''}`}
                onClick={() => setMode('check')}
              >
                闭卷回忆（54 题）
              </button>
              <button
                type="button"
                className={`quiz-pill ${mode === 'all' ? 'is-active' : ''}`}
                onClick={() => setMode('all')}
              >
                混合全部（108 题）
              </button>
              <button
                type="button"
                className={`quiz-pill ${mode === 'wrong' ? 'is-active' : ''}`}
                onClick={() => setMode('wrong')}
              >
                仅刷错题（{wrongCount}）
              </button>
              <button
                type="button"
                className={`quiz-pill ${mode === 'due' ? 'is-active' : ''}`}
                onClick={() => setMode('due')}
              >
                今日待复习（{dueCount}）
              </button>
            </div>
          </div>

          <div className="quiz-setup-section">
            <div className="quiz-setup-label">
              <span>3. 选择本轮题量（当前匹配：{availablePool.length} 题）</span>
            </div>
            <div className="quiz-chip-grid">
              {[
                [5, '5 题速测'],
                [10, '10 题标准'],
                [20, '20 题强化'],
                [999, `全部 (${availablePool.length} 题)`],
              ].map(([num, label]) => (
                <button
                  key={num}
                  type="button"
                  className={`quiz-pill ${countChoice === num ? 'is-active' : ''}`}
                  onClick={() => setCountChoice(num)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="quiz-setup-actions">
            <Magnet strength={0.18}>
              <button
                type="button"
                className="button primary"
                disabled={availablePool.length === 0}
                onClick={handleStart}
              >
                <Play size={16} strokeWidth={2.2} />
                <span>
                  {availablePool.length === 0
                    ? '当前筛选暂无题目'
                    : `开始刷题（${Math.min(countChoice, availablePool.length)} 题）`}
                </span>
              </button>
            </Magnet>
            <button type="button" className="button secondary" onClick={onExit}>
              返回总览
            </button>
          </div>
        </SpotlightCard>
      </div>
    );
  }

  if (phase === 'summary') {
    const pct = total ? Math.round((correctCount / total) * 100) : 0;
    return (
      <div className="quiz-shell rb-page-enter">
        <SpotlightCard className="quiz-setup-card glass-card" spotlightColor="rgba(52, 211, 153, 0.16)">
          <div className="quiz-summary-left">
            <div className="quiz-trophy-badge" aria-hidden="true">
              <Award size={24} strokeWidth={2} />
            </div>
            <div>
              <h1 style={{ fontSize: 26 }}>
                本轮刷题完成 · 得分 <CountUp to={correctCount} /> / {total}（
                <CountUp to={pct} />%）
              </h1>
              <p style={{ color: 'var(--ink-2)', marginTop: 4 }}>
                答对 {correctCount} 题，答错 {wrongItems.length} 题，记忆间隔与错题本已自动更新。
              </p>
            </div>
          </div>

          <div className="quiz-setup-actions">
            {wrongItems.length > 0 && (
              <Magnet strength={0.16}>
                <button
                  type="button"
                  className="button primary"
                  onClick={() => setShowWrongReview((v) => !v)}
                >
                  <AlertCircle size={15} strokeWidth={2.2} />
                  <span>{showWrongReview ? '收起本轮错题' : `错题回顾 (${wrongItems.length})`}</span>
                </button>
              </Magnet>
            )}
            <button type="button" className="button secondary" onClick={onOpenWrongBook}>
              打开全局错题本
            </button>
            <button type="button" className="button secondary" onClick={() => setPhase('setup')}>
              <RotateCcw size={14} strokeWidth={2} />
              <span>重新选题再练</span>
            </button>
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
        </SpotlightCard>
      </div>
    );
  }

  const ratio = total ? answeredCount / total : 0;
  const pct = total ? Math.round((correctCount / total) * 100) : 0;

  return (
    <div className="quiz-shell rb-page-enter">
      <div className="quiz-score-bar glass-card quiz-top-bar">
        <div className="quiz-score-metrics">
          <div className="quiz-metric">
            <span>题目进度</span>
            <strong>
              {currentIdx + 1} / {total}
            </strong>
          </div>
          <div className="quiz-metric is-ok">
            <span>答对</span>
            <strong>
              <CountUp to={correctCount} />
            </strong>
          </div>
          <div className="quiz-metric is-err">
            <span>答错</span>
            <strong>
              <CountUp to={wrongItems.length} />
            </strong>
          </div>
          <div className="quiz-metric">
            <span>得分</span>
            <strong>
              <CountUp to={pct} />%
            </strong>
          </div>
        </div>
        <div className="quiz-track-wrap">
          <div className="quiz-track">
            <div className="quiz-fill" style={{ transform: `scaleX(${ratio})` }} />
          </div>
        </div>
      </div>

      {currentQ && (
        <SpotlightCard
          key={currentQ.id}
          className="quiz-single-card glass-card rb-page-enter"
          spotlightColor="rgba(45, 212, 191, 0.14)"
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
            <button type="button" className="button secondary" onClick={() => setPhase('setup')}>
              重新配置
            </button>
            {isLocked && (
              <Magnet strength={0.16}>
                <button type="button" className="button primary" onClick={handleNext}>
                  <span>{currentIdx + 1 < total ? '下一题' : '查看总分与错题回顾'}</span>
                  <ArrowRight size={15} strokeWidth={2} />
                </button>
              </Magnet>
            )}
          </div>
        </SpotlightCard>
      )}
    </div>
  );
}
