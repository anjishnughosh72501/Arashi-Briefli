import { performance } from 'node:perf_hooks';
import { pipeline } from '@huggingface/transformers';
import { classifyNliAdvisory, type NliLabel } from '../src/engine/nliAdvisory.ts';

interface NliSample {
  id: string;
  premise: string;
  hypothesis: string;
  expected: NliLabel;
  category: string;
}

const EVAL_DATASET: NliSample[] = [
  // Entailment
  {
    id: 'nli-01',
    premise: 'Build a 5 pages marketing website with a contact form.',
    hypothesis: 'Confirmed: 5 pages marketing website with a contact form.',
    expected: 'entailment',
    category: 'entailment',
  },
  {
    id: 'nli-02',
    premise: 'We need an ecommerce store with Stripe checkout and search.',
    hypothesis: 'Yes, Stripe checkout and search are both required.',
    expected: 'entailment',
    category: 'approval',
  },
  {
    id: 'nli-03',
    premise: 'Build a 5 pages website for our studio.',
    hypothesis: 'Looks good, approved! Go ahead.',
    expected: 'entailment',
    category: 'approval',
  },
  {
    id: 'nli-04',
    premise: 'Budget is $4,000 and launch by 15 March.',
    hypothesis: 'We agree to the $4,000 budget and 15 March launch.',
    expected: 'entailment',
    category: 'entailment',
  },
  {
    id: 'nli-05',
    premise: 'Client will provide all product photos and copy.',
    hypothesis: 'Our marketing team will send the copy and product images.',
    expected: 'entailment',
    category: 'indirect-reply',
  },
  {
    id: 'nli-06',
    premise: 'Build a mobile app for iOS and Android.',
    hypothesis: 'Both Apple and Google mobile platforms are needed.',
    expected: 'entailment',
    category: 'indirect-reply',
  },
  // Contradiction
  {
    id: 'nli-07',
    premise: 'Build a 5 pages website with budget $2,500.',
    hypothesis: 'Actually cancel that and change to $1,500 instead.',
    expected: 'contradiction',
    category: 'scope-conflict',
  },
  {
    id: 'nli-08',
    premise: 'Launch the redesigned site by 15 March.',
    hypothesis: 'We need it delivered by 30 April.',
    expected: 'contradiction',
    category: 'timeline-conflict',
  },
  {
    id: 'nli-09',
    premise: 'Deliver in 2 weeks.',
    hypothesis: 'Let us push the launch back to next quarter.',
    expected: 'contradiction',
    category: 'timeline-conflict',
  },
  {
    id: 'nli-10',
    premise: 'We need a 5 pages website with user login.',
    hypothesis: 'Drop user login and reduce to 3 pages.',
    expected: 'contradiction',
    category: 'scope-conflict',
  },
  {
    id: 'nli-11',
    premise: 'Build a React dashboard with Stripe billing.',
    hypothesis: 'We no longer want Stripe billing.',
    expected: 'contradiction',
    category: 'scope-conflict',
  },
  {
    id: 'nli-12',
    premise: 'Client will provide all copy and images.',
    hypothesis: 'Actually, we need you to write all the copy.',
    expected: 'contradiction',
    category: 'scope-conflict',
  },
  // Neutral
  {
    id: 'nli-13',
    premise: 'Build a modern website quickly.',
    hypothesis: 'Please also include multilingual French support.',
    expected: 'neutral',
    category: 'neutral',
  },
  {
    id: 'nli-14',
    premise: 'Build a dashboard for our sales team using React.',
    hypothesis: 'Our brand color is forest green.',
    expected: 'neutral',
    category: 'neutral',
  },
  {
    id: 'nli-15',
    premise: 'Need an ecommerce store with Stripe checkout.',
    hypothesis: 'Can we schedule a kickoff call on Tuesday?',
    expected: 'neutral',
    category: 'neutral',
  },
  {
    id: 'nli-16',
    premise: 'Create a 4 pages portfolio website.',
    hypothesis: 'We will host it on Netlify.',
    expected: 'neutral',
    category: 'neutral',
  },
  {
    id: 'nli-17',
    premise: 'Build an API for our inventory.',
    hypothesis: 'We have about 500 SKUs in the warehouse.',
    expected: 'neutral',
    category: 'neutral',
  },
  {
    id: 'nli-18',
    premise: 'Design a logo and brand kit.',
    hypothesis: 'We like minimal typography.',
    expected: 'neutral',
    category: 'neutral',
  },
];

