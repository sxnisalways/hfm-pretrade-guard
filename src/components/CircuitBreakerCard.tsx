import { useState } from 'react';
import { formatR } from '../lib/circuitBreaker';
import {
  DAILY_HARD_STOP_R,
  DAILY_WARN_R,
  WEEKLY_HARD_STOP_R,
} from '../lib/instruments';
import { ActivityIcon, RefreshCwIcon } from './Icons';
import type { CircuitBreakerState, CircuitBreakerStatus } from '../types/trading';

interface CircuitBreakerCardProps {
  state: CircuitBreakerState;
  status: CircuitBreakerStatus;
  onAddR: (rValue: number) => void;
  onResetDay: () => void;
  onResetWeek: () => void;
}

export function CircuitBreakerCard({
  state,
  status,
  onAddR,
  onResetDay,
  onResetWeek,
}: CircuitBreakerCardProps) {
  const [customR, setCustomR] = useState('');

  const dailyMeterPercent = Math.min(
    100,
    Math.max(0, (Math.abs(Math.min(0, status.dailyR)) / Math.abs(DAILY_HARD_STOP_R)) * 100)
  );
  const weeklyMeterPercent = Math.min(
    100,
    Math.max(0, (Math.abs(Math.min(0, status.weeklyR)) / Math.abs(WEEKLY_HARD_STOP_R)) * 100)
  );

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(customR);
    if (!Number.isFinite(parsed) || parsed === 0) return;
    onAddR(parsed);
    setCustomR('');
  };

  return (
    <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ActivityIcon
            className={`h-5 w-5 ${
              status.isHardStopped
                ? 'text-rose-400'
                : status.isDailySoftWarning
                  ? 'text-amber-400'
                  : 'text-emerald-400'
            }`}
          />
          <h2 className="text-base font-semibold text-slate-100">
            Circuit Breaker Tracker (localStorage)
          </h2>
        </div>
        <span className="text-[11px] font-medium text-slate-400">
          บันทึกอัตโนมัติในเครื่อง
        </span>
      </div>

      {/* Daily & Weekly Counters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div
          className={`rounded-xl border p-3.5 ${
            status.isDailyHardStop
              ? 'border-rose-500/50 bg-rose-950/35'
              : status.isDailySoftWarning
                ? 'border-amber-500/50 bg-amber-950/25'
                : 'border-slate-700/80 bg-[#0B0F19]'
          }`}
        >
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Daily R (วันนี้)</span>
            <span className="font-mono text-[11px] text-slate-500">
              เตือน {DAILY_WARN_R}R / หยุด {DAILY_HARD_STOP_R}R
            </span>
          </div>
          <div
            data-testid="daily-r-value"
            className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
              status.isDailyHardStop
                ? 'text-rose-300'
                : status.isDailySoftWarning
                  ? 'text-amber-300'
                  : status.dailyR > 0
                    ? 'text-emerald-300'
                    : 'text-slate-100'
            }`}
          >
            {formatR(status.dailyR)}
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full transition-all ${
                status.isDailyHardStop
                  ? 'bg-rose-500'
                  : status.isDailySoftWarning
                    ? 'bg-amber-400'
                    : 'bg-emerald-500'
              }`}
              style={{ width: `${dailyMeterPercent}%` }}
            />
          </div>
        </div>

        <div
          className={`rounded-xl border p-3.5 ${
            status.isWeeklyHardStop
              ? 'border-rose-500/50 bg-rose-950/35'
              : 'border-slate-700/80 bg-[#0B0F19]'
          }`}
        >
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Weekly R (สัปดาห์นี้)</span>
            <span className="font-mono text-[11px] text-slate-500">
              หยุด {WEEKLY_HARD_STOP_R}R
            </span>
          </div>
          <div
            data-testid="weekly-r-value"
            className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
              status.isWeeklyHardStop
                ? 'text-rose-300'
                : status.weeklyR > 0
                  ? 'text-emerald-300'
                  : 'text-slate-100'
            }`}
          >
            {formatR(status.weeklyR)}
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full transition-all ${
                status.isWeeklyHardStop ? 'bg-rose-500' : 'bg-sky-500'
              }`}
              style={{ width: `${weeklyMeterPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Quick R Buttons */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <button
          type="button"
          data-testid="cb-add-plus2"
          onClick={() => onAddR(2)}
          className="min-h-[44px] rounded-xl border border-emerald-500/40 bg-emerald-500/15 font-mono text-sm font-bold text-emerald-200 transition hover:bg-emerald-500/25 active:scale-[0.98]"
        >
          +2R
        </button>
        <button
          type="button"
          data-testid="cb-add-plus1"
          onClick={() => onAddR(1)}
          className="min-h-[44px] rounded-xl border border-sky-500/40 bg-sky-500/15 font-mono text-sm font-bold text-sky-200 transition hover:bg-sky-500/25 active:scale-[0.98]"
        >
          +1R
        </button>
        <button
          type="button"
          data-testid="cb-add-minus1"
          onClick={() => onAddR(-1)}
          className="min-h-[44px] rounded-xl border border-rose-500/40 bg-rose-500/15 font-mono text-sm font-bold text-rose-200 transition hover:bg-rose-500/25 active:scale-[0.98]"
        >
          -1R
        </button>
      </div>

      {/* Custom R Form */}
      <form onSubmit={handleCustomSubmit} className="mt-3 flex gap-2">
        <input
          type="number"
          inputMode="decimal"
          step="0.25"
          placeholder="กรอกค่า R เอง เช่น -0.5 หรือ 1.75"
          value={customR}
          onChange={(e) => setCustomR(e.target.value)}
          className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-slate-700 bg-[#0B0F19] px-3 font-mono text-sm tabular-nums text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/25"
        />
        <button
          type="submit"
          className="min-h-[44px] shrink-0 rounded-xl bg-slate-800 px-4 text-xs font-semibold text-slate-100 ring-1 ring-slate-700 transition hover:bg-slate-700"
        >
          บันทึก R
        </button>
      </form>

      {/* Reset Buttons */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          data-testid="cb-reset-day"
          onClick={onResetDay}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#0B0F19] px-3 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
        >
          <RefreshCwIcon className="h-3.5 w-3.5" />
          Reset Day
        </button>
        <button
          type="button"
          data-testid="cb-reset-week"
          onClick={onResetWeek}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#0B0F19] px-3 text-xs font-medium text-slate-300 transition hover:border-rose-500/50 hover:text-rose-200"
        >
          <RefreshCwIcon className="h-3.5 w-3.5" />
          Reset Week
        </button>
      </div>

      {/* Recent Entry Pills */}
      {state.entries.length > 0 && (
        <div className="mt-3 border-t border-slate-800 pt-3">
          <div className="mb-1.5 text-[11px] font-medium text-slate-400">
            บันทึกล่าสุด ({state.entries.length})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {state.entries.slice(0, 8).map((entry) => (
              <span
                key={entry.id}
                className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                  entry.rValue >= 0
                    ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30'
                }`}
              >
                {formatR(entry.rValue)}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
