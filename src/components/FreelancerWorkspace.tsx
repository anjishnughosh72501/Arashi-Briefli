import { useState } from 'react';
import type { BriefReviewReport } from '../demo/reviewEngine';
import type { DemoProject, TicketKind, TicketStatus } from '../demo/types';
import type { GeneratedBrief } from '../engine/brief';
import type { ReplyProposal } from '../engine/reply';
import type { Item, Question } from '../engine/types';
import { AnalysisPane, type AnalysisTabId } from './AnalysisPane';
import { ClientFeedbackPanel } from './ClientFeedbackPanel';
import { FreelancerDashboardHeader, type WorkspaceStage } from './FreelancerDashboardHeader';
import { OriginalPane } from './OriginalPane';
import { QualityReviewPanel } from './QualityReviewPanel';
import { ReplyLoopPanel } from './ReplyLoopPanel';
import { TicketTrackerPanel } from './TicketTrackerPanel';

interface FreelancerWorkspaceProps {
  project: DemoProject;
  isEditing: boolean;
  setIsEditing: (editing: boolean) => void;
  selectedItemId: string | null;
  setSelectedItemId: (id: string | null) => void;
  aiAssistEnabled: boolean;
  setAiAssistEnabled: (enabled: boolean) => void;
  isLoading: boolean;
  aiNotice: string | null;
  replyText: string;
  setReplyText: (val: string) => void;
  proposals: ReplyProposal[];
  hasSearchedReplies: boolean;
  setHasSearchedReplies: (searched: boolean) => void;
  reviewReport: BriefReviewReport | null;
  showSendPack: boolean;
  justAnalyzed: boolean;
  isAnalysisStale?: boolean;
  onOpenSendPack: () => void;
  onSelectScenario: (scenarioId: string) => void;
  onPublishToClient: () => void;
  onResetDemo: () => void;
  onDeleteMyData?: () => void;
  onDraftChange: (text: string) => void;
  onAnalyze: () => void;
  onTryExample: () => void;
  onClear: () => void;
  onChangeItems?: (items: Item[]) => void;
  onChangeBrief: (brief: GeneratedBrief) => void;
  onChangeQuestions: (questions: Question[]) => void;
  onAnnounce: (msg: string) => void;
  onRunQualityReview: () => void;
  onLoadIncomingReply: (reply: DemoProject['replies'][number]) => void;
  onFindProposals: () => void;
  onAcceptProposal: (proposal: ReplyProposal) => void;
  onRejectProposal: (proposalId: string) => void;
  onUseFeedbackAsReply: (text: string) => void;
  onTestLiveFeedback: (text: string) => void;
  onRemovePointer: (id: string) => void;
  onClearPointers: () => void;
  onCreateTicket: (
    kind: TicketKind,
    subject: string,
    message: string,
    isSimulated?: boolean
  ) => void;
  onUpdateTicketStatus: (
    ticketId: string,
    status: TicketStatus,
    resolutionNote?: string
  ) => void;
}

