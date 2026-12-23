export interface DiffPart {
  before: string;
  after: string;
  id: number;
}

export function findMatchingSuggestion(
  text: string,
  suggestions: string[]
): { candidate: string; suffix: string } {
  if (!text.trim()) return { candidate: '', suffix: '' };
  const lowerFull = text.toLowerCase();

  // 1. Direct full-draft prefix match
  const fullMatch = suggestions.find(
    (p) => p.length > text.length && p.toLowerCase().startsWith(lowerFull)
  );
  if (fullMatch) {
    return { candidate: fullMatch, suffix: fullMatch.slice(text.length) };
  }

  // 2. Trailing sentence / line prefix match for multiline replies
  const sentenceBreak = Math.max(
    text.lastIndexOf('\n'),
    text.lastIndexOf('. '),
    text.lastIndexOf('? '),
    text.lastIndexOf('! ')
  );
  if (sentenceBreak >= 0) {
    const offset = text[sentenceBreak] === '\n' ? sentenceBreak + 1 : sentenceBreak + 2;
    const prefix = text.slice(0, offset);
    const trailing = text.slice(offset);
    if (trailing.trim().length >= 2) {
      const lowerTrailing = trailing.toLowerCase();
      const clauseMatch = suggestions.find(
        (p) =>
          p.length > trailing.length && p.toLowerCase().startsWith(lowerTrailing)
      );
      if (clauseMatch) {
        const candidate = prefix + clauseMatch;
        return { candidate, suffix: clauseMatch.slice(trailing.length) };
      }
    }
  }

  return { candidate: '', suffix: '' };
}

const tokenize = (text: string) =>
  text.match(/\s+|[\p{L}\p{N}\p{M}]+(?:['’][\p{L}\p{N}\p{M}]+)*|[^\s]/gu) ?? [];

export function compareDiff(original: string, suggestion: string) {
  const a = tokenize(original);
  const b = tokenize(suggestion);
  const parts: DiffPart[] = [];
  let count = 0;

  const push = (before: string, after: string) => {
    const changed = before !== after;
    const last = parts[parts.length - 1];
    if (last && (changed ? last.id >= 0 : last.id < 0)) {
      last.before += before;
      last.after += after;
    } else if (changed && last && parts.length > 1 && !last.before.trim()) {
      const prev = parts[parts.length - 2]!;
      prev.before += last.before + before;
      prev.after += last.before + after;
      parts.pop();
    } else {
      parts.push({ before, after, id: changed ? count++ : -1 });
    }
  };

  let i = 0;
  let j = 0;
  let m = a.length;
  let n = b.length;

  while (i < m && j < n && a[i] === b[j]) {
    i++;
    j++;
  }
  if (i) push(a.slice(0, i).join(''), b.slice(0, j).join(''));
  while (m > i && n > j && a[m - 1] === b[n - 1]) {
    m--;
    n--;
  }

  const cols = n - j + 1;
  const rows = m - i + 1;
  if (rows * cols > 1000000 || i === m || j === n) {
    if (i < m || j < n) push(a.slice(i, m).join(''), b.slice(j, n).join(''));
  } else {
    const lengths = new Uint32Array(rows * cols);
    const at = (x: number, y: number) => (m - x) * cols + n - y;
    for (let x = m - 1; x >= i; x--) {
      for (let y = n - 1; y >= j; y--) {
        lengths[at(x, y)] =
          a[x] === b[y]
            ? 1 + lengths[at(x + 1, y + 1)]!
            : Math.max(lengths[at(x + 1, y)]!, lengths[at(x, y + 1)]!);
      }
    }
    while (i < m || j < n) {
      if (i < m && j < n && a[i] === b[j]) {
        push(a[i++]!, b[j++]!);
      } else if (
        j === n ||
        (i < m && lengths[at(i + 1, j)]! >= lengths[at(i, j + 1)]!)
      ) {
        push(a[i++]!, '');
      } else {
        push('', b[j++]!);
      }
    }
  }

  if (m < a.length) push(a.slice(m).join(''), b.slice(n).join(''));
  return { parts, count };
}
