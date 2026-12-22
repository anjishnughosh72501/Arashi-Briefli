# Round 2 Feature Commitments

These are the three highest-impact improvements ready for demonstration in Round 2:

1. **Interactive Evidence Inspector & Modality-Aware Extraction**
   - Clicking any extracted requirement highlights the exact verbatim quote (`source.slice(start, end) === evidence.text`) and opens an inline Evidence Inspector showing classification, priority, reasoning, and linked clarification question.
   - Negated statements (`"We do NOT need user authentication"`) are excluded from confirmed scope, and tentative/hypothetical statements (`"We might add a blog"`, `"Maybe launch by 15 March"`) are surfaced as `Unclear` with targeted questions.

2. **Hybrid Local-First ONNX NLI Advisory (`Xenova/nli-deberta-v3-xsmall`)**
   - Runs quantized transformer NLI inside a dedicated Web Worker (`src/workers/nliWorker.ts`) with lazy loading, progress reporting, request cancellation, and automatic fallback to deterministic rules (`advisory-local`).
   - Benchmarked at **83.3% accuracy** (vs 77.8% rules-only) at **10.5 ms** inference latency, while remaining strictly advisory so `verifyEvidence()` is never bypassed.

3. **Editorial Design System & End-to-End Triage Workflow**
   - Redesigned warm off-white, deep forest green, and charcoal design system (`src/styles/tokens.css`) with light/dark mode contrast.
   - Priority-grouped clarification questions (`P1`/`P2`/`P3`) with resolve/reopen tracking, per-section brief edit tracking with reset, review & ticket status filters, and a 9-section Send-Ready Project Pack with `.md` download.
