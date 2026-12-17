# BriefReady

BriefReady turns one pasted client project request (chat or email) into an honest, editable draft brief in under a minute—without ever presenting an assumption as a fact.

Every **Confirmed** or **Unclear** item carries a verbatim substring quote with exact start/end offsets into the original text. Everything unsettled is marked **Missing** and turned into a prioritised client question. Unconfirmed brief fields read `To be confirmed`.

## How to Run

### Prerequisites

- Node.js 20+ (tested on Node 24) and npm

### Local Development

```bash
npm install
npm run dev
```

No API key, database, or network connection is required after load.

### Verification & Evaluation

```bash
npm run check      # Runs ESLint, TypeScript, Vitest unit tests, and 20-fixture eval
npm run build      # Production build (dist/)
npm run test:e2e   # Playwright end-to-end test (requires Playwright browsers)
```

### Optional AI Assist

AI assist is **off by default**. To enable `/api/analyse` on Vercel/Netlify:

- Set `ANTHROPIC_API_KEY` and `AI_MODEL` as server environment variables.
- Never hardcode keys or model names in client code.
- All AI suggestions pass through `verifyEvidence(original, item)` before reaching the UI, and carry an `AI-suggested` tag.

## Architecture

- `src/engine/` — Pure, deterministic TypeScript analysis engine (no DOM):
  - `segment.ts`: Sentence and clause splitter preserving exact offsets on untouched input.
  - `lexicons/vague.ts`: 28-entry vague-term lexicon with reasons, questions, and priorities.
  - `extractors.ts`: Deliverable nouns, stated counts, features, constraints, concrete dates, and responsibilities.
  - `decisions.ts`: 12-key decision checklist (`P1` quote blockers, `P2` build blockers, `P3` post-launch).
  - `verify.ts`: `verifyEvidence(original, item, replyText?)` enforcing the 100% verbatim substring invariant.
  - `brief.ts`: Confirmed-only 7-section brief + deliverables checklist (Markdown & plain text).
  - `reply.ts`: Client reply-loop matcher (`Evidence.doc = 'reply'`) with manual accept/reject and version history.
  - `readiness.ts`: Weighted quote-readiness score (`P1=3, P2=2, P3=1`) and `Ready to quote` gate.
- `src/components/` — Neo-Brutalist React UI (`OriginalPane`, `AnalysisPane`, `BriefTab`, `QuestionsTab`, `ReadinessMeter`, `ReplyLoopPanel`, `CopyButton`, `StatusBadge`).
- `api/analyse.ts` — Optional serverless endpoint for AI-assisted extraction with 15s timeout and graceful fallback.

## Key Decisions

- **Trust over fluency:** A brief with `To be confirmed` is safer than a polished brief full of invented scope.
- **Deterministic core:** All core features work 100% offline with zero API keys.
- **Pasted text as data:** Rendered strictly as React text nodes (never `dangerouslySetInnerHTML`).

## Limitations

- English-first lexicons and date/responsibility patterns.
- Single-request paste (multi-message thread import is deferred to [docs/ROADMAP.md](docs/ROADMAP.md)).

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md) for post-hackathon ideas.
