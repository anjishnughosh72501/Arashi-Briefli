import { describe, expect, it } from 'vitest';
import { analyzeRequest } from '../../src/engine/analyze';
import { generateBrief } from '../../src/engine/brief';
import { calculateReadiness } from '../../src/engine/readiness';
import { applyAcceptedProposal, proposeReplyResolutions } from '../../src/engine/reply';
import fixtures from '../fixtures/requests.json';

describe('Improvement 1: Evidence trace & 100% quote invariant', () => {
  it('ensures 100% of Confirmed and Unclear quotes across all fixtures are exact substrings', () => {
    for (const fx of fixtures) {
      const analysis = analyzeRequest(fx.text, '2026-12-17T00:00:00.000Z');
      const quoted = analysis.items.filter(
        (i) => i.status === 'confirmed' || i.status === 'unclear'
      );
      for (const item of quoted) {
        expect(item.evidence).not.toBeNull();
        const ev = item.evidence!;
        expect(fx.text.slice(ev.start, ev.end)).toBe(ev.text);
      }
    }
  });
});

describe('Improvement 2: Client reply loop', () => {
  it('proposes resolutions with reply evidence and updates brief & questions only on accept', () => {
    const initial = analyzeRequest(
      'Build a modern website quickly.',
      '2026-12-17T00:00:00.000Z'
    );
    const reply =
      'We need 5 pages with a contact form. Launch by 15 February, and budget is $2,500.';

    const proposals = proposeReplyResolutions(initial, reply);
    expect(proposals.length).toBeGreaterThanOrEqual(4);

    for (const prop of proposals) {
      expect(prop.evidence.doc).toBe('reply');
      expect(reply.slice(prop.evidence.start, prop.evidence.end)).toBe(
        prop.evidence.text
      );
    }

    // Apply all proposed resolutions manually
    let current = initial;
    const versions = [];
    for (const prop of proposals) {
      const res = applyAcceptedProposal(current, prop, reply, '2026-12-17T01:00:00.000Z');
      expect(res).not.toBeNull();
      current = res!.analysis;
      versions.push(res!.versionEntry);
    }

    expect(current.questions.length).toBeLessThan(initial.questions.length);
    expect(versions.length).toBe(proposals.length);

    const brief = generateBrief(current);
    const datesSection = brief.sections.find((s) => s.id === 'dates');
    expect(datesSection?.content).toContain('15 February');
  });
});

describe('Improvement 3: Quote-readiness meter', () => {
  it('computes weighted score and marks Ready to quote only when all P1 decisions are settled', () => {
    const vague = analyzeRequest(
      'Build a modern website quickly.',
      '2026-12-17T00:00:00.000Z'
    );
    const r1 = calculateReadiness(vague);
    expect(r1.totalWeight).toBe(26);
    expect(r1.readyToQuote).toBe(false);
    expect(r1.score).toBeLessThan(100);

    const p1Settled = analyzeRequest(
      'Build a 5 pages website with login and contact form. Launch by 20 March, budget is $3,000.',
      '2026-12-17T00:00:00.000Z'
    );
    const r2 = calculateReadiness(p1Settled);
    expect(r2.p1Settled).toBe(r2.p1Total);
    expect(r2.readyToQuote).toBe(true);
    expect(r2.formulaText).toContain('P1=3, P2=2, P3=1');
  });
});
