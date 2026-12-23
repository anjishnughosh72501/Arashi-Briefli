<p align="left">
  <img src="public/icon-192.png" alt="Briefli icon" width="56" height="56" />
</p>

# Briefli (BriefReady)

**From vague requests to clear agreements.**

**Deployment Target:** Vercel (`vercel.json` + `/api/analyse`)

## About

Briefli is a local-first scoping workspace that turns unstructured client messages into evidence-backed project briefs, prioritised clarification questions, and send-ready project packs. Every Confirmed or Unclear item links to a verbatim substring quote from the client's own words, while unsettled decisions stay marked `To be confirmed` until clarified.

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
npm run check      # Runs ESLint, TypeScript, Vitest unit/integration tests, and fixture eval
npm run build      # Production build (dist/)
npm run test:e2e   # 7 Playwright end-to-end tests (requires Playwright browsers)
```

## How the Website Works

Briefli provides a **local-first interactive demo** across four routes (no real authentication, passwords, or server sessions). Both perspectives operate on the same `DemoProject` persisted in `localStorage`:

1. **Landing Page (`/`)**:
   - **Live Interactive Hero Demo**: Type or pick a preset request (`Modern website`, `Ecommerce store`, `Mobile app`) to run the real `analyzeRequest` engine in the browser without saving. Matched phrases are highlighted in real time, and **Open in Freelancer workspace** carries the text into `/demo/freelancer` (asking for confirmation before replacing an existing saved draft).
   - **Workflow & Capabilities**: Walkthrough of *Paste → Clarify → Agree*, evidence trace, prioritised questions, send-ready pack, Freelancer/Client perspectives, privacy/limitations, and FAQ.
   - **Site Shell**: Light/dark mode toggle (`briefli_theme_v1` in `localStorage`), responsive mobile navigation drawer, skip-to-content link, and View Transitions API route cross-fades.

2. **Demo Role Selector (`/demo`)**:
   - Choose **Open Freelancer workspace** (`/demo/freelancer`) or **Open Client portal** (`/demo/client`). Switching roles preserves your current project state.

3. **Freelancer Workspace (`/demo/freelancer`)**:
   - **Scenario & Guidance**: Select one of three seeded scenarios (`Website redesign`, `Ecommerce project`, `Mobile application`) or paste any request (up to 8,000 characters). A **Next step** bar guides you through the workflow.
   - **Original Request & Evidence Trace**: Analyse the request with the deterministic local engine. The original request stays sticky on desktop; clicking any **Confirmed** or **Unclear** item highlights its exact verbatim span in the original wording.
   - **Review, Brief & Questions Tabs**:
     - **Review**: Inspect **Confirmed**, **Unclear**, and **Missing** items (`P1` quote blockers shown first; `P2`/`P3` items collapsible).
     - **Brief**: Edit the 7-section brief and deliverables checklist (`To be confirmed` preserved for unsettled fields).
     - **Questions**: Copy individual or all prioritised `P1`/`P2`/`P3` questions, and click **Publish to Client Portal**.
   - **Reply Loop & Quality Review**: Review incoming client replies (`Inspect & match resolutions`), manually **Accept** or **Reject** proposed updates with version history, and run **Briefli Quality Review** (`Run review`) for 8 deterministic drafting checks.
   - **Complaint & Review Tickets**: Track client complaints and review requests by token (`BRL-101`, `Open` / `In review` / `Resolved`), add resolution notes, or raise sample tickets via demo options.
   - **Quote Readiness & Export**: Track weighted **Quote Readiness** (`P1=3, P2=2, P3=1`; `Ready to quote` gated on all `P1` settled) and open the **Send-ready pack** dialog to copy Markdown, copy plain text, or Print / Save PDF.
   - **Safe Reset/Clear**: **Clear** and **Reset demo** ask for confirmation before discarding your current draft or state.

4. **Client Portal (`/demo/client`)**:
   - Non-technical view of the original request, published brief (unsettled fields labelled `Awaiting clarification` / `To be confirmed`), and open questions.
   - **Demo tools — simulate a client reply**: Try `Complete response`, `Partial response`, or `Change request` backed by local scenario fixtures, or write a custom reply and click **Send response**.
   - **Draft review actions**: Submit `Looks good`, `Approve current draft`, `Request changes`, or `Add comment` (plus `DEMO SIMULATION` feedback presets).
   - **Complaint & review tickets**: Raise custom complaints or review requests (or use **Demo options — raise a sample ticket**), track them by token (`BRL-101`), and view freelancer status updates and resolution notes.

## Product Architecture & Main Technical Decisions

```mermaid
flowchart LR
  Input["Client Request"] --> Polarity["Sentence Polarity & Extractors (src/engine/)"]
  Polarity --> Verify["Verbatim Evidence Gate (verifyEvidence)"]
  Verify --> Review["Review / Relabel / Edit (AnalysisPane)"]
  Review --> Brief["Brief & Checklist (brief.ts)"]
  Review --> Questions["Top-5 Questions & Pack (QuestionsTab)"]
  Questions --> Snapshot["Frozen Client Snapshot (ClientPortal)"]
  Input -. "Optional AI Assist" .-> API["/api/analyse (Gemini + Anthropic fallback)"]
  API -. "Substring + Polarity Veto" .-> Verify
