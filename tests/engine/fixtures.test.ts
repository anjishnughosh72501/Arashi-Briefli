import { describe, expect, it } from 'vitest';
import { analyzeRequest } from '../../src/engine/analyze';
import fixtures from '../fixtures/requests.json';

describe('fixtures evidence invariant', () => {
  it('has at least 20 anonymised fixtures', () => {
    expect(fixtures.length).toBeGreaterThanOrEqual(20);
  });

  it('guarantees 100% evidence invariant across every fixture', () => {
    for (const fx of fixtures) {
      const analysis = analyzeRequest(fx.text, '2026-12-17T00:00:00.000Z');
      for (const item of analysis.items) {
        if (item.status === 'missing') {
          expect(item.evidence).toBeNull();
        } else {
          expect(item.evidence).not.toBeNull();
          const ev = item.evidence!;
          expect(fx.text.slice(ev.start, ev.end)).toBe(ev.text);
        }
      }
      // Never ask a question about a confirmed item
      const confirmedIds = new Set(
        analysis.items.filter((i) => i.status === 'confirmed').map((i) => i.id)
      );
      for (const q of analysis.questions) {
        expect(confirmedIds.has(q.itemId)).toBe(false);
      }
    }
  });
});
