import { useState } from 'react';
import { DEMO_TICKET_PRESETS } from '../demo/scenarios';
import type { DemoTicket, TicketKind, TicketStatus } from '../demo/types';
import { Badge, type BadgeTone } from './ui/Badge';

interface TicketTrackerPanelProps {
  role: 'client' | 'freelancer';
  tickets: DemoTicket[];
  onCreateTicket: (
    kind: TicketKind,
    subject: string,
    message: string,
    isSimulated?: boolean
  ) => void;
  onUpdateTicketStatus?: (
    ticketId: string,
    status: TicketStatus,
    resolutionNote?: string
  ) => void;
}

const STATUS_TONE: Record<TicketStatus, BadgeTone> = {
  open: 'missing',
  in_review: 'unclear',
  resolved: 'confirmed',
};

const STATUS_LABEL: Record<TicketStatus, string> = {
  open: 'Open',
  in_review: 'In review',
  resolved: 'Resolved',
};

export function TicketTrackerPanel({
  role,
  tickets,
  onCreateTicket,
  onUpdateTicketStatus,
}: TicketTrackerPanelProps) {
  const [kind, setKind] = useState<TicketKind>('complaint');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [resolutionDrafts, setResolutionDrafts] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    onCreateTicket(kind, subject, message, false);
    setSubject('');
    setMessage('');
  };

  const openCount = tickets.filter((t) => t.status !== 'resolved').length;

  return (
    <section className="panel" aria-labelledby="ticket-tracker-heading">
      <div className="panel-header">
        <div>
          <h2 id="ticket-tracker-heading" className="panel-title">
            Complaint &amp; review tickets ({tickets.length})
          </h2>
          <p className="field-label" style={{ marginTop: 'var(--space-1)', marginBottom: 0 }}>
            {openCount} open · Tracked by token across Client Portal and Freelancer workspace
          </p>
        </div>
      </div>

      {role === 'client' && (
        <form onSubmit={handleSubmit} className="live-pointer-tester">
          <div className="header-actions" style={{ justifyContent: 'space-between' }}>
            <label htmlFor="ticket-kind-select" className="field-label" style={{ margin: 0 }}>
              Ticket type
            </label>
            <select
              id="ticket-kind-select"
              className="scenario-select"
              value={kind}
              onChange={(e) => setKind(e.target.value as TicketKind)}
            >
              <option value="complaint">Complaint</option>
              <option value="review">Review request</option>
            </select>
          </div>

          <label htmlFor="ticket-subject-input" className="sr-only">
            Ticket subject
          </label>
          <input
            id="ticket-subject-input"
            type="text"
            className="field-input"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Short subject (e.g. Missing deadline in brief)"
          />

          <label htmlFor="ticket-message-input" className="sr-only">
            Ticket details
          </label>
          <textarea
            id="ticket-message-input"
            className="field-textarea"
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your complaint or review question..."
          />

          <div className="header-actions">
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={!subject.trim() || !message.trim()}
            >
              Submit ticket
            </button>
          </div>
        </form>
      )}

      <details className="demo-tools-disclosure" style={{ marginBottom: 'var(--space-4)' }}>
        <summary className="demo-tools-summary">
          <span>Demo options — raise a sample ticket</span>
          <Badge tone="neutral">Optional</Badge>
        </summary>
        <div className="client-feedback-buttons">
          {DEMO_TICKET_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                onCreateTicket(preset.kind, preset.subject, preset.message, true)
              }
            >
              {preset.label}
            </button>
          ))}
        </div>
      </details>

      {tickets.length === 0 ? (
        <div className="empty-state">
          No complaint or review tickets yet. Raise a ticket or use a demo option above to
          generate a tracked token (e.g. <code>BRL-101</code>).
        </div>
      ) : (
        <ul className="item-list">
          {tickets.map((ticket) => (
            <li key={ticket.id} className="item-card">
              <div className="item-card-top">
                <div className="header-actions">
                  <Badge tone="accent">{ticket.token}</Badge>
                  <Badge tone={STATUS_TONE[ticket.status]}>
                    {STATUS_LABEL[ticket.status]}
                  </Badge>
                  <Badge tone="neutral">
                    {ticket.kind === 'complaint' ? 'Complaint' : 'Review'}
                  </Badge>
                  {ticket.isSimulated && (
                    <span className="status-badge status-pill--yellow">
                      DEMO SIMULATION
                    </span>
                  )}
                </div>
                <span className="feedback-time">
                  {new Date(ticket.updatedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>

              <div className="item-title" style={{ marginTop: 'var(--space-2)' }}>
                {ticket.subject}
              </div>
              <p className="feedback-body-text">{ticket.message}</p>

              {ticket.resolutionNote && (
                <div
                  className="preview-input-box"
                  style={{ marginTop: 'var(--space-2)', padding: 'var(--space-2) var(--space-3)' }}
                >
                  <div className="preview-field-label">Resolution note</div>
                  <p style={{ margin: 0, fontSize: '0.875rem' }}>{ticket.resolutionNote}</p>
                </div>
              )}

              {role === 'freelancer' && onUpdateTicketStatus && (
                <div
                  style={{
                    marginTop: 'var(--space-3)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--space-2)',
                  }}
                >
                  <label
                    htmlFor={`resolution-${ticket.id}`}
                    className="sr-only"
                  >
                    Resolution note for {ticket.token}
                  </label>
                  <input
                    id={`resolution-${ticket.id}`}
                    type="text"
                    className="field-input"
                    value={resolutionDrafts[ticket.id] ?? ''}
                    onChange={(e) =>
                      setResolutionDrafts((prev) => ({
                        ...prev,
                        [ticket.id]: e.target.value,
                      }))
                    }
                    placeholder="Optional resolution note for client..."
                  />
                  <div className="header-actions">
                    {ticket.status !== 'in_review' && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          onUpdateTicketStatus(
                            ticket.id,
                            'in_review',
                            resolutionDrafts[ticket.id]
                          )
                        }
                      >
                        Mark in review
                      </button>
                    )}
                    {ticket.status !== 'resolved' ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() =>
                          onUpdateTicketStatus(
                            ticket.id,
                            'resolved',
                            resolutionDrafts[ticket.id] || 'Addressed in brief update.'
                          )
                        }
                      >
                        Resolve ticket
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onUpdateTicketStatus(ticket.id, 'open')}
                      >
                        Reopen
                      </button>
                    )}
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
