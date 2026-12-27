import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Atom,
  BookOpen,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Database,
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
  clearStoredProgress,
  createDefaultProgress,
  examCountdownText,
  isDue,
  loadProgress,
  recordKey,
  saveProgressNow,
  scheduleReview,
  todayString,
} from './utils/review';
import AuroraBackground from './components/reactbits/AuroraBackground';
import {
  AccordionItem,
  BackToTop,
  ChapterBar,
  ElasticTabs,
  KeyPressButton,
  Odometer,
  TiltCard,
  ToastStack,
} from './components/dawnui';
import TopNav from './components/TopNav';
import Mol3DLab from './components/mol3d/Mol3DLab';
import QuestionBlock from './components/QuestionBlock';
import ExampleBlock from './components/ExampleBlock';
import QuizMode from './components/QuizMode';
import BackupModal from './components/BackupModal';
import {
  AppendixSearchView,
  FloatingCalculator,
  clearToolsState,
  createDefaultToolsState,
  loadToolsState,
  saveToolsState,
} from './components/tools';
import { ChemText } from './utils/katex';

const STUDY_STAGES = [
  ['12/26–27', '第一章'],
  ['12/28–29', '第二章'],
  ['12/30–31', '第三章'],
  ['1/1–3', '第四章'],
  ['1/4–5', '第五章'],
  ['1/6–7', '混合练习与错题复盘'],
];

function describeLastStudy(progress, chapters) {
  const ls = progress.lastStudy;
  if (!ls || !ls.view || ls.view === 'home') return null;
  if (ls.view === 'chapter') {
    const chIdx = chapters.findIndex((c) => String(c.id) === String(ls.chapterId));
    const ch = chIdx >= 0 ? chapters[chIdx] : chapters[0];
    if (!ch) return null;
    if (ls.expandKey === '__summary__') {
      return {
        title: `第 ${chIdx + 1} 章 ${ch.title} · 本章公式总表`,
        detail: '继续上次浏览的公式总表与考前安排',
      };
    }
    const lesson = ls.expandKey
      ? ch.lessons.find((l) => String(l.id) === String(ls.expandKey))
      : null;
    if (lesson) {
      return {
        title: `第 ${chIdx + 1} 章 ${ch.title} · ${lesson.title}`,
        detail: '继续上次展开的小节与练习（自动定位到上次滚动处）',
      };
    }
    return {
      title: `第 ${chIdx + 1} 章 ${ch.title} · 章节子目录`,
      detail: '继续浏览该章小节目录',
    };
  }
  if (ls.view === 'quiz') {
    const qs = progress.quizSession;
    if (qs && qs.phase === 'playing' && qs.total > 0) {
      return {
        title: `一题一屏刷题 · 第 ${(qs.currentIdx || 0) + 1} / ${qs.total} 题`,
        detail: `已答 ${qs.answeredCount || 0} 题 · 答对 ${qs.correctCount || 0} 题（绿/红标记已保留）`,
      };
    }
    if (qs && qs.phase === 'summary' && qs.total > 0) {
      return {
        title: `一题一屏刷题 · 本轮已完成（${qs.correctCount || 0}/${qs.total}）`,
        detail: '回到本轮得分总结与错题回顾',
      };
    }
    return { title: '一题一屏做题模式', detail: '继续上次的刷题配置' };
  }
  if (ls.view === 'wrongbook') {
    return { title: '错题本与今日待复习', detail: '继续上次的错题与到期复盘' };
  }
  if (ls.view === 'mol3d') {
    return { title: '3D 分子实验室', detail: '继续观察 7 种 VSEPR 空间构型' };
  }
  if (ls.view === 'appendix') {
    return { title: '化学附录数据速查', detail: '继续检索电极电势、平衡常数、溶度积与热力学数据' };
  }
  return null;
}

