import {
  DEFAULT_CENT_BALANCE_THB,
  DEFAULT_DEMO_BALANCE_USD,
  DEFAULT_RISK_PERCENT,
  DEFAULT_THB_PER_USD,
  MAX_RISK_PERCENT,
  MIN_RISK_PERCENT,
  RISK_STEP_PERCENT,
} from '../lib/instruments';
import { RefreshCwIcon, SlidersIcon } from './Icons';
import type { AccountMode } from '../types/trading';

interface AccountControlsProps {
  accountMode: AccountMode;
  balanceThb: string;
  balanceUsd: string;
  thbPerUsd: string;
  riskPercent: number;
  computedEquityThb: number;
  computedEquityUsd: number;
  computedEquityUsc: number | null;
  onAccountModeChange: (mode: AccountMode) => void;
  onBalanceThbChange: (value: string) => void;
  onBalanceUsdChange: (value: string) => void;
  onThbPerUsdChange: (value: string) => void;
  onRiskPercentChange: (value: number) => void;
  onResetDefaults: () => void;
}

const RISK_QUICK_PILLS = [1.0, 1.5, 2.0, 3.0];

export function AccountControls({
  accountMode,
  balanceThb,
  balanceUsd,
  thbPerUsd,
  riskPercent,
  computedEquityThb,
  computedEquityUsd,
  computedEquityUsc,
  onAccountModeChange,
  onBalanceThbChange,
  onBalanceUsdChange,
  onThbPerUsdChange,
  onRiskPercentChange,
  onResetDefaults,
}: AccountControlsProps) {
  const isCent = accountMode === 'cent';

  return (
    <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersIcon className="h-5 w-5 text-emerald-400" />
          <h2 className="text-base font-semibold text-slate-100">
            โหมดบัญชี &amp; ฐานทุน
          </h2>
        </div>
        <button
          type="button"
          onClick={onResetDefaults}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:bg-slate-800 hover:text-white active:scale-[0.99]"
        >
          <RefreshCwIcon className="h-3.5 w-3.5" />
          รีเซ็ตค่าเริ่มต้น
        </button>
      </div>

      {/* Dual-Track Account Switcher */}
      <div
        className="grid grid-cols-1 gap-2 rounded-xl border border-slate-800 bg-[#0B0F19] p-1.5 sm:grid-cols-2"
        role="group"
        aria-label="เลือกโหมดบัญชี"
      >
        <button
          type="button"
          onClick={() => onAccountModeChange('cent')}
          aria-pressed={isCent}
          className={`min-h-[48px] rounded-lg px-3 py-2 text-left transition ${
            isCent
              ? 'bg-emerald-600/25 text-emerald-200 ring-1 ring-emerald-500/50'
              : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
          }`}
        >
          <div className="text-sm font-semibold">
            HFM Cent ({DEFAULT_CENT_BALANCE_THB} THB)
          </div>
          <div className="text-xs opacity-80">
            บัญชีเงินจริงพอร์ตเล็ก (~879 USC @ 34.12)
          </div>
        </button>

        <button
          type="button"
          onClick={() => onAccountModeChange('demo')}
          aria-pressed={!isCent}
          className={`min-h-[48px] rounded-lg px-3 py-2 text-left transition ${
            !isCent
              ? 'bg-sky-600/25 text-sky-200 ring-1 ring-sky-500/50'
              : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
          }`}
        >
          <div className="text-sm font-semibold">
            HFM Demo Premium MT5 (${DEFAULT_DEMO_BALANCE_USD.toLocaleString()})
          </div>
          <div className="text-xs opacity-80">
            สัดส่วนความเสี่ยง 1:1 mirror กับ Cent 300 THB
          </div>
        </button>
      </div>

      {/* Equity & FX Rate */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {isCent ? (
          <label className="block min-w-0">
            <span className="mb-1.5 block text-xs font-medium text-slate-300">
              ทุนปัจจุบัน (THB)
            </span>
            <input
              type="number"
              inputMode="decimal"
              step="10"
              min="1"
              value={balanceThb}
              onChange={(e) => onBalanceThbChange(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-slate-700 bg-[#0B0F19] px-3.5 font-mono text-base font-semibold tabular-nums text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/25"
            />
          </label>
        ) : (
          <label className="block min-w-0">
            <span className="mb-1.5 block text-xs font-medium text-slate-300">
              ทุนปัจจุบัน (USD)
            </span>
            <input
              type="number"
              inputMode="decimal"
              step="10"
              min="1"
              value={balanceUsd}
              onChange={(e) => onBalanceUsdChange(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-slate-700 bg-[#0B0F19] px-3.5 font-mono text-base font-semibold tabular-nums text-white outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/25"
            />
          </label>
        )}

        <label className="block min-w-0">
          <span className="mb-1.5 block text-xs font-medium text-slate-300">
            อัตราแลกเปลี่ยน THB / USD (ค่าเริ่มต้น {DEFAULT_THB_PER_USD})
          </span>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="1"
            value={thbPerUsd}
            onChange={(e) => onThbPerUsdChange(e.target.value)}
            className="min-h-[46px] w-full rounded-xl border border-slate-700 bg-[#0B0F19] px-3.5 font-mono text-base font-semibold tabular-nums text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/25"
          />
        </label>
      </div>

      {/* Derived Equity Bar */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-slate-800/90 bg-[#0B0F19]/80 px-3.5 py-2.5 text-xs">
        <span className="text-slate-400">ทุนเทียบเท่า:</span>
        <span className="font-mono font-semibold tabular-nums text-slate-100">
          {computedEquityThb.toFixed(2)} THB
        </span>
        <span className="text-slate-600">•</span>
        <span className="font-mono font-semibold tabular-nums text-slate-100">
          ${computedEquityUsd.toFixed(2)} USD
        </span>
        {isCent && computedEquityUsc !== null && (
          <>
            <span className="text-slate-600">•</span>
            <span className="font-mono font-semibold tabular-nums text-emerald-300">
              {computedEquityUsc.toFixed(2)} USC
            </span>
          </>
        )}
      </div>

      {/* Target Risk % Slider */}
      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <label
            htmlFor="risk-slider"
            className="text-xs font-medium text-slate-300"
          >
            ความเสี่ยงเป้าหมายต่อไม้ (% of Equity)
          </label>
          <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 font-mono text-sm font-bold tabular-nums text-emerald-300 ring-1 ring-emerald-500/30">
            {riskPercent.toFixed(1)}%
          </span>
        </div>

        <input
          id="risk-slider"
          type="range"
          min={MIN_RISK_PERCENT}
          max={MAX_RISK_PERCENT}
          step={RISK_STEP_PERCENT}
          value={riskPercent}
          onChange={(e) => onRiskPercentChange(Number(e.target.value))}
          className="h-11 w-full cursor-pointer bg-transparent"
        />

        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] tabular-nums text-slate-500">
            {MIN_RISK_PERCENT.toFixed(1)}%
          </span>
          <div className="flex flex-wrap gap-1.5">
            {RISK_QUICK_PILLS.map((pill) => (
              <button
                key={pill}
                type="button"
                onClick={() => onRiskPercentChange(pill)}
                className={`min-h-[44px] min-w-[52px] rounded-lg px-2.5 font-mono text-xs font-semibold tabular-nums transition ${
                  Math.abs(riskPercent - pill) < 0.01
                    ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/50'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {pill.toFixed(pill === DEFAULT_RISK_PERCENT ? 0 : 1)}%
              </button>
            ))}
          </div>
          <span className="font-mono text-[11px] tabular-nums text-slate-500">
            {MAX_RISK_PERCENT.toFixed(1)}%
          </span>
        </div>
      </div>
    </section>
  );
}
