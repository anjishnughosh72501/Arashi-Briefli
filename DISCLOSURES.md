# Disclosures

This file lists every library, template, dataset, AI model, and AI coding tool used in BriefReady, updated in the same commit that adds it.

## Libraries & Frameworks

- **React** (`react`, `react-dom` ^19.0.0) — UI library (MIT)
- **Vite** (`vite` ^6.2.1, `@vitejs/plugin-react` ^4.3.4) — Build tool and dev server (MIT)
- **TypeScript** (`typescript` ^5.8.2) — Static type checking (Apache-2.0)
- **Vitest** (`vitest` ^3.0.8) — Unit test runner (MIT)
- **Playwright** (`@playwright/test`) — End-to-end browser testing (Apache-2.0)
- **ESLint** (`eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`) — Linting (MIT)
- **Prettier** (`prettier` ^3.5.3) — Code formatting (MIT)

## Templates & Design Systems

- None. All CSS tokens and Neo-Brutalist components are authored in-repo.

## Datasets & Fixtures

- `tests/fixtures/requests.json` — 20 synthetic, anonymised project requests drafted in-repo for deterministic evaluation of extractors, vague-term detection, decision checklist coverage, and the evidence invariant.

## AI Models & Runtime AI

- **Optional AI Assist (`/api/analyse`):** Off by default. When configured by the user/deployer via `ANTHROPIC_API_KEY` and `AI_MODEL` environment variables, calls the Anthropic Messages API (`https://api.anthropic.com/v1/messages`) and passes all returned candidates through `verifyEvidence`. No model or API key is hardcoded, and the app is 100% functional without it.

## AI Coding Tools

- **Antigravity** (AI coding assistant) — Used during the official build window to scaffold, implement, and test under human review.
