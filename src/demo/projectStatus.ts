import { calculateReadiness } from '../engine/readiness';
import type { DemoProject } from './types';

export interface DerivedProjectStatus {
  label:
    | 'Draft'
    | 'Analysed'
    | 'Awaiting client response'
    | 'Response received'
    | 'Clarifications reviewed'
    | 'Ready for quote';
  tone: 'neutral' | 'yellow' | 'blue' | 'orange' | 'green';
}

export function deriveProjectStatus(project: DemoProject): DerivedProjectStatus {
  if (!project.analysis) {
    return { label: 'Draft', tone: 'neutral' };
  }

  const readiness = calculateReadiness(project.analysis);
  if (readiness.readyToQuote) {
    return { label: 'Ready for quote', tone: 'green' };
  }

  const hasPendingReply = project.replies.some((r) => r.status === 'pending');
  if (hasPendingReply) {
    return { label: 'Response received', tone: 'orange' };
  }

  if (project.versionHistory.length > 0 || project.replies.length > 0) {
    return { label: 'Clarifications reviewed', tone: 'blue' };
  }

  if (project.publishedToClient) {
    return { label: 'Awaiting client response', tone: 'yellow' };
  }

  return { label: 'Analysed', tone: 'neutral' };
}
