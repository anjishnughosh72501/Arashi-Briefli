import { DEFAULT_SCENARIO_ID, getScenarioById } from './scenarios';
import type {
  DemoActivityEntry,
  DemoFeedback,
  DemoProject,
  DemoReply,
  DemoStoreState,
  DemoTicket,
  TicketKind,
  TicketStatus,
} from './types';

export const DEMO_STORAGE_KEY = 'briefli_demo_project_v1';
const LEGACY_DRAFT_KEY = 'briefready_draft_v1';
const DRAFT_KEY = 'briefli_draft_v1';

let inMemoryProject: DemoProject | null = null;

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function isLocalStorageAvailable(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const probeKey = '__briefli_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

export function createProjectFromScenario(
  scenarioId = DEFAULT_SCENARIO_ID,
  overrideRequest?: string
): DemoProject {
  const scenario = getScenarioById(scenarioId);
  const now = new Date().toISOString();
  const originalRequest =
    overrideRequest !== undefined ? overrideRequest : scenario.originalRequest;

  return {
    id: `proj-${scenario.id}`,
    scenarioId: scenario.id,
    name: scenario.projectName,
    clientName: scenario.clientName,
    freelancerName: scenario.freelancerName,
    originalRequest,
    analysis: null,
    brief: null,
    questions: [],
    publishedToClient: false,
    replies: [],
    feedback: [],
    savedPointers: [],
    tickets: [],
    versionHistory: [],
    activityLog: [
      {
        id: createId('act'),
        actor: 'system',
        summary: `Initialized demo scenario "${scenario.label}".`,
        createdAt: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
}

export function isValidDemoProject(raw: unknown): raw is DemoProject {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    typeof obj.scenarioId === 'string' &&
    typeof obj.name === 'string' &&
    typeof obj.clientName === 'string' &&
    typeof obj.freelancerName === 'string' &&
    typeof obj.originalRequest === 'string' &&
    Array.isArray(obj.questions) &&
    typeof obj.publishedToClient === 'boolean' &&
    Array.isArray(obj.replies) &&
    Array.isArray(obj.feedback) &&
    Array.isArray(obj.versionHistory) &&
    Array.isArray(obj.activityLog) &&
    typeof obj.createdAt === 'string' &&
    typeof obj.updatedAt === 'string'
  );
}

export function saveDemoState(project: DemoProject): {
  ok: boolean;
  storageAvailable: boolean;
  error?: string;
} {
  inMemoryProject = project;
  if (!isLocalStorageAvailable()) {
    return {
      ok: false,
      storageAvailable: false,
      error:
        'localStorage is unavailable. Changes are kept in memory for this session only.',
    };
  }
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(project));
    return { ok: true, storageAvailable: true };
  } catch (err) {
    return {
      ok: false,
      storageAvailable: false,
      error: err instanceof Error ? err.message : 'Failed to persist demo state.',
    };
  }
}

export function initializeDemo(scenarioId = DEFAULT_SCENARIO_ID): DemoStoreState {
  const storageAvailable = isLocalStorageAvailable();
  let migratedRequest: string | undefined;

  if (storageAvailable) {
    try {
      const existingDraft =
        window.localStorage.getItem(DRAFT_KEY) ??
        window.localStorage.getItem(LEGACY_DRAFT_KEY);
      if (existingDraft && existingDraft.trim()) {
        migratedRequest = existingDraft;
      }
    } catch {
      // Ignore draft migration errors
    }
  }

  const project = createProjectFromScenario(scenarioId, migratedRequest);
  saveDemoState(project);
  return {
    project,
    storageAvailable,
    loadError: null,
  };
}

export function loadDemoState(): DemoStoreState {
  const storageAvailable = isLocalStorageAvailable();

  if (!storageAvailable) {
    if (!inMemoryProject) {
      inMemoryProject = createProjectFromScenario(DEFAULT_SCENARIO_ID);
    }
    return {
      project: inMemoryProject,
      storageAvailable: false,
      loadError: null,
    };
  }

  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      return initializeDemo(DEFAULT_SCENARIO_ID);
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isValidDemoProject(parsed)) {
      const fallback = createProjectFromScenario(DEFAULT_SCENARIO_ID);
      saveDemoState(fallback);
      return {
        project: fallback,
        storageAvailable: true,
        loadError:
          'Saved demo data was invalid and has been restored to the default scenario.',
      };
    }
    inMemoryProject = parsed;
    return {
      project: parsed,
      storageAvailable: true,
      loadError: null,
    };
  } catch {
    const fallback = createProjectFromScenario(DEFAULT_SCENARIO_ID);
    saveDemoState(fallback);
    return {
      project: fallback,
      storageAvailable: true,
      loadError: 'Saved demo data could not be parsed and has been reset.',
    };
  }
}

