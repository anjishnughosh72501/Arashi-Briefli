export interface TextSpan {
  text: string;
  start: number;
  end: number;
}

/**
 * Splits `original` into sentences and clauses while preserving exact
 * character offsets into the untouched `original` string (including `\r\n`).
 */
export function splitSentences(original: string): TextSpan[] {
  const spans: TextSpan[] = [];
  // Match sequences up to sentence-ending punctuation or line breaks
  const regex = /[^\r\n.!?]+(?:[.!?]+|$)/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(original)) !== null) {
    const raw = match[0];
    const trimmedStartOffset = raw.search(/\S/);
    if (trimmedStartOffset === -1) continue;

    const trimmedEndOffset = raw.search(/\s+$/);
    const endRel = trimmedEndOffset === -1 ? raw.length : trimmedEndOffset;
    const start = match.index + trimmedStartOffset;
    const end = match.index + endRel;

    if (end > start) {
      spans.push({
        text: original.slice(start, end),
        start,
        end,
      });
    }
  }

  return spans;
}

/**
 * Splits a sentence span into smaller clauses (by commas, semicolons, "and", "but")
 * with exact offsets into `original`.
 */
export function splitClauses(original: string, sentence: TextSpan): TextSpan[] {
  const clauses: TextSpan[] = [];
  const slice = original.slice(sentence.start, sentence.end);
  const delimiterRegex = /[,;]+|\s+(?:and|but)\s+/gi;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = delimiterRegex.exec(slice)) !== null) {
    const partEnd = match.index;
    pushTrimmedClause(
      original,
      sentence.start + lastIndex,
      sentence.start + partEnd,
      clauses
    );
    lastIndex = match.index + match[0].length;
  }

  pushTrimmedClause(original, sentence.start + lastIndex, sentence.end, clauses);
  return clauses;
}

function pushTrimmedClause(
  original: string,
  absStart: number,
  absEnd: number,
  out: TextSpan[]
): void {
  const raw = original.slice(absStart, absEnd);
  const lead = raw.search(/\S/);
  if (lead === -1) return;
  const trailMatch = raw.match(/\s+$/);
  const trail = trailMatch ? trailMatch[0].length : 0;
  const start = absStart + lead;
  const end = absEnd - trail;
  if (end > start) {
    out.push({
      text: original.slice(start, end),
      start,
      end,
    });
  }
}
