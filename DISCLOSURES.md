# Disclosures

This file lists every library, template, dataset, AI model, and AI coding tool used in Briefli, updated in the same commit that adds it.

## Libraries & Frameworks

- **React** (`react`, `react-dom` ^19.0.0) — UI library (MIT)
- **Vite** (`vite` ^6.2.1, `@vitejs/plugin-react` ^4.3.4) — Build tool and dev server (MIT)
- **TypeScript** (`typescript` ^5.8.2) — Static type checking (Apache-2.0)
- **Transformers.js** (`@huggingface/transformers` ^4.3.2) — Optional client-side ONNX NLI inference in a Web Worker (Apache-2.0)
- **Supabase JS** (`@supabase/supabase-js` ^2.121.0) — Optional Postgres/Auth backend client (MIT)
- **Vitest** (`vitest` ^3.0.8) — Unit test runner (MIT)
- **Playwright** (`@playwright/test`) — End-to-end browser testing (Apache-2.0)
- **ESLint** (`eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`) — Linting (MIT)
- **Prettier** (`prettier` ^3.5.3) — Code formatting (MIT)
- **Self-hosted Fonts** (`@fontsource/schibsted-grotesk` ^5.3.1, `@fontsource/source-sans-3` ^5.3.2) — Self-hosted heading and body fonts bundled offline (OFL-1.1 / MIT)

## Templates & Design Systems

- None. All CSS tokens and UI components are authored in-repo using self-hosted Schibsted Grotesk, Source Sans 3, and system monospace for verbatim quotes.

## Datasets & Fixtures

- `tests/fixtures/requests.json` — 20 synthetic, anonymised project requests drafted in-repo for deterministic evaluation of extractors, vague-term detection, decision checklist coverage, and the evidence invariant.
- `src/demo/scenarios.ts` — 3 synthetic demo scenarios (`website-redesign`, `ecommerce-store`, `mobile-app`) with seeded client reply fixtures (`complete`, `partial`, `changeRequest`) and simulated feedback fixtures (`DEMO SIMULATION`), drafted in-repo.

## AI Models, Heuristics & Reused Code

- **Rule-Based Feedback Heuristic (`src/engine/nliAdvisory.ts`, `rule-based-heuristic`):** Synchronous, zero-network regex and lexical-overlap check (not an ML model). Its 3-class output structure (`entailment` / `neutral` / `contradiction`) was adapted from [Custodia](https://github.com/anjishnughosh72501/Custodia) (Apache-2.0), while deterministic extraction rules remain authoritative.
- **Optional Browser ONNX NLI (`src/engine/nliModel.ts`, `src/workers/nliWorker.ts`):** When explicitly enabled by the user, runs quantized `Xenova/nli-deberta-v3-xsmall` (`dtype: 'q8'`) via `@huggingface/transformers` inside a dedicated Web Worker. Note: model weights are downloaded from Hugging Face on first use (not zero-network on first load).
- **Optional AI Assist (`api/analyse.ts`, `netlify/functions/analyse.ts`):** Off by default. Provider/circuit-breaker pattern adapted from [Custodia](https://github.com/anjishnughosh72501/Custodia) (Apache-2.0):
  - **Primary Provider:** Google AI Studio / Gemini API (`https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`), defaulting to `gemini-3.8-flash` when `GEMINI_API_KEY` is configured (or `AI_MODEL` override).
  - **Fallback Provider:** Anthropic Messages API (`https://api.anthropic.com/v1/messages`) when `ANTHROPIC_API_KEY` and `AI_MODEL` are configured (note: currently only runs when `GEMINI_API_KEY` is unset).
  - **Guardrails:** Per-request random `<<<boundary>>>` untrusted-data isolation, 12-second timeout, in-memory SHA-256 response cache, circuit breaker (3 failures -> 60s cooldown), per-IP rate limiting (10 req/min), and strict `verifyEvidence` verbatim substring validation. No model or API key is hardcoded, and the app is 100% functional locally without it.

## AI Coding Tools

- **Antigravity** (AI coding assistant) — Used during the build to scaffold, implement, refactor, and test under human review.
