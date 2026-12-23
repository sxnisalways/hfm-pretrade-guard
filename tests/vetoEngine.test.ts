import { describe, expect, it } from 'vitest';
import {
  evaluateCircuitBreaker,
  getDefaultCircuitBreakerState,
  recordTradeR,
} from '../src/lib/circuitBreaker';
import { calculateRisk } from '../src/lib/riskEngine';
import {
  VETO_BANNER_PASSED,
  VETO_BANNER_VETOED,
  evaluateVetoGates,
} from '../src/lib/vetoEngine';
import type { ManualGateState } from '../src/types/trading';

const ALL_MANUAL_PASS: ManualGateState = {
  candleClosed1H: true,
  noRedNews: true,
  trendAligned4H1H: true,
  hasCorrelatedUsdPosition: false,
};

function makeRisk(overrides?: Partial<{ spread: number; sl: number; tp: number }>) {
  return calculateRisk({
    accountMode: 'demo',
    instrumentId: 'XAUUSD',
    balanceThb: 300,
    balanceUsd: 1000,
    thbPerUsd: 34.12,
    riskPercent: 2.0,
    slDistance: overrides?.sl ?? 15,
    tpDistance: overrides?.tp ?? 30,
    spread: overrides?.spread ?? 0.54,
  });
}

