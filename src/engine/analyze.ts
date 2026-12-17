import type { Analysis, DecisionKey, Item, Question } from './types';
import { verifyEvidence } from './verify';

const DELIVERABLE_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  { label: 'landing page', pattern: /\blanding pages?\b/gi },
  { label: 'web app', pattern: /\bweb apps?\b/gi },
  { label: 'mobile app', pattern: /\bmobile apps?\b/gi },
  { label: 'ecommerce store', pattern: /\be-?commerce stores?\b/gi },
  { label: 'brand kit', pattern: /\bbrand kits?\b/gi },
  { label: 'website', pattern: /\bwebsites?\b/gi },
  { label: 'logo', pattern: /\blogos?\b/gi },
  { label: 'dashboard', pattern: /\bdashboards?\b/gi },
  { label: 'blog', pattern: /\bblogs?\b/gi },
  { label: 'API', pattern: /\bAPIs?\b/g },
];

const VAGUE_PATTERNS: Array<{
  term: string;
  pattern: RegExp;
  reason: string;
  question: string;
  priority: 1 | 2 | 3;
}> = [
  {
    term: 'modern',
    pattern: /\bmodern\b/gi,
    reason: '"modern" has no concrete visual or functional reference.',
    question:
      'What does "modern" look like to you? Can you share 2–3 reference websites?',
    priority: 2,
  },
  {
    term: 'quickly',
    pattern: /\bquickly\b/gi,
    reason: '"quickly" does not specify a target date or timeframe.',
    question: 'What specific launch date or timeframe do you mean by "quickly"?',
    priority: 1,
  },
  {
    term: 'asap',
    pattern: /\basap\b/gi,
    reason: '"ASAP" is not a concrete deadline.',
    question: 'What is the exact target date you need this delivered by?',
    priority: 1,
  },
  {
    term: 'soon',
    pattern: /\bsoon\b/gi,
    reason: '"soon" is ambiguous without a calendar date.',
    question: 'Which specific date or week are you aiming for?',
    priority: 1,
  },
  {
    term: 'simple',
    pattern: /\bsimple\b/gi,
    reason: '"simple" does not define which pages or features are included or excluded.',
    question: 'Which specific pages and features are essential for it to feel "simple"?',
    priority: 1,
  },
  {
    term: 'clean',
    pattern: /\bclean\b/gi,
    reason: '"clean" is subjective without layout or style examples.',
    question: 'Could you share examples of designs you consider "clean"?',
    priority: 2,
  },
];

const CORE_DECISIONS: Array<{
  key: DecisionKey;
  title: string;
  priority: 1 | 2 | 3;
  question: string;
}> = [
  {
    key: 'pages',
    title: 'Pages or screens',
    priority: 1,
    question: 'Which specific pages or screens need to be included?',
  },
  {
    key: 'features',
    title: 'Core features',
    priority: 1,
    question: 'What core features or user actions must the project support?',
  },
  {
    key: 'deadline',
    title: 'Deadline & milestones',
    priority: 1,
    question: 'What is your target launch date or deadline?',
  },
  {
    key: 'budget',
    title: 'Budget or pricing basis',
    priority: 1,
    question: 'What budget range or pricing basis are you working with?',
  },
  {
    key: 'content_owner',
    title: 'Content owner & format',
    priority: 2,
    question: 'Who will provide the text, images, and other content, and when?',
  },
  {
    key: 'definition_of_done',
    title: 'Definition of done',
    priority: 2,
    question: 'How will we both agree the project is complete and ready for launch?',
  },
];

export function analyzeRequest(
  original: string,
  createdAt = new Date().toISOString()
): Analysis {
  const rawItems: Item[] = [];
  const questionMap = new Map<string, Question>();
  let seq = 1;

  // 1. Extract basic deliverables
  for (const { label, pattern } of DELIVERABLE_PATTERNS) {
    pattern.lastIndex = 0;
    const match = pattern.exec(original);
    if (match && match.index !== undefined) {
      const start = match.index;
      const text = match[0];
      const end = start + text.length;
      rawItems.push({
        id: `item-${seq++}`,
        category: 'deliverable',
        status: 'confirmed',
        title: `Deliverable: ${label}`,
        detail: text,
        evidence: { doc: 'request', start, end, text },
        source: 'rules',
      });
    }
  }

  // 2. Extract basic vague terms
  for (const entry of VAGUE_PATTERNS) {
    entry.pattern.lastIndex = 0;
    const match = entry.pattern.exec(original);
    if (match && match.index !== undefined) {
      const start = match.index;
      const text = match[0];
      const end = start + text.length;
      const itemId = `item-${seq++}`;
      rawItems.push({
        id: itemId,
        category: 'vague_term',
        status: 'unclear',
        title: `Unclear term: "${text}"`,
        detail: text,
        reason: entry.reason,
        priority: entry.priority,
        evidence: { doc: 'request', start, end, text },
        source: 'rules',
      });
      questionMap.set(itemId, {
        id: `q-${itemId}`,
        itemId,
        priority: entry.priority,
        text: entry.question,
      });
    }
  }

  // 3. Emit Missing decisions (Phase 1 walking skeleton checks core decisions)
  for (const decision of CORE_DECISIONS) {
    const itemId = `item-${seq++}`;
    rawItems.push({
      id: itemId,
      category: 'decision',
      status: 'missing',
      title: decision.title,
      detail: 'To be confirmed',
      decisionKey: decision.key,
      priority: decision.priority,
      evidence: null,
      source: 'rules',
    });
    questionMap.set(itemId, {
      id: `q-${itemId}`,
      itemId,
      priority: decision.priority,
      text: decision.question,
    });
  }

  // 4. Enforce verifyEvidence on every item
  const verifiedItems: Item[] = [];
  for (const item of rawItems) {
    const verified = verifyEvidence(original, item);
    if (verified) {
      verifiedItems.push(verified);
    } else {
      questionMap.delete(item.id);
    }
  }

  const questions = Array.from(questionMap.values()).sort(
    (a, b) => a.priority - b.priority
  );

  return {
    original,
    items: verifiedItems,
    questions,
    createdAt,
  };
}
