import { analyzeAndPersistProject } from './analysisService';
import { MemoryWorkspaceBackend } from './memoryBackend';
import type { ProjectDomain } from '../engine/types';

export interface SandboxConfig {
  seed: number;
  domain: ProjectDomain | 'random';
  ambiguity: 'low' | 'medium' | 'high';
  includeConflicts: boolean;
  missingDeadline: boolean;
  missingBudget: boolean;
  customRequest?: string;
}

export interface SandboxCheckResult {
  name: string;
  passed: boolean;
  detail: string;
}

export interface SandboxEvaluationReport {
  seed: number;
  domain: ProjectDomain;
  input: string;
  extractedCount: number;
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  conflictCount: number;
  evidenceChecks: {
    totalWithEvidence: number;
    passedInvariant: number;
    violations: string[];
  };
  missingDecisions: string[];
  conflictsDetected: string[];
  expectedVsActual: Array<{
    expectation: string;
    expected: string;
    actual: string;
    matched: boolean;
  }>;
  workflowOperationsCompleted: string[];
  failedChecks: SandboxCheckResult[];
  allChecks: SandboxCheckResult[];
  backend: MemoryWorkspaceBackend;
  projectId: string;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, list: T[]): T {
  return list[Math.floor(rng() * list.length)]!;
}

const DOMAIN_TEMPLATES: Record<Exclude<ProjectDomain, 'mixed' | 'general'>, string[]> = {
  website: [
    'We need a 5-page marketing website with a home page, pricing page, and contact form.',
    'Build a company website in Next.js with a blog, case studies, and newsletter signup.',
  ],
  ecommerce: [
    'We want an online store on Shopify with product catalog, cart, checkout, and Stripe payments.',
    'Build an ecommerce storefront with 20 product pages, search filter, and customer accounts.',
  ],
  mobile_app: [
    'Create a mobile app for iOS and Android using React Native with user login, push notifications, and booking calendar.',
    'We need an iOS mobile app with offline sync and Stripe checkout.',
  ],
  branding: [
    'Design a complete brand identity including logo, typography, color palette, and brand guide.',
    'We need a visual identity refresh with 3 logo concepts and stationery templates.',
  ],
  marketing: [
    'Launch a Q3 marketing campaign with SEO landing pages, email funnel, and ad creative.',
    'Build a lead gen newsletter and social media campaign with Google Analytics tracking.',
  ],
  backend_api: [
    'Develop a REST API in Node.js with PostgreSQL database, OAuth authentication, and webhook integration.',
    'Build a GraphQL microservice backend with admin panel and automated testing.',
  ],
  desktop_app: [
    'Build a cross-platform desktop app using Electron for macOS and Windows with system tray support.',
    'Create a Tauri desktop app with local SQLite storage and auto-update.',
  ],
};

export function generateRandomRequest(config: SandboxConfig): {
  text: string;
  resolvedDomain: ProjectDomain;
  expectations: {
    shouldHaveConflict: boolean;
    shouldMissDeadline: boolean;
    shouldMissBudget: boolean;
  };
} {
  const rng = mulberry32(config.seed);
  const domains: Array<Exclude<ProjectDomain, 'mixed' | 'general'>> = [
    'website',
    'ecommerce',
    'mobile_app',
    'branding',
    'marketing',
    'backend_api',
    'desktop_app',
  ];

  const resolvedDomain: ProjectDomain =
    config.domain === 'random' ? pick(rng, domains) : config.domain;

  const baseSentences: string[] = [];
  if (resolvedDomain === 'mixed') {
    baseSentences.push(pick(rng, DOMAIN_TEMPLATES.website));
    baseSentences.push(pick(rng, DOMAIN_TEMPLATES.backend_api));
  } else if (resolvedDomain === 'general') {
    baseSentences.push('We need a custom digital project with clear deliverables and a review process.');
  } else {
    baseSentences.push(pick(rng, DOMAIN_TEMPLATES[resolvedDomain]));
  }

  if (config.ambiguity === 'medium' || config.ambiguity === 'high') {
    baseSentences.push(
      pick(rng, [
        'Make it look modern, clean, and sleek with some interactive sections.',
        'We want something simple and affordable that launches quickly.',
      ])
    );
  }
  if (config.ambiguity === 'high') {
    baseSentences.push('Add standard features and so on, and handle the rest ASAP.');
  }

  if (!config.missingDeadline) {
    baseSentences.push(
      pick(rng, ['Target launch is by May 15.', 'We need delivery by 2027-03-01.'])
    );
  }
  if (!config.missingBudget) {
    baseSentences.push(
      pick(rng, ['Budget is $4,500.', 'Our fixed budget is $8,000.'])
    );
  }

  if (config.includeConflicts) {
    baseSentences.push(
      pick(rng, [
        'We need it launched by May 15, though final delivery by June 20 also works.',
        'Build it on WordPress, and also use custom Next.js for the same pages.',
        'No user login is needed, but include a user login and customer portal.',
      ])
    );
  }

  baseSentences.push('I will provide the copy and images; Sarah will approve the final release.');

  return {
    text: baseSentences.join(' '),
    resolvedDomain,
    expectations: {
      shouldHaveConflict: config.includeConflicts,
      shouldMissDeadline: config.missingDeadline,
      shouldMissBudget: config.missingBudget,
    },
  };
}

