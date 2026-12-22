import type { DecisionKey, Item } from './types.ts';
import { VAGUE_LEXICON } from './lexicons/vague.ts';

export interface CandidateMatch {
  item: Item;
  questionText?: string;
}

type ClauseModality = 'confirmed' | 'negated' | 'tentative';

const NEGATION_PREFIX =
  /\b(?:do not|don't|does not|doesn't|did not|didn't|won't|will not|cannot|can't|no need for|not needed|without|skip|exclude|no longer|never|avoid)\b/i;

const TENTATIVE_PREFIX =
  /\b(?:might|maybe|perhaps|possibly|potentially|considering|thinking about|nice to have|optional|if possible|eventually|in the future|phase 2|later on|would it be possible|could we|do we need|is it possible)\b/i;

/**
 * Inspects the local clause preceding `[start, end]` in `original` to avoid
 * promoting negated ("do NOT need authentication") or tentative ("might add a blog",
 * "maybe launch in March") mentions into confirmed requirements.
 * Polite direct requests ("Can you make us a...") remain confirmed.
 */
function classifyClauseModality(
  original: string,
  start: number
): ClauseModality {
  let clauseStart = 0;
  for (let i = start - 1; i >= 0; i -= 1) {
    const ch = original[i];
    if (ch === '.' || ch === '!' || ch === '?' || ch === '\n' || ch === '\r' || ch === ';') {
      clauseStart = i + 1;
      break;
    }
  }

  const prefix = original.slice(clauseStart, start);
  if (NEGATION_PREFIX.test(prefix)) {
    return 'negated';
  }
  if (TENTATIVE_PREFIX.test(prefix)) {
    return 'tentative';
  }
  return 'confirmed';
}

const DELIVERABLE_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  { label: 'landing page', pattern: /\blanding pages?\b/gi },
  { label: 'web app', pattern: /\bweb apps?\b/gi },
  { label: 'mobile app', pattern: /\bmobile apps?\b/gi },
  { label: 'ecommerce store', pattern: /\be-?commerce stores?\b|\bonline stores?\b/gi },
  { label: 'brand kit', pattern: /\bbrand kits?\b/gi },
  { label: 'website', pattern: /\bwebsites?\b|\bweb sites?\b/gi },
  { label: 'logo', pattern: /\blogos?\b/gi },
  { label: 'dashboard', pattern: /\bdashboards?\b/gi },
  { label: 'blog', pattern: /\bblogs?\b/gi },
  { label: 'API', pattern: /\bAPIs?\b/g },
  { label: 'portfolio', pattern: /\bportfolios?\b/gi },
  { label: 'portal', pattern: /\bportals?\b/gi },
  { label: 'CRM', pattern: /\bCRMs?\b/g },
  { label: 'newsletter', pattern: /\bnewsletters?\b/gi },
];

const COUNT_PATTERNS: Array<{
  pattern: RegExp;
  decisionKey?: DecisionKey;
  labelPrefix: string;
}> = [
  {
    pattern:
      /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve)\s+(?:pages?|screens?|views?|sections?|tabs?)\b/gi,
    decisionKey: 'pages',
    labelPrefix: 'Scope count',
  },
  {
    pattern:
      /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:rounds?\s+of\s+revisions?|revisions?)\b/gi,
    decisionKey: 'revisions',
    labelPrefix: 'Revisions',
  },
  {
    pattern:
      /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|twenty|fifty|hundred)\s+(?:products?|items?|listings?|users?|templates?)\b/gi,
    labelPrefix: 'Scope count',
  },
];

