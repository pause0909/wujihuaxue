import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Calculator,
  Check,
  Delete,
  FlaskConical,
  GripHorizontal,
  History,
  Minus,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  CALC_DEMO_LESSONS,
  evaluateCalcExpression,
  exprToKatex,
  formatNumber,
} from './calcEngine';
import Calc3DSurface from './Calc3DSurface';
import { ChemText } from '../../utils/katex';

const KEYPAD_ROWS = [
  [
    { id: 'sin(', label: 'sin', kind: 'fn' },
    { id: 'cos(', label: 'cos', kind: 'fn' },
    { id: 'tan(', label: 'tan', kind: 'fn' },
    { id: 'pi', label: 'π', kind: 'fn' },
    { id: 'e', label: 'e', kind: 'fn' },
  ],
  [
    { id: 'log(', label: 'log', kind: 'fn' },
    { id: 'ln(', label: 'ln', kind: 'fn' },
    { id: 'exp(', label: 'eˣ', kind: 'fn' },
    { id: '^2', label: 'x²', kind: 'fn' },
    { id: '^', label: 'xʸ', kind: 'fn' },
  ],
  [
    { id: 'sqrt(', label: '√', kind: 'fn' },
    { id: '(', label: '(', kind: 'fn' },
    { id: ')', label: ')', kind: 'fn' },
    { id: 'ANS', label: 'ANS', kind: 'fn' },
    { id: 'AC', label: 'AC', kind: 'danger' },
  ],
  [
    { id: '7', label: '7' },
    { id: '8', label: '8' },
    { id: '9', label: '9' },
    { id: '/', label: '÷', kind: 'op' },
    { id: 'BS', label: '⌫', kind: 'danger' },
  ],
  [
    { id: '4', label: '4' },
    { id: '5', label: '5' },
    { id: '6', label: '6' },
    { id: '*', label: '×', kind: 'op' },
    { id: 'e-', label: '×10⁻', kind: 'fn' },
  ],
  [
    { id: '1', label: '1' },
    { id: '2', label: '2' },
    { id: '3', label: '3' },
    { id: '-', label: '−', kind: 'op' },
    { id: 'e+', label: '×10⁺', kind: 'fn' },
  ],
  [
    { id: '0', label: '0' },
    { id: '.', label: '.' },
    { id: '00', label: '00' },
    { id: '+', label: '+', kind: 'op' },
    { id: '=', label: '=', kind: 'eq' },
  ],
];

