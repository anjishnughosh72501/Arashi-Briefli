export type NliLabel = 'entailment' | 'neutral' | 'contradiction';

export interface NliAdvisoryResult {
  modelId: string;
  mode: 'advisory-local' | 'onnx-nli';
  predictedLabel: NliLabel;
  entailmentScore: number;
  neutralScore: number;
  contradictionScore: number;
  reason: string;
  latencyMs: number;
}

export const NLI_MODEL_ID = 'cross-encoder/nli-MiniLM2-L6-H768';
export const NLI_ENTAILMENT_THRESHOLD = 0.7;
export const NLI_CONTRADICTION_THRESHOLD = 0.6;

const CONTRADICTION_CUES =
  /\b(?:instead|cancel|remove|drop|no longer|never mind|actually no|change to|push back|delay|postpone|reduce|cut|without)\b/i;

const AFFIRMATION_CUES =
  /\b(?:looks good|approved?|agreed|confirmed?|sounds good|works for (?:us|me)|go ahead|lgtm)\b/i;

const BUDGET_REGEX = /(?:\$|£|€)\s?\d+(?:,\d{3})*(?:\.\d{1,2})?/g;
const PAGE_COUNT_REGEX = /\b(\d+)\s+(pages?|screens?|views?)\b/i;
const TIMELINE_REGEX =
  /\b(\d+\s+(?:days?|weeks?|months?)|(?:\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)))\b/i;

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
}

/**
 * Local NLI Advisory classifier inspired by Custodia's NliClassifier
 * (`cross-encoder/nli-MiniLM2-L6-H768`). Premise = original client request;
 * Hypothesis = live feedback or prompt. Outputs are advisory semantic
 * diagnostics; deterministic extraction rules remain authoritative.
 */
export function classifyNliAdvisory(
  premise: string,
  hypothesis: string
): NliAdvisoryResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const cleanPremise = premise.trim();
  const cleanHypothesis = hypothesis.trim();

  if (!cleanPremise || !cleanHypothesis) {
    return {
      modelId: NLI_MODEL_ID,
      mode: 'advisory-local',
      predictedLabel: 'neutral',
      entailmentScore: 0.15,
      neutralScore: 0.75,
      contradictionScore: 0.1,
      reason: 'Provide both a project request (premise) and feedback (hypothesis).',
      latencyMs: 0,
    };
  }

  let contradiction = 0.08;
  let entailment = 0.18;
  const reasons: string[] = [];

  // 1. Explicit contradiction / reversal cues
  if (CONTRADICTION_CUES.test(cleanHypothesis)) {
    contradiction += 0.58;
    reasons.push('Feedback contains a scope/schedule reversal or change cue.');
  }

  // 2. Budget conflict check
  const premiseBudgets = cleanPremise.match(BUDGET_REGEX) ?? [];
  const hypBudgets = cleanHypothesis.match(BUDGET_REGEX) ?? [];
  if (
    premiseBudgets.length > 0 &&
    hypBudgets.length > 0 &&
    premiseBudgets[0] !== hypBudgets[0]
  ) {
    contradiction += 0.55;
    reasons.push(
      `Budget figure (${hypBudgets[0]}) differs from premise (${premiseBudgets[0]}).`
    );
  }

  // 3. Page/screen count conflict or match
  const premiseCount = cleanPremise.match(PAGE_COUNT_REGEX);
  const hypCount = cleanHypothesis.match(PAGE_COUNT_REGEX);
  if (premiseCount && hypCount) {
    if (premiseCount[1] !== hypCount[1]) {
      contradiction += 0.52;
      reasons.push(
        `Scope count (${hypCount[0]}) differs from premise (${premiseCount[0]}).`
      );
    } else {
      entailment += 0.42;
      reasons.push(`Confirms stated scope count (${hypCount[0]}).`);
    }
  }

  // 4. Timeline / deadline conflict or match
  const premiseTimeline = cleanPremise.match(TIMELINE_REGEX);
  const hypTimeline = cleanHypothesis.match(TIMELINE_REGEX);
  if (premiseTimeline?.[1] && hypTimeline?.[1]) {
    if (premiseTimeline[1].toLowerCase() !== hypTimeline[1].toLowerCase()) {
      contradiction += 0.5;
      reasons.push(
        `Timeline (${hypTimeline[1]}) differs from premise (${premiseTimeline[1]}).`
      );
    } else {
      entailment += 0.35;
      reasons.push(`Confirms stated timeline (${hypTimeline[1]}).`);
    }
  }

  // 5. Explicit affirmation / approval cues (when no contradiction cue)
  if (
    AFFIRMATION_CUES.test(cleanHypothesis) &&
    contradiction < NLI_CONTRADICTION_THRESHOLD
  ) {
    entailment += 0.52;
    reasons.push('Feedback expresses explicit approval or confirmation.');
  }

  // 6. Lexical overlap between premise and hypothesis
  const pTokens = tokenize(cleanPremise);
  const hTokens = tokenize(cleanHypothesis);
  let overlap = 0;
  for (const tok of hTokens) {
    if (pTokens.has(tok)) overlap += 1;
  }
  const overlapRatio = hTokens.size > 0 ? overlap / hTokens.size : 0;

  if (overlapRatio >= 0.45 && contradiction < NLI_CONTRADICTION_THRESHOLD) {
    entailment += 0.56;
    reasons.push('High semantic alignment with the original request.');
  } else if (overlapRatio > 0 && contradiction < NLI_CONTRADICTION_THRESHOLD) {
    entailment += overlapRatio * 0.45;
  }

  // Normalize to 3-class probability distribution
  const rawNeutral = Math.max(0.12, 1.0 - Math.min(0.88, contradiction + entailment));
  const total = entailment + rawNeutral + contradiction;
  const eScore = Number((entailment / total).toFixed(3));
  const cScore = Number((contradiction / total).toFixed(3));
  const nScore = Number(Math.max(0, 1 - eScore - cScore).toFixed(3));

  let predictedLabel: NliLabel = 'neutral';
  if (cScore >= NLI_CONTRADICTION_THRESHOLD || (cScore > eScore && cScore > nScore)) {
    predictedLabel = 'contradiction';
  } else if (eScore >= NLI_ENTAILMENT_THRESHOLD || (eScore > cScore && eScore > nScore)) {
    predictedLabel = 'entailment';
  }

  if (reasons.length === 0) {
    reasons.push(
      predictedLabel === 'neutral'
        ? 'Introduces new details or unsettled conditions not stated in the original request.'
        : 'Aligned with the original request.'
    );
  }

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    modelId: NLI_MODEL_ID,
    mode: 'advisory-local',
    predictedLabel,
    entailmentScore: eScore,
    neutralScore: nScore,
    contradictionScore: cScore,
    reason: reasons.join(' '),
    latencyMs: Number((t1 - t0).toFixed(2)),
  };
}
