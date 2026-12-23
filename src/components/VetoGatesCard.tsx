import { AlertTriangleIcon, CheckIcon, ShieldAlertIcon, ShieldCheckIcon } from './Icons';
import type { ManualGateState, VetoEvaluationResult } from '../types/trading';

interface VetoGatesCardProps {
  veto: VetoEvaluationResult;
  manual: ManualGateState;
  onToggleManual: (key: keyof ManualGateState) => void;
}

export function VetoGatesCard({
  veto,
  manual,
  onToggleManual,
}: VetoGatesCardProps) {
  const manualKeyByGate: Partial<
    Record<string, keyof ManualGateState>
  > = {
    candle_closed: 'candleClosed1H',
    no_red_news: 'noRedNews',
    trend_aligned: 'trendAligned4H1H',
  };

  return (
    <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {veto.allPassed ? (
            <ShieldCheckIcon className="h-5 w-5 text-emerald-400" />
          ) : (
            <ShieldAlertIcon className="h-5 w-5 text-rose-400" />
          )}
          <h2 className="text-base font-semibold text-slate-100">
            5 ด่าน Hard-Fail Veto Engine
          </h2>
        </div>
        <span className="text-xs font-medium text-slate-400">
          ตกเพียง 1 ด่าน = ห้ามเทรด
        </span>
      </div>

      <div className="space-y-2.5">
        {veto.gates.map((gate) => {
          const toggleKey = manualKeyByGate[gate.id];
          const isGate5 = gate.id === 'circuit_correlation';

          return (
            <div
              key={gate.id}
              className={`rounded-xl border transition ${
                !gate.passed
                  ? 'border-rose-500/45 bg-rose-950/35'
                  : gate.warning
                    ? 'border-amber-500/45 bg-amber-950/25'
                    : 'border-emerald-500/35 bg-emerald-950/20'
              }`}
            >
              {toggleKey ? (
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={manual[toggleKey]}
                  data-testid={`gate-toggle-${gate.id}`}
                  onClick={() => onToggleManual(toggleKey)}
                  className="flex min-h-[56px] w-full items-start justify-between gap-3 p-3.5 text-left active:scale-[0.995]"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition ${
                        manual[toggleKey]
                          ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                          : 'border-slate-600 bg-[#0B0F19]'
                      }`}
                    >
                      {manual[toggleKey] && <CheckIcon className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0">
                      <div className="break-words text-sm font-semibold text-slate-100">
                        {gate.index}. {gate.title}
                      </div>
                      <div className="mt-0.5 break-words text-xs text-slate-400">
                        {gate.subtitle}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-1 font-mono text-xs font-bold ${
                      gate.passed
                        ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                        : 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40'
                    }`}
                  >
                    {gate.passed ? 'PASS' : 'FAIL'}
                  </span>
                </button>
              ) : (
                <div className="p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="break-words text-sm font-semibold text-slate-100">
                          {gate.index}. {gate.title}
                        </span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-300">
                          Auto
                        </span>
                      </div>
                      <div className="mt-0.5 break-words text-xs text-slate-400">
                        {gate.subtitle}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2 py-1 font-mono text-xs font-bold ${
                        gate.passed
                          ? gate.warning
                            ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40'
                            : 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                          : 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40'
                      }`}
                    >
                      {gate.passed ? (gate.warning ? 'WARN' : 'PASS') : 'FAIL'}
                    </span>
                  </div>

                  {!gate.passed && gate.failReason && (
                    <p className="mt-2 break-words text-xs font-medium text-rose-200">
                      สาเหตุ: {gate.failReason}
                    </p>
                  )}

                  {gate.passed && gate.warning && gate.warningText && (
                    <p className="mt-2 flex items-start gap-1.5 break-words text-xs font-medium text-amber-200">
                      <AlertTriangleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{gate.warningText}</span>
                    </p>
                  )}

                  {isGate5 && (
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={manual.hasCorrelatedUsdPosition}
                      data-testid="gate-toggle-correlated-usd"
                      onClick={() => onToggleManual('hasCorrelatedUsdPosition')}
                      className={`mt-3 flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border px-3 text-left text-xs font-medium transition ${
                        manual.hasCorrelatedUsdPosition
                          ? 'border-rose-400/60 bg-rose-500/20 text-rose-100'
                          : 'border-slate-700 bg-[#0B0F19] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span>มีออเดอร์คู่เงินที่ผูกกับ USD เปิดค้างอยู่หรือไม่?</span>
                      <span className="shrink-0 font-mono font-bold">
                        {manual.hasCorrelatedUsdPosition ? 'มี (VETO)' : 'ไม่มี'}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
