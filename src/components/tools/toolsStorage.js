/**
 * 化学学习工具（附录搜索 + 悬浮科学计算器 + 3D 曲面 + 演示练习）全自动 localStorage 留存
 */

export const TOOLS_STORAGE_KEY = 'chem_tools_state_v1';

export function createDefaultToolsState() {
  return {
    // 附录搜索
    appendixCategory: 'all',
    appendixQuery: '',
    recentSearches: [],
    // 科学计算器
    calcOpen: false,
    calcExpr: '',
    calcAns: '0',
    calcHistory: [], // [{ id, expr, result, ts }]
    calcTab: 'calc', // 'calc' | 'templates' | '3d' | 'demo'
    calcPos: null, // { x, y } 或 null（默认停靠右下角）
    calcAngleMode: 'deg', // 'deg' | 'rad'
    // 3D 曲面设置
    surfaceMode: 'titration', // 'titration' | 'arrhenius' | 'custom'
    surfaceCustomExpr: 'sin(sqrt(x^2 + y^2)) / (1 + 0.15 * (x^2 + y^2))',
    // 演示后“你来试试”做题记录
    demoPracticeLog: {}, // { [lessonId]: { answer, correct, ts } }
  };
}

export function loadToolsState() {
  const base = createDefaultToolsState();
  try {
    const raw = localStorage.getItem(TOOLS_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return base;
    return {
      ...base,
      ...parsed,
      recentSearches: Array.isArray(parsed.recentSearches) ? parsed.recentSearches.slice(0, 12) : [],
      calcHistory: Array.isArray(parsed.calcHistory) ? parsed.calcHistory.slice(0, 40) : [],
      demoPracticeLog:
        parsed.demoPracticeLog && typeof parsed.demoPracticeLog === 'object'
          ? parsed.demoPracticeLog
          : {},
    };
  } catch {
    return base;
  }
}

export function saveToolsState(next) {
  try {
    localStorage.setItem(TOOLS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // 忽略隐私模式或配额异常
  }
}

export function clearToolsState() {
  try {
    localStorage.removeItem(TOOLS_STORAGE_KEY);
  } catch {
    // ignore
  }
}
