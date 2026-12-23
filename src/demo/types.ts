import type { GeneratedBrief } from '../engine/brief';
import type { SavedPointer } from '../engine/pointers';
import type { VersionEntry } from '../engine/reply';
import type { Analysis, Question } from '../engine/types';

export type DemoRole = 'freelancer' | 'client';

export interface DemoReply {
  id: string;
  text: string;
  createdAt: string;
  status: 'pending' | 'reviewed';
}

export interface DemoFeedback {
  id: string;
  type: 'approved' | 'changes_requested' | 'comment';
  text: string;
  createdAt: string;
  isSimulated?: boolean;
}

export type TicketKind = 'complaint' | 'review';
export type TicketStatus = 'open' | 'in_review' | 'resolved';

export interface DemoTicket {
  id: string;
  token: string;
  kind: TicketKind;
  subject: string;
  message: string;
  status: TicketStatus;
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
  isSimulated?: boolean;
}

export interface DemoTicketPreset {
  id: string;
  label: string;
  kind: TicketKind;
  subject: string;
  message: string;
}

export interface DemoActivityEntry {
  id: string;
  actor: 'freelancer' | 'client' | 'system';
  summary: string;
  createdAt: string;
}

export interface PublishedSnapshot {
  brief: GeneratedBrief;
  questions: Question[];
  originalRequest: string;
  publishedAt: string;
}

export interface DemoProject {
  id: string;
  scenarioId: string;
  name: string;
  clientName: string;
  freelancerName: string;
  originalRequest: string;
  analysis: Analysis | null;
  brief: GeneratedBrief | null;
  questions: Question[];
  publishedToClient: boolean;
  publishedSnapshot?: PublishedSnapshot | null;
  publishedQuestionsMessage?: string;
  replies: DemoReply[];
  feedback: DemoFeedback[];
  savedPointers?: SavedPointer[];
  tickets?: DemoTicket[];
  versionHistory: VersionEntry[];
  activityLog: DemoActivityEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface DemoScenarioReplies {
  complete: string;
  partial: string;
  changeRequest: string;
}

export interface DemoScenarioFeedbackFixture {
  id: string;
  label: string;
  type: DemoFeedback['type'];
  text: string;
}

export interface DemoScenario {
  id: string;
  label: string;
  projectName: string;
  clientName: string;
  freelancerName: string;
  originalRequest: string;
  replies: DemoScenarioReplies;
  feedbackFixtures: DemoScenarioFeedbackFixture[];
}

export interface DemoStoreState {
  project: DemoProject;
  storageAvailable: boolean;
  loadError: string | null;
}