export function FreelancerWorkspace({
  project,
  isEditing,
  setIsEditing,
  selectedItemId,
  setSelectedItemId,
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
  justAnalyzed,
  isAnalysisStale = false,
  onOpenSendPack,
  onSelectScenario,
  onPublishToClient,
  onResetDemo,
  onDeleteMyData,
  onDraftChange,
  onAnalyze,
  onTryExample,
  onClear,
  onChangeItems,
  onChangeBrief,
  onChangeQuestions,
  onAnnounce,
  onRunQualityReview,
  onLoadIncomingReply,
  onFindProposals,
  onAcceptProposal,
  onRejectProposal,
  onUseFeedbackAsReply,
  onTestLiveFeedback,
  onRemovePointer,
  onClearPointers,
  onCreateTicket,
  onUpdateTicketStatus,
}: FreelancerWorkspaceProps) {
  const [analysisTab, setAnalysisTab] = useState<AnalysisTabId>('review');
  const [activeStage, setActiveStage] = useState<WorkspaceStage>('analysis');
  const [sourceCollapsed, setSourceCollapsed] = useState(false);

  const handleSelectStage = (stage: WorkspaceStage) => {
    setActiveStage(stage);
    if (stage === 'request') {
      setSourceCollapsed(false);
    } else if (stage === 'analysis') {
      setAnalysisTab('review');
    } else if (stage === 'brief') {
      setAnalysisTab('brief');
    } else if (stage === 'questions') {
      setAnalysisTab('questions');
    }
  };

  const handleTabChange = (tab: AnalysisTabId) => {
    setAnalysisTab(tab);
    setActiveStage(tab === 'review' ? 'analysis' : tab);
  };

  return (
    <div className="freelancer-page">
      <FreelancerDashboardHeader
        project={project}
        activeStage={activeStage}
        isAnalysisStale={isAnalysisStale}
        onSelectStage={handleSelectStage}
        onSelectScenario={onSelectScenario}
        onPublishToClient={onPublishToClient}
        onOpenSendPack={onOpenSendPack}
        onResetDemo={onResetDemo}
        onDeleteMyData={onDeleteMyData}
      />
      <main
        id="main-content"
        className={`workspace${showSendPack ? ' no-print' : ''}${
          justAnalyzed ? ' workspace--just-analyzed' : ''
        }`}
      >
        <div id="step-paste" className="no-print workspace-sticky-col">
          <OriginalPane
            draftText={project.originalRequest}
            onDraftChange={onDraftChange}
            analysis={project.analysis}
            isEditing={isEditing}
            isCollapsed={sourceCollapsed}
            onToggleCollapse={() => setSourceCollapsed((prev) => !prev)}
            onAnalyze={onAnalyze}
            onEditRequest={() => {
              setSourceCollapsed(false);
              setIsEditing(true);
            }}
            onTryExample={onTryExample}
            onClear={onClear}
            selectedItemId={selectedItemId}
            onClearSelection={() => setSelectedItemId(null)}
            aiAssistEnabled={aiAssistEnabled}
            onToggleAiAssist={setAiAssistEnabled}
          />
        </div>
        <div id="step-review" className="right-column">
          <AnalysisPane
            analysis={project.analysis}
            brief={project.brief}
            questions={project.questions}
            activeTab={analysisTab}
            onTabChange={handleTabChange}
            isLoading={isLoading}
            aiNotice={aiNotice}
            selectedItemId={selectedItemId}
            onSelectItem={(id) => setSelectedItemId(id)}
            onChangeItems={onChangeItems}
            onChangeBrief={onChangeBrief}
            onChangeQuestions={onChangeQuestions}
            onAnnounce={onAnnounce}
            onPublishToClient={onPublishToClient}
            publishedToClient={project.publishedToClient}
            isAnalysisStale={isAnalysisStale}
          />
          {project.analysis && (
            <div id="step-reply" className="no-print">
              <ReplyLoopPanel
                replyText={replyText}
                onReplyTextChange={(val) => {
                  setReplyText(val);
                  setHasSearchedReplies(false);
                }}
                analysisItems={project.analysis.items}
                incomingReplies={project.replies}
                onLoadIncomingReply={onLoadIncomingReply}
                proposals={proposals}
                hasSearched={hasSearchedReplies}
                versionHistory={project.versionHistory}
                onFindProposals={onFindProposals}
                onAcceptProposal={onAcceptProposal}
                onRejectProposal={onRejectProposal}
              />
            </div>
          )}
          <details className="demo-tools-disclosure no-print">
            <summary className="demo-tools-summary">
              <span>More tools — Quality review, feedback check, and tickets</span>
              <span className="status-badge status-pill--neutral">
                {(project.feedback?.length ?? 0) + (project.tickets?.length ?? 0) > 0
                  ? `${project.feedback.length} feedback · ${(project.tickets ?? []).length} tickets`
                  : 'Optional'}
              </span>
            </summary>
            <div className="stack-md" style={{ marginTop: 'var(--space-3)' }}>
              {project.analysis && (
                <QualityReviewPanel
                  report={reviewReport}
                  onRunReview={onRunQualityReview}
                  onJumpToItem={(id) => {
                    setSelectedItemId(id);
                    onAnnounce('Jumped to related item.');
                  }}
                />
              )}
              <ClientFeedbackPanel
                originalRequest={project.originalRequest}
                feedback={project.feedback}
                savedPointers={project.savedPointers}
                onUseFeedbackAsReply={
                  project.analysis ? onUseFeedbackAsReply : undefined
                }
                onTestLiveFeedback={onTestLiveFeedback}
                onRemovePointer={onRemovePointer}
                onClearPointers={onClearPointers}
              />
              <TicketTrackerPanel
                role="freelancer"
                tickets={project.tickets ?? []}
                onCreateTicket={onCreateTicket}
                onUpdateTicketStatus={onUpdateTicketStatus}
              />
            </div>
          </details>
        </div>
      </main>
    </div>
  );
}

export default FreelancerWorkspace;
