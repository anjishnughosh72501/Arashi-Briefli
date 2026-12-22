import {
  AutoModelForSequenceClassification,
  AutoTokenizer,
} from '@huggingface/transformers';

const MODEL_ID = 'Xenova/nli-deberta-v3-xsmall';

type NliWorkerRequest =
  | { type: 'init' }
  | { type: 'classify'; requestId: number; premise: string; hypothesis: string }
  | { type: 'dispose' };

type TokenizerFn = Awaited<ReturnType<typeof AutoTokenizer.from_pretrained>>;
type ClassifierModel = Awaited<
  ReturnType<typeof AutoModelForSequenceClassification.from_pretrained>
>;

let tokenizer: TokenizerFn | null = null;
let model: ClassifierModel | null = null;
let loadingPromise: Promise<void> | null = null;
let latestRequestId = 0;

function mapLabel(raw: string): 'entailment' | 'neutral' | 'contradiction' {
  const lower = raw.toLowerCase();
  if (lower.includes('entail')) return 'entailment';
  if (lower.includes('contradict')) return 'contradiction';
  return 'neutral';
}

async function ensureLoaded() {
  if (tokenizer && model) return;
  if (loadingPromise) {
    await loadingPromise;
    return;
  }

  loadingPromise = (async () => {
    const progress_callback = (info: {
      status?: string;
      progress?: number;
      file?: string;
    }) => {
      self.postMessage({
        type: 'progress',
        status: info.status ?? 'loading',
        progress: typeof info.progress === 'number' ? Math.round(info.progress) : undefined,
        file: info.file,
      });
    };

    tokenizer = await AutoTokenizer.from_pretrained(MODEL_ID, {
      progress_callback,
    });
    model = await AutoModelForSequenceClassification.from_pretrained(MODEL_ID, {
      dtype: 'q8',
      progress_callback,
    });
    self.postMessage({ type: 'ready' });
  })();

  try {
    await loadingPromise;
  } catch (err) {
    loadingPromise = null;
    throw err;
  }
}

self.addEventListener('message', async (event: MessageEvent<NliWorkerRequest>) => {
  const msg = event.data;

  if (msg.type === 'dispose') {
    tokenizer = null;
    model = null;
    loadingPromise = null;
    return;
  }

  if (msg.type === 'init') {
    try {
      await ensureLoaded();
    } catch (err) {
      self.postMessage({
        type: 'error',
        error: err instanceof Error ? err.message : 'Failed to load ONNX NLI model.',
      });
    }
    return;
  }

  if (msg.type === 'classify') {
    latestRequestId = Math.max(latestRequestId, msg.requestId);
    try {
      const t0 = performance.now();
      await ensureLoaded();

      // Cancel obsolete requests if a newer one arrived while loading
      if (msg.requestId < latestRequestId || !tokenizer || !model) {
        return;
      }

      const encoded = tokenizer(msg.premise, {
        text_pair: msg.hypothesis,
        padding: true,
        truncation: true,
      });
      const { logits } = await model(encoded);

      if (msg.requestId < latestRequestId) {
        return;
      }

      const rawLogits = Array.from(logits.data as Float32Array);
      const maxLogit = Math.max(...rawLogits);
      const exps = rawLogits.map((v) => Math.exp(v - maxLogit));
      const sumExp = exps.reduce((a, b) => a + b, 0);
      const probs = exps.map((e) => e / sumExp);

      const id2label = (model.config as { id2label?: Record<number, string> }).id2label ?? {
        0: 'contradiction',
        1: 'entailment',
        2: 'neutral',
      };

      const scores = {
        entailment: 0,
        neutral: 0,
        contradiction: 0,
      };
      probs.forEach((prob, idx) => {
        const mapped = mapLabel(id2label[idx] ?? 'neutral');
        scores[mapped] = Number(prob.toFixed(3));
      });

      const latencyMs = Number((performance.now() - t0).toFixed(2));
      self.postMessage({
        type: 'result',
        requestId: msg.requestId,
        scores,
        latencyMs,
      });
    } catch (err) {
      self.postMessage({
        type: 'error',
        requestId: msg.requestId,
        error: err instanceof Error ? err.message : 'ONNX NLI inference failed.',
      });
    }
  }
});