const FEATURE_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  {
    label: 'User login / authentication',
    pattern: /\b(?:log ?in|sign ?in|sign ?up|authentication|user accounts?)\b/gi,
  },
  {
    label: 'Payments / checkout',
    pattern: /\b(?:payments?|checkout|stripe|paypal|billing|subscriptions?)\b/gi,
  },
  {
    label: 'Booking / scheduling',
    pattern: /\b(?:booking|bookings|scheduling|appointments?|calendar)\b/gi,
  },
  { label: 'Search & filtering', pattern: /\b(?:search|filtering|filters)\b/gi },
  { label: 'File upload', pattern: /\b(?:uploads?|file uploads?|attachments?)\b/gi },
  {
    label: 'Contact form',
    pattern: /\b(?:contact forms?|inquiry forms?|lead forms?)\b/gi,
  },
  {
    label: 'Admin panel / CMS',
    pattern: /\b(?:admin panel|admin dashboard|CMS|content management)\b/gi,
  },
  {
    label: 'Analytics / reporting',
    pattern: /\b(?:analytics|reporting|reports|metrics)\b/gi,
  },
  {
    label: 'Notifications / email',
    pattern: /\b(?:notifications?|email alerts?|SMS alerts?)\b/gi,
  },
  { label: 'Chat / messaging', pattern: /\b(?:live chat|messaging|chat)\b/gi },
  {
    label: 'Multi-language support',
    pattern: /\b(?:multi-?language|multilingual|localization|i18n)\b/gi,
  },
  { label: 'Dark mode', pattern: /\bdark mode\b/gi },
];

const CONSTRAINT_PATTERNS: Array<{
  pattern: RegExp;
  decisionKey?: DecisionKey;
  titlePrefix: string;
}> = [
  {
    pattern:
      /\b(?:using|built (?:with|in)|in|on)\s+(?:React|Next\.?js|Vue|Angular|WordPress|Webflow|Shopify|Squarespace|Wix|Tailwind|TypeScript|Node\.?js|Python|Django|Rails|Laravel|Supabase|Firebase|Vercel|Netlify|AWS)\b/gi,
    decisionKey: 'platform',
    titlePrefix: 'Platform / tech',
  },
  {
    pattern: /\b(?:hosted on|hosting on|host on|domain(?: is|'s)?)\s+[A-Za-z0-9.-]+/gi,
    decisionKey: 'hosting_domain',
    titlePrefix: 'Hosting / domain',
  },
  {
    pattern:
      /(?:budget(?:\s+is|\s+of)?\s*(?:around|up to|under|max|about)?\s*[$£€]\s?\d[\d,]*(?:\.\d{2})?|[$£€]\s?\d[\d,]*(?:\.\d{2})?\s*(?:budget|max|total|fixed)?)/gi,
    decisionKey: 'budget',
    titlePrefix: 'Budget',
  },
  {
    pattern:
      /\b(?:must|should|without|no more than|at most|at least)\s+[^.!?\r\n]{3,60}/gi,
    titlePrefix: 'Constraint',
  },
  {
    pattern: /\bonly\s+(?:need|want|include|use|for)\s+[^.!?\r\n]{3,50}/gi,
    titlePrefix: 'Constraint',
  },
];

const DATE_CONFIRMED_PATTERNS: RegExp[] = [
  /\b(?:\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)(?:\s+\d{4})?)\b/gi,
  /\b(?:(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?)\b/gi,
  /\b\d{4}-\d{2}-\d{2}\b/g,
  /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g,
  /\bby\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|next\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|week|month)|the\s+end\s+of\s+(?:the\s+)?(?:week|month)|end\s+of\s+(?:the\s+)?(?:week|month)|EOD|EOW|Q[1-4])\b/gi,
  /\b(?:in|within)\s+(?:\d+|one|two|three|four|five|six)\s+(?:days?|weeks?|months?)\b/gi,
  /\b(?:end of month|end of the month|end of week|end of the week)\b/gi,
];

