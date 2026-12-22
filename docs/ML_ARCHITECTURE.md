# ML Architecture — Local ONNX NLI Integration

## 1. Design Goals
- **Advisory-Only:** ML outputs never confirm requirements independently, modify `originalRequest`, fabricate evidence, close `P1` blockers, or bypass `verifyEvidence()`.
- **Local-First & Zero Server Cost:** Inference runs in the browser via a dedicated Web Worker using quantized ONNX weights.
- **Graceful Degradation:** If `Worker` is unsupported, model download fails, or inference times out, BriefReady seamlessly falls back to deterministic `classifyNliAdvisory()` (`mode: 'advisory-local'`).
- **Honest Mode Reporting:** Results explicitly report `mode: 'advisory-local'` or `mode: 'onnx-nli'`.

## 2. Model Selection & Compatibility Verification
- **Selected Model:** `Xenova/nli-deberta-v3-xsmall` (3-class Natural Language Inference: `entailment`, `neutral`, `contradiction`), quantized (`dtype: 'q8'`) via `@huggingface/transformers`.
- **Important Compatibility Finding:** Passing `{ text, text_pair }` or `{ text_pair }` directly to `pipeline('text-classification')` in Transformers.js v3 ignored `text_pair` and evaluated only the premise (collapsing accuracy to 22.2%–33.3%). Using `AutoTokenizer` with `tokenizer(premise, { text_pair: hypothesis, padding: true, truncation: true })` and `AutoModelForSequenceClassification` resolved this and raised accuracy to **83.3%**.
- **Embeddings Decision (`Xenova/all-MiniLM-L6-v2`):** Evaluated and **intentionally deferred**. A single quantized ONNX NLI model + deterministic keyword/date/budget rules already covers contradiction, approval, and indirect reply detection without doubling browser memory and download footprint.

## 3. Worker & Fallback Architecture
- **`src/workers/nliWorker.ts`:**
  - Lazy-loads `AutoTokenizer` and `AutoModelForSequenceClassification` (`dtype: 'q8'`) only when the user enables ONNX NLI.
  - Emits download/initialization progress events (`progress`, `ready`, `result`, `error`).
  - Cancels obsolete in-flight requests using monotonically increasing `requestId`.
  - Supports `dispose` to release model references.
- **`src/engine/nliModel.ts`:**
  - Manages the Web Worker singleton, 30s timeout guard, cancellation (`cancelPendingNli()`), and confidence threshold (`ONNX_CONFIDENCE_THRESHOLD = 0.55`).
  - Low-confidence predictions (`< 0.55`) are surfaced as uncertain `neutral` advisories rather than definitive classifications.
  - Hybrid guardrail: if deterministic rules detect an explicit budget/scope/timeline conflict (`contradictionScore >= 0.45`), contradiction is preserved.
- **`src/engine/nliAdvisory.ts`:**
  - Instant (`< 0.1 ms`) synchronous deterministic fallback (`mode: 'advisory-local'`).

## 4. Measured Benchmark Results (`scripts/evalNli.ts`, 18 Labelled Scoping Pairs)

| Approach | Warm Init (ms) | Avg Latency (ms) | Accuracy | Macro F1 |
| :--- | :---: | :---: | :---: | :---: |
| Deterministic (`classifyNliAdvisory`) | 0 ms | 0.068 ms | 77.8% | 78.3% |
| ONNX (`Xenova/nli-deberta-v3-xsmall`, q8) | 1,077.7 ms | 10.50 ms | 83.3% | 81.6% |
| Hybrid (ONNX + deterministic guardrails) | 1,077.7 ms | 10.50 ms | 83.3% | 81.6% |

*(Note: Initial cold model download from Hugging Face in Node took ~259s including network fetch; warm load from cache took ~1.08s.)*

## 5. Known Limitations
- Cold-start download requires network access on first use to fetch quantized ONNX weights into browser cache; subsequent runs work offline.
- Long multi-sentence requests may exceed typical short-context NLI focus; premise/hypothesis pairs work best when scoped to individual requirements or feedback statements.
