import { useRef, useState } from 'react';
import {
  renderBriefMarkdown,
  renderBriefPlainText,
  TBC,
  type ChecklistEntry,
  type GeneratedBrief,
} from '../engine/brief';
import { CopyButton } from './CopyButton';

interface BriefTabProps {
  brief: GeneratedBrief;
  onChangeBrief: (updated: GeneratedBrief) => void;
  onAnnounce: (message: string) => void;
}

export function BriefTab({ brief, onChangeBrief, onAnnounce }: BriefTabProps) {
  const [newChecklistLabel, setNewChecklistLabel] = useState('');
  const initialSectionsRef = useRef<Record<string, string>>(
    Object.fromEntries(brief.sections.map((s) => [s.id, s.content]))
  );

  const handleSectionChange = (sectionId: string, newContent: string) => {
    onChangeBrief({
      ...brief,
      sections: brief.sections.map((s) =>
        s.id === sectionId ? { ...s, content: newContent, editedByUser: true } : s
      ),
    });
  };

  const handleResetSection = (sectionId: string) => {
    const baseline = initialSectionsRef.current[sectionId];
    if (baseline === undefined) return;
    onChangeBrief({
      ...brief,
      sections: brief.sections.map((s) =>
        s.id === sectionId ? { ...s, content: baseline, editedByUser: false } : s
      ),
    });
    onAnnounce('Section restored to generated draft.');
  };

  const handleChecklistToggle = (entryId: string) => {
    onChangeBrief({
      ...brief,
      checklist: brief.checklist.map((c) =>
        c.id === entryId ? { ...c, checked: !c.checked, editedByUser: true } : c
      ),
    });
  };

  const handleChecklistLabelChange = (entryId: string, newLabel: string) => {
    onChangeBrief({
      ...brief,
      checklist: brief.checklist.map((c) =>
        c.id === entryId ? { ...c, label: newLabel, editedByUser: true } : c
      ),
    });
  };

  const handleAddChecklistItem = () => {
    const trimmed = newChecklistLabel.trim();
    if (!trimmed) return;
    onChangeBrief({
      ...brief,
      checklist: [
        ...brief.checklist,
        {
          id: `chk-user-${Date.now()}`,
          label: trimmed,
          checked: false,
          isConfirmed: true,
          editedByUser: true,
        },
      ],
    });
    setNewChecklistLabel('');
    onAnnounce('Checklist item added.');
  };

  const handleDeleteChecklistItem = (entryId: string) => {
    onChangeBrief({
      ...brief,
      checklist: brief.checklist.filter((c) => c.id !== entryId),
    });
    onAnnounce('Checklist item removed.');
  };

  const checklistText = (entries: ChecklistEntry[]) =>
    entries.map((e) => `- [${e.checked ? 'x' : ' '}] ${e.label}`).join('\n');

  const markdownOutput = renderBriefMarkdown(brief);
  const plainTextOutput = renderBriefPlainText(brief);

  return (
    <div className="brief-workspace">
      <div className="brief-banner">
        <p className="brief-header-line">{brief.header}</p>
        <div className="header-actions">
          <CopyButton
            text={markdownOutput}
            label="Copy Markdown"
            className="btn btn-primary"
            onCopied={onAnnounce}
          />
          <CopyButton
            text={plainTextOutput}
            label="Copy Plain Text"
            className="btn btn-secondary"
            onCopied={onAnnounce}
          />
          <button type="button" className="btn no-print" onClick={() => window.print()}>
            Print / Save PDF
          </button>
        </div>
      </div>

      <div className="brief-sections">
        {brief.sections.map((section) => {
          if (!section.editedByUser) {
            initialSectionsRef.current[section.id] = section.content;
          }
          const isEdited =
            Boolean(section.editedByUser) ||
            (initialSectionsRef.current[section.id] !== undefined &&
              initialSectionsRef.current[section.id] !== section.content);
          return (
            <div key={section.id} className="brief-section-card">
              <div className="brief-section-top">
                <div className="header-actions">
                  <label htmlFor={`brief-${section.id}`} className="brief-section-title">
                    {section.title}
                  </label>
                  {isEdited && (
                    <span className="status-badge status-unclear">Edited</span>
                  )}
                </div>
                <div className="header-actions">
                  {isEdited && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleResetSection(section.id)}
                    >
                      Reset
                    </button>
                  )}
                  <CopyButton
                    text={`${section.title}\n${section.content}`}
                    label="Copy"
                    className="btn btn-sm"
                    onCopied={onAnnounce}
                  />
                </div>
              </div>
              <textarea
                id={`brief-${section.id}`}
                className="brief-textarea"
                rows={Math.max(2, section.content.split('\n').length)}
                value={section.content}
                placeholder={TBC}
                onChange={(e) => handleSectionChange(section.id, e.target.value)}
              />
            </div>
          );
        })}
      </div>

      <div className="brief-section-card">
        <div className="brief-section-top">
          <h3 className="brief-section-title">Deliverables Checklist</h3>
          <CopyButton
            text={checklistText(brief.checklist)}
            label="Copy checklist"
            className="btn btn-sm"
            onCopied={onAnnounce}
          />
        </div>

        {brief.checklist.length === 0 ? (
          <p className="empty-state">{TBC}</p>
        ) : (
          <ul className="checklist-list">
            {brief.checklist.map((entry) => (
              <li key={entry.id} className="checklist-item">
                <input
                  id={`chk-box-${entry.id}`}
                  type="checkbox"
                  className="checklist-checkbox"
                  checked={entry.checked}
                  onChange={() => handleChecklistToggle(entry.id)}
                  aria-label={`Toggle checklist item: ${entry.label}`}
                />
                <input
                  type="text"
                  className="checklist-input"
                  value={entry.label}
                  onChange={(e) => handleChecklistLabelChange(entry.id, e.target.value)}
                  aria-label="Edit checklist item text"
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleDeleteChecklistItem(entry.id)}
                  aria-label={`Delete checklist item: ${entry.label}`}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="header-actions" style={{ marginTop: '0.75rem' }}>
          <input
            type="text"
            className="checklist-input"
            value={newChecklistLabel}
            onChange={(e) => setNewChecklistLabel(e.target.value)}
            placeholder="Add deliverable checklist item..."
            aria-label="New checklist item"
          />
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!newChecklistLabel.trim()}
            onClick={handleAddChecklistItem}
          >
            Add item
          </button>
        </div>
      </div>

      <p className="brief-footer-line">{brief.footer}</p>
    </div>
  );
}
