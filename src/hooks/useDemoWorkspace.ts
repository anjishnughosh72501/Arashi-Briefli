import { useEffect, useRef, useState } from 'react';
import {
  addActivityEntry,
  addFeedback,
  addReply,
  createTicket,
  loadDemoState,
  publishBrief,
  resetDemo,
  saveDemoState,
  subscribeToDemoStorage,
  updateProject,
  updateTicketStatus,
} from '../demo/demoStore';
import { formatClientQuestionsMessage } from '../demo/questionFormat';
import { runBriefQualityReview, type BriefReviewReport } from '../demo/reviewEngine';
import { getScenarioById } from '../demo/scenarios';
import type {
  DemoFeedback,
  DemoReply,
  DemoStoreState,
  TicketKind,
  TicketStatus,
} from '../demo/types';
import { fetchAiAssist, mergeAiItems } from '../engine/ai';
import { analyzeRequest } from '../engine/analyze';
import {
  generateBrief,
  mergeBriefPreservingEdits,
  type GeneratedBrief,
} from '../engine/brief';
import { extractPointers, type SavedPointer } from '../engine/pointers';
import {
  applyAcceptedProposal,
  proposeReplyResolutions,
  type ReplyProposal,
} from '../engine/reply';
import type { Question } from '../engine/types';

function mergePointers(
  existing: SavedPointer[] = [],
  incoming: SavedPointer[]
): SavedPointer[] {
  const byId = new Map<string, SavedPointer>();
  for (const p of incoming) byId.set(p.id, p);
  for (const p of existing) {
    if (!byId.has(p.id)) byId.set(p.id, p);
  }
  return Array.from(byId.values());
}

