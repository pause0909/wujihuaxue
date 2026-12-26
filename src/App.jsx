import { useEffect, useMemo, useState } from 'react';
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
import AmbientBackdrop from './components/reactbits/AmbientBackdrop';
import BlurText from './components/reactbits/BlurText';
import ClickSpark from './components/reactbits/ClickSpark';
import SpotlightCard from './components/reactbits/SpotlightCard';
import Mol3DLab from './components/mol3d/Mol3DLab';
import QuestionBlock from './components/QuestionBlock';
import ExampleBlock from './components/ExampleBlock';
import BackupModal from './components/BackupModal';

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
  const [chapterId, setChapterId] = useState(() => chapters[0]?.id || '');
  const [lessonId, setLessonId] = useState(() => chapters[0]?.lessons?.[0]?.id || '');
  const [view, setView] = useState('lesson'); // 'lesson' | 'due' | 'wrong'
  const [exampleVisible, setExampleVisible] = useState(0);
  const [answers, setAnswers] = useState({});
  const [activeReviewKey, setActiveReviewKey] = useState(null);
  const [endBanner, setEndBanner] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);

  // Persist progress to localStorage (same key as legacy page)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage errors
    }
  }, [progress]);

  const allLessons = useMemo(
    () =>
      chapters.flatMap((chapter) =>
        chapter.lessons.map((lesson) => ({
          chapter,
          lesson,
          key: recordKey(chapter, lesson),
        }))
      ),
    [chapters]
  );

  const chapter = useMemo(
    () => chapters.find((c) => String(c.id) === String(chapterId)) || chapters[0],
    [chapters, chapterId]
  );

  const lesson = useMemo(
    () => chapter?.lessons?.find((l) => String(l.id) === String(lessonId)) || chapter?.lessons?.[0],
    [chapter, lessonId]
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

  const reviewList = view === 'due' ? dueList : wrongList;
  const activeReview = useMemo(() => {
    if (view === 'lesson') return null;
    if (activeReviewKey) {
      const found = allLessons.find((item) => item.key === activeReviewKey);
      if (found && (Number.isInteger(answers.review) || reviewList.some((x) => x.key === found.key))) {
        return found;
      }
    }
    return reviewList[0] || null;
  }, [view, activeReviewKey, allLessons, answers.review, reviewList]);

  const resetTransient = () => {
    setAnswers({});
    setExampleVisible(0);
    setEndBanner(false);
  };

  const handleSelectChapter = (id) => {
    const target = chapters.find((c) => String(c.id) === String(id));
    if (!target) return;
    setChapterId(target.id);
    setLessonId(target.lessons[0]?.id || '');
    setView('lesson');
    setActiveReviewKey(null);
    resetTransient();
  };

  const handleSelectLesson = (id) => {
    setLessonId(id);
    setView('lesson');
    setActiveReviewKey(null);
    resetTransient();
  };

  const updateRecord = (item, correct, currentView) => {
    setProgress((prev) => {
      const prevRec = prev.records[item.key] || {};
      const nextRec = {
        ...prevRec,
        review: scheduleReview(prevRec.review || null, correct, todayString()),
      };
      if (currentView !== 'due' || !correct) {
        nextRec.wrong = !correct;
      }
      if (correct && (currentView === 'lesson' || currentView === 'wrong')) {
        nextRec.completed = true;
      }
      return {
        ...prev,
        records: {
          ...prev.records,
          [item.key]: nextRec,
        },
      };
    });
  };

  const handleAnswer = (key, index) => {
    if (Number.isInteger(answers[key])) return;
    const item =
      view === 'lesson'
        ? { chapter, lesson, key: recordKey(chapter, lesson) }
        : activeReview;
    if (!item) return;
    const question =
      key === 'review'
        ? view === 'due'
          ? item.lesson.check
          : item.lesson.practice
        : item.lesson[key];
    if (!question || !Number.isInteger(index) || index < 0 || index >= question.options.length) {
      return;
    }

    if (view !== 'lesson') {
      setActiveReviewKey(item.key);
    }
    setAnswers((prev) => ({ ...prev, [key]: index }));
    if (key === 'practice' || key === 'review') {
      updateRecord(item, index === question.answer, view);
    }
  };

  const handleRetryPractice = () => {
    setAnswers((prev) => {
      const copy = { ...prev };
      delete copy.practice;
      return copy;
    });
  };

  const handleNextLesson = () => {
    const idx = allLessons.findIndex((item) => item.key === recordKey(chapter, lesson));
    const next = allLessons[idx + 1];
    if (next) {
      setChapterId(next.chapter.id);
      setLessonId(next.lesson.id);
      resetTransient();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setEndBanner(true);
    }
  };

  const handleStartReview = (mode) => {
    setView(mode);
    setActiveReviewKey(null);
    resetTransient();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const chapterIndex = chapter ? chapters.indexOf(chapter) + 1 : 1;
  const lessonIndex = chapter && lesson ? chapter.lessons.indexOf(lesson) + 1 : 1;

  return (
    <>
      <AmbientBackdrop variant="mint" />
      <ClickSpark sparkColor="#1d665d" className="wj-shell">
        <div className="app-shell">
          <aside className="sidebar" aria-label="课程导航">
            <div className="brand">
              <div className="brand-mark">
                化<span>学</span>
              </div>
              <div>
                <strong>无机化学</strong>
                <small>你的复习实验室</small>
              </div>
            </div>

            <div className="side-caption">
              教材章节 <span>01 — {String(chapters.length).padStart(2, '0')}</span>
            </div>

            <nav id="chapter-nav" className="chapter-nav" aria-label="选择章节">
              {chapters.map((ch, index) => (
                <button
                  key={ch.id}
                  type="button"
                  className={`nav-item ${
                    String(ch.id) === String(chapterId) && view === 'lesson' ? 'active' : ''
                  }`}
                  onClick={() => handleSelectChapter(ch.id)}
                >
                  <span className="nav-number">{String(index + 1).padStart(2, '0')}</span>
                  <span className="nav-title">{ch.title}</span>
                </button>
              ))}
            </nav>

            <div className="side-bottom">
              <span className="side-icon">✳</span>
              <p>
                每次学一点，
                <br />
                让知识慢慢连起来。
              </p>
            </div>
          </aside>

          <main className="main">
            <header className="topbar">
              <div>
                <span className="top-label">INORGANIC CHEMISTRY</span>
                <span className="top-divider">/</span>
                <span>期末复习</span>
              </div>
              <button
                className="text-button"
                id="backup-button"
                type="button"
                onClick={() => setBackupOpen(true)}
              >
                备份学习记录 <span>↗</span>
              </button>
            </header>

            <section className="workspace">
              <Mol3DLab spotlightColor="rgba(29, 102, 93, 0.09)" />

              <div id="app" aria-live="polite">
                {!chapter || !lesson ? (
                  <p className="empty">本章课程内容暂未加载。</p>
                ) : view === 'lesson' ? (
                  <>
                    {endBanner && (
                      <div className="feedback" style={{ marginBottom: 16 }}>
                        已到最后一个知识点，可以开始复习或返回前面查漏补缺。
                      </div>
                    )}

                    <div className="page-heading">
                      <div>
                        <div className="eyebrow">《普通化学》第七版 · 教材章节</div>
                        <h1>
                          <BlurText key={chapter.id} text={chapter.title} stepDelay={32} />
                        </h1>
                        <p>{chapter.subtitle}</p>
                      </div>
                      <div className="date-chip">◷ &nbsp;{examCountdownText()}</div>
                    </div>

                    <div className="summary-row">
                      <SpotlightCard
                        className="summary-card highlight"
                        spotlightColor="rgba(29, 102, 93, 0.12)"
                      >
                        <div className="summary-icon">◷</div>
                        <div>
                          <small>你的学习进度</small>
                          <strong>
                            {finishedCount} / {allLessons.length} 小节
                          </strong>
                          <p>独立练习答对计入完成</p>
                        </div>
                      </SpotlightCard>

                      <SpotlightCard
                        className="summary-card"
                        spotlightColor="rgba(29, 102, 93, 0.09)"
                      >
                        <div className="summary-icon">↻</div>
                        <div>
                          <small>今日待复习</small>
                          <strong>{dueList.length} 个知识点</strong>
                          <p>回忆让记忆更牢固</p>
                        </div>
                      </SpotlightCard>

                      <SpotlightCard
                        className="summary-card"
                        spotlightColor="rgba(182, 83, 54, 0.09)"
                      >
                        <div className="summary-icon">✎</div>
                        <div>
                          <small>需要再练</small>
                          <strong>{wrongList.length} 个知识点</strong>
                          <p>错题会留在这里</p>
                        </div>
                      </SpotlightCard>
                    </div>

                    <SpotlightCard
                      as="section"
                      className="study-plan"
                      aria-label="考前学习安排"
                      spotlightColor="rgba(29, 102, 93, 0.06)"
                    >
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
                    </SpotlightCard>

                    <SpotlightCard
                      className="review-panel"
                      spotlightColor="rgba(29, 102, 93, 0.08)"
                    >
                      <div>
                        <h3>把学过的内容再想起来</h3>
                        <p>
                          先自己回忆，再看反馈。今天有 {dueList.length} 个知识点到期，
                          {wrongList.length} 个知识点需要再练。
                        </p>
                      </div>
                      <div className="panel-actions">
                        <button
                          type="button"
                          className="button secondary"
                          disabled={wrongList.length === 0}
                          onClick={() => handleStartReview('wrong')}
                        >
                          练习错题 {wrongList.length}
                        </button>
                        <button
                          type="button"
                          className="button primary"
                          disabled={dueList.length === 0}
                          onClick={() => handleStartReview('due')}
                        >
                          开始复习 {dueList.length} →
                        </button>
                      </div>
                    </SpotlightCard>

                    <details className="chapter-summary">
                      <summary>
                        本章总结与公式清单 <span>展开复盘 ↓</span>
                      </summary>
                      <p>先遮住公式，尝试解释每个条件和符号，再展开核对。</p>
                      <ul>
                        {chapter.lessons.map((l) => (
                          <li key={l.id}>
                            <strong>{l.title}</strong>
                            <span>{l.remember}</span>
                            <code>{l.formula}</code>
                          </li>
                        ))}
                      </ul>
                    </details>

                    <div className="section-head">
                      <div>
                        <h2>开始学习</h2>
                        <p>概念 → 回忆 → 跟做 → 练习</p>
                      </div>
                      <p>按章节顺序，也可以自由切换</p>
                    </div>

                    <div className="lesson-layout">
                      <div className="lesson-list">
                        {chapter.lessons.map((item) => {
                          const completed = Boolean(
                            progress.records[recordKey(chapter, item)]?.completed
                          );
                          const isActive = String(item.id) === String(lesson.id);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              className={`lesson-button ${isActive ? 'active' : ''} ${
                                completed ? 'complete' : ''
                              }`}
                              onClick={() => handleSelectLesson(item.id)}
                            >
                              <span className="dot">{completed ? '✓' : ''}</span>
                              <strong>{item.title}</strong>
                            </button>
                          );
                        })}
                      </div>

                      <SpotlightCard
                        as="article"
                        className="lesson-panel"
                        spotlightColor="rgba(29, 102, 93, 0.05)"
                      >
                        <div className="lesson-banner">
                          <div className="eyebrow">
                            CHAPTER {String(chapterIndex).padStart(2, '0')} / LESSON{' '}
                            {String(lessonIndex).padStart(2, '0')}
                          </div>
                          <h2>{lesson.title}</h2>
                          <p>{chapter.source}</p>
                        </div>

                        <div className="lesson-body">
                          <div className="step-label">01 / 理解概念</div>
                          <h3>先弄明白，再记住</h3>
                          <div className="explanation">{lesson.explain}</div>
                          <div className="formula-block">
                            <strong>关键公式</strong>
                            {lesson.formula}
                          </div>
                          <div className="memory-tip">
                            <b>记忆提示</b>
                            {lesson.remember}
                          </div>

                          <div className="study-section">
                            <div className="step-label">02 / 闭卷回忆</div>
                            <h3>不看上面，你能回答吗？</h3>
                            <QuestionBlock
                              question={lesson.check}
                              selected={answers.check}
                              onAnswer={(idx) => handleAnswer('check', idx)}
                            />
                          </div>

                          <div className="study-section">
                            <div className="step-label">03 / 跟着例题做</div>
                            <h3>一起走一遍解题思路</h3>
                            <ExampleBlock
                              example={lesson.example}
                              visibleCount={exampleVisible}
                              onReveal={() => setExampleVisible((n) => n + 1)}
                            />
                          </div>

                          <div className="study-section">
                            <div className="step-label">04 / 独立练习</div>
                            <h3>换一道题，自己试试</h3>
                            <p className="notice">
                              计算题先在纸上写出过程再选择；一次答对不等于完全掌握。
                            </p>
                            <QuestionBlock
                              question={lesson.practice}
                              selected={answers.practice}
                              onAnswer={(idx) => handleAnswer('practice', idx)}
                            />
                            <div className="panel-actions">
                              <button
                                className="button secondary"
                                type="button"
                                onClick={handleRetryPractice}
                              >
                                再做一次
                              </button>
                              <button
                                className="button primary"
                                type="button"
                                onClick={handleNextLesson}
                              >
                                下一个知识点 →
                              </button>
                            </div>
                          </div>
                        </div>
                      </SpotlightCard>
                    </div>
                  </>
                ) : (
                  <div className="review-view">
                    <div className="page-heading">
                      <div>
                        <div className="eyebrow">REVIEW SESSION</div>
                        <h1>{view === 'due' ? '今日复习' : '错题再练'}</h1>
                        <p>
                          {activeReview
                            ? `剩余 ${reviewList.length} 个知识点 · 先回忆，再查看反馈`
                            : '这一轮已经完成。'}
                        </p>
                      </div>
                    </div>

                    {!activeReview ? (
                      <button
                        type="button"
                        className="button primary"
                        onClick={() => {
                          setView('lesson');
                          setActiveReviewKey(null);
                          resetTransient();
                        }}
                      >
                        回到学习
                      </button>
                    ) : (
                      <SpotlightCard
                        as="article"
                        className="lesson-panel"
                        spotlightColor="rgba(29, 102, 93, 0.06)"
                      >
                        <div className="lesson-banner">
                          <div className="eyebrow">{activeReview.chapter.title}</div>
                          <h2>{activeReview.lesson.title}</h2>
                        </div>
                        <div className="lesson-body">
                          <QuestionBlock
                            question={
                              view === 'due'
                                ? activeReview.lesson.check
                                : activeReview.lesson.practice
                            }
                            selected={answers.review}
                            onAnswer={(idx) => handleAnswer('review', idx)}
                          />
                          <div className="panel-actions">
                            <button
                              type="button"
                              className="button secondary"
                              onClick={() => {
                                setView('lesson');
                                setActiveReviewKey(null);
                                resetTransient();
                              }}
                            >
                              回到学习
                            </button>
                            {Number.isInteger(answers.review) && (
                              <button
                                type="button"
                                className="button primary"
                                onClick={() => {
                                  setActiveReviewKey(null);
                                  resetTransient();
                                }}
                              >
                                继续 →
                              </button>
                            )}
                          </div>
                          <p className="notice">复习间隔会根据回答调整；答错后可重新学习。</p>
                        </div>
                      </SpotlightCard>
                    )}
                  </div>
                )}
              </div>

              <footer>
                <span>复习实验室 · 按自己的节奏，向前一点</span>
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
                  >
                    学习方法参考 ↗
                  </a>
                </span>
              </footer>
            </section>
          </main>
        </div>

        <BackupModal
          open={backupOpen}
          progress={progress}
          chapters={chapters}
          onClose={() => setBackupOpen(false)}
          onImport={(next) => setProgress(next)}
        />
      </ClickSpark>
    </>
  );
}
