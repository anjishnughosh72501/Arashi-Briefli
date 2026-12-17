import { splitSentences } from './segment.ts';
import type { Analysis, DecisionKey, Evidence, Item } from './types.ts';
import { verifyEvidence } from './verify.ts';

export interface ReplyProposal {
  id: string;
  itemId: string;
  itemTitle: string;
  decisionKey?: DecisionKey;
  proposedDetail: string;
  evidence: Evidence;
}

export interface VersionEntry {
  id: string;
  timestamp: string;
  itemId: string;
  itemTitle: string;
  previousStatus: Item['status'];
  newStatus: 'confirmed';
  quote: string;
}

const DECISION_KEYWORDS: Record<DecisionKey, RegExp> = {
  pages:
    /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:pages?|screens?|views?|sections?)\b|\b(?:home|about|contact|pricing|checkout|landing)\s+page\b/i,
  features:
    /\b(?:log ?in|sign ?up|auth|payment|stripe|checkout|booking|calendar|search|filter|upload|contact form|newsletter|chat|notifications?|admin|analytics|CMS)\b/i,
  deadline:
    /\b(?:\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}|\d{4}-\d{2}-\d{2}|by\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|next week|end of month|Q[1-4])|in\s+\d+\s+(?:days?|weeks?|months?)|within\s+\d+\s+(?:days?|weeks?))\b/i,
  budget: /[$£€]\s?\d[\d,]*|\b(?:budget|fixed price|hourly|rate|max|under)\b/i,
  content_owner:
    /\b(?:I|we|client|you)\s+(?:will|'ll|can)?\s*(?:provide|supply|send|write|handle)\b|\b(?:copy|text|images|photos|content|assets)\b/i,
  visual_references:
    /https?:\/\/|figma|dribbble|behance|\b(?:reference|example|brand guide|style|like\s+[A-Z][a-z]+)\b/i,
  platform:
    /\b(?:React|Next\.?js|WordPress|Webflow|Shopify|Squarespace|Wix|Vue|Node|Python|Django|static|HTML)\b/i,
  approvers:
    /\b(?:approve|approver|sign[- ]off|stakeholder|CEO|founder|director|manager|I will review)\b/i,
  revisions:
    /\b(?:\d+|one|two|three|four|five)\s+(?:rounds?\s+of\s+)?revisions?\b|\brevisions?\b/i,
  definition_of_done:
    /\b(?:definition of done|done when|complete when|acceptance criteria|launch criteria|live on)\b/i,
  hosting_domain:
    /\b(?:hosting|host|domain|Vercel|Netlify|AWS|Cloudflare|GoDaddy|Namecheap)\b/i,
  support: /\b(?:support|maintenance|retainer|post-launch|ongoing)\b/i,
};

function matchesVagueContext(item: Item, sentence: string): boolean {
  const quoteLower = (item.evidence?.text ?? item.detail).toLowerCase();
  if (
    quoteLower === 'quickly' ||
    quoteLower === 'soon' ||
    quoteLower === 'asap' ||
    quoteLower === 'urgent' ||
    quoteLower === 'fast'
  ) {
    return DECISION_KEYWORDS.deadline.test(sentence);
  }
  if (
    quoteLower === 'modern' ||
    quoteLower === 'clean' ||
    quoteLower === 'sleek' ||
    quoteLower === 'nice' ||
    quoteLower === 'good-looking' ||
    quoteLower === 'minimal'
  ) {
    return DECISION_KEYWORDS.visual_references.test(sentence);
  }
  if (quoteLower === 'cheap' || quoteLower === 'affordable') {
    return DECISION_KEYWORDS.budget.test(sentence);
  }
  if (
    quoteLower === 'simple' ||
    quoteLower === 'basic' ||
    quoteLower === 'standard' ||
    quoteLower === 'some' ||
    quoteLower === 'a few' ||
    quoteLower === 'etc' ||
    quoteLower === 'and so on'
  ) {
    return (
      DECISION_KEYWORDS.pages.test(sentence) || DECISION_KEYWORDS.features.test(sentence)
    );
  }
  return false;
}

export function proposeReplyResolutions(
  analysis: Analysis,
  replyText: string
): ReplyProposal[] {
  if (!replyText.trim()) return [];

  const sentences = splitSentences(replyText);
  const openItems = analysis.items.filter((i) => i.status !== 'confirmed');
  const proposals: ReplyProposal[] = [];
  const usedItemIds = new Set<string>();
  let seq = 1;

  for (const item of openItems) {
    if (usedItemIds.has(item.id)) continue;

    for (const sentence of sentences) {
      const matched = item.decisionKey
        ? DECISION_KEYWORDS[item.decisionKey].test(sentence.text)
        : matchesVagueContext(item, sentence.text);

      if (!matched) continue;

      const candidateEvidence: Evidence = {
        doc: 'reply',
        start: sentence.start,
        end: sentence.end,
        text: sentence.text,
      };

      const candidateItem: Item = {
        ...item,
        status: 'confirmed',
        detail: sentence.text,
        evidence: candidateEvidence,
        source: 'reply',
      };

      const verified = verifyEvidence(analysis.original, candidateItem, replyText);
      if (verified && verified.evidence && verified.status === 'confirmed') {
        usedItemIds.add(item.id);
        proposals.push({
          id: `prop-${seq++}`,
          itemId: item.id,
          itemTitle: item.title,
          decisionKey: item.decisionKey,
          proposedDetail: sentence.text,
          evidence: verified.evidence,
        });
        break;
      }
    }
  }

  return proposals;
}

function categoryForDecision(target: Item): Item['category'] {
  if (target.category !== 'decision' && target.category !== 'vague_term') {
    return target.category;
  }
  switch (target.decisionKey) {
    case 'deadline':
      return 'date';
    case 'features':
      return 'feature';
    case 'content_owner':
    case 'approvers':
      return 'responsibility';
    default:
      return 'constraint';
  }
}

export function applyAcceptedProposal(
  analysis: Analysis,
  proposal: ReplyProposal,
  replyText: string,
  timestamp = new Date().toISOString()
): { analysis: Analysis; versionEntry: VersionEntry } | null {
  const target = analysis.items.find((i) => i.id === proposal.itemId);
  if (!target) return null;

  const updatedCandidate: Item = {
    ...target,
    category: categoryForDecision(target),
    status: 'confirmed',
    detail: proposal.proposedDetail,
    evidence: proposal.evidence,
    reason: undefined,
    source: 'reply',
  };

  const verified = verifyEvidence(analysis.original, updatedCandidate, replyText);
  if (!verified || verified.status !== 'confirmed' || !verified.evidence) {
    return null;
  }

  const nextItems = analysis.items.map((i) => (i.id === target.id ? verified : i));
  const nextQuestions = analysis.questions.filter((q) => q.itemId !== target.id);

  const versionEntry: VersionEntry = {
    id: `ver-${Date.now()}-${target.id}`,
    timestamp,
    itemId: target.id,
    itemTitle: target.title,
    previousStatus: target.status,
    newStatus: 'confirmed',
    quote: verified.evidence.text,
  };

  return {
    analysis: {
      ...analysis,
      items: nextItems,
      questions: nextQuestions,
    },
    versionEntry,
  };
}
