import { DECISION_CHECKLIST } from './decisions.ts';
import type { Analysis, DecisionKey } from './types.ts';

export interface ReadinessResult {
  score: number;
  settledWeight: number;
  totalWeight: number;
  p1Total: number;
  p1Settled: number;
  readyToQuote: boolean;
  formulaText: string;
}

const PRIORITY_WEIGHTS: Record<1 | 2 | 3, number> = {
  1: 3,
  2: 2,
  3: 1,
};

export function calculateReadiness(analysis: Analysis): ReadinessResult {
  const unsettledKeys = new Set<DecisionKey>(
    analysis.items
      .filter((i) => (i.status === 'missing' || i.status === 'conflict') && i.decisionKey)
      .map((i) => i.decisionKey!)
  );
  const hasConflicts = analysis.items.some((i) => i.status === 'conflict');
  const hasUnclear = analysis.items.some((i) => i.status === 'unclear');

  let totalWeight = 0;
  let settledWeight = 0;
  let p1Total = 0;
  let p1Settled = 0;

  for (const def of DECISION_CHECKLIST) {
    const weight = PRIORITY_WEIGHTS[def.priority];
    totalWeight += weight;
    const isSettled = !unsettledKeys.has(def.key);
    if (isSettled) {
      settledWeight += weight;
    }
    if (def.priority === 1) {
      p1Total += 1;
      if (isSettled) {
        p1Settled += 1;
      }
    }
  }

  const score = totalWeight > 0 ? Math.round((settledWeight / totalWeight) * 100) : 0;
  const readyToQuote = p1Total > 0 && p1Settled === p1Total && !hasConflicts && !hasUnclear;

  return {
    score,
    settledWeight,
    totalWeight,
    p1Total,
    p1Settled,
    readyToQuote,
    formulaText: `Score = settled weights (${settledWeight}) / total weights (${totalWeight}) · Weights: P1=3, P2=2, P3=1`,
  };
}
