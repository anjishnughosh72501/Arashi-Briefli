import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyzeRequest } from '../../src/engine/analyze.ts';
import { mergeAiItems } from '../../src/engine/ai.ts';
import { calculateReadiness } from '../../src/engine/readiness.ts';
import { proposeReplyResolutions } from '../../src/engine/reply.ts';
import { classifyNliAdvisory } from '../../src/engine/nliAdvisory.ts';

describe('Audit finding reproductions (expected to fail before fixes)', () => {
  it('1a. Negated features: "No login. Payments are not required." must NOT be Confirmed', () => {
    const res = analyzeRequest('No login. Payments are not required.');
    const confirmed = res.items.filter((i) => i.status === 'confirmed');
    expect(confirmed).toHaveLength(0);
  });

  it('1b. Negated deliverable: "No online store needed." must NOT be Confirmed', () => {
    const res = analyzeRequest('No online store needed.');
    const confirmed = res.items.filter((i) => i.status === 'confirmed');
    expect(confirmed).toHaveLength(0);
  });

  it('1c. Budget "$5k" must NOT be truncated to "$5"', () => {
    const res = analyzeRequest('Budget $5k');
    const budget = res.items.find((i) => i.decisionKey === 'budget' && i.status === 'confirmed');
    expect(budget?.evidence?.text).toContain('$5k');
  });

  it('1d. Budget "$3.5k" must NOT be truncated to "$3"', () => {
    const res = analyzeRequest('Budget is $3.5k');
    const budget = res.items.find((i) => i.decisionKey === 'budget' && i.status === 'confirmed');
    expect(budget?.evidence?.text).toContain('$3.5k');
  });

  it('1e. Hedged deadline: "We are not sure about the deadline, but 15 March would be great." must NOT be Confirmed', () => {
    const res = analyzeRequest('We are not sure about the deadline, but 15 March would be great.');
    const confirmedDates = res.items.filter((i) => i.category === 'date' && i.status === 'confirmed');
    expect(confirmedDates).toHaveLength(0);
  });

  it('1f. Question deadline: "Do you think you could do it in 2 weeks?" must NOT be Confirmed', () => {
    const res = analyzeRequest('Do you think you could do it in 2 weeks?');
    const confirmedDates = res.items.filter((i) => i.category === 'date' && i.status === 'confirmed');
    expect(confirmedDates).toHaveLength(0);
  });

  it('1g. Background mention: "Our old site was built in WordPress and we hate it." must NOT be Confirmed platform', () => {
    const res = analyzeRequest('Our old site was built in WordPress and we hate it.');
    const confirmedPlatform = res.items.filter(
      (i) => i.decisionKey === 'platform' && i.status === 'confirmed'
    );
    expect(confirmedPlatform).toHaveLength(0);
  });

  it('1h. Vague constraint: "The website must be modern and fast." must NOT promote vague terms as Confirmed constraint', () => {
    const res = analyzeRequest('The website must be modern and fast.');
    const confirmedConstraints = res.items.filter(
      (i) => i.category === 'constraint' && i.status === 'confirmed'
    );
    expect(confirmedConstraints).toHaveLength(0);
  });

  it('2a. Indian & ordinal formats: "Launch by 15th March. Budget Rs 50,000." extracts deadline and budget', () => {
    const res = analyzeRequest('Launch by 15th March. Budget Rs 50,000.');
    const dateItem = res.items.find((i) => i.category === 'date' && i.status === 'confirmed');
    const budgetItem = res.items.find((i) => i.decisionKey === 'budget' && i.status === 'confirmed');
    expect(dateItem).toBeDefined();
    expect(budgetItem).toBeDefined();
  });

  it('2b. Currency/date formats: "₹50,000", "5000 USD", "by March", "Budget 2 lakh"', () => {
    const res = analyzeRequest('Budget ₹50,000 or 5000 USD or 2 lakh, launch by March.');
    const confirmedBudgets = res.items.filter(
      (i) => i.decisionKey === 'budget' && i.status === 'confirmed'
    );
    const confirmedDates = res.items.filter(
      (i) => i.decisionKey === 'deadline' && i.status === 'confirmed'
    );
    expect(confirmedBudgets.length).toBeGreaterThanOrEqual(1);
    expect(confirmedDates.length).toBeGreaterThanOrEqual(1);
  });

  it('3a. Reply matching ignores "don\'t know", "not sure", and "thanks"', () => {
    const analysis = analyzeRequest('Build a website.');
    const p1 = proposeReplyResolutions(analysis, "We don't know the budget yet.");
    const p2 = proposeReplyResolutions(analysis, "No deadline. I can't say who will approve.");
    const p3 = proposeReplyResolutions(analysis, 'Thanks for the text!');
    expect(p1).toHaveLength(0);
    expect(p2).toHaveLength(0);
    expect(p3).toHaveLength(0);
  });

  it('4. public/_redirects must not exist to shadow serverless /api routes', () => {
    expect(existsSync(resolve(process.cwd(), 'public/_redirects'))).toBe(false);
  });

  it('5. Heuristic NLI advisory must not claim MiniLM model ID', () => {
    const res = classifyNliAdvisory('Build a 5-page site', 'Looks good');
    expect(res.modelId).not.toBe('cross-encoder/nli-MiniLM2-L6-H768');
  });

  it('6. mergeAiItems clears matching Missing decision entry when AI confirms it', () => {
    const base = analyzeRequest('Build a website.');
    const merged = mergeAiItems(base, [
      {
        id: 'ai-1',
        category: 'feature',
        status: 'confirmed',
        title: 'Feature: Contact form',
        detail: 'contact form',
        decisionKey: 'features',
        evidence: { doc: 'request', start: 0, end: 5, text: 'Build' },
        source: 'ai',
      },
    ]);
    const missingFeatures = merged.items.find(
      (i) => i.status === 'missing' && i.decisionKey === 'features'
    );
    expect(missingFeatures).toBeUndefined();
  });

  it('7. Readiness gate is not Ready to quote when open unclear vague terms exist alongside P1s', () => {
    const res = analyzeRequest(
      'Build a 5-page website with contact form, launch 15 March, budget $5000, make it modern and fast.'
    );
    const readiness = calculateReadiness(res);
    expect(readiness.readyToQuote).toBe(false);
  });
});
