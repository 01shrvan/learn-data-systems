const VERSION = 'v1';
const PROGRESS_KEY = `lds:progress:${VERSION}`;
const DRAFTS_KEY = `lds:drafts:${VERSION}`;
const QUIZ_KEY = `lds:quiz:${VERSION}`;

export const PROGRESS_EVENT = 'lds:progress-change';

type Store = Record<string, number>;

function read<T extends object>(key: string, fallback: T): T {
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: object): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
  }
}

function announce(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(PROGRESS_EVENT));
}

export function getCompleted(): Store {
  return read<Store>(PROGRESS_KEY, {});
}

export function isComplete(key: string): boolean {
  return key in getCompleted();
}

export function setComplete(key: string, done = true): void {
  const store = getCompleted();
  if (done) store[key] = Date.now();
  else delete store[key];
  write(PROGRESS_KEY, store);
  announce();
}

export function toggleComplete(key: string): boolean {
  const next = !isComplete(key);
  setComplete(key, next);
  return next;
}

export function completionRatio(keys: string[]): number {
  if (!keys.length) return 0;
  const store = getCompleted();
  const done = keys.filter((k) => k in store).length;
  return done / keys.length;
}

export function firstIncomplete(keys: string[]): string | null {
  const store = getCompleted();
  return keys.find((k) => !(k in store)) ?? null;
}

export function resetAll(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(PROGRESS_KEY);
    localStorage.removeItem(DRAFTS_KEY);
    localStorage.removeItem(QUIZ_KEY);
  } catch {
  }
  announce();
}

export function getDraft(labId: string): string | null {
  const drafts = read<Record<string, string>>(DRAFTS_KEY, {});
  return drafts[labId] ?? null;
}

export function saveDraft(labId: string, code: string): void {
  const drafts = read<Record<string, string>>(DRAFTS_KEY, {});
  drafts[labId] = code;
  write(DRAFTS_KEY, drafts);
}

export function clearDraft(labId: string): void {
  const drafts = read<Record<string, string>>(DRAFTS_KEY, {});
  delete drafts[labId];
  write(DRAFTS_KEY, drafts);
}

export function getQuizAnswer(quizId: string): number | null {
  const answers = read<Record<string, number>>(QUIZ_KEY, {});
  return quizId in answers ? answers[quizId] : null;
}

export function saveQuizAnswer(quizId: string, choice: number): void {
  const answers = read<Record<string, number>>(QUIZ_KEY, {});
  answers[quizId] = choice;
  write(QUIZ_KEY, answers);
  announce();
}

export function onProgressChange(fn: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(PROGRESS_EVENT, fn);

  window.addEventListener('storage', fn);
  return () => {
    window.removeEventListener(PROGRESS_EVENT, fn);
    window.removeEventListener('storage', fn);
  };
}
