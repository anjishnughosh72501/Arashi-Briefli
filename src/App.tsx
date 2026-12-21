import { useEffect, useState } from 'react';
import { AnalysisPane } from './components/AnalysisPane';
import { ClientFeedbackPanel } from './components/ClientFeedbackPanel';
import { ClientPortal } from './components/ClientPortal';
import { DemoRoleSelector } from './components/DemoRoleSelector';
import { FreelancerDashboardHeader } from './components/FreelancerDashboardHeader';
import { LandingPage } from './components/LandingPage';
import { NotFoundView } from './components/NotFoundView';
import { OriginalPane } from './components/OriginalPane';
import { QualityReviewPanel } from './components/QualityReviewPanel';
import { ReplyLoopPanel } from './components/ReplyLoopPanel';
import { SendReadyPackModal } from './components/SendReadyPackModal';
import {
  addActivityEntry,
  addFeedback,
  addReply,
  loadDemoState,
  publishBrief,
  resetDemo,
  subscribeToDemoStorage,
  updateProject,
} from './demo/demoStore';
import { getScenarioById } from './demo/scenarios';
import { runBriefQualityReview, type BriefReviewReport } from './demo/reviewEngine';
import type { DemoFeedback, DemoReply, DemoStoreState } from './demo/types';
import { analyzeRequest } from './engine/analyze';
import { fetchAiAssist, mergeAiItems } from './engine/ai';
import { generateBrief, type GeneratedBrief } from './engine/brief';
import {
  applyAcceptedProposal,
  proposeReplyResolutions,
  type ReplyProposal,
} from './engine/reply';
import type { Question } from './engine/types';
import { navigateTo, parseRoute, ROUTES, type AppRoute } from './navigation/routes';
import { formatClientQuestionsMessage } from './demo/questionFormat';

