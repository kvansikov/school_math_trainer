import type { EvalResult, Task } from './types';

const EPSILON = 1e-9;

function normalizeBasic(value: string): string {
  return value.trim().replace(',', '.').replace(/\s*\/\s*/g, '/');
}

function normalizeText(value: string): string {
  return normalizeBasic(value).toLowerCase();
}

function parseFraction(value: string): { n: number; d: number } | null {
  const normalized = normalizeBasic(value);
  const match = normalized.match(/^([+-]?\d+)\/([+-]?\d+)$/);
  if (!match) return null;

  const n = Number(match[1]);
  const d = Number(match[2]);
  if (!Number.isInteger(n) || !Number.isInteger(d) || d === 0) return null;

  return { n, d };
}

function equalNumbers(a: number, b: number): boolean {
  const aa = Object.is(a, -0) ? 0 : a;
  const bb = Object.is(b, -0) ? 0 : b;
  return Math.abs(aa - bb) < EPSILON;
}

function isAccepted(task: Task, userRaw: string, comparator: (a: string, b: string) => boolean): boolean {
  const candidates = [task.answer, ...(task.acceptedAnswers ?? [])];
  return candidates.some((candidate) => comparator(userRaw, candidate));
}

export function evaluateAnswer(task: Task, userAnswerRaw: string): EvalResult {
  const normalized = normalizeBasic(userAnswerRaw);

  if (!normalized) {
    return { status: 'empty', message: 'Введите ответ', isCorrect: false };
  }

  if (task.answerType === 'text') {
    const ok = isAccepted(task, normalized, (user, candidate) => normalizeText(user) === normalizeText(candidate));
    return {
      status: ok ? 'correct' : 'incorrect',
      message: ok ? '✅ Верно' : '❌ Неверно',
      isCorrect: ok
    };
  }

  if (task.answerType === 'number') {
    const userNum = Number(normalized);
    if (!Number.isFinite(userNum)) {
      return { status: 'invalid', message: 'Неверный формат ответа', isCorrect: false };
    }

    const ok = isAccepted(task, normalized, (user, candidate) => {
      const c = Number(normalizeBasic(candidate));
      if (!Number.isFinite(c)) return false;
      return equalNumbers(Number(user), c);
    });

    return {
      status: ok ? 'correct' : 'incorrect',
      message: ok ? '✅ Верно' : '❌ Неверно',
      isCorrect: ok
    };
  }

  const userFraction = parseFraction(normalized);
  if (!userFraction) {
    return { status: 'invalid', message: 'Неверный формат ответа', isCorrect: false };
  }

  const ok = isAccepted(task, normalized, (user, candidate) => {
    const f1 = parseFraction(user);
    const f2 = parseFraction(candidate);

    if (f1 && f2) {
      return f1.n * f2.d === f2.n * f1.d;
    }

    const asNumber = Number(normalizeBasic(candidate));
    if (!Number.isFinite(asNumber)) return false;
    return equalNumbers(f1!.n / f1!.d, asNumber);
  });

  return {
    status: ok ? 'correct' : 'incorrect',
    message: ok ? '✅ Верно' : '❌ Неверно',
    isCorrect: ok
  };
}
