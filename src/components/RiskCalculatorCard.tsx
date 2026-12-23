import { INSTRUMENTS, MIN_NOMINAL_RR } from '../lib/instruments';
import { calculateAtrLevels } from '../lib/riskEngine';
import { AlertTriangleIcon, CalculatorIcon, ZapIcon } from './Icons';
import type {
  AccountMode,
  InstrumentId,
  RiskCalculationResult,
} from '../types/trading';

interface RiskCalculatorCardProps {
  accountMode: AccountMode;
  instrumentId: InstrumentId;
  slDistance: string;
  tpDistance: string;
  spread: string;
  atr14: string;
  risk: RiskCalculationResult;
  onInstrumentChange: (id: InstrumentId) => void;
  onSlChange: (value: string) => void;
  onTpChange: (value: string) => void;
  onSpreadChange: (value: string) => void;
  onAtrChange: (value: string) => void;
  onApplyAtr: (sl: number, tp: number) => void;
}

export function RiskCalculatorCard({
  accountMode,
  instrumentId,
  slDistance,
  tpDistance,
  spread,
  atr14,
  risk,
  onInstrumentChange,
  onSlChange,
  onTpChange,
  onSpreadChange,
  onAtrChange,
  onApplyAtr,
}: RiskCalculatorCardProps) {
  const spec = INSTRUMENTS[instrumentId];
  const isCent = accountMode === 'cent';
  const parsedAtr = Number(atr14);
  const atrLevels = calculateAtrLevels(parsedAtr);

  const spreadColorClass =
    risk.spreadStatus === 'fail'
      ? 'border-rose-500/50 bg-rose-500/15 text-rose-200'
      : risk.spreadStatus === 'warn'
        ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
        : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200';

  const spreadBadgeText =
    risk.spreadStatus === 'fail'
      ? 'VETO (> 10%)'
      : risk.spreadStatus === 'warn'
        ? 'เตือน (5–10%)'
        : 'ปกติ (≤ 5%)';

  const rrPass = risk.isValid && risk.nominalRR >= MIN_NOMINAL_RR - 1e-9;

  return (
    <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalculatorIcon className="h-5 w-5 text-emerald-400" />
          <h2 className="text-base font-semibold text-slate-100">
            คำนวณ Lot &amp; ต้นทุน Spread
          </h2>
        </div>
        <span className="rounded-lg bg-slate-800 px-2.5 py-1 font-mono text-xs text-slate-300">
          {isCent ? spec.contractDescCent : spec.contractDescDemo}
        </span>
      </div>

      {/* Instrument Selector */}
      <div className="grid grid-cols-2 gap-2">
        {(['XAUUSD', 'EURUSD'] as InstrumentId[]).map((id) => {
          const item = INSTRUMENTS[id];
          const active = id === instrumentId;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onInstrumentChange(id)}
              aria-pressed={active}
              className={`min-h-[48px] rounded-xl border px-3 py-2 text-left transition ${
                active
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-100'
                  : 'border-slate-800 bg-[#0B0F19] text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <div className="font-mono text-sm font-bold">
                {isCent ? item.centSymbol : item.demoSymbol}
              </div>
              <div className="text-xs opacity-80">{item.name}</div>
            </button>
          );
        })}
      </div>

      {/* ATR Helper */}
      <div className="mt-4 rounded-xl border border-slate-800 bg-[#0B0F19]/80 p-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="block min-w-0 flex-1">
            <span className="mb-1 block text-xs font-medium text-slate-300">
              ตัวช่วย ATR 14 (1H) — หน่วย {spec.distanceUnitShort} (ไม่บังคับ)
            </span>
            <input
              type="number"
              inputMode="decimal"
              step={spec.step}
              min="0"
              placeholder={instrumentId === 'XAUUSD' ? 'เช่น 10.00' : 'เช่น 18.0'}
              value={atr14}
              onChange={(e) => onAtrChange(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-900 px-3 font-mono text-sm tabular-nums text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/25"
            />
          </label>
          <button
            type="button"
            disabled={!atrLevels}
            onClick={() => {
              if (atrLevels) {
                onApplyAtr(atrLevels.slDistance, atrLevels.tpDistance);
              }
            }}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-500/20 px-3.5 text-xs font-semibold text-amber-200 ring-1 ring-amber-400/40 transition hover:bg-amber-500/30 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ZapIcon className="h-4 w-4" />
            {atrLevels
              ? `เติม SL ${atrLevels.slDistance} / TP ${atrLevels.tpDistance}`
              : 'เติม SL 1.5x / TP 3.0x ATR'}
          </button>
        </div>
      </div>

      {/* SL, TP, Spread Inputs */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block min-w-0">
          <span className="mb-1.5 block text-xs font-medium text-slate-300">
            ระยะ SL ({spec.distanceUnitLabel})
          </span>
          <input
            type="number"
            inputMode="decimal"
            step={spec.step}
            min="0"
            value={slDistance}
            onChange={(e) => onSlChange(e.target.value)}
            className="min-h-[46px] w-full rounded-xl border border-slate-700 bg-[#0B0F19] px-3.5 font-mono text-base font-semibold tabular-nums text-white outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-400/25"
          />
        </label>

        <label className="block min-w-0">
          <span className="mb-1.5 block text-xs font-medium text-slate-300">
            ระยะ TP ({spec.distanceUnitLabel})
          </span>
          <input
            type="number"
            inputMode="decimal"
            step={spec.step}
            min="0"
            value={tpDistance}
            onChange={(e) => onTpChange(e.target.value)}
            className="min-h-[46px] w-full rounded-xl border border-slate-700 bg-[#0B0F19] px-3.5 font-mono text-base font-semibold tabular-nums text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/25"
          />
        </label>

        <div className="min-w-0">
          <div className="mb-1 flex items-center justify-between gap-2">
            <label
              htmlFor="spread-input"
              className="text-xs font-medium text-slate-300"
            >
              Spread ({spec.distanceUnitShort})
            </label>
          </div>
          <input
            id="spread-input"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            value={spread}
            onChange={(e) => onSpreadChange(e.target.value)}
            className="min-h-[46px] w-full rounded-xl border border-slate-700 bg-[#0B0F19] px-3.5 font-mono text-base font-semibold tabular-nums text-white outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25"
          />
          <div className="mt-1 flex flex-wrap items-center justify-between gap-1">
            <p className="text-[11px] text-slate-500">
              Min spec: {spec.minSpecSpread} {spec.distanceUnitShort}
            </p>
            <button
              type="button"
              onClick={() => onSpreadChange(String(spec.defaultSpread))}
              className="inline-flex min-h-[44px] items-center rounded-lg px-2 text-xs font-medium text-sky-400 transition hover:bg-sky-500/10 hover:text-sky-300"
            >
              ค่าเริ่มต้น {spec.defaultSpread}
            </button>
          </div>
        </div>
      </div>

      {/* Validation Error */}
      {!risk.isValid && risk.validationError && (
        <div className="mt-4 rounded-xl border border-rose-500/50 bg-rose-500/15 px-3.5 py-3 text-sm font-medium text-rose-200">
          {risk.validationError}
        </div>
      )}

      {/* Explicit 0.01 Lot Floor Warning */}
      {risk.isValid && risk.lotFloorWarning && (
        <div
          data-testid="lot-floor-warning"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-400/50 bg-amber-500/15 p-3.5 text-amber-100"
        >
          <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
          <div className="min-w-0 text-xs leading-relaxed sm:text-sm">
            <div className="font-bold text-amber-200">
              คำเตือน 0.01 Lot Floor Warning — เสี่ยงจริงเกินเป้าหมาย!
            </div>
            <p className="mt-0.5 text-amber-100/90">
              ขนาดล็อตคำนวณได้{' '}
              <span className="font-mono font-semibold tabular-nums">
                {risk.rawLot.toFixed(4)}
              </span>{' '}
              (ปัดลงได้{' '}
              <span className="font-mono font-semibold tabular-nums">
                {risk.recommendedLot.toFixed(2)}
              </span>
              ) ต่ำกว่าขั้นต่ำ 0.01 lot — หากเข้า{' '}
              <span className="font-mono font-semibold tabular-nums">0.01</span>{' '}
              lot ความเสี่ยงจริงจะเป็น{' '}
              <span className="font-mono font-bold tabular-nums text-amber-200">
                {isCent && risk.minLotRiskUsc !== null
                  ? `${risk.minLotRiskUsc.toFixed(2)} USC / `
                  : ''}
                ${risk.minLotRiskUsd.toFixed(2)} USD ({risk.minLotRiskThb.toFixed(2)}{' '}
                THB) = {risk.minLotRiskPercent.toFixed(2)}%
              </span>{' '}
              เกินเป้า {risk.targetRiskPercent.toFixed(1)}%
            </p>
          </div>
        </div>
      )}

      {/* Results Grid */}
      {risk.isValid && (
        <div className="mt-4 space-y-3">
          {/* Primary Lot & Exact Risk Card */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-700/80 bg-[#0B0F19] p-3.5">
              <div className="text-xs text-slate-400">
                ขนาด Lot แนะนำ (ปัดลง 0.01)
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span
                  data-testid="recommended-lot"
                  className={`font-mono text-3xl font-bold tabular-nums ${
                    risk.lotFloorWarning ? 'text-amber-300' : 'text-emerald-300'
                  }`}
                >
                  {risk.recommendedLot.toFixed(2)}
                </span>
                <span className="text-xs font-medium text-slate-400">
                  {isCent ? 'Cent Lot' : 'Lot'}
                </span>
              </div>
              <div className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
                Raw: {risk.rawLot.toFixed(4)} lot
                {risk.lotFloorWarning ? ' → ประเมินจริงด้วย 0.01 lot' : ''}
              </div>
            </div>

            <div className="rounded-xl border border-slate-700/80 bg-[#0B0F19] p-3.5">
              <div className="text-xs text-slate-400">
                ความเสี่ยงจริงต่อไม้ ({risk.appliedLot.toFixed(2)} lot)
              </div>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 font-mono tabular-nums">
                {isCent && risk.riskUsc !== null && (
                  <span className="text-xl font-bold text-slate-100">
                    {risk.riskUsc.toFixed(2)}{' '}
                    <span className="text-xs font-normal text-slate-400">
                      USC
                    </span>
                  </span>
                )}
                <span
                  className={`${
                    isCent ? 'text-sm text-slate-300' : 'text-xl font-bold text-slate-100'
                  }`}
                >
                  ${risk.riskUsd.toFixed(isCent ? 4 : 2)}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    USD
                  </span>
                </span>
                <span className="text-sm text-slate-300">
                  {risk.riskThb.toFixed(2)}{' '}
                  <span className="text-xs text-slate-400">THB</span>
                </span>
              </div>
              <div
                className={`mt-1.5 font-mono text-xs font-semibold tabular-nums ${
                  risk.lotFloorWarning ? 'text-amber-300' : 'text-emerald-300'
                }`}
              >
                {risk.riskPercentActual.toFixed(2)}% ของพอร์ต (เป้า{' '}
                {risk.targetRiskPercent.toFixed(1)}%)
              </div>
            </div>
          </div>

          {/* Spread & Payoff Metrics */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className={`rounded-xl border p-3 ${spreadColorClass}`}>
              <div className="text-[11px] font-medium opacity-90">
                Spread / SL (s)
              </div>
              <div
                data-testid="spread-ratio"
                className="mt-1 font-mono text-xl font-bold tabular-nums"
              >
                {risk.spreadToSlPercent.toFixed(2)}%
              </div>
              <div className="mt-0.5 text-[11px] font-semibold">
                {spreadBadgeText}
              </div>
            </div>

            <div
              className={`rounded-xl border p-3 ${
                rrPass
                  ? 'border-slate-700/80 bg-[#0B0F19] text-slate-100'
                  : 'border-rose-500/50 bg-rose-500/15 text-rose-200'
              }`}
            >
              <div className="text-[11px] font-medium text-slate-400">
                Nominal R:R
              </div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums">
                {risk.nominalRR.toFixed(2)}R
              </div>
              <div
                className={`mt-0.5 text-[11px] font-semibold ${
                  rrPass ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {rrPass ? 'ผ่าน (≥ 1.50)' : 'ไม่ผ่าน (< 1.50)'}
              </div>
            </div>

            <div className="rounded-xl border border-slate-700/80 bg-[#0B0F19] p-3">
              <div className="text-[11px] font-medium text-slate-400">
                Effective R:R
              </div>
              <div
                className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                  risk.effectiveRR >= 1.2 ? 'text-sky-300' : 'text-amber-300'
                }`}
              >
                {risk.effectiveRR.toFixed(2)}R
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                สุทธิหลังหัก Spread
              </div>
            </div>

            <div className="rounded-xl border border-slate-700/80 bg-[#0B0F19] p-3">
              <div className="text-[11px] font-medium text-slate-400">
                Breakeven WR
              </div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-100">
                {risk.breakevenWinRatePercent.toFixed(2)}%
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                จุดคุ้มทุนรวม Spread
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
