export type PointerSource = 'request' | 'feedback' | 'reply';
export type PointerCategory = 'confirmed' | 'unclear' | 'scope' | 'risk';

export interface SavedPointer {
  id: string;
  source: PointerSource;
  category: PointerCategory;
  label: string;
  quote: string;
  start: number;
  end: number;
  origin: 'local' | 'ai';
  createdAt: string;
}

interface PointerRule {
  category: PointerCategory;
  label: string;
  pattern: RegExp;
}

const POINTER_RULES: PointerRule[] = [
  {
    category: 'confirmed',
    label: 'Budget figure',
    pattern: /(?:(?:\$|£|€)\s?\d+(?:,\d{3})*(?:\.\d{1,2})?|\b\d+(?:,\d{3})*(?:k|K)\s?(?:USD|EUR|GBP|INR)?\b)/g,
  },
  {
    category: 'confirmed',
    label: 'Timeline / date',
    pattern:
      /\b(?:by\s+(?:\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)|Monday|Tuesday|Wednesday|Thursday|Friday|Q[1-4])|in\s+\d+\s+(?:days?|weeks?|months?))\b/gi,
  },
  {
    category: 'scope',
    label: 'Quantified scope',
    pattern:
      /\b\d+\s+(?:pages?|screens?|views?|sections?|users?|products?|revisions?|rounds?)\b/gi,
  },
  {
    category: 'scope',
    label: 'Key capability',
    pattern:
      /\b(?:contact form|checkout|Stripe|PayPal|authentication|login|admin panel|dashboard|CMS|SEO|analytics|booking|notifications?)\b/gi,
  },
  {
    category: 'unclear',
    label: 'Ambiguous wording',
    pattern:
      /\b(?:modern|simple|clean|fast|quickly|ASAP|soon|flexible|affordable|user-friendly|intuitive|nice|sleek)\b/gi,
  },
  {
    category: 'risk',
    label: 'Implied / open-ended scope',
    pattern:
      /\b(?:unlimited|everything|etc\.?|and more|similar to|all devices|best-in-class|guaranteed|100%)\b/gi,
  },
];

export function extractPointers(
  text: string,
  source: PointerSource,
  origin: 'local' | 'ai' = 'local',
  createdAt = new Date().toISOString()
): SavedPointer[] {
  if (!text.trim()) return [];
  const results: SavedPointer[] = [];
  const seenOffsets = new Set<string>();

  for (const rule of POINTER_RULES) {
    const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const quote = match[0];
      const start = match.index;
      const end = start + quote.length;
      if (!quote || text.slice(start, end) !== quote) continue;
      const key = `${start}:${end}`;
      if (seenOffsets.has(key)) continue;
      seenOffsets.add(key);

      results.push({
        id: `ptr-${source}-${start}-${end}`,
        source,
        category: rule.category,
        label: rule.label,
        quote,
        start,
        end,
        origin,
        createdAt,
      });
    }
  }

  return results.sort((a, b) => a.start - b.start);
}
