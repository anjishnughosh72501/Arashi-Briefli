import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { AppFooter } from './components/layout/AppFooter';
import { AppHeader } from './components/layout/AppHeader';
import { DemoRoleSelector } from './components/DemoRoleSelector';
import { LandingPage } from './components/LandingPage';
import { NotFoundView } from './components/NotFoundView';
import { SendReadyPackModal } from './components/SendReadyPackModal';
import { AuthView } from './components/saas/AuthView';
import { JudgeSandboxView } from './components/saas/JudgeSandboxView';
import { PrivacyPolicyView } from './components/saas/PrivacyPolicyView';
import { SaasWorkspace } from './components/saas/SaasWorkspace';
import { DelayedSkeleton } from './components/ui/DelayedSkeleton';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { Toast } from './components/ui/Toast';
import { useDemoWorkspace } from './hooks/useDemoWorkspace';
import { useTheme } from './hooks/useTheme';
import { isSupabaseConfigured } from './lib/supabase';
import {
  getRouteTitle,
  NAVIGATE_EVENT,
  navigateTo,
  parseRoute,
  ROUTES,
  type AppRoute,
} from './navigation/routes';
import { SupabaseWorkspaceBackend } from './services/supabaseBackend';
import type { ProfileRow } from './types/database';

const loadFreelancerWorkspace = () => import('./components/FreelancerWorkspace');
const loadClientPortal = () => import('./components/ClientPortal');

const FreelancerWorkspace = lazy(loadFreelancerWorkspace);
const ClientPortal = lazy(() =>
  loadClientPortal().then((mod) => ({ default: mod.ClientPortal }))
);

