import { detectConflicts } from './conflicts.ts';
import { evaluateMissingDecisions } from './decisions.ts';
import { detectProjectDomain, extractDomainSpecificItems } from './domains.ts';
import {
  extractConstraints,
  extractCounts,
  extractDates,
  extractDeliverables,
  extractFeatures,
  extractResponsibilities,
  extractVagueTerms,
  type CandidateMatch,
} from './extractors.ts';
import { splitSentences } from './segment.ts';
import type { Analysis, Item, Question } from './types.ts';
import { verifyEvidence } from './verify.ts';

export const ANALYSIS_ENGINE_VERSION = '2.0.0';
export const MAX_REQUEST_LENGTH = 20000;

export function analyzeRequest(
  rawOriginal: string,
  createdAt = new Date().toISOString()
): Analysis {
  const original =
    rawOriginal.length > MAX_REQUEST_LENGTH
      ? rawOriginal.slice(0, MAX_REQUEST_LENGTH)
      : rawOriginal;

  let seq = 1;
  const nextId = () => `item-${seq++}`;

  // Split into sentences (available for structural context & determinism)
  splitSentences(original);

  const domain = detectProjectDomain(original);

  // 1. Run all extractors on untouched original
  const candidates: CandidateMatch[] = [
    ...extractDeliverables(original, nextId),
    ...extractCounts(original, nextId),
    ...extractFeatures(original, nextId),
    ...extractConstraints(original, nextId),
    ...extractDates(original, nextId),
    ...extractResponsibilities(original, nextId),
    ...extractDomainSpecificItems(original, nextId),
    ...extractVagueTerms(original, nextId),
  ];

  // 2. Verify evidence on all extracted candidates first
  const verifiedExtracted: Item[] = [];
  const questionByItemId = new Map<string, string>();

  for (const candidate of candidates) {
    const verified = verifyEvidence(original, candidate.item);
    if (verified) {
      verifiedExtracted.push(verified);
      if (candidate.questionText && verified.status !== 'confirmed') {
        questionByItemId.set(verified.id, candidate.questionText);
      }
    }
  }

  // 3. Detect contradictions / conflicts among extracted items & request text
  const conflictCandidates = detectConflicts(original, verifiedExtracted, nextId);
  for (const conflict of conflictCandidates) {
    const verified = verifyEvidence(original, conflict.item);
    if (verified) {
      verifiedExtracted.push(verified);
      if (conflict.questionText) {
        questionByItemId.set(verified.id, conflict.questionText);
      }
    }
  }

  // 4. Evaluate 12-key decision checklist against confirmed items
  const confirmedItems = verifiedExtracted.filter((i) => i.status === 'confirmed');
  const missingDecisions = evaluateMissingDecisions(original, confirmedItems, nextId);

  const allItems: Item[] = [...verifiedExtracted];
  for (const { item, questionText } of missingDecisions) {
    const verified = verifyEvidence(original, item);
    if (verified) {
      allItems.push(verified);
      questionByItemId.set(verified.id, questionText);
    }
  }

  // 5. Build questions for Conflict, Unclear, and Missing items only, sorted by priority then appearance
  const itemOrder = new Map<string, number>();
  allItems.forEach((item, index) => itemOrder.set(item.id, index));

  const questions: Question[] = [];
  for (const item of allItems) {
    if (item.status === 'confirmed') continue;
    const text = questionByItemId.get(item.id);
    if (!text) continue;
    questions.push({
      id: `q-${item.id}`,
      itemId: item.id,
      priority: item.priority ?? 2,
      text,
    });
  }

  const itemById = new Map(allItems.map((i) => [i.id, i]));
  questions.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    const itemA = itemById.get(a.itemId);
    const itemB = itemById.get(b.itemId);
    const startA = itemA?.evidence?.start ?? Number.MAX_SAFE_INTEGER;
    const startB = itemB?.evidence?.start ?? Number.MAX_SAFE_INTEGER;
    if (startA !== startB) return startA - startB;
    return (itemOrder.get(a.itemId) ?? 0) - (itemOrder.get(b.itemId) ?? 0);
  });

  return {
    original,
    items: allItems,
    questions,
    createdAt,
    engineVersion: ANALYSIS_ENGINE_VERSION,
    domain,
  };
}
