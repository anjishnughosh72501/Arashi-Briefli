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
import { useDemoWorkspace } from './hooks/useDemoWorkspace';
import { navigateTo, parseRoute, ROUTES, type AppRoute } from './navigation/routes';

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

  const {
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
    notify,
    handleDraftChange,
    handleAnalyze,
    handleTryExample,
    handleClear,
    handleSelectScenario,
    handleResetDemo,
    handlePublishToClient,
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
  } = useDemoWorkspace();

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
