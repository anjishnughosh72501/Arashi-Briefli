# Briefli UI/UX Audit (Phase 0 Baseline)

**Audit Date:** December 2026  
**Repository:** `Arashi-BriefReady` (React 19 + TypeScript + Vite)  
**Active Design Tokens Source of Truth:** `src/styles/tokens.css`  
- **Light theme:** Deep Burgundy (`#662046`), Warm Coffee (`#815D4E`), Warm Parchment Canvas (`#F5EEE6`), Elevated Surface (`#FFFCF9`), Ink (`#382B30`).
- **Dark theme:** Deep Charcoal (`#19181B`), Plum-tinted Surface (`#252327`), Highlight Plum (`#AC8295`), Light Ink (`#EDE7EA`).
- **Typography:** `Schibsted Grotesk` (display/headings), `Source Sans 3` (body), system monospace (code/offsets/tokens).

---

## 1. Baseline Criterion Scores (1–10)

| Criterion | Baseline Score | Key Observations |
| --- | :---: | --- |
| Visual quality | 6.0 / 10 | Cohesive burgundy/parchment palette in `tokens.css`, but undermined by heavy card stacking, raw inline styles in SaaS views, and `opacity: 0` scroll-reveal hiding sections below the fold. |
| Typography | 6.5 / 10 | `Schibsted Grotesk` and `Source Sans 3` are loaded properly, but hierarchy is flattened by repeated uppercase monospace eyebrows and frequent bold labels. |
| Layout | 5.5 / 10 | Landing hero right card is overly tall and dense; Freelancer header stacks 4 horizontal bars before the workspace; `SaasWorkspace` lacks a sidebar and renders 11 flat buttons. |
| Content hierarchy | 5.0 / 10 | Technical internals (`100% local deterministic rules`, `source.slice(10, 24)`, `VITE_SUPABASE_URL`) compete with user value; secondary actions sit beside primary actions. |
| Homepage experience | 5.0 / 10 | Cluttered header with 7+ items including `Judge Sandbox`; `.landing-section--pending` leaves everything below the hero invisible until intersected. |
| Freelancer usability | 6.0 / 10 | Solid two-pane engine and evidence highlighting, but cluttered by 4 top metric cards, inline edit/delete/select controls on every item card, and stacked panels. |
| Client usability | 6.5 / 10 | Good plain-language goal, GhostComplete + FoldSend UX, but 4 competing review buttons lack visual differentiation and repeated `To be confirmed` boxes add visual noise. |
| SaaS navigation | 4.0 / 10 | No dashboard sidebar; 11 ungrouped pill buttons (`Dashboard` through `Settings`); heavy reliance on inline `style={{...}}` across all `src/components/saas/` views. |
| Mobile responsiveness | 5.5 / 10 | No horizontal overflow at 390px/320px on landing, but Freelancer mobile pushes the actual workspace far below 4 stacked summary cards and header bars. |
| Accessibility | 7.5 / 10 | Good `skip-link`, `focus-visible`, native `<dialog>`, keyboard tabs, and `prefers-reduced-motion`, though `SaasWorkspace` uses div-based layouts and lacks landmark/drawer structure. |

---

## 2. Complete Route Inventory

Confirmed from `src/navigation/routes.ts` and `src/App.tsx`:

| Route | AppRoute Key | Main Purpose |
| --- | --- | --- |
| `/` | `landing` | Public marketing landing page with live interactive scoping preview and conversion to demo/auth. |
| `/demo` | `demo` | Role selector allowing users to enter the local browser demo as Freelancer or Client. |
| `/demo/freelancer` | `freelancer` | Local demo Freelancer Workspace: request input/highlighting, analysis, brief editing, questions, reply loop, QA, feedback, tickets, send-ready pack. |
| `/demo/client` | `client` | Local demo Client Portal: original request, published brief, open questions, GhostComplete + FoldSend reply composer, draft review actions, tickets. |
| `/auth` | `auth` | Sign in, register, and password reset for authenticated Supabase workspaces. |
| `/invite` | `invite` | Project invitation acceptance flow (shares `AuthView` with `initialInviteToken` parsed from `?token=`). |
| `/app` | `app` | Authenticated SaaS Workspace (`SaasWorkspace` when signed in, `AuthView` gate when signed out). |
| `/sandbox` | `sandbox` | Randomized Judge Sandbox simulation executing real domain/analysis services in-memory with Freelancer/Client perspective switching. |
| `/privacy` | `privacy` | Privacy, Data Deletion & AI Disclosure documentation. |
| `*` (any other path) | `not-found` | 404 Not Found recovery view. |