export function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const route: AppRoute = parseRoute(pathname);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    const handleNavigate = () => {
      const nextPath = window.location.pathname;
      const prefersReduced =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const docWithVt = document as Document & {
        startViewTransition?: (cb: () => void) => void;
      };
      if (!prefersReduced && typeof docWithVt.startViewTransition === 'function') {
        docWithVt.startViewTransition(() => {
          flushSync(() => {
            setPathname(nextPath);
          });
          window.scrollTo({ top: 0, behavior: 'auto' });
        });
      } else {
        setPathname(nextPath);
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener(NAVIGATE_EVENT, handleNavigate);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener(NAVIGATE_EVENT, handleNavigate);
    };
  }, []);

  useEffect(() => {
    const preload = () => {
      void loadFreelancerWorkspace();
      void loadClientPortal();
    };
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(preload);
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(preload, 600);
    return () => window.clearTimeout(timer);
  }, []);

  const hasMountedRef = useRef(false);

  useEffect(() => {
    document.title = getRouteTitle(route);
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      const heading = document.querySelector('h1');
      if (heading instanceof HTMLElement) {
        if (!heading.hasAttribute('tabindex')) {
          heading.setAttribute('tabindex', '-1');
        }
        heading.focus({ preventScroll: true });
      }
    }, 30);
    return () => window.clearTimeout(timer);
  }, [route]);

  const { theme, toggleTheme } = useTheme();
  const supabaseBackend = useMemo(() => new SupabaseWorkspaceBackend(), []);
  const [authUser, setAuthUser] = useState<ProfileRow | null>(null);
  const [joinedProjectId, setJoinedProjectId] = useState<string | undefined>(undefined);
  const [saasToast, setSaasToast] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    void supabaseBackend
      .getCurrentUser()
      .then((u) => setAuthUser(u))
      .catch(() => setAuthUser(null));
  }, [supabaseBackend]);

  const inviteTokenFromUrl =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('token') ?? ''
      : '';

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
          <div className="demo-banner-inner">
            <span>
              Demo environment — no account required. Project data stays in your browser.
            </span>
            <span>
              {!demoState.storageAvailable
                ? 'In-memory mode (localStorage unavailable)'
                : 'Runs locally · No API key required'}
            </span>
          </div>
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

      {(statusBanner && isDemoRoute) || saasToast ? (
        <div className="floating-toast-region no-print">
          <Toast
            message={(isDemoRoute ? statusBanner : saasToast) ?? ''}
            onDismiss={() => {
              setStatusBanner(null);
              setSaasToast(null);
            }}
          />
        </div>
      ) : null}

      {route === 'landing' && (
        <LandingPage
          existingDraft={project.originalRequest}
          onNavigate={navigateTo}
          onOpenInWorkspace={handleOpenHeroInWorkspace}
        />
      )}

      {(route === 'auth' || route === 'invite') && (
        <div id="main-content">
          <AuthView
            backend={supabaseBackend}
            initialInviteToken={inviteTokenFromUrl}
            onAuthenticated={(user, joinedId) => {
              setAuthUser(user);
              setJoinedProjectId(joinedId);
              navigateTo(ROUTES.app);
            }}
          />
        </div>
      )}

      {route === 'app' && (
        <div id="main-content">
          {authUser ? (
            <SaasWorkspace
              backend={supabaseBackend}
              user={authUser}
              initialProjectId={joinedProjectId}
              onUserUpdated={setAuthUser}
              onLoggedOut={() => {
                setAuthUser(null);
                navigateTo(ROUTES.auth);
              }}
              onNotify={(msg) => setSaasToast(msg)}
            />
          ) : (
            <AuthView
              backend={supabaseBackend}
              initialInviteToken={inviteTokenFromUrl}
              onAuthenticated={(user, joinedId) => {
                setAuthUser(user);
                setJoinedProjectId(joinedId);
              }}
            />
          )}
        </div>
      )}

      {route === 'sandbox' && (
        <div id="main-content">
          <JudgeSandboxView onNotify={(msg) => setSaasToast(msg)} />
        </div>
      )}

      {route === 'privacy' && (
        <div id="main-content">
          <PrivacyPolicyView />
        </div>
      )}

      {route === 'demo' && (
        <div id="main-content">
          <DemoRoleSelector onNavigate={navigateTo} onResetDemo={handleResetDemo} />
        </div>
      )}

      {route === 'freelancer' && (
        <ErrorBoundary fallbackTitle="Freelancer workspace error">
          <Suspense fallback={<DelayedSkeleton />}>
            <FreelancerWorkspace
            project={project}
            isEditing={isEditing}
            setIsEditing={setIsEditing}
            selectedItemId={selectedItemId}
            setSelectedItemId={setSelectedItemId}
            aiAssistEnabled={aiAssistEnabled}
            setAiAssistEnabled={setAiAssistEnabled}
            isLoading={isLoading}
            aiNotice={aiNotice}
            replyText={replyText}
            setReplyText={setReplyText}
            proposals={proposals}
            hasSearchedReplies={hasSearchedReplies}
            setHasSearchedReplies={setHasSearchedReplies}
            reviewReport={reviewReport}
            showSendPack={showSendPack}
            justAnalyzed={justAnalyzed}
            isAnalysisStale={isAnalysisStale}
            onOpenSendPack={() => setShowSendPack(true)}
            onSelectScenario={handleSelectScenario}
            onPublishToClient={handlePublishToClient}
            onResetDemo={handleResetDemo}
            onDeleteMyData={handleDeleteMyData}
            onDraftChange={handleDraftChange}
            onAnalyze={() => void handleAnalyze()}
            onTryExample={handleTryExample}
            onClear={handleClear}
            onChangeItems={handleChangeAnalysisItems}
            onChangeBrief={handleChangeBrief}
            onChangeQuestions={handleChangeQuestions}
            onAnnounce={setAnnouncement}
            onRunQualityReview={handleRunQualityReview}
            onLoadIncomingReply={handleLoadIncomingReply}
            onFindProposals={handleFindProposals}
            onAcceptProposal={handleAcceptProposal}
            onRejectProposal={handleRejectProposal}
            onUseFeedbackAsReply={handleUseFeedbackAsReply}
            onTestLiveFeedback={handleTestLiveFeedback}
            onRemovePointer={handleRemovePointer}
            onClearPointers={handleClearPointers}
            onCreateTicket={handleCreateTicket}
              onUpdateTicketStatus={handleUpdateTicketStatus}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {route === 'client' && (
        <div id="main-content">
          <ErrorBoundary fallbackTitle="Client portal error">
            <Suspense fallback={<DelayedSkeleton />}>
              <ClientPortal
                project={project}
                onSubmitReply={handleClientSubmitReply}
                onSubmitFeedback={handleClientSubmitFeedback}
                onCreateTicket={handleCreateTicket}
                onNavigate={navigateTo}
                onResetDemo={handleResetDemo}
              />
            </Suspense>
          </ErrorBoundary>
        </div>
      )}

      {route === 'not-found' && (
        <div id="main-content">
          <NotFoundView pathname={pathname} onNavigate={navigateTo} />
        </div>
      )}

      {project.analysis && project.brief && (
        <SendReadyPackModal
          open={showSendPack}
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
