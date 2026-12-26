import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Atom,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  FlaskConical,
  Layers,
  PenLine,
  Play,
  RefreshCw,
  RotateCcw,
  Target,
} from 'lucide-react';
import courseData from './data/courseData.json';
import {
  STORAGE_KEY,
  examCountdownText,
  isDue,
  loadProgress,
  recordKey,
  scheduleReview,
  todayString,
} from './utils/review';
import AuroraBackground from './components/reactbits/AuroraBackground';
import BlurText from './components/reactbits/BlurText';
import GradientText from './components/reactbits/GradientText';
import SpotlightCard from './components/reactbits/SpotlightCard';
import Magnet from './components/reactbits/Magnet';
import CountUp from './components/reactbits/CountUp';
import ScrollReveal from './components/reactbits/ScrollReveal';
import TopNav from './components/TopNav';
import Mol3DLab from './components/mol3d/Mol3DLab';
import QuestionBlock from './components/QuestionBlock';
import ExampleBlock from './components/ExampleBlock';
import QuizMode from './components/QuizMode';
import BackupModal from './components/BackupModal';
import { ChemText } from './utils/katex';

const STUDY_STAGES = [
  ['12/26–27', '第一章'],
  ['12/28–29', '第二章'],
  ['12/30–31', '第三章'],
  ['1/1–3', '第四章'],
  ['1/4–5', '第五章'],
  ['1/6–7', '混合练习与错题复盘'],
];

