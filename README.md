<p align="left">
  <a href="https://arashi-briefli.vercel.app/">
    <img src="public/briefli-symbol-app-icon.svg" alt="Briefli logo" width="64" height="64" />
  </a>
</p>

# Briefli

**Clear scope. Better projects.**

**Live Website:** [https://arashi-briefli.vercel.app/](https://arashi-briefli.vercel.app/)

---

## About

**Briefli** is a scoping and client-alignment platform that turns scattered, ambiguous client messages into clear, evidence-backed project agreements before anyone commits to work.

- **Capture (`Original Request`):** Preserves the client's raw email or chat wording as a read-only source of record.
- **Clarify (`Evidence Analysis`):** Separates **Confirmed** requirements, **Unclear** phrases, and **Missing** quoting decisions—with every Confirmed or Unclear item anchored to an exact verbatim substring quote (`source.slice(start, end) === evidence.text`), while unsettled fields remain honestly marked `To be confirmed`.
- **Agree (`Brief, Questions & Portal`):** Generates a structured brief, prioritised `P1`/`P2`/`P3` clarification questions, a plain-language **Client Portal** for replies and approvals, a review-first reply matcher with version history, ticket tracking, and a **Send-ready project pack** (Markdown, plain text, `.md` download, and Print / Save PDF).
- **Local Demo & Cloud Workspaces:** Try the full Freelancer Workspace and Client Portal locally in the browser (`localStorage`, zero API key or account required), inspect the deterministic **Evaluation Sandbox** (`/sandbox`), or connect Supabase for authenticated multi-user workspaces (`/app`).

---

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
npm run test:e2e   # 11 Playwright end-to-end tests (requires Playwright browsers)
```

---

## How the Application Works

1. **Landing Page (`/`)**:
   - Presents the Briefli scoping workflow (`01 Capture`, `02 Clarify`, `03 Agree`), tabbed workspace showcase, Freelancer vs Client comparison, privacy boundaries, FAQ, and an interactive **Scope Brief Preview** (`Try live input`) running the real `analyzeRequest` engine in-browser.
2. **Demo Role Selector (`/demo`)**:
   - Choose **Open Freelancer workspace** (`/demo/freelancer`) or **Open Client portal** (`/demo/client`). Switching roles preserves your current project state in `localStorage`.
3. **Freelancer Workspace (`/demo/freelancer`)**:
   - **Request & Evidence Trace**: Paste any request (up to 8,000 characters) or pick a seeded scenario (`Website redesign`, `Ecommerce project`, `Mobile application`). Clicking any **Confirmed** or **Unclear** item highlights its exact verbatim span in the original wording.
   - **Review, Brief & Questions**: Filter/search extracted items, edit the 7-section brief and deliverables checklist, toggle resolved questions, and click **Publish to Client Portal**.
   - **Reply Loop, QA & Tickets**: Inspect incoming client replies with `RewriteDiff` (never auto-accepted), track version history, run 8-check **Briefli Quality Review**, track complaints/review tickets (`BRL-101`), monitor **Quote Readiness**, and export a **Send-ready project pack**.
4. **Client Portal (`/demo/client`)**:
   - Calm, plain-language view of the published brief and collapsible original request alongside three collapsible right-column panels (**Questions from your freelancer** open by default, **Approve or request changes**, and **Complaint & review tickets**).
   - Includes `GhostComplete` local reply hints, `FoldSend` animated submission with failure retry, draft approval/change-request actions, and demo response presets.
5. **Authenticated SaaS Workspace (`/app`, `/auth`, `/invite`) & Evaluation Sandbox (`/sandbox`)**:
   - Grouped sidebar shell (`Overview`, `Project`, `Delivery`, `Collaboration`, `Account`) supporting Supabase PostgreSQL + Row-Level Security when configured, plus an isolated in-memory randomized **Judge Sandbox** (`/sandbox`).

---

## Product Architecture & Technical Decisions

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

- `src/engine/` — Pure deterministic TypeScript analysis engine (`segment.ts`, `lexicons/vague.ts`, `extractors.ts`, `decisions.ts`, `verify.ts`, `brief.ts`, `reply.ts`, `readiness.ts`, `nliAdvisory.ts`, `pointers.ts`).
- `src/demo/` — Local demonstration state, scenarios, status derivation, and 8-check quality review (`reviewEngine.ts`).
- `src/components/` — Accessible React UI (`ui/`, `layout/`, `landing/`, `saas/`, `reactbits/`, `FreelancerWorkspace`, `ClientPortal`, `SendReadyPackModal`, `TicketTrackerPanel`).
- `api/analyse.ts` — Optional, rate-limited Vercel Serverless Function for AI-assisted extraction (off by default).

---

## Disclosures, Privacy & Known Limitations

- **Libraries, Fonts, Datasets & AI:** See [DISCLOSURES.md](DISCLOSURES.md).
- **Privacy, Security & Accessibility:** See [docs/PRIVACY_SECURITY_ACCESSIBILITY.md](docs/PRIVACY_SECURITY_ACCESSIBILITY.md) or `/privacy`.
- **UI/UX Audit & Redesign Reports:** See [docs/UI_UX_AUDIT.md](docs/UI_UX_AUDIT.md), [docs/UI_REDESIGN_PLAN.md](docs/UI_REDESIGN_PLAN.md), and [docs/UI_REDESIGN_COMPLETION_REPORT.md](docs/UI_REDESIGN_COMPLETION_REPORT.md).
- **Testing Report:** See [docs/TESTING_AND_EVALUATION.md](docs/TESTING_AND_EVALUATION.md).
- **Limitations:** English-first lexicons and date/responsibility patterns; structured scoping and drafting aid only—not a binding contract or legal advice.
