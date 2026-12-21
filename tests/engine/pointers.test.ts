import { describe, expect, it } from 'vitest';
import { extractPointers } from '../../src/engine/pointers';

describe('extractPointers', () => {
  it('extracts verbatim pointers with exact offsets for budgets, dates, scope, ambiguity, and risks', () => {
    const text =
      'Need a modern 6 pages website with Stripe checkout by 15 March, budget $3,500, and unlimited revisions.';
    const pointers = extractPointers(text, 'feedback', 'local', '2026-12-21T00:00:00.000Z');

    expect(pointers.length).toBeGreaterThanOrEqual(6);
    for (const p of pointers) {
      expect(text.slice(p.start, p.end)).toBe(p.quote);
    }

    expect(pointers.some((p) => p.category === 'unclear' && p.quote === 'modern')).toBe(true);
    expect(pointers.some((p) => p.category === 'scope' && p.quote === '6 pages')).toBe(true);
    expect(pointers.some((p) => p.category === 'scope' && p.quote === 'Stripe')).toBe(true);
    expect(pointers.some((p) => p.category === 'confirmed' && p.quote === 'by 15 March')).toBe(true);
    expect(pointers.some((p) => p.category === 'confirmed' && p.quote === '$3,500')).toBe(true);
    expect(pointers.some((p) => p.category === 'risk' && p.quote === 'unlimited')).toBe(true);
  });

  it('returns empty array for blank input', () => {
    expect(extractPointers('   ', 'request')).toEqual([]);
  });
});
