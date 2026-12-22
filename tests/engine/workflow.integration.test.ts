import { describe, expect, it } from 'vitest';
import { analyzeRequest } from '../../src/engine/analyze';
import { generateBrief, renderBriefMarkdown, TBC } from '../../src/engine/brief';
import { classifyWithNliModel } from '../../src/engine/nliModel';
import { proposeReplyResolutions, applyAcceptedProposal } from '../../src/engine/reply';

describe('end-to-end scoping workflow integration', () => {
  it('runs request -> extraction -> verification -> brief -> reply resolution -> markdown export', () => {
    const request =
      'Build a modern 5 pages website with a contact form. We do NOT need user authentication. We might add a blog. Budget is $3,000.';

    // 1. Analyze & verify evidence invariant
    const analysis = analyzeRequest(request, '2026-12-22T00:00:00.000Z');
    for (const item of analysis.items) {
      if (item.status === 'missing') {
        expect(item.evidence).toBeNull();
      } else {
        expect(item.evidence).not.toBeNull();
        expect(request.slice(item.evidence!.start, item.evidence!.end)).toBe(
          item.evidence!.text
        );
      }
    }

    // Negation & hypothetical checks
    expect(
      analysis.items.some(
        (i) => i.status === 'confirmed' && i.title.includes('authentication')
      )
    ).toBe(false);
    expect(
      analysis.items.find((i) => i.detail === 'blog')?.status
    ).toBe('unclear');

    // 2. Generate brief & verify unsettled fields stay TBC
    const brief = generateBrief(analysis);
    const md = renderBriefMarkdown(brief);
    expect(md).toContain('5 pages');
    expect(md).toContain(TBC);

    // 3. Propose & accept client reply resolution
    const reply = 'Launch deadline is 15 March. I will provide the copy and images.';
    const proposals = proposeReplyResolutions(analysis, reply);
    expect(proposals.length).toBeGreaterThanOrEqual(1);
    const accepted = applyAcceptedProposal(analysis, proposals[0]!, reply);
    expect(accepted).not.toBeNull();
    const updatedItem = accepted!.analysis.items.find(
      (i) => i.id === proposals[0]!.itemId
    );
    expect(updatedItem?.status).toBe('confirmed');
    expect(updatedItem?.evidence?.doc).toBe('reply');
  });

  it('gracefully falls back to advisory-local when Worker is unavailable in Node/unsupported browsers', async () => {
    const res = await classifyWithNliModel(
      'Build a 5 pages website with budget $2,500.',
      'Actually cancel that and change to $1,500 instead.',
      { useOnnx: true }
    );
    expect(res.mode).toBe('advisory-local');
    expect(res.predictedLabel).toBe('contradiction');
  });
});
