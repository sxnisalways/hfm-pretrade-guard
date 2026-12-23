import { describe, expect, it } from 'vitest';
import {
  evaluateCircuitBreaker,
  getDefaultCircuitBreakerState,
  recordTradeR,
} from '../src/lib/circuitBreaker';
import {
  FORBIDDEN_BIAS_PHRASES,
  findBiasViolations,
  generateBlindPrompt,
} from '../src/lib/promptGenerator';
import { calculateRisk } from '../src/lib/riskEngine';
import { evaluateVetoGates } from '../src/lib/vetoEngine';
import type { AccountMode, InstrumentId } from '../src/types/trading';

describe('promptGenerator (AC-4 Blind Prompt Purity)', () => {
  it('detects forbidden directional bias phrases in Thai and English', () => {
    expect(FORBIDDEN_BIAS_PHRASES.length).toBeGreaterThan(10);
    expect(findBiasViolations('วันนี้ผมอยาก Buy ทองคำ')).toContain('อยาก buy');
    expect(findBiasViolations('อยาก Sell EURUSD ไหม')).toContain('อยาก sell');
    expect(findBiasViolations('Should we BUY NOW?')).toContain('buy now');
    expect(findBiasViolations('neutral objective setup')).toEqual([]);
  });

  it('includes all auto-injected numeric fields, HUD values, and 4 audit steps with zero bias', () => {
    const risk = calculateRisk({
      accountMode: 'cent',
      instrumentId: 'XAUUSD',
      balanceThb: 300,
      balanceUsd: 1000,
      thbPerUsd: 34.12,
      riskPercent: 2.0,
      slDistance: 20,
      tpDistance: 40,
      spread: 0.54,
    });
    const cb = evaluateCircuitBreaker(
      recordTradeR(getDefaultCircuitBreakerState(), -1)
    );
    const veto = evaluateVetoGates({
      manual: {
        candleClosed1H: true,
        noRedNews: true,
        trendAligned4H1H: true,
        hasCorrelatedUsdPosition: false,
      },
      risk,
      circuitBreaker: cb,
    });

    const prompt = generateBlindPrompt({
      risk,
      veto,
      circuitBreaker: cb,
      slDistance: 20,
      tpDistance: 40,
      spread: 0.54,
      thbPerUsd: 34.12,
      hud: {
        close: '2650.50',
        ema21: '2644.10',
        ema100: '2630.80',
        rsi14: '56.4',
        atr14: '10.20',
        swingHigh: '2664.00',
        swingLow: '2628.50',
      },
    });

    // Required auto-injected numbers & symbols
    expect(prompt).toContain('HFM Cent');
    expect(prompt).toContain('XAUUSDc');
    expect(prompt).toContain('300.00 THB');
    expect(prompt).toContain('34.12');
    expect(prompt).toContain('0.01 lot');
    expect(prompt).toContain('20 USD');
    expect(prompt).toContain('40 USD');
    expect(prompt).toContain('0.54 USD');
    expect(prompt).toContain('2.70%'); // 0.54 / 20
    expect(prompt).toContain('2.00'); // nominal R:R
    expect(prompt).toContain('Daily -1R');
    expect(prompt).toContain('5/5');

    // HUD fields
    expect(prompt).toContain('2650.50');
    expect(prompt).toContain('2644.10');
    expect(prompt).toContain('2630.80');
    expect(prompt).toContain('56.4');
    expect(prompt).toContain('10.20');
    expect(prompt).toContain('2664.00');
    expect(prompt).toContain('2628.50');

    // 4 required Gemini verification checks
    expect(prompt).toContain('Bear-First');
    expect(prompt).toContain('3 Failure Modes');
    expect(prompt).toContain('Invalidation Level');
    expect(prompt).toContain('Hard-Fail Veto Verification');

    // Zero directional bias
    expect(findBiasViolations(prompt)).toEqual([]);
  });

  it('produces zero directional bias across all account modes, symbols, and veto states', () => {
    const modes: AccountMode[] = ['cent', 'demo'];
    const symbols: InstrumentId[] = ['XAUUSD', 'EURUSD'];

    for (const accountMode of modes) {
      for (const instrumentId of symbols) {
        const risk = calculateRisk({
          accountMode,
          instrumentId,
          balanceThb: 300,
          balanceUsd: 1000,
          thbPerUsd: 34.12,
          riskPercent: 2.0,
          slDistance: 15,
          tpDistance: 30,
          spread: instrumentId === 'XAUUSD' ? 0.54 : 1.74,
        });
        const cb = evaluateCircuitBreaker(
          recordTradeR(getDefaultCircuitBreakerState(), -3)
        );
        const veto = evaluateVetoGates({
          manual: {
            candleClosed1H: false,
            noRedNews: false,
            trendAligned4H1H: false,
            hasCorrelatedUsdPosition: true,
          },
          risk,
          circuitBreaker: cb,
        });

        const prompt = generateBlindPrompt({
          risk,
          veto,
          circuitBreaker: cb,
          slDistance: 15,
          tpDistance: 30,
          spread: instrumentId === 'XAUUSD' ? 0.54 : 1.74,
          thbPerUsd: 34.12,
          hud: {
            close: '',
            ema21: '',
            ema100: '',
            rsi14: '',
            atr14: '',
            swingHigh: '',
            swingLow: '',
          },
        });

        expect(findBiasViolations(prompt)).toEqual([]);
        expect(prompt).toContain('ไม่ได้ระบุ');
        expect(prompt).toContain('NO TRADE (VETO)');
      }
    }
  });
});
