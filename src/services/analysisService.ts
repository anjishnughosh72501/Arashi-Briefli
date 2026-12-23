import { ANALYSIS_ENGINE_VERSION, analyzeRequest } from '../engine/analyze';
import { generateStructuredBrief } from '../engine/brief';
import { calculateReadiness } from '../engine/readiness';
import type { Analysis, Item } from '../engine/types';
import { verifyEvidence } from '../engine/verify';
import type {
  BriefChecklistItem,
  RequirementCategory,
  RequirementRow,
  StructuredBriefSection,
} from '../types/database';
import type { WorkspaceBackend } from './workspaceBackend';

export interface RunAnalysisPipelineResult {
  analysis: Analysis;
  aiUsed: boolean;
  aiFallbackReason: string | null;
  readiness: ReturnType<typeof calculateReadiness>;
  briefSections: StructuredBriefSection[];
  briefChecklist: BriefChecklistItem[];
}

export async function runAnalysisPipeline(
  requestText: string,
  options?: { aiAssist?: boolean }
): Promise<RunAnalysisPipelineResult> {
  const baseAnalysis = analyzeRequest(requestText);
  const items = [...baseAnalysis.items];
  let aiUsed = false;
  let aiFallbackReason: string | null = null;

  if (options?.aiAssist && typeof fetch === 'function') {
    try {
      const res = await fetch('/api/analyse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: requestText }),
      });
      if (res.ok) {
        const data = (await res.json()) as { items?: Item[]; fallback?: boolean; reason?: string };
        if (Array.isArray(data.items) && data.items.length > 0) {
          const existingQuotes = new Set(
            items.map((i) => `${i.category}:${i.evidence?.text ?? i.detail}`.toLowerCase())
          );
          for (const candidate of data.items) {
            const verified = verifyEvidence(baseAnalysis.original, {
              ...candidate,
              source: 'ai',
            });
            if (!verified) continue;
            const key = `${verified.category}:${verified.evidence?.text ?? verified.detail}`.toLowerCase();
            if (!existingQuotes.has(key)) {
              existingQuotes.add(key);
              items.push(verified);
            }
          }
          aiUsed = true;
        } else if (data.fallback) {
          aiFallbackReason = data.reason ?? 'AI unavailable; deterministic analysis used.';
        }
      } else {
        aiFallbackReason = `AI endpoint returned ${res.status}; deterministic fallback used.`;
      }
    } catch {
      aiFallbackReason = 'AI endpoint unreachable; deterministic fallback used.';
    }
  }

  const finalAnalysis: Analysis = {
    ...baseAnalysis,
    items,
  };

  const { sections: briefSections, checklist: briefChecklist } =
    generateStructuredBrief(finalAnalysis);
  const readiness = calculateReadiness(finalAnalysis);

  return {
    analysis: finalAnalysis,
    aiUsed,
    aiFallbackReason,
    readiness,
    briefSections,
    briefChecklist,
  };
}

export async function analyzeAndPersistProject(
  backend: WorkspaceBackend,
  projectId: string,
  requestText: string,
  options?: { aiAssist?: boolean }
) {
  const result = await runAnalysisPipeline(requestText, options);

  const reqPayloads: Array<
    Omit<RequirementRow, 'id' | 'project_id' | 'analysis_run_id' | 'created_at' | 'updated_at'>
  > = result.analysis.items.map((item) => ({
    category: item.category as RequirementCategory,
    status: item.status,
    title: item.title,
    detail: item.detail,
    reason: item.reason ?? null,
    decision_key: item.decisionKey ?? null,
    priority: item.priority ?? 2,
    source: item.source,
    resolution_history: [],
  }));

  const evidenceByItemIndex: Record<
    number,
    {
      doc_kind: 'request' | 'reply';
      start_offset: number;
      end_offset: number;
      quote_text: string;
      verified: boolean;
    }
  > = {};

  result.analysis.items.forEach((item, idx) => {
    if (item.evidence && item.status !== 'missing') {
      evidenceByItemIndex[idx] = {
        doc_kind: item.evidence.doc,
        start_offset: item.evidence.start,
        end_offset: item.evidence.end,
        quote_text: item.evidence.text,
        verified:
          result.analysis.original.slice(item.evidence.start, item.evidence.end) ===
          item.evidence.text,
      };
    }
  });

  const itemIndexById = new Map(result.analysis.items.map((item, idx) => [item.id, idx]));
  const questions = result.analysis.questions
    .map((q) => ({
      itemIndex: itemIndexById.get(q.itemId) ?? -1,
      question_text: q.text,
      priority: q.priority,
    }))
    .filter((q) => q.itemIndex >= 0);

  const saved = await backend.runAndSaveAnalysis(projectId, result.analysis.original, {
    aiAssist: result.aiUsed,
    engineVersion: ANALYSIS_ENGINE_VERSION,
    precomputed: {
      items: reqPayloads,
      evidenceByItemIndex,
      questions,
      briefSections: result.briefSections,
      briefChecklist: result.briefChecklist,
      summary: {
        domain: result.analysis.domain,
        readinessScore: result.readiness.score,
        confirmedCount: result.analysis.items.filter((i) => i.status === 'confirmed').length,
        unclearCount: result.analysis.items.filter((i) => i.status === 'unclear').length,
        missingCount: result.analysis.items.filter((i) => i.status === 'missing').length,
        conflictCount: result.analysis.items.filter((i) => i.status === 'conflict').length,
      },
    },
  });

  return {
    ...result,
    saved,
  };
}
