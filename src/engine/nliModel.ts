import {
  classifyNliAdvisory,
  type NliAdvisoryResult,
  type NliLabel,
} from './nliAdvisory.ts';

export const ONNX_NLI_MODEL_ID = 'Xenova/nli-deberta-v3-xsmall';
export const ONNX_CONFIDENCE_THRESHOLD = 0.55;

export interface NliProgress {
  status: string;
  progress?: number;
}

type WorkerOutMessage =
  | { type: 'progress'; status: string; progress?: number }
  | { type: 'ready' }
  | {
      type: 'result';
      requestId: number;
      scores: { entailment: number; neutral: number; contradiction: number };
      latencyMs: number;
    }
  | { type: 'error'; requestId?: number; error: string };

let workerInstance: Worker | null = null;
let nextRequestId = 1;
const pendingRequests = new Map<
  number,
  {
    resolve: (res: NliAdvisoryResult) => void;
    premise: string;
    hypothesis: string;
  }
>();

function getWorker(onProgress?: (p: NliProgress) => void): Worker | null {
  if (typeof Worker === 'undefined') return null;
  if (workerInstance) return workerInstance;

  try {
    workerInstance = new Worker(new URL('../workers/nliWorker.ts', import.meta.url), {
      type: 'module',
    });
    workerInstance.addEventListener('message', (event: MessageEvent<WorkerOutMessage>) => {
      const msg = event.data;
      if (msg.type === 'progress') {
        onProgress?.({ status: msg.status, progress: msg.progress });
        return;
      }
      if (msg.type === 'ready') {
        onProgress?.({ status: 'ready', progress: 100 });
        return;
      }
      if (msg.type === 'result') {
        const entry = pendingRequests.get(msg.requestId);
        if (!entry) return;
        pendingRequests.delete(msg.requestId);

        const { entailment, neutral, contradiction } = msg.scores;
        const det = classifyNliAdvisory(entry.premise, entry.hypothesis);
        let predictedLabel: NliLabel = 'neutral';
        const maxScore = Math.max(entailment, neutral, contradiction);

        if (det.predictedLabel === 'contradiction' && det.contradictionScore >= 0.45) {
          predictedLabel = 'contradiction';
        } else if (maxScore < ONNX_CONFIDENCE_THRESHOLD) {
          predictedLabel = 'neutral';
        } else if (contradiction >= entailment && contradiction >= neutral) {
          predictedLabel = 'contradiction';
        } else if (entailment >= contradiction && entailment >= neutral) {
          predictedLabel = 'entailment';
        }

        const reason =
          maxScore < ONNX_CONFIDENCE_THRESHOLD
            ? 'Low-confidence ONNX prediction; treating as uncertain advisory.'
            : `Local ONNX DeBERTa NLI (${predictedLabel}, ${(maxScore * 100).toFixed(0)}% confidence).`;

        entry.resolve({
          modelId: ONNX_NLI_MODEL_ID,
          mode: 'onnx-nli',
          predictedLabel,
          entailmentScore: entailment,
          neutralScore: neutral,
          contradictionScore: contradiction,
          reason,
          latencyMs: msg.latencyMs,
        });
        return;
      }
      if (msg.type === 'error') {
        if (msg.requestId !== undefined) {
          const entry = pendingRequests.get(msg.requestId);
          if (entry) {
            pendingRequests.delete(msg.requestId);
            entry.resolve(classifyNliAdvisory(entry.premise, entry.hypothesis));
          }
        } else {
          for (const [id, entry] of pendingRequests.entries()) {
            pendingRequests.delete(id);
            entry.resolve(classifyNliAdvisory(entry.premise, entry.hypothesis));
          }
        }
      }
    });
    return workerInstance;
  } catch {
    return null;
  }
}

export function cancelPendingNli(): void {
  for (const [id, entry] of pendingRequests.entries()) {
    pendingRequests.delete(id);
    entry.resolve(classifyNliAdvisory(entry.premise, entry.hypothesis));
  }
}

export function disposeNliModel(): void {
  cancelPendingNli();
  if (workerInstance) {
    workerInstance.postMessage({ type: 'dispose' });
    workerInstance.terminate();
    workerInstance = null;
  }
}

export async function classifyWithNliModel(
  premise: string,
  hypothesis: string,
  options?: { useOnnx?: boolean; onProgress?: (p: NliProgress) => void }
): Promise<NliAdvisoryResult> {
  const cleanPremise = premise.trim();
  const cleanHypothesis = hypothesis.trim();
  if (!options?.useOnnx || !cleanPremise || !cleanHypothesis) {
    return classifyNliAdvisory(premise, hypothesis);
  }

  const worker = getWorker(options.onProgress);
  if (!worker) {
    return classifyNliAdvisory(premise, hypothesis);
  }

  cancelPendingNli();
  const requestId = nextRequestId++;

  return new Promise<NliAdvisoryResult>((resolve) => {
    const timer =
      typeof window !== 'undefined'
        ? window.setTimeout(() => {
            if (pendingRequests.has(requestId)) {
              pendingRequests.delete(requestId);
              resolve(classifyNliAdvisory(premise, hypothesis));
            }
          }, 30000)
        : null;

    pendingRequests.set(requestId, {
      premise,
      hypothesis,
      resolve: (res) => {
        if (timer !== null && typeof window !== 'undefined') {
          window.clearTimeout(timer);
        }
        resolve(res);
      },
    });

    worker.postMessage({
      type: 'classify',
      requestId,
      premise: cleanPremise,
      hypothesis: cleanHypothesis,
    });
  });
}
