import {
  INSTRUMENTS,
  MIN_LOT_SIZE,
  SPREAD_FAIL_RATIO,
  SPREAD_WARN_RATIO,
} from './instruments';
import type {
  AtrLevels,
  RiskCalculationResult,
  RiskInput,
  SpreadStatus,
} from '../types/trading';

const EPS = 1e-9;

function buildInvalidResult(
  input: RiskInput,
  symbol: string,
  distanceUnitShort: string,
  validationError: string
): RiskCalculationResult {
  return {
    isValid: false,
    validationError,
    accountMode: input.accountMode,
    instrumentId: input.instrumentId,
    symbol,
    distanceUnitShort,
    equityThb: 0,
    equityUsd: 0,
    equityUsc: input.accountMode === 'cent' ? 0 : null,
    targetRiskPercent: Number.isFinite(input.riskPercent) ? input.riskPercent : 0,
    targetRiskUsd: 0,
    targetRiskThb: 0,
    targetRiskUsc: input.accountMode === 'cent' ? 0 : null,
    rawLot: 0,
    recommendedLot: 0,
    appliedLot: 0,
    lotFloorWarning: false,
    minLotRiskPercent: 0,
    minLotRiskUsd: 0,
    minLotRiskThb: 0,
    minLotRiskUsc: input.accountMode === 'cent' ? 0 : null,
    riskUsc: input.accountMode === 'cent' ? 0 : null,
    riskUsd: 0,
    riskThb: 0,
    riskPercentActual: 0,
    spreadToSlRatio: 0,
    spreadToSlPercent: 0,
    spreadStatus: 'fail',
    nominalRR: 0,
    effectiveRR: 0,
    breakevenWinRate: 1,
    breakevenWinRatePercent: 100,
  };
}

