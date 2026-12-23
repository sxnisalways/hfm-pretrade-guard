export type AccountMode = 'cent' | 'demo';

export type InstrumentId = 'XAUUSD' | 'EURUSD';

export type SpreadStatus = 'ok' | 'warn' | 'fail';

export interface InstrumentSpec {
  id: InstrumentId;
  name: string;
  centSymbol: string;
  demoSymbol: string;
  distanceUnitLabel: string;
  distanceUnitShort: string;
  /** USC profit/loss per 1.00 Cent Lot per 1 distance unit (e.g. $1 gold move or 1 pip) */
  unitPerLotCentUsc: number;
  /** USD profit/loss per 1.00 Standard Demo Lot per 1 distance unit */
  unitPerLotDemoUsd: number;
  defaultSpread: number;
  minSpecSpread: number;
  defaultSl: number;
  defaultTp: number;
  step: number;
  contractDescCent: string;
  contractDescDemo: string;
}

export interface RiskInput {
  accountMode: AccountMode;
  instrumentId: InstrumentId;
  balanceThb: number;
  balanceUsd: number;
  thbPerUsd: number;
  riskPercent: number;
  slDistance: number;
  tpDistance: number;
  spread: number;
}

export interface RiskCalculationResult {
  isValid: boolean;
  validationError: string | null;
  accountMode: AccountMode;
  instrumentId: InstrumentId;
  symbol: string;
  distanceUnitShort: string;
  equityThb: number;
  equityUsd: number;
  equityUsc: number | null;
  targetRiskPercent: number;
  targetRiskUsd: number;
  targetRiskThb: number;
  targetRiskUsc: number | null;
  rawLot: number;
  /** Recommended lot rounded down to 0.01 step (may be 0.00 when below minimum lot) */
  recommendedLot: number;
  /** Actual lot evaluated for risk numbers (0.01 floor if lotFloorWarning is true) */
  appliedLot: number;
  lotFloorWarning: boolean;
  minLotRiskPercent: number;
  minLotRiskUsd: number;
  minLotRiskThb: number;
  minLotRiskUsc: number | null;
  riskUsc: number | null;
  riskUsd: number;
  riskThb: number;
  riskPercentActual: number;
  spreadToSlRatio: number;
  spreadToSlPercent: number;
  spreadStatus: SpreadStatus;
  nominalRR: number;
  effectiveRR: number;
  breakevenWinRate: number;
  breakevenWinRatePercent: number;
}

export interface AtrLevels {
  slDistance: number;
  tpDistance: number;
}

export interface ManualGateState {
  candleClosed1H: boolean;
  noRedNews: boolean;
  trendAligned4H1H: boolean;
  hasCorrelatedUsdPosition: boolean;
}

export type VetoGateId =
  | 'candle_closed'
  | 'no_red_news'
  | 'trend_aligned'
  | 'cost_payoff'
  | 'circuit_correlation';

export interface VetoGateResult {
  id: VetoGateId;
  index: number;
  title: string;
  subtitle: string;
  passed: boolean;
  warning: boolean;
  warningText: string | null;
  failReason: string | null;
  isAuto: boolean;
}

export interface CircuitBreakerEntry {
  id: string;
  rValue: number;
  timestamp: string;
  note?: string;
}

export interface CircuitBreakerState {
  dailyR: number;
  weeklyR: number;
  entries: CircuitBreakerEntry[];
  lastUpdated: string;
}

export interface CircuitBreakerStatus {
  dailyR: number;
  weeklyR: number;
  isDailySoftWarning: boolean;
  isDailyHardStop: boolean;
  isWeeklyHardStop: boolean;
  isHardStopped: boolean;
  reasons: string[];
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export interface VetoEvaluationInput {
  manual: ManualGateState;
  risk: RiskCalculationResult;
  circuitBreaker: CircuitBreakerStatus;
}

export interface VetoEvaluationResult {
  allPassed: boolean;
  status: 'PASSED' | 'VETOED';
  bannerTitle: string;
  gates: VetoGateResult[];
  failedGates: VetoGateResult[];
  warnings: string[];
}

export interface HudNumbers {
  close: string;
  ema21: string;
  ema100: string;
  rsi14: string;
  atr14: string;
  swingHigh: string;
  swingLow: string;
}

export interface BlindPromptInput {
  risk: RiskCalculationResult;
  veto: VetoEvaluationResult;
  circuitBreaker: CircuitBreakerStatus;
  slDistance: number;
  tpDistance: number;
  spread: number;
  thbPerUsd: number;
  hud: HudNumbers;
}

export interface UrlPrefillResult {
  hasAnyParam: boolean;
  overridesSnapshotFields: boolean;
  accountMode?: AccountMode;
  instrumentId?: InstrumentId;
  equity?: number;
  fx?: number;
  risk?: number;
  atr?: number;
  sl?: number;
  tp?: number;
  spread?: number;
  g1?: boolean;
  g2?: boolean;
  g3?: boolean;
  corr?: boolean;
  hud: Partial<HudNumbers>;
}

export interface SheetSyncConfig {
  webAppUrl: string;
  token: string;
}

export interface SyncSnapshot {
  accountMode?: AccountMode;
  instrumentId?: InstrumentId;
  equity?: number;
  fx?: number;
  risk?: number;
  atr?: number;
  sl?: number;
  tp?: number;
  spread?: number;
  hud?: Partial<HudNumbers>;
  updatedAt?: string;
}

export interface JournalSummary {
  dailyR: number;
  weeklyR: number;
  closedCount: number;
}

export interface SheetPullResponse {
  ok: boolean;
  error?: string;
  circuitBreaker?: CircuitBreakerState;
  latestSnapshot?: SyncSnapshot;
  journalSummary?: JournalSummary;
  updatedAt?: string;
}

export interface SheetPushResponse {
  ok: boolean;
  error?: string;
  updatedAt?: string;
}

export type SheetSyncStatus = 'idle' | 'pulling' | 'pushing' | 'synced' | 'error';