export default function App() {
  const chapters = courseData.chapters || [];
  const [progress, setProgress] = useState(() => loadProgress(chapters));
  // Layered views: 'home' | 'chapter' | 'mol3d' | 'quiz' | 'wrongbook'
  const [view, setView] = useState('home');
  const [historyStack, setHistoryStack] = useState([]);
  const [chapterId, setChapterId] = useState(() => chapters[0]?.id || '');
  // Single-open accordion memory per chapter: { [chapterId]: lessonId | '__summary__' | null }
  const [expandedByChapter, setExpandedByChapter] = useState({});
  // Transient per-lesson interactive state
  const [answersByLesson, setAnswersByLesson] = useState({});
  const [exampleVisByLesson, setExampleVisByLesson] = useState({});
  const [quizInit, setQuizInit] = useState({ chapterId: null, mode: 'practice' });
  const [wrongTab, setWrongTab] = useState('wrong'); // 'wrong' | 'due'
  const [backupOpen, setBackupOpen] = useState(false);

  const scrollMemoryRef = useRef({});

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore
    }
  }, [progress]);

  const allLessons = useMemo(
    () =>
      chapters.flatMap((ch) =>
        ch.lessons.map((lesson) => ({
          chapter: ch,
          lesson,
          key: recordKey(ch, lesson),
        }))
      ),
    [chapters]
  );

  const chapter = useMemo(
    () => chapters.find((c) => String(c.id) === String(chapterId)) || chapters[0],
    [chapters, chapterId]
  );

  const today = todayString();
  const dueList = useMemo(
    () => allLessons.filter((item) => isDue(progress.records[item.key]?.review, today)),
    [allLessons, progress.records, today]
  );
  const wrongList = useMemo(
    () => allLessons.filter((item) => progress.records[item.key]?.wrong),
    [allLessons, progress.records]
  );
  const finishedCount = useMemo(
    () => allLessons.filter((item) => progress.records[item.key]?.completed).length,
    [allLessons, progress.records]
  );

  const currentViewKey = view === 'chapter' ? `chapter:${chapterId}` : view;

  const navigateTo = (nextView, opts = {}) => {
    scrollMemoryRef.current[currentViewKey] = window.scrollY;
    setHistoryStack((prev) => [...prev, { view, chapterId, scrollY: window.scrollY }]);
    if (opts.chapterId) setChapterId(opts.chapterId);
    if (opts.expandKey !== undefined) {
      const cid = opts.chapterId || chapterId;
      setExpandedByChapter((prev) => ({ ...prev, [cid]: opts.expandKey }));
    }
    if (opts.quizInit) setQuizInit(opts.quizInit);
    if (opts.wrongTab) setWrongTab(opts.wrongTab);
    setView(nextView);

    if (opts.scrollTargetId) {
      setTimeout(() => {
        const el = document.getElementById(opts.scrollTargetId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } else {
      requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
    }
  };

  const navigateBack = () => {
    scrollMemoryRef.current[currentViewKey] = window.scrollY;
    setHistoryStack((prev) => {
      if (prev.length === 0) {
        setView('home');
        const y = scrollMemoryRef.current.home || 0;
        requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'auto' }));
        return [];
      }
      const last = prev[prev.length - 1];
      if (last.chapterId) setChapterId(last.chapterId);
      setView(last.view);
      requestAnimationFrame(() =>
        window.scrollTo({ top: last.scrollY ?? 0, behavior: 'auto' })
      );
      return prev.slice(0, -1);
    });
  };

  const jumpHome = () => {
    scrollMemoryRef.current[currentViewKey] = window.scrollY;
    setHistoryStack([]);
    setView('home');
    const y = scrollMemoryRef.current.home || 0;
    requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'auto' }));
  };

  const updateRecordByKey = (rKey, correct, modeType = 'lesson') => {
    setProgress((prev) => {
      const prevRec = prev.records[rKey] || {};
      const nextRec = {
        ...prevRec,
        review: scheduleReview(prevRec.review || null, correct, todayString()),
      };
      if (modeType !== 'due' || !correct) {
        nextRec.wrong = !correct;
      }
      if (correct && modeType !== 'due') {
        nextRec.completed = true;
      }
      return {
        ...prev,
        records: { ...prev.records, [rKey]: nextRec },
      };
    });
  };

  const handleLessonAnswer = (ch, lesson, qKind, optIdx) => {
    const rKey = recordKey(ch, lesson);
    const ansKey = `${rKey}::${qKind}`;
    if (Number.isInteger(answersByLesson[ansKey])) return;
    const question = lesson[qKind];
    if (!question || optIdx < 0 || optIdx >= question.options.length) return;
    setAnswersByLesson((prev) => ({ ...prev, [ansKey]: optIdx }));
    if (qKind === 'practice') {
      updateRecordByKey(rKey, optIdx === question.answer, 'lesson');
    }
  };

  const handleRetryPractice = (ch, lesson) => {
    const ansKey = `${recordKey(ch, lesson)}::practice`;
    setAnswersByLesson((prev) => {
      const copy = { ...prev };
      delete copy[ansKey];
      return copy;
    });
  };

  const expandedKey = expandedByChapter[chapter?.id] || null;
  const activeExpandedLesson =
    view === 'chapter' && expandedKey && expandedKey !== '__summary__'
      ? chapter?.lessons?.find((l) => String(l.id) === String(expandedKey))
      : null;

  const breadcrumbs = useMemo(() => {
    const list = [{ label: '总览', onClick: view === 'home' ? null : jumpHome }];
    if (view === 'chapter' && chapter) {
      const idx = chapters.indexOf(chapter) + 1;
      list.push({
        label: `第 ${idx} 章 ${chapter.title}`,
        onClick: expandedKey
          ? () => setExpandedByChapter((prev) => ({ ...prev, [chapter.id]: null }))
          : null,
      });
      if (expandedKey === '__summary__') {
        list.push({ label: '本章总结与公式清单' });
      } else if (activeExpandedLesson) {
        list.push({ label: activeExpandedLesson.title });
      }
    } else if (view === 'mol3d') {
      list.push({ label: '3D 分子实验室' });
    } else if (view === 'quiz') {
      list.push({ label: '一题一屏做题模式' });
    } else if (view === 'wrongbook') {
      list.push({ label: '错题本与待复习' });
    }
    return list;
  }, [view, chapter, chapters, expandedKey, activeExpandedLesson]);

  const overallRatio = allLessons.length ? finishedCount / allLessons.length : 0;
  const reviewItemsToShow = wrongTab === 'wrong' ? wrongList : dueList;

  return (
    <>
      <AuroraBackground theme="teal" />
      <div className="wj-shell">
        <TopNav
          chapters={chapters}
          breadcrumbs={breadcrumbs}
          canGoBack={view !== 'home'}
          onGoBack={navigateBack}
          onSelectResult={(item) =>
            navigateTo('chapter', {
              chapterId: item.chId,
              expandKey: item.lessonId,
              scrollTargetId: `acc-${item.lessonId}`,
            })
          }
          onOpenBackup={() => setBackupOpen(true)}
        />

        <main className="layered-main">
          {/* ========== VIEW 1: HOME OVERVIEW (Clean Cards Only, Zero Text Wall) ========== */}
          {view === 'home' && (
            <div className="home-view rb-page-enter" key="view-home">
              <section className="home-hero">
                <div className="home-hero-top">
                  <div className="home-eyebrow">
                    <FlaskConical size={14} strokeWidth={2} />
                    <span>INORGANIC CHEMISTRY · 期末复习实验室</span>
                  </div>
                  <div className="date-chip">
                    <Clock size={14} strokeWidth={2} />
                    <span>{examCountdownText()}</span>
                  </div>
                </div>

                <h1 className="home-title">
                  <BlurText text="无机化学" stepDelay={30} />{' '}
                  <GradientText variant="teal">
                    <BlurText text="复习实验室" stepDelay={34} />
                  </GradientText>
                </h1>
                <p className="home-subtitle">
                  按五章 54 个核心知识点逐节展开学习，随时切入一题一屏刷题、间隔复习或 3D 分子构型实验。
                </p>

                <div className="home-stat-strip glass-card">
                  <div className="home-stat-item">
                    <span>总完成进度</span>
                    <strong>
                      <CountUp to={finishedCount} /> / {allLessons.length} 小节
                    </strong>
                  </div>
                  <div className="home-stat-item">
                    <span>今日待复习</span>
                    <strong>
                      <CountUp to={dueList.length} /> 个
                    </strong>
                  </div>
                  <div className="home-stat-item">
                    <span>错题待练</span>
                    <strong style={{ color: wrongList.length ? 'var(--err-border)' : undefined }}>
                      <CountUp to={wrongList.length} /> 个
                    </strong>
                  </div>
                  <div className="quiz-track-wrap">
                    <div className="quiz-track">
                      <div className="quiz-fill" style={{ transform: `scaleX(${overallRatio})` }} />
                    </div>
                  </div>
                </div>
              </section>

              {/* Feature Entry Cards */}
              <section className="home-section">
                <div className="home-section-head">
                  <h2>快捷功能入口</h2>
                  <span>3D 实验、沉浸刷题与错题复盘</span>
                </div>
                <div className="entry-cards-grid">
                  <ScrollReveal delay={0}>
                    <SpotlightCard
                      as="button"
                      type="button"
                      className="entry-card glass-card glass-card-hover"
                      spotlightColor="rgba(45, 212, 191, 0.20)"
                      onClick={() => navigateTo('mol3d')}
                    >
                      <div className="entry-card-top">
                        <span className="mol3d-icon-badge" aria-hidden="true">
                          <Atom size={20} strokeWidth={2} />
                        </span>
                        <ArrowRight size={17} strokeWidth={2} className="entry-arrow" />
                      </div>
                      <h3>3D 分子实验室</h3>
                      <p>7 种 VSEPR 典型空间构型球棍模型，自由旋转缩放并对照键角与杂化。</p>
                    </SpotlightCard>
                  </ScrollReveal>

                  <ScrollReveal delay={60}>
                    <SpotlightCard
                      as="button"
                      type="button"
                      className="entry-card glass-card glass-card-hover"
                      spotlightColor="rgba(129, 140, 248, 0.20)"
                      onClick={() =>
                        navigateTo('quiz', {
                          quizInit: { chapterId: null, mode: 'practice' },
                        })
                      }
                    >
                      <div className="entry-card-top">
                        <span className="mol3d-icon-badge" aria-hidden="true">
                          <Target size={20} strokeWidth={2} />
                        </span>
                        <ArrowRight size={17} strokeWidth={2} className="entry-arrow" />
                      </div>
                      <h3>一题一屏做题模式</h3>
                      <p>自选章节与题量，即选即锁、红绿判分并滑出解析，顶部实时进度条。</p>
                    </SpotlightCard>
                  </ScrollReveal>

                  <ScrollReveal delay={120}>
                    <SpotlightCard
                      as="button"
                      type="button"
                      className="entry-card glass-card glass-card-hover"
                      spotlightColor="rgba(244, 63, 94, 0.20)"
                      onClick={() => navigateTo('wrongbook', { wrongTab: 'wrong' })}
                    >
                      <div className="entry-card-top">
                        <span
                          className="mol3d-icon-badge"
                          style={{
                            background: 'linear-gradient(135deg, #e11d48 0%, #f43f5e 100%)',
                          }}
                          aria-hidden="true"
                        >
                          <PenLine size={20} strokeWidth={2} />
                        </span>
                        <span className="entry-count-badge num-tab">
                          错题 <CountUp to={wrongList.length} /> · 待复习 <CountUp to={dueList.length} />
                        </span>
                      </div>
                      <h3>错题本与今日复习</h3>
                      <p>集中回顾答错与到期的知识点，支持一键进入错题/到期专项复测。</p>
                    </SpotlightCard>
                  </ScrollReveal>
                </div>
              </section>

              {/* Chapter Cards Grid */}
              <section className="home-section">
                <div className="home-section-head">
                  <h2>教材章节总览</h2>
                  <span>点击章节进入子目录列表</span>
                </div>
                <div className="chapter-cards-grid">
                  {chapters.map((ch, idx) => {
                    const doneCnt = ch.lessons.filter(
                      (l) => progress.records[recordKey(ch, l)]?.completed
                    ).length;
                    const ratio = ch.lessons.length ? doneCnt / ch.lessons.length : 0;
                    return (
                      <ScrollReveal key={ch.id} delay={idx * 45}>
                        <SpotlightCard
                          as="button"
                          type="button"
                          className="chapter-card glass-card glass-card-hover"
                          spotlightColor="rgba(45, 212, 191, 0.18)"
                          onClick={() => navigateTo('chapter', { chapterId: ch.id })}
                        >
                          <div className="chapter-card-top">
                            <span className="chapter-num-pill num-tab">CHAPTER 0{idx + 1}</span>
                            <span className="chapter-page-pill">{ch.subtitle}</span>
                          </div>

                          <h3 className="chapter-card-title">{ch.title}</h3>

                          <div className="chapter-card-metrics">
                            <span className="meta-pill">
                              <Layers size={12} strokeWidth={2} />
                              <span>{ch.lessons.length} 个知识点</span>
                            </span>
                            <span className="meta-pill">
                              <BookOpen size={12} strokeWidth={2} />
                              <span>{ch.lessons.length * 2} 道自测题</span>
                            </span>
                          </div>

                          <div className="chapter-card-progress">
                            <div className="chapter-prog-head">
                              <span>掌握进度</span>
                              <strong className="num-tab">
                                {doneCnt} / {ch.lessons.length}（{Math.round(ratio * 100)}%）
                              </strong>
                            </div>
                            <div className="quiz-track">
                              <div className="quiz-fill" style={{ transform: `scaleX(${ratio})` }} />
                            </div>
                          </div>
                        </SpotlightCard>
                      </ScrollReveal>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* ========== VIEW 2: CHAPTER SUBDIRECTORY (Single-Open Accordion) ========== */}
          {view === 'chapter' && chapter && (
            <div className="layered-page rb-page-enter" key={`view-chapter-${chapter.id}`}>
              <SpotlightCard
                as="section"
                className="chapter-hero-compact glass-card"
                spotlightColor="rgba(45, 212, 191, 0.14)"
              >
                <div style={{ minWidth: 0 }}>
                  <div className="home-eyebrow" style={{ marginBottom: 6 }}>
                    <BookOpen size={13} strokeWidth={2} />
                    <span>{chapter.source}</span>
                  </div>
                  <h1>
                    <GradientText variant="teal">
                      <BlurText key={chapter.id} text={chapter.title} stepDelay={28} />
                    </GradientText>
                  </h1>
                  <p style={{ marginTop: 6 }}>
                    {chapter.subtitle} · 共 {chapter.lessons.length} 个小节，点击小节展开详细讲解与跟做练习（每次仅展开一节）。
                  </p>
                </div>
                <Magnet strength={0.16}>
                  <button
                    type="button"
                    className="button primary"
                    onClick={() =>
                      navigateTo('quiz', {
                        quizInit: { chapterId: chapter.id, mode: 'practice' },
                      })
                    }
                  >
                    <Play size={15} strokeWidth={2.2} />
                    <span>本章刷题</span>
                  </button>
                </Magnet>
              </SpotlightCard>

              <div className="accordion-list">
                {chapter.lessons.map((lesson, idx) => {
                  const rKey = recordKey(chapter, lesson);
                  const rec = progress.records[rKey];
                  const completed = Boolean(rec?.completed);
                  const isWrong = Boolean(rec?.wrong);
                  const isOpen = String(expandedKey) === String(lesson.id);
                  const checkSelected = answersByLesson[`${rKey}::check`];
                  const practiceSelected = answersByLesson[`${rKey}::practice`];
                  const exVis = exampleVisByLesson[rKey] || 0;
                  const nextLesson = chapter.lessons[idx + 1];

                  return (
                    <ScrollReveal key={lesson.id} delay={Math.min(idx, 6) * 35}>
                      <div
                        id={`acc-${lesson.id}`}
                        className={`accordion-item glass-card ${isOpen ? 'is-open' : ''}`}
                      >
                        <button
                          type="button"
                          className="accordion-trigger"
                          aria-expanded={isOpen}
                          onClick={() =>
                            setExpandedByChapter((prev) => ({
                              ...prev,
                              [chapter.id]: isOpen ? null : lesson.id,
                            }))
                          }
                        >
                          <div className="acc-left">
                            <span
                              className={`acc-status-dot ${
                                completed ? 'is-done' : isWrong ? 'is-err' : ''
                              }`}
                            >
                              {completed ? (
                                <Check size={14} strokeWidth={2.8} />
                              ) : (
                                <span className="num-tab">{String(idx + 1).padStart(2, '0')}</span>
                              )}
                            </span>
                            <div className="acc-titles">
                              <strong><ChemText text={lesson.title} /></strong>
                              <small>概念讲解 · 闭卷回忆 · 分步例题 · 独立练习</small>
                            </div>
                          </div>

                          <div className="acc-right">
                            <span
                              className={`acc-badge ${
                                completed ? 'is-done' : isWrong ? 'is-err' : ''
                              }`}
                            >
                              {completed ? '已完成' : isWrong ? '待复盘' : '未完成'}
                            </span>
                            <ChevronDown size={18} strokeWidth={2} className="acc-chevron" />
                          </div>
                        </button>

                        {isOpen && (
                          <div className="accordion-body rb-page-enter">
                            <div className="lesson-body" style={{ padding: '18px 0 6px' }}>
                              <div className="step-label">01 / 理解概念</div>
                              <h3>先弄明白，再记住</h3>
                              <div className="explanation">
                                <ChemText text={lesson.explain} />
                              </div>
                              <div className="formula-block">
                                <strong>关键公式</strong>
                                <ChemText text={lesson.formula} as="div" className="formula-katex-line" />
                              </div>
                              <div className="memory-tip">
                                <b>记忆提示</b>
                                <ChemText text={lesson.remember} />
                              </div>

                              <div className="study-section">
                                <div className="step-label">02 / 闭卷回忆</div>
                                <h3>不看上面，你能回答吗？</h3>
                                <QuestionBlock
                                  question={lesson.check}
                                  selected={checkSelected}
                                  onAnswer={(i) => handleLessonAnswer(chapter, lesson, 'check', i)}
                                />
                              </div>

                              <div className="study-section">
                                <div className="step-label">03 / 跟着例题做</div>
                                <h3>一起走一遍解题思路</h3>
                                <ExampleBlock
                                  example={lesson.example}
                                  visibleCount={exVis}
                                  onReveal={() =>
                                    setExampleVisByLesson((prev) => ({
                                      ...prev,
                                      [rKey]: (prev[rKey] || 0) + 1,
                                    }))
                                  }
                                />
                              </div>

                              <div className="study-section">
                                <div className="step-label">04 / 独立练习</div>
                                <h3>换一道题，自己试试</h3>
                                <p className="notice">
                                  选定后即锁定选项并滑出解析，答对自动计入本节完成。
                                </p>
                                <QuestionBlock
                                  question={lesson.practice}
                                  selected={practiceSelected}
                                  onAnswer={(i) =>
                                    handleLessonAnswer(chapter, lesson, 'practice', i)
                                  }
                                />
                                <div className="panel-actions">
                                  <button
                                    type="button"
                                    className="button secondary"
                                    onClick={() => handleRetryPractice(chapter, lesson)}
                                  >
                                    <RotateCcw size={14} strokeWidth={2} />
                                    <span>再做一次</span>
                                  </button>
                                  {nextLesson && (
                                    <Magnet strength={0.16}>
                                      <button
                                        type="button"
                                        className="button primary"
                                        onClick={() => {
                                          setExpandedByChapter((prev) => ({
                                            ...prev,
                                            [chapter.id]: nextLesson.id,
                                          }));
                                          setTimeout(() => {
                                            const el = document.getElementById(
                                              `acc-${nextLesson.id}`
                                            );
                                            if (el)
                                              el.scrollIntoView({
                                                behavior: 'smooth',
                                                block: 'start',
                                              });
                                          }, 60);
                                        }}
                                      >
                                        <span>下一节：<ChemText text={nextLesson.title} /></span>
                                        <ArrowRight size={15} strokeWidth={2} />
                                      </button>
                                    </Magnet>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </ScrollReveal>
                  );
                })}

                {/* Chapter Formula Summary & Study Plan Accordion Row */}
                <ScrollReveal delay={200}>
                  <div
                    id="acc-__summary__"
                    className={`accordion-item glass-card ${
                      expandedKey === '__summary__' ? 'is-open' : ''
                    }`}
                  >
                    <button
                      type="button"
                      className="accordion-trigger"
                      aria-expanded={expandedKey === '__summary__'}
                      onClick={() =>
                        setExpandedByChapter((prev) => ({
                          ...prev,
                          [chapter.id]: expandedKey === '__summary__' ? null : '__summary__',
                        }))
                      }
                    >
                      <div className="acc-left">
                        <span className="acc-status-dot is-accent">
                          <Calendar size={15} strokeWidth={2.2} />
                        </span>
                        <div className="acc-titles">
                          <strong>本章公式总表与考前安排</strong>
                          <small>
                            汇总本章 {chapter.lessons.length} 条记忆口诀与核心公式 + 考前 6 阶段复习节奏
                          </small>
                        </div>
                      </div>
                      <div className="acc-right">
                        <ChevronDown size={18} strokeWidth={2} className="acc-chevron" />
                      </div>
                    </button>

                    {expandedKey === '__summary__' && (
                      <div className="accordion-body rb-page-enter" style={{ paddingTop: 18 }}>
                        <div className="chapter-summary" style={{ padding: 0, margin: '0 0 20px' }}>
                          <ul>
                            {chapter.lessons.map((l) => (
                              <li key={l.id}>
                                <strong><ChemText text={l.title} /></strong>
                                <span><ChemText text={l.remember} /></span>
                                <code><ChemText text={l.formula} /></code>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="study-plan glass-card" style={{ marginBottom: 0 }}>
                          <div className="plan-heading">
                            <strong>考前学习安排</strong>
                            <span>每天同时复习到期内容 · 可按自己的进度调整</span>
                          </div>
                          <div className="plan-stages">
                            {STUDY_STAGES.map(([dates, label]) => (
                              <div key={dates}>
                                <small>{dates}</small>
                                <strong>{label}</strong>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </ScrollReveal>
              </div>
            </div>
          )}

          {/* ========== VIEW 3: DEDICATED 3D MOLECULAR LAB ========== */}
          {view === 'mol3d' && (
            <div className="layered-page rb-page-enter" key="view-mol3d">
              <Mol3DLab spotlightColor="rgba(45, 212, 191, 0.16)" />
            </div>
          )}

          {/* ========== VIEW 4: ONE-QUESTION-PER-SCREEN QUIZ MODE ========== */}
          {view === 'quiz' && (
            <QuizMode
              key={`quiz-${quizInit.chapterId || 'all'}-${quizInit.mode}`}
              chapters={chapters}
              records={progress.records}
              initialChapterId={quizInit.chapterId}
              initialMode={quizInit.mode}
              wrongCount={wrongList.length}
              dueCount={dueList.length}
              onRecordResult={updateRecordByKey}
              onOpenWrongBook={() => navigateTo('wrongbook', { wrongTab: 'wrong' })}
              onExit={jumpHome}
            />
          )}

          {/* ========== VIEW 5: WRONG BOOK & DUE REVIEW ========== */}
          {view === 'wrongbook' && (
            <div className="layered-page rb-page-enter" key="view-wrongbook">
              <SpotlightCard
                as="section"
                className="chapter-hero-compact glass-card"
                spotlightColor="rgba(244, 63, 94, 0.14)"
              >
                <div>
                  <h1>
                    <GradientText variant="teal">错题本与今日待复习</GradientText>
                  </h1>
                  <p style={{ marginTop: 6 }}>
                    当前有 <strong>{wrongList.length}</strong> 个错题知识点、
                    <strong>{dueList.length}</strong> 个到期回忆知识点。
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="button secondary"
                    disabled={dueList.length === 0}
                    onClick={() =>
                      navigateTo('quiz', { quizInit: { chapterId: null, mode: 'due' } })
                    }
                  >
                    <RefreshCw size={14} strokeWidth={2} />
                    <span>到期回忆 ({dueList.length})</span>
                  </button>
                  <Magnet strength={0.16}>
                    <button
                      type="button"
                      className="button primary"
                      disabled={wrongList.length === 0}
                      onClick={() =>
                        navigateTo('quiz', { quizInit: { chapterId: null, mode: 'wrong' } })
                      }
                    >
                      <Play size={15} strokeWidth={2.2} />
                      <span>错题一题一屏复测 ({wrongList.length})</span>
                    </button>
                  </Magnet>
                </div>
              </SpotlightCard>

              <div className="quiz-chip-grid">
                <button
                  type="button"
                  className={`quiz-pill ${wrongTab === 'wrong' ? 'is-active' : ''}`}
                  onClick={() => setWrongTab('wrong')}
                >
                  <AlertCircle size={14} strokeWidth={2} />
                  <span>错题本 ({wrongList.length})</span>
                </button>
                <button
                  type="button"
                  className={`quiz-pill ${wrongTab === 'due' ? 'is-active' : ''}`}
                  onClick={() => setWrongTab('due')}
                >
                  <RefreshCw size={14} strokeWidth={2} />
                  <span>今日待复习 ({dueList.length})</span>
                </button>
              </div>

              {reviewItemsToShow.length === 0 ? (
                <div className="empty-state glass-card">
                  <CheckCircle2
                    size={32}
                    strokeWidth={1.8}
                    style={{ color: 'var(--ok-border)', marginBottom: 10 }}
                  />
                  <p style={{ fontWeight: 700, color: 'var(--ink-1)', marginBottom: 4 }}>
                    {wrongTab === 'wrong' ? '目前没有错题记录' : '今日待复习已全部清空'}
                  </p>
                  <p style={{ fontSize: 13 }}>在章节小节或刷题模式中答错的题会自动收录于此。</p>
                </div>
              ) : (
                <div className="accordion-list">
                  {reviewItemsToShow.map(({ chapter: ch, lesson: l, key }) => (
                    <SpotlightCard
                      key={key}
                      className="glass-card glass-card-hover"
                      style={{ padding: '18px 20px' }}
                      spotlightColor="rgba(45, 212, 191, 0.12)"
                    >
                      <div className="chapter-hero-compact" style={{ padding: 0, background: 'none', border: 0, boxShadow: 'none' }}>
                        <div>
                          <div className="meta-pill" style={{ marginBottom: 6 }}>
                            {ch.title}
                          </div>
                          <h3 style={{ fontSize: 17 }}><ChemText text={l.title} /></h3>
                          <p style={{ fontSize: 13, color: 'var(--ink-2)', marginTop: 4 }}>
                            <ChemText text={l.remember} />
                          </p>
                        </div>
                        <button
                          type="button"
                          className="button secondary"
                          onClick={() =>
                            navigateTo('chapter', {
                              chapterId: ch.id,
                              expandKey: l.id,
                              scrollTargetId: `acc-${l.id}`,
                            })
                          }
                        >
                          <span>定位到原小节</span>
                          <ArrowRight size={14} strokeWidth={2} />
                        </button>
                      </div>
                    </SpotlightCard>
                  ))}
                </div>
              )}
            </div>
          )}

          <footer>
            <span>复习实验室 · 分层聚焦，按自己的节奏向前一点</span>
            <span className="wj-footer-links">
              <span className="rb-credit">
                动效参考{' '}
                <a
                  href="https://github.com/DavidHDev/react-bits"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  React Bits
                </a>{' '}
                (MIT + Commons Clause, © David Haz)
              </span>
              <a
                href="https://www.aft.org/sites/default/files/dunlosky_0.pdf"
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <span>学习方法参考</span>
                <ArrowUpRight size={13} strokeWidth={2} />
              </a>
            </span>
          </footer>
        </main>

        <BackupModal
          open={backupOpen}
          progress={progress}
          chapters={chapters}
          onClose={() => setBackupOpen(false)}
          onImport={(next) => setProgress(next)}
        />
      </div>
    </>
  );
}