export function useDemoWorkspace() {
  const [demoState, setDemoState] = useState<DemoStoreState>(() => loadDemoState());
  const project = demoState.project;

  useEffect(() => {
    return subscribeToDemoStorage((nextState) => {
      setDemoState(nextState);
    });
  }, []);

  const [isEditing, setIsEditing] = useState<boolean>(() => !project.analysis);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<string>('');
  const [aiAssistEnabled, setAiAssistEnabled] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // Client reply loop state
  const [replyText, setReplyText] = useState<string>('');
  const [proposals, setProposals] = useState<ReplyProposal[]>([]);
  const [hasSearchedReplies, setHasSearchedReplies] = useState<boolean>(false);
  const [reviewReport, setReviewReport] = useState<BriefReviewReport | null>(null);
  const [showSendPack, setShowSendPack] = useState<boolean>(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [justAnalyzed, setJustAnalyzed] = useState<boolean>(false);
  const analyzeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (analyzeTimerRef.current !== null) {
        window.clearTimeout(analyzeTimerRef.current);
      }
    };
  }, []);

  const notify = (msg: string) => {
    setAnnouncement(msg);
    setStatusBanner(msg);
  };

  const handleDraftChange = (text: string) => {
    const updated = updateProject(project, { originalRequest: text });
    setDemoState((prev) => ({ ...prev, project: updated }));
  };

  const handleAnalyze = async (textToAnalyze = project.originalRequest) => {
    if (!textToAnalyze.trim() || textToAnalyze.length > 8000) return;
    const baseResult = analyzeRequest(textToAnalyze);
    const nextBrief = mergeBriefPreservingEdits(
      generateBrief(baseResult),
      project.brief
    );
    const withActivity = addActivityEntry(
      project,
      'freelancer',
      'Analysed client project request.'
    );
    const requestPointers = extractPointers(textToAnalyze, 'request', 'local');
    const updated = updateProject(withActivity, {
      originalRequest: textToAnalyze,
      analysis: baseResult,
      brief: nextBrief,
      questions: baseResult.questions,
      savedPointers: mergePointers(project.savedPointers, requestPointers),
    });
    setDemoState((prev) => ({ ...prev, project: updated }));
    setIsEditing(false);
    setSelectedItemId(null);
    setProposals([]);
    setHasSearchedReplies(false);
    setReviewReport(null);
    setAiNotice(null);
    setJustAnalyzed(true);
    if (analyzeTimerRef.current !== null) {
      window.clearTimeout(analyzeTimerRef.current);
    }
    analyzeTimerRef.current = window.setTimeout(() => {
      setJustAnalyzed(false);
    }, 500);
    notify(
      `Analysis complete: ${baseResult.items.filter((i) => i.status === 'confirmed').length} confirmed, ${baseResult.items.filter((i) => i.status === 'unclear').length} unclear, ${baseResult.items.filter((i) => i.status === 'missing').length} missing.`
    );

    if (aiAssistEnabled) {
      setIsLoading(true);
      const aiRes = await fetchAiAssist(textToAnalyze);
      setIsLoading(false);
      if (aiRes.notice) setAiNotice(aiRes.notice);
      if (aiRes.items.length > 0) {
        const aiPointers: SavedPointer[] = aiRes.items
          .filter((item) => item.evidence)
          .map((item) => ({
            id: `ptr-ai-${item.evidence!.start}-${item.evidence!.end}`,
            source: 'request',
            category: item.status === 'unclear' ? 'unclear' : 'confirmed',
            label: item.title,
            quote: item.evidence!.text,
            start: item.evidence!.start,
            end: item.evidence!.end,
            origin: 'ai',
            createdAt: new Date().toISOString(),
          }));
        setDemoState((prev) => {
          const currentAnalysis = prev.project.analysis ?? baseResult;
          const merged = mergeAiItems(currentAnalysis, aiRes.items);
          const mergedBrief = mergeBriefPreservingEdits(
            generateBrief(merged),
            prev.project.brief
          );
          const updatedAi = updateProject(prev.project, {
            analysis: merged,
            brief: mergedBrief,
            questions: merged.questions,
            savedPointers: mergePointers(prev.project.savedPointers, aiPointers),
          });
          return { ...prev, project: updatedAi };
        });
      }
    }
  };

  const handleTryExample = () => {
    const scenario = getScenarioById(project.scenarioId);
    void handleAnalyze(scenario.originalRequest);
  };

  const handleClear = () => {
    const withActivity = addActivityEntry(
      project,
      'freelancer',
      'Cleared project draft.'
    );
    const cleared = updateProject(withActivity, {
      originalRequest: '',
      analysis: null,
      brief: null,
      questions: [],
      publishedToClient: false,
      replies: [],
      feedback: [],
      versionHistory: [],
    });
    setDemoState((prev) => ({ ...prev, project: cleared }));
    setIsEditing(true);
    setSelectedItemId(null);
    setReplyText('');
    setProposals([]);
    setHasSearchedReplies(false);
    setReviewReport(null);
    setAiNotice(null);
    setJustAnalyzed(true);
    if (analyzeTimerRef.current !== null) {
      window.clearTimeout(analyzeTimerRef.current);
    }
    analyzeTimerRef.current = window.setTimeout(() => {
      setJustAnalyzed(false);
    }, 500);
    notify('Draft cleared.');
  };

  const handleSelectScenario = (scenarioId: string) => {
    const nextState = resetDemo(scenarioId);
    setDemoState(nextState);
    setIsEditing(true);
    setSelectedItemId(null);
    setReplyText('');
    setProposals([]);
    setHasSearchedReplies(false);
    setReviewReport(null);
    setAiNotice(null);
    setJustAnalyzed(true);
    if (analyzeTimerRef.current !== null) {
      window.clearTimeout(analyzeTimerRef.current);
    }
    analyzeTimerRef.current = window.setTimeout(() => {
      setJustAnalyzed(false);
    }, 500);
    notify(`Loaded scenario: ${nextState.project.name}.`);
  };

  const handleResetDemo = () => {
    const nextState = resetDemo(project.scenarioId);
    setDemoState(nextState);
    setIsEditing(true);
    setSelectedItemId(null);
    setReplyText('');
    setProposals([]);
    setHasSearchedReplies(false);
    setReviewReport(null);
    setAiNotice(null);
    setJustAnalyzed(true);
    if (analyzeTimerRef.current !== null) {
      window.clearTimeout(analyzeTimerRef.current);
    }
    analyzeTimerRef.current = window.setTimeout(() => {
      setJustAnalyzed(false);
    }, 500);
    notify('Demo reset to initial scenario state.');
  };

  const isAnalysisStale = Boolean(
    project.analysis &&
      project.originalRequest.trim() !== project.analysis.original.trim()
  );

  const handlePublishToClient = () => {
    if (!project.analysis || !project.brief) return;
    if (isAnalysisStale) {
      notify('Request text changed since last analysis. Please re-analyse before publishing.');
      return;
    }
    const msg = formatClientQuestionsMessage(project.questions);
    const published = publishBrief(project, msg);
    setDemoState((prev) => ({ ...prev, project: published }));
    notify('Brief and clarification questions published to Client Portal.');
  };

  const handleChangeAnalysisItems = (nextItems: NonNullable<typeof project.analysis>['items']) => {
    if (!project.analysis) return;
    const nextAnalysis = { ...project.analysis, items: nextItems };
    const nextBrief = mergeBriefPreservingEdits(
      generateBrief(nextAnalysis),
      project.brief
    );
    const updated = updateProject(project, {
      analysis: nextAnalysis,
      brief: nextBrief,
    });
    setDemoState((prev) => ({ ...prev, project: updated }));
    notify('Updated analysis item.');
  };

  const handleDeleteMyData = () => {
    try {
      window.localStorage.removeItem('briefli_theme_v1');
    } catch {
      // ignore storage errors
    }
    const nextState = resetDemo(project.scenarioId);
    setDemoState(nextState);
    setIsEditing(true);
    setSelectedItemId(null);
    setReplyText('');
    setProposals([]);
    setHasSearchedReplies(false);
    setReviewReport(null);
    setAiNotice(null);
    notify('All local project data and preferences deleted.');
  };

  const handleChangeBrief = (updatedBrief: GeneratedBrief) => {
    const updated = updateProject(project, { brief: updatedBrief });
    setDemoState((prev) => ({ ...prev, project: updated }));
  };

  const handleChangeQuestions = (updatedQuestions: Question[]) => {
    const updated = updateProject(project, { questions: updatedQuestions });
    setDemoState((prev) => ({ ...prev, project: updated }));
  };

  const handleFindProposals = () => {
    if (!project.analysis || !replyText.trim()) return;
    const found = proposeReplyResolutions(project.analysis, replyText);
    setProposals(found);
    setHasSearchedReplies(true);
    notify(`Found ${found.length} proposed resolution(s) from client reply.`);
  };

  const handleAcceptProposal = (proposal: ReplyProposal) => {
    if (!project.analysis) return;
    const applied = applyAcceptedProposal(project.analysis, proposal, replyText);
    if (!applied) return;
    const nextBrief = mergeBriefPreservingEdits(
      generateBrief(applied.analysis),
      project.brief
    );
    const withActivity = addActivityEntry(
      project,
      'freelancer',
      `Accepted client clarification for ${proposal.itemTitle}.`
    );
    const updated = updateProject(withActivity, {
      analysis: applied.analysis,
      brief: nextBrief,
      questions: applied.analysis.questions,
      versionHistory: [applied.versionEntry, ...project.versionHistory],
      replies: project.replies.map((r) =>
        r.text === replyText ? { ...r, status: 'reviewed' as const } : r
      ),
    });
    setDemoState((prev) => ({ ...prev, project: updated }));
    setProposals((prev) => prev.filter((p) => p.id !== proposal.id));
    notify(`Accepted resolution for ${proposal.itemTitle}.`);
  };

  const handleRejectProposal = (proposalId: string) => {
    setProposals((prev) => prev.filter((p) => p.id !== proposalId));
    setAnnouncement('Proposal rejected.');
  };

  const handleClientSubmitReply = (text: string): boolean => {
    const updated = addReply(project, text);
    if (demoState.storageAvailable) {
      const persisted = saveDemoState(updated);
      if (!persisted.ok) {
        setAnnouncement('Could not save client response.');
        return false;
      }
    }
    setDemoState((prev) => ({ ...prev, project: updated }));
    setAnnouncement('Client response submitted.');
    return true;
  };

  const handleClientSubmitFeedback = (
    type: DemoFeedback['type'],
    text: string,
    isSimulated = false
  ) => {
    const updated = addFeedback(project, type, text, isSimulated);
    setDemoState((prev) => ({ ...prev, project: updated }));
    setAnnouncement('Client feedback recorded.');
  };

  const handleLoadIncomingReply = (reply: DemoReply) => {
    setReplyText(reply.text);
    if (project.analysis) {
      const found = proposeReplyResolutions(project.analysis, reply.text);
      setProposals(found);
      setHasSearchedReplies(true);
      notify(`Loaded client reply and found ${found.length} proposed resolution(s).`);
    }
  };

  const handleUseFeedbackAsReply = (text: string) => {
    setReplyText(text);
    if (project.analysis) {
      const found = proposeReplyResolutions(project.analysis, text);
      setProposals(found);
      setAnnouncement(
        `Checked client feedback and found ${found.length} proposed resolution(s).`
      );
    }
  };

  const handleRunQualityReview = () => {
    if (!project.analysis) return;
    const report = runBriefQualityReview(
      project.analysis,
      project.brief,
      project.replies.map((r) => r.text)
    );
    setReviewReport(report);
    setAnnouncement(
      `Quality review complete: ${report.passCount} of ${report.findings.length} checks passed.`
    );
  };

  const handleTestLiveFeedback = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const extracted = extractPointers(trimmed, 'feedback', 'local');
    const withFeedback = addFeedback(project, 'comment', trimmed, false);
    const updated = updateProject(withFeedback, {
      savedPointers: mergePointers(withFeedback.savedPointers, extracted),
    });
    setDemoState((prev) => ({ ...prev, project: updated }));
    notify(
      `Marked and stored ${extracted.length} pointer(s) from live feedback.`
    );
  };

  const handleRemovePointer = (pointerId: string) => {
    const updated = updateProject(project, {
      savedPointers: (project.savedPointers ?? []).filter((p) => p.id !== pointerId),
    });
    setDemoState((prev) => ({ ...prev, project: updated }));
    setAnnouncement('Removed stored pointer.');
  };

  const handleClearPointers = () => {
    const updated = updateProject(project, {
      savedPointers: [],
    });
    setDemoState((prev) => ({ ...prev, project: updated }));
    notify('Cleared stored pointers.');
  };

  const handleCreateTicket = (
    kind: TicketKind,
    subject: string,
    message: string,
    isSimulated = false
  ) => {
    if (!subject.trim() || !message.trim()) return;
    const updated = createTicket(project, { kind, subject, message, isSimulated });
    const createdToken = updated.tickets?.[0]?.token ?? '';
    setDemoState((prev) => ({ ...prev, project: updated }));
    notify(`Ticket ${createdToken} created (${kind}).`);
  };

  const handleUpdateTicketStatus = (
    ticketId: string,
    status: TicketStatus,
    resolutionNote?: string
  ) => {
    const updated = updateTicketStatus(project, ticketId, status, resolutionNote);
    setDemoState((prev) => ({ ...prev, project: updated }));
    notify(`Ticket updated to ${status.replace('_', ' ')}.`);
  };

  return {
    demoState,
    project,
    isEditing,
    setIsEditing,
    selectedItemId,
    setSelectedItemId,
    announcement,
    setAnnouncement,
    aiAssistEnabled,
    setAiAssistEnabled,
    isLoading,
    aiNotice,
    replyText,
    setReplyText,
    proposals,
    hasSearchedReplies,
    setHasSearchedReplies,
    reviewReport,
    showSendPack,
    setShowSendPack,
    statusBanner,
    setStatusBanner,
    justAnalyzed,
    isAnalysisStale,
    notify,
    handleDraftChange,
    handleAnalyze,
    handleTryExample,
    handleClear,
    handleSelectScenario,
    handleResetDemo,
    handleDeleteMyData,
    handlePublishToClient,
    handleChangeAnalysisItems,
    handleChangeBrief,
    handleChangeQuestions,
    handleFindProposals,
    handleAcceptProposal,
    handleRejectProposal,
    handleClientSubmitReply,
    handleClientSubmitFeedback,
    handleLoadIncomingReply,
    handleUseFeedbackAsReply,
    handleRunQualityReview,
    handleTestLiveFeedback,
    handleRemovePointer,
    handleClearPointers,
    handleCreateTicket,
    handleUpdateTicketStatus,
  };
}
