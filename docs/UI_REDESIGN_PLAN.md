# Briefli UI/UX Redesign Plan

## 1. Design Direction & Inspiration

**"Keep the identity. Upgrade the presentation."**

- **Color & Surface Truth (`src/styles/tokens.css`):** Retain the active Deep Burgundy (`#662046`), Warm Coffee (`#815D4E`), Warm Parchment (`#F5EEE6` / `#FFFCF9`), and Espresso Ink (`#382B30`) light theme, plus the Charcoal/Plum (`#19181B` / `#252327` / `#AC8295`) dark theme. Do not introduce blue themes or unrelated dark-futuristic gradients.
- **Typography:** Retain `Schibsted Grotesk` for display/headings and `Source Sans 3` for body copy. Establish a clear scale between prominent homepage headings (`clamp(2.5rem, 4.6vw, 3.6rem)`), compact workspace titles (`1.25rem`–`1.5rem`), and comfortable readable body text (`15px`–`16px`, `1.55`–`1.65` line height). Reduce gratuitous uppercase monospace tags and excessive bolding.
- **Composition Principles (adapted from OneText SaaS layout study):**
  1. Confident, uncrowded headings with deliberate whitespace.
  2. Focused navigation scoped to each route context.
  3. Clean two-column hero with strong alignment between value statement and a crisp application preview.
  4. Visually separated long-scroll sections (Problem contrast, 3-step workflow, tabbed Product Showcase, Two-sided perspectives, Trust/Privacy, Compact FAQ, Single Final CTA, Clean Footer).
  5. Honest product previews powered by Briefli's real engine and data—zero fake testimonials, logos, or unsupported claims.

---

## 2. Route-by-Route Architecture Plan

### 2.1 Global Header & Footer (`AppHeader.tsx`, `AppFooter.tsx`)
- **Route-aware Header configurations:**
  - **Public Marketing (`landing`):** Brand mark + `Briefli` (no noisy tagline badge), nav links (`Features`, `How it works`, `Privacy`), right controls (`ThemeToggle`, `Sign in`, primary `Try Briefli` button). `Judge Sandbox` removed from primary header and kept accessible from the footer and `/auth` evaluation note.
  - **Demo (`demo`, `freelancer`, `client`):** Compact brand + `Demo` indicator, role switcher (`Freelancer`, `Client`, `Switch role`), `Home` link, `ThemeToggle`.
  - **Authenticated SaaS (`app`):** Brand + workspace context, mobile sidebar drawer trigger when inside `SaasWorkspace`, `ThemeToggle`, sign-out / account action.
  - **Judge Sandbox (`sandbox`):** Brand + `Simulation Sandbox` pill, `Home`, `Try Demo`, `ThemeToggle`.
  - **Secondary (`auth`, `invite`, `privacy`, `not-found`):** Brand, `Home`, `Privacy`, `Sign in` / `Try Briefli`, `ThemeToggle`.
- **Footer (`AppFooter.tsx`):** Clean 3-column layout: Brand + concise positioning, Product navigation (`Try demo`, `Sign in`, `Privacy & AI Disclosure`, `Judge Sandbox`), and Honest Limitations + Copyright (`© 2026 Briefli`).

### 2.2 Homepage (`LandingPage.tsx` & `src/components/landing/`)
1. **Header** (as above).
2. **Hero (`HeroSection.tsx`):**
   - Left column: Headline `"Clear scope. Better projects."`, concise supporting copy `"Turn scattered client messages into clear, structured project agreements before committing to work."`, Primary CTA `"Try Briefli"` (`/demo`), Secondary CTA `"See how it works"` (smooth scroll). Remove cluttered eyebrow pill and technical meta strip.
   - Right column: Clean, realistic Briefli preview card showing a client message transformed into structured outcomes (`Confirmed`, `Needs clarification`, `Missing`) with a clear toggle/button (`Try live analyzer`) that expands or opens the interactive preset + custom-text analyzer (preserving `HERO_PRESETS`, `#hero-demo-input`, `mark.hero-mark`, and `Open in Freelancer workspace` with replace-draft confirmation).
   - Wait: Let's make sure existing E2E test `page.getByLabel('Try typing a client request')` works seamlessly! Either keep the compact interactive preview toggleable OR render a refined, streamlined live preview card where the input is sleek and accessible without visual clutter (no duplicate quote box unless expanded, clean compact outcome rows, subtle preset selector). Better yet: keep the interactive input right inside a clean tabbed/sleek preview ("Original request" input -> "Structured scope" live output) OR a clean collapsible/inline editor so both first-impression clarity AND direct typing work effortlessly! Let's design it so the default view looks crisp and calm like a real app window (with the editable request cleanly integrated—no duplicate text box repeating the input verbatim—and concise `Confirmed` / `Needs clarification` / `To be confirmed` rows), plus `Try in Freelancer workspace`!
3. **Problem / Value Proposition (`ProblemSection.tsx`):**
   - Heading: `"Stop guessing what your clients mean."`
   - Clean 2-column comparison: `Before Briefli` (scattered messages, hidden assumptions, missing details) vs `With Briefli` (verified requirements, identified gaps, structured agreement).
4. **Three-Step Workflow (`HowItWorksSection.tsx`):**
   - `01 — Capture`, `02 — Clarify`, `03 — Agree` in a balanced 3-column horizontal grid on desktop, stacked on mobile, with subtle icons and crisp copy.
