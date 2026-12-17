import { useEffect, useState } from 'react';
import { AnalysisPane } from './components/AnalysisPane';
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

const STORAGE_KEY = 'briefready_draft_v1';
const EXAMPLE_REQUEST = 'Build a modern website quickly.';

export function App() {
  const [draftText, setDraftText] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });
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

  return (
    <div className="app-shell">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <header className="app-header no-print">
        <div className="brand-group">
          <h1 className="brand-title">BriefReady</h1>
          <span className="brand-badge">NO-GUESS SCOPING</span>
        </div>
        <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600 }}>
          100% local rules engine · Zero API key required
        </p>
      </header>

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
    </div>
  );
}

export default App;
