import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccountControls } from './components/AccountControls';
import { BlindPromptCard } from './components/BlindPromptCard';
import { CircuitBreakerCard } from './components/CircuitBreakerCard';
import { LinkIcon, XIcon } from './components/Icons';
import { RiskCalculatorCard } from './components/RiskCalculatorCard';
import { SheetSyncCard } from './components/SheetSyncCard';
import { VetoBanner } from './components/VetoBanner';
import { VetoGatesCard } from './components/VetoGatesCard';
import {
  evaluateCircuitBreaker,
  loadCircuitBreaker,
  recordTradeR,
  resetDay,
  resetWeek,
  saveCircuitBreaker,
} from './lib/circuitBreaker';
import {
  DEFAULT_CENT_BALANCE_THB,
  DEFAULT_DEMO_BALANCE_USD,
  DEFAULT_RISK_PERCENT,
  DEFAULT_THB_PER_USD,
  INSTRUMENTS,
  MAX_RISK_PERCENT,
  MIN_RISK_PERCENT,
} from './lib/instruments';
import { generateBlindPrompt } from './lib/promptGenerator';
import { calculateRisk } from './lib/riskEngine';
import {
  isValidWebAppUrl,
  loadSyncConfig,
  pullFromSheet,
  pushCircuitBreakerToSheet,
  saveSyncConfig,
} from './lib/sheetSync';
import { parseUrlParams } from './lib/urlParams';
import { evaluateVetoGates } from './lib/vetoEngine';
import type {
  AccountMode,
  CircuitBreakerState,
  HudNumbers,
  InstrumentId,
  JournalSummary,
  ManualGateState,
  SheetSyncConfig,
  SheetSyncStatus,
  SyncSnapshot,
} from './types/trading';

const INITIAL_MANUAL_GATES: ManualGateState = {
  candleClosed1H: false,
  noRedNews: false,
  trendAligned4H1H: false,
  hasCorrelatedUsdPosition: false,
};

const INITIAL_HUD: HudNumbers = {
  close: '',
  ema21: '',
  ema100: '',
  rsi14: '',
  atr14: '',
  swingHigh: '',
  swingLow: '',
};

