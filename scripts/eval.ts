import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { analyzeRequest } from '../src/engine/analyze.ts';

interface Fixture {
  id: string;
  text: string;
  expectedVagueTerms: string[];
  expectedConfirmedQuotes: string[];
  expectedMissingDecisions: string[];
}

const fixturesPath = resolve(process.cwd(), 'tests/fixtures/requests.json');
const fixtures = JSON.parse(readFileSync(fixturesPath, 'utf-8')) as Fixture[];

interface Counter {
  tp: number;
  fp: number;
  fn: number;
}

const vagueCounter: Counter = { tp: 0, fp: 0, fn: 0 };
const confirmedCounter: Counter = { tp: 0, fp: 0, fn: 0 };
const missingCounter: Counter = { tp: 0, fp: 0, fn: 0 };

let invariantViolations = 0;
let unsupportedConfirmed = 0;

for (const fx of fixtures) {
  const analysis = analyzeRequest(fx.text, '2026-12-17T00:00:00.000Z');

  // 1. Check evidence invariant on every item
  for (const item of analysis.items) {
    if (item.status === 'missing') {
      if (item.evidence !== null) invariantViolations++;
    } else {
      if (
        !item.evidence ||
        fx.text.slice(item.evidence.start, item.evidence.end) !== item.evidence.text
      ) {
        invariantViolations++;
        if (item.status === 'confirmed') unsupportedConfirmed++;
      }
    }
  }

  // 2. Vague terms recall & precision
  const actualVague = analysis.items
    .filter((i) => i.category === 'vague_term' && i.evidence)
    .map((i) => i.evidence!.text.toLowerCase());
  const expectedVague = fx.expectedVagueTerms.map((t) => t.toLowerCase());

  for (const exp of expectedVague) {
    if (actualVague.some((a) => a === exp || a.includes(exp))) {
      vagueCounter.tp++;
    } else {
      vagueCounter.fn++;
    }
  }
  for (const act of actualVague) {
    if (!expectedVague.some((e) => act === e || act.includes(e))) {
      vagueCounter.fp++;
    }
  }

  // 3. Confirmed quotes recall
  const actualConfirmed = analysis.items
    .filter((i) => i.status === 'confirmed' && i.evidence)
    .map((i) => i.evidence!.text.toLowerCase());
  const expectedConfirmed = fx.expectedConfirmedQuotes.map((t) => t.toLowerCase());

  for (const exp of expectedConfirmed) {
    if (actualConfirmed.some((a) => a === exp || a.includes(exp) || exp.includes(a))) {
      confirmedCounter.tp++;
    } else {
      confirmedCounter.fn++;
    }
  }
  for (const act of actualConfirmed) {
    if (expectedConfirmed.some((e) => act === e || act.includes(e) || e.includes(act))) {
      // counted in tp
    } else {
      confirmedCounter.fp++;
    }
  }

  // 4. Missing decisions recall
  const actualMissing = new Set(
    analysis.items
      .filter((i) => i.status === 'missing' && i.decisionKey)
      .map((i) => i.decisionKey!)
  );
  for (const exp of fx.expectedMissingDecisions) {
    if (actualMissing.has(exp as never)) {
      missingCounter.tp++;
    } else {
      missingCounter.fn++;
    }
  }
}

function pct(num: number, den: number): string {
  if (den === 0) return '100.0%';
  return `${((num / den) * 100).toFixed(1)}%`;
}

console.log(`Evaluated ${fixtures.length} fixtures:`);
console.log(
  `  vague_term: recall=${pct(vagueCounter.tp, vagueCounter.tp + vagueCounter.fn)}, precision=${pct(vagueCounter.tp, vagueCounter.tp + vagueCounter.fp)}`
);
console.log(
  `  confirmed:  recall=${pct(confirmedCounter.tp, confirmedCounter.tp + confirmedCounter.fn)}, precision=${pct(confirmedCounter.tp, confirmedCounter.tp + confirmedCounter.fp)}`
);
console.log(
  `  missing:    recall=${pct(missingCounter.tp, missingCounter.tp + missingCounter.fn)}`
);
console.log(`  evidence_invariant_violations: ${invariantViolations}`);
console.log(`  unsupported_confirmed_items:   ${unsupportedConfirmed}`);

// Adversarial suite evaluation
interface AdversarialFixture {
  id: string;
  text: string;
  forbiddenConfirmed: string[];
  expectedConfirmedQuotes: string[];
}

const advPath = resolve(process.cwd(), 'tests/fixtures/adversarial.json');
const advFixtures = JSON.parse(readFileSync(advPath, 'utf-8')) as AdversarialFixture[];
let advFalseConfirmed = 0;
let advTp = 0;
let advFn = 0;
let advFp = 0;

for (const fx of advFixtures) {
  const analysis = analyzeRequest(fx.text, '2026-12-17T00:00:00.000Z');
  for (const item of analysis.items) {
    if (item.status === 'missing') {
      if (item.evidence !== null) invariantViolations++;
    } else if (
      !item.evidence ||
      fx.text.slice(item.evidence.start, item.evidence.end) !== item.evidence.text
    ) {
      invariantViolations++;
      if (item.status === 'confirmed') unsupportedConfirmed++;
    }
  }

  const confirmedItems = analysis.items.filter((i) => i.status === 'confirmed');
  const confirmedTexts = confirmedItems.map((i) =>
    `${i.title} ${i.evidence?.text ?? i.detail}`.toLowerCase()
  );

  for (const forbidden of fx.forbiddenConfirmed) {
    const fLower = forbidden.toLowerCase();
    if (confirmedTexts.some((c) => c.includes(fLower))) {
      advFalseConfirmed++;
      console.error(`[FAIL] False Confirmed in ${fx.id}: "${forbidden}" in "${fx.text}"`);
    }
  }

  const actualQuotes = confirmedItems
    .filter((i) => i.evidence)
    .map((i) => i.evidence!.text.toLowerCase());
  const expectedQuotes = fx.expectedConfirmedQuotes.map((q) => q.toLowerCase());

  for (const exp of expectedQuotes) {
    if (actualQuotes.some((a) => a === exp || a.includes(exp) || exp.includes(a))) {
      advTp++;
    } else {
      advFn++;
    }
  }
  for (const act of actualQuotes) {
    if (!expectedQuotes.some((e) => act === e || act.includes(e) || e.includes(act))) {
      advFp++;
    }
  }
}

console.log(`\nEvaluated ${advFixtures.length} adversarial fixtures:`);
console.log(
  `  confirmed:  recall=${pct(advTp, advTp + advFn)}, precision=${pct(advTp, advTp + advFp)}`
);
console.log(`  false_confirmed_on_adversarial: ${advFalseConfirmed}`);

if (invariantViolations > 0 || unsupportedConfirmed > 0 || advFalseConfirmed > 0) {
  process.exit(1);
}
