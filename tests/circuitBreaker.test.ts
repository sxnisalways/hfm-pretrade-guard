import { describe, expect, it } from 'vitest';
import {
  CIRCUIT_BREAKER_STORAGE_KEY,
  evaluateCircuitBreaker,
  formatR,
  getDefaultCircuitBreakerState,
  loadCircuitBreaker,
  recordTradeR,
  resetDay,
  resetWeek,
  saveCircuitBreaker,
} from '../src/lib/circuitBreaker';
import type { StorageLike } from '../src/types/trading';

function createMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

describe('circuitBreaker', () => {
  it('accumulates +2R, -1R, and fractional R without float drift', () => {
    let state = getDefaultCircuitBreakerState();
    state = recordTradeR(state, -0.1);
    state = recordTradeR(state, -0.2);
    expect(state.dailyR).toBe(-0.3);
    expect(state.weeklyR).toBe(-0.3);

    state = recordTradeR(state, 2);
    state = recordTradeR(state, -1);
    expect(state.dailyR).toBe(0.7);
    expect(state.weeklyR).toBe(0.7);
    expect(state.entries).toHaveLength(4);
    expect(formatR(2)).toBe('+2R');
    expect(formatR(-1.5)).toBe('-1.50R');
  });

  it('ignores zero or NaN entries', () => {
    const initial = getDefaultCircuitBreakerState();
    expect(recordTradeR(initial, 0)).toBe(initial);
    expect(recordTradeR(initial, Number.NaN)).toBe(initial);
  });

  it('resetDay clears dailyR while preserving weeklyR; resetWeek clears both', () => {
    let state = getDefaultCircuitBreakerState();
    state = recordTradeR(state, -3);
    expect(evaluateCircuitBreaker(state).isDailyHardStop).toBe(true);

    const afterDayReset = resetDay(state);
    expect(afterDayReset.dailyR).toBe(0);
    expect(afterDayReset.weeklyR).toBe(-3);
    expect(evaluateCircuitBreaker(afterDayReset).isDailyHardStop).toBe(false);

    const afterWeekReset = resetWeek(afterDayReset);
    expect(afterWeekReset.dailyR).toBe(0);
    expect(afterWeekReset.weeklyR).toBe(0);
    expect(afterWeekReset.entries).toHaveLength(0);
  });

  it('saves and loads cleanly from StorageLike and tolerates corrupt JSON or errors', () => {
    const storage = createMemoryStorage();
    let state = getDefaultCircuitBreakerState();
    state = recordTradeR(state, -2);
    expect(saveCircuitBreaker(state, storage)).toBe(true);

    const loaded = loadCircuitBreaker(storage);
    expect(loaded.dailyR).toBe(-2);
    expect(loaded.weeklyR).toBe(-2);
    expect(loaded.entries).toHaveLength(1);

    // Corrupt JSON fallback
    storage.setItem(CIRCUIT_BREAKER_STORAGE_KEY, '{not-valid-json');
    expect(loadCircuitBreaker(storage).dailyR).toBe(0);

    // Throwing storage fallback
    const broken: StorageLike = {
      getItem: () => {
        throw new Error('QuotaExceededError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(loadCircuitBreaker(broken).dailyR).toBe(0);
    expect(saveCircuitBreaker(state, broken)).toBe(false);
  });

  it('evaluates -2R soft warning, -3R daily stop, and -5R weekly stop accurately', () => {
    const warn = evaluateCircuitBreaker({
      ...getDefaultCircuitBreakerState(),
      dailyR: -2,
      weeklyR: -2,
    });
    expect(warn.isDailySoftWarning).toBe(true);
    expect(warn.isDailyHardStop).toBe(false);
    expect(warn.isHardStopped).toBe(false);

    const dailyStop = evaluateCircuitBreaker({
      ...getDefaultCircuitBreakerState(),
      dailyR: -3,
      weeklyR: -3,
    });
    expect(dailyStop.isDailyHardStop).toBe(true);
    expect(dailyStop.isDailySoftWarning).toBe(false);
    expect(dailyStop.isHardStopped).toBe(true);

    const weeklyStop = evaluateCircuitBreaker({
      ...getDefaultCircuitBreakerState(),
      dailyR: 0,
      weeklyR: -5,
    });
    expect(weeklyStop.isWeeklyHardStop).toBe(true);
    expect(weeklyStop.isHardStopped).toBe(true);
  });
});
