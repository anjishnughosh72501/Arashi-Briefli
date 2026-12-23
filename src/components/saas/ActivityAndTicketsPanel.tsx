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
        <h3 style={{ marginTop: 0 }}>Project Activity Timeline ({activityEvents.length})</h3>
        {activityEvents.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No activity recorded yet.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }}>
            {activityEvents.map((ev) => (
              <li
                key={ev.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: 'var(--surface-2)',
                  borderLeft: '3px solid var(--accent)',
                  fontSize: '0.9rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <span>
                    <Badge variant="neutral">{ev.actor_role.toUpperCase()}</Badge>{' '}
                    <code style={{ fontSize: '0.78rem' }}>{ev.event_type}</code>
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {new Date(ev.created_at).toLocaleString()}
                  </span>
                </div>
                <div style={{ marginTop: 4 }}>{ev.summary}</div>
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>Notifications ({notifications.length})</h3>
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
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>No notifications yet.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
            {notifications.map((n) => (
              <li
                key={n.id}
                style={{
                  padding: 10,
                  borderRadius: 8,
                  background: n.read_at ? 'var(--surface-2)' : 'var(--surface-1)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div>
                  <strong>{n.title}</strong>{' '}
                  {!n.read_at && <Badge variant="confirmed">NEW</Badge>}
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>{n.body}</div>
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
              </li>
            ))}
          </ul>
        )}
      </Surface>
    );
  }

  // Tickets view
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <Surface padding="md">
        <h3 style={{ marginTop: 0 }}>Open Support or Review Ticket</h3>
        <div style={{ display: 'grid', gap: 8 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as TicketKind)}
              className="input-field"
            >
              <option value="review">Review request</option>
              <option value="complaint">Complaint / Escalation</option>
            </select>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Ticket subject"
              className="input-field"
              style={{ flex: 1, minWidth: 200 }}
            />
          </div>
          <textarea
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe the issue or review request..."
            className="input-field"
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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div>
              <code>{t.ticket_ref}</code> · <strong>{t.subject}</strong>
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
          <p style={{ margin: '6px 0', fontSize: '0.9rem' }}>{t.message}</p>
          {t.resolution_note && (
            <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              Resolution: {t.resolution_note}
            </div>
          )}
          {role === 'freelancer' && t.status !== 'resolved' && (
            <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              <input
                type="text"
                value={resolutionNotes[t.id] ?? ''}
                onChange={(e) =>
                  setResolutionNotes((p) => ({ ...p, [t.id]: e.target.value }))
                }
                placeholder="Resolution or review note..."
                className="input-field"
                style={{ flex: 1, minWidth: 180 }}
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
