import { useState } from 'react';
import type { WorkspaceBackend } from '../../services/workspaceBackend';
import type {
  ActivityEventRow,
  NotificationRow,
  SupportTicketRow,
  TicketKind,
  TicketStatus,
  UserRole,
} from '../../types/database';
import { Badge, Button, Surface } from '../ui';

interface ActivityAndTicketsPanelProps {
  backend: WorkspaceBackend;
  projectId: string;
  role: UserRole;
  section: 'activity' | 'tickets' | 'notifications';
  activityEvents: ActivityEventRow[];
  tickets: SupportTicketRow[];
  notifications: NotificationRow[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function ActivityAndTicketsPanel({
  backend,
  projectId,
  role,
  section,
  activityEvents,
  tickets,
  notifications,
  onRefresh,
  onNotify,
}: ActivityAndTicketsPanelProps) {
  const [kind, setKind] = useState<TicketKind>('review');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});

  if (section === 'activity') {
    return (
      <Surface padding="lg">
        <div className="panel-header">
          <h2 className="panel-title">Project Activity Timeline ({activityEvents.length})</h2>
        </div>
        {activityEvents.length === 0 ? (
          <p className="muted-copy">No activity recorded yet.</p>
        ) : (
          <ul className="item-list">
            {activityEvents.map((ev) => (
              <li key={ev.id} className="item-card saas-activity-item">
                <div className="item-card-top">
                  <div className="header-actions">
                    <Badge variant="neutral">{ev.actor_role.toUpperCase()}</Badge>
                    <code className="offset-tag">{ev.event_type}</code>
                  </div>
                  <span className="feedback-time">
                    {new Date(ev.created_at).toLocaleString()}
                  </span>
                </div>
                <div className="feedback-body-text">{ev.summary}</div>
              </li>
            ))}
          </ul>
        )}
      </Surface>
    );
  }

  if (section === 'notifications') {
    return (
      <Surface padding="lg">
        <div className="panel-header">
          <h2 className="panel-title">Notifications ({notifications.length})</h2>
          {notifications.some((n) => !n.read_at) && (
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                await backend.markAllNotificationsRead();
                await onRefresh();
              }}
            >
              Mark all read
            </Button>
          )}
        </div>
        {notifications.length === 0 ? (
          <p className="muted-copy">No notifications yet.</p>
        ) : (
          <ul className="item-list">
            {notifications.map((n) => (
              <li
                key={n.id}
                className={`item-card${n.read_at ? '' : ' item-card--selected'}`}
              >
                <div className="item-card-top">
                  <div className="header-actions">
                    <strong>{n.title}</strong>
                    {!n.read_at && <Badge variant="confirmed">NEW</Badge>}
                  </div>
                  {!n.read_at && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        await backend.markNotificationRead(n.id);
                        await onRefresh();
                      }}
                    >
                      Mark read
                    </Button>
                  )}
                </div>
                <div className="feedback-body-text">{n.body}</div>
              </li>
            ))}
          </ul>
        )}
      </Surface>
    );
  }

  return (
    <div className="stack-md">
      <Surface padding="md">
        <div className="panel-header">
          <h2 className="panel-title">Open support or review ticket</h2>
        </div>
        <div className="form-stack">
          <div className="saas-inline-form">
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as TicketKind)}
              className="scenario-select"
            >
              <option value="review">Review request</option>
              <option value="complaint">Complaint / Escalation</option>
            </select>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Ticket subject"
              className="field-input"
            />
          </div>
          <textarea
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe the issue or review request..."
            className="field-textarea"
          />
          <div>
            <Button
              variant="primary"
              size="sm"
              onClick={async () => {
                if (!subject.trim() || !message.trim()) return;
                const t = await backend.createTicket(projectId, { kind, subject, message });
                setSubject('');
                setMessage('');
                onNotify(`Opened ticket ${t.ticket_ref}.`);
                await onRefresh();
              }}
            >
              Submit ticket
            </Button>
          </div>
        </div>
      </Surface>

      {tickets.map((t) => (
        <Surface key={t.id} padding="md">
          <div className="item-card-top">
            <div className="header-actions">
              <Badge tone="accent">{t.ticket_ref}</Badge>
              <strong>{t.subject}</strong>
            </div>
            <Badge
              variant={
                t.status === 'resolved'
                  ? 'confirmed'
                  : t.status === 'in_review'
                    ? 'unclear'
                    : 'neutral'
              }
            >
              {t.status.replace('_', ' ').toUpperCase()}
            </Badge>
          </div>
          <p className="feedback-body-text">{t.message}</p>
          {t.resolution_note && (
            <div className="muted-copy" style={{ marginTop: 'var(--space-2)' }}>
              Resolution: {t.resolution_note}
            </div>
          )}
          {role === 'freelancer' && t.status !== 'resolved' && (
            <div className="saas-inline-form" style={{ marginTop: 'var(--space-3)' }}>
              <input
                type="text"
                value={resolutionNotes[t.id] ?? ''}
                onChange={(e) =>
                  setResolutionNotes((p) => ({ ...p, [t.id]: e.target.value }))
                }
                placeholder="Resolution or review note..."
                className="field-input"
              />
              {(['in_review', 'resolved'] as TicketStatus[]).map((st) => (
                <Button
                  key={st}
                  variant={st === 'resolved' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={async () => {
                    await backend.updateTicket(t.id, {
                      status: st,
                      resolutionNote: resolutionNotes[t.id] ?? '',
                    });
                    onNotify(`Ticket ${t.ticket_ref} updated to ${st}.`);
                    await onRefresh();
                  }}
                >
                  Mark {st.replace('_', ' ')}
                </Button>
              ))}
            </div>
          )}
        </Surface>
      ))}
    </div>
  );
}