export function calculateRisk(input: RiskInput): RiskCalculationResult {
  const spec = INSTRUMENTS[input.instrumentId];
  const symbol = input.accountMode === 'cent' ? spec.centSymbol : spec.demoSymbol;

  if (!Number.isFinite(input.thbPerUsd) || input.thbPerUsd <= 0) {
    return buildInvalidResult(
      input,
      symbol,
      spec.distanceUnitShort,
      'อัตราแลกเปลี่ยน THB/USD ต้องมากกว่า 0'
    );
  }

  const rawBalance =
    input.accountMode === 'cent' ? input.balanceThb : input.balanceUsd;
  if (!Number.isFinite(rawBalance) || rawBalance <= 0) {
    return buildInvalidResult(
      input,
      symbol,
      spec.distanceUnitShort,
      'ทุนเริ่มต้น (Equity) ต้องมากกว่า 0'
    );
  }

  if (!Number.isFinite(input.riskPercent) || input.riskPercent <= 0) {
    return buildInvalidResult(
      input,
      symbol,
      spec.distanceUnitShort,
      'เปอร์เซ็นต์ความเสี่ยง (% Risk) ต้องมากกว่า 0'
    );
  }

  if (!Number.isFinite(input.slDistance) || input.slDistance <= 0) {
    return buildInvalidResult(
      input,
      symbol,
      spec.distanceUnitShort,
      `ระยะ SL (${spec.distanceUnitShort}) ต้องมากกว่า 0`
    );
  }

  if (!Number.isFinite(input.tpDistance) || input.tpDistance < 0) {
    return buildInvalidResult(
      input,
      symbol,
      spec.distanceUnitShort,
      `ระยะ TP (${spec.distanceUnitShort}) ต้องไม่ติดลบ`
    );
  }

  if (!Number.isFinite(input.spread) || input.spread < 0) {
    return buildInvalidResult(
      input,
      symbol,
      spec.distanceUnitShort,
      `ค่า Spread (${spec.distanceUnitShort}) ต้องไม่ติดลบ`
    );
  }

  const isCent = input.accountMode === 'cent';
  const equityThb = isCent
    ? input.balanceThb
    : input.balanceUsd * input.thbPerUsd;
  const equityUsd = isCent
    ? input.balanceThb / input.thbPerUsd
    : input.balanceUsd;
  const equityUsc = isCent ? equityUsd * 100 : null;
  const equityUnits = isCent ? equityUsd * 100 : equityUsd;
  const unitPerLot = isCent ? spec.unitPerLotCentUsc : spec.unitPerLotDemoUsd;

  const targetRiskUnits = equityUnits * (input.riskPercent / 100);
  const targetRiskUsc = isCent ? targetRiskUnits : null;
  const targetRiskUsd = isCent ? targetRiskUnits / 100 : targetRiskUnits;
  const targetRiskThb = targetRiskUsd * input.thbPerUsd;

  const rawLot = targetRiskUnits / (input.slDistance * unitPerLot);
  // Add small epsilon before floor to prevent IEEE-754 under-rounding (e.g. 0.29 * 100 -> 28.999999999999996)
  const recommendedLot = Math.floor(rawLot * 100 + EPS) / 100;

  const minLotRiskUnits = MIN_LOT_SIZE * input.slDistance * unitPerLot;
  const minLotRiskPercent = (minLotRiskUnits / equityUnits) * 100;
  const minLotRiskUsc = isCent ? minLotRiskUnits : null;
  const minLotRiskUsd = isCent ? minLotRiskUnits / 100 : minLotRiskUnits;
  const minLotRiskThb = minLotRiskUsd * input.thbPerUsd;

  const lotFloorWarning = recommendedLot < MIN_LOT_SIZE - EPS;
  const appliedLot = lotFloorWarning ? MIN_LOT_SIZE : recommendedLot;

  const actualRiskUnits = appliedLot * input.slDistance * unitPerLot;
  const riskUsc = isCent ? actualRiskUnits : null;
  const riskUsd = isCent ? actualRiskUnits / 100 : actualRiskUnits;
  const riskThb = riskUsd * input.thbPerUsd;
  const riskPercentActual = (actualRiskUnits / equityUnits) * 100;

  const spreadToSlRatio = input.spread / input.slDistance;
  const spreadToSlPercent = spreadToSlRatio * 100;

  let spreadStatus: SpreadStatus = 'ok';
  if (spreadToSlRatio > SPREAD_FAIL_RATIO + EPS) {
    spreadStatus = 'fail';
  } else if (spreadToSlRatio > SPREAD_WARN_RATIO + EPS) {
    spreadStatus = 'warn';
  }

  const nominalRR = input.tpDistance / input.slDistance;
  const effectiveRR = (nominalRR - spreadToSlRatio) / (1 + spreadToSlRatio);
  const breakevenWinRate = (1 + spreadToSlRatio) / (1 + nominalRR);
  const breakevenWinRatePercent = breakevenWinRate * 100;

  return {
    isValid: true,
    validationError: null,
    accountMode: input.accountMode,
    instrumentId: input.instrumentId,
    symbol,
    distanceUnitShort: spec.distanceUnitShort,
    equityThb,
    equityUsd,
    equityUsc,
    targetRiskPercent: input.riskPercent,
    targetRiskUsd,
    targetRiskThb,
    targetRiskUsc,
    rawLot,
    recommendedLot,
    appliedLot,
    lotFloorWarning,
    minLotRiskPercent,
    minLotRiskUsd,
    minLotRiskThb,
    minLotRiskUsc,
    riskUsc,
    riskUsd,
    riskThb,
    riskPercentActual,
    spreadToSlRatio,
    spreadToSlPercent,
    spreadStatus,
    nominalRR,
    effectiveRR,
    breakevenWinRate,
    breakevenWinRatePercent,
  };
}

export function calculateAtrLevels(atr14: number): AtrLevels | null {
  if (!Number.isFinite(atr14) || atr14 <= 0) {
    return null;
  }
  return {
    slDistance: Math.round(atr14 * 1.5 * 100) / 100,
    tpDistance: Math.round(atr14 * 3.0 * 100) / 100,
  };
}
