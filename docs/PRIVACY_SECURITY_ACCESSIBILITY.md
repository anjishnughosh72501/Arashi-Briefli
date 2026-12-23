# Privacy, Security & Accessibility Note

## Privacy & Data Handling
- **Local-First by Default:** Project drafts, analysis results, briefs, and replies stay in the browser (`localStorage` under `briefli_demo_project_v1`).
- **Delete My Data:** Users can clear all stored project data and theme preferences at any time via the **Delete my data** button in the workspace header.
- **Optional AI Assist (`/api/analyse`):** Off by default. When explicitly enabled by the user, an AI consent notice names the provider (**Google Gemini**, with **Anthropic** fallback if configured) and warns against sending sensitive personal data. Request text is never logged on the server.

## Security Controls
- **HTTP Security Headers (`netlify.toml`):** Sets `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
- **API Hardening (`api/analyse.ts`):**
  - Sends Gemini API keys via `x-goog-api-key` header (not URL query strings).
  - Enforces origin allowlisting, 16 KB body size limit, 1–8,000 char text limit, per-minute (10 req/min) and daily (100 req/day) IP rate limits, 12s timeout with 1 retry, and a circuit breaker.
  - `GET /api/analyse` exposes only `{ ok, configured }` without revealing provider or model details.
  - Treats all client text and model output as untrusted: AI output must pass `verifyEvidence` exact-substring verification and `classifySentencePolarity` checks before entering the workspace.

## Accessibility (WCAG 2.2 AA)
- **Keyboard & Focus:** Skip-to-content link, roving/accessible tabs, dialog focus management with `Escape` close, and full keyboard operation across relabel/edit/delete/checklist/question controls.
- **Responsive & Theme:** Supports `360px`+ mobile viewports, `prefers-color-scheme: dark` system dark mode detection (overridable via header toggle), `prefers-reduced-motion`, and a dedicated print stylesheet (`no-print` hiding chrome).
- **Screen Readers:** Live status announcements (`aria-live="polite"`), semantic headings, and explicit `aria-label` attributes on interactive controls.
