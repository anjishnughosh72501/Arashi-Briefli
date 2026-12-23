# Testing & Evaluation Report

## 1. Automated Verification Summary

| Check | Result | Notes |
| :--- | :--- | :--- |
| **ESLint (`npm run lint`)** | Passed | 0 errors |
| **TypeScript (`npm run typecheck`)** | Passed | `tsc --noEmit` (0 errors) |
| **Production Build (`npm run build`)** | Passed | `tsc -b && vite build` |
| **Vitest Unit & Integration Tests (`npm test`)** | Passed | **14 files, 72 tests passed** (includes `tests/audit/repro.test.ts` with 15 regression tests) |
| **Playwright E2E (`npm run test:e2e`)** | Passed | **7 E2E tests passed** against production preview |

## 2. Fixture & Adversarial Evaluation (`npm run eval` via `scripts/eval.ts`)

### Baseline Scoping Set (`tests/fixtures/requests.json`, 20 fixtures)
- `vague_term` recall: **100.0%**, precision: **100.0%**
- `confirmed` recall: **87.7%**, precision: **70.4%**
- `missing` recall: **97.6%**
- `evidence_invariant_violations`: **0**
- `unsupported_confirmed_items`: **0**

### Adversarial Set (`tests/fixtures/adversarial.json`, 85 fixtures)
Covers negated features/deliverables, tentative/hedged statements, interrogative sentences, background/past-tense mentions, Indian English & INR/lakh/ordinal dates, `$5k`/`$3.5k` amounts, double negatives, and prompt-injection strings:
- `confirmed` recall: **100.0%**, precision: **100.0%**
- `false_confirmed_on_adversarial`: **0** (CI/eval fails with exit code 1 on any false Confirmed)

## 3. User Testing (Placeholder)

> **[PLACEHOLDER — Record real user testing sessions here]**
> - Sessions completed: `0 / 5`
> - Observed task time, mislabels, and feedback: `Pending real user sessions`
