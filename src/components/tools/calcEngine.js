/**
 * 科学计算器 math.js 引擎、KaTeX 公式美化转换与实时演示题库
 */
import { create, all } from 'mathjs';

const math = create(all, {
  number: 'number',
  precision: 14,
});

export function formatNumber(val) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return '无定义';
  if (val === 0) return '0';
  const abs = Math.abs(val);
  if (abs >= 1e8 || (abs > 0 && abs < 1e-4)) {
    const expStr = val.toExponential(4);
    return expStr.replace(/\.?0+e/, 'e').replace('e+', 'e');
  }
  return Number(val.toPrecision(10)).toString();
}

function autoCloseParens(expr) {
  let depth = 0;
  for (const ch of expr) {
    if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
  }
  return depth > 0 ? expr + ')'.repeat(depth) : expr;
}

/**
 * 使用 math.js 计算表达式，支持 DEG/RAD、log(常用对数10)、ln(自然对数)、ANS
 */
export function evaluateCalcExpression(rawExpr, { ans = 0, angleMode = 'deg' } = {}) {
  const cleaned = String(rawExpr || '')
    .trim()
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√\(/g, 'sqrt(');

  if (!cleaned) return { ok: true, empty: true, value: null, formatted: '' };

  const balanced = autoCloseParens(cleaned);
  const toRad = angleMode === 'deg' ? Math.PI / 180 : 1;

  const scope = {
    ANS: Number(ans) || 0,
    ans: Number(ans) || 0,
    pi: Math.PI,
    e: Math.E,
    log: (x) => Math.log10(x),
    lg: (x) => Math.log10(x),
    ln: (x) => Math.log(x),
    exp: (x) => Math.exp(x),
    sqrt: (x) => Math.sqrt(x),
    sin: (x) => Math.sin(x * toRad),
    cos: (x) => Math.cos(x * toRad),
    tan: (x) => Math.tan(x * toRad),
    abs: (x) => Math.abs(x),
  };

  try {
    const out = math.evaluate(balanced, scope);
    if (typeof out === 'number' && Number.isFinite(out)) {
      return { ok: true, empty: false, value: out, formatted: formatNumber(out) };
    }
    if (out && typeof out.valueOf === 'function') {
      const n = Number(out.valueOf());
      if (Number.isFinite(n)) {
        return { ok: true, empty: false, value: n, formatted: formatNumber(n) };
      }
    }
    return { ok: false, empty: false, error: '结果超出实数范围' };
  } catch {
    return { ok: false, empty: false, error: '表达式未完成或语法有误' };
  }
}

/**
 * 把原始计算器表达式转成美观的 KaTeX 印刷版数学式（返回 $...$）
 */
