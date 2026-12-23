import { useEffect, useState } from 'react';
import { formatR } from '../lib/circuitBreaker';
import { isValidWebAppUrl } from '../lib/sheetSync';
import {
  ChevronDownIcon,
  ChevronUpIcon,
  CloudIcon,
  EyeIcon,
  EyeOffIcon,
} from './Icons';
import type {
  JournalSummary,
  SheetSyncConfig,
  SheetSyncStatus,
} from '../types/trading';

interface SheetSyncCardProps {
  config: SheetSyncConfig;
  status: SheetSyncStatus;
  statusMessage: string | null;
  lastSyncedAt: string | null;
  journalSummary: JournalSummary | null;
  onSaveConfig: (config: SheetSyncConfig) => void;
  onPull: () => void;
  onPush: () => void;
}

function formatSyncTime(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function SheetSyncCard({
  config,
  status,
  statusMessage,
  lastSyncedAt,
  journalSummary,
  onSaveConfig,
  onPull,
  onPush,
}: SheetSyncCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [urlInput, setUrlInput] = useState(config.webAppUrl);
  const [tokenInput, setTokenInput] = useState(config.token);

  useEffect(() => {
    setUrlInput(config.webAppUrl);
    setTokenInput(config.token);
  }, [config.webAppUrl, config.token]);

  const isConfigured = isValidWebAppUrl(config.webAppUrl);
  const isBusy = status === 'pulling' || status === 'pushing';
  const timeText = formatSyncTime(lastSyncedAt);

  const badgeClass =
    status === 'error'
      ? 'bg-amber-500/15 text-amber-200 ring-1 ring-amber-400/40'
      : status === 'synced'
        ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/40'
        : isBusy
          ? 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/40'
          : 'bg-slate-800 text-slate-400 ring-1 ring-slate-700';

  const badgeText =
    status === 'pulling'
      ? 'กำลังดึง...'
      : status === 'pushing'
        ? 'กำลังส่ง...'
        : status === 'synced'
          ? `ซิงก์แล้ว${timeText ? ` ${timeText}` : ''}`
          : status === 'error'
            ? 'โหมดออฟไลน์'
            : isConfigured
              ? 'พร้อมซิงก์'
              : 'ยังไม่ตั้งค่า';

  const handleSave = () => {
    onSaveConfig({
      webAppUrl: urlInput.trim(),
      token: tokenInput.trim(),
    });
  };

  return (
    <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900/80">
      <button
        type="button"
        data-testid="toggle-sheet-sync"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition hover:bg-slate-800/40 sm:px-5"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <CloudIcon
            className={`h-5 w-5 shrink-0 ${
              status === 'synced'
                ? 'text-emerald-400'
                : status === 'error'
                  ? 'text-amber-400'
                  : 'text-sky-400'
            }`}
          />
          <div className="min-w-0">
            <h2 className="break-words text-sm font-semibold text-slate-100 sm:text-base">
              ซิงก์ Google Sheet (Apps Script)
            </h2>
            <p className="text-[11px] text-slate-400">
              ทำงานแบบออฟไลน์ได้ 100% ผ่าน localStorage
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span
            data-testid="sheet-sync-badge"
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}
          >
            {badgeText}
          </span>
          {expanded ? (
            <ChevronUpIcon className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDownIcon className="h-4 w-4 text-slate-400" />
          )}
        </div>
      </button>

      {journalSummary && (
        <div
          data-testid="journal-summary-bar"
          className="mx-4 mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-slate-800 bg-[#0B0F19]/80 px-3 py-2 text-xs sm:mx-5"
        >
          <span className="text-slate-400">สรุปจาก Sheet:</span>
          <span className="font-mono font-semibold tabular-nums text-slate-200">
            Daily {formatR(journalSummary.dailyR)}
          </span>
          <span className="text-slate-600">•</span>
          <span className="font-mono font-semibold tabular-nums text-slate-200">
            Weekly {formatR(journalSummary.weeklyR)}
          </span>
          <span className="text-slate-600">•</span>
          <span className="font-mono tabular-nums text-slate-300">
            ปิดแล้ว {journalSummary.closedCount} ไม้
          </span>
        </div>
      )}

      {expanded && (
        <div className="space-y-3 border-t border-slate-800 p-4 sm:p-5">
          <label className="block min-w-0">
            <span className="mb-1.5 block text-xs font-medium text-slate-300">
              Apps Script Web App URL
            </span>
            <input
              type="url"
              inputMode="url"
              data-testid="sheet-sync-url"
              placeholder="https://script.google.com/macros/s/.../exec"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-[#0B0F19] px-3 font-mono text-xs text-white outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/25"
            />
          </label>

          <div className="min-w-0">
            <label
              htmlFor="sheet-sync-token"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Sync Token (ไม่บังคับ)
            </label>
            <div className="flex gap-2">
              <input
                id="sheet-sync-token"
                data-testid="sheet-sync-token"
                type={showToken ? 'text' : 'password'}
                placeholder="ใส่ Token ที่ตั้งไว้ใน Apps Script"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                autoComplete="off"
                className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-slate-700 bg-[#0B0F19] px-3 font-mono text-xs text-white outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/25"
              />
              <button
                type="button"
                aria-label={showToken ? 'ซ่อน Token' : 'แสดง Token'}
                onClick={() => setShowToken((prev) => !prev)}
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-[#0B0F19] text-slate-300 transition hover:border-slate-600 hover:text-white"
              >
                {showToken ? (
                  <EyeOffIcon className="h-4 w-4" />
                ) : (
                  <EyeIcon className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              data-testid="sheet-sync-save"
              onClick={handleSave}
              className="min-h-[44px] rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 active:scale-[0.98]"
            >
              บันทึกการตั้งค่า
            </button>
            <button
              type="button"
              data-testid="sheet-sync-pull"
              disabled={!isConfigured || isBusy}
              onClick={onPull}
              className="min-h-[44px] rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ดึงข้อมูลล่าสุด (Pull)
            </button>
            <button
              type="button"
              data-testid="sheet-sync-push"
              disabled={!isConfigured || isBusy}
              onClick={onPush}
              className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ส่งยอดขึ้น Sheet (Push)
            </button>
          </div>

          {statusMessage && (
            <p
              data-testid="sheet-sync-message"
              className={`break-words rounded-xl border px-3 py-2 text-xs ${
                status === 'error'
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                  : status === 'synced'
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                    : 'border-slate-700 bg-[#0B0F19] text-slate-300'
              }`}
            >
              {statusMessage}
            </p>
          )}

          <p className="text-[11px] leading-relaxed text-slate-500">
            URL และ Token ถูกเก็บเฉพาะใน <code className="text-slate-400">localStorage</code>{' '}
            ของเบราว์เซอร์เครื่องนี้เท่านั้น ไม่มีการฝังค่าลับไว้ในซอร์สโค้ด และใช้{' '}
            <code className="text-slate-400">POST text/plain;charset=utf-8</code>{' '}
            เพื่อให้รองรับ CORS บน iPad Safari
          </p>
        </div>
      )}
    </section>
  );
}
