import { useEffect, useState } from 'react';
import { AnalysisPane } from './components/AnalysisPane';
import { AppFooter } from './components/layout/AppFooter';
import { AppHeader } from './components/layout/AppHeader';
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
import { useTheme } from './hooks/useTheme';
import {
  getRouteTitle,
  navigateTo,
  parseRoute,
  ROUTES,
  type AppRoute,
} from './navigation/routes';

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

  useEffect(() => {
    document.title = getRouteTitle(route);
  }, [route]);

  const { theme, toggleTheme } = useTheme();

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

  const handleOpenHeroInWorkspace = (text: string) => {
    handleDraftChange(text);
    setIsEditing(true);
    navigateTo(ROUTES.freelancer);
    void handleAnalyze(text);
  };

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <AppHeader
        route={route}
        isDemoRoute={isDemoRoute}
        theme={theme}
        onToggleTheme={toggleTheme}
        onNavigate={navigateTo}
      />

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

      {route === 'landing' && (
        <LandingPage
          existingDraft={project.originalRequest}
          onNavigate={navigateTo}
          onOpenInWorkspace={handleOpenHeroInWorkspace}
        />
      )}

      {route === 'demo' && (
        <div id="main-content">
          <DemoRoleSelector onNavigate={navigateTo} onResetDemo={handleResetDemo} />
        </div>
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
          <main id="main-content" className={`workspace${showSendPack ? ' no-print' : ''}`}>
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
        <div id="main-content">
          <ClientPortal
            project={project}
            onSubmitReply={handleClientSubmitReply}
            onSubmitFeedback={handleClientSubmitFeedback}
            onNavigate={navigateTo}
            onResetDemo={handleResetDemo}
          />
        </div>
      )}

      {route === 'not-found' && (
        <div id="main-content">
          <NotFoundView pathname={pathname} onNavigate={navigateTo} />
        </div>
      )}

      {showSendPack && (
        <SendReadyPackModal
          project={project}
          reviewReport={reviewReport}
          onClose={() => setShowSendPack(false)}
          onAnnounce={notify}
        />
      )}

      <AppFooter />
    </div>
  );
}

export default App;
