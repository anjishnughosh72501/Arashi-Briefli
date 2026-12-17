import { describe, expect, it } from 'vitest';
import { runBriefQualityReview } from '../../src/demo/reviewEngine';
import { analyzeRequest } from '../../src/engine/analyze';
import { generateBrief } from '../../src/engine/brief';
import { applyAcceptedProposal, proposeReplyResolutions } from '../../src/engine/reply';

describe('runBriefQualityReview', () => {
  it('evaluates all 8 deterministic QA checks and flags P1 blockers on vague requests', () => {
    const analysis = analyzeRequest('Build a modern website quickly.');
    const brief = generateBrief(analysis);
    const report = runBriefQualityReview(analysis, brief);

    expect(report.findings).toHaveLength(8);
    expect(report.findings.find((f) => f.id === 'qa-evidence-integrity')?.status).toBe(
      'Pass'
    );
    expect(report.findings.find((f) => f.id === 'qa-critical-blockers')?.status).toBe(
      'Needs attention'
    );
    expect(report.findings.find((f) => f.id === 'qa-deadline-budget')?.status).toBe(
      'Needs attention'
    );
  });

  it('never creates new Confirmed items or mutates analysis', () => {
    const analysis = analyzeRequest('Build a modern website quickly.');
    const beforeCount = analysis.items.filter((i) => i.status === 'confirmed').length;
    const brief = generateBrief(analysis);

    runBriefQualityReview(analysis, brief);
    const afterCount = analysis.items.filter((i) => i.status === 'confirmed').length;
    expect(afterCount).toBe(beforeCount);
  });

  it('improves deadline/budget finding when verified reply proposals are accepted', () => {
    let analysis = analyzeRequest('Build a modern website quickly.');
    const reply = 'Launch deadline is 15 March, budget is $3,500.';
    const proposals = proposeReplyResolutions(analysis, reply);

    for (const prop of proposals) {
      const applied = applyAcceptedProposal(analysis, prop, reply);
      if (applied) analysis = applied.analysis;
    }

    const brief = generateBrief(analysis);
    const report = runBriefQualityReview(analysis, brief, [reply]);
    expect(report.findings.find((f) => f.id === 'qa-deadline-budget')?.status).toBe(
      'Pass'
    );
    expect(report.findings.find((f) => f.id === 'qa-evidence-integrity')?.status).toBe(
      'Pass'
    );
  });
});
