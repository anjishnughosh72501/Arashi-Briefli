import { classifySentencePolarity } from './extractors.ts';
import { verifyEvidence } from './verify.ts';
import type { Analysis, DecisionKey, Item } from './types.ts';

export interface AiAssistResponse {
  items: Item[];
  fallback: boolean;
  notice?: string;
}

export async function fetchAiAssist(
  original: string
): Promise<{ items: Item[]; notice: string | null }> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15000);
    const res = await fetch('/api/analyse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: original }),
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (!res.ok) {
      return {
        items: [],
        notice: 'AI assist unavailable. Showing local rules result.',
      };
    }

    const data = (await res.json()) as AiAssistResponse;
    const verified: Item[] = [];
    for (const item of data.items ?? []) {
      const checked = verifyEvidence(original, { ...item, source: 'ai' });
      if (checked) verified.push(checked);
    }

    return {
      items: verified,
      notice: data.notice ?? null,
    };
  } catch {
    return {
      items: [],
      notice: 'AI assist timed out or failed. Showing local rules result.',
    };
  }
}

export function mergeAiItems(analysis: Analysis, aiItems: Item[]): Analysis {
  if (aiItems.length === 0) return analysis;

  const sanitizedAi = aiItems
    .filter((item) => item.evidence !== null)
    .map((item) => {
      const ev = item.evidence!;
      const polarity = classifySentencePolarity(analysis.original, ev.start, ev.end);
      if (polarity === 'negated' || polarity === 'background') {
        return { ...item, status: 'excluded' as const, polarity };
      }
      if ((polarity === 'tentative' || polarity === 'question') && item.status === 'confirmed') {
        return { ...item, status: 'unclear' as const, polarity };
      }
      return { ...item, polarity };
    });

  const existingQuotes = new Set(
    analysis.items
      .filter((i) => i.evidence !== null)
      .map((i) => `${i.evidence!.start}:${i.evidence!.end}`)
  );

  const uniqueAi = sanitizedAi.filter((item) => {
    if (!item.evidence) return false;
    const key = `${item.evidence.start}:${item.evidence.end}`;
    if (existingQuotes.has(key)) return false;
    existingQuotes.add(key);
    return true;
  });

  if (uniqueAi.length === 0) return analysis;

  // Resolve matching Missing entries when AI confirms a decisionKey
  const confirmedDecisionKeys = new Set<DecisionKey>(
    uniqueAi
      .filter((i) => i.status === 'confirmed' && i.decisionKey)
      .map((i) => i.decisionKey!)
  );

  const removedMissingIds = new Set<string>();
  const remainingItems = analysis.items.filter((item) => {
    if (
      item.status === 'missing' &&
      item.decisionKey &&
      confirmedDecisionKeys.has(item.decisionKey)
    ) {
      removedMissingIds.add(item.id);
      return false;
    }
    return true;
  });

  const remainingQuestions = analysis.questions.filter(
    (q) => !removedMissingIds.has(q.itemId)
  );

  return {
    ...analysis,
    items: [...remainingItems, ...uniqueAi],
    questions: remainingQuestions,
  };
}