### Route-by-Route Detailed Audit

#### 2.1 `/` (`landing`)
- **Existing components:** `LandingPage`, `HeroSection`, `HowItWorksSection`, `WhatYouGetSection`, `ForBothSidesSection`, `PrivacyLimitsSection`, `FaqCtaSection`.
- **User interactions:** Edit/preset live hero request text, view live highlights and classification counts, open hero text in Freelancer workspace (with replace confirmation dialog), scroll to sections, expand FAQ `<details>`, navigate to `/demo`, `/auth`, `/sandbox`, `/privacy`.
- **Main & secondary actions:** Primary: `Start for free` -> `/demo`; Secondary: `Explore how it works`, `Open in Freelancer workspace`, `Sign in`.
- **Layout & content-density problems:**
  - Header contains 8 interactive elements (Theme toggle, 4 anchor links, `Judge Sandbox`, `Sign in`, `Try the demo`) plus two brand text elements. `Judge Sandbox` should not sit in primary customer navigation.
  - Hero left column duplicates tagline (`CLARITY BEFORE COMMITMENT` in header AND pill eyebrow) and exposes developer jargon (`100% local deterministic rules`, `Zero API key required`).
  - Hero right column displays a tall, technical card with preset pills, textarea, duplicate highlighted quote box, 3 stacked breakdown cards, and 2 badges (`Readiness 12%`, `Evidence-verified`).
  - `LandingPage.tsx` applies `.landing-section--pending { opacity: 0 }` to all sections below the fold; in non-scrolled views or full-page captures (`docs/screenshots/before/landing-desktop.png`), sections 2–6 appear blank.
  - `WhatYouGetSection` exposes raw JS syntax (`source.slice(10, 24) === "5-page website"`).
- **Responsive issues:** On 390px mobile, the hero right card pushes presets onto 2 rows and stacks vertically into a very tall card; `AppHeader` keeps `Try the demo` pill in the narrow mobile bar next to theme toggle and hamburger menu.
- **Functional dependencies:** `analyzeRequest`, `calculateReadiness`, `existingDraft` check against local workspace state, `onOpenInWorkspace`.
- **Required redesign:** Implement the 10-section SaaS layout (Clean Header -> Clean 2-col Hero with compact visual preview + expandable/drawer/modal or clean interactive toggle for full live analyzer -> Problem contrast -> 01/02/03 Workflow -> Tabbed/framed Product Showcase -> Freelancer & Client perspective cards -> Honest Privacy & Transparency -> Compact FAQ -> Single Final CTA -> Compact Footer).

#### 2.2 `/demo` (`demo`)
- **Existing components:** `DemoRoleSelector`, `AppHeader` (`isDemoRoute` mode), `demo-banner`.
- **User interactions:** Select Freelancer or Client role, reset demo, return to landing page.
- **Layout & visual problems:** Clean overall, though uses inline styles on the bottom privacy panel and repeats the `demo-banner` + `brand-badge` positioning text.
- **Required redesign:** Align typography, spacing, and role card iconography/actions with the unified design system; remove inline styles.

