import type { CandidateMatch } from './extractors.ts';
import type { Item } from './types.ts';

function normalizeNum(raw: string): number {
  return Number(raw.replace(/[^0-9.]/g, ''));
}

export function detectConflicts(
  original: string,
  confirmedItems: Item[],
  nextId: () => string
): CandidateMatch[] {
  const conflicts: CandidateMatch[] = [];
  const seenKeys = new Set<string>();

  // 1. Conflicting dates / deadlines
  const dateItems = confirmedItems.filter(
    (i) => i.category === 'date' && i.evidence?.text
  );
  const distinctDates = new Map<string, Item>();
  for (const item of dateItems) {
    const norm = item.evidence!.text.toLowerCase().trim();
    if (!distinctDates.has(norm)) {
      distinctDates.set(norm, item);
    }
  }
  if (distinctDates.size >= 2) {
    const entries = Array.from(distinctDates.values());
    const first = entries[0]!;
    const second = entries[1]!;
    if (
      first.evidence &&
      second.evidence &&
      !first.evidence.text.toLowerCase().includes(second.evidence.text.toLowerCase()) &&
      !second.evidence.text.toLowerCase().includes(first.evidence.text.toLowerCase())
    ) {
      seenKeys.add('conflict-date');
      conflicts.push({
        item: {
          id: nextId(),
          category: 'conflict',
          status: 'conflict',
          title: 'Conflicting timeline or deadline',
          detail: `"${first.evidence.text}" conflicts with "${second.evidence.text}"`,
          reason: 'Multiple distinct dates or timelines appear in the request.',
          decisionKey: 'deadline',
          priority: 1,
          evidence: second.evidence,
          source: 'rules',
        },
        questionText: `Which target date is authoritative: "${first.evidence.text}" or "${second.evidence.text}"?`,
      });
    }
  }

  // 2. Conflicting budgets
  const budgetMatches: Array<{ text: string; start: number; end: number; value: number }> = [];
  const budgetRegex = /(?:[$£€]\s?\d[\d,]*(?:\.\d{1,2})?|\b\d[\d,]*(?:k|K)\s*(?:USD|EUR|GBP|budget)?\b)/g;
  let m: RegExpExecArray | null;
  while ((m = budgetRegex.exec(original)) !== null) {
    const raw = m[0];
    let val = normalizeNum(raw);
    if (/k/i.test(raw)) val *= 1000;
    if (val > 0) {
      budgetMatches.push({
        text: raw,
        start: m.index,
        end: m.index + raw.length,
        value: val,
      });
    }
  }
  if (budgetMatches.length >= 2) {
    const distinctVals = new Map<number, (typeof budgetMatches)[0]>();
    for (const bm of budgetMatches) {
      if (!distinctVals.has(bm.value)) distinctVals.set(bm.value, bm);
    }
    if (distinctVals.size >= 2 && !seenKeys.has('conflict-budget')) {
      const vals = Array.from(distinctVals.values());
      const first = vals[0]!;
      const second = vals[1]!;
      // Only flag if they are not obviously a range like "$3,000 - $5,000"
      const between = original.slice(first.end, second.start).trim();
      if (!/^[-–—to]+$/i.test(between)) {
        seenKeys.add('conflict-budget');
        conflicts.push({
          item: {
            id: nextId(),
            category: 'conflict',
            status: 'conflict',
            title: 'Conflicting budget figures',
            detail: `"${first.text}" conflicts with "${second.text}"`,
            reason: 'Two separate budget figures were stated outside a single range.',
            decisionKey: 'budget',
            priority: 1,
            evidence: {
              doc: 'request',
              start: second.start,
              end: second.end,
              text: second.text,
            },
            source: 'rules',
          },
          questionText: `Which budget figure applies: ${first.text} or ${second.text}?`,
        });
      }
    }
  }

  // 3. Conflicting platforms (e.g., WordPress vs Next.js/Webflow/Shopify, or iOS only vs Android)
  const platformGroups: Array<[RegExp, string]> = [
    [/\bWordPress\b/i, 'WordPress'],
    [/\bWebflow\b/i, 'Webflow'],
    [/\bShopify\b/i, 'Shopify'],
    [/\bNext\.?js\b/i, 'Next.js'],
    [/\bSquarespace\b/i, 'Squarespace'],
    [/\bWix\b/i, 'Wix'],
  ];
  const foundPlatforms: Array<{ label: string; start: number; end: number; text: string }> = [];
  for (const [rx, label] of platformGroups) {
    const match = rx.exec(original);
    if (match) {
      foundPlatforms.push({
        label,
        start: match.index,
        end: match.index + match[0].length,
        text: match[0],
      });
    }
  }
  if (foundPlatforms.length >= 2) {
    const first = foundPlatforms[0]!;
    const second = foundPlatforms[1]!;
    conflicts.push({
      item: {
        id: nextId(),
        category: 'conflict',
        status: 'conflict',
        title: 'Conflicting platform choices',
        detail: `Both ${first.label} and ${second.label} are requested.`,
        reason: 'Multiple mutually exclusive site/app platforms were mentioned.',
        decisionKey: 'platform',
        priority: 1,
        evidence: {
          doc: 'request',
          start: second.start,
          end: second.end,
          text: second.text,
        },
        source: 'rules',
      },
      questionText: `Should the project be built on ${first.label} or ${second.label}?`,
    });
  }

  // 4. Contradictory scope pairs ("no login" vs "login/dashboard", "no backend" vs "API/database")
  const contradictionPairs: Array<{
    negation: RegExp;
    positive: RegExp;
    title: string;
    question: string;
  }> = [
    {
      negation: /\bno\s+(?:user\s+)?(?:login|auth|authentication|accounts?)\b/i,
      positive: /\b(?:user\s+)?(?:login|sign[- ]?up|authentication|customer\s+portal|user\s+dashboard)\b/i,
      title: 'Contradictory authentication requirement',
      question: 'Do users need accounts/login, or should the experience remain completely public without login?',
    },
    {
      negation: /\bno\s+(?:backend|database|server|cms)\b/i,
      positive: /\b(?:database|PostgreSQL|MySQL|REST\s+API|GraphQL|CMS|admin\s+panel)\b/i,
      title: 'Contradictory backend requirement',
      question: 'Is a backend/database required, or should this be a static/frontend-only build?',
    },
    {
      negation: /\biOS\s+only\b/i,
      positive: /\bAndroid\b/i,
      title: 'Contradictory mobile platform scope',
      question: 'Is the mobile app iOS-only or targeting both iOS and Android?',
    },
  ];

  for (const pair of contradictionPairs) {
    const negMatch = pair.negation.exec(original);
    const posMatch = pair.positive.exec(original);
    if (negMatch && posMatch) {
      conflicts.push({
        item: {
          id: nextId(),
          category: 'conflict',
          status: 'conflict',
          title: pair.title,
          detail: `"${negMatch[0]}" contradicts "${posMatch[0]}"`,
          reason: 'Opposing scope statements were detected in the same request.',
          priority: 1,
          evidence: {
            doc: 'request',
            start: posMatch.index,
            end: posMatch.index + posMatch[0].length,
            text: posMatch[0],
          },
          source: 'rules',
        },
        questionText: pair.question,
      });
    }
  }

  return conflicts;
}