export function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const route: AppRoute = parseRoute(pathname);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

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
    const nextBrief = generateBrief(baseResult);
    const withActivity = addActivityEntry(
      project,
      'freelancer',
      'Analysed client project request.'
    );
    const updated = updateProject(withActivity, {
      originalRequest: textToAnalyze,
      analysis: baseResult,
      brief: nextBrief,
      questions: baseResult.questions,
    });
    setDemoState((prev) => ({ ...prev, project: updated }));
    setIsEditing(false);
    setSelectedItemId(null);
    setProposals([]);
    setHasSearchedReplies(false);
    setReviewReport(null);
    setAiNotice(null);
    notify(
      `Analysis complete: ${baseResult.items.filter((i) => i.status === 'confirmed').length} confirmed, ${baseResult.items.filter((i) => i.status === 'unclear').length} unclear, ${baseResult.items.filter((i) => i.status === 'missing').length} missing.`
    );

    if (aiAssistEnabled) {
      setIsLoading(true);
      const aiRes = await fetchAiAssist(textToAnalyze);
      setIsLoading(false);
      if (aiRes.notice) setAiNotice(aiRes.notice);
      if (aiRes.items.length > 0) {
        const merged = mergeAiItems(baseResult, aiRes.items);
        const mergedBrief = generateBrief(merged);
        const updatedAi = updateProject(updated, {
          analysis: merged,
          brief: mergedBrief,
        });
        setDemoState((prev) => ({ ...prev, project: updatedAi }));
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
    notify('Demo reset to initial scenario state.');
  };

  const handlePublishToClient = () => {
    if (!project.analysis || !project.brief) return;
    const msg = formatClientQuestionsMessage(project.questions);
    const published = publishBrief(project, msg);
    setDemoState((prev) => ({ ...prev, project: published }));
    notify('Brief and clarification questions published to Client Portal.');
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
    const nextBrief = generateBrief(applied.analysis);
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

  const handleClientSubmitReply = (text: string) => {
    const updated = addReply(project, text);
    setDemoState((prev) => ({ ...prev, project: updated }));
    setAnnouncement('Client response submitted.');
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

  const isDemoRoute = route === 'demo' || route === 'freelancer' || route === 'client';

  return (
    <div className="app-shell">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <header className="app-header no-print">
        <div className="brand-group">
          <button
            type="button"
            className="brand-link"
            onClick={() => navigateTo(ROUTES.landing)}
            aria-label="Briefli home"
          >
            <span className="brand-mark" aria-hidden="true">
              <svg
                width="26"
                height="26"
                viewBox="0 0 256 256"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path fill="currentColor" d="M 32 32 H 152 V 64 H 64 V 152 H 32 Z" />
                <path fill="currentColor" d="M 224 224 H 104 V 192 H 192 V 104 H 224 Z" />
                <rect x="104" y="104" width="48" height="48" rx="8" fill="#0071e3" />
              </svg>
            </span>
            <span className="brand-title">Briefli</span>
          </button>
          {isDemoRoute && (
            <span className="brand-badge">From vague requests to clear agreements</span>
          )}
        </div>

        <nav className="header-nav" aria-label="Primary navigation">
          {route === 'landing' && (
            <>
              <a className="nav-link" href="#how-it-works">
                How it works
              </a>
              <a className="nav-link" href="#features">
                Features
              </a>
              <a className="nav-link" href="#about">
                About
              </a>
            </>
          )}
          {route === 'freelancer' && (
            <span className="role-pill role-pill--freelancer">Freelancer</span>
          )}
          {route === 'client' && (
            <span className="role-pill role-pill--client">Client</span>
          )}
          {isDemoRoute ? (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm btn-pill"
                onClick={() => navigateTo(ROUTES.demo)}
              >
                Switch role
              </button>
              <button
                type="button"
                className="nav-link"
                onClick={() => navigateTo(ROUTES.landing)}
              >
                Landing page
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm btn-pill"
              onClick={() => navigateTo(ROUTES.demo)}
            >
              Enter demo
            </button>
          )}
        </nav>
      </header>

      {isDemoRoute && (
        <div className="demo-banner no-print" role="note">
          <span>
            Demo environment — no account required. Project data stays in your browser.
          </span>
          <span>
            {!demoState.storageAvailable
              ? 'In-memory mode (localStorage unavailable)'
              : '100% local rules engine · Zero API key required'}
          </span>
        </div>
      )}

      {demoState.loadError && isDemoRoute && (
        <div className="shell-container" style={{ paddingBottom: 0 }}>
          <div className="alert-banner alert-banner--row" role="alert">
            <span>{demoState.loadError}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleResetDemo}
            >
              Reset demo
            </button>
          </div>
        </div>
      )}

      {statusBanner && isDemoRoute && (
        <div className="shell-container no-print" style={{ paddingBottom: 0 }}>
          <div className="status-toast" role="status">
            <span>{statusBanner}</span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setStatusBanner(null)}
              aria-label="Dismiss notification"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {route === 'landing' && <LandingPage onNavigate={navigateTo} />}

      {route === 'demo' && (
        <DemoRoleSelector onNavigate={navigateTo} onResetDemo={handleResetDemo} />
      )}

      {route === 'freelancer' && (
        <div className="freelancer-page">
          <FreelancerDashboardHeader
            project={project}
            onSelectScenario={handleSelectScenario}
            onPublishToClient={handlePublishToClient}
            onOpenSendPack={() => setShowSendPack(true)}
            onResetDemo={handleResetDemo}
          />
          <main className={`workspace${showSendPack ? ' no-print' : ''}`}>
            <div className="no-print">
              <OriginalPane
                draftText={project.originalRequest}
                onDraftChange={handleDraftChange}
                analysis={project.analysis}
                isEditing={isEditing}
                onAnalyze={() => void handleAnalyze()}
                onEditRequest={() => setIsEditing(true)}
                onTryExample={handleTryExample}
                onClear={handleClear}
                selectedItemId={selectedItemId}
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
                onChangeBrief={handleChangeBrief}
                onChangeQuestions={handleChangeQuestions}
                onAnnounce={setAnnouncement}
                onPublishToClient={handlePublishToClient}
                publishedToClient={project.publishedToClient}
              />
              {project.analysis && (
                <>
                  <div className="no-print">
                    <QualityReviewPanel
                      report={reviewReport}
                      onRunReview={handleRunQualityReview}
                      onJumpToItem={(id) => {
                        setSelectedItemId(id);
                        setAnnouncement('Jumped to related item.');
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
                      onLoadIncomingReply={handleLoadIncomingReply}
                      proposals={proposals}
                      hasSearched={hasSearchedReplies}
                      versionHistory={project.versionHistory}
                      onFindProposals={handleFindProposals}
                      onAcceptProposal={handleAcceptProposal}
                      onRejectProposal={handleRejectProposal}
                    />
                  </div>
                </>
              )}
              <div className="no-print">
                <ClientFeedbackPanel
                  feedback={project.feedback}
                  onUseFeedbackAsReply={
                    project.analysis ? handleUseFeedbackAsReply : undefined
                  }
                />
              </div>
            </div>
          </main>
        </div>
      )}

      {route === 'client' && (
        <ClientPortal
          project={project}
          onSubmitReply={handleClientSubmitReply}
          onSubmitFeedback={handleClientSubmitFeedback}
          onNavigate={navigateTo}
          onResetDemo={handleResetDemo}
        />
      )}

      {route === 'not-found' && (
        <NotFoundView pathname={pathname} onNavigate={navigateTo} />
      )}

      {showSendPack && (
        <SendReadyPackModal
          project={project}
          reviewReport={reviewReport}
          onClose={() => setShowSendPack(false)}
          onAnnounce={notify}
        />
      )}

      <footer className="site-footer no-print">
        <div className="site-footer-grid">
          <div>
            <div className="site-footer-title">Briefli</div>
            <p style={{ margin: 0 }}>
              From vague requests to clear agreements. Evidence-backed project scoping for
              freelancers and clients.
            </p>
          </div>
          <div>
            <div className="site-footer-title">Privacy &amp; Demo Disclaimer</div>
            <p style={{ margin: 0 }}>
              Demonstration environment — no real accounts or server-side project storage.
              Project data stays in your browser&apos;s localStorage. Optional AI assist
              is off by default.
            </p>
          </div>
          <div>
            <div className="site-footer-title">Limitations &amp; Notice</div>
            <p style={{ margin: 0 }}>
              English-first analysis rules. Drafting aid, not a contract or legal advice.
              <br />
              &copy; 2026 Briefli.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