export default function App() {
  const chapters = courseData.chapters || [];
  const [progress, setProgress] = useState(() => loadProgress(chapters));
  const [historyStack, setHistoryStack] = useState([]);
  const [quizInit, setQuizInit] = useState({ chapterId: null, mode: 'practice' });
  const [quizKey, setQuizKey] = useState(0);
  const [resetOpen, setResetOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [toolsState, setToolsState] = useState(() => loadToolsState());
  const [calcCommand, setCalcCommand] = useState(null);

  const updateToolsState = useCallback((patch) => {
    setToolsState((prev) => {
      const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      saveToolsState(next);
      return next;
    });
  }, []);

  const view = progress.view || 'home';
  const chapterId = progress.chapterId || chapters[0]?.id || '';
  const expandedByChapter = progress.expandedByChapter || {};
  const answersByLesson = progress.answersByLesson || {};
  const exampleVisByLesson = progress.exampleVisByLesson || {};
  const wrongTab = progress.wrongTab || 'wrong';

  const setView = useCallback((next) => {
    setProgress((prev) => ({
      ...prev,
      view: typeof next === 'function' ? next(prev.view || 'home') : next,
    }));
  }, []);

  const setChapterId = useCallback((nextId) => {
    setProgress((prev) => ({ ...prev, chapterId: nextId }));
  }, []);

  const setExpandedByChapter = useCallback((updater) => {
    setProgress((prev) => {
      const cur = prev.expandedByChapter || {};
      return {
        ...prev,
        expandedByChapter: typeof updater === 'function' ? updater(cur) : updater,
      };
    });
  }, []);

  const setAnswersByLesson = useCallback((updater) => {
    setProgress((prev) => {
      const cur = prev.answersByLesson || {};
      return {
        ...prev,
        answersByLesson: typeof updater === 'function' ? updater(cur) : updater,
      };
    });
  }, []);

  const setExampleVisByLesson = useCallback((updater) => {
    setProgress((prev) => {
      const cur = prev.exampleVisByLesson || {};
      return {
        ...prev,
        exampleVisByLesson: typeof updater === 'function' ? updater(cur) : updater,
      };
    });
  }, []);

  const setWrongTab = useCallback((nextTab) => {
    setProgress((prev) => ({ ...prev, wrongTab: nextTab }));
  }, []);

  const scrollMemoryRef = useRef({ ...(progress.scrollByView || {}) });
  const progressRef = useRef(progress);
  const toastIdRef = useRef(0);

  const pushToast = useCallback((text, tone = 'info') => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [{ id, text, tone }, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const currentViewKey = view === 'chapter' ? `chapter:${chapterId}` : view;

  useEffect(() => {
    let nextToSave = progress;
    if (view !== 'home') {
      const curExpand = progress.expandedByChapter?.[chapterId] ?? null;
      const curScroll = Math.round(
        scrollMemoryRef.current[currentViewKey] ?? progress.scrollByView?.[currentViewKey] ?? 0
      );
      const prevLs = progress.lastStudy;
      const changed =
        !prevLs ||
        prevLs.view !== view ||
        String(prevLs.chapterId) !== String(chapterId) ||
        String(prevLs.expandKey ?? '') !== String(curExpand ?? '');
      if (changed) {
        const updatedLs = {
          view,
          chapterId,
          expandKey: curExpand,
          scrollY: curScroll,
          updatedAt: Date.now(),
        };
        nextToSave = { ...progress, lastStudy: updatedLs };
        progressRef.current = nextToSave;
        saveProgressNow(nextToSave);
        setProgress((prev) => ({ ...prev, lastStudy: updatedLs }));
        return;
      }
    }
    progressRef.current = nextToSave;
    saveProgressNow(nextToSave);
  }, [progress, view, chapterId, currentViewKey]);

  // Continuous scroll auto-save + immediate flush on pagehide/beforeunload/visibilitychange
  useEffect(() => {
    let timer = null;
    const flushScroll = () => {
      const y = Math.max(0, Math.round(window.scrollY || 0));
      const cur = progressRef.current;
      const v = cur.view || 'home';
      const vKey = v === 'chapter' ? `chapter:${cur.chapterId}` : v;
      scrollMemoryRef.current[vKey] = y;
      const nextScrollByView = { ...(cur.scrollByView || {}), [vKey]: y };
      const nextLastStudy =
        v !== 'home' && cur.lastStudy
          ? { ...cur.lastStudy, scrollY: y, updatedAt: Date.now() }
          : cur.lastStudy;
      const nextProg = {
        ...cur,
        scrollByView: nextScrollByView,
        lastStudy: nextLastStudy,
      };
      progressRef.current = nextProg;
      saveProgressNow(nextProg);
    };

    const onScroll = () => {
      const y = Math.max(0, Math.round(window.scrollY || 0));
      const cur = progressRef.current;
      const v = cur.view || 'home';
      const vKey = v === 'chapter' ? `chapter:${cur.chapterId}` : v;
      scrollMemoryRef.current[vKey] = y;
      if (timer) clearTimeout(timer);
      timer = setTimeout(flushScroll, 150);
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushScroll();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', flushScroll);
    window.addEventListener('beforeunload', flushScroll);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', flushScroll);
      window.removeEventListener('beforeunload', flushScroll);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Auto-restore saved scroll position on initial mount
  useEffect(() => {
    const cur = progressRef.current;
    const v = cur.view || 'home';
    const vKey = v === 'chapter' ? `chapter:${cur.chapterId}` : v;
    const targetY =
      (v !== 'home' && cur.lastStudy?.view === v ? cur.lastStudy.scrollY : null) ??
      cur.scrollByView?.[vKey] ??
      0;
    if (!targetY || targetY <= 0) return;

    let userInteracted = false;
    const cancelRestore = () => {
      userInteracted = true;
    };
    window.addEventListener('wheel', cancelRestore, { passive: true, once: true });
    window.addEventListener('touchstart', cancelRestore, { passive: true, once: true });
    window.addEventListener('pointerdown', cancelRestore, { passive: true, once: true });

    const applyScroll = () => {
      if (!userInteracted) {
        window.scrollTo({ top: targetY, behavior: 'auto' });
      }
    };
    const rafId = requestAnimationFrame(applyScroll);
    const t1 = setTimeout(applyScroll, 160);
    const t2 = setTimeout(applyScroll, 420);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener('wheel', cancelRestore);
      window.removeEventListener('touchstart', cancelRestore);
      window.removeEventListener('pointerdown', cancelRestore);
    };
  }, []);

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

  const chapterSegments = useMemo(
    () =>
      chapters.map((ch, idx) => {
        const done = ch.lessons.filter((l) => progress.records[recordKey(ch, l)]?.completed).length;
        return {
          id: ch.id,
          label: `第 ${idx + 1} 章 ${ch.title}`,
          ratio: ch.lessons.length ? done / ch.lessons.length : 0,
        };
      }),
    [chapters, progress.records]
  );

  const navigateTo = (nextView, opts = {}) => {
    const curY = Math.max(0, Math.round(window.scrollY || 0));
    scrollMemoryRef.current[currentViewKey] = curY;
    setHistoryStack((prev) => [...prev, { view, chapterId, scrollY: curY }]);
    if (opts.quizInit) setQuizInit(opts.quizInit);
    if (opts.resetQuizSession) setQuizKey((k) => k + 1);

    setProgress((prev) => {
      const nextCid = opts.chapterId || prev.chapterId;
      const nextExpanded =
        opts.expandKey !== undefined
          ? { ...(prev.expandedByChapter || {}), [nextCid]: opts.expandKey }
          : prev.expandedByChapter || {};
      return {
        ...prev,
        view: nextView,
        chapterId: nextCid,
        expandedByChapter: nextExpanded,
        wrongTab: opts.wrongTab || prev.wrongTab || 'wrong',
        scrollByView: { ...(prev.scrollByView || {}), [currentViewKey]: curY },
        quizSession: opts.resetQuizSession ? null : prev.quizSession,
      };
    });

    if (opts.scrollTargetId) {
      setTimeout(() => {
        const el = document.getElementById(opts.scrollTargetId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } else if (typeof opts.restoreScrollY === 'number' && opts.restoreScrollY > 0) {
      const y = opts.restoreScrollY;
      requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'auto' }));
      setTimeout(() => window.scrollTo({ top: y, behavior: 'auto' }), 180);
    } else {
      requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
    }
  };

  const handleResumeLastStudy = () => {
    const ls = progress.lastStudy;
    if (!ls || !ls.view || ls.view === 'home') return;
    navigateTo(ls.view, {
      chapterId: ls.chapterId,
      expandKey: ls.view === 'chapter' ? ls.expandKey : undefined,
      restoreScrollY: ls.scrollY || 0,
    });
  };

  const handleQuizSessionChange = useCallback((nextSession) => {
    setProgress((prev) => {
      if (JSON.stringify(prev.quizSession) === JSON.stringify(nextSession)) return prev;
      return { ...prev, quizSession: nextSession };
    });
  }, []);

  const handleResetAllProgress = () => {
    clearStoredProgress();
    clearToolsState();
    scrollMemoryRef.current = {};
    setHistoryStack([]);
    const fresh = createDefaultProgress(chapters);
    progressRef.current = fresh;
    setProgress(fresh);
    setToolsState(createDefaultToolsState());
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
  };

  const lastStudyInfo = useMemo(() => describeLastStudy(progress, chapters), [progress, chapters]);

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
      const ok = optIdx === question.answer;
      updateRecordByKey(rKey, ok, 'lesson');
      pushToast(ok ? '本节练习答对，已计入完成' : '已自动加入错题本', ok ? 'ok' : 'err');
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

  // DawnUI Sibling Crumbs: switch chapters or sections sideways right inside the breadcrumb
  const breadcrumbs = useMemo(() => {
    const list = [{ label: '总览', onClick: view === 'home' ? null : jumpHome }];
    if (view === 'chapter' && chapter) {
      const idx = chapters.indexOf(chapter) + 1;
      list.push({
        label: `第 ${idx} 章 ${chapter.title}`,
        siblings: chapters.map((ch, cIdx) => ({
          label: `第 ${cIdx + 1} 章 ${ch.title}`,
          active: ch.id === chapter.id,
          onSelect: () => {
            setChapterId(ch.id);
            window.scrollTo({ top: 0, behavior: 'auto' });
          },
        })),
      });
      if (expandedKey) {
        const lessonSibs = [
          ...chapter.lessons.map((l) => ({
            label: l.title,
            active: String(expandedKey) === String(l.id),
            onSelect: () =>
              setExpandedByChapter((prev) => ({ ...prev, [chapter.id]: l.id })),
          })),
          {
            label: '本章公式总表与考前安排',
            active: expandedKey === '__summary__',
            onSelect: () =>
              setExpandedByChapter((prev) => ({ ...prev, [chapter.id]: '__summary__' })),
          },
        ];
        list.push({
          label:
            expandedKey === '__summary__'
              ? '本章公式总表'
              : activeExpandedLesson?.title || '',
          siblings: lessonSibs,
        });
      }
    } else if (view === 'mol3d') {
      list.push({ label: '3D 分子实验室' });
    } else if (view === 'quiz') {
      list.push({ label: '一题一屏做题模式' });
    } else if (view === 'wrongbook') {
      list.push({ label: '错题本与待复习' });
    } else if (view === 'appendix') {
      list.push({ label: '附录数据速查' });
    }
    return list;
  }, [view, chapter, chapters, expandedKey, activeExpandedLesson]);

  const reviewItemsToShow = wrongTab === 'wrong' ? wrongList : dueList;

  return (
    <div data-dawn-theme="teal">
      <AuroraBackground theme="teal" />
      <ToastStack toasts={toasts} />
      <BackToTop />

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
          onOpenReset={() => setResetOpen(true)}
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
                  无机化学 <span className="dawn-grad-title">复习实验室</span>
                </h1>
                <p className="home-subtitle">
                  按五章 54 个核心知识点逐节展开学习，随时切入一题一屏刷题、间隔复习或 3D 分子构型实验。
                </p>

                <div className="home-stat-strip glass-card">
                  <div className="home-stat-item">
                    <span>总完成进度</span>
                    <strong>
                      <Odometer value={finishedCount} /> / {allLessons.length} 小节
                    </strong>
                  </div>
                  <div className="home-stat-item">
                    <span>今日待复习</span>
                    <strong>
                      <Odometer value={dueList.length} /> 个
                    </strong>
                  </div>
                  <div className="home-stat-item">
                    <span>错题待练</span>
                    <strong style={{ color: wrongList.length ? 'var(--dawn-err)' : undefined }}>
                      <Odometer value={wrongList.length} /> 个
                    </strong>
                  </div>
                  <div className="quiz-track-wrap" style={{ minWidth: 220 }}>
                    <ChapterBar
                      segments={chapterSegments}
                      onSelectSegment={(seg) => navigateTo('chapter', { chapterId: seg.id })}
                    />
                  </div>
                </div>

                {lastStudyInfo && (
                  <div className="resume-study-card glass-card" id="resumeStudyBanner">
                    <div className="resume-study-meta">
                      <span className="resume-study-kicker">已自动保存上次进度</span>
                      <strong>{lastStudyInfo.title}</strong>
                      <small>{lastStudyInfo.detail}</small>
                    </div>
                    <KeyPressButton
                      variant="primary"
                      weight="light"
                      size="sm"
                      id="btnContinueLastStudy"
                      style={{ marginBottom: 0, flexShrink: 0 }}
                      onClick={handleResumeLastStudy}
                    >
                      <Play size={14} strokeWidth={2.3} />
                      <span>继续上次学习</span>
                    </KeyPressButton>
                  </div>
                )}
              </section>

              {/* Feature Entry Cards — DawnUI TiltCard */}
              <section className="home-section">
                <div className="home-section-head">
                  <h2>快捷功能入口</h2>
                  <span>3D 实验、沉浸刷题与错题复盘</span>
                </div>
                <div className="entry-cards-grid">
                  <TiltCard
                    as="button"
                    type="button"
                    interactive
                    className="entry-card"
                    glareColor="rgba(45, 212, 191, 0.22)"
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
                  </TiltCard>

                  <TiltCard
                    as="button"
                    type="button"
                    interactive
                    className="entry-card"
                    glareColor="rgba(56, 189, 248, 0.22)"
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
                  </TiltCard>

                  <TiltCard
                    as="button"
                    type="button"
                    interactive
                    className="entry-card"
                    glareColor="rgba(244, 63, 94, 0.22)"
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
                        错题 <Odometer value={wrongList.length} /> · 待复习{' '}
                        <Odometer value={dueList.length} />
                      </span>
                    </div>
                    <h3>错题本与今日复习</h3>
                    <p>集中回顾答错与到期的知识点，支持一键进入错题/到期专项复测。</p>
                  </TiltCard>

                  <TiltCard
                    as="button"
                    type="button"
                    interactive
                    id="entryAppendixSearch"
                    className="entry-card"
                    glareColor="rgba(56, 189, 248, 0.22)"
                    onClick={() => navigateTo('appendix')}
                  >
                    <div className="entry-card-top">
                      <span
                        className="mol3d-icon-badge"
                        style={{
                          background: 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
                        }}
                        aria-hidden="true"
                      >
                        <Database size={20} strokeWidth={2} />
                      </span>
                      <ArrowRight size={17} strokeWidth={2} className="entry-arrow" />
                    </div>
                    <h3>附录数据搜索</h3>
                    <p>Fuse.js 模糊检索电势、平衡常数、溶度积与热力学数据，一键填入计算器。</p>
                  </TiltCard>

                  <TiltCard
                    as="button"
                    type="button"
                    interactive
                    id="entryScientificCalc"
                    className="entry-card"
                    glareColor="rgba(16, 185, 129, 0.22)"
                    onClick={() => setCalcCommand({ openOnly: true })}
                  >
                    <div className="entry-card-top">
                      <span
                        className="mol3d-icon-badge"
                        style={{
                          background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
                        }}
                        aria-hidden="true"
                      >
                        <Calculator size={20} strokeWidth={2} />
                      </span>
                      <span className="entry-count-badge">快捷键 C</span>
                    </div>
                    <h3>悬浮科学计算器</h3>
                    <p>math.js 引擎 + 化学公式模板 + 3D 滴定曲面 + 虚拟手指实时按键演示。</p>
                  </TiltCard>
                </div>
              </section>

              {/* Chapter Cards Grid — DawnUI TiltCard */}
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
                      <TiltCard
                        key={ch.id}
                        as="button"
                        type="button"
                        interactive
                        className="chapter-card"
                        glareColor="rgba(45, 212, 191, 0.18)"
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
                      </TiltCard>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* ========== VIEW 2: CHAPTER SUBDIRECTORY (DawnUI Single-Open Accordion) ========== */}
          {view === 'chapter' && chapter && (
            <div className="layered-page rb-page-enter" key={`view-chapter-${chapter.id}`}>
              <TiltCard
                as="section"
                className="chapter-hero-compact"
                tiltStrength={2.5}
                glareColor="rgba(45, 212, 191, 0.14)"
              >
                <div style={{ minWidth: 0 }}>
                  <div className="home-eyebrow" style={{ marginBottom: 6 }}>
                    <BookOpen size={13} strokeWidth={2} />
                    <span>{chapter.source}</span>
                  </div>
                  <h1 className="dawn-grad-title">{chapter.title}</h1>
                  <p style={{ marginTop: 6 }}>
                    {chapter.subtitle} · 共 {chapter.lessons.length} 个小节，点击小节展开详细讲解与跟做练习（每次仅展开一节）。
                  </p>
                </div>
                <KeyPressButton
                  variant="primary"
                  weight="light"
                  onClick={() =>
                    navigateTo('quiz', {
                      quizInit: { chapterId: chapter.id, mode: 'practice' },
                      resetQuizSession: true,
                    })
                  }
                >
                  <Play size={15} strokeWidth={2.2} />
                  <span>本章刷题</span>
                </KeyPressButton>
              </TiltCard>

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
                    <AccordionItem
                      key={lesson.id}
                      id={`acc-${lesson.id}`}
                      isOpen={isOpen}
                      onToggle={() =>
                        setExpandedByChapter((prev) => ({
                          ...prev,
                          [chapter.id]: isOpen ? null : lesson.id,
                        }))
                      }
                      headerLeft={
                        <>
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
                            <strong>
                              <ChemText text={lesson.title} />
                            </strong>
                            <small>概念讲解 · 闭卷回忆 · 分步例题 · 独立练习</small>
                          </div>
                        </>
                      }
                      headerRight={
                        <span
                          className={`acc-badge ${
                            completed ? 'is-done' : isWrong ? 'is-err' : ''
                          }`}
                        >
                          {completed ? '已完成' : isWrong ? '待复盘' : '未完成'}
                        </span>
                      }
                    >
                      <div className="accordion-body">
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
                              onAnswer={(i) => handleLessonAnswer(chapter, lesson, 'practice', i)}
                            />
                            <div className="panel-actions">
                              <KeyPressButton
                                variant="secondary"
                                weight="light"
                                size="sm"
                                onClick={() => handleRetryPractice(chapter, lesson)}
                              >
                                <RotateCcw size={14} strokeWidth={2} />
                                <span>再做一次</span>
                              </KeyPressButton>
                              {nextLesson && (
                                <KeyPressButton
                                  variant="primary"
                                  weight="light"
                                  size="sm"
                                  onClick={() => {
                                    setExpandedByChapter((prev) => ({
                                      ...prev,
                                      [chapter.id]: nextLesson.id,
                                    }));
                                    setTimeout(() => {
                                      const el = document.getElementById(`acc-${nextLesson.id}`);
                                      if (el)
                                        el.scrollIntoView({
                                          behavior: 'smooth',
                                          block: 'start',
                                        });
                                    }, 60);
                                  }}
                                >
                                  <span>
                                    下一节：<ChemText text={nextLesson.title} />
                                  </span>
                                  <ArrowRight size={15} strokeWidth={2} />
                                </KeyPressButton>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </AccordionItem>
                  );
                })}

                {/* Chapter Formula Summary & Study Plan Accordion Row */}
                <AccordionItem
                  id="acc-__summary__"
                  isOpen={expandedKey === '__summary__'}
                  onToggle={() =>
                    setExpandedByChapter((prev) => ({
                      ...prev,
                      [chapter.id]: expandedKey === '__summary__' ? null : '__summary__',
                    }))
                  }
                  headerLeft={
                    <>
                      <span className="acc-status-dot is-accent">
                        <Calendar size={15} strokeWidth={2.2} />
                      </span>
                      <div className="acc-titles">
                        <strong>本章公式总表与考前安排</strong>
                        <small>
                          汇总本章 {chapter.lessons.length} 条记忆口诀与核心公式 + 考前 6 阶段复习节奏
                        </small>
                      </div>
                    </>
                  }
                >
                  <div className="accordion-body" style={{ paddingTop: 18 }}>
                    <div className="chapter-summary" style={{ padding: 0, margin: '0 0 20px' }}>
                      <ul>
                        {chapter.lessons.map((l) => (
                          <li key={l.id}>
                            <strong>
                              <ChemText text={l.title} />
                            </strong>
                            <span>
                              <ChemText text={l.remember} />
                            </span>
                            <code>
                              <ChemText text={l.formula} />
                            </code>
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
                </AccordionItem>
              </div>
            </div>
          )}

          {/* ========== VIEW 3: DEDICATED 3D MOLECULAR LAB ========== */}
          {view === 'mol3d' && (
            <div className="layered-page rb-page-enter" key="view-mol3d">
              <Mol3DLab glareColor="rgba(45, 212, 191, 0.16)" />
            </div>
          )}

          {/* ========== VIEW 4: ONE-QUESTION-PER-SCREEN QUIZ MODE ========== */}
          {view === 'quiz' && (
            <QuizMode
              key={`quiz-${quizKey}`}
              chapters={chapters}
              records={progress.records}
              initialChapterId={quizInit.chapterId}
              initialMode={quizInit.mode}
              savedSession={progress.quizSession}
              onSessionChange={handleQuizSessionChange}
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
              <TiltCard
                as="section"
                className="chapter-hero-compact"
                tiltStrength={2.5}
                glareColor="rgba(244, 63, 94, 0.14)"
              >
                <div>
                  <h1 className="dawn-grad-title">错题本与今日待复习</h1>
                  <p style={{ marginTop: 6 }}>
                    当前有 <strong>{wrongList.length}</strong> 个错题知识点、
                    <strong>{dueList.length}</strong> 个到期回忆知识点。
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <KeyPressButton
                    variant="secondary"
                    weight="light"
                    disabled={dueList.length === 0}
                    onClick={() =>
                      navigateTo('quiz', {
                        quizInit: { chapterId: null, mode: 'due' },
                        resetQuizSession: true,
                      })
                    }
                  >
                    <RefreshCw size={14} strokeWidth={2} />
                    <span>到期回忆 ({dueList.length})</span>
                  </KeyPressButton>
                  <KeyPressButton
                    variant="primary"
                    weight="light"
                    disabled={wrongList.length === 0}
                    onClick={() =>
                      navigateTo('quiz', {
                        quizInit: { chapterId: null, mode: 'wrong' },
                        resetQuizSession: true,
                      })
                    }
                  >
                    <Play size={15} strokeWidth={2.2} />
                    <span>错题一题一屏复测 ({wrongList.length})</span>
                  </KeyPressButton>
                </div>
              </TiltCard>

              <div>
                <ElasticTabs
                  tabs={[
                    {
                      id: 'wrong',
                      label: `错题本 (${wrongList.length})`,
                      icon: <AlertCircle size={14} strokeWidth={2} />,
                    },
                    {
                      id: 'due',
                      label: `今日待复习 (${dueList.length})`,
                      icon: <RefreshCw size={14} strokeWidth={2} />,
                    },
                  ]}
                  activeId={wrongTab}
                  onChange={setWrongTab}
                  ariaLabel="切换错题与到期复习"
                />
              </div>

              {reviewItemsToShow.length === 0 ? (
                <div className="empty-state glass-card">
                  <CheckCircle2
                    size={32}
                    strokeWidth={1.8}
                    style={{ color: 'var(--dawn-ok)', marginBottom: 10 }}
                  />
                  <p style={{ fontWeight: 700, color: 'var(--ink-1)', marginBottom: 4 }}>
                    {wrongTab === 'wrong' ? '目前没有错题记录' : '今日待复习已全部清空'}
                  </p>
                  <p style={{ fontSize: 13 }}>在章节小节或刷题模式中答错的题会自动收录于此。</p>
                </div>
              ) : (
                <div className="accordion-list">
                  {reviewItemsToShow.map(({ chapter: ch, lesson: l, key }) => (
                    <TiltCard
                      key={key}
                      className="chapter-hero-compact"
                      tiltStrength={2.5}
                      glareColor="rgba(45, 212, 191, 0.14)"
                    >
                      <div>
                        <div className="meta-pill" style={{ marginBottom: 6 }}>
                          {ch.title}
                        </div>
                        <h3 style={{ fontSize: 17 }}>
                          <ChemText text={l.title} />
                        </h3>
                        <p style={{ fontSize: 13, color: 'var(--ink-2)', marginTop: 4 }}>
                          <ChemText text={l.remember} />
                        </p>
                      </div>
                      <KeyPressButton
                        variant="secondary"
                        weight="light"
                        size="sm"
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
                      </KeyPressButton>
                    </TiltCard>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ========== VIEW 6: APPENDIX DATA SEARCH ========== */}
          {view === 'appendix' && (
            <div className="layered-page" key="view-appendix">
              <AppendixSearchView
                toolsState={toolsState}
                onUpdateTools={updateToolsState}
                onFillCalculator={(cmd) => setCalcCommand(cmd)}
              />
            </div>
          )}

          <footer>
            <span>复习实验室 · 分层聚焦，按自己的节奏向前一点</span>
            <span className="wj-footer-links">
              <span className="rb-credit">
                微交互组件采用{' '}
                <a
                  href="https://dawnui.csuyincs.dpdns.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  DawnUI
                </a>{' '}
                (PolyForm Noncommercial 1.0.0, Copyright 2026 清晨方白晓)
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
          open={resetOpen}
          onClose={() => setResetOpen(false)}
          onReset={handleResetAllProgress}
          onNotify={pushToast}
        />

        <FloatingCalculator
          toolsState={toolsState}
          onUpdateTools={updateToolsState}
          externalCommand={calcCommand}
          onClearExternalCommand={() => setCalcCommand(null)}
          onNotify={pushToast}
        />
      </div>
    </div>
  );
}