export default function App() {
  const initialPrefill = useMemo(() => parseUrlParams(), []);
  const initialInstrument: InstrumentId = initialPrefill.instrumentId ?? 'XAUUSD';
  const initialSpec = INSTRUMENTS[initialInstrument];
  const initialMode: AccountMode = initialPrefill.accountMode ?? 'cent';

  const [accountMode, setAccountMode] = useState<AccountMode>(initialMode);
  const [instrumentId, setInstrumentId] =
    useState<InstrumentId>(initialInstrument);
  const [balanceThb, setBalanceThb] = useState(
    initialMode === 'cent' && initialPrefill.equity !== undefined
      ? String(initialPrefill.equity)
      : String(DEFAULT_CENT_BALANCE_THB)
  );
  const [balanceUsd, setBalanceUsd] = useState(
    initialMode === 'demo' && initialPrefill.equity !== undefined
      ? String(initialPrefill.equity)
      : String(DEFAULT_DEMO_BALANCE_USD)
  );
  const [thbPerUsd, setThbPerUsd] = useState(
    initialPrefill.fx !== undefined
      ? String(initialPrefill.fx)
      : String(DEFAULT_THB_PER_USD)
  );
  const [riskPercent, setRiskPercent] = useState(
    initialPrefill.risk !== undefined
      ? initialPrefill.risk
      : DEFAULT_RISK_PERCENT
  );

  const [slDistance, setSlDistance] = useState(
    initialPrefill.sl !== undefined
      ? String(initialPrefill.sl)
      : String(initialSpec.defaultSl)
  );
  const [tpDistance, setTpDistance] = useState(
    initialPrefill.tp !== undefined
      ? String(initialPrefill.tp)
      : String(initialSpec.defaultTp)
  );
  const [spread, setSpread] = useState(
    initialPrefill.spread !== undefined
      ? String(initialPrefill.spread)
      : String(initialSpec.defaultSpread)
  );
  const [atrHelper, setAtrHelper] = useState(
    initialPrefill.atr !== undefined ? String(initialPrefill.atr) : ''
  );

  const [manualGates, setManualGates] = useState<ManualGateState>(() => ({
    candleClosed1H: initialPrefill.g1 ?? INITIAL_MANUAL_GATES.candleClosed1H,
    noRedNews: initialPrefill.g2 ?? INITIAL_MANUAL_GATES.noRedNews,
    trendAligned4H1H:
      initialPrefill.g3 ?? INITIAL_MANUAL_GATES.trendAligned4H1H,
    hasCorrelatedUsdPosition:
      initialPrefill.corr ?? INITIAL_MANUAL_GATES.hasCorrelatedUsdPosition,
  }));
  const [hud, setHud] = useState<HudNumbers>(() => ({
    ...INITIAL_HUD,
    ...initialPrefill.hud,
  }));
  const [showPrefillBadge, setShowPrefillBadge] = useState(
    initialPrefill.hasAnyParam
  );

  const [circuitState, setCircuitState] = useState<CircuitBreakerState>(() =>
    loadCircuitBreaker()
  );

  const [syncConfig, setSyncConfig] = useState<SheetSyncConfig>(() =>
    loadSyncConfig()
  );
  const [syncStatus, setSyncStatus] = useState<SheetSyncStatus>('idle');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [journalSummary, setJournalSummary] = useState<JournalSummary | null>(
    null
  );

  const didAutoPullRef = useRef(false);
  const circuitStateRef = useRef(circuitState);

  useEffect(() => {
    circuitStateRef.current = circuitState;
    saveCircuitBreaker(circuitState);
  }, [circuitState]);

  const applySnapshot = useCallback((snapshot: SyncSnapshot) => {
    const nextMode = snapshot.accountMode;
    if (nextMode) {
      setAccountMode(nextMode);
    }
    if (snapshot.instrumentId) {
      setInstrumentId(snapshot.instrumentId);
    }
    if (snapshot.equity !== undefined) {
      const targetMode = nextMode ?? accountMode;
      if (targetMode === 'cent') {
        setBalanceThb(String(snapshot.equity));
      } else {
        setBalanceUsd(String(snapshot.equity));
      }
    }
    if (snapshot.fx !== undefined) {
      setThbPerUsd(String(snapshot.fx));
    }
    if (snapshot.risk !== undefined) {
      const clamped = Math.min(
        MAX_RISK_PERCENT,
        Math.max(MIN_RISK_PERCENT, Math.round(snapshot.risk * 10) / 10)
      );
      setRiskPercent(clamped);
    }
    if (snapshot.sl !== undefined) {
      setSlDistance(String(snapshot.sl));
    }
    if (snapshot.tp !== undefined) {
      setTpDistance(String(snapshot.tp));
    }
    if (snapshot.spread !== undefined) {
      setSpread(String(snapshot.spread));
    }
    if (snapshot.atr !== undefined) {
      setAtrHelper(String(snapshot.atr));
    }
    if (snapshot.hud) {
      setHud((prev) => ({
        ...prev,
        ...snapshot.hud,
        ...(snapshot.atr !== undefined ? { atr14: String(snapshot.atr) } : {}),
      }));
    } else if (snapshot.atr !== undefined) {
      setHud((prev) => ({ ...prev, atr14: String(snapshot.atr) }));
    }
  }, [accountMode]);

  const handlePullFromSheet = useCallback(
    async (
      targetConfig: SheetSyncConfig = syncConfig,
      allowSnapshotOverride = true
    ) => {
      if (!isValidWebAppUrl(targetConfig.webAppUrl)) {
        setSyncStatus('error');
        setSyncMessage('กรุณากรอกและบันทึก URL ของ Apps Script ก่อนดึงข้อมูล');
        return;
      }
      setSyncStatus('pulling');
      setSyncMessage('กำลังดึงข้อมูลล่าสุดจาก Google Sheet...');
      const res = await pullFromSheet(targetConfig);
      if (!res.ok) {
        setSyncStatus('error');
        setSyncMessage(
          res.error ?? 'ดึงข้อมูลไม่สำเร็จ — ทำงานต่อด้วยข้อมูลในเครื่อง'
        );
        return;
      }
      if (res.circuitBreaker) {
        circuitStateRef.current = res.circuitBreaker;
        setCircuitState(res.circuitBreaker);
      }
      if (res.journalSummary) {
        setJournalSummary(res.journalSummary);
      }
      if (res.latestSnapshot && allowSnapshotOverride) {
        applySnapshot(res.latestSnapshot);
      }
      setSyncStatus('synced');
      setLastSyncedAt(res.updatedAt ?? new Date().toISOString());
      setSyncMessage(
        allowSnapshotOverride || !res.latestSnapshot
          ? 'ดึงข้อมูลจาก Google Sheet เรียบร้อยแล้ว'
          : 'ดึงยอด Circuit Breaker แล้ว (คงค่าพารามิเตอร์จากลิงก์ URL ไว้)'
      );
    },
    [syncConfig, applySnapshot]
  );

  const handlePushToSheet = useCallback(
    async (
      nextCircuit: CircuitBreakerState = circuitState,
      targetConfig: SheetSyncConfig = syncConfig
    ) => {
      if (!isValidWebAppUrl(targetConfig.webAppUrl)) {
        return;
      }
      setSyncStatus('pushing');
      setSyncMessage('กำลังส่งยอด Circuit Breaker ขึ้น Google Sheet...');
      const res = await pushCircuitBreakerToSheet(targetConfig, nextCircuit);
      if (!res.ok) {
        setSyncStatus('error');
        setSyncMessage(
          res.error ?? 'ส่งข้อมูลไม่สำเร็จ — บันทึกไว้ในเครื่องเรียบร้อยแล้ว'
        );
        return;
      }
      setSyncStatus('synced');
      setLastSyncedAt(res.updatedAt ?? new Date().toISOString());
      setSyncMessage('ส่งยอด Circuit Breaker ขึ้น Google Sheet เรียบร้อยแล้ว');
    },
    [circuitState, syncConfig]
  );

  useEffect(() => {
    if (didAutoPullRef.current) return;
    didAutoPullRef.current = true;
    if (isValidWebAppUrl(syncConfig.webAppUrl)) {
      void handlePullFromSheet(
        syncConfig,
        !initialPrefill.overridesSnapshotFields
      );
    }
  }, [syncConfig, initialPrefill.overridesSnapshotFields, handlePullFromSheet]);

  const handleSaveSyncConfig = (nextConfig: SheetSyncConfig) => {
    saveSyncConfig(nextConfig);
    setSyncConfig(nextConfig);
    if (!nextConfig.webAppUrl) {
      setSyncStatus('idle');
      setSyncMessage('ล้างการตั้งค่าซิงก์แล้ว — ใช้งานโหมดออฟไลน์ในเครื่อง');
      return;
    }
    if (!isValidWebAppUrl(nextConfig.webAppUrl)) {
      setSyncStatus('error');
      setSyncMessage('URL ไม่ถูกต้อง (ต้องขึ้นต้นด้วย https://)');
      return;
    }
    setSyncStatus('idle');
    setSyncMessage('บันทึกการตั้งค่าลง localStorage ของเครื่องนี้แล้ว');
  };

  const updateCircuitAndSync = (
    updater: (prev: CircuitBreakerState) => CircuitBreakerState
  ) => {
    const next = updater(circuitStateRef.current);
    circuitStateRef.current = next;
    setCircuitState(next);
    if (isValidWebAppUrl(syncConfig.webAppUrl)) {
      void handlePushToSheet(next, syncConfig);
    }
  };

  const parsedBalanceThb = Number(balanceThb);
  const parsedBalanceUsd = Number(balanceUsd);
  const parsedThbPerUsd = Number(thbPerUsd);
  const parsedSl = Number(slDistance);
  const parsedTp = Number(tpDistance);
  const parsedSpread = Number(spread);

  const risk = useMemo(
    () =>
      calculateRisk({
        accountMode,
        instrumentId,
        balanceThb: parsedBalanceThb,
        balanceUsd: parsedBalanceUsd,
        thbPerUsd: parsedThbPerUsd,
        riskPercent,
        slDistance: parsedSl,
        tpDistance: parsedTp,
        spread: parsedSpread,
      }),
    [
      accountMode,
      instrumentId,
      parsedBalanceThb,
      parsedBalanceUsd,
      parsedThbPerUsd,
      riskPercent,
      parsedSl,
      parsedTp,
      parsedSpread,
    ]
  );

  const circuitStatus = useMemo(
    () => evaluateCircuitBreaker(circuitState),
    [circuitState]
  );

  const veto = useMemo(
    () =>
      evaluateVetoGates({
        manual: manualGates,
        risk,
        circuitBreaker: circuitStatus,
      }),
    [manualGates, risk, circuitStatus]
  );

  const promptText = useMemo(
    () =>
      generateBlindPrompt({
        risk,
        veto,
        circuitBreaker: circuitStatus,
        slDistance: Number.isFinite(parsedSl) ? parsedSl : 0,
        tpDistance: Number.isFinite(parsedTp) ? parsedTp : 0,
        spread: Number.isFinite(parsedSpread) ? parsedSpread : 0,
        thbPerUsd: Number.isFinite(parsedThbPerUsd)
          ? parsedThbPerUsd
          : DEFAULT_THB_PER_USD,
        hud,
      }),
    [
      risk,
      veto,
      circuitStatus,
      parsedSl,
      parsedTp,
      parsedSpread,
      parsedThbPerUsd,
      hud,
    ]
  );

  const handleInstrumentChange = (nextId: InstrumentId) => {
    const spec = INSTRUMENTS[nextId];
    setInstrumentId(nextId);
    setSlDistance(String(spec.defaultSl));
    setTpDistance(String(spec.defaultTp));
    setSpread(String(spec.defaultSpread));
    setAtrHelper('');
  };

  const handleAtrChange = (value: string) => {
    setAtrHelper(value);
    setHud((prev) => ({ ...prev, atr14: value }));
  };

  const handleApplyAtr = (sl: number, tp: number) => {
    setSlDistance(String(sl));
    setTpDistance(String(tp));
  };

  const handleResetDefaults = () => {
    const spec = INSTRUMENTS[instrumentId];
    setBalanceThb(String(DEFAULT_CENT_BALANCE_THB));
    setBalanceUsd(String(DEFAULT_DEMO_BALANCE_USD));
    setThbPerUsd(String(DEFAULT_THB_PER_USD));
    setRiskPercent(DEFAULT_RISK_PERCENT);
    setSlDistance(String(spec.defaultSl));
    setTpDistance(String(spec.defaultTp));
    setSpread(String(spec.defaultSpread));
    setAtrHelper('');
  };

  const handleToggleManual = (key: keyof ManualGateState) => {
    setManualGates((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleHudChange = (key: keyof HudNumbers, value: string) => {
    setHud((prev) => ({ ...prev, [key]: value }));
    if (key === 'atr14') {
      setAtrHelper(value);
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#0B0F19] text-slate-100">
      <VetoBanner veto={veto} />

      <main className="mx-auto max-w-6xl px-4 py-5 safe-bottom">
        <header className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              HFM Cent Pre-Trade Guard
            </div>
            <p className="mt-0.5 text-sm text-slate-400">
              เครื่องมือคุมวินัยความเสี่ยงแบบ Zero-Backend สำหรับ HFM Cent (300 THB) &amp; Demo Premium MT5 ($1,000)
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 font-mono text-xs text-slate-400">
            Deterministic Math • Manual Veto Only
          </div>
        </header>

        {showPrefillBadge && (
          <div
            data-testid="url-prefill-badge"
            className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3.5 py-2 text-xs font-medium text-sky-200"
          >
            <div className="flex min-w-0 items-center gap-2">
              <LinkIcon className="h-4 w-4 shrink-0 text-sky-300" />
              <span className="break-words">โหลดค่าจากลิงก์ Gemini แล้ว</span>
            </div>
            <button
              type="button"
              aria-label="ปิดการแจ้งเตือนโหลดค่าจากลิงก์"
              onClick={() => setShowPrefillBadge(false)}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-sky-200 transition hover:bg-sky-500/20 hover:text-white"
            >
              <XIcon className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left Column: Account + Calculator */}
          <div className="min-w-0 space-y-4 lg:col-span-7">
            <AccountControls
              accountMode={accountMode}
              balanceThb={balanceThb}
              balanceUsd={balanceUsd}
              thbPerUsd={thbPerUsd}
              riskPercent={riskPercent}
              computedEquityThb={risk.equityThb}
              computedEquityUsd={risk.equityUsd}
              computedEquityUsc={risk.equityUsc}
              onAccountModeChange={setAccountMode}
              onBalanceThbChange={setBalanceThb}
              onBalanceUsdChange={setBalanceUsd}
              onThbPerUsdChange={setThbPerUsd}
              onRiskPercentChange={setRiskPercent}
              onResetDefaults={handleResetDefaults}
            />

            <RiskCalculatorCard
              accountMode={accountMode}
              instrumentId={instrumentId}
              slDistance={slDistance}
              tpDistance={tpDistance}
              spread={spread}
              atr14={atrHelper}
              risk={risk}
              onInstrumentChange={handleInstrumentChange}
              onSlChange={setSlDistance}
              onTpChange={setTpDistance}
              onSpreadChange={setSpread}
              onAtrChange={handleAtrChange}
              onApplyAtr={handleApplyAtr}
            />
          </div>

          {/* Right Column: Veto Gates + Circuit Breaker + Sheet Sync + Blind Prompt */}
          <div className="min-w-0 space-y-4 lg:col-span-5">
            <VetoGatesCard
              veto={veto}
              manual={manualGates}
              onToggleManual={handleToggleManual}
            />

            <CircuitBreakerCard
              state={circuitState}
              status={circuitStatus}
              onAddR={(r) => updateCircuitAndSync((prev) => recordTradeR(prev, r))}
              onResetDay={() => updateCircuitAndSync((prev) => resetDay(prev))}
              onResetWeek={() => updateCircuitAndSync((prev) => resetWeek(prev))}
            />

            <SheetSyncCard
              config={syncConfig}
              status={syncStatus}
              statusMessage={syncMessage}
              lastSyncedAt={lastSyncedAt}
              journalSummary={journalSummary}
              onSaveConfig={handleSaveSyncConfig}
              onPull={() => void handlePullFromSheet(syncConfig, true)}
              onPush={() => void handlePushToSheet(circuitState, syncConfig)}
            />

            <BlindPromptCard
              hud={hud}
              promptText={promptText}
              onHudChange={handleHudChange}
            />
          </div>
        </div>

        <footer className="mt-8 border-t border-slate-800/80 pt-4 text-center text-xs text-slate-500">
          HFM Cent Pre-Trade Guard • ไม่มี Backend, ไม่มี API โบรกเกอร์, ไม่ออกคำสั่งซื้อขายอัตโนมัติ — ข้อมูลบันทึกเฉพาะในเครื่องของคุณ
        </footer>
      </main>
    </div>
  );
}