const RESPONSIBILITY_PATTERNS: Array<{
  pattern: RegExp;
  decisionKey?: DecisionKey;
}> = [
  {
    pattern:
      /\b(?:I|we|client)\s+(?:will|'ll|can)?\s*(?:provide|supply|send|write|handle|prepare|share)\s+(?:the\s+)?(?:copy|text|content|images?|photos?|logo|branding|assets?|hosting|domain|translations?)(?:\s+and\s+(?:images?|photos?|logo|branding|assets?|copy|text))?/gi,
    decisionKey: 'content_owner',
  },
  {
    pattern:
      /\b(?:you|developer|designer|agency)\s+(?:will|'ll|should|need to)?\s*(?:write|create|provide|supply|handle|set up|manage)\s+[^.!?\r\n,;]{3,40}/gi,
  },
  {
    pattern:
      /\b(?:client supplies|we have the copy|we already have|all content is ready)\b[^.!?\r\n,;]{0,40}/gi,
    decisionKey: 'content_owner',
  },
];

export function extractDeliverables(
  original: string,
  nextId: () => string
): CandidateMatch[] {
  const results: CandidateMatch[] = [];
  const seenRanges = new Set<string>();

  for (const { label, pattern } of DELIVERABLE_PATTERNS) {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(original)) !== null) {
      const start = match.index;
      const text = match[0];
      const end = start + text.length;
      const key = `${start}:${end}`;
      if (seenRanges.has(key)) continue;
      seenRanges.add(key);

      const modality = classifyClauseModality(original, start);
      if (modality === 'negated') continue;

      if (modality === 'tentative') {
        results.push({
          item: {
            id: nextId(),
            category: 'deliverable',
            status: 'unclear',
            title: `Tentative deliverable: ${label}`,
            detail: text,
            reason: 'Mentioned tentatively or hypothetically; confirm whether this is in scope.',
            priority: 2,
            evidence: { doc: 'request', start, end, text },
            source: 'rules',
          },
          questionText: `Should "${label}" be included in the initial scope or treated as optional?`,
        });
        continue;
      }

      results.push({
        item: {
          id: nextId(),
          category: 'deliverable',
          status: 'confirmed',
          title: `Deliverable: ${label}`,
          detail: text,
          evidence: { doc: 'request', start, end, text },
          source: 'rules',
        },
      });
    }
  }
  return results;
}

export function extractCounts(original: string, nextId: () => string): CandidateMatch[] {
  const results: CandidateMatch[] = [];
  const seenRanges = new Set<string>();

  for (const { pattern, decisionKey, labelPrefix } of COUNT_PATTERNS) {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(original)) !== null) {
      const start = match.index;
      const text = match[0];
      const end = start + text.length;
      const key = `${start}:${end}`;
      if (seenRanges.has(key)) continue;
      seenRanges.add(key);

      results.push({
        item: {
          id: nextId(),
          category: 'constraint',
          status: 'confirmed',
          title: `${labelPrefix}: ${text}`,
          detail: text,
          decisionKey,
          evidence: { doc: 'request', start, end, text },
          source: 'rules',
        },
      });
    }
  }
  return results;
}

export function extractFeatures(
  original: string,
  nextId: () => string
): CandidateMatch[] {
  const results: CandidateMatch[] = [];
  const seenLabels = new Set<string>();

  for (const { label, pattern } of FEATURE_PATTERNS) {
    pattern.lastIndex = 0;
    const match = pattern.exec(original);
    if (match && match.index !== undefined && !seenLabels.has(label)) {
      seenLabels.add(label);
      const start = match.index;
      const text = match[0];
      const end = start + text.length;

      const modality = classifyClauseModality(original, start);
      if (modality === 'negated') continue;

      if (modality === 'tentative') {
        results.push({
          item: {
            id: nextId(),
            category: 'feature',
            status: 'unclear',
            title: `Tentative feature: ${label}`,
            detail: text,
            reason: 'Mentioned tentatively or as a question; confirm whether this feature is required.',
            priority: 2,
            evidence: { doc: 'request', start, end, text },
            source: 'rules',
          },
          questionText: `Is "${label}" required for launch, or should it be deferred?`,
        });
        continue;
      }

      results.push({
        item: {
          id: nextId(),
          category: 'feature',
          status: 'confirmed',
          title: `Feature: ${label}`,
          detail: text,
          decisionKey: 'features',
          evidence: { doc: 'request', start, end, text },
          source: 'rules',
        },
      });
    }
  }
  return results;
}

