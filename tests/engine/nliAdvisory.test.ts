import { describe, expect, it } from 'vitest';
import { classifyNliAdvisory, NLI_MODEL_ID } from '../../src/engine/nliAdvisory';

describe('classifyNliAdvisory', () => {
  it('flags contradiction when feedback reverses scope or changes budget', () => {
    const res = classifyNliAdvisory(
      'Build a 5 pages website with budget $2,500.',
      'Actually cancel that and change to $1,500 instead.'
    );
    expect(res.modelId).toBe(NLI_MODEL_ID);
    expect(res.predictedLabel).toBe('contradiction');
    expect(res.contradictionScore).toBeGreaterThan(res.entailmentScore);
  });

  it('flags entailment when feedback confirms stated scope', () => {
    const res = classifyNliAdvisory(
      'Build a 5 pages marketing website with a contact form.',
      'Confirmed: 5 pages marketing website with a contact form.'
    );
    expect(res.predictedLabel).toBe('entailment');
    expect(res.entailmentScore).toBeGreaterThan(res.contradictionScore);
  });

  it('flags neutral when feedback adds new unstated details', () => {
    const res = classifyNliAdvisory(
      'Build a modern website quickly.',
      'Please also include multilingual French support.'
    );
    expect(res.predictedLabel).toBe('neutral');
  });

  it('flags entailment when feedback uses explicit approval cues', () => {
    const res = classifyNliAdvisory(
      'Build a 5 pages website for our studio.',
      'Looks good, approved! Go ahead.'
    );
    expect(res.predictedLabel).toBe('entailment');
    expect(res.entailmentScore).toBeGreaterThan(res.contradictionScore);
  });

  it('flags contradiction when feedback changes timeline or deadline', () => {
    const res = classifyNliAdvisory(
      'Launch the redesigned site by 15 March.',
      'We need it delivered by 30 April.'
    );
    expect(res.predictedLabel).toBe('contradiction');
    expect(res.contradictionScore).toBeGreaterThan(res.entailmentScore);
  });
});
