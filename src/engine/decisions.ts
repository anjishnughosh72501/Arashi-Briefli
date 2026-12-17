import type { DecisionKey, Item } from './types.ts';

export interface DecisionDefinition {
  key: DecisionKey;
  title: string;
  priority: 1 | 2 | 3;
  question: string;
  settledPattern?: RegExp;
}

export const DECISION_CHECKLIST: DecisionDefinition[] = [
  // P1 — blocks a quote or estimate
  {
    key: 'pages',
    title: 'Pages or screens',
    priority: 1,
    question: 'Which specific pages or screens need to be included?',
    settledPattern: /\b(?:home|about|contact|pricing|checkout|landing)\s+page\b/i,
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
  // P2 — blocks design or build
  {
    key: 'content_owner',
    title: 'Content owner & format',
    priority: 2,
    question: 'Who will provide the text, images, and other content, and when?',
  },
  {
    key: 'visual_references',
    title: 'Visual references',
    priority: 2,
    question: 'Can you share 2–3 reference sites, brand guidelines, or Figma links?',
    settledPattern:
      /https?:\/\/|figma\.com|dribbble\.com|behance\.net|\bbrand guidelines?\b/i,
  },
  {
    key: 'platform',
    title: 'Platform or technology',
    priority: 2,
    question: 'Do you have a preferred platform, CMS, or tech stack?',
  },
  {
    key: 'approvers',
    title: 'Approvers & sign-off',
    priority: 2,
    question: 'Who will review and give final sign-off on deliverables?',
    settledPattern:
      /\b(?:approver|sign[- ]off|stakeholder|CEO|founder|director)\s+(?:will|reviews?|approves?)\b/i,
  },
  {
    key: 'revisions',
    title: 'Revision rounds',
    priority: 2,
    question: 'How many rounds of revisions should be included in the scope?',
  },
  {
    key: 'definition_of_done',
    title: 'Definition of done',
    priority: 2,
    question: 'How will we both agree the project is complete and ready for launch?',
    settledPattern:
      /\b(?:definition of done|acceptance criteria|launch criteria|done when)\b/i,
  },
  // P3 — useful but can wait
  {
    key: 'hosting_domain',
    title: 'Hosting & domain',
    priority: 3,
    question:
      'Do you already have a domain and hosting provider, or should we set those up?',
  },
  {
    key: 'support',
    title: 'Post-launch support',
    priority: 3,
    question: 'Will you need ongoing maintenance or post-launch support after delivery?',
    settledPattern:
      /\b(?:post[- ]launch support|ongoing support|maintenance|retainer)\b/i,
  },
];

export function evaluateMissingDecisions(
  original: string,
  confirmedItems: Item[],
  nextId: () => string
): Array<{ item: Item; questionText: string }> {
  const settledKeys = new Set<DecisionKey>();
  for (const item of confirmedItems) {
    if (item.decisionKey) {
      settledKeys.add(item.decisionKey);
    }
  }

  const missing: Array<{ item: Item; questionText: string }> = [];

  for (const def of DECISION_CHECKLIST) {
    const isSettledByItem = settledKeys.has(def.key);
    const isSettledByPattern = def.settledPattern
      ? def.settledPattern.test(original)
      : false;

    if (!isSettledByItem && !isSettledByPattern) {
      missing.push({
        item: {
          id: nextId(),
          category: 'decision',
          status: 'missing',
          title: def.title,
          detail: 'To be confirmed',
          decisionKey: def.key,
          priority: def.priority,
          evidence: null,
          source: 'rules',
        },
        questionText: def.question,
      });
    }
  }

  return missing;
}
