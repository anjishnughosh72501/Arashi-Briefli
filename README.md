# Briefli

**From vague requests to clear agreements.**

Briefli helps freelancers turn incomplete client project requests into structured, evidence-backed project briefs, prioritised clarification questions, and send-ready project packs—without ever presenting an assumption as a fact.

Every **Confirmed** or **Unclear** item carries a verbatim substring quote with exact start/end offsets into the original request or client reply (`source.slice(start, end) === evidence.text`). Everything unsettled is marked **Missing** (`evidence === null`) and turned into a prioritised `P1`/`P2`/`P3` client question. Unconfirmed brief fields read `To be confirmed`.

## How to Install and Run

### Prerequisites

- Node.js 20+ (tested on Node 24) and npm

### Local Development

```bash
npm install
npm run dev
```

No account, API key, database, or network connection is required after load.

### Testing & Verification

```bash
npm run check      # Runs ESLint, TypeScript, Vitest unit tests, and 20-fixture eval
npm run build      # Production build (dist/)
npm run test:e2e   # Playwright end-to-end tests (requires Playwright browsers)
```

## Demo Login & Workflows

Briefli provides a **demo role selector** at `/demo` (no real authentication, passwords, or server sessions). Both roles operate on the same locally persisted `DemoProject` in `localStorage`:

1. **Landing Page (`/`)**: Overview, live evidence-verified preview, workflow stages, and benefits.
2. **Demo Role Selector (`/demo`)**: Choose **Continue as Freelancer** (`/demo/freelancer`) or **Continue as Client** (`/demo/client`). Switching roles never resets the project automatically.
3. **Freelancer Workflow (`/demo/freelancer`)**:
   - Select one of three seeded scenarios (`Website redesign`, `Ecommerce project`, `Mobile application`) or paste any request (up to 8,000 characters).
   - Analyse the request with the deterministic local engine.
   - Inspect **Confirmed**, **Unclear**, and **Missing** items; click any quoted item to highlight its exact span in the original request.
   - Edit the 7-section brief and deliverables checklist (`To be confirmed` preserved for unsettled fields).
   - Preview and publish prioritised client questions to the Client Portal.
   - Review incoming client replies (`Inspect & match resolutions`) and manually **Accept** or **Reject** proposed updates.
   - Run **Briefli Quality Review** (`Run review`) for automated drafting QA.
   - Track weighted **Quote Readiness** (`P1=3, P2=2, P3=1`; `Ready to quote` gated on all `P1` settled).
   - Open the **Send-Ready Project Pack** to copy Markdown, copy plain text, or Print / Save PDF.
4. **Client Portal (`/demo/client`)**:
   - Non-technical view of the original request, published brief (unsettled fields labelled `Awaiting clarification` / `To be confirmed`), and open questions.
   - **Try a demo response** simulator (`Complete response`, `Partial response`, `Change request`, or `Custom response`) backed by local scenario fixtures.
   - Draft review actions (`Looks good`, `Approve current draft`, `Request changes`, `Add comment`) and `DEMO SIMULATION` feedback presets.

## Product Architecture

- `src/engine/` — Pure, deterministic TypeScript analysis engine (no DOM):
  - `segment.ts`: Sentence/clause splitter preserving exact character offsets.
  - `lexicons/vague.ts`: 28-entry vague-term lexicon with reasons, questions, and priorities.
  - `extractors.ts`: Deliverable nouns, stated counts, features, constraints, concrete dates, and responsibilities.
  - `decisions.ts`: 12-key decision checklist (`P1` quote blockers, `P2` build blockers, `P3` post-launch).
  - `verify.ts`: `verifyEvidence(original, item, replyText?)` enforcing the 100% verbatim substring invariant.
  - `brief.ts`: Confirmed-only 7-section brief + deliverables checklist.
  - `reply.ts`: Client reply-loop matcher (`Evidence.doc = 'reply'`) with manual accept/reject and version history.
  - `readiness.ts`: Weighted quote-readiness score and `Ready to quote` gate.
- `src/demo/` — Local demonstration state and QA:
  - `types.ts`, `scenarios.ts`, `demoStore.ts` (`localStorage` persistence under `briefli_demo_project_v1`, cross-tab `storage` sync, legacy `briefready_draft_v1` migration, in-memory fallback), `projectStatus.ts`, `questionFormat.ts`, and `reviewEngine.ts` (8-check deterministic **Briefli Quality Review**).
- `src/components/` — Accessible React UI (`ui/`, `layout/`, `landing/`, `FreelancerWorkspace`, `DemoRoleSelector`, `FreelancerDashboardHeader`, `OriginalPane`, `AnalysisPane`, `BriefTab`, `QuestionsTab`, `ReadinessMeter`, `ReplyLoopPanel`, `ClientFeedbackPanel`, `QualityReviewPanel`, `ClientPortal`, `SendReadyPackModal`, `NotFoundView`).
- `src/hooks/` — `useDemoWorkspace` (local project state & handlers) and `useTheme` (light/dark mode toggle).
- `api/analyse.ts` — Optional rate-limited serverless endpoint for AI-assisted extraction.

## Automated Review Explanation

**Briefli Quality Review** (`src/demo/reviewEngine.ts`) runs 8 deterministic checks—Evidence integrity, Scope completeness, Ambiguous requirements, Deliverable coverage, Feature coverage, Responsibility clarity, Deadline and budget, and Critical blockers—against the verified analysis and brief. It is independent from Quote Readiness, never mutates analysis or invents Confirmed items, and is a drafting aid rather than legal or contractual approval.

## Local Storage & AI Privacy

- **Local storage:** Demo project state is stored locally in `localStorage` (`briefli_demo_project_v1`), with automatic migration from legacy `briefready_draft_v1` drafts and an in-memory fallback if `localStorage` is unavailable. No project data is transmitted to a server.
- **Optional AI Assist:** Off by default. When enabled and configured on the server via `ANTHROPIC_API_KEY` and `AI_MODEL` environment variables, only the request text is sent to `/api/analyse` (15s timeout, zero request logging, graceful fallback to local rules). All AI candidates pass through `verifyEvidence`.

## Known Limitations

- English-first lexicons and date/responsibility extraction patterns.
- Demonstration environment with simulated local client/freelancer roles (no real authentication, database, email, or external integrations).
- Drafting aid only—not a contract or legal advice.
- See [docs/ROADMAP.md](docs/ROADMAP.md) for out-of-scope and post-hackathon ideas.
