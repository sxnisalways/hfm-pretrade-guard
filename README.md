# HFM Cent Pre-Trade Guard

เว็บแอปพลิเคชันภาษาไทยแบบ **Zero-Backend / Static PWA** (ออกแบบสำหรับ iPad & Mobile ก่อนเป็นหลัก) เพื่อช่วยคำนวณความเสี่ยง บังคับใช้วินัยผ่าน **5 ด่าน Hard-Fail Veto Engine** และสร้าง **Anti-Sycophancy Blind Prompt** สำหรับให้ Gemini ตรวจความเสี่ยงรอบสุดท้ายก่อนเปิดออเดอร์ด้วยตนเอง

- **Dual-Track Account Mode:** สลับระหว่าง `HFM Cent (300 THB)` (อัตราแลกเปลี่ยนแก้ไขได้ ค่าเริ่มต้น `34.12` THB/USD → `~8.79 USD` → `~879 USC`) และ `HFM Demo Premium MT5 ($1,000 USD)`
- **Deterministic Risk Engine (`src/lib/riskEngine.ts`):** คำนวณ Lot แบบปัดลงขั้นละ `0.01`, แจ้งเตือน **`0.01` Lot Floor Warning**, ความเสี่ยงจริง (`USC` / `USD` / `THB` / `%`), `Spread/SL`, `Nominal R:R`, `Effective R:R`, `Breakeven Win Rate`, และตัวช่วย `ATR 14 (1H)` (`SL = 1.5x`, `TP = 3.0x`)
- **Hard-Fail Veto Engine (`src/lib/vetoEngine.ts`):** บังคับผ่านครบทั้ง 5 ด่านก่อนขึ้นแบนเนอร์สีเขียว `PASSED — พร้อมส่งให้ Gemini ตรวจรอบสุดท้าย`
- **Circuit Breaker (`src/lib/circuitBreaker.ts`):** บันทึก Daily R / Weekly R ใน `localStorage` พร้อมแจ้งเตือนที่ `-2R` และสั่ง Veto อัตโนมัติที่ Daily `≤ -3R` หรือ Weekly `≤ -5R`
- **Blind Prompt Generator (`src/lib/promptGenerator.ts`):** สร้างข้อความที่เป็นกลาง 100% ปราศจากประโยคชี้นำทิศทาง พร้อม Fallback คัดลอกสำหรับ iPad Safari
- **URL Query Pre-Fill (`src/lib/urlParams.ts`):** รองรับการส่งพารามิเตอร์ผ่านลิงก์ เช่น `?mode=demo&symbol=XAUUSD&sl=18.95&tp=37.90&g1=1&g2=1&g3=1` พร้อมการตรวจสอบ/clamp ค่า (`risk` ∈ `[0.5, 5.0]`) และป้ายแจ้งเตือน `โหลดค่าจากลิงก์ Gemini แล้ว`
- **Google Sheets Apps Script 2-Way Sync (`src/lib/sheetSync.ts`):** เก็บ Web App URL และ Token ไว้ใน `localStorage` (`hfm_pretrade_guard_sync_config_v1`) เท่านั้น ใช้ `POST` header `text/plain;charset=utf-8` เพื่อรองรับ CORS บน iPad Safari และทำงานแบบออฟไลน์ได้ 100% หากไม่ได้ตั้งค่าหรือเครือข่ายขัดข้อง

## ข้อกำหนดสินค้าและสูตรคำนวณ

- **XAUUSDc / XAUUSD:** Cent `1.00 lot = 1 oz` (`0.01 = 1.0 USC / $1`), Demo `1.00 lot = 100 oz` (`0.01 = $1.00 / $1`), Spread เริ่มต้น `0.54` USD (min spec `0.32`)
- **EURUSDc / EURUSD:** Cent `1.00 lot = 1,000 EUR` (`0.01 = 0.1 USC / pip`), Demo `1.00 lot = 100,000 EUR` (`0.01 = $0.10 / pip`), Spread เริ่มต้น `1.74` pips (min spec `1.4`)
- `Recommended Lot = floor(RiskUnits / (SL_Distance × UnitPerLot) × 100 + 1e-9) / 100`
- `Spread-to-SL (s) = Spread / SL_Distance` (เตือนสีเหลือง `5% < s ≤ 10%`, Hard-Fail สีแดง `s > 10%`)
- `Nominal R:R (R_nom) = TP_Distance / SL_Distance`
- `Effective R:R (R_eff) = (R_nom - s) / (1 + s)`
- `Breakeven Win Rate (WR_BE) = (1 + s) / (1 + R_nom)`

## พารามิเตอร์ URL Query Pre-Fill

รองรับ: `mode` (`cent` | `demo`), `symbol` (`XAUUSD`/`XAUUSDc` | `EURUSD`/`EURUSDc`), `equity`, `fx`, `risk` (`0.5–5.0`), `atr`, `sl`, `tp`, `spread`, `g1`, `g2`, `g3`, `corr` (`1`/`true` | `0`/`false`), และ HUD (`close`, `ema21`, `ema100`, `rsi14`, `swingH`, `swingL`)

## คำสั่งพัฒนาและตรวจสอบ

```bash
npm install
npm run dev        # เปิด dev server
npx vitest run     # รัน unit tests
npx tsc --noEmit   # ตรวจ typecheck
npm run build      # สร้าง static bundle ใน dist/ (base: './')
```

## การDeploy ขึ้น GitHub Pages

โปรเจกต์มาพร้อม workflow `.github/workflows/deploy.yml` ซึ่งจะ build ด้วย Node 22 และอัปโหลด `./dist` ขึ้น GitHub Pages อัตโนมัติเมื่อ push ขึ้น branch `main` (เปิด Settings → Pages → Source: **GitHub Actions** ใน repository)