function computeMetrics(preds: NliLabel[], gold: NliLabel[]) {
  const labels: NliLabel[] = ['entailment', 'neutral', 'contradiction'];
  let correct = 0;
  for (let i = 0; i < preds.length; i += 1) {
    if (preds[i] === gold[i]) correct += 1;
  }
  const accuracy = correct / gold.length;

  const perClass: Record<string, { p: number; r: number; f1: number }> = {};
  let macroF1 = 0;
  for (const lbl of labels) {
    let tp = 0;
    let fp = 0;
    let fn = 0;
    for (let i = 0; i < preds.length; i += 1) {
      if (preds[i] === lbl && gold[i] === lbl) tp += 1;
      else if (preds[i] === lbl && gold[i] !== lbl) fp += 1;
      else if (preds[i] !== lbl && gold[i] === lbl) fn += 1;
    }
    const p = tp + fp > 0 ? tp / (tp + fp) : 0;
    const r = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = p + r > 0 ? (2 * p * r) / (p + r) : 0;
    perClass[lbl] = { p, r, f1 };
    macroF1 += f1;
  }
  macroF1 /= labels.length;
  return { accuracy, macroF1, perClass };
}

function mapOnnxLabel(raw: string): NliLabel {
  const lower = raw.toLowerCase();
  if (lower.includes('entail')) return 'entailment';
  if (lower.includes('contradict')) return 'contradiction';
  return 'neutral';
}

async function main() {
  const gold = EVAL_DATASET.map((s) => s.expected);

  // 1. Deterministic baseline
  const detPreds: NliLabel[] = [];
  const tDet0 = performance.now();
  for (const sample of EVAL_DATASET) {
    detPreds.push(classifyNliAdvisory(sample.premise, sample.hypothesis).predictedLabel);
  }
  const detMs = (performance.now() - tDet0) / EVAL_DATASET.length;
  const detMetrics = computeMetrics(detPreds, gold);

  // 2. ONNX Xenova/nli-deberta-v3-xsmall (q8 quantized)
  const tLoad0 = performance.now();
  const classifier = await pipeline(
    'text-classification',
    'Xenova/nli-deberta-v3-xsmall',
    { dtype: 'q8' }
  );
  const initMs = performance.now() - tLoad0;

  const onnxPreds: NliLabel[] = [];
  const hybridPreds: NliLabel[] = [];
  const id2label = (classifier.model.config as { id2label?: Record<number, string> }).id2label ?? {
    0: 'contradiction',
    1: 'entailment',
    2: 'neutral',
  };
  const tOnnx0 = performance.now();
  for (const sample of EVAL_DATASET) {
    const encoded = classifier.tokenizer(sample.premise, {
      text_pair: sample.hypothesis,
      padding: true,
      truncation: true,
    });
    const { logits } = await classifier.model(encoded);
    const rawLogits = Array.from(logits.data as Float32Array);
    const maxLogit = Math.max(...rawLogits);
    const exps = rawLogits.map((v) => Math.exp(v - maxLogit));
    const sumExp = exps.reduce((a, b) => a + b, 0);
    const probs = exps.map((e) => e / sumExp);

    const ranked = probs
      .map((score, idx) => ({
        label: mapOnnxLabel(id2label[idx] ?? 'neutral'),
        score,
      }))
      .sort((a, b) => b.score - a.score);

    const top = ranked[0];
    const onnxLabel = top ? top.label : 'neutral';
    onnxPreds.push(onnxLabel);

    // Hybrid: if deterministic detects a concrete budget/scope/timeline conflict, enforce contradiction
    const det = classifyNliAdvisory(sample.premise, sample.hypothesis);
    if (det.predictedLabel === 'contradiction' && det.contradictionScore >= 0.45) {
      hybridPreds.push('contradiction');
    } else if (top && top.score < 0.55 && det.predictedLabel !== 'neutral') {
      hybridPreds.push(det.predictedLabel);
    } else {
      hybridPreds.push(onnxLabel);
    }
  }
  const onnxMs = (performance.now() - tOnnx0) / EVAL_DATASET.length;
  const onnxMetrics = computeMetrics(onnxPreds, gold);
  const hybridMetrics = computeMetrics(hybridPreds, gold);

  console.log(
    JSON.stringify(
      {
        datasetSize: EVAL_DATASET.length,
        model: 'Xenova/nli-deberta-v3-xsmall (dtype: q8)',
        initMs: Number(initMs.toFixed(1)),
        deterministic: {
          avgLatencyMs: Number(detMs.toFixed(3)),
          accuracy: Number((detMetrics.accuracy * 100).toFixed(1)),
          macroF1: Number((detMetrics.macroF1 * 100).toFixed(1)),
        },
        onnx: {
          avgLatencyMs: Number(onnxMs.toFixed(2)),
          accuracy: Number((onnxMetrics.accuracy * 100).toFixed(1)),
          macroF1: Number((onnxMetrics.macroF1 * 100).toFixed(1)),
        },
        hybrid: {
          avgLatencyMs: Number(onnxMs.toFixed(2)),
          accuracy: Number((hybridMetrics.accuracy * 100).toFixed(1)),
          macroF1: Number((hybridMetrics.macroF1 * 100).toFixed(1)),
        },
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
