import { useEffect, useState } from 'react';
import { AnalysisPane } from './components/AnalysisPane';
import { NotFoundView } from './components/NotFoundView';
import { OriginalPane } from './components/OriginalPane';
import { ReplyLoopPanel } from './components/ReplyLoopPanel';
import { analyzeRequest } from './engine/analyze';
import { fetchAiAssist, mergeAiItems } from './engine/ai';
import { generateBrief, type GeneratedBrief } from './engine/brief';
import {
  applyAcceptedProposal,
  proposeReplyResolutions,
  type ReplyProposal,
  type VersionEntry,
} from './engine/reply';
import type { Analysis, Question } from './engine/types';
import { navigateTo, parseRoute, ROUTES, type AppRoute } from './navigation/routes';

const STORAGE_KEY = 'briefli_draft_v1';
const LEGACY_STORAGE_KEY = 'briefready_draft_v1';
const EXAMPLE_REQUEST = 'Build a modern website quickly.';

function loadInitialDraft(): string {
  try {
    const current = localStorage.getItem(STORAGE_KEY);
    if (current !== null) return current;
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy !== null) {
      localStorage.setItem(STORAGE_KEY, legacy);
      return legacy;
    }
    return '';
  } catch {
    return '';
  }
}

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

  const [draftText, setDraftText] = useState<string>(loadInitialDraft);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [brief, setBrief] = useState<GeneratedBrief | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isEditing, setIsEditing] = useState<boolean>(true);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<string>('');
  const [aiAssistEnabled, setAiAssistEnabled] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // Client reply loop state
  const [replyText, setReplyText] = useState<string>('');
  const [proposals, setProposals] = useState<ReplyProposal[]>([]);
  const [versionHistory, setVersionHistory] = useState<VersionEntry[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, draftText);
    } catch {
      // Ignore storage quota / private mode errors
    }
  }, [draftText]);

  const handleAnalyze = async (textToAnalyze = draftText) => {
    if (!textToAnalyze.trim() || textToAnalyze.length > 8000) return;
    const baseResult = analyzeRequest(textToAnalyze);
    setAnalysis(baseResult);
    setBrief(generateBrief(baseResult));
    setQuestions(baseResult.questions);
    setIsEditing(false);
    setSelectedItemId(null);
    setProposals([]);
    setVersionHistory([]);
    setAiNotice(null);
    setAnnouncement(
      `Analysis complete: ${baseResult.items.filter((i) => i.status === 'confirmed').length} confirmed, ${baseResult.items.filter((i) => i.status === 'unclear').length} unclear, ${baseResult.items.filter((i) => i.status === 'missing').length} missing.`
    );

    if (aiAssistEnabled) {
      setIsLoading(true);
      const aiRes = await fetchAiAssist(textToAnalyze);
      setIsLoading(false);
      if (aiRes.notice) setAiNotice(aiRes.notice);
      if (aiRes.items.length > 0) {
        const merged = mergeAiItems(baseResult, aiRes.items);
        setAnalysis(merged);
        setBrief(generateBrief(merged));
      }
    }
  };

  const handleTryExample = () => {
    setDraftText(EXAMPLE_REQUEST);
    void handleAnalyze(EXAMPLE_REQUEST);
  };

  const handleClear = () => {
    setDraftText('');
    setAnalysis(null);
    setBrief(null);
    setQuestions([]);
    setIsEditing(true);
    setSelectedItemId(null);
    setReplyText('');
    setProposals([]);
    setVersionHistory([]);
    setAiNotice(null);
    setAnnouncement('Draft cleared.');
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleFindProposals = () => {
    if (!analysis || !replyText.trim()) return;
    const found = proposeReplyResolutions(analysis, replyText);
    setProposals(found);
    setAnnouncement(`Found ${found.length} proposed resolution(s) from client reply.`);
  };

  const handleAcceptProposal = (proposal: ReplyProposal) => {
    if (!analysis) return;
    const applied = applyAcceptedProposal(analysis, proposal, replyText);
    if (!applied) return;
    setAnalysis(applied.analysis);
    setBrief(generateBrief(applied.analysis));
    setQuestions(applied.analysis.questions);
    setProposals((prev) => prev.filter((p) => p.id !== proposal.id));
    setVersionHistory((prev) => [applied.versionEntry, ...prev]);
    setAnnouncement(`Accepted resolution for ${proposal.itemTitle}.`);
  };

  const handleRejectProposal = (proposalId: string) => {
    setProposals((prev) => prev.filter((p) => p.id !== proposalId));
    setAnnouncement('Proposal rejected.');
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
              B
            </span>
            <span className="brand-title">Briefli</span>
          </button>
          <span className="brand-badge">FROM VAGUE REQUESTS TO CLEAR AGREEMENTS</span>
        </div>

        <nav className="header-nav" aria-label="Primary navigation">
          {route === 'freelancer' && (
            <span className="role-pill role-pill--freelancer">ROLE: FREELANCER</span>
          )}
          {route === 'client' && (
            <span className="role-pill role-pill--client">ROLE: CLIENT</span>
          )}
          {isDemoRoute ? (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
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
              className="btn btn-primary btn-sm"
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
            DEMO ENVIRONMENT — NO REAL ACCOUNT REQUIRED. Data stays in your browser.
          </span>
          <span>100% local rules engine · Zero API key required</span>
        </div>
      )}

      {route === 'landing' && (
        <main className="shell-container">
          <section className="panel" aria-labelledby="landing-placeholder-title">
            <span className="brand-badge">BRIEFLI</span>
            <h1
              id="landing-placeholder-title"
              style={{ marginTop: '0.75rem', fontSize: '2rem' }}
            >
              STOP GUESSING WHAT YOUR CLIENT MEANS.
            </h1>
            <p style={{ maxWidth: '640px', color: 'var(--ink-muted)' }}>
              Turn vague project requests into structured briefs, verified requirements
              and questions worth asking before you quote.
            </p>
            <div className="not-found-actions" style={{ marginTop: '1rem' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigateTo(ROUTES.demo)}
              >
                Get started — it&apos;s free
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigateTo(ROUTES.freelancer)}
              >
                Open Freelancer workspace
              </button>
            </div>
          </section>
        </main>
      )}

      {route === 'demo' && (
        <main className="shell-container">
          <section className="panel" aria-labelledby="demo-selector-placeholder">
            <h1 id="demo-selector-placeholder" style={{ fontSize: '1.75rem' }}>
              Welcome to Briefli.
            </h1>
            <p style={{ color: 'var(--ink-muted)' }}>
              Choose how you&apos;d like to experience the project.
            </p>
            <div className="not-found-actions" style={{ marginTop: '1rem' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigateTo(ROUTES.freelancer)}
              >
                LOGIN AS FREELANCER
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigateTo(ROUTES.client)}
              >
                LOGIN AS CLIENT
              </button>
            </div>
          </section>
        </main>
      )}

      {route === 'freelancer' && (
        <main className="workspace">
          <div className="no-print">
            <OriginalPane
              draftText={draftText}
              onDraftChange={setDraftText}
              analysis={analysis}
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
              analysis={analysis}
              brief={brief}
              questions={questions}
              isLoading={isLoading}
              aiNotice={aiNotice}
              selectedItemId={selectedItemId}
              onSelectItem={(id) => setSelectedItemId(id)}
              onChangeBrief={setBrief}
              onChangeQuestions={setQuestions}
              onAnnounce={setAnnouncement}
            />
            {analysis && (
              <div className="no-print">
                <ReplyLoopPanel
                  replyText={replyText}
                  onReplyTextChange={setReplyText}
                  proposals={proposals}
                  versionHistory={versionHistory}
                  onFindProposals={handleFindProposals}
                  onAcceptProposal={handleAcceptProposal}
                  onRejectProposal={handleRejectProposal}
                />
              </div>
            )}
          </div>
        </main>
      )}

      {route === 'client' && (
        <main className="shell-container">
          <section className="panel" aria-labelledby="client-placeholder-title">
            <span className="role-pill role-pill--client">CLIENT PORTAL</span>
            <h1
              id="client-placeholder-title"
              style={{ marginTop: '0.75rem', fontSize: '1.75rem' }}
            >
              Client Portal (Coming in Phase 4)
            </h1>
            <p style={{ color: 'var(--ink-muted)' }}>
              This view will display the published brief, clarification questions, and
              response simulator connected to the shared local demo project.
            </p>
            <div className="not-found-actions" style={{ marginTop: '1rem' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigateTo(ROUTES.freelancer)}
              >
                Switch to Freelancer
              </button>
            </div>
          </section>
        </main>
      )}

      {route === 'not-found' && (
        <NotFoundView pathname={pathname} onNavigate={navigateTo} />
      )}

      <footer className="site-footer no-print">
        <div className="site-footer-inner">
          <div>
            <strong>Briefli</strong> — From vague requests to clear agreements.
          </div>
          <div>
            Demonstration environment · Local browser state only · Drafting aid, not legal
            advice.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