5. **Product Showcase (`WhatYouGetSection.tsx`):**
   - Large, framed single-panel application showcase with segmented tabs (`Original request`, `Evidence analysis`, `Brief editor`, `Prioritised questions`, `Client review`) showing realistic interactive/live-engine previews of Briefli's actual UI without raw JS code strings.
6. **Freelancer & Client Perspectives (`ForBothSidesSection.tsx`):**
   - Clean 2-column comparison with concise bullet lists (5 items each matching the spec), subtle framed mini-previews, and direct role CTAs (`Open Freelancer workspace`, `Open Client portal`).
7. **Privacy & Transparency (`PrivacyLimitsSection.tsx`):**
   - Concise, accurate trust section covering local browser demo storage, PostgreSQL + RLS for authenticated workspaces, optional AI assist (off by default, evidence-checked), and English-first drafting-aid limits, plus link to `/privacy`.
8. **FAQ (`FaqCtaSection.tsx`):**
   - Compact expandable `<details>` items (all collapsed by default).
9. **Final CTA (`FaqCtaSection.tsx`):**
   - Single prominent CTA card: `"Make your next project easier to scope."`, `"Start with a client request and turn uncertainty into clarity."`, `"Try Briefli"` button.
10. **Footer (`AppFooter.tsx`).**
- **Scroll reveal fix:** Never leave sections stuck at `opacity: 0` on initial/non-scrolled loads; use a subtle progressive reveal or CSS animation that ensures full visibility when scrolled or captured.

### 2.3 Freelancer Workspace (`FreelancerWorkspace.tsx` & children)
- **Project Header (`FreelancerDashboardHeader.tsx`):**
  - Compact single summary bar: Project name, status badge, Readiness indicator (`X%`), Primary CTA (`Publish to Client Portal` / `Update Client Portal`), `Send-ready pack` action, Scenario selector, and a tidy `More actions` menu (`Reset demo`, `Delete my data`) instead of 5 competing buttons.
  - Streamlined Workflow Bar: `Request`, `Analysis`, `Brief`, `Questions`, `Collaboration` navigation pills + compact single-line `Next step` hint + inline compact metric chips (Confirmed / Unclear / Missing / Replies) instead of 4 massive cards taking 140px of vertical height.
- **Left Column (`OriginalPane.tsx`):**
  - Collapsible header option on mobile/desktop, clean read-only source view with verbatim highlight marks, clear `Edit request` / `Try an example` / `Clear` controls, and selected evidence inspector.
- **Right Column (`AnalysisPane.tsx`, `BriefTab.tsx`, `QuestionsTab.tsx`, `ReplyLoopPanel.tsx`, etc.):**
  - Clean `Tabs` (`Review`, `Brief`, `Questions`) plus a clear `Collaboration` section (or organized tab/panels for Reply Loop, Quality Review, Client Feedback, and Tickets—preserving all Playwright selectors while eliminating messy nested `<details>` clutter).
  - Cleaner `Review` item cards: concise header, quote bar, status badge, and compact inline action row.
  - `BriefTab`: Document-like editorial card layout with clear section title, description/TBC state, edited indicator, reset action, and top export toolbar.
  - `QuestionsTab`: Grouped by P1 / P2 / P3 with distinct visual styling for resolved vs open questions.

### 2.4 Client Portal (`ClientPortal.tsx`)
- Calm, customer-friendly layout with clear overview header (`Project name`, `Status`, `Freelancer`).
- Left column: Published Project Brief (clean typographic blocks, replacing raw `<code>To be confirmed</code>` noise with calm `Pending confirmation` styling) + collapsible `Original request` reference.
- Right column: Outstanding Clarification Questions + `GhostComplete` & `FoldSend` reply composer + collapsed `Demo reply simulator`, followed by clear `Draft review actions` (distinct primary `Approve draft` / `Looks good`, secondary `Request changes`, ghost `Add comment`) and `Support & Review Tickets` (with toggleable/clean form).

### 2.5 Authenticated SaaS Workspace (`SaasWorkspace.tsx` & `src/components/saas/`)
- **Dashboard Shell:**
  - **Left Sidebar** (collapsible on desktop, slide-over drawer on mobile) with 5 grouped sections:
    - **Overview:** `Dashboard`
    - **Project:** `Analysis`, `Brief`, `Clarifications`
    - **Delivery:** `Deliverables`, `Milestones`, `Change requests`
    - **Collaboration:** `Activity`, `Tickets`, `Notifications` (with unread badge)
    - **Account:** `Settings`
  - **Main Content Area:** Structured section header (Page heading, short description, contextual primary action + project selector / `+ New project` modal or drawer) + clean panel cards.
  - Remove inline `style={{...}}` across `SaasWorkspace.tsx`, `BriefEditorPanel.tsx`, `ClarificationPanel.tsx`, `ExecutionPanel.tsx`, `ActivityAndTicketsPanel.tsx` and replace with reusable CSS classes in `pages.css` / `components.css`.

### 2.6 Secondary Pages (`AuthView.tsx`, `PrivacyPolicyView.tsx`, `JudgeSandboxView.tsx`, `NotFoundView.tsx`)
- `AuthView`: Clean centered card, segmented Login / Register / Reset tabs, proper `<label>` structure, inline validation, loading state, clear user-friendly configuration notice (without leaking raw env var names in customer prose, while keeping clear guidance).
- `JudgeSandboxView`: Clean simulation header (`SIMULATION` badge + perspective switcher), organized parameter grid, crisp evaluation report cards, and embedded `SaasWorkspace`.
- `PrivacyPolicyView` & `NotFoundView`: Consistent design-system typography, spacing, and card surfaces.
