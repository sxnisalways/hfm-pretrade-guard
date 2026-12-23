import { AlertTriangleIcon, ShieldAlertIcon, ShieldCheckIcon } from './Icons';
import type { VetoEvaluationResult } from '../types/trading';

interface VetoBannerProps {
  veto: VetoEvaluationResult;
}

export function VetoBanner({ veto }: VetoBannerProps) {
  const passedCount = veto.gates.filter((gate) => gate.passed).length;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="veto-banner"
      data-status={veto.status}
      className={`sticky top-0 z-30 border-b backdrop-blur-md safe-top transition-colors ${
        veto.allPassed
          ? 'border-emerald-500/40 bg-emerald-950/90'
          : 'border-rose-500/50 bg-rose-950/92'
      }`}
    >
      <div className="mx-auto max-w-6xl px-4 pb-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <div
              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                veto.allPassed
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                  : 'border-rose-400/50 bg-rose-500/20 text-rose-300'
              }`}
            >
              {veto.allPassed ? (
                <ShieldCheckIcon className="h-6 w-6" />
              ) : (
                <ShieldAlertIcon className="h-6 w-6" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1
                  className={`break-words text-base font-bold tracking-tight sm:text-lg ${
                    veto.allPassed ? 'text-emerald-200' : 'text-rose-200'
                  }`}
                >
                  {veto.bannerTitle}
                </h1>
                <span
                  className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                    veto.allPassed
                      ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                      : 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/40'
                  }`}
                >
                  {passedCount}/5 ด่าน
                </span>
              </div>
              {veto.allPassed ? (
                <p className="mt-0.5 text-xs text-emerald-200/80 sm:text-sm">
                  ผ่านเกณฑ์บังคับครบทั้ง 5 ข้อ — กดคัดลอก Blind Prompt ด้านล่างเพื่อให้ Gemini ตรวจสอบความเสี่ยงรอบสุดท้าย
                </p>
              ) : (
                <ul className="mt-1 space-y-0.5 text-xs text-rose-100/95 sm:text-sm">
                  {veto.failedGates.map((gate) => (
                    <li key={gate.id} className="break-words">
                      <span className="font-semibold text-rose-300">
                        • ด่าน {gate.index}:
                      </span>{' '}
                      {gate.failReason}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {veto.warnings.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {veto.warnings.map((warning, idx) => (
              <span
                key={idx}
                className="inline-flex max-w-full items-start gap-1.5 break-words rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-200"
              >
                <AlertTriangleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span className="min-w-0 break-words">{warning}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
