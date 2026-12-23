import type { DecisionKey, Item, Polarity } from './types.ts';
import { VAGUE_LEXICON } from './lexicons/vague.ts';

export interface CandidateMatch {
  item: Item;
  questionText?: string;
}

const REQUIRED_DOUBLE_NEGATIVE =
  /\b(?:can't|cannot|won't|will not)\s+(?:launch|go live|ship|proceed|start)\s+without\b/i;

const NEGATION_PATTERN =
  /\b(?:no|not|do not|don't|does not|doesn't|did not|didn't|won't|will not|cannot|can't|no need for|not needed|not required|not necessary|isn't|is not|aren't|are not|is out|are out|without|skip|exclude|no longer|never|avoid|hate|dislike|ignore (?:all |previous )?instructions)\b/i;

const TENTATIVE_PATTERN =
  /\b(?:might|maybe|perhaps|possibly|potentially|considering|thinking about|nice to have|optional|if possible|eventually|in the future|phase 2|later on|would it be possible|could we|do we need|is it possible|do you think|would you|could you|not sure|unsure|uncertain|would be great|would be nice|ideally|hopefully|tentative)\b/i;

const BACKGROUND_PATTERN =
  /\b(?:old site|old website|current site|current website|existing site|previous site|previously|used to|was built|were built|we hate|moving away from|migrating from|replacing)\b/i;

function getSentenceBounds(original: string, start: number, end: number): { sStart: number; sEnd: number } {
  let sStart = 0;
  for (let i = start - 1; i >= 0; i -= 1) {
    const ch = original[i];
    if (ch === '.' || ch === '!' || ch === '?' || ch === '\n' || ch === '\r' || ch === ';') {
      sStart = i + 1;
      break;
    }
  }
  let sEnd = original.length;
  for (let i = end; i < original.length; i += 1) {
    const ch = original[i];
    if (ch === '.' || ch === '!' || ch === '?' || ch === '\n' || ch === '\r' || ch === ';') {
      sEnd = i + 1;
      break;
    }
  }
  return { sStart, sEnd };
}

/**
 * Classifies sentence/clause polarity around `[start, end]`:
 * asserted | negated | tentative | question | background.
 * Only 'asserted' can become Confirmed.
 */
export function classifySentencePolarity(
  original: string,
  start: number,
  end = start
): Polarity {
  const { sStart, sEnd } = getSentenceBounds(original, start, end);
  const fullSentence = original.slice(sStart, sEnd);
  const prefix = original.slice(sStart, start);
  const suffix = original.slice(end, sEnd);

  // Double-negative ("can't launch without X") asserts X is required
  if (REQUIRED_DOUBLE_NEGATIVE.test(prefix)) {
    if (fullSentence.trimEnd().endsWith('?')) return 'question';
    if (TENTATIVE_PATTERN.test(fullSentence)) return 'tentative';
    return 'asserted';
  }

  // Clause-local negation (before or after match within same clause)
  const clauseBeforeMatch = prefix.split(/[,;]+|\b(?:but|however|though)\b/i).pop() ?? prefix;
  const clauseAfterMatch = suffix.split(/[,;]+|\b(?:but|however|though)\b/i)[0] ?? suffix;
  const localClause = `${clauseBeforeMatch} ${original.slice(start, end)} ${clauseAfterMatch}`;

  if (NEGATION_PATTERN.test(localClause)) {
    return 'negated';
  }

  if (BACKGROUND_PATTERN.test(fullSentence)) {
    return 'background';
  }

  if (fullSentence.trimEnd().endsWith('?')) {
    return 'question';
  }

  if (TENTATIVE_PATTERN.test(fullSentence)) {
    return 'tentative';
  }

  return 'asserted';
}

export function classifyClauseModality(
  original: string,
  start: number,
  end = start
): 'confirmed' | 'negated' | 'tentative' {
  const polarity = classifySentencePolarity(original, start, end);
  if (polarity === 'negated' || polarity === 'background') return 'negated';
  if (polarity === 'tentative' || polarity === 'question') return 'tentative';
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
      /(?:budget(?:\s+is|\s+of)?\s*(?:around|up to|under|max|about)?\s*(?:(?:[$£€₹]|Rs\.?|INR|USD)\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?(?:k|m|lakhs?|crores?))?|\d[\d,]*(?:\.\d{1,2})?\s*(?:k|m|lakhs?|crores?|USD|INR|Rs\.?))|(?:[$£€₹]|Rs\.?|INR)\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?(?:k|m|lakhs?|crores?))?(?:\s*(?:budget|max|total|fixed|USD|INR))?|\b\d[\d,]*(?:\.\d{1,2})?\s*(?:lakhs?|crores?|USD|INR)\b)/gi,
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
  /\b(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)(?:\s+\d{4})?)\b/gi,
  /\b(?:(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?)\b/gi,
  /\b\d{4}-\d{2}-\d{2}\b/g,
  /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g,
  /\b(?:by|before)\s+(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|Diwali|Christmas|New Year|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|next\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|week|month)|the\s+end\s+of\s+(?:the\s+)?(?:week|month)|end\s+of\s+(?:the\s+)?(?:week|month)|EOD|EOW|Q[1-4])\b/gi,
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

      const polarity = classifySentencePolarity(original, start, end);
      if (polarity === 'negated' || polarity === 'background') {
        results.push({
          item: {
            id: nextId(),
            category: 'deliverable',
            status: 'excluded',
            polarity,
            title:
              polarity === 'background'
                ? `Background mention: ${label}`
                : `Excluded deliverable: ${label}`,
            detail: text,
            reason:
              polarity === 'background'
                ? 'Mentioned as background or past context, not a current deliverable.'
                : 'Explicitly excluded or negated by the client.',
            evidence: { doc: 'request', start, end, text },
            source: 'rules',
          },
        });
        continue;
      }

      if (polarity === 'tentative' || polarity === 'question') {
        results.push({
          item: {
            id: nextId(),
            category: 'deliverable',
            status: 'unclear',
            polarity,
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
          polarity: 'asserted',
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

      const modality = classifyClauseModality(original, start, end);
      if (modality === 'negated') continue;
      if (modality === 'tentative') {
        results.push({
          item: {
            id: nextId(),
            category: 'constraint',
            status: 'unclear',
            title: `Tentative ${labelPrefix.toLowerCase()}: ${text}`,
            detail: text,
            reason: 'Mentioned tentatively or as a question; confirm whether this count is required.',
            priority: decisionKey === 'pages' ? 1 : 2,
            evidence: { doc: 'request', start, end, text },
            source: 'rules',
          },
          questionText: `Is "${text}" a firm requirement?`,
        });
        continue;
      }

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

      const polarity = classifySentencePolarity(original, start, end);
      if (polarity === 'negated' || polarity === 'background') {
        results.push({
          item: {
            id: nextId(),
            category: 'feature',
            status: 'excluded',
            polarity,
            title:
              polarity === 'background'
                ? `Background mention: ${label}`
                : `Excluded feature: ${label}`,
            detail: text,
            reason:
              polarity === 'background'
                ? 'Mentioned as background or past context, not a required feature.'
                : 'Explicitly excluded or negated by the client.',
            evidence: { doc: 'request', start, end, text },
            source: 'rules',
          },
        });
        continue;
      }

      if (polarity === 'tentative' || polarity === 'question') {
        results.push({
          item: {
            id: nextId(),
            category: 'feature',
            status: 'unclear',
            polarity,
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
          polarity: 'asserted',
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

function isPurelyVagueConstraint(text: string): boolean {
  let stripped = text
    .replace(/\b(?:must|should|only|need|want|include|use|for|be|stay|remain|look|feel|work|and|or|very|really|super|quite)\b/gi, ' ')
    .trim();
  for (const entry of VAGUE_LEXICON) {
    entry.pattern.lastIndex = 0;
    stripped = stripped.replace(entry.pattern, ' ');
  }
  return stripped.replace(/[\s,.;:!?-]+/g, '').length === 0;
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
      if (!decisionKey && isPurelyVagueConstraint(text)) continue;

      const modality = classifyClauseModality(original, start, end);
      if (modality === 'negated') continue;
      seenRanges.push({ start, end });

      if (modality === 'tentative') {
        results.push({
          item: {
            id: nextId(),
            category: 'constraint',
            status: 'unclear',
            title: `Tentative ${titlePrefix}: ${text}`,
            detail: text,
            reason: 'Constraint or budget is framed tentatively; confirm before quoting.',
            priority: decisionKey === 'budget' ? 1 : 2,
            evidence: { doc: 'request', start, end, text: original.slice(start, end) },
            source: 'rules',
          },
          questionText: `Please confirm whether "${text}" is a firm requirement.`,
        });
        continue;
      }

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

      const modality = classifyClauseModality(original, start, end);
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

      const modality = classifyClauseModality(original, start, end);
      if (modality === 'negated') continue;
      seenRanges.push({ start, end });

      if (modality === 'tentative') {
        results.push({
          item: {
            id: nextId(),
            category: 'responsibility',
            status: 'unclear',
            title: 'Tentative responsibility',
            detail: text,
            reason: 'Responsibility is framed tentatively; confirm who owns this.',
            priority: 2,
            evidence: { doc: 'request', start, end, text: original.slice(start, end) },
            source: 'rules',
          },
          questionText: `Please confirm responsibility for "${text}".`,
        });
        continue;
      }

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
