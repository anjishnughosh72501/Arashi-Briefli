import { describe, expect, it } from 'vitest';
import {
  extractConstraints,
  extractCounts,
  extractDates,
  extractDeliverables,
  extractFeatures,
  extractResponsibilities,
  extractVagueTerms,
} from '../../src/engine/extractors';
import { detectProjectType, evaluateMissingDecisions } from '../../src/engine/decisions';
import { splitClauses, splitSentences } from '../../src/engine/segment';

function makeNextId() {
  let i = 1;
  return () => `t-${i++}`;
}

describe('segmenter', () => {
  it('preserves exact offsets even with CRLF line endings', () => {
    const original = 'Build a website.\r\nMake it fast, and add login.';
    const sentences = splitSentences(original);
    expect(sentences.length).toBe(2);
    for (const s of sentences) {
      expect(original.slice(s.start, s.end)).toBe(s.text);
    }
    const clauses = splitClauses(original, sentences[1]!);
    expect(clauses.map((c) => c.text)).toEqual(['Make it fast', 'add login.']);
    for (const c of clauses) {
      expect(original.slice(c.start, c.end)).toBe(c.text);
    }
  });
});

describe('extractors', () => {
  it('extracts deliverable nouns with exact offsets', () => {
    const text = 'We need a landing page and an ecommerce store.';
    const res = extractDeliverables(text, makeNextId());
    expect(res.map((r) => r.item.evidence?.text)).toEqual([
      'landing page',
      'ecommerce store',
    ]);
  });

  it('extracts stated counts', () => {
    const text = 'Include 5 pages, three screens, and 2 rounds of revisions.';
    const res = extractCounts(text, makeNextId());
    expect(res.map((r) => r.item.evidence?.text)).toEqual([
      '5 pages',
      'three screens',
      '2 rounds of revisions',
    ]);
  });

  it('extracts features', () => {
    const text = 'Users need login, Stripe payment, and a contact form.';
    const res = extractFeatures(text, makeNextId());
    expect(res.map((r) => r.item.title)).toEqual([
      'Feature: User login / authentication',
      'Feature: Payments / checkout',
      'Feature: Contact form',
    ]);
  });

  it('extracts constraints and budget', () => {
    const text = 'Built with React, budget is $2,500, must work on mobile.';
    const res = extractConstraints(text, makeNextId());
    expect(res.length).toBeGreaterThanOrEqual(2);
    expect(res.some((r) => r.item.decisionKey === 'platform')).toBe(true);
    expect(res.some((r) => r.item.decisionKey === 'budget')).toBe(true);
  });

  it('extracts concrete dates and durations', () => {
    const text = 'Deliver by 15 January or in 2 weeks (2026-01-15).';
    const res = extractDates(text, makeNextId());
    expect(res.map((r) => r.item.evidence?.text)).toEqual(
      expect.arrayContaining(['15 January', 'in 2 weeks', '2026-01-15'])
    );
  });

  it('extracts responsibilities', () => {
    const text = 'I will provide the copy and you will write the code.';
    const res = extractResponsibilities(text, makeNextId());
    expect(res.length).toBe(2);
    expect(res[0]?.item.decisionKey).toBe('content_owner');
  });

  it('extracts vague terms case-insensitively on whole words', () => {
    const text = 'Make it MODERN, clean, and like Stripe, etc.';
    const res = extractVagueTerms(text, makeNextId());
    expect(res.map((r) => r.item.evidence?.text)).toEqual([
      'MODERN',
      'clean',
      'like Stripe',
      'etc.',
    ]);
  });

  it('does not confirm negated or tentative deliverables, features, or dates', () => {
    const text =
      'Build a website. We do NOT need user authentication. We might add a blog. Would it be possible to add payments? Maybe launch by 15 March.';
    const deliverables = extractDeliverables(text, makeNextId());
    expect(deliverables.find((d) => d.item.detail === 'website')?.item.status).toBe(
      'confirmed'
    );
    expect(deliverables.find((d) => d.item.detail === 'blog')?.item.status).toBe(
      'unclear'
    );

    const features = extractFeatures(text, makeNextId());
    expect(
      features.find((f) => f.item.title.includes('authentication'))?.item.status
    ).toBe('excluded');
    expect(features.find((f) => f.item.title.includes('Payments'))?.item.status).toBe(
      'unclear'
    );

    const dates = extractDates(text, makeNextId());
    expect(dates.find((d) => d.item.detail === '15 March')?.item.status).toBe('unclear');
  });

  it('adds project-type-aware missing checks only when relevant', () => {
    const ecomText = 'Need an online store with Stripe checkout.';
    expect(detectProjectType(ecomText)).toBe('ecommerce');
    const missing = evaluateMissingDecisions(ecomText, [], makeNextId());
    expect(
      missing.some((m) => m.item.title === 'Shipping, tax & catalog rules')
    ).toBe(true);
  });
});
