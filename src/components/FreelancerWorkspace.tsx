import type { BriefReviewReport } from '../demo/reviewEngine';
import type { DemoProject, TicketKind, TicketStatus } from '../demo/types';
import type { GeneratedBrief } from '../engine/brief';
import type { ReplyProposal } from '../engine/reply';
import type { Question } from '../engine/types';
import { AnalysisPane } from './AnalysisPane';
import { ClientFeedbackPanel } from './ClientFeedbackPanel';
import { FreelancerDashboardHeader } from './FreelancerDashboardHeader';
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
  onOpenSendPack: () => void;
  onSelectScenario: (scenarioId: string) => void;
  onPublishToClient: () => void;
  onResetDemo: () => void;
  onDraftChange: (text: string) => void;
  onAnalyze: () => void;
  onTryExample: () => void;
  onClear: () => void;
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
  onOpenSendPack,
  onSelectScenario,
  onPublishToClient,
  onResetDemo,
  onDraftChange,
  onAnalyze,
  onTryExample,
  onClear,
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
  return (
    <div className="freelancer-page">
      <FreelancerDashboardHeader
        project={project}
        onSelectScenario={onSelectScenario}
        onPublishToClient={onPublishToClient}
        onOpenSendPack={onOpenSendPack}
        onResetDemo={onResetDemo}
      />
      <main
        id="main-content"
        className={`workspace${showSendPack ? ' no-print' : ''}${
          justAnalyzed ? ' workspace--just-analyzed' : ''
        }`}
      >
        <div className="no-print workspace-sticky-col">
          <OriginalPane
            draftText={project.originalRequest}
            onDraftChange={onDraftChange}
            analysis={project.analysis}
            isEditing={isEditing}
            onAnalyze={onAnalyze}
            onEditRequest={() => setIsEditing(true)}
            onTryExample={onTryExample}
            onClear={onClear}
            selectedItemId={selectedItemId}
            onClearSelection={() => setSelectedItemId(null)}
            aiAssistEnabled={aiAssistEnabled}
            onToggleAiAssist={setAiAssistEnabled}
          />
        </div>
        <div className="right-column">
          <AnalysisPane
            analysis={project.analysis}
            brief={project.brief}
            questions={project.questions}
            isLoading={isLoading}
            aiNotice={aiNotice}
            selectedItemId={selectedItemId}
            onSelectItem={(id) => setSelectedItemId(id)}
            onChangeBrief={onChangeBrief}
            onChangeQuestions={onChangeQuestions}
            onAnnounce={onAnnounce}
            onPublishToClient={onPublishToClient}
            publishedToClient={project.publishedToClient}
          />
          {project.analysis && (
            <>
              <div className="no-print">
                <QualityReviewPanel
                  report={reviewReport}
                  onRunReview={onRunQualityReview}
                  onJumpToItem={(id) => {
                    setSelectedItemId(id);
                    onAnnounce('Jumped to related item.');
                  }}
                />
              </div>
              <div className="no-print">
                <ReplyLoopPanel
                  replyText={replyText}
                  onReplyTextChange={(val) => {
                    setReplyText(val);
                    setHasSearchedReplies(false);
                  }}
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
            </>
          )}
          <div className="no-print">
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
          </div>
          <div className="no-print">
            <TicketTrackerPanel
              role="freelancer"
              tickets={project.tickets ?? []}
              onCreateTicket={onCreateTicket}
              onUpdateTicketStatus={onUpdateTicketStatus}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default FreelancerWorkspace;