export async function runJudgeSandboxEvaluation(
  config: SandboxConfig
): Promise<SandboxEvaluationReport> {
  const generated = generateRandomRequest(config);
  const input = config.customRequest?.trim() ? config.customRequest.trim() : generated.text;

  const backend = new MemoryWorkspaceBackend();

  // 1. Register isolated sandbox freelancer & client
  const freelancer = await backend.register({
    email: `sandbox-freelancer-${config.seed}@briefli.sim`,
    password: 'sandbox-password-123',
    fullName: 'Sandbox Freelancer',
    role: 'freelancer',
  });

  const project = await backend.createProject({
    name: `[SIM] Judge Project #${config.seed}`,
    clientName: 'Sandbox Client',
    domain: generated.resolvedDomain,
  });

  const workflowOps: string[] = ['Registered sandbox freelancer', 'Created isolated sandbox project'];

  // 2. Run real analysis pipeline + persist
  const pipelineResult = await analyzeAndPersistProject(backend, project.id, input, {
    aiAssist: false,
  });
  workflowOps.push('Executed deterministic analysis pipeline & saved requirements/evidence');

  const bundleBefore = await backend.getProjectBundle(project.id);

  // 3. Verify evidence invariant on every stored evidence row
  const violations: string[] = [];
  for (const ev of bundleBefore.evidence) {
    const sliced = input.slice(ev.start_offset, ev.end_offset);
    if (sliced !== ev.quote_text) {
      violations.push(`Evidence ${ev.id}: slice("${sliced}") !== "${ev.quote_text}"`);
    }
  }

  // 4. Invite & join sandbox client
  const { rawToken } = await backend.createInvitation(
    project.id,
    `sandbox-client-${config.seed}@briefli.sim`,
    'client'
  );
  const client = await backend.register({
    email: `sandbox-client-${config.seed}@briefli.sim`,
    password: 'sandbox-password-123',
    fullName: 'Sandbox Client',
    role: 'client',
  });
  await backend.acceptInvitation(rawToken);
  workflowOps.push('Generated hashed invitation token & accepted as separate client user');

  // 5. Freelancer publishes questions, client answers one, freelancer accepts
  backend.impersonateUser(freelancer.user.id);
  const draftQuestionIds = bundleBefore.questions.slice(0, 2).map((q) => q.id);
  if (draftQuestionIds.length > 0) {
    await backend.publishQuestions(project.id, draftQuestionIds);
    workflowOps.push(`Published ${draftQuestionIds.length} clarification question(s)`);

    backend.impersonateUser(client.user.id);
    const resp = await backend.submitClarificationResponse(project.id, draftQuestionIds[0]!, {
      responseText: 'Confirmed for v1: target launch is 2027-04-01 with $5,000 budget.',
      explanation: 'Approved internally by stakeholders.',
    });
    workflowOps.push('Client submitted clarification response');

    backend.impersonateUser(freelancer.user.id);
    await backend.reviewClarificationResponse(resp.id, 'accepted', 'Confirmed and logged.');
    workflowOps.push('Freelancer reviewed & accepted clarification response');
  }

  // 6. Publish brief & client approves exact version hash
  const draftBrief = bundleBefore.briefVersions[0]!;
  const published = await backend.publishBriefVersion(draftBrief.id);
  workflowOps.push(`Published immutable brief v${published.version_number}`);

  backend.impersonateUser(client.user.id);
  await backend.submitBriefApproval(
    published.id,
    'approved',
    'Approved in sandbox evaluation.',
    published.content_hash
  );
  workflowOps.push(`Client approved exact brief v${published.version_number} hash`);

  // 7. Post-approval scope change request & deliverable tracking
  const cr = await backend.createChangeRequest(project.id, {
    title: 'Add CSV export',
    description: 'Client requested CSV export after brief approval.',
    proposedRequirement: 'Export report table as CSV.',
    scopeImpact: '+1 feature',
    deadlineImpact: '+2 days',
    budgetImpact: '+$400',
  });
  workflowOps.push('Client submitted post-approval change request');

  backend.impersonateUser(freelancer.user.id);
  await backend.decideChangeRequest(cr.id, 'approved', 'Approved with +2 days timeline.');
  workflowOps.push('Freelancer decided change request');

  const milestone = await backend.createMilestone(project.id, {
    title: 'Phase 1 Delivery',
    dueDate: '2027-04-01',
  });
  const deliverable = await backend.createDeliverable(project.id, {
    milestoneId: milestone.id,
    name: 'Core Deliverable',
    acceptanceCriteria: 'Meets brief checklist',
  });
  await backend.updateDeliverableStatus(deliverable.id, 'submitted', {
    submissionNote: 'Ready for client review.',
  });
  backend.impersonateUser(client.user.id);
  await backend.updateDeliverableStatus(deliverable.id, 'accepted', {
    reviewNote: 'Accepted in sandbox.',
  });
  workflowOps.push('Tracked milestone & deliverable from creation to client acceptance');

  // Re-impersonate freelancer for inspecting final bundle
  backend.impersonateUser(freelancer.user.id);

  const items = pipelineResult.analysis.items;
  const confirmedCount = items.filter((i) => i.status === 'confirmed').length;
  const unclearCount = items.filter((i) => i.status === 'unclear').length;
  const missingCount = items.filter((i) => i.status === 'missing').length;
  const conflictCount = items.filter((i) => i.status === 'conflict').length;

  const expectedVsActual = [
    {
      expectation: 'Evidence invariant (slice === quote)',
      expected: '0 violations',
      actual: `${violations.length} violations`,
      matched: violations.length === 0,
    },
    ...(config.customRequest
      ? []
      : [
          {
            expectation: 'Conflict detection',
            expected: generated.expectations.shouldHaveConflict ? '>= 1 conflict' : '0 conflicts',
            actual: `${conflictCount} conflict(s)`,
            matched: generated.expectations.shouldHaveConflict
              ? conflictCount >= 1
              : conflictCount === 0,
          },
          {
            expectation: 'Missing deadline detection',
            expected: generated.expectations.shouldMissDeadline ? 'deadline missing' : 'deadline present',
            actual: items.some((i) => i.decisionKey === 'deadline' && i.status === 'missing')
              ? 'deadline missing'
              : 'deadline present',
            matched:
              generated.expectations.shouldMissDeadline ===
              items.some((i) => i.decisionKey === 'deadline' && i.status === 'missing'),
          },
        ]),
  ];

  const allChecks: SandboxCheckResult[] = [
    {
      name: 'Evidence slice invariant',
      passed: violations.length === 0,
      detail:
        violations.length === 0
          ? `All ${bundleBefore.evidence.length} evidence quotes verified.`
          : violations.join('; '),
    },
    {
      name: 'Missing items have null evidence',
      passed: items.filter((i) => i.status === 'missing').every((i) => i.evidence === null),
      detail: 'Verified all missing decisions carry null evidence.',
    },
    {
      name: 'End-to-end workflow execution',
      passed: workflowOps.length >= 6,
      detail: `${workflowOps.length} workflow operations completed.`,
    },
    ...expectedVsActual.map((row) => ({
      name: row.expectation,
      passed: row.matched,
      detail: `Expected: ${row.expected} | Actual: ${row.actual}`,
    })),
  ];

  return {
    seed: config.seed,
    domain: pipelineResult.analysis.domain ?? generated.resolvedDomain,
    input,
    extractedCount: items.length,
    confirmedCount,
    unclearCount,
    missingCount,
    conflictCount,
    evidenceChecks: {
      totalWithEvidence: bundleBefore.evidence.length,
      passedInvariant: bundleBefore.evidence.length - violations.length,
      violations,
    },
    missingDecisions: items.filter((i) => i.status === 'missing').map((i) => i.title),
    conflictsDetected: items.filter((i) => i.status === 'conflict').map((i) => `${i.title}: ${i.detail}`),
    expectedVsActual,
    workflowOperationsCompleted: workflowOps,
    failedChecks: allChecks.filter((c) => !c.passed),
    allChecks,
    backend,
    projectId: project.id,
  };
}
