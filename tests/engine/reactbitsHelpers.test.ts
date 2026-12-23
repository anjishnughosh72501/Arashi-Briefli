import { describe, expect, it } from 'vitest';
import { compareDiff, findMatchingSuggestion } from '../../src/components/reactbits/helpers';

describe('React Bits pure helpers', () => {
  it('findMatchingSuggestion matches prefix and trailing multiline clause without overwriting user text', () => {
    const suggestions = [
      'I can confirm that all listed deliverables match our scope.',
      'The proposed deadline works for me.',
    ];

    const full = findMatchingSuggestion('I can con', suggestions);
    expect(full.candidate).toBe(suggestions[0]);
    expect(full.suffix).toBe('firm that all listed deliverables match our scope.');

    const multiline = findMatchingSuggestion(
      'We need 5 pages.\nThe proposed dead',
      suggestions
    );
    expect(multiline.candidate).toBe('We need 5 pages.\nThe proposed deadline works for me.');
    expect(multiline.suffix).toBe('line works for me.');

    const empty = findMatchingSuggestion('   ', suggestions);
    expect(empty).toEqual({ candidate: '', suffix: '' });
  });

  it('compareDiff computes insertions and deletions accurately', () => {
    const res = compareDiff('To be confirmed', '5 pages with a contact form');
    expect(res.count).toBeGreaterThan(0);
    expect(res.parts.some((p) => p.before.includes('To be confirmed'))).toBe(true);
    expect(res.parts.some((p) => p.after.includes('5 pages'))).toBe(true);

    const identical = compareDiff('Launch by 15 March', 'Launch by 15 March');
    expect(identical.count).toBe(0);
  });
});
