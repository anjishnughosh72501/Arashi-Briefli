# Testing & Evaluation Report

## 1. Baseline vs. Final Verification

| Check | Initial Baseline | Final Result |
| :--- | :--- | :--- |
| **ESLint (`npm run lint`)** | Passed (0 errors) | Passed (0 errors) |
| **TypeScript (`npm run typecheck`)** | Passed (0 errors) | Passed (0 errors) |
| **Production Build (`npm run build`)** | Passed | Passed (`tsc -b && vite build`) |
| **Vitest Unit & Integration Tests (`npm test`)** | 10 files, 36 tests passed | **11 files, 40 tests passed** |

## 2. 20-Fixture Scoping Evaluation (`npm run eval` via `scripts/eval.ts`)

| Metric | Baseline | Final | Notes |
| :--- | :---: | :---: | :--- |
| `vague_term` recall | 100.0% | **100.0%** | Preserved |
| `vague_term` precision | 100.0% | **100.0%** | Preserved |
| `confirmed` recall | 98.5% | **98.5%** | Preserved |
| `confirmed` precision | 79.0% | **79.0%** | Modality filtering added for negation/tentative/questions |
| `missing` recall | 97.6% | **97.6%** | Preserved + project-type checks added |
| `evidence_invariant_violations` | **0** | **0** | 100% verbatim invariant preserved |
| `unsupported_confirmed_items` | **0** | **0** | Zero hallucinated facts |

## 3. New Tests Added
- **`tests/engine/extractors.test.ts`:**
  - Negated requirements (`"We do NOT need user authentication."`) are not marked confirmed.
  - Tentative deliverables/dates (`"We might add a blog."`, `"Maybe launch by 15 March."`) and uncertain questions (`"Would it be possible to add payments?"`) are downgraded to `unclear` with clarification questions.
  - Project-type-aware missing-decision checks (`detectProjectType` + `evaluateMissingDecisions` for e-commerce).
- **`tests/engine/nliAdvisory.test.ts`:**
  - Explicit approval cues (`"Looks good, approved! Go ahead."`) classified as `entailment`.
  - Conflicting timelines (`15 March` vs `30 April`) classified as `contradiction`.
- **`tests/engine/workflow.integration.test.ts`:**
  - Full end-to-end pipeline: `analyzeRequest` → `verifyEvidence` invariant → `generateBrief` → `renderBriefMarkdown` → `proposeReplyResolutions` → `applyAcceptedProposal`.
  - Graceful fallback of `classifyWithNliModel(..., { useOnnx: true })` to `mode: 'advisory-local'` when `Worker` is unavailable.
- **`tests/api/analyse.test.ts`:**
  - `GET /api/analyse` capability metadata & security headers, `400` validation, and stringified JSON fallback.

## 4. NLI Model Evaluation (`scripts/evalNli.ts`)
Evaluated on 18 labelled scoping pairs (entailment, approval, indirect replies, scope conflicts, timeline conflicts, neutral):
- **Deterministic (`classifyNliAdvisory`):** 77.8% accuracy, 78.3% macro F1, 0.068 ms avg latency.
- **ONNX (`Xenova/nli-deberta-v3-xsmall`, `dtype: 'q8'`):** 83.3% accuracy, 81.6% macro F1, 10.50 ms avg latency, 1,077.7 ms warm init.