#### 2.3 `/demo/freelancer` (`freelancer`)
- **Existing components:** `FreelancerWorkspace`, `FreelancerDashboardHeader`, `OriginalPane`, `AnalysisPane`, `BriefTab`, `QuestionsTab`, `ReadinessMeter`, `ReplyLoopPanel`, `QualityReviewPanel`, `ClientFeedbackPanel`, `TicketTrackerPanel`, `SendReadyPackModal`, `RewriteDiff`.
- **User interactions:** Select scenario, paste/edit/clear request, toggle optional AI assist, run analysis, click items to highlight verbatim evidence in source, filter/search items, relabel/edit/delete/add items, edit 7 brief sections & deliverables checklist, reset brief section, toggle/edit/copy/delete/add questions, preview client message, publish to Client Portal, inspect incoming replies, run `RewriteDiff`, accept/reject proposals, view version history, run Quality Review, test live pointers & ONNX NLI, manage tickets, open/copy/download/print Send-ready pack, reset demo, delete local data.
- **Layout & content-density problems:**
  - Header stack overload: Global sticky header + demo strip + `dashboard-meta-bar` (with 5 buttons/selects side-by-side) + `workflow-step-nav` + 4 tall `summary-cards-grid` cards + `activity-strip` = ~380px before reaching the two-column workspace.
  - `AnalysisPane` duplicates counts in `.review-summary-strip` right above `.filter-pills-row` which already shows counts (`Confirmed (1)`).
  - Every `item-card` in Review renders a `<select>`, `Edit`, and `Delete` button inline, creating heavy visual clutter when 15 items are listed.
  - `QualityReviewPanel`, `ClientFeedbackPanel`, and `TicketTrackerPanel` are all stuffed inside one `<details>` accordion at the bottom (`More tools`).
- **Responsive issues:** On 390px mobile, 4 summary cards stack vertically, creating a long scroll before any editable pane appears.
- **Functional dependencies:** `useDemoWorkspace` state, `OriginalPane` evidence segments, `AnalysisPane` tabs & filters, `BriefTab` reset baseline ref, `QuestionsTab` `DEFAULT_VISIBLE_COUNT`, `ReplyLoopPanel` + `RewriteDiff` diff gating, `SendReadyPackModal`.
- **Required redesign:** Streamline `FreelancerDashboardHeader` (compact project header with status, progress/readiness pill, primary action, and organized secondary menu/controls), cleaner workflow navigation (`Request`, `Analysis`, `Brief`, `Questions`, `Collaboration`), collapsible source request option, cleaner item cards with compact action controls, and logical organization of collaboration/QA/tickets.

#### 2.4 `/demo/client` (`client`)
- **Existing components:** `ClientPortal`, `GhostComplete`, `FoldSend`, `TicketTrackerPanel`.
- **User interactions:** Jump to sections, inspect original request & published brief, answer published questions with `GhostComplete` + `FoldSend`, expand demo reply simulator, submit `Looks good` / `Approve current draft` / `Request changes` / `Add comment`, submit/view tickets.
- **Layout & visual problems:**
  - `Proposed project brief` shows `To be confirmed` in raw monospace `<code>` inside `Outstanding decisions` and repeats `Awaiting clarification (To be confirmed)` across unconfirmed blocks.
  - `Draft review actions` renders 4 buttons with weak visual hierarchy (`Approve current draft`, `Request changes`, `Add comment` all share `.btn-secondary`).
  - `TicketTrackerPanel` shows a full ticket creation form expanded by default, competing with the main question-answering task.
  - Uses developer-style `client-activity-line` monospace timestamp.
- **Required redesign:** Customer-friendly language, clean summary header, clear distinction between approval (confirmed/primary) vs request-changes (warning/secondary) vs comment, collapsible or cleaner ticket submission, and hidden-until-requested original source or clean toggle.

