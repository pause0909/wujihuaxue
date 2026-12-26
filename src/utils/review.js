export const STORAGE_KEY = 'inorganic-study-progress-v1';
export const EXAM_DATE = new Date('2027-01-08T08:40:00');

export function scheduleReview(previous, correct, todayStr) {
  const streak = correct ? (previous?.streak || 0) + 1 : 0;
  const intervals = [1, 1, 3, 7, 14, 30];
  const days = intervals[Math.min(streak, intervals.length - 1)];
  const date = new Date(`${todayStr}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return { streak, due: date.toISOString().slice(0, 10) };
}

export function isDue(record, todayStr) {
  return Boolean(record && record.due <= todayStr);
}

export function migrateRecords(records, chapters) {
  const result = { ...records };
  const oldKeys = Object.keys(records);
  for (const chapter of chapters) {
    for (const lesson of chapter.lessons) {
      const destination = `${chapter.id}::${lesson.id}`;
      if (Object.hasOwn(result, destination)) continue;
      const original = oldKeys.find((key) => key.endsWith(`::${lesson.id}`));
      if (original) result[destination] = { ...records[original] };
    }
  }
  return result;
}

export function todayString() {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}

export function recordKey(chapter, lesson) {
  return `${chapter.id}::${lesson.id}`;
}

export function loadProgress(chapters) {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && saved.version === 1 && saved.records && typeof saved.records === 'object') {
      return { version: 1, records: migrateRecords(saved.records, chapters) };
    }
  } catch {
    // fall through
  }
  return { version: 1, records: {} };
}

export function examCountdownText() {
  const remaining = EXAM_DATE.getTime() - Date.now();
  if (remaining <= 0) return '考试时间已到 · 按需要继续复习';
  return `距考试约 ${Math.ceil(remaining / 86400000)} 天 · 1月8日 08:40–10:40`;
}
