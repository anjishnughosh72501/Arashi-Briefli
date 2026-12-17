import { useEffect, useState } from 'react';
import { AnalysisPane } from './components/AnalysisPane';
import { OriginalPane } from './components/OriginalPane';
import { analyzeRequest } from './engine/analyze';
import { generateBrief, type GeneratedBrief } from './engine/brief';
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

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, draftText);
    } catch {
      // Ignore storage quota / private mode errors
    }
  }, [draftText]);

  const handleAnalyze = (textToAnalyze = draftText) => {
    if (!textToAnalyze.trim() || textToAnalyze.length > 8000) return;
    const result = analyzeRequest(textToAnalyze);
    setAnalysis(result);
    setBrief(generateBrief(result));
    setQuestions(result.questions);
    setIsEditing(false);
    setSelectedItemId(null);
    setAnnouncement(
      `Analysis complete: ${result.items.filter((i) => i.status === 'confirmed').length} confirmed, ${result.items.filter((i) => i.status === 'unclear').length} unclear, ${result.items.filter((i) => i.status === 'missing').length} missing.`
    );
  };

  const handleTryExample = () => {
    setDraftText(EXAMPLE_REQUEST);
    handleAnalyze(EXAMPLE_REQUEST);
  };

  const handleClear = () => {
    setDraftText('');
    setAnalysis(null);
    setBrief(null);
    setQuestions([]);
    setIsEditing(true);
    setSelectedItemId(null);
    setAnnouncement('Draft cleared.');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="app-shell">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <header className="app-header">
        <div className="brand-group">
          <h1 className="brand-title">BriefReady</h1>
          <span className="brand-badge">NO-GUESS SCOPING</span>
        </div>
        <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600 }}>
          100% local rules engine · Zero API key required
        </p>
      </header>

      <main className="workspace">
        <OriginalPane
          draftText={draftText}
          onDraftChange={setDraftText}
          analysis={analysis}
          isEditing={isEditing}
          onAnalyze={() => handleAnalyze()}
          onEditRequest={() => setIsEditing(true)}
          onTryExample={handleTryExample}
          onClear={handleClear}
          selectedItemId={selectedItemId}
        />
        <AnalysisPane
          analysis={analysis}
          brief={brief}
          questions={questions}
          selectedItemId={selectedItemId}
          onSelectItem={(id) => setSelectedItemId(id)}
          onChangeBrief={setBrief}
          onChangeQuestions={setQuestions}
          onAnnounce={setAnnouncement}
        />
      </main>
    </div>
  );
}

export default App;
