import { useState } from 'react';
import { copyToClipboard } from '../lib/clipboard';
import { CheckIcon, ChevronDownIcon, ChevronUpIcon, CopyIcon } from './Icons';
import type { HudNumbers } from '../types/trading';

interface BlindPromptCardProps {
  hud: HudNumbers;
  promptText: string;
  onHudChange: (key: keyof HudNumbers, value: string) => void;
}

const HUD_FIELDS: { key: keyof HudNumbers; label: string; placeholder: string }[] = [
  { key: 'close', label: 'Close', placeholder: 'เช่น 2650.50' },
  { key: 'ema21', label: 'EMA 21', placeholder: 'เช่น 2644.10' },
  { key: 'ema100', label: 'EMA 100', placeholder: 'เช่น 2630.80' },
  { key: 'rsi14', label: 'RSI 14', placeholder: 'เช่น 56.4' },
  { key: 'atr14', label: 'ATR 14', placeholder: 'เช่น 10.20' },
  { key: 'swingHigh', label: 'Swing High', placeholder: 'เช่น 2664.00' },
  { key: 'swingLow', label: 'Swing Low', placeholder: 'เช่น 2628.50' },
];

export function BlindPromptCard({
  hud,
  promptText,
  onHudChange,
}: BlindPromptCardProps) {
  const [hudExpanded, setHudExpanded] = useState(false);
  const [previewExpanded, setPreviewExpanded] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');

  const handleCopy = async () => {
    const ok = await copyToClipboard(promptText);
    setCopyState(ok ? 'copied' : 'error');
    window.setTimeout(() => setCopyState('idle'), 2600);
  };

  return (
    <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Anti-Sycophancy Blind Prompt Generator
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            สร้างข้อความที่เป็นกลาง 100% ไร้ทิศทางอคติ ให้ Gemini ตรวจ Bear-First &amp; Veto
          </p>
        </div>
      </div>

      {/* Collapsible HUD Inputs */}
      <div className="rounded-xl border border-slate-800 bg-[#0B0F19]/80">
        <button
          type="button"
          data-testid="toggle-hud-panel"
          onClick={() => setHudExpanded((prev) => !prev)}
          aria-expanded={hudExpanded}
          className="flex min-h-[48px] w-full items-center justify-between px-3.5 text-left text-sm font-medium text-slate-200 transition hover:bg-slate-800/40"
        >
          <span>กรอกตัวเลข HUD เพิ่มเติม (ไม่บังคับ)</span>
          {hudExpanded ? (
            <ChevronUpIcon className="h-4 w-4 shrink-0 text-slate-400" />
          ) : (
            <ChevronDownIcon className="h-4 w-4 shrink-0 text-slate-400" />
          )}
        </button>

        {hudExpanded && (
          <div className="grid grid-cols-2 gap-2.5 border-t border-slate-800 p-3.5 sm:grid-cols-3 lg:grid-cols-4">
            {HUD_FIELDS.map((field) => (
              <label key={field.key} className="block min-w-0">
                <span className="mb-1 block text-[11px] font-medium text-slate-400">
                  {field.label}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder={field.placeholder}
                  value={hud[field.key]}
                  onChange={(e) => onHudChange(field.key, e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 font-mono text-sm tabular-nums text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/25"
                />
              </label>
            ))}
          </div>
        )}
      </div>

      {/* One-Tap Copy Button */}
      <button
        type="button"
        data-testid="copy-blind-prompt"
        onClick={handleCopy}
        className={`mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition active:scale-[0.99] ${
          copyState === 'copied'
            ? 'bg-emerald-500 text-slate-950'
            : copyState === 'error'
              ? 'bg-amber-500/25 text-amber-100 ring-1 ring-amber-400/50'
              : 'bg-emerald-600 text-white hover:bg-emerald-500'
        }`}
      >
        {copyState === 'copied' ? (
          <>
            <CheckIcon className="h-5 w-5" />
            คัดลอก Blind Prompt เรียบร้อยแล้ว!
          </>
        ) : copyState === 'error' ? (
          <>
            <CopyIcon className="h-5 w-5" />
            คัดลอกไม่สำเร็จ — กดดูตัวอย่างเพื่อคัดลอกด้วยตนเอง
          </>
        ) : (
          <>
            <CopyIcon className="h-5 w-5" />
            คัดลอก Blind Prompt สำหรับ Gemini (One-Tap)
          </>
        )}
      </button>

      {/* Collapsible Prompt Preview */}
      <div className="mt-3 rounded-xl border border-slate-800 bg-[#0B0F19]">
        <button
          type="button"
          onClick={() => setPreviewExpanded((prev) => !prev)}
          aria-expanded={previewExpanded}
          className="flex min-h-[44px] w-full items-center justify-between px-3.5 text-left text-xs font-medium text-slate-400 transition hover:text-slate-200"
        >
          <span>{previewExpanded ? 'ซ่อนตัวอย่าง Prompt' : 'ดูตัวอย่าง Blind Prompt'}</span>
          {previewExpanded ? (
            <ChevronUpIcon className="h-4 w-4 shrink-0" />
          ) : (
            <ChevronDownIcon className="h-4 w-4 shrink-0" />
          )}
        </button>

        {previewExpanded && (
          <pre
            data-testid="blind-prompt-preview"
            className="max-h-80 overflow-x-auto overflow-y-auto whitespace-pre-wrap break-words border-t border-slate-800 p-3.5 font-mono text-xs leading-relaxed text-slate-300"
          >
            {promptText}
          </pre>
        )}
      </div>
    </section>
  );
}
