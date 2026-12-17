import { describe, expect, it } from 'vitest';
import { analyzeRequest } from '../../src/engine/analyze';
import {
  BRIEF_FOOTER,
  BRIEF_HEADER,
  generateBrief,
  renderBriefMarkdown,
  renderBriefPlainText,
  TBC,
} from '../../src/engine/brief';

describe('brief and checklist generation', () => {
  it('uses only confirmed items and marks unsettled sections as To be confirmed', () => {
    const analysis = analyzeRequest(
      'Build a modern website quickly.',
      '2026-12-17T00:00:00.000Z'
    );
    const brief = generateBrief(analysis);

    expect(brief.header).toBe(BRIEF_HEADER);
    expect(brief.footer).toBe(BRIEF_FOOTER);

    const deliverables = brief.sections.find((s) => s.id === 'deliverables');
    const dates = brief.sections.find((s) => s.id === 'dates');
    const dod = brief.sections.find((s) => s.id === 'definition_of_done');

    expect(deliverables?.content).toContain('website');
    expect(dates?.content).toBe(TBC);
    expect(dod?.content).toBe(TBC);

    // Must never contain vague terms as confirmed facts in Dates/Features
    expect(dates?.content).not.toContain('quickly');

    // Checklist includes confirmed deliverable + P1 missing items labelled To be confirmed
    expect(
      brief.checklist.some((c) => c.isConfirmed && c.label.includes('website'))
    ).toBe(true);
    expect(brief.checklist.some((c) => !c.isConfirmed && c.label.includes(TBC))).toBe(
      true
    );

    const md = renderBriefMarkdown(brief);
    const txt = renderBriefPlainText(brief);
    expect(md).toContain(BRIEF_HEADER);
    expect(md).toContain(BRIEF_FOOTER);
    expect(txt).toContain(BRIEF_HEADER);
    expect(txt).toContain(BRIEF_FOOTER);
  });
});