#### 2.5 `/app` (`app`) and `/auth`, `/invite` (`auth`, `invite`)
- **Existing components:** `AuthView`, `SaasWorkspace`, `BriefEditorPanel`, `ClarificationPanel`, `ExecutionPanel`, `ActivityAndTicketsPanel`.
- **User interactions:** Register/Login/Password reset, accept invite token, switch projects, create project, invite client, run analysis, edit/publish/compare/approve/comment 10-section brief, manage clarifications & file attachments, manage deliverables/milestones/change requests, view activity/tickets/notifications, update profile, delete project.
- **Layout & visual inconsistencies:**
  - **CRITICAL:** `SaasWorkspace` and all `src/components/saas/` components rely heavily on raw `style={{...}}` inline objects instead of shared CSS classes and `tokens.css` variables (even referencing `var(--surface-2)` and `var(--text-muted)` inconsistently alongside `padding: 10, borderRadius: 8`).
  - `SaasWorkspace` has NO left sidebar—just 11 flat pill buttons (`Dashboard`, `Analysis`, `Brief Editor`, `Clarifications`, `Deliverables`, `Milestones`, `Change Requests`, `Activity`, `Tickets`, `Notifications`, `Settings`) wrapping awkwardly.
  - `AuthView` displays raw environment variable names (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) to end users.
- **Required redesign:** Build a genuine SaaS dashboard shell with grouped Left Sidebar (`Overview`, `Project`, `Delivery`, `Collaboration`, `Account`), collapsible desktop sidebar + mobile drawer, structured page header per view, and replace inline styles with shared design-system classes. Clean up `AuthView` validation, loading states, and user-friendly configuration notice.

#### 2.6 `/sandbox` (`sandbox`), `/privacy` (`privacy`), and `*` (`not-found`)
- **Existing components:** `JudgeSandboxView`, `PrivacyPolicyView`, `NotFoundView`.
- **Issues:** `JudgeSandboxView` and `PrivacyPolicyView` use 100% inline styles (`style={{ maxWidth: 1200, ... }}`), `NotFoundView` references "supported demonstration paths".
- **Required redesign:** Bring all three into the shared CSS design system while keeping `SIMULATION` warnings and reproducible seed evaluation controls crisp and prominent on `/sandbox`.

---

## 3. Component & CSS Inventory Summary

- **Stylesheets (`src/styles/`):**
  - `tokens.css` (241 lines): Well-structured light/dark tokens (`#662046` burgundy, `#815D4E` coffee, `#F5EEE6` parchment, `#19181B` dark).
  - `base.css` (137 lines): Reset, typography base, focus ring, skip link, view transitions.
  - `layout.css` (527 lines): `.app-header`, `.workspace`, `.site-footer`, `.mobile-nav-drawer`.
  - `components.css` (1621 lines): `.panel`, `.btn`, `.tabs`, `.status-badge`, `.item-card`, `.readiness-card`, `.ui-dialog`, `.ui-surface`, `.status-toast`.
  - `pages.css` (1299 lines): Landing page, role selector, freelancer dashboard header, client portal, responsive breakpoints (`960px`, `900px`, `760px`, `600px`).
- **CSS Duplication / Inconsistencies Found:**
  - `.app-header` padding override duplicated in both `layout.css` (`@media (max-width: 760px)`) and `pages.css` (`@media (max-width: 600px)`).
  - `.scenario-select` defined in both `components.css` (line 1420) and `pages.css` (line 845).
  - `.input-field` exists alongside `.field-input`, `.checklist-input`, `.brief-textarea`, `.field-textarea` with inconsistent usage across `saas/` vs demo components.
  - Inline styles (`style={{...}}`) pervasive across `SaasWorkspace.tsx`, `AuthView.tsx`, `JudgeSandboxView.tsx`, `PrivacyPolicyView.tsx`, `BriefEditorPanel.tsx`, `ClarificationPanel.tsx`, `ExecutionPanel.tsx`, `ActivityAndTicketsPanel.tsx`.
  - Legacy CSS variable references (`--ink-secondary` in `FreelancerDashboardHeader.tsx` and `OriginalPane.tsx` and `ErrorBoundary.tsx` instead of `--text-secondary`).

---

## 4. Before-Change Screenshots

