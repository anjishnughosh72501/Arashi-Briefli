# Product Improvement Report — BriefReady (Arashi-Briefli)

## 1. Problems Identified During Audit
- **Visual Identity:** The previous palette relied on electric indigo (`#3546c4` / `#6b7ef5`) and lavender tints (`#e9e0ff`), which felt generic rather than an editorial, trust-first scoping workspace.
- **Evidence Explainability:** Selecting an item highlighted its text in `OriginalPane`, but didn't explain *why* it received its classification, its priority, or its linked clarification question in one place.
- **Brief & Question Triage:** `QuestionsTab` rendered a flat list without priority sectioning or resolved-state tracking; `BriefTab` didn't track user edits against the generated draft; `AnalysisPane` lacked priority/status filtering and search; `TicketTrackerPanel` lacked status filters.
- **Engine Modality Gaps:** Negated (`"We do NOT need user authentication"`), tentative (`"We might add a blog"`, `"Maybe launch by 15 March"`), and interrogative (`"Would it be possible to add payments?"`) clauses could be misclassified as `confirmed` deliverables, features, or dates.
- **Project-Type Awareness:** E-commerce, mobile app, API, and automation requests lacked domain-specific missing-decision checks.
- **Error Resilience:** Route lazy-loading lacked a React `ErrorBoundary`, and `/api/analyse` lacked Netlify Functions support and whitespace-tolerant verbatim span recovery.

## 2. Changes Implemented

### Design System Overhaul (`src/styles/tokens.css`, `src/styles/components.css`)
- Replaced electric blue/purple tints with a **warm off-white (`#f5f4ef`), deep forest green (`#1b4332`), charcoal (`#1c211e`), muted sage (`#4a6b5b`), and warm neutral grey (`#eceae2`)** palette, paired with a matching deep charcoal-sage dark theme (`[data-theme='dark']`).
- Reduced excessive backdrop blur (`--glass-blur: blur(6px)`) in favor of crisp 1px hairline borders and restrained two-level shadows.

### UI / UX Improvements
- **Evidence Inspector (`src/components/OriginalPane.tsx`):** Selecting any item highlights its exact `original.slice(start, end)` span and displays an inline inspector card with status badge, priority, category, exact character offsets, classification reason, and linked clarification question.
- **Analysis Filtering & Search (`src/components/AnalysisPane.tsx`):** Added `All`, `P1 blockers`, `Confirmed`, `Unclear`, and `Missing` filter pills plus live text search.
- **Brief Editor Safeguards (`src/components/BriefTab.tsx`):** Tracks generated baseline content per section, displays an `Edited` badge when modified, and provides a per-section `Reset` button.
- **Priority-Grouped Clarification Questions (`src/components/QuestionsTab.tsx`, `src/engine/types.ts`):** Organizes questions under `P1 — Blocking decisions`, `P2 — Important clarifications`, and `P3 — Additional details` with `Mark resolved` / `Reopen` toggles.
- **Send-Ready Project Pack (`src/components/SendReadyPackModal.tsx`):** Added explicit `Confirmed Requirements`, `Unclear Requirements`, and `Outstanding P1 Blockers` sections alongside the brief, checklist, and questions, plus one-click `Download .md`.
- **Dashboard & Ticket Triage (`src/components/FreelancerDashboardHeader.tsx`, `src/components/TicketTrackerPanel.tsx`):** Added a recent activity strip to the dashboard header and status filter pills (`All`, `Open`, `In review`, `Resolved`) to the ticket tracker.
- **Error Boundary (`src/components/ui/ErrorBoundary.tsx`, `src/App.tsx`):** Wrapped lazy-loaded workspace and portal routes with recovery UI.

### Engine & Backend Improvements
- **Modality Filtering (`src/engine/extractors.ts`):** Added `classifyClauseModality()` to suppress negated requirements and downgrade tentative/hypothetical/question mentions to `unclear` with targeted clarification questions—while preserving polite direct requests (`"Can you make us..."`).
- **Project-Type Checks (`src/engine/decisions.ts`):** Added `detectProjectType()` (`ecommerce`, `mobile_app`, `api`, `automation`, `dashboard`, `website`) and domain-specific missing-decision checks when strongly supported.
- **NLI Advisory (`src/engine/nliAdvisory.ts`):** Added explicit affirmation/approval cues and timeline/deadline conflict detection.
- **Backend & Netlify Support (`api/analyse.ts`, `netlify/functions/analyse.ts`, `netlify.toml`):** Added `recoverVerbatimSpan()`, `GET /api/analyse` health metadata, `OPTIONS` preflight, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, rate-limit pruning, and Netlify Functions routing.

## 3. Key Technical Decisions
- **Zero-Hallucination Invariant:** `verifyEvidence()` remains the non-negotiable gate for all rule, reply, and AI items (`source.slice(start, end) === evidence.text`).
- **Local-First Priority:** No external LLM APIs are required or called by default; all core extraction, brief generation, quality review, and ONNX NLI run locally in the browser.
