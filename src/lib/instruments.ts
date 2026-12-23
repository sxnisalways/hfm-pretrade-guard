import type { InstrumentId, InstrumentSpec } from '../types/trading';

export const DEFAULT_THB_PER_USD = 34.12;
export const DEFAULT_CENT_BALANCE_THB = 300;
export const DEFAULT_DEMO_BALANCE_USD = 1000;

export const DEFAULT_RISK_PERCENT = 2.0;
export const MIN_RISK_PERCENT = 0.5;
export const MAX_RISK_PERCENT = 5.0;
export const RISK_STEP_PERCENT = 0.1;

export const MIN_LOT_SIZE = 0.01;
export const LOT_STEP = 0.01;

export const SPREAD_WARN_RATIO = 0.05;
export const SPREAD_FAIL_RATIO = 0.10;
export const MIN_NOMINAL_RR = 1.5;

export const DAILY_WARN_R = -2;
export const DAILY_HARD_STOP_R = -3;
export const WEEKLY_HARD_STOP_R = -5;

export const INSTRUMENTS: Record<InstrumentId, InstrumentSpec> = {
  XAUUSD: {
    id: 'XAUUSD',
    name: 'ทองคำ (Gold)',
    centSymbol: 'XAUUSDc',
    demoSymbol: 'XAUUSD',
    distanceUnitLabel: 'USD ($)',
    distanceUnitShort: 'USD',
    // HFM Cent: 1.00 Cent Lot = 1 oz -> $1 move = 100 USC -> 0.01 Lot = 1.0 USC / $1 move
    unitPerLotCentUsc: 100,
    // HFM Demo Premium: 1.00 Lot = 100 oz -> $1 move = $100 -> 0.01 Lot = $1.00 / $1 move
    unitPerLotDemoUsd: 100,
    defaultSpread: 0.54,
    minSpecSpread: 0.32,
    defaultSl: 15,
    defaultTp: 30,
    step: 0.01,
    contractDescCent: '1.00 Cent Lot = 1 oz (0.01 Lot = 1.0 USC / $1)',
    contractDescDemo: '1.00 Lot = 100 oz (0.01 Lot = $1.00 / $1)',
  },
  EURUSD: {
    id: 'EURUSD',
    name: 'ยูโร / ดอลลาร์',
    centSymbol: 'EURUSDc',
    demoSymbol: 'EURUSD',
    distanceUnitLabel: 'Pips (0.0001)',
    distanceUnitShort: 'pips',
    // HFM Cent: 1.00 Cent Lot = 1,000 EUR -> 1 pip = 10 USC -> 0.01 Lot = 0.1 USC / pip
    unitPerLotCentUsc: 10,
    // HFM Demo Premium: 1.00 Lot = 100,000 EUR -> 1 pip = $10 -> 0.01 Lot = $0.10 / pip
    unitPerLotDemoUsd: 10,
    defaultSpread: 1.74,
    minSpecSpread: 1.4,
    defaultSl: 25,
    defaultTp: 50,
    step: 0.1,
    contractDescCent: '1.00 Cent Lot = 1,000 EUR (0.01 Lot = 0.1 USC / pip)',
    contractDescDemo: '1.00 Lot = 100,000 EUR (0.01 Lot = $0.10 / pip)',
  },
};
