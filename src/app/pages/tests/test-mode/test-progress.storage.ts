import type { ProcessedQuestion, TestAnswers } from './test-mode.model';

const STORAGE_PREFIX = 'test-progress';

/** Estado de un intento en curso que se guarda para sobrevivir a una recarga de la página. */
export interface TestProgress {
  questions: readonly ProcessedQuestion[];
  answers: TestAnswers;
  flagged: readonly string[];
  currentIndex: number;
  /** Instante de inicio (ms desde epoch); el cronómetro se calcula a partir de él. */
  startedAt: number;
}

function storageKey(attemptId: string): string {
  return `${STORAGE_PREFIX}:${attemptId}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isProcessedQuestion(value: unknown): value is ProcessedQuestion {
  if (!isRecord(value)) return false;
  const { id, stem, correctKey, kind } = value;
  if (typeof id !== 'string' || typeof stem !== 'string' || typeof correctKey !== 'string') {
    return false;
  }
  if (kind === 'model') return typeof value['modelType'] === 'string';
  return kind === 'choice' && Array.isArray(value['options']);
}

function isAnswers(value: unknown): value is TestAnswers {
  return isRecord(value) && Object.values(value).every((answer) => typeof answer === 'string');
}

function parseProgress(value: unknown): TestProgress | null {
  if (!isRecord(value)) return null;
  const { questions, answers, flagged, currentIndex, startedAt } = value;

  const isValid =
    Array.isArray(questions) &&
    questions.length > 0 &&
    questions.every(isProcessedQuestion) &&
    isAnswers(answers) &&
    Array.isArray(flagged) &&
    flagged.every((id) => typeof id === 'string') &&
    typeof currentIndex === 'number' &&
    typeof startedAt === 'number';

  if (!isValid) return null;
  return {
    questions,
    answers,
    flagged,
    currentIndex: Math.min(Math.max(0, currentIndex), questions.length - 1),
    startedAt,
  };
}

export function loadTestProgress(attemptId: string): TestProgress | null {
  try {
    const raw = sessionStorage.getItem(storageKey(attemptId));
    return raw ? parseProgress(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveTestProgress(attemptId: string, progress: TestProgress): void {
  try {
    sessionStorage.setItem(storageKey(attemptId), JSON.stringify(progress));
  } catch {
    // Almacenamiento no disponible o lleno: el intento sigue, pero no sobrevivirá a una recarga.
  }
}

export function clearTestProgress(attemptId: string): void {
  try {
    sessionStorage.removeItem(storageKey(attemptId));
  } catch {
    // Almacenamiento no disponible: no hay nada que borrar.
  }
}
