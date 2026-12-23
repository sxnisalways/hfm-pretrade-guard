import { MIN_NOMINAL_RR, SPREAD_FAIL_RATIO } from './instruments';
import { formatR } from './circuitBreaker';
import type {
  VetoEvaluationInput,
  VetoEvaluationResult,
  VetoGateResult,
} from '../types/trading';

const EPS = 1e-9;

export const VETO_BANNER_PASSED =
  'PASSED — พร้อมส่งให้ Gemini ตรวจรอบสุดท้าย';
export const VETO_BANNER_VETOED = 'NO TRADE (VETOED)';

export function evaluateVetoGates(
  input: VetoEvaluationInput
): VetoEvaluationResult {
  const { manual, risk, circuitBreaker } = input;
  const warnings: string[] = [];

  if (risk.isValid && risk.lotFloorWarning) {
    warnings.push(
      `0.01 Lot Floor Warning: ล็อตขั้นต่ำ 0.01 มีความเสี่ยง ${risk.minLotRiskPercent.toFixed(2)}% เกินเป้า ${risk.targetRiskPercent.toFixed(1)}%`
    );
  }
  if (risk.isValid && risk.spreadStatus === 'warn') {
    warnings.push(
      `Spread/SL อยู่ในโซนเฝ้าระวัง (${risk.spreadToSlPercent.toFixed(2)}% — เกิน 5% แต่ยังไม่เกิน 10%)`
    );
  }
  if (circuitBreaker.isDailySoftWarning) {
    warnings.push(
      `Daily R อยู่ที่ ${formatR(circuitBreaker.dailyR)} (ระดับเตือน -2R — ลดความเสี่ยงหรือหยุดทบทวนก่อนเข้าไม้ถัดไป)`
    );
  }

  // Gate 1: 1H Candle Closed
  const gate1: VetoGateResult = {
    id: 'candle_closed',
    index: 1,
    title: 'แท่งเทียน 1H ปิดแล้ว (1H Candle Closed)',
    subtitle: 'ยืนยันสถานะ CLOSED — ห้ามเข้าตอนแท่งกำลังวิ่ง LIVE Forming',
    passed: manual.candleClosed1H,
    warning: false,
    warningText: null,
    failReason: manual.candleClosed1H
      ? null
      : 'แท่งเทียน 1H ยังไม่ปิด (ห้ามเข้าตอนแท่งกำลังวิ่ง LIVE Forming)',
    isAuto: false,
  };

  // Gate 2: No Red News
  const gate2: VetoGateResult = {
    id: 'no_red_news',
    index: 2,
    title: 'ไม่มีข่าวแดงสหรัฐฯ (±30–60 นาที)',
    subtitle: 'ปลอด CPI, Core PCE, NFP, FOMC, GDP, PPI หรือถ้อยแถลง Fed',
    passed: manual.noRedNews,
    warning: false,
    warningText: null,
    failReason: manual.noRedNews
      ? null
      : 'ยังไม่ได้ยืนยันว่าไม่มีข่าวแดง USD (±30–60 นาที: CPI/PCE/NFP/FOMC/GDP/PPI/Fed)',
    isAuto: false,
  };

  // Gate 3: 4H & 1H Trend Aligned
  const gate3: VetoGateResult = {
    id: 'trend_aligned',
    index: 3,
    title: 'เทรนด์ 4H & 1H สอดคล้องกัน (EMA 100/21)',
    subtitle: 'โครงสร้างราคาและเส้นค่าเฉลี่ยทั้ง 4H และ 1H ไปในทิศทางเดียวกัน',
    passed: manual.trendAligned4H1H,
    warning: false,
    warningText: null,
    failReason: manual.trendAligned4H1H
      ? null
      : 'โครงสร้างเทรนด์ 4H และ 1H (EMA 100/21) ยังไม่สอดคล้องกัน',
    isAuto: false,
  };

  // Gate 4: Cost & Payoff Pass (Auto-checked)
  const spreadPass =
    risk.isValid && risk.spreadToSlRatio <= SPREAD_FAIL_RATIO + EPS;
  const rrPass = risk.isValid && risk.nominalRR >= MIN_NOMINAL_RR - EPS;
  const gate4Passed = risk.isValid && spreadPass && rrPass;

  let gate4FailReason: string | null = null;
  if (!risk.isValid) {
    gate4FailReason =
      risk.validationError ?? 'ข้อมูลตัวเลขคำนวณความเสี่ยงไม่ถูกต้อง';
  } else if (!gate4Passed) {
    const parts: string[] = [];
    if (!spreadPass) {
      parts.push(
        `Spread/SL = ${risk.spreadToSlPercent.toFixed(2)}% (เกินเพดาน 10%)`
      );
    }
    if (!rrPass) {
      parts.push(
        `Nominal R:R = ${risk.nominalRR.toFixed(2)} (ต่ำกว่าขั้นต่ำ ${MIN_NOMINAL_RR.toFixed(1)})`
      );
    }
    gate4FailReason = `ต้นทุนหรือผลตอบแทนไม่ผ่านเกณฑ์: ${parts.join(' และ ')}`;
  }

  const gate4: VetoGateResult = {
    id: 'cost_payoff',
    index: 4,
    title: 'ต้นทุน & ผลตอบแทนผ่านเกณฑ์ (Cost & Payoff)',
    subtitle: 'ตรวจอัตโนมัติ: Spread/SL ≤ 10% และ Nominal R:R ≥ 1.5',
    passed: gate4Passed,
    warning: gate4Passed && risk.spreadStatus === 'warn',
    warningText:
      gate4Passed && risk.spreadStatus === 'warn'
        ? `เฝ้าระวัง: Spread/SL = ${risk.spreadToSlPercent.toFixed(2)}% (อยู่ระหว่าง 5%–10%)`
        : null,
    failReason: gate4FailReason,
    isAuto: true,
  };

  // Gate 5: Circuit Breaker & Correlation Clear (Auto + toggle)
  const gate5Issues: string[] = [];
  if (circuitBreaker.isDailyHardStop) {
    gate5Issues.push(
      `Daily R แตะจุดหยุดบังคับ (${formatR(circuitBreaker.dailyR)} ≤ -3R)`
    );
  }
  if (circuitBreaker.isWeeklyHardStop) {
    gate5Issues.push(
      `Weekly R แตะจุดหยุดบังคับ (${formatR(circuitBreaker.weeklyR)} ≤ -5R)`
    );
  }
  if (manual.hasCorrelatedUsdPosition) {
    gate5Issues.push('ยังมีออเดอร์สกุลเงินที่ผูกกับ USD เปิดค้างอยู่');
  }
  const gate5Passed = gate5Issues.length === 0;

  const gate5: VetoGateResult = {
    id: 'circuit_correlation',
    index: 5,
    title: 'Circuit Breaker & Correlation ปลอดภัย',
    subtitle:
      'ตรวจอัตโนมัติ Daily > -3R / Weekly > -5R และไม่มีไม้ USD ที่สัมพันธ์กันเปิดค้าง',
    passed: gate5Passed,
    warning: gate5Passed && circuitBreaker.isDailySoftWarning,
    warningText:
      gate5Passed && circuitBreaker.isDailySoftWarning
        ? `เฝ้าระวัง: Daily R = ${formatR(circuitBreaker.dailyR)} (แตะระดับเตือน -2R)`
        : null,
    failReason: gate5Passed ? null : gate5Issues.join(' และ '),
    isAuto: true,
  };

  const gates: VetoGateResult[] = [gate1, gate2, gate3, gate4, gate5];
  const failedGates = gates.filter((gate) => !gate.passed);
  const allPassed = failedGates.length === 0;

  return {
    allPassed,
    status: allPassed ? 'PASSED' : 'VETOED',
    bannerTitle: allPassed ? VETO_BANNER_PASSED : VETO_BANNER_VETOED,
    gates,
    failedGates,
    warnings,
  };
}
