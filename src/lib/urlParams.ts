import { MAX_RISK_PERCENT, MIN_RISK_PERCENT } from './instruments';
import type {
  AccountMode,
  HudNumbers,
  InstrumentId,
  UrlPrefillResult,
} from '../types/trading';

function parsePositiveNumber(raw: string | null): number | undefined {
  if (raw === null) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0) return undefined;
  return num;
}

function parseClampedRisk(raw: string | null): number | undefined {
  if (raw === null) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const num = Number(trimmed);
  if (!Number.isFinite(num)) return undefined;
  return Math.min(MAX_RISK_PERCENT, Math.max(MIN_RISK_PERCENT, Math.round(num * 10) / 10));
}

function parseBooleanFlag(raw: string | null): boolean | undefined {
  if (raw === null) return undefined;
  const normalized = raw.trim().toLowerCase();
  if (normalized === '1' || normalized === 'true') return true;
  if (normalized === '0' || normalized === 'false') return false;
  return undefined;
}

function parseAccountMode(raw: string | null): AccountMode | undefined {
  if (raw === null) return undefined;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'cent') return 'cent';
  if (normalized === 'demo') return 'demo';
  return undefined;
}

function parseInstrumentId(raw: string | null): InstrumentId | undefined {
  if (raw === null) return undefined;
  const normalized = raw.trim().toUpperCase();
  if (normalized === 'XAUUSD' || normalized === 'XAUUSDC') return 'XAUUSD';
  if (normalized === 'EURUSD' || normalized === 'EURUSDC') return 'EURUSD';
  return undefined;
}

function parseHudValue(raw: string | null): string | undefined {
  if (raw === null) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const num = Number(trimmed);
  if (!Number.isFinite(num)) return undefined;
  return trimmed;
}

export function parseUrlParams(
  search: string = typeof window !== 'undefined' ? window.location.search : ''
): UrlPrefillResult {
  const result: UrlPrefillResult = {
    hasAnyParam: false,
    overridesSnapshotFields: false,
    hud: {},
  };

  if (!search || !search.trim()) {
    return result;
  }

  const params = new URLSearchParams(search);

  const accountMode = parseAccountMode(params.get('mode'));
  if (accountMode !== undefined) {
    result.accountMode = accountMode;
    result.overridesSnapshotFields = true;
  }

  const instrumentId = parseInstrumentId(params.get('symbol'));
  if (instrumentId !== undefined) {
    result.instrumentId = instrumentId;
    result.overridesSnapshotFields = true;
  }

  const equity = parsePositiveNumber(params.get('equity'));
  if (equity !== undefined) {
    result.equity = equity;
    result.overridesSnapshotFields = true;
  }

  const fx = parsePositiveNumber(params.get('fx'));
  if (fx !== undefined) {
    result.fx = fx;
    result.overridesSnapshotFields = true;
  }

  const risk = parseClampedRisk(params.get('risk'));
  if (risk !== undefined) {
    result.risk = risk;
    result.overridesSnapshotFields = true;
  }

  const atr = parsePositiveNumber(params.get('atr'));
  if (atr !== undefined) {
    result.atr = atr;
    result.hud.atr14 = String(atr);
    result.overridesSnapshotFields = true;
  }

  const sl = parsePositiveNumber(params.get('sl'));
  if (sl !== undefined) {
    result.sl = sl;
    result.overridesSnapshotFields = true;
  }

  const tp = parsePositiveNumber(params.get('tp'));
  if (tp !== undefined) {
    result.tp = tp;
    result.overridesSnapshotFields = true;
  }

  const spread = parsePositiveNumber(params.get('spread'));
  if (spread !== undefined) {
    result.spread = spread;
    result.overridesSnapshotFields = true;
  }

  const g1 = parseBooleanFlag(params.get('g1'));
  if (g1 !== undefined) result.g1 = g1;

  const g2 = parseBooleanFlag(params.get('g2'));
  if (g2 !== undefined) result.g2 = g2;

  const g3 = parseBooleanFlag(params.get('g3'));
  if (g3 !== undefined) result.g3 = g3;

  const corr = parseBooleanFlag(params.get('corr'));
  if (corr !== undefined) result.corr = corr;

  const hudMapping: Array<[string, keyof HudNumbers]> = [
    ['close', 'close'],
    ['ema21', 'ema21'],
    ['ema100', 'ema100'],
    ['rsi14', 'rsi14'],
    ['swingH', 'swingHigh'],
    ['swingL', 'swingLow'],
  ];

  for (const [queryKey, hudKey] of hudMapping) {
    const val = parseHudValue(params.get(queryKey));
    if (val !== undefined) {
      result.hud[hudKey] = val;
      result.overridesSnapshotFields = true;
    }
  }

  result.hasAnyParam =
    result.overridesSnapshotFields ||
    g1 !== undefined ||
    g2 !== undefined ||
    g3 !== undefined ||
    corr !== undefined;

  return result;
}
