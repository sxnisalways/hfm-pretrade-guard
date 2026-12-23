import { useEffect, useMemo, useState } from 'react';
import { AccountControls } from './components/AccountControls';
import { BlindPromptCard } from './components/BlindPromptCard';
import { CircuitBreakerCard } from './components/CircuitBreakerCard';
import { RiskCalculatorCard } from './components/RiskCalculatorCard';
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
} from './lib/instruments';
import { generateBlindPrompt } from './lib/promptGenerator';
import { calculateRisk } from './lib/riskEngine';
import { evaluateVetoGates } from './lib/vetoEngine';
import type {
  AccountMode,
  CircuitBreakerState,
  HudNumbers,
  InstrumentId,
  ManualGateState,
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
  const [accountMode, setAccountMode] = useState<AccountMode>('cent');
  const [instrumentId, setInstrumentId] = useState<InstrumentId>('XAUUSD');
  const [balanceThb, setBalanceThb] = useState(String(DEFAULT_CENT_BALANCE_THB));
  const [balanceUsd, setBalanceUsd] = useState(String(DEFAULT_DEMO_BALANCE_USD));
  const [thbPerUsd, setThbPerUsd] = useState(String(DEFAULT_THB_PER_USD));
  const [riskPercent, setRiskPercent] = useState(DEFAULT_RISK_PERCENT);

  const [slDistance, setSlDistance] = useState(
    String(INSTRUMENTS.XAUUSD.defaultSl)
  );
  const [tpDistance, setTpDistance] = useState(
    String(INSTRUMENTS.XAUUSD.defaultTp)
  );
  const [spread, setSpread] = useState(
    String(INSTRUMENTS.XAUUSD.defaultSpread)
  );
  const [atrHelper, setAtrHelper] = useState('');

  const [manualGates, setManualGates] = useState<ManualGateState>(
    INITIAL_MANUAL_GATES
  );
  const [hud, setHud] = useState<HudNumbers>(INITIAL_HUD);
  const [circuitState, setCircuitState] = useState<CircuitBreakerState>(() =>
    loadCircuitBreaker()
  );

  useEffect(() => {
    saveCircuitBreaker(circuitState);
  }, [circuitState]);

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
    [risk, veto, circuitStatus, parsedSl, parsedTp, parsedSpread, parsedThbPerUsd, hud]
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
        <header className="mb-5 flex flex-wrap items-end justify-between gap-2">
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

          {/* Right Column: Veto Gates + Circuit Breaker + Blind Prompt */}
          <div className="min-w-0 space-y-4 lg:col-span-5">
            <VetoGatesCard
              veto={veto}
              manual={manualGates}
              onToggleManual={handleToggleManual}
            />

            <CircuitBreakerCard
              state={circuitState}
              status={circuitStatus}
              onAddR={(r) => setCircuitState((prev) => recordTradeR(prev, r))}
              onResetDay={() => setCircuitState((prev) => resetDay(prev))}
              onResetWeek={() => setCircuitState((prev) => resetWeek(prev))}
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