Captured from production build (`vite preview`) at 1440×900 and 390×844 with zero console errors:
- [landing-desktop-fold.png](file:///C:/A%20folder/Code%20Projects/Arashi-BriefReady/docs/screenshots/before/landing-desktop-fold.png)
- [landing-desktop.png](file:///C:/A%20folder/Code%20Projects/Arashi-BriefReady/docs/screenshots/before/landing-desktop.png)
- [landing-desktop-dark.png](file:///C:/A%20folder/Code%20Projects/Arashi-BriefReady/docs/screenshots/before/landing-desktop-dark.png)
- [landing-mobile-fold.png](file:///C:/A%20folder/Code%20Projects/Arashi-BriefReady/docs/screenshots/before/landing-mobile-fold.png)
- [landing-mobile.png](file:///C:/A%20folder/Code%20Projects/Arashi-BriefReady/docs/screenshots/before/landing-mobile.png)
- [freelancer-desktop.png](file:///C:/A%20folder/Code%20Projects/Arashi-BriefReady/docs/screenshots/before/freelancer-desktop.png)
- [freelancer-mobile.png](file:///C:/A%20folder/Code%20Projects/Arashi-BriefReady/docs/screenshots/before/freelancer-mobile.png)
- [client-desktop.png](file:///C:/A%20folder/Code%20Projects/Arashi-BriefReady/docs/screenshots/before/client-desktop.png)
- [saas-dashboard-desktop.png](file:///C:/A%20folder/Code%20Projects/Arashi-BriefReady/docs/screenshots/before/saas-dashboard-desktop.png)
- [saas-dashboard-mobile.png](file:///C:/A%20folder/Code%20Projects/Arashi-BriefReady/docs/screenshots/before/saas-dashboard-mobile.png)
- [auth-desktop.png](file:///C:/A%20folder/Code%20Projects/Arashi-BriefReady/docs/screenshots/before/auth-desktop.png)

---

## 5. Prioritized Implementation Checklist

1. **Phase 1 — Homepage & Scroll Architecture:** Fix below-the-fold visibility bug, remove header & hero clutter, move `Judge Sandbox` out of primary public nav, craft clean 2-column hero with refined interactive/modal or streamlined live preview, add Problem contrast, 01/02/03 Workflow, tabbed Product Showcase, Freelancer/Client perspective cards, honest Privacy/Transparency section, compact FAQ, single Final CTA, and compact Footer.
2. **Phase 2 — Shared Design System & Route-Aware Header:** Unify buttons, inputs, cards, badges, and status indicators; eliminate duplicate CSS rules and `saas/` inline styles; implement distinct header configurations for public, demo, authenticated app, sandbox, and privacy routes.
3. **Phase 3 — Freelancer Workspace:** Compact project header with secondary menu (`Reset demo`, `Delete my data`, etc.), clean 5-stage workflow bar (`Request`, `Analysis`, `Brief`, `Questions`, `Collaboration`), collapsible source request, streamlined item cards, document-like brief editor, scannable P1/P2/P3 questions, organized collaboration/QA/tickets, and prominent `Send-ready pack`.
4. **Phase 4 — Client Portal:** Plain-language project summary, calm brief presentation, clear distinction between Approve vs Request Changes vs Comment, focused clarification response flow, and non-intrusive ticket creation.
5. **Phase 5 — Authenticated SaaS Shell:** Grouped left sidebar (`Overview`, `Project`, `Delivery`, `Collaboration`, `Account`), collapsible desktop rail + mobile drawer, structured section headers, and refactored CSS classes across all 4 `saas/` panels.
6. **Phase 6 — Secondary Routes:** Refine `AuthView` (inline validation, clean configuration notice without exposing raw env keys), `PrivacyPolicyView`, `JudgeSandboxView` (clean `SIMULATION` framing), and `NotFoundView`.
7. **Phase 7 — Responsive & Accessibility Polish:** Verify 360px, 390px, 768px, 1024px, 1440px, and 1920px in light & dark themes, keyboard navigation, focus traps, and reduced motion.
8. **Phase 8 — Regression Verification & Report:** Run `lint`, `typecheck`, `test`, `eval`, `build`, and expanded `test:e2e`, capture after screenshots, and author `docs/UI_REDESIGN_COMPLETION_REPORT.md`.
