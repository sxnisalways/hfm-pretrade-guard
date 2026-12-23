import {
  DAILY_HARD_STOP_R,
  DAILY_WARN_R,
  WEEKLY_HARD_STOP_R,
} from './instruments';
import type {
  CircuitBreakerEntry,
  CircuitBreakerState,
  CircuitBreakerStatus,
  StorageLike,
} from '../types/trading';

export const CIRCUIT_BREAKER_STORAGE_KEY =
  'hfm_pretrade_guard_circuit_breaker_v1';
const MAX_HISTORY_ENTRIES = 30;
const EPS = 1e-9;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function getDefaultStorage(): StorageLike | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function getDefaultCircuitBreakerState(): CircuitBreakerState {
  return {
    dailyR: 0,
    weeklyR: 0,
    entries: [],
    lastUpdated: new Date().toISOString(),
  };
}

function isValidEntry(value: unknown): value is CircuitBreakerEntry {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.rValue === 'number' &&
    Number.isFinite(candidate.rValue) &&
    typeof candidate.timestamp === 'string'
  );
}

export function loadCircuitBreaker(
  storage: StorageLike | null = getDefaultStorage()
): CircuitBreakerState {
  if (!storage) {
    return getDefaultCircuitBreakerState();
  }
  try {
    const raw = storage.getItem(CIRCUIT_BREAKER_STORAGE_KEY);
    if (!raw) {
      return getDefaultCircuitBreakerState();
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return getDefaultCircuitBreakerState();
    }
    const data = parsed as Record<string, unknown>;
    const dailyR =
      typeof data.dailyR === 'number' && Number.isFinite(data.dailyR)
        ? round2(data.dailyR)
        : 0;
    const weeklyR =
      typeof data.weeklyR === 'number' && Number.isFinite(data.weeklyR)
        ? round2(data.weeklyR)
        : 0;
    const entries = Array.isArray(data.entries)
      ? data.entries.filter(isValidEntry).slice(0, MAX_HISTORY_ENTRIES)
      : [];
    const lastUpdated =
      typeof data.lastUpdated === 'string'
        ? data.lastUpdated
        : new Date().toISOString();

    return { dailyR, weeklyR, entries, lastUpdated };
  } catch {
    return getDefaultCircuitBreakerState();
  }
}

export function saveCircuitBreaker(
  state: CircuitBreakerState,
  storage: StorageLike | null = getDefaultStorage()
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(CIRCUIT_BREAKER_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function recordTradeR(
  state: CircuitBreakerState,
  rValue: number,
  note?: string
): CircuitBreakerState {
  if (!Number.isFinite(rValue) || Math.abs(rValue) < EPS) {
    return state;
  }
  const cleanR = round2(rValue);
  const now = new Date().toISOString();
  const entry: CircuitBreakerEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    rValue: cleanR,
    timestamp: now,
    note: note?.trim() ? note.trim() : undefined,
  };
  return {
    dailyR: round2(state.dailyR + cleanR),
    weeklyR: round2(state.weeklyR + cleanR),
    entries: [entry, ...state.entries].slice(0, MAX_HISTORY_ENTRIES),
    lastUpdated: now,
  };
}

export function resetDay(state: CircuitBreakerState): CircuitBreakerState {
  return {
    ...state,
    dailyR: 0,
    lastUpdated: new Date().toISOString(),
  };
}

export function resetWeek(_state?: CircuitBreakerState): CircuitBreakerState {
  return {
    dailyR: 0,
    weeklyR: 0,
    entries: [],
    lastUpdated: new Date().toISOString(),
  };
}

export function evaluateCircuitBreaker(
  state: CircuitBreakerState
): CircuitBreakerStatus {
  const dailyR = round2(state.dailyR);
  const weeklyR = round2(state.weeklyR);
  const isDailyHardStop = dailyR <= DAILY_HARD_STOP_R + EPS;
  const isDailySoftWarning =
    !isDailyHardStop && dailyR <= DAILY_WARN_R + EPS;
  const isWeeklyHardStop = weeklyR <= WEEKLY_HARD_STOP_R + EPS;
  const isHardStopped = isDailyHardStop || isWeeklyHardStop;

  const reasons: string[] = [];
  if (isDailyHardStop) {
    reasons.push(
      `ขาดทุนรายวันถึงจุดหยุดบังคับ (Daily R = ${formatR(dailyR)} ≤ ${DAILY_HARD_STOP_R}R)`
    );
  } else if (isDailySoftWarning) {
    reasons.push(
      `คำเตือน: ขาดทุนรายวันแตะระดับเฝ้าระวัง (Daily R = ${formatR(dailyR)} ≤ ${DAILY_WARN_R}R)`
    );
  }
  if (isWeeklyHardStop) {
    reasons.push(
      `ขาดทุนรายสัปดาห์ถึงจุดหยุดบังคับ (Weekly R = ${formatR(weeklyR)} ≤ ${WEEKLY_HARD_STOP_R}R)`
    );
  }

  return {
    dailyR,
    weeklyR,
    isDailySoftWarning,
    isDailyHardStop,
    isWeeklyHardStop,
    isHardStopped,
    reasons,
  };
}

export function formatR(value: number): string {
  const rounded = round2(value);
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${rounded.toFixed(2).replace(/\.00$/, '')}R`;
}