export function extractConstraints(
  original: string,
  nextId: () => string
): CandidateMatch[] {
  const results: CandidateMatch[] = [];
  const seenRanges: Array<{ start: number; end: number }> = [];

  for (const { pattern, decisionKey, titlePrefix } of CONSTRAINT_PATTERNS) {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(original)) !== null) {
      const start = match.index;
      const text = match[0].trim();
      const end = start + text.length;
      const overlaps = seenRanges.some((r) => start < r.end && end > r.start);
      if (overlaps || text.length === 0) continue;
      seenRanges.push({ start, end });

      results.push({
        item: {
          id: nextId(),
          category: 'constraint',
          status: 'confirmed',
          title: `${titlePrefix}: ${text}`,
          detail: text,
          decisionKey,
          evidence: { doc: 'request', start, end, text: original.slice(start, end) },
          source: 'rules',
        },
      });
    }
  }
  return results;
}

export function extractDates(original: string, nextId: () => string): CandidateMatch[] {
  const results: CandidateMatch[] = [];
  const seenRanges: Array<{ start: number; end: number }> = [];

  for (const pattern of DATE_CONFIRMED_PATTERNS) {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(original)) !== null) {
      const start = match.index;
      const text = match[0];
      const end = start + text.length;
      const overlaps = seenRanges.some((r) => start < r.end && end > r.start);
      if (overlaps) continue;
      seenRanges.push({ start, end });

      const modality = classifyClauseModality(original, start);
      if (modality === 'negated') continue;

      if (modality === 'tentative') {
        results.push({
          item: {
            id: nextId(),
            category: 'date',
            status: 'unclear',
            title: `Tentative date: ${text}`,
            detail: text,
            reason: 'Timeline or date is framed tentatively; confirm whether this is a firm deadline.',
            priority: 1,
            evidence: { doc: 'request', start, end, text },
            source: 'rules',
          },
          questionText: `Is "${text}" a firm launch deadline or just a rough target?`,
        });
        continue;
      }

      results.push({
        item: {
          id: nextId(),
          category: 'date',
          status: 'confirmed',
          title: `Target date / duration: ${text}`,
          detail: text,
          decisionKey: 'deadline',
          evidence: { doc: 'request', start, end, text },
          source: 'rules',
        },
      });
    }
  }
  return results;
}

export function extractResponsibilities(
  original: string,
  nextId: () => string
): CandidateMatch[] {
  const results: CandidateMatch[] = [];
  const seenRanges: Array<{ start: number; end: number }> = [];

  for (const { pattern, decisionKey } of RESPONSIBILITY_PATTERNS) {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(original)) !== null) {
      const start = match.index;
      const text = match[0].trim();
      const end = start + text.length;
      const overlaps = seenRanges.some((r) => start < r.end && end > r.start);
      if (overlaps || text.length === 0) continue;
      seenRanges.push({ start, end });

      results.push({
        item: {
          id: nextId(),
          category: 'responsibility',
          status: 'confirmed',
          title: 'Responsibility',
          detail: text,
          decisionKey,
          evidence: { doc: 'request', start, end, text: original.slice(start, end) },
          source: 'rules',
        },
      });
    }
  }
  return results;
}

export function extractVagueTerms(
  original: string,
  nextId: () => string
): CandidateMatch[] {
  const results: CandidateMatch[] = [];
  const seenRanges: Array<{ start: number; end: number }> = [];

  for (const entry of VAGUE_LEXICON) {
    entry.pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = entry.pattern.exec(original)) !== null) {
      const start = match.index;
      const text = match[0];
      const end = start + text.length;
      const overlaps = seenRanges.some((r) => start < r.end && end > r.start);
      if (overlaps) continue;
      seenRanges.push({ start, end });

      results.push({
        item: {
          id: nextId(),
          category: 'vague_term',
          status: 'unclear',
          title: `Unclear term: "${text}"`,
          detail: text,
          reason: entry.reason,
          priority: entry.priority,
          evidence: { doc: 'request', start, end, text },
          source: 'rules',
        },
        questionText: entry.question,
      });
    }
  }
  return results;
}
