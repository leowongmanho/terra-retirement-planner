# TERRA Retirement Planner — Report v2 (2026-12-29)

Status: development/draft review, not production.

## Changes
- Step 6: prominent current-plan first-shortfall retirement year, projected liquid assets, and cumulative unmet expenses. Actual per-year funding timeline with overlapping withdrawals, actual count of usage years and first-use order. Original controls/detail retained under expandable panel.
- Step 8: three selectable report pages (current situation; combined current and new solution; detailed annual cash flows/review) with full print/PDF layout; existing Step 7 accumulation solutions kept.
- Optional self-made pension scenario: manual verified illustration premium/guaranteed/illustrated total HKD equivalent; policy assumed issued at retirement; 0/5-year deferral; non-guaranteed increment from policy year 8. Deduct premium from retirement cash only, validate available cash; new reverse mortgage loan cash flow start/term, prevent duplicate with existing reverse mortgage. Stress-test no new non-guaranteed income; when government support exists also compare no support + no new non-guaranteed income.
- Four anonymized user-provided December 2026 self-made pension educational cases. No personal illustration PDF, internal sales document, or automatic product rates included. Monthly cash-only reference: 1.9M / 20k = 103 full months; 3M / 33k = 98 full months (first insufficient month 104 and 99), with 2% nominal annual interest / 12 and end-of-month withdrawal.
- Fixed-income surplus is carried to cash at year end (no interest on that year's surplus). Number of actual withdrawal years no longer inferred from first-to-last span. Already-retired users may set current age equal to retirement age. Legacy case restoration resets new fields if absent.

## Calculation boundaries
Annual model, not monthly precision for client projections. Asset availability, expenses, returns, government support, and formal illustration values are user assumptions. No dynamic means-test or ongoing benefit eligibility; no insurer quote generation, surrender/death values, mortgage interest/fees or residual property equity. Step 7 contributions assumed new funds distinct from existing asset balances. Existing retirement and business rules preserved except explicit corrections above. No client-specific personal data embedded.

## Validation
- `node --check script.js`: passed.
- `node tests/retirement-report-v2.test.cjs`: passed in local harness, covering four cash-only cases, annual asset reconciliation, MPF-access timing, overlap, actual usage periods, premium deduction, guarantee and projected income phases, delayed start, duplicate mortgage validation, surplus retention, new funding and report renderer.
- Full browser navigation, responsive layout, accessibility and PDF print output remain pending: runtime browser binary was unavailable. Do not merge or treat as client-ready before UI and report review.
