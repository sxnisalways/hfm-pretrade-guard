import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CENT_BALANCE_THB,
  DEFAULT_DEMO_BALANCE_USD,
  DEFAULT_THB_PER_USD,
} from '../src/lib/instruments';
import { calculateAtrLevels, calculateRisk } from '../src/lib/riskEngine';

describe('riskEngine', () => {
  it('computes HFM Cent XAUUSDc 300 THB @ 34.12 with 0.01 lot floor warning', () => {
    // 300 / 34.12 = 8.792497 USD = 879.25 USC; 2% = 17.585 USC
    // XAUUSDc SL $20 -> 0.01 lot = 20 USC = 2.27% risk (> 2.0%)
    const res = calculateRisk({
      accountMode: 'cent',
      instrumentId: 'XAUUSD',
      balanceThb: DEFAULT_CENT_BALANCE_THB,
      balanceUsd: DEFAULT_DEMO_BALANCE_USD,
      thbPerUsd: DEFAULT_THB_PER_USD,
      riskPercent: 2.0,
      slDistance: 20,
      tpDistance: 40,
      spread: 0.54,
    });

    expect(res.isValid).toBe(true);
    expect(res.symbol).toBe('XAUUSDc');
    expect(res.equityUsd).toBeCloseTo(8.7925, 4);
    expect(res.equityUsc).toBeCloseTo(879.2497, 3);
    expect(res.recommendedLot).toBe(0);
    expect(res.lotFloorWarning).toBe(true);
    expect(res.appliedLot).toBe(0.01);
    expect(res.minLotRiskUsc).toBeCloseTo(20, 6);
    expect(res.minLotRiskUsd).toBeCloseTo(0.2, 6);
    expect(res.minLotRiskThb).toBeCloseTo(6.824, 3);
    expect(res.minLotRiskPercent).toBeCloseTo(2.2747, 3);
    expect(res.riskPercentActual).toBeCloseTo(2.2747, 3);
  });

  it('matches exact 879 USC XAUUSDc $20 SL floor example (~2.28%)', () => {
    const balanceThb = 8.79 * 34.12;
    const res = calculateRisk({
      accountMode: 'cent',
      instrumentId: 'XAUUSD',
      balanceThb,
      balanceUsd: 1000,
      thbPerUsd: 34.12,
      riskPercent: 2.0,
      slDistance: 20,
      tpDistance: 40,
      spread: 0.54,
    });

    expect(res.equityUsc).toBeCloseTo(879, 4);
    expect(res.minLotRiskUsc).toBeCloseTo(20, 6);
    expect(res.minLotRiskPercent).toBeCloseTo(2.2753, 3);
    expect(res.lotFloorWarning).toBe(true);
  });

  it('computes HFM Cent XAUUSDc exact lot sizing when above 0.01 floor', () => {
    // 879.25 USC * 2% = 17.585 USC; SL $10 -> 1.00 lot = 1000 USC -> rawLot = 0.017585 -> floor = 0.01
    const res = calculateRisk({
      accountMode: 'cent',
      instrumentId: 'XAUUSD',
      balanceThb: 300,
      balanceUsd: 1000,
      thbPerUsd: 34.12,
      riskPercent: 2.0,
      slDistance: 10,
      tpDistance: 20,
      spread: 0.54,
    });

    expect(res.recommendedLot).toBe(0.01);
    expect(res.lotFloorWarning).toBe(false);
    expect(res.appliedLot).toBe(0.01);
    expect(res.riskUsc).toBeCloseTo(10, 6);
    expect(res.riskUsd).toBeCloseTo(0.1, 6);
    expect(res.riskThb).toBeCloseTo(3.412, 3);
    expect(res.spreadToSlRatio).toBeCloseTo(0.054, 6);
    expect(res.spreadToSlPercent).toBeCloseTo(5.4, 4);
    expect(res.spreadStatus).toBe('warn');
    expect(res.nominalRR).toBeCloseTo(2.0, 6);
    expect(res.effectiveRR).toBeCloseTo((2.0 - 0.054) / 1.054, 6);
    expect(res.breakevenWinRate).toBeCloseTo(1.054 / 3.0, 6);
    expect(res.breakevenWinRatePercent).toBeCloseTo((1.054 / 3.0) * 100, 4);
  });

  it('computes HFM Demo Premium XAUUSD $1,000 lot sizing accurately', () => {
    // 2% of $1,000 = $20; SL $15 -> 1.00 lot = $1,500 -> rawLot = 0.0133 -> 0.01
    const res = calculateRisk({
      accountMode: 'demo',
      instrumentId: 'XAUUSD',
      balanceThb: 300,
      balanceUsd: 1000,
      thbPerUsd: 34.12,
      riskPercent: 2.0,
      slDistance: 15,
      tpDistance: 30,
      spread: 0.54,
    });

    expect(res.isValid).toBe(true);
    expect(res.symbol).toBe('XAUUSD');
    expect(res.equityUsc).toBeNull();
    expect(res.riskUsc).toBeNull();
    expect(res.recommendedLot).toBe(0.01);
    expect(res.lotFloorWarning).toBe(false);
    expect(res.riskUsd).toBeCloseTo(15, 6);
    expect(res.riskThb).toBeCloseTo(511.8, 3);
    expect(res.riskPercentActual).toBeCloseTo(1.5, 4);
    expect(res.spreadToSlPercent).toBeCloseTo(3.6, 4);
    expect(res.spreadStatus).toBe('ok');
  });

  it('computes HFM Cent EURUSDc and Demo Premium EURUSD lot sizing accurately', () => {
    // Cent: 879.25 USC * 2% = 17.585 USC; 25 pips * 10 USC/lot/pip = 250 USC/lot -> rawLot = 0.0703 -> 0.07
    const cent = calculateRisk({
      accountMode: 'cent',
      instrumentId: 'EURUSD',
      balanceThb: 300,
      balanceUsd: 1000,
      thbPerUsd: 34.12,
      riskPercent: 2.0,
      slDistance: 25,
      tpDistance: 50,
      spread: 1.74,
    });
    expect(cent.symbol).toBe('EURUSDc');
    expect(cent.recommendedLot).toBe(0.07);
    expect(cent.lotFloorWarning).toBe(false);
    expect(cent.riskUsc).toBeCloseTo(17.5, 6);
    expect(cent.riskUsd).toBeCloseTo(0.175, 6);
    expect(cent.spreadToSlPercent).toBeCloseTo(6.96, 4);
    expect(cent.spreadStatus).toBe('warn');

    // Demo: $1000 * 2% = $20; 25 pips * $10/lot/pip = $250/lot -> rawLot = 0.08 -> 0.08
    const demo = calculateRisk({
      accountMode: 'demo',
      instrumentId: 'EURUSD',
      balanceThb: 300,
      balanceUsd: 1000,
      thbPerUsd: 34.12,
      riskPercent: 2.0,
      slDistance: 25,
      tpDistance: 50,
      spread: 1.74,
    });
    expect(demo.symbol).toBe('EURUSD');
    expect(demo.recommendedLot).toBe(0.08);
    expect(demo.riskUsd).toBeCloseTo(20, 6);
    expect(demo.riskPercentActual).toBeCloseTo(2.0, 4);
  });

  it('guards against IEEE-754 floor under-rounding (0.29 * 100 === 28.999999999999996)', () => {
    // Choose equity = 2900 USD, 1% risk = 29 USD, EURUSD SL 10 pips * $10/lot = $100/lot -> rawLot = 0.29 exact
    const res = calculateRisk({
      accountMode: 'demo',
      instrumentId: 'EURUSD',
      balanceThb: 300,
      balanceUsd: 2900,
      thbPerUsd: 34.12,
      riskPercent: 1.0,
      slDistance: 10,
      tpDistance: 20,
      spread: 0.4,
    });
    expect(res.recommendedLot).toBe(0.29);
  });

  it('classifies Spread-to-SL boundaries precisely (5% ok, 5.01% warn, 10% warn, 10.01% fail)', () => {
    const base = {
      accountMode: 'demo' as const,
      instrumentId: 'XAUUSD' as const,
      balanceThb: 300,
      balanceUsd: 1000,
      thbPerUsd: 34.12,
      riskPercent: 2.0,
      slDistance: 10,
      tpDistance: 20,
    };
    expect(calculateRisk({ ...base, spread: 0.5 }).spreadStatus).toBe('ok');
    expect(calculateRisk({ ...base, spread: 0.501 }).spreadStatus).toBe('warn');
    expect(calculateRisk({ ...base, spread: 1.0 }).spreadStatus).toBe('warn');
    expect(calculateRisk({ ...base, spread: 1.001 }).spreadStatus).toBe('fail');
  });

  it('computes ATR 1.5x SL and 3.0x TP helper levels and rejects invalid inputs', () => {
    expect(calculateAtrLevels(10)).toEqual({ slDistance: 15, tpDistance: 30 });
    expect(calculateAtrLevels(12.34)).toEqual({
      slDistance: 18.51,
      tpDistance: 37.02,
    });
    expect(calculateAtrLevels(0)).toBeNull();
    expect(calculateAtrLevels(-5)).toBeNull();
    expect(calculateAtrLevels(Number.NaN)).toBeNull();
  });

  it('returns safe invalid result for zero/negative SL or FX rate', () => {
    const zeroSl = calculateRisk({
      accountMode: 'cent',
      instrumentId: 'XAUUSD',
      balanceThb: 300,
      balanceUsd: 1000,
      thbPerUsd: 34.12,
      riskPercent: 2,
      slDistance: 0,
      tpDistance: 30,
      spread: 0.54,
    });
    expect(zeroSl.isValid).toBe(false);
    expect(zeroSl.validationError).toBeTruthy();
    expect(Number.isFinite(zeroSl.nominalRR)).toBe(true);
    expect(Number.isFinite(zeroSl.effectiveRR)).toBe(true);

    const badFx = calculateRisk({
      accountMode: 'cent',
      instrumentId: 'XAUUSD',
      balanceThb: 300,
      balanceUsd: 1000,
      thbPerUsd: 0,
      riskPercent: 2,
      slDistance: 15,
      tpDistance: 30,
      spread: 0.54,
    });
    expect(badFx.isValid).toBe(false);
  });
});
