import { describe, expect, it } from 'vitest';
import { analyzeRequest } from '../../src/engine/analyze';
import { verifyEvidence } from '../../src/engine/verify';
import type { Item } from '../../src/engine/types';

describe('Phase 1 walking skeleton engine', () => {
  it('analyzes the canonical example "Build a modern website quickly."', () => {
    const input = 'Build a modern website quickly.';
    const result = analyzeRequest(input, '2026-12-17T00:00:00.000Z');

    const confirmed = result.items.filter((i) => i.status === 'confirmed');
    const unclear = result.items.filter((i) => i.status === 'unclear');
    const missing = result.items.filter((i) => i.status === 'missing');

    expect(confirmed.map((i) => i.evidence?.text)).toContain('website');
    expect(unclear.map((i) => i.evidence?.text)).toEqual(
      expect.arrayContaining(['modern', 'quickly'])
    );
    expect(missing.length).toBeGreaterThanOrEqual(6);

    // Check evidence invariant on every item
    for (const item of result.items) {
      if (item.status === 'missing') {
        expect(item.evidence).toBeNull();
      } else {
        expect(item.evidence).not.toBeNull();
        const ev = item.evidence!;
        expect(input.slice(ev.start, ev.end)).toBe(ev.text);
      }
    }
  });

  it('is deterministic across repeated calls', () => {
    const input = 'Build a modern website quickly.';
    const a = analyzeRequest(input, '2026-12-17T00:00:00.000Z');
    const b = analyzeRequest(input, '2026-12-17T00:00:00.000Z');
    expect(a).toEqual(b);
  });
});

describe('verifyEvidence', () => {
  it('downgrades confirmed item to unclear when offsets are wrong but quote exists', () => {
    const original = 'Build a modern website quickly.';
    const badOffsetsItem: Item = {
      id: 'x1',
      category: 'deliverable',
      status: 'confirmed',
      title: 'Deliverable: website',
      detail: 'website',
      evidence: { doc: 'request', start: 0, end: 7, text: 'website' },
      source: 'ai',
    };

    const verified = verifyEvidence(original, badOffsetsItem);
    expect(verified).not.toBeNull();
    expect(verified?.status).toBe('unclear');
    expect(verified?.evidence).toEqual({
      doc: 'request',
      start: 15,
      end: 22,
      text: 'website',
    });
  });

  it('drops item when quote does not exist in original', () => {
    const original = 'Build a modern website quickly.';
    const hallucinatedItem: Item = {
      id: 'x2',
      category: 'deliverable',
      status: 'confirmed',
      title: 'Deliverable: mobile app',
      detail: 'mobile app',
      evidence: { doc: 'request', start: 0, end: 10, text: 'mobile app' },
      source: 'ai',
    };

    const verified = verifyEvidence(original, hallucinatedItem);
    expect(verified).toBeNull();
  });
});