describe('vetoEngine', () => {
  it('returns GREEN PASSED banner without BUY/SELL instructions when all 5 gates pass', () => {
    const cb = evaluateCircuitBreaker(getDefaultCircuitBreakerState());
    const result = evaluateVetoGates({
      manual: ALL_MANUAL_PASS,
      risk: makeRisk(),
      circuitBreaker: cb,
    });

    expect(result.allPassed).toBe(true);
    expect(result.status).toBe('PASSED');
    expect(result.bannerTitle).toBe(VETO_BANNER_PASSED);
    expect(result.bannerTitle).not.toMatch(/BUY|SELL/i);
    expect(result.failedGates).toHaveLength(0);
    expect(result.gates).toHaveLength(5);
  });

  it('vetoes Gate 1 when 1H candle is not closed', () => {
    const cb = evaluateCircuitBreaker(getDefaultCircuitBreakerState());
    const res = evaluateVetoGates({
      manual: { ...ALL_MANUAL_PASS, candleClosed1H: false },
      risk: makeRisk(),
      circuitBreaker: cb,
    });
    expect(res.allPassed).toBe(false);
    expect(res.bannerTitle).toBe(VETO_BANNER_VETOED);
    expect(res.failedGates.map((g) => g.id)).toEqual(['candle_closed']);
  });

  it('vetoes Gate 2 when No Red News is not confirmed', () => {
    const cb = evaluateCircuitBreaker(getDefaultCircuitBreakerState());
    const res = evaluateVetoGates({
      manual: { ...ALL_MANUAL_PASS, noRedNews: false },
      risk: makeRisk(),
      circuitBreaker: cb,
    });
    expect(res.allPassed).toBe(false);
    expect(res.failedGates.map((g) => g.id)).toEqual(['no_red_news']);
  });

  it('vetoes Gate 3 when 4H & 1H trend alignment is false', () => {
    const cb = evaluateCircuitBreaker(getDefaultCircuitBreakerState());
    const res = evaluateVetoGates({
      manual: { ...ALL_MANUAL_PASS, trendAligned4H1H: false },
      risk: makeRisk(),
      circuitBreaker: cb,
    });
    expect(res.allPassed).toBe(false);
    expect(res.failedGates.map((g) => g.id)).toEqual(['trend_aligned']);
  });

  it('vetoes Gate 4 when Spread/SL > 10% or Nominal R:R < 1.5, passes at exact boundary', () => {
    const cb = evaluateCircuitBreaker(getDefaultCircuitBreakerState());

    // Exact passing boundary: Spread/SL = 10%, R:R = 1.5
    const boundary = evaluateVetoGates({
      manual: ALL_MANUAL_PASS,
      risk: makeRisk({ sl: 10, tp: 15, spread: 1.0 }),
      circuitBreaker: cb,
    });
    expect(boundary.allPassed).toBe(true);
    expect(boundary.gates[3].warning).toBe(true); // 10% is in amber zone

    // Spread/SL > 10%
    const spreadFail = evaluateVetoGates({
      manual: ALL_MANUAL_PASS,
      risk: makeRisk({ sl: 10, tp: 20, spread: 1.01 }),
      circuitBreaker: cb,
    });
    expect(spreadFail.allPassed).toBe(false);
    expect(spreadFail.failedGates.map((g) => g.id)).toEqual(['cost_payoff']);
    expect(spreadFail.failedGates[0].failReason).toContain('10%');

    // Nominal R:R < 1.5
    const rrFail = evaluateVetoGates({
      manual: ALL_MANUAL_PASS,
      risk: makeRisk({ sl: 10, tp: 14.9, spread: 0.3 }),
      circuitBreaker: cb,
    });
    expect(rrFail.allPassed).toBe(false);
    expect(rrFail.failedGates.map((g) => g.id)).toEqual(['cost_payoff']);
    expect(rrFail.failedGates[0].failReason).toContain('1.5');
  });

  it('warns on Daily -2R, vetoes Gate 5 on Daily <= -3R, Weekly <= -5R, or correlated USD', () => {
    // Daily -2R: still passes with warning
    const warnState = recordTradeR(getDefaultCircuitBreakerState(), -2);
    const warnRes = evaluateVetoGates({
      manual: ALL_MANUAL_PASS,
      risk: makeRisk(),
      circuitBreaker: evaluateCircuitBreaker(warnState),
    });
    expect(warnRes.allPassed).toBe(true);
    expect(warnRes.gates[4].warning).toBe(true);
    expect(warnRes.warnings.some((w) => w.includes('-2R'))).toBe(true);

    // Daily -3R hard stop
    const dailyStopState = recordTradeR(warnState, -1);
    const dailyStopRes = evaluateVetoGates({
      manual: ALL_MANUAL_PASS,
      risk: makeRisk(),
      circuitBreaker: evaluateCircuitBreaker(dailyStopState),
    });
    expect(dailyStopRes.allPassed).toBe(false);
    expect(dailyStopRes.failedGates.map((g) => g.id)).toEqual([
      'circuit_correlation',
    ]);

    // Weekly -5R hard stop (even with dailyR = -1R)
    const weeklyStopState = {
      ...getDefaultCircuitBreakerState(),
      dailyR: -1,
      weeklyR: -5,
    };
    const weeklyStopRes = evaluateVetoGates({
      manual: ALL_MANUAL_PASS,
      risk: makeRisk(),
      circuitBreaker: evaluateCircuitBreaker(weeklyStopState),
    });
    expect(weeklyStopRes.allPassed).toBe(false);
    expect(weeklyStopRes.failedGates[0].failReason).toContain('Weekly R');

    // Correlated USD position open
    const corrRes = evaluateVetoGates({
      manual: { ...ALL_MANUAL_PASS, hasCorrelatedUsdPosition: true },
      risk: makeRisk(),
      circuitBreaker: evaluateCircuitBreaker(getDefaultCircuitBreakerState()),
    });
    expect(corrRes.allPassed).toBe(false);
    expect(corrRes.failedGates[0].failReason).toContain('USD');
  });

  it('collects multiple failed gates simultaneously', () => {
    const res = evaluateVetoGates({
      manual: {
        candleClosed1H: false,
        noRedNews: false,
        trendAligned4H1H: false,
        hasCorrelatedUsdPosition: true,
      },
      risk: makeRisk({ sl: 5, tp: 5, spread: 1.0 }),
      circuitBreaker: evaluateCircuitBreaker(getDefaultCircuitBreakerState()),
    });
    expect(res.allPassed).toBe(false);
    expect(res.failedGates).toHaveLength(5);
  });
});
