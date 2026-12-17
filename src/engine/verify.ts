import type { Item } from './types.ts';

/**
 * Enforces the core BriefReady evidence invariant on every item:
 * - 'missing' items must have evidence === null.
 * - 'confirmed' or 'unclear' items must have an exact substring quote
 *   such that sourceText.slice(start, end) === text.
 * If verification fails on a 'confirmed' item:
 *   downgrades to 'unclear' if a plausible substring match exists in sourceText,
 *   otherwise drops the item (returns null).
 */
export function verifyEvidence(
  original: string,
  item: Item,
  replyText?: string
): Item | null {
  if (item.status === 'missing') {
    return {
      ...item,
      evidence: null,
    };
  }

  const evidence = item.evidence;
  if (!evidence || !evidence.text) {
    return null;
  }

  const targetDoc =
    evidence.doc === 'reply' && replyText !== undefined ? replyText : original;

  const { start, end, text } = evidence;
  if (
    Number.isInteger(start) &&
    Number.isInteger(end) &&
    start >= 0 &&
    end > start &&
    end <= targetDoc.length &&
    targetDoc.slice(start, end) === text
  ) {
    return item;
  }

  // Attempt plausible substring recovery (exact match first, then case-insensitive)
  let foundIndex = targetDoc.indexOf(text);
  let matchedText = text;
  if (foundIndex === -1) {
    const lowerTarget = targetDoc.toLowerCase();
    const lowerQuote = text.toLowerCase().trim();
    if (lowerQuote.length > 0) {
      foundIndex = lowerTarget.indexOf(lowerQuote);
      if (foundIndex !== -1) {
        matchedText = targetDoc.slice(foundIndex, foundIndex + lowerQuote.length);
      }
    }
  }

  if (foundIndex !== -1) {
    return {
      ...item,
      status: item.status === 'confirmed' ? 'unclear' : item.status,
      reason:
        item.status === 'confirmed'
          ? (item.reason ? `${item.reason} ` : '') +
            'Downgraded to Unclear: quote offsets needed recovery.'
          : item.reason,
      evidence: {
        doc: evidence.doc,
        start: foundIndex,
        end: foundIndex + matchedText.length,
        text: matchedText,
      },
    };
  }

  return null;
}
