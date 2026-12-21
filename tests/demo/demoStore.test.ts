import { beforeEach, describe, expect, it } from 'vitest';
import { analyzeRequest } from '../../src/engine/analyze';
import { proposeReplyResolutions } from '../../src/engine/reply';
import { verifyEvidence } from '../../src/engine/verify';
import {
  addFeedback,
  addReply,
  createTicket,
  DEMO_STORAGE_KEY,
  initializeDemo,
  loadDemoState,
  publishBrief,
  resetDemo,
  updateProject,
  updateTicketStatus,
} from '../../src/demo/demoStore';
import { DEMO_SCENARIOS } from '../../src/demo/scenarios';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

describe('demoScenarios & evidence invariant', () => {
  it('all seeded scenarios satisfy the strict evidence invariant', () => {
    for (const scenario of DEMO_SCENARIOS) {
      const analysis = analyzeRequest(scenario.originalRequest);
      expect(analysis.items.length).toBeGreaterThan(0);

      for (const item of analysis.items) {
        if (item.status === 'missing') {
          expect(item.evidence).toBeNull();
        } else {
          expect(item.evidence).not.toBeNull();
          const ev = item.evidence!;
          expect(scenario.originalRequest.slice(ev.start, ev.end)).toBe(ev.text);
          expect(verifyEvidence(scenario.originalRequest, item)).not.toBeNull();
        }
      }

      const proposals = proposeReplyResolutions(analysis, scenario.replies.complete);
      expect(proposals.length).toBeGreaterThan(0);
    }
  });

  it('scenario 1 classifies website as confirmed, modern/quickly as unclear, and core gaps as missing', () => {
    const scenario1 = DEMO_SCENARIOS[0]!;
    const analysis = analyzeRequest(scenario1.originalRequest);

    expect(
      analysis.items.some(
        (i) => i.status === 'confirmed' && i.title.toLowerCase().includes('website')
      )
    ).toBe(true);
    expect(
      analysis.items.some(
        (i) => i.status === 'unclear' && i.title.toLowerCase().includes('modern')
      )
    ).toBe(true);
    expect(
      analysis.items.some(
        (i) => i.status === 'unclear' && i.title.toLowerCase().includes('quickly')
      )
    ).toBe(true);

    const missingKeys = new Set(
      analysis.items.filter((i) => i.status === 'missing').map((i) => i.decisionKey)
    );
    expect(missingKeys.has('pages')).toBe(true);
    expect(missingKeys.has('features')).toBe(true);
    expect(missingKeys.has('deadline')).toBe(true);
    expect(missingKeys.has('budget')).toBe(true);
  });
});

describe('demoStore persistence & workflow mutations', () => {
  beforeEach(() => {
    const storage = createMemoryStorage();
    Object.defineProperty(globalThis, 'window', {
      value: {
        localStorage: storage,
        addEventListener: () => {},
        removeEventListener: () => {},
      },
      configurable: true,
    });
  });

  it('initializes, saves, loads, publishes, adds reply/feedback, and resets', () => {
    const init = initializeDemo('website-redesign');
    expect(init.project.scenarioId).toBe('website-redesign');
    expect(init.project.publishedToClient).toBe(false);

    const updated = updateProject(init.project, { name: 'Custom Project Name' });
    expect(loadDemoState().project.name).toBe('Custom Project Name');

    const published = publishBrief(updated, 'Please answer these questions.');
    expect(published.publishedToClient).toBe(true);
    expect(published.publishedQuestionsMessage).toBe('Please answer these questions.');

    const withReply = addReply(published, 'We need 5 pages and budget is $3,500.');
    expect(withReply.replies).toHaveLength(1);
    expect(withReply.replies[0]?.status).toBe('pending');

    const withFeedback = addFeedback(withReply, 'approved', 'Looks good!');
    expect(withFeedback.feedback).toHaveLength(1);
    expect(withFeedback.feedback[0]?.type).toBe('approved');

    const reset = resetDemo('ecommerce-store');
    expect(reset.project.scenarioId).toBe('ecommerce-store');
    expect(reset.project.replies).toHaveLength(0);
    expect(reset.project.feedback).toHaveLength(0);
    expect(reset.project.publishedToClient).toBe(false);
  });

  it('recovers gracefully from corrupted localStorage JSON', () => {
    window.localStorage.setItem(DEMO_STORAGE_KEY, '{not-valid-json');
    const loaded = loadDemoState();
    expect(loaded.loadError).not.toBeNull();
    expect(loaded.project.scenarioId).toBe('website-redesign');
  });

  it('creates sequential token tickets and updates their status across workflow', () => {
    const init = initializeDemo('website-redesign');
    const withFirst = createTicket(init.project, {
      kind: 'complaint',
      subject: 'Missing deadline',
      message: 'Please clarify launch date.',
    });
    expect(withFirst.tickets).toHaveLength(1);
    expect(withFirst.tickets?.[0]?.token).toBe('BRL-101');
    expect(withFirst.tickets?.[0]?.status).toBe('open');

    const withSecond = createTicket(withFirst, {
      kind: 'review',
      subject: 'Check mobile layout',
      message: 'Confirm tablet breakpoints.',
      isSimulated: true,
    });
    expect(withSecond.tickets).toHaveLength(2);
    expect(withSecond.tickets?.[0]?.token).toBe('BRL-102');

    const resolved = updateTicketStatus(
      withSecond,
      withFirst.tickets![0]!.id,
      'resolved',
      'Added 15 March target.'
    );
    const updatedFirst = resolved.tickets?.find((t) => t.token === 'BRL-101');
    expect(updatedFirst?.status).toBe('resolved');
    expect(updatedFirst?.resolutionNote).toBe('Added 15 March target.');
  });
});
