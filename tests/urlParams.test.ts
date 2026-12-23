import { describe, expect, it } from 'vitest';
import { parseUrlParams } from '../src/lib/urlParams';

describe('urlParams', () => {
  it('returns empty result when query string is empty', () => {
    const res = parseUrlParams('');
    expect(res.hasAnyParam).toBe(false);
    expect(res.overridesSnapshotFields).toBe(false);
    expect(res.hud).toEqual({});
  });

  it('parses full valid Gemini pre-fill query including XAUUSDc/EURUSDc mapping and HUD fields', () => {
    const res = parseUrlParams(
      '?mode=demo&symbol=XAUUSDc&equity=1250&fx=34.50&risk=1.5&atr=12.6&sl=18.95&tp=37.90&spread=0.45&g1=1&g2=true&g3=1&corr=0&close=2650.25&ema21=2642.10&ema100=2628.00&rsi14=57.5&swingH=2665.00&swingL=2621.40'
    );

    expect(res.hasAnyParam).toBe(true);
    expect(res.overridesSnapshotFields).toBe(true);
    expect(res.accountMode).toBe('demo');
    expect(res.instrumentId).toBe('XAUUSD');
    expect(res.equity).toBe(1250);
    expect(res.fx).toBe(34.5);
    expect(res.risk).toBe(1.5);
    expect(res.atr).toBe(12.6);
    expect(res.sl).toBe(18.95);
    expect(res.tp).toBe(37.9);
    expect(res.spread).toBe(0.45);
    expect(res.g1).toBe(true);
    expect(res.g2).toBe(true);
    expect(res.g3).toBe(true);
    expect(res.corr).toBe(false);
    expect(res.hud).toEqual({
      atr14: '12.6',
      close: '2650.25',
      ema21: '2642.10',
      ema100: '2628.00',
      rsi14: '57.5',
      swingHigh: '2665.00',
      swingLow: '2621.40',
    });
  });

  it('maps EURUSDc case-insensitively and handles false/0 gate values without overriding snapshot fields', () => {
    const res1 = parseUrlParams('?symbol=eurusdc&mode=CENT');
    expect(res1.instrumentId).toBe('EURUSD');
    expect(res1.accountMode).toBe('cent');
    expect(res1.overridesSnapshotFields).toBe(true);

    const res2 = parseUrlParams('?g1=0&g2=false&g3=1&corr=true');
    expect(res2.hasAnyParam).toBe(true);
    expect(res2.overridesSnapshotFields).toBe(false);
    expect(res2.g1).toBe(false);
    expect(res2.g2).toBe(false);
    expect(res2.g3).toBe(true);
    expect(res2.corr).toBe(true);
  });

  it('clamps risk into [0.5, 5.0] and rounds to 0.1 step', () => {
    expect(parseUrlParams('?risk=0.1').risk).toBe(0.5);
    expect(parseUrlParams('?risk=-3').risk).toBe(0.5);
    expect(parseUrlParams('?risk=9.9').risk).toBe(5.0);
    expect(parseUrlParams('?risk=2.34').risk).toBe(2.3);
  });

  it('ignores invalid, negative, zero, NaN, and unrecognized query params safely', () => {
    const res = parseUrlParams(
      '?mode=invalid&symbol=BTCUSD&equity=-100&fx=0&risk=abc&atr=NaN&sl=-5&tp=0&spread=Infinity&g1=maybe&close=notanumber&unknown=123'
    );

    expect(res.hasAnyParam).toBe(false);
    expect(res.overridesSnapshotFields).toBe(false);
    expect(res.accountMode).toBeUndefined();
    expect(res.instrumentId).toBeUndefined();
    expect(res.equity).toBeUndefined();
    expect(res.fx).toBeUndefined();
    expect(res.risk).toBeUndefined();
    expect(res.atr).toBeUndefined();
    expect(res.sl).toBeUndefined();
    expect(res.tp).toBeUndefined();
    expect(res.spread).toBeUndefined();
    expect(res.g1).toBeUndefined();
    expect(res.hud).toEqual({});
  });
});
