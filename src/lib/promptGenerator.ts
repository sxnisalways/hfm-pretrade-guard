import { formatR } from './circuitBreaker';
import type { BlindPromptInput } from '../types/trading';

export const FORBIDDEN_BIAS_PHRASES: readonly string[] = [
  'อยาก buy',
  'อยาก sell',
  'จะ buy',
  'จะ sell',
  'เข้า buy',
  'เข้า sell',
  'ควร buy',
  'ควร sell',
  'หน้า buy',
  'หน้า sell',
  'ฝั่ง buy',
  'ฝั่ง sell',
  'buy now',
  'sell now',
  'ซื้อเลย',
  'ขายเลย',
  'มองขึ้น',
  'มองลง',
  'want to buy',
  'want to sell',
  'bullish bias',
  'bearish bias',
  'long bias',
  'short bias',
];

export function findBiasViolations(text: string): string[] {
  const normalized = text.toLowerCase();
  return FORBIDDEN_BIAS_PHRASES.filter((phrase) =>
    normalized.includes(phrase.toLowerCase())
  );
}

function fmtHud(value: string): string {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : 'ไม่ได้ระบุ';
}

export function generateBlindPrompt(input: BlindPromptInput): string {
  const {
    risk,
    veto,
    circuitBreaker,
    slDistance,
    tpDistance,
    spread,
    thbPerUsd,
    hud,
  } = input;

  const accountLabel =
    risk.accountMode === 'cent'
      ? `HFM Cent (${risk.equityThb.toFixed(2)} THB ≈ ${risk.equityUsd.toFixed(2)} USD ≈ ${(risk.equityUsc ?? 0).toFixed(2)} USC | Rate ${thbPerUsd.toFixed(2)})`
      : `HFM Demo Premium MT5 (${risk.equityUsd.toFixed(2)} USD ≈ ${risk.equityThb.toFixed(2)} THB | Rate ${thbPerUsd.toFixed(2)})`;

  const riskUnitLine =
    risk.accountMode === 'cent' && risk.riskUsc !== null
      ? `${risk.riskUsc.toFixed(2)} USC / $${risk.riskUsd.toFixed(4)} USD / ${risk.riskThb.toFixed(2)} THB (${risk.riskPercentActual.toFixed(2)}% ของพอร์ต)`
      : `$${risk.riskUsd.toFixed(2)} USD / ${risk.riskThb.toFixed(2)} THB (${risk.riskPercentActual.toFixed(2)}% ของพอร์ต)`;

  const lotNote = risk.lotFloorWarning
    ? `${risk.appliedLot.toFixed(2)} lot (เตือน: คำนวณได้ ${risk.recommendedLot.toFixed(2)} lot ต่ำกว่าขั้นต่ำ 0.01 — เสี่ยงจริงเกินเป้า ${risk.targetRiskPercent.toFixed(1)}%)`
    : `${risk.recommendedLot.toFixed(2)} lot (ปัดลงขั้นละ 0.01)`;

  const passedCount = veto.gates.filter((g) => g.passed).length;
  const failedList =
    veto.failedGates.length > 0
      ? veto.failedGates
          .map((g) => `  - [FAIL] ด่าน ${g.index}: ${g.failReason ?? g.title}`)
          .join('\n')
      : '  - ไม่มีด่านที่ไม่ผ่าน (5/5)';

  return [
    'บทบาท: ผู้ตรวจสอบความเสี่ยงเชิงปริมาณที่เป็นกลาง (Objective Pre-Trade Risk Auditor)',
    'กฎเหล็ก: ห้ามเอาใจผู้ใช้ (No Sycophancy) และไม่มีทิศทางอคติล่วงหน้าจากผู้ส่งคำสั่ง จงประเมินข้อมูลดิบอย่างตรงไปตรงมาและเอนเอียงไปทางป้องกันทุนเสมอ',
    '',
    '=== ข้อมูลพอร์ตและการคำนวณ (Auto-Injected) ===',
    `- ประเภทบัญชี: ${accountLabel}`,
    `- สินค้า (Symbol): ${risk.symbol}`,
    `- ความเสี่ยงเป้าหมาย: ${risk.targetRiskPercent.toFixed(1)}%`,
    `- ขนาด Lot: ${lotNote}`,
    `- ความเสี่ยงจริงต่อไม้: ${riskUnitLine}`,
    `- ระยะ SL: ${slDistance} ${risk.distanceUnitShort}`,
    `- ระยะ TP: ${tpDistance} ${risk.distanceUnitShort}`,
    `- ค่า Spread ปัจจุบัน: ${spread} ${risk.distanceUnitShort}`,
    `- อัตราส่วน Spread / SL: ${risk.spreadToSlPercent.toFixed(2)}% (เตือน > 5%, Veto > 10%)`,
    `- Nominal R:R: ${risk.nominalRR.toFixed(2)} (ขั้นต่ำ 1.50)`,
    `- Effective R:R (หัก Spread แล้ว): ${risk.effectiveRR.toFixed(2)}`,
    `- Breakeven Win Rate (หัก Spread): ${risk.breakevenWinRatePercent.toFixed(2)}%`,
    `- Circuit Breaker ปัจจุบัน: Daily ${formatR(circuitBreaker.dailyR)} / Weekly ${formatR(circuitBreaker.weeklyR)}`,
    `- ผลตรวจหน้างาน 5 ด่าน: ผ่าน ${passedCount}/5 (${veto.status})`,
    failedList,
    '',
    '=== ข้อมูลกราฟ / HUD (1H / 4H) ===',
    `- Close: ${fmtHud(hud.close)}`,
    `- EMA 21: ${fmtHud(hud.ema21)}`,
    `- EMA 100: ${fmtHud(hud.ema100)}`,
    `- RSI 14: ${fmtHud(hud.rsi14)}`,
    `- ATR 14: ${fmtHud(hud.atr14)}`,
    `- Swing High: ${fmtHud(hud.swingHigh)}`,
    `- Swing Low: ${fmtHud(hud.swingLow)}`,
    '',
    '=== โครงสร้างคำตอบบังคับ (ตอบเป็นภาษาไทย กระชับ ตรงประเด็น) ===',
    '1. Bear-First / Devil\'s Advocate: เริ่มจากเหตุผลที่ "ไม่ควรเข้าเทรด" หรือความเสี่ยงซ่อนเร้นของโครงสร้างราคานี้ก่อนเสมอ',
    '2. 3 Failure Modes: ระบุรูปแบบความล้มเหลวที่อาจทำให้แผนนี้โดน SL ได้อย่างน้อย 3 กรณีที่เป็นรูปธรรม',
    '3. Invalidation Level: ระบุระดับราคาหรือเงื่อนไขที่ทำให้สมมติฐานนี้หมดความชอบธรรมทันที',
    '4. Hard-Fail Veto Verification: ตรวจสอบทั้ง 5 ด่าน (1H Closed, No Red News ±30-60m, 4H/1H Trend Alignment, Spread/SL ≤ 10% & R:R ≥ 1.5, Circuit Breaker & USD Correlation) แล้วสรุปคำตัดสินสุดท้ายเป็นเพียง "PASS" หรือ "NO TRADE (VETO)" เท่านั้น พร้อมเหตุผลสั้น ๆ',
  ].join('\n');
}