export function exprToKatex(rawExpr) {
  const s = String(rawExpr || '').trim();
  if (!s) return '';
  let tex = s
    .replace(/([0-9.]+)e([+-]?\d+)/gi, '$1 \\times 10^{$2}')
    .replace(/\bpi\b|π/g, '\\pi ')
    .replace(/\bANS\b/g, '\\mathrm{ANS}')
    .replace(/\blog\(/g, '\\lg(')
    .replace(/\bln\(/g, '\\ln(')
    .replace(/\bsin\(/g, '\\sin(')
    .replace(/\bcos\(/g, '\\cos(')
    .replace(/\btan\(/g, '\\tan(')
    .replace(/\bexp\(/g, '\\exp(')
    .replace(/\bsqrt\(([^()]+)\)/g, '\\sqrt{$1}')
    .replace(/\bsqrt\(/g, '\\sqrt{')
    .replace(/\*/g, ' \\times ')
    .replace(/\//g, ' \\div ')
    .replace(/\^([0-9a-zA-Z.-]+)/g, '^{$1}');

  // 补齐未闭合的花括号，防止 KaTeX 报错
  const openBraces = (tex.match(/\{/g) || []).length;
  const closeBraces = (tex.match(/\}/g) || []).length;
  if (openBraces > closeBraces) {
    tex += '}'.repeat(openBraces - closeBraces);
  }
  return `$${tex}$`;
}

/**
 * 编译 3D 曲面 z = f(x, y) 表达式
 */
export function compileSurfaceFn(rawExpr) {
  const cleaned = String(rawExpr || '').trim();
  if (!cleaned) return { ok: false, error: '请输入函数表达式' };
  try {
    const node = math.compile(cleaned);
    // 冒烟验证一次
    const testVal = node.evaluate({ x: 0.5, y: 0.5, pi: Math.PI, e: Math.E });
    if (typeof testVal !== 'number' || Number.isNaN(testVal)) {
      return { ok: false, error: '函数返回值需为实数' };
    }
    return {
      ok: true,
      fn: (x, y) => {
        try {
          const v = node.evaluate({ x, y, pi: Math.PI, e: Math.E });
          return typeof v === 'number' && Number.isFinite(v) ? v : 0;
        } catch {
          return 0;
        }
      },
    };
  } catch {
    return { ok: false, error: '无法解析该函数，示例：sin(sqrt(x^2 + y^2))' };
  }
}

/**
 * 内置 5 套计算器实时虚拟手指演示题库
 */
export const CALC_DEMO_LESSONS = [
  {
    id: 'demo-ph',
    title: 'pH 计算',
    badge: '酸碱平衡',
    angleMode: 'deg',
    problemLatex: '求 $0.0025\\ \\mathrm{mol\\cdot L^{-1}}$ 强酸溶液的 $\\mathrm{pH} = -\\lg(0.0025)$',
    steps: [
      { key: 'AC', caption: '先按 AC 清空屏幕，准备输入 pH 计算式。' },
      { key: '-', caption: '按负号 −，因为 pH 定义为氢离子浓度的负常用对数。' },
      { key: 'log(', caption: '点击 log 键，插入以 10 为底的常用对数 lg( )。' },
      { key: '0', caption: '开始输入浓度 0.0025 mol·L⁻¹：先按 0。' },
      { key: '.', caption: '按小数点。' },
      { key: '0', caption: '输入第一位小数 0。' },
      { key: '0', caption: '输入第二位小数 0。' },
      { key: '2', caption: '输入数字 2。' },
      { key: '5', caption: '输入数字 5，屏幕上已实时预览结果。' },
      { key: ')', caption: '闭合右括号，让公式书写规范完整。' },
      { key: '=', caption: '按 = 确认计算，得到 pH = 2.6021 并自动写入历史记录！' },
    ],
    practice: {
      promptLatex: '换你来试试：求 $0.005\\ \\mathrm{mol\\cdot L^{-1}}$ 盐酸溶液的 $\\mathrm{pH}$（保留 2 位小数）',
      hintLatex: '提示：按 `-log(0.005)` 即可得到结果。',
      expected: 2.301,
      tolerance: 0.03,
      answerText: '2.30',
    },
  },
  {
    id: 'demo-nernst',
    title: '能斯特方程',
    badge: '电化学',
    angleMode: 'deg',
    problemLatex: '298 K 时 $\\varphi^{\\ominus}(\\ce{Fe^3+/Fe^2+}) = 0.771\\ \\mathrm{V}$，$c(\\ce{Fe^3+})/c(\\ce{Fe^2+}) = 10$，求 $\\varphi$',
    steps: [
      { key: 'AC', caption: '按 AC 清空屏幕，准备代入能斯特方程 φ = φ⊖ + (0.0592/n)·lg(Ox/Red)。' },
      { key: '0', caption: '输入标准电极电势 φ⊖ = 0.771 V。' },
      { key: '.', caption: '输入小数点。' },
      { key: '7', caption: '输入 7。' },
      { key: '7', caption: '输入 7。' },
      { key: '1', caption: '输入 1，完成标准电势 0.771。' },
      { key: '+', caption: '按 + 号，加上能斯特修正项。' },
      { key: '0', caption: '因为转移电子数 n = 1，直接输入 0.0592。' },
      { key: '.', caption: '输入小数点。' },
      { key: '0', caption: '输入 0。' },
      { key: '5', caption: '输入 5。' },
      { key: '9', caption: '输入 9。' },
      { key: '2', caption: '输入 2。' },
      { key: '*', caption: '按 × 号，乘以浓度比的对数。' },
      { key: 'log(', caption: '按 log 键，准备输入氧化态与还原态比值 10。' },
      { key: '1', caption: '输入 1。' },
      { key: '0', caption: '输入 0（即 lg 10 = 1）。' },
      { key: ')', caption: '闭合括号。' },
      { key: '=', caption: '按 = 出结果：φ = 0.8302 V，氧化态浓度升高使电势增大！' },
    ],
    practice: {
      promptLatex: '换你来试试：若 $c(\\ce{Fe^3+})/c(\\ce{Fe^2+}) = 100$，求电极电势 $\\varphi$（单位 V，保留 3 位小数）',
      hintLatex: '提示：计算 `0.771 + 0.0592 * log(100)`。',
      expected: 0.8894,
      tolerance: 0.005,
      answerText: '0.889',
    },
  },
  {
    id: 'demo-keq',
    title: '平衡常数 K⊖',
    badge: '热力学',
    angleMode: 'deg',
    problemLatex: '已知 298.15 K 时 $\\Delta_{\\mathrm{r}}G_{\\mathrm{m}}^{\\ominus} = -5.708\\ \\mathrm{kJ\\cdot mol^{-1}}$，用 $K^{\\ominus} = e^{-\\Delta G^{\\ominus}/(RT)}$ 求 $K^{\\ominus}$',
    steps: [
      { key: 'AC', caption: '清空屏幕，准备计算 K⊖ = exp(5708 / (8.3145 × 298.15))。' },
      { key: 'exp(', caption: '按 eˣ 键，插入自然指数 exp( )。' },
      { key: '5', caption: '−ΔG⊖ = +5708 J·mol⁻¹（注意 kJ 换算成 J！）。' },
      { key: '7', caption: '输入 7。' },
      { key: '0', caption: '输入 0。' },
      { key: '8', caption: '输入 8。' },
      { key: '/', caption: '按 ÷ 号，准备除以 R·T。' },
      { key: '(', caption: '一定要加左括号把 R×T 括起来！' },
      { key: '8', caption: '输入气体常数 R = 8.3145。' },
      { key: '.', caption: '输入小数点。' },
      { key: '3', caption: '输入 3。' },
      { key: '1', caption: '输入 1。' },
      { key: '4', caption: '输入 4。' },
      { key: '*', caption: '按 × 号乘以绝对温度 298.15 K。' },
      { key: '2', caption: '输入 2。' },
      { key: '9', caption: '输入 9。' },
      { key: '8', caption: '输入 8。' },
      { key: ')', caption: '闭合分母括号。' },
      { key: ')', caption: '闭合 exp 括号。' },
      { key: '=', caption: '按 = 得到 K⊖ ≈ 10.01，热力学与平衡常数一步打通！' },
    ],
    practice: {
      promptLatex: '换你来试试：若 $\\Delta_{\\mathrm{r}}G_{\\mathrm{m}}^{\\ominus} = -11.416\\ \\mathrm{kJ\\cdot mol^{-1}}$（298 K），求 $K^{\\ominus}$（取整数）',
      hintLatex: '提示：输入 `exp(11416/(8.314*298))`。',
      expected: 100.2,
      tolerance: 3,
      answerText: '100',
    },
  },
  {
    id: 'demo-mixed',
    title: '开方对数混合',
    badge: '弱酸 pH',
    angleMode: 'deg',
    problemLatex: '求 $0.1\\ \\mathrm{mol\\cdot L^{-1}}$ 醋酸（$K_{\\mathrm{a}}^{\\ominus}=1.76\\times 10^{-5}$）的 $\\mathrm{pH} = -\\lg\\sqrt{K_{\\mathrm{a}}\\cdot c}$',
    steps: [
      { key: 'AC', caption: '清空屏幕，套用最简弱酸公式 pH = −lg(√(Ka·c))。' },
      { key: '-', caption: '先按负号 −。' },
      { key: 'log(', caption: '按 log 键，进入对数括号。' },
      { key: 'sqrt(', caption: '嵌套按 √ 键，计算 [H⁺] = √(Ka · c)。' },
      { key: '1', caption: '输入醋酸 Ka = 1.76×10⁻⁵：先按 1。' },
      { key: '.', caption: '按小数点。' },
      { key: '7', caption: '输入 7。' },
      { key: '6', caption: '输入 6。' },
      { key: '*', caption: '乘以 10 的 −5 次方。' },
      { key: '1', caption: '输入底数 10：先按 1。' },
      { key: '0', caption: '按 0。' },
      { key: '^', caption: '按 xʸ 键输入指数。' },
      { key: '(', caption: '指数是负数 −5，加括号最保险。' },
      { key: '-', caption: '输入负号 −。' },
      { key: '5', caption: '输入 5。' },
      { key: ')', caption: '闭合指数括号。' },
      { key: '*', caption: '再乘以浓度 c = 0.1 mol·L⁻¹。' },
      { key: '0', caption: '输入 0。' },
      { key: '.', caption: '按小数点。' },
      { key: '1', caption: '输入 1。' },
      { key: ')', caption: '闭合 √ 括号。' },
      { key: ')', caption: '闭合 log 括号。' },
      { key: '=', caption: '按 = 完成嵌套混合运算：pH = 2.8772！' },
    ],
    practice: {
      promptLatex: '换你来试试：求 $0.1\\ \\mathrm{mol\\cdot L^{-1}}$ 氨水（$K_{\\mathrm{b}}^{\\ominus}=1.77\\times 10^{-5}$）的 $\\mathrm{pOH}$（保留 2 位小数）',
      hintLatex: '提示：与弱酸对称，计算 `-log(sqrt(1.77e-5 * 0.1))`。',
      expected: 2.876,
      tolerance: 0.03,
      answerText: '2.88',
    },
  },
  {
    id: 'demo-trig',
    title: '三角函数运算',
    badge: '构型几何',
    angleMode: 'deg',
    problemLatex: '角度制（DEG）下验证晶体与键角常用值：$\\cos 60^\\circ + \\sin 30^\\circ$',
    steps: [
      { key: 'AC', caption: '清空屏幕，确认左上角已切换为角度制 DEG。' },
      { key: 'cos(', caption: '按 cos 键，计算 60° 的余弦值。' },
      { key: '6', caption: '输入 6。' },
      { key: '0', caption: '输入 0。' },
      { key: ')', caption: '闭合括号，cos(60°) = 0.5。' },
      { key: '+', caption: '按 + 号，加上 sin(30°)。' },
      { key: 'sin(', caption: '按 sin 键。' },
      { key: '3', caption: '输入 3。' },
      { key: '0', caption: '输入 0。' },
      { key: ')', caption: '闭合括号。' },
      { key: '=', caption: '按 = 得出精确值 1！' },
    ],
    practice: {
      promptLatex: '换你来试试：角度制下计算 $2 \\times \\sin 30^\\circ + \\cos 0^\\circ$',
      hintLatex: '提示：按 `2 * sin(30) + cos(0)`。',
      expected: 2,
      tolerance: 0.02,
      answerText: '2',
    },
  },
];