```

- `src/engine/` — Pure, deterministic TypeScript analysis engine (zero DOM dependencies):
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
- `src/hooks/` — `useDemoWorkspace` (workspace state and handlers) and `useTheme` (light/dark mode persistence).
- `src/components/` — Accessible React UI (`ui/`, `layout/`, `landing/`, `FreelancerWorkspace`, `DemoRoleSelector`, `FreelancerDashboardHeader`, `OriginalPane`, `AnalysisPane`, `BriefTab`, `QuestionsTab`, `ReadinessMeter`, `ReplyLoopPanel`, `ClientFeedbackPanel`, `QualityReviewPanel`, `ClientPortal`, `SendReadyPackModal`, `NotFoundView`) with lazy-loaded workspace/portal routes and idle preloading for offline use.
- `api/analyse.ts` — Optional, rate-limited serverless endpoint for AI-assisted extraction (off by default).

### Key Technical Decisions

1. **Deterministic Rules + Verbatim Evidence Gate**: All extraction and brief generation run locally in TypeScript with zero network dependency. Every Confirmed or Unclear item must pass `verifyEvidence` so assumptions are never presented as facts.
2. **Local-First Persistence**: Project state lives in `localStorage` (`briefli_demo_project_v1`) with cross-tab synchronization and automatic migration from `briefready_draft_v1`.
3. **Self-Hosted Fonts & Offline Readiness**: Heading (`Schibsted Grotesk`) and body (`Source Sans 3`) fonts are self-hosted via `@fontsource`, and lazy-loaded route chunks are preloaded on idle.
4. **Feedback Check, Optional ONNX NLI & Optional AI Assist**:
   - **Rule-based feedback heuristic (`src/engine/nliAdvisory.ts`, `rule-based-heuristic`)**: Synchronous, zero-network regex and lexical-overlap check (not an ML model) used as the default/fallback check alongside verbatim pointer extraction (`src/engine/pointers.ts`).
   - **Optional Browser ONNX NLI (`src/engine/nliModel.ts`, `src/workers/nliWorker.ts`)**: When explicitly enabled by the user, loads quantized `Xenova/nli-deberta-v3-xsmall` via `@huggingface/transformers` inside a Web Worker (downloads model weights from Hugging Face on first use).
   - **Optional Server-Side AI Assist (`api/analyse.ts`)**: Off by default. Deployed as a Vercel Serverless Function at `/api/analyse`. When enabled with `GEMINI_API_KEY` (defaulting to `gemini-3.8-flash`) or `ANTHROPIC_API_KEY` + `AI_MODEL`, it applies per-request `<<<boundary>>>` prompt-injection isolation, a circuit breaker, SHA-256 response caching, per-IP rate limiting (10 requests/minute), and `verifyEvidence` filtering with graceful fallback to local rules.

## Automated Review Explanation

**Briefli Quality Review** (`src/demo/reviewEngine.ts`) runs 8 deterministic checks—Evidence integrity, Scope completeness, Ambiguous requirements, Deliverable coverage, Feature coverage, Responsibility clarity, Deadline and budget, and Critical blockers—against the verified analysis and brief. It is independent from Quote Readiness, never mutates analysis or invents Confirmed items, and is a drafting aid rather than legal or contractual approval.

## Disclosures, Privacy & Known Limitations

- **Libraries, Fonts, Datasets & AI**: See [DISCLOSURES.md](DISCLOSURES.md) for the full list of packages, self-hosted fonts, evaluation fixtures, and optional AI configuration.
- **Demo Script**: See [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) for the end-to-end walkthrough.
- **Limitations**: English-first lexicons and date/responsibility patterns; simulated local client/freelancer roles without real accounts or email (unless optional Supabase mode is configured); drafting aid only—not a contract or legal advice.
- **Privacy, Security & Accessibility**: See [docs/PRIVACY_SECURITY_ACCESSIBILITY.md](docs/PRIVACY_SECURITY_ACCESSIBILITY.md).
- **Testing Report**: See [docs/TESTING_AND_EVALUATION.md](docs/TESTING_AND_EVALUATION.md).
- **Roadmap**: See [docs/ROADMAP.md](docs/ROADMAP.md).

## Team Contributions (Placeholder)

> **[PLACEHOLDER — Fill in before submission]**
> - Member 1: `[Name — Role & specific contributions]`
> - Member 2: `[Name — Role & specific contributions]`
> - Member 3: `[Name — Role & specific contributions]`

## User Testing & Feedback (Placeholder)

> **[PLACEHOLDER — Record real user testing results here; do not fabricate]**
> - Target: 5 freelancers or small-team leads testing Paste → Review → Send on unseen requests.
> - Metrics to record: task completion time, mislabels found, manual edits made, and qualitative feedback.
