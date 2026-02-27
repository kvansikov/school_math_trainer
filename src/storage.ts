import type { LogEntry } from './types';

const LOG_KEY = 'math_trainer_log_v1';

export function appendLogEntry(entry: LogEntry): void {
  const line = JSON.stringify(entry);
  const current = localStorage.getItem(LOG_KEY);
  const next = current ? `${current}\n${line}` : line;
  localStorage.setItem(LOG_KEY, next);
}

export function readLogLines(limit = 200): string[] {
  const current = localStorage.getItem(LOG_KEY);
  if (!current) return [];

  const lines = current.split('\n').filter(Boolean);
  return lines.slice(-limit);
}

export function getLogKey(): string {
  return LOG_KEY;
}