export default function FloatingCalculator({
  toolsState,
  onUpdateTools,
  externalCommand,
  onClearExternalCommand,
  onNotify,
}) {
  const isOpen = Boolean(toolsState.calcOpen);
  const expr = toolsState.calcExpr || '';
  const ans = toolsState.calcAns || '0';
  const history = toolsState.calcHistory || [];
  const activeTab = toolsState.calcTab || 'calc';
  const angleMode = toolsState.calcAngleMode || 'deg';
  const savedPos = toolsState.calcPos || null;
  const demoPracticeLog = toolsState.demoPracticeLog || {};

  // 磁吸悬浮球偏移与长按检测
  const [fabOffset, setFabOffset] = useState({ x: 0, y: 0 });
  const [fabPressing, setFabPressing] = useState(false);
  const longPressTimerRef = useRef(null);
  const longPressTriggeredRef = useRef(false);

  // 拖动浮层状态
  const panelRef = useRef(null);
  const dragRef = useRef(null);
  const [dragPos, setDragPos] = useState(savedPos);
  useEffect(() => {
    setDragPos(savedPos);
  }, [savedPos]);

  // 化学模板状态
  const [tplType, setTplType] = useState('ph'); // 'ph' | 'nernst' | 'arrhenius'
  const [phMode, setPhMode] = useState('strong'); // 'strong' | 'weak'
  const [phConc, setPhConc] = useState('0.0025');
  const [phKa, setPhKa] = useState('1.76e-5');
  const [nernstE0, setNernstE0] = useState('0.771');
  const [nernstN, setNernstN] = useState('1');
  const [nernstOx, setNernstOx] = useState('0.5');
  const [nernstRed, setNernstRed] = useState('0.05');
  const [arrK1, setArrK1] = useState('1.0');
  const [arrEa, setArrEa] = useState('52'); // kJ/mol
  const [arrT1, setArrT1] = useState('298.15');
  const [arrT2, setArrT2] = useState('318.15');

  // 实时虚拟手指演示状态
  const [demoLessonId, setDemoLessonId] = useState(CALC_DEMO_LESSONS[0].id);
  const [demoRunning, setDemoRunning] = useState(false);
  const [demoPaused, setDemoPaused] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState(1);
  const [demoStepIdx, setDemoStepIdx] = useState(-1);
  const [demoTargetKey, setDemoTargetKey] = useState(null);
  const [demoPressedKey, setDemoPressedKey] = useState(null);
  const [demoFinishedId, setDemoFinishedId] = useState(null);
  const [tryInput, setTryInput] = useState('');
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0, visible: false, pressing: false });

  const demoPausedRef = useRef(demoPaused);
  const demoSpeedRef = useRef(demoSpeed);
  const demoCancelRef = useRef(false);
  const exprRef = useRef(expr);
  const ansRef = useRef(ans);
  const historyRef = useRef(history);
  const angleModeRef = useRef(angleMode);
  demoPausedRef.current = demoPaused;
  demoSpeedRef.current = demoSpeed;
  exprRef.current = expr;
  ansRef.current = ans;
  historyRef.current = history;
  angleModeRef.current = angleMode;

  const evalRes = useMemo(
    () => evaluateCalcExpression(expr, { ans, angleMode }),
    [expr, ans, angleMode]
  );

  const katexFormula = useMemo(() => exprToKatex(expr), [expr]);

  const stopDemo = useCallback(() => {
    demoCancelRef.current = true;
    setDemoRunning(false);
    setDemoPaused(false);
    setDemoTargetKey(null);
    setDemoPressedKey(null);
    setCursorPos((p) => ({ ...p, visible: false, pressing: false }));
  }, []);

  useEffect(() => {
    return () => {
      demoCancelRef.current = true;
    };
  }, []);

  // 处理来自附录搜索或总览入口卡的外部呼唤指令
  useEffect(() => {
    if (!externalCommand) return;
    stopDemo();
    const patch = { calcOpen: true };
    if (externalCommand.openMode) {
      patch.calcTab = externalCommand.openMode;
    }
    if (typeof externalCommand.expr === 'string') {
      patch.calcExpr = externalCommand.expr;
      const r = evaluateCalcExpression(externalCommand.expr, { ans: ansRef.current, angleMode: angleModeRef.current });
      if (r.ok && !r.empty) {
        patch.calcAns = r.formatted;
        patch.calcHistory = [
          { id: Date.now(), expr: externalCommand.expr, result: r.formatted, ts: Date.now() },
          ...historyRef.current.slice(0, 29),
        ];
      }
    }
    if (externalCommand.templateHint) {
      const hint = externalCommand.templateHint;
      patch.calcTab = 'templates';
      if (hint.type === 'nernst') {
        setTplType('nernst');
        if (hint.E0) setNernstE0(hint.E0);
        if (hint.n) setNernstN(hint.n);
      } else if (hint.type === 'ph_weak') {
        setTplType('ph');
        setPhMode('weak');
        if (hint.Ka) setPhKa(hint.Ka);
        if (hint.c) setPhConc(hint.c);
      }
    }
    onUpdateTools(patch);
    if (externalCommand.label && onNotify) {
      onNotify(`已填入计算器：${externalCommand.label}`, 'ok');
    }
    onClearExternalCommand?.();
  }, [externalCommand, onClearExternalCommand, onNotify, onUpdateTools, stopDemo]);

  // 全局快捷键：C 键（非输入聚焦时）或 Ctrl+K / Cmd+K 呼唤/收起
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        document.activeElement?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) stopDemo();
        onUpdateTools({ calcOpen: !isOpen });
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && !isEditable && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        if (isOpen) stopDemo();
        onUpdateTools({ calcOpen: !isOpen });
        return;
      }

      if (e.key === 'Escape' && isOpen) {
        stopDemo();
        onUpdateTools({ calcOpen: false });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onUpdateTools, stopDemo]);

  // 执行单个按键（供真人点击与虚拟手指演示共用）
  const applyCalcKey = useCallback(
    (keyId, { fromDemo = false } = {}) => {
      if (!fromDemo && demoRunning) {
        stopDemo();
      }
      const curExpr = exprRef.current || '';
      if (keyId === 'AC') {
        exprRef.current = '';
        onUpdateTools({ calcExpr: '' });
        return;
      }
      if (keyId === 'BS') {
        const next = curExpr.slice(0, -1);
        exprRef.current = next;
        onUpdateTools({ calcExpr: next });
        return;
      }
      if (keyId === '=') {
        const r = evaluateCalcExpression(curExpr, {
          ans: ansRef.current,
          angleMode: angleModeRef.current,
        });
        if (r.ok && !r.empty) {
          const item = { id: Date.now() + Math.random(), expr: curExpr, result: r.formatted, ts: Date.now() };
          const nextHist = [item, ...historyRef.current.slice(0, 34)];
          ansRef.current = r.formatted;
          historyRef.current = nextHist;
          onUpdateTools({ calcAns: r.formatted, calcHistory: nextHist });
        }
        return;
      }
      const nextExpr = curExpr + keyId;
      exprRef.current = nextExpr;
      onUpdateTools({ calcExpr: nextExpr });
    },
    [demoRunning, onUpdateTools, stopDemo]
  );

  // 拖动标题栏定位（限制在视口内）
  const handleHeaderPointerDown = (e) => {
    if (e.target.closest('button')) return;
    if (window.innerWidth <= 640) return;
    const rect = panelRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origLeft: rect.left,
      origTop: rect.top,
      width: rect.width,
      height: rect.height,
    };
    const onMove = (mv) => {
      if (!dragRef.current) return;
      const dx = mv.clientX - dragRef.current.startX;
      const dy = mv.clientY - dragRef.current.startY;
      const maxX = Math.max(12, window.innerWidth - dragRef.current.width - 12);
      const maxY = Math.max(12, window.innerHeight - dragRef.current.height - 12);
      const nextX = Math.max(12, Math.min(maxX, dragRef.current.origLeft + dx));
      const nextY = Math.max(12, Math.min(maxY, dragRef.current.origTop + dy));
      setDragPos({ x: Math.round(nextX), y: Math.round(nextY) });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (dragRef.current) {
        dragRef.current = null;
        setDragPos((cur) => {
          if (cur) onUpdateTools({ calcPos: cur });
          return cur;
        });
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // 演示协程
  const sleepDemo = async (ms) => {
    const stepMs = 35;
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

  const startDemoLesson = async (lessonId) => {
    const lesson = CALC_DEMO_LESSONS.find((l) => l.id === lessonId) || CALC_DEMO_LESSONS[0];
    demoCancelRef.current = false;
    setDemoLessonId(lesson.id);
    setDemoRunning(true);
    setDemoPaused(false);
    setDemoFinishedId(null);
    setTryInput('');
    onUpdateTools({
      calcTab: 'demo',
      calcAngleMode: lesson.angleMode || 'deg',
    });

    await sleepDemo(220);

    for (let i = 0; i < lesson.steps.length; i += 1) {
      if (demoCancelRef.current) break;
      const st = lesson.steps[i];
      setDemoStepIdx(i);
      setDemoTargetKey(st.key);

      const btnEl = panelRef.current?.querySelector(`[data-calc-key="${CSS.escape(st.key)}"]`);
      if (btnEl) {
        const rect = btnEl.getBoundingClientRect();
        setCursorPos({
          x: rect.left + rect.width * 0.55,
          y: rect.top + rect.height * 0.55,
          visible: true,
          pressing: false,
        });
      }

      // 停顿让用户看清高亮按键与字幕
      if (!(await sleepDemo(460))) break;

      // 模拟手指按下回弹
      setCursorPos((p) => ({ ...p, pressing: true }));
      setDemoPressedKey(st.key);
      applyCalcKey(st.key, { fromDemo: true });

      if (!(await sleepDemo(200))) break;
      setCursorPos((p) => ({ ...p, pressing: false }));
      setDemoPressedKey(null);

      // 等号收尾稍多停留一点让用户看结果
      if (!(await sleepDemo(st.key === '=' ? 900 : 280))) break;
    }

    if (!demoCancelRef.current) {
      setDemoRunning(false);
      setDemoTargetKey(null);
      setDemoPressedKey(null);
      setCursorPos((p) => ({ ...p, visible: false, pressing: false }));
      setDemoFinishedId(lesson.id);
    }
  };

  // 计算化学模板实时结果
  const tplComputed = useMemo(() => {
    if (tplType === 'ph') {
      const c = Number(phConc);
      if (!(c > 0)) return { ok: false, msg: '请输入大于 0 的浓度' };
      if (phMode === 'strong') {
        const ph = -Math.log10(c);
        return {
          ok: true,
          title: `pH = ${ph.toFixed(3)}`,
          sub: `pOH = ${(14 - ph).toFixed(3)}`,
          latex: `$\\mathrm{pH} = -\\lg(${phConc}) = ${ph.toFixed(3)}$`,
          calcExpr: `-log(${phConc})`,
        };
      }
      const ka = Number(phKa);
      if (!(ka > 0)) return { ok: false, msg: '请输入大于 0 的电离常数 Ka' };
      // 精确一元二次方程 [H+] = (-Ka + sqrt(Ka^2 + 4 Ka c)) / 2
      const h = (-ka + Math.sqrt(ka * ka + 4 * ka * c)) / 2;
      const ph = -Math.log10(h);
      const approxPh = -Math.log10(Math.sqrt(ka * c));
      return {
        ok: true,
        title: `pH = ${ph.toFixed(3)}`,
        sub: `最简近似 pH ≈ ${approxPh.toFixed(3)} · [H⁺] = ${formatNumber(h)} mol·L⁻¹`,
        latex: `$[\\ce{H^+}] = \\sqrt{K_{\\mathrm{a}}^{\\ominus}\\cdot c} \\Rightarrow \\mathrm{pH} = ${ph.toFixed(3)}$`,
        calcExpr: `-log(sqrt(${phKa} * ${phConc}))`,
      };
    }

    if (tplType === 'nernst') {
      const e0 = Number(nernstE0);
      const n = Number(nernstN);
      const ox = Number(nernstOx);
      const red = Number(nernstRed);
      if (!Number.isFinite(e0) || !(n > 0) || !(ox > 0) || !(red > 0)) {
        return { ok: false, msg: '请确保 n > 0 且氧化态/还原态浓度 > 0' };
      }
      const phi = e0 + (0.05916 / n) * Math.log10(ox / red);
      return {
        ok: true,
        title: `φ = ${phi.toFixed(4)} V`,
        sub: `298.15 K 下相对标准态偏移 ${(phi - e0 >= 0 ? '+' : '') + (phi - e0).toFixed(4)} V`,
        latex: `$\\varphi = ${e0} + \\dfrac{0.05916}{${n}}\\lg\\dfrac{${ox}}{${red}} = ${phi.toFixed(4)}\\ \\mathrm{V}$`,
        calcExpr: `${e0} + (0.05916/${n}) * log(${ox}/${red})`,
      };
    }

    // 阿伦尼乌斯方程
    const k1 = Number(arrK1);
    const eaKj = Number(arrEa);
    const t1 = Number(arrT1);
    const t2 = Number(arrT2);
    if (!(k1 > 0) || !Number.isFinite(eaKj) || !(t1 > 0) || !(t2 > 0)) {
      return { ok: false, msg: '请输入正数 k₁ 与开尔文温度 T₁, T₂' };
    }
    const ratio = Math.exp(((eaKj * 1000) / 8.3145) * (1 / t1 - 1 / t2));
    const k2 = k1 * ratio;
    return {
      ok: true,
      title: `k₂ = ${formatNumber(k2)}`,
      sub: `速率倍数 k₂ / k₁ = ${formatNumber(ratio)} 倍`,
      latex: `$k_2 = ${k1}\\cdot\\exp\\!\\left[\\dfrac{${eaKj}\\times 10^3}{8.3145}\\left(\\dfrac{1}{${t1}}-\\dfrac{1}{${t2}}\\right)\\right] = ${formatNumber(k2)}$`,
      calcExpr: `${k1} * exp((${eaKj}*1000/8.3145)*(1/${t1} - 1/${t2}))`,
    };
  }, [tplType, phMode, phConc, phKa, nernstE0, nernstN, nernstOx, nernstRed, arrK1, arrEa, arrT1, arrT2]);

  // 演示完同类题提交
  const activeLesson =
    CALC_DEMO_LESSONS.find((l) => l.id === demoLessonId) || CALC_DEMO_LESSONS[0];
  const currentStep =
    demoStepIdx >= 0 && activeLesson.steps[demoStepIdx] ? activeLesson.steps[demoStepIdx] : null;
  const practiceRecord = demoPracticeLog[activeLesson.id] || null;

  const handleCheckPractice = () => {
    const val = Number(tryInput.trim());
    if (!Number.isFinite(val)) return;
    const p = activeLesson.practice;
    const isCorrect = Math.abs(val - p.expected) <= p.tolerance;
    onUpdateTools({
      demoPracticeLog: {
        ...demoPracticeLog,
        [activeLesson.id]: {
          answer: tryInput.trim(),
          correct: isCorrect,
          ts: Date.now(),
        },
      },
    });
    if (onNotify) {
      onNotify(isCorrect ? '回答正确，演示题已掌握并自动保存！' : `差一点，参考答案约为 ${p.answerText}`, isCorrect ? 'ok' : 'err');
    }
  };

  // 右下角磁吸悬浮球交互（点击 + 手机长按）
  const handleFabPointerMove = (e) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.24;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.24;
    setFabOffset({ x: Math.max(-9, Math.min(9, dx)), y: Math.max(-9, Math.min(9, dy)) });
  };

  const handleFabPointerDown = () => {
    setFabPressing(true);
    longPressTriggeredRef.current = false;
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      setFabPressing(false);
      onUpdateTools({ calcOpen: true });
      if (navigator.vibrate) navigator.vibrate(18);
    }, 360);
  };

  const handleFabPointerUp = () => {
    setFabPressing(false);
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleFabClick = () => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    if (isOpen) stopDemo();
    onUpdateTools({ calcOpen: !isOpen });
  };

  const panelStyle =
    dragPos && typeof window !== 'undefined' && window.innerWidth > 640
      ? { left: dragPos.x, top: dragPos.y, right: 'auto', bottom: 'auto' }
      : undefined;

  return (
    <>
      {/* 虚拟手指光标（固定层级，精确落在当前按压按键上） */}
      {cursorPos.visible && isOpen && (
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

      {/* 右下角固定磁吸悬浮按钮 */}
      <div className="calc-fab-wrap">
        <button
          type="button"
          id="floatingCalcFab"
          className={`calc-fab ${isOpen ? 'is-open' : ''} ${fabPressing ? 'is-pressing' : ''}`}
          style={{
            transform: `translate3d(${fabOffset.x}px, ${fabOffset.y}px, 0)`,
          }}
          aria-label={isOpen ? '收起科学计算器' : '呼唤悬浮科学计算器（快捷键 C 或 Ctrl+K）'}
          title="科学计算器（点击或长按呼唤 · 快捷键 C / Ctrl+K）"
          onPointerMove={handleFabPointerMove}
          onPointerLeave={() => {
            setFabOffset({ x: 0, y: 0 });
            handleFabPointerUp();
          }}
          onPointerDown={handleFabPointerDown}
          onPointerUp={handleFabPointerUp}
          onPointerCancel={handleFabPointerUp}
          onClick={handleFabClick}
        >
          <span className="calc-fab-ring" aria-hidden="true" />
          {isOpen ? <Minus size={22} strokeWidth={2.4} /> : <Calculator size={22} strokeWidth={2.2} />}
          <span className="calc-fab-kbd">C</span>
        </button>
      </div>

      {/* 弹簧弹出悬浮计算器面板 */}
      {isOpen && (
        <aside
          ref={panelRef}
          id="floatingCalcPanel"
          className={`calc-float-panel ${activeTab === '3d' ? 'is-wide' : ''}`}
          style={panelStyle}
          role="dialog"
          aria-label="悬浮科学计算器"
        >
          {/* 可拖动标题栏 */}
          <div className="calc-header" onPointerDown={handleHeaderPointerDown}>
            <div className="calc-header-left">
              <GripHorizontal size={15} style={{ color: 'var(--dawn-mu)' }} />
              <Calculator size={15} style={{ color: 'var(--dawn-accent)' }} />
              <span className="calc-header-title">化学科学计算器</span>
              <span className="calc-header-hint">拖动移位 · C / Ctrl+K 收放</span>
            </div>
            <div className="calc-header-actions">
              {dragPos && (
                <button
                  type="button"
                  className="calc-icon-btn"
                  title="复位到右下角"
                  aria-label="复位到右下角"
                  onClick={() => {
                    setDragPos(null);
                    onUpdateTools({ calcPos: null });
                  }}
                >
                  <RotateCcw size={13} />
                </button>
              )}
              <button
                type="button"
                id="btnCalcMinimize"
                className="calc-icon-btn"
                title="最小化收回悬浮球（自动留存状态）"
                aria-label="最小化收回悬浮球"
                onClick={() => {
                  stopDemo();
                  onUpdateTools({ calcOpen: false });
                }}
              >
                <Minus size={15} />
              </button>
            </div>
          </div>

          {/* 顶部功能模式条 */}
          <div className="calc-mode-bar" role="tablist">
            <button
              type="button"
              id="calcTabCalc"
              className={`calc-mode-pill ${activeTab === 'calc' ? 'is-active' : ''}`}
              onClick={() => {
                stopDemo();
                onUpdateTools({ calcTab: 'calc' });
              }}
            >
              <Calculator size={13} /> 计算器
            </button>
            <button
              type="button"
              id="calcTabTemplates"
              className={`calc-mode-pill ${activeTab === 'templates' ? 'is-active' : ''}`}
              onClick={() => {
                stopDemo();
                onUpdateTools({ calcTab: 'templates' });
              }}
            >
              <FlaskConical size={13} /> 化学模板
            </button>
            <button
              type="button"
              id="calcTab3D"
              className={`calc-mode-pill ${activeTab === '3d' ? 'is-active' : ''}`}
              onClick={() => {
                stopDemo();
                onUpdateTools({ calcTab: '3d' });
              }}
            >
              <Box size={13} /> 3D 曲面
            </button>
            <button
              type="button"
              id="calcTabDemo"
              className={`calc-mode-pill ${activeTab === 'demo' ? 'is-active' : ''}`}
              onClick={() => onUpdateTools({ calcTab: 'demo' })}
            >
              <Sparkles size={13} /> 演示
            </button>
          </div>

          <div className="calc-body">
            {/* ========== 演示模式顶部题库与字幕条（下方保留真实屏幕与键盘！） ========== */}
            {activeTab === 'demo' && (
              <>
                <div className="demo-control-bar">
                  <div className="demo-lessons-grid">
                    {CALC_DEMO_LESSONS.map((les) => (
                      <button
                        key={les.id}
                        type="button"
                        data-demo-lesson={les.id}
                        className={`demo-lesson-btn ${demoLessonId === les.id ? 'is-active' : ''}`}
                        onClick={() => startDemoLesson(les.id)}
                      >
                        {les.title}
                        {demoPracticeLog[les.id]?.correct ? ' ✓' : ''}
                      </button>
                    ))}
                  </div>
                  <div className="demo-speed-group">
                    {demoRunning ? (
                      <button
                        type="button"
                        className="demo-lesson-btn"
                        onClick={() => setDemoPaused((p) => !p)}
                      >
                        {demoPaused ? <Play size={12} /> : <Pause size={12} />}
                        {demoPaused ? '继续' : '暂停'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        id="btnCalcStartDemo"
                        className="demo-lesson-btn is-active"
                        onClick={() => startDemoLesson(demoLessonId)}
                      >
                        <Play size={12} /> {demoFinishedId === demoLessonId ? '重播' : '开始演示'}
                      </button>
                    )}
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
                  </div>
                </div>

                <div className="demo-subtitle-bar" role="status" aria-live="polite">
                  <span className="demo-subtitle-step">
                    {demoRunning && currentStep
                      ? `正在演示「${activeLesson.title}」第 ${demoStepIdx + 1}/${activeLesson.steps.length} 步（点任意计算器按键立即退出）`
                      : `演示题目 · ${activeLesson.badge}`}
                  </span>
                  <span className="demo-subtitle-text">
                    {demoRunning && currentStep ? (
                      currentStep.caption
                    ) : (
                      <ChemText text={activeLesson.problemLatex} />
                    )}
                  </span>
                </div>
              </>
            )}

            {/* ========== 科学计算器主界面（calc 模式和 demo 模式共用同一套真实键盘） ========== */}
            {(activeTab === 'calc' || activeTab === 'demo') && (
              <>
                <div className="calc-screen">
                  <div className="calc-screen-top">
                    <span>math.js 引擎 · KaTeX 印刷预览</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>ANS = {ans}</span>
                      <button
                        type="button"
                        className="calc-angle-toggle"
                        onClick={() =>
                          onUpdateTools({ calcAngleMode: angleMode === 'deg' ? 'rad' : 'deg' })
                        }
                      >
                        {angleMode.toUpperCase()}
                      </button>
                    </div>
                  </div>

                  <div className="calc-katex-preview" aria-label="印刷版公式预览">
                    {katexFormula ? (
                      <ChemText text={katexFormula} />
                    ) : (
                      <span style={{ opacity: 0.45, fontSize: 12.5 }}>
                        点击按键或直接用键盘输入表达式…
                      </span>
                    )}
                  </div>

                  <input
                    id="calcExprInput"
                    className="calc-expr-input"
                    type="text"
                    value={expr}
                    placeholder="例如：-log(0.0025) 或 sqrt(1.76e-5 * 0.1)"
                    onChange={(e) => {
                      if (demoRunning) stopDemo();
                      onUpdateTools({ calcExpr: e.target.value });
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        applyCalcKey('=');
                      }
                    }}
                  />

                  <div className="calc-result-row">
                    <span style={{ fontSize: 11.5, color: 'var(--dawn-mu)' }}>实时结果</span>
                    <span
                      id="calcLiveResult"
                      className={`calc-result-val ${!evalRes.ok && expr ? 'is-err' : ''}`}
                    >
                      {!expr ? '0' : evalRes.ok ? `= ${evalRes.formatted}` : evalRes.error}
                    </span>
                  </div>
                </div>

                {/* 演示结束后的「你来试试」同类题 */}
                {activeTab === 'demo' && demoFinishedId === activeLesson.id && (
                  <div className="demo-try-card" id="demoTryCard">
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: '#fdba74' }}>
                      演示完成 · 你来试试（同类题自动留存记录）
                    </div>
                    <div style={{ fontSize: 13, lineHeight: 1.55 }}>
                      <ChemText text={activeLesson.practice.promptLatex} />
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--dawn-dim)' }}>
                      <ChemText text={activeLesson.practice.hintLatex} />
                    </div>
                    <div className="demo-try-row">
                      <input
                        id="demoTryInput"
                        type="text"
                        value={tryInput}
                        onChange={(e) => setTryInput(e.target.value)}
                        placeholder="输入你算出的数值…"
                      />
                      {evalRes.ok && !evalRes.empty && (
                        <button
                          type="button"
                          className="demo-lesson-btn"
                          onClick={() => setTryInput(evalRes.formatted)}
                        >
                          用屏幕值
                        </button>
                      )}
                      <button
                        type="button"
                        id="btnDemoTryCheck"
                        className="demo-lesson-btn is-active"
                        onClick={handleCheckPractice}
                      >
                        <Check size={12} /> 核对
                      </button>
                    </div>
                    {practiceRecord && (
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: practiceRecord.correct ? '#6ee7b7' : '#fda4af',
                        }}
                      >
                        {practiceRecord.correct
                          ? `✓ 已答对（你的答案：${practiceRecord.answer}，记录已自动留存）`
                          : `× 上次提交 ${practiceRecord.answer}，参考答案约为 ${activeLesson.practice.answerText}`}
                      </div>
                    )}
                  </div>
                )}

                {/* 真实科学计算器按键网格（DawnUI 回弹手感） */}
                <div className="calc-keypad" role="group" aria-label="科学计算器按键">
                  {KEYPAD_ROWS.flat().map((k) => {
                    const isTarget = demoTargetKey === k.id;
                    const isPressed = demoPressedKey === k.id;
                    return (
                      <button
                        key={k.id}
                        type="button"
                        data-calc-key={k.id}
                        className={`calc-key ${k.kind ? `is-${k.kind}` : ''} ${
                          isTarget ? 'is-demo-target' : ''
                        } ${isPressed ? 'is-demo-pressed' : ''}`}
                        onClick={() => applyCalcKey(k.id)}
                      >
                        {k.id === 'BS' ? <Delete size={15} /> : k.label}
                      </button>
                    );
                  })}
                </div>

                {/* 计算历史自动留存 */}
                {activeTab === 'calc' && (
                  <div className="calc-history-box">
                    <div className="calc-history-head">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <History size={12} /> 计算历史（自动留存 · 共 {history.length} 条）
                      </span>
                      {history.length > 0 && (
                        <button
                          type="button"
                          className="calc-angle-toggle"
                          onClick={() => onUpdateTools({ calcHistory: [] })}
                          title="清空计算历史"
                        >
                          <Trash2 size={11} />
                        </button>
                      )}
                    </div>
                    {history.length === 0 ? (
                      <div style={{ fontSize: 12, color: 'var(--dawn-mu)', padding: '2px 0' }}>
                        按 = 后结果自动记录在这里，关掉浏览器重开仍在。
                      </div>
                    ) : (
                      <div className="calc-history-list">
                        {history.slice(0, 12).map((h) => (
                          <button
                            key={h.id}
                            type="button"
                            className="calc-history-item"
                            onClick={() => onUpdateTools({ calcExpr: h.expr })}
                          >
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {h.expr}
                            </span>
                            <strong>= {h.result}</strong>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* ========== 化学常用一键模板 ========== */}
            {activeTab === 'templates' && (
              <div className="chem-tpl-card">
                <div className="chem-tpl-tabs">
                  <button
                    type="button"
                    className={`calc-mode-pill ${tplType === 'ph' ? 'is-active' : ''}`}
                    onClick={() => setTplType('ph')}
                  >
                    pH 计算
                  </button>
                  <button
                    type="button"
                    className={`calc-mode-pill ${tplType === 'nernst' ? 'is-active' : ''}`}
                    onClick={() => setTplType('nernst')}
                  >
                    能斯特方程
                  </button>
                  <button
                    type="button"
                    className={`calc-mode-pill ${tplType === 'arrhenius' ? 'is-active' : ''}`}
                    onClick={() => setTplType('arrhenius')}
                  >
                    阿伦尼乌斯
                  </button>
                </div>

                {tplType === 'ph' && (
                  <>
                    <div className="chem-tpl-formula">
                      <ChemText
                        text={
                          phMode === 'strong'
                            ? '$\\mathrm{pH} = -\\lg\\,c(\\ce{H^+})$'
                            : '$\\mathrm{pH} = -\\lg\\!\\left(\\dfrac{-K_{\\mathrm{a}}^{\\ominus}+\\sqrt{(K_{\\mathrm{a}}^{\\ominus})^2+4K_{\\mathrm{a}}^{\\ominus}c}}{2}\\right)$'
                        }
                      />
                    </div>
                    <div className="chem-tpl-tabs">
                      <button
                        type="button"
                        className={`demo-lesson-btn ${phMode === 'strong' ? 'is-active' : ''}`}
                        onClick={() => setPhMode('strong')}
                      >
                        强酸直接求 pH
                      </button>
                      <button
                        type="button"
                        className={`demo-lesson-btn ${phMode === 'weak' ? 'is-active' : ''}`}
                        onClick={() => setPhMode('weak')}
                      >
                        一元弱酸 (Ka, c)
                      </button>
                    </div>
                    <div className="chem-tpl-grid">
                      <div className="chem-tpl-field">
                        <label>{phMode === 'strong' ? '氢离子浓度 [H⁺] (mol·L⁻¹)' : '弱酸初始浓度 c (mol·L⁻¹)'}</label>
                        <input
                          type="text"
                          value={phConc}
                          onChange={(e) => setPhConc(e.target.value)}
                        />
                      </div>
                      {phMode === 'weak' && (
                        <div className="chem-tpl-field">
                          <label>电离常数 Ka⊖（默认醋酸）</label>
                          <input
                            type="text"
                            value={phKa}
                            onChange={(e) => setPhKa(e.target.value)}
                          />
                        </div>
                      )}
                    </div>
                  </>
                )}

                {tplType === 'nernst' && (
                  <>
                    <div className="chem-tpl-formula">
                      <ChemText text="$\\varphi = \\varphi^{\\ominus} + \\dfrac{0.05916}{n}\\lg\\dfrac{c(\\text{氧化态})}{c(\\text{还原态})}\\quad (298.15\\ \\mathrm{K})$" />
                    </div>
                    <div className="chem-tpl-grid">
                      <div className="chem-tpl-field">
                        <label>标准电极电势 φ⊖ (V)</label>
                        <input type="text" value={nernstE0} onChange={(e) => setNernstE0(e.target.value)} />
                      </div>
                      <div className="chem-tpl-field">
                        <label>转移电子数 n</label>
                        <input type="text" value={nernstN} onChange={(e) => setNernstN(e.target.value)} />
                      </div>
                      <div className="chem-tpl-field">
                        <label>氧化态活度/浓度 Ox</label>
                        <input type="text" value={nernstOx} onChange={(e) => setNernstOx(e.target.value)} />
                      </div>
                      <div className="chem-tpl-field">
                        <label>还原态活度/浓度 Red</label>
                        <input type="text" value={nernstRed} onChange={(e) => setNernstRed(e.target.value)} />
                      </div>
                    </div>
                  </>
                )}

                {tplType === 'arrhenius' && (
                  <>
                    <div className="chem-tpl-formula">
                      <ChemText text="$\\ln\\dfrac{k_2}{k_1} = \\dfrac{E_{\\mathrm{a}}}{R}\\left(\\dfrac{1}{T_1} - \\dfrac{1}{T_2}\\right)$" />
                    </div>
                    <div className="chem-tpl-grid">
                      <div className="chem-tpl-field">
                        <label>初始速率常数 k₁</label>
                        <input type="text" value={arrK1} onChange={(e) => setArrK1(e.target.value)} />
                      </div>
                      <div className="chem-tpl-field">
                        <label>活化能 Ea (kJ·mol⁻¹)</label>
                        <input type="text" value={arrEa} onChange={(e) => setArrEa(e.target.value)} />
                      </div>
                      <div className="chem-tpl-field">
                        <label>初始温度 T₁ (K)</label>
                        <input type="text" value={arrT1} onChange={(e) => setArrT1(e.target.value)} />
                      </div>
                      <div className="chem-tpl-field">
                        <label>目标温度 T₂ (K)</label>
                        <input type="text" value={arrT2} onChange={(e) => setArrT2(e.target.value)} />
                      </div>
                    </div>
                  </>
                )}

                {tplComputed.ok ? (
                  <div className="chem-tpl-result">
                    <strong>{tplComputed.title}</strong>
                    <div style={{ fontSize: 12.5, color: 'var(--dawn-tx)' }}>{tplComputed.sub}</div>
                    <div style={{ fontSize: 13, marginTop: 2, overflowX: 'auto' }}>
                      <ChemText text={tplComputed.latex} />
                    </div>
                    <div style={{ marginTop: 6 }}>
                      <button
                        type="button"
                        className="appendix-fill-btn"
                        onClick={() => {
                          const r = evaluateCalcExpression(tplComputed.calcExpr, { ans, angleMode });
                          const nextHist =
                            r.ok && !r.empty
                              ? [
                                  { id: Date.now(), expr: tplComputed.calcExpr, result: r.formatted, ts: Date.now() },
                                  ...history.slice(0, 34),
                                ]
                              : history;
                          onUpdateTools({
                            calcTab: 'calc',
                            calcExpr: tplComputed.calcExpr,
                            calcAns: r.ok && !r.empty ? r.formatted : ans,
                            calcHistory: nextHist,
                          });
                        }}
                      >
                        <Calculator size={13} /> 送入主计算器并记入历史
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ fontSize: 12.5, color: '#fda4af' }}>{tplComputed.msg}</div>
                )}
              </div>
            )}

            {/* ========== Three.js 3D 函数曲面 / 滴定曲线 3D 版 ========== */}
            {activeTab === '3d' && (
              <Calc3DSurface
                mode={toolsState.surfaceMode || 'titration'}
                customExpr={toolsState.surfaceCustomExpr || 'sin(sqrt(x^2 + y^2)) / (1 + 0.15 * (x^2 + y^2))'}
                onChangeMode={(m) => onUpdateTools({ surfaceMode: m })}
                onChangeCustomExpr={(e) => onUpdateTools({ surfaceCustomExpr: e })}
              />
            )}
          </div>
        </aside>
      )}
    </>
  );
}