export function resetDemo(scenarioId = DEFAULT_SCENARIO_ID): DemoStoreState {
  const storageAvailable = isLocalStorageAvailable();
  if (storageAvailable) {
    try {
      window.localStorage.removeItem(DRAFT_KEY);
      window.localStorage.removeItem(LEGACY_DRAFT_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  const project = createProjectFromScenario(scenarioId);
  saveDemoState(project);
  return {
    project,
    storageAvailable,
    loadError: null,
  };
}

export function addActivityEntry(
  project: DemoProject,
  actor: DemoActivityEntry['actor'],
  summary: string
): DemoProject {
  const now = new Date().toISOString();
  const entry: DemoActivityEntry = {
    id: createId('act'),
    actor,
    summary,
    createdAt: now,
  };
  return {
    ...project,
    activityLog: [entry, ...project.activityLog].slice(0, 50),
    updatedAt: now,
  };
}

export function updateProject(
  project: DemoProject,
  patch: Partial<DemoProject>
): DemoProject {
  const updated: DemoProject = {
    ...project,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  saveDemoState(updated);
  return updated;
}

export function publishBrief(
  project: DemoProject,
  questionsMessage?: string
): DemoProject {
  const withActivity = addActivityEntry(
    project,
    'freelancer',
    'Published brief and clarification questions to the Client Portal.'
  );
  return updateProject(withActivity, {
    publishedToClient: true,
    publishedQuestionsMessage: questionsMessage ?? project.publishedQuestionsMessage,
    publishedSnapshot: project.brief
      ? {
          brief: structuredClone(project.brief),
          questions: structuredClone(project.questions),
          originalRequest: project.originalRequest,
          publishedAt: new Date().toISOString(),
        }
      : project.publishedSnapshot ?? null,
  });
}

export function addReply(project: DemoProject, text: string): DemoProject {
  const now = new Date().toISOString();
  const reply: DemoReply = {
    id: createId('reply'),
    text,
    createdAt: now,
    status: 'pending',
  };
  const withActivity = addActivityEntry(
    project,
    'client',
    'Submitted a clarification response from the Client Portal.'
  );
  return updateProject(withActivity, {
    replies: [reply, ...withActivity.replies],
  });
}

export function addFeedback(
  project: DemoProject,
  type: DemoFeedback['type'],
  text: string,
  isSimulated = false
): DemoProject {
  const now = new Date().toISOString();
  const feedbackItem: DemoFeedback = {
    id: createId('fb'),
    type,
    text,
    createdAt: now,
    isSimulated,
  };
  const label =
    type === 'approved'
      ? 'Approved current draft'
      : type === 'changes_requested'
        ? 'Requested changes on draft'
        : 'Left a general comment';
  const withActivity = addActivityEntry(project, 'client', `${label} in Client Portal.`);
  return updateProject(withActivity, {
    feedback: [feedbackItem, ...withActivity.feedback],
  });
}

export function createTicket(
  project: DemoProject,
  input: {
    kind: TicketKind;
    subject: string;
    message: string;
    isSimulated?: boolean;
  }
): DemoProject {
  const existing = project.tickets ?? [];
  const nextNumber = 101 + existing.length;
  const token = `BRL-${nextNumber}`;
  const now = new Date().toISOString();
  const ticket: DemoTicket = {
    id: createId('tkt'),
    token,
    kind: input.kind,
    subject: input.subject.trim(),
    message: input.message.trim(),
    status: 'open',
    createdAt: now,
    updatedAt: now,
    isSimulated: input.isSimulated,
  };
  const withActivity = addActivityEntry(
    project,
    'client',
    `Opened ${input.kind} ticket ${token}: ${ticket.subject}`
  );
  return updateProject(withActivity, {
    tickets: [ticket, ...(withActivity.tickets ?? [])],
  });
}

export function updateTicketStatus(
  project: DemoProject,
  ticketId: string,
  status: TicketStatus,
  resolutionNote?: string
): DemoProject {
  const now = new Date().toISOString();
  const existing = project.tickets ?? [];
  const target = existing.find((t) => t.id === ticketId);
  if (!target) return project;

  const updatedTickets = existing.map((t) =>
    t.id === ticketId
      ? {
          ...t,
          status,
          resolutionNote:
            resolutionNote !== undefined ? resolutionNote.trim() : t.resolutionNote,
          updatedAt: now,
        }
      : t
  );
  const withActivity = addActivityEntry(
    project,
    'freelancer',
    `Updated ticket ${target.token} to ${status.replace('_', ' ')}.`
  );
  return updateProject(withActivity, {
    tickets: updatedTickets,
  });
}

export function subscribeToDemoStorage(
  onExternalUpdate: (state: DemoStoreState) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (event: StorageEvent) => {
    if (event.key === DEMO_STORAGE_KEY && event.newValue) {
      onExternalUpdate(loadDemoState());
    }
  };
  window.addEventListener('storage', handler);
  return () => window.removeEventListener('storage', handler);
}
