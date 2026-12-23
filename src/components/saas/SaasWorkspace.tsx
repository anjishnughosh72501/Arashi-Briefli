import { useCallback, useEffect, useMemo, useState } from 'react';
import { analyzeAndPersistProject } from '../../services/analysisService';
import type { ProjectWorkspaceBundle, WorkspaceBackend } from '../../services/workspaceBackend';
import type { NotificationRow, ProfileRow, ProjectRow } from '../../types/database';
import { Badge, Button, Surface } from '../ui';
import { ActivityAndTicketsPanel } from './ActivityAndTicketsPanel';
import { BriefEditorPanel } from './BriefEditorPanel';
import { ClarificationPanel } from './ClarificationPanel';
import { ExecutionPanel } from './ExecutionPanel';

type WorkspaceTab =
  | 'dashboard'
  | 'analysis'
  | 'brief'
  | 'clarifications'
  | 'deliverables'
  | 'milestones'
  | 'changes'
  | 'activity'
  | 'tickets'
  | 'notifications'
  | 'settings';

interface SaasWorkspaceProps {
  backend: WorkspaceBackend;
  user: ProfileRow;
  initialProjectId?: string;
  onUserUpdated: (user: ProfileRow) => void;
  onLoggedOut: () => void;
  onNotify: (msg: string) => void;
}

export function SaasWorkspace({
  backend,
  user,
  initialProjectId,
  onUserUpdated,
  onLoggedOut,
  onNotify,
}: SaasWorkspaceProps) {
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(initialProjectId ?? '');
  const [bundle, setBundle] = useState<ProjectWorkspaceBundle | null>(null);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New project form
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newProjClient, setNewProjClient] = useState('');
  const [newProjDomain, setNewProjDomain] = useState('website');

  // Analysis input
  const [requestInput, setRequestInput] = useState('');
  const [aiAssist, setAiAssist] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  // Invite form
  const [inviteEmail, setInviteEmail] = useState('');
  const [latestInviteLink, setLatestInviteLink] = useState<string | null>(null);

  // Settings form
  const [profileName, setProfileName] = useState(user.full_name);
  const [profileCompany, setProfileCompany] = useState(user.company);

  const loadProjectsAndNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [projList, notifList] = await Promise.all([
        backend.listProjects(),
        backend.listNotifications(),
      ]);
      setProjects(projList);
      setNotifications(notifList);
      if (projList.length > 0 && !projList.some((p) => p.id === selectedProjectId)) {
        setSelectedProjectId(initialProjectId && projList.some((p) => p.id === initialProjectId) ? initialProjectId : projList[0]!.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load workspace.');
    } finally {
      setLoading(false);
    }
  }, [backend, initialProjectId, selectedProjectId]);

  const loadBundle = useCallback(async () => {
    if (!selectedProjectId) {
      setBundle(null);
      return;
    }
    try {
      const [b, notifList] = await Promise.all([
        backend.getProjectBundle(selectedProjectId),
        backend.listNotifications(),
      ]);
      setBundle(b);
      setNotifications(notifList);
      const latestDoc = b.sourceDocuments.find((d) => d.doc_type === 'request');
      if (latestDoc && !requestInput) {
        setRequestInput(latestDoc.content);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load project.');
    }
  }, [backend, selectedProjectId, requestInput]);

  useEffect(() => {
    void loadProjectsAndNotifications();
  }, [loadProjectsAndNotifications]);

  useEffect(() => {
    void loadBundle();
  }, [loadBundle]);

  const membershipRole = useMemo(() => {
    if (!bundle) return user.role;
    const member = bundle.members.find((m) => m.user_id === user.id);
    return member?.role ?? user.role;
  }, [bundle, user.id, user.role]);

  const unreadCount = notifications.filter((n) => !n.read_at).length;

  const navItems: Array<{ id: WorkspaceTab; label: string }> =
    membershipRole === 'freelancer'
      ? [
          { id: 'dashboard', label: 'Dashboard' },
          { id: 'analysis', label: 'Analysis' },
          { id: 'brief', label: 'Brief Editor' },
          { id: 'clarifications', label: 'Clarifications' },
          { id: 'deliverables', label: 'Deliverables' },
          { id: 'milestones', label: 'Milestones' },
          { id: 'changes', label: 'Change Requests' },
          { id: 'activity', label: 'Activity' },
          { id: 'tickets', label: 'Tickets' },
          { id: 'notifications', label: `Notifications${unreadCount ? ` (${unreadCount})` : ''}` },
          { id: 'settings', label: 'Settings' },
        ]
      : [
          { id: 'dashboard', label: 'Project Overview' },
          { id: 'analysis', label: 'Original Request' },
          { id: 'brief', label: 'Published Brief & Approvals' },
          { id: 'clarifications', label: 'Questions & Responses' },
          { id: 'deliverables', label: 'Deliverables' },
          { id: 'milestones', label: 'Milestones' },
          { id: 'changes', label: 'Scope Changes' },
          { id: 'activity', label: 'Activity' },
          { id: 'tickets', label: 'Tickets' },
          { id: 'notifications', label: `Notifications${unreadCount ? ` (${unreadCount})` : ''}` },
        ];

  const handleCreateProject = async () => {
    if (!newProjName.trim()) return;
    try {
      const created = await backend.createProject({
        name: newProjName,
        clientName: newProjClient,
        domain: newProjDomain,
      });
      setNewProjName('');
      setNewProjClient('');
      setShowNewProject(false);
      setSelectedProjectId(created.id);
      setRequestInput('');
      onNotify(`Project "${created.name}" created.`);
      await loadProjectsAndNotifications();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to create project.');
    }
  };

  const handleRunAnalysis = async () => {
    if (!selectedProjectId || !requestInput.trim()) return;
    try {
      setAnalyzing(true);
      const res = await analyzeAndPersistProject(backend, selectedProjectId, requestInput, {
        aiAssist,
      });
      onNotify(
        res.aiFallbackReason
          ? `Analyzed (${res.analysis.items.length} items). ${res.aiFallbackReason}`
          : `Analyzed (${res.analysis.items.length} items) and updated draft brief.`
      );
      await loadBundle();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCreateInvite = async () => {
    if (!selectedProjectId || !inviteEmail.trim()) return;
    try {
      const res = await backend.createInvitation(selectedProjectId, inviteEmail, 'client');
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      setLatestInviteLink(`${origin}/invite?token=${res.rawToken}`);
      setInviteEmail('');
      onNotify(`Created invitation for ${res.invitation.email}.`);
      await loadBundle();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to create invitation.');
    }
  };

  return (
    <div style={{ maxWidth: 1200, margin: '24px auto', padding: '0 16px', display: 'grid', gap: 16 }}>
      {/* Top workspace bar */}
      <Surface padding="md">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            <Badge variant={membershipRole === 'freelancer' ? 'confirmed' : 'neutral'}>
              {membershipRole.toUpperCase()} WORKSPACE
            </Badge>
            <span style={{ fontWeight: 600 }}>{user.full_name || user.email}</span>
            {projects.length > 0 && (
              <select
                aria-label="Select project"
                value={selectedProjectId}
                onChange={(e) => {
                  setSelectedProjectId(e.target.value);
                  setRequestInput('');
                  setLatestInviteLink(null);
                }}
                className="input-field"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.status})
                  </option>
                ))}
              </select>
            )}
            {user.role === 'freelancer' && (
              <Button variant="primary" size="sm" onClick={() => setShowNewProject((s) => !s)}>
                + New project
              </Button>
            )}
          </div>
          {backend.mode === 'supabase' && (
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                await backend.logout();
                onLoggedOut();
              }}
            >
              Sign out
            </Button>
          )}
        </div>

        {showNewProject && user.role === 'freelancer' && (
          <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              type="text"
              value={newProjName}
              onChange={(e) => setNewProjName(e.target.value)}
              placeholder="Project name"
              className="input-field"
            />
            <input
              type="text"
              value={newProjClient}
              onChange={(e) => setNewProjClient(e.target.value)}
              placeholder="Client name"
              className="input-field"
            />
            <select
              value={newProjDomain}
              onChange={(e) => setNewProjDomain(e.target.value)}
              className="input-field"
            >
              <option value="website">Website</option>
              <option value="ecommerce">Ecommerce</option>
              <option value="mobile_app">Mobile App</option>
              <option value="branding">Branding</option>
              <option value="marketing">Marketing</option>
              <option value="backend_api">Backend / API</option>
              <option value="desktop_app">Desktop App</option>
              <option value="mixed">Mixed</option>
              <option value="general">General</option>
            </select>
            <Button variant="primary" size="sm" onClick={handleCreateProject}>
              Create
            </Button>
          </div>
        )}
      </Surface>

      {/* Navigation tabs */}
      <nav aria-label="Workspace sections" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {navItems.map((item) => (
          <Button
            key={item.id}
            variant={activeTab === item.id ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setActiveTab(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </nav>

      {error && (
        <Surface padding="md">
          <div role="alert" style={{ color: 'var(--status-missing-ink)' }}>
            {error}
          </div>
        </Surface>
      )}

      {loading && !bundle ? (
        <Surface padding="lg">
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>Loading workspace...</p>
        </Surface>
      ) : !bundle ? (
        <Surface padding="lg">
          <h2 style={{ marginTop: 0 }}>No projects yet</h2>
          <p style={{ color: 'var(--text-muted)' }}>
            {user.role === 'freelancer'
              ? 'Click "+ New project" above to create your first project and analyze a client request.'
              : 'Ask your freelancer for a project invitation link to join a project.'}
          </p>
        </Surface>
      ) : (
        <>
          {activeTab === 'dashboard' && (
            <div style={{ display: 'grid', gap: 16 }}>
              <Surface padding="lg">
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <h2 style={{ margin: 0 }}>{bundle.project.name}</h2>
                    <p style={{ margin: '4px 0 0', color: 'var(--text-muted)' }}>
                      Domain: {bundle.project.domain} · Client: {bundle.project.client_name || 'Unassigned'}
                    </p>
                  </div>
                  <Badge variant={bundle.project.status === 'approved' ? 'confirmed' : 'neutral'}>
                    {bundle.project.status.replace('_', ' ').toUpperCase()}
                  </Badge>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginTop: 16 }}>
                  <div style={{ padding: 12, borderRadius: 8, background: 'var(--surface-2)' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Confirmed</div>
                    <strong style={{ fontSize: '1.3rem' }}>
                      {bundle.requirements.filter((r) => r.status === 'confirmed').length}
                    </strong>
                  </div>
                  <div style={{ padding: 12, borderRadius: 8, background: 'var(--surface-2)' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Unclear / Missing</div>
                    <strong style={{ fontSize: '1.3rem' }}>
                      {bundle.requirements.filter((r) => r.status === 'unclear' || r.status === 'missing').length}
                    </strong>
                  </div>
                  <div style={{ padding: 12, borderRadius: 8, background: 'var(--surface-2)' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Conflicts</div>
                    <strong style={{ fontSize: '1.3rem' }}>
                      {bundle.requirements.filter((r) => r.status === 'conflict').length}
                    </strong>
                  </div>
                  <div style={{ padding: 12, borderRadius: 8, background: 'var(--surface-2)' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Deliverables Accepted</div>
                    <strong style={{ fontSize: '1.3rem' }}>
                      {bundle.deliverables.filter((d) => d.status === 'accepted').length} / {bundle.deliverables.length}
                    </strong>
                  </div>
                </div>
              </Surface>

              {membershipRole === 'freelancer' && (
                <Surface padding="md">
                  <h3 style={{ marginTop: 0 }}>Invite Client to Project</h3>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <input
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="client@company.com"
                      className="input-field"
                      style={{ flex: 1, minWidth: 220 }}
                    />
                    <Button variant="primary" size="sm" onClick={handleCreateInvite}>
                      Generate secure invite link
                    </Button>
                  </div>
                  {latestInviteLink && (
                    <div style={{ marginTop: 10, padding: 10, borderRadius: 6, background: 'var(--surface-2)', fontSize: '0.85rem' }}>
                      <strong>Single-use invite link (expires in 72h):</strong>
                      <div style={{ wordBreak: 'break-all', marginTop: 4 }}>
                        <code>{latestInviteLink}</code>
                      </div>
                    </div>
                  )}
                </Surface>
              )}
            </div>
          )}

          {activeTab === 'analysis' && (
            <div style={{ display: 'grid', gap: 16 }}>
              <Surface padding="md">
                <h3 style={{ marginTop: 0 }}>
                  {membershipRole === 'freelancer' ? 'Client Request & Evidence Analysis' : 'Original Request'}
                </h3>
                {membershipRole === 'freelancer' ? (
                  <div style={{ display: 'grid', gap: 10 }}>
                    <textarea
                      rows={6}
                      value={requestInput}
                      onChange={(e) => setRequestInput(e.target.value)}
                      placeholder="Paste any arbitrary client request, email, or notes here..."
                      className="input-field"
                    />
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                      <Button variant="primary" size="sm" onClick={handleRunAnalysis} disabled={analyzing}>
                        {analyzing ? 'Analyzing...' : 'Analyze request & update draft brief'}
                      </Button>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.88rem' }}>
                        <input
                          type="checkbox"
                          checked={aiAssist}
                          onChange={(e) => setAiAssist(e.target.checked)}
                        />
                        Optional AI Assist (verified with deterministic fallback)
                      </label>
                    </div>
                  </div>
                ) : (
                  <pre style={{ whiteSpace: 'pre-wrap', margin: 0, fontFamily: 'inherit' }}>
                    {bundle.sourceDocuments.find((d) => d.doc_type === 'request')?.content ||
                      'No original request recorded.'}
                  </pre>
                )}
              </Surface>

              <Surface padding="md">
                <h3 style={{ marginTop: 0 }}>Extracted Requirements & Evidence ({bundle.requirements.length})</h3>
                <div style={{ display: 'grid', gap: 10 }}>
                  {bundle.requirements.map((req) => {
                    const ev = bundle.evidence.find((e) => e.requirement_id === req.id);
                    return (
                      <div
                        key={req.id}
                        style={{
                          padding: 10,
                          borderRadius: 8,
                          background: 'var(--surface-2)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                          <strong>{req.title}</strong>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <Badge variant="neutral">{req.category}</Badge>
                            <Badge
                              variant={
                                req.status === 'confirmed'
                                  ? 'confirmed'
                                  : req.status === 'conflict' || req.status === 'unclear'
                                    ? 'unclear'
                                    : 'missing'
                              }
                            >
                              {req.status.toUpperCase()}
                            </Badge>
                          </div>
                        </div>
                        <div style={{ fontSize: '0.9rem', marginTop: 4 }}>{req.detail}</div>
                        {ev ? (
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
                            Evidence [{ev.start_offset}..{ev.end_offset}]: &ldquo;{ev.quote_text}&rdquo;{' '}
                            {ev.verified ? '✓ verified' : '⚠ unverified'}
                          </div>
                        ) : (
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
                            Evidence: null (missing decision)
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Surface>
            </div>
          )}

          {activeTab === 'brief' && (
            <BriefEditorPanel
              backend={backend}
              projectId={bundle.project.id}
              role={membershipRole}
              briefVersions={bundle.briefVersions}
              briefApprovals={bundle.briefApprovals}
              comments={bundle.comments}
              onRefresh={loadBundle}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'clarifications' && (
            <ClarificationPanel
              backend={backend}
              projectId={bundle.project.id}
              role={membershipRole}
              questions={bundle.questions}
              responses={bundle.responses}
              attachments={bundle.attachments}
              onRefresh={loadBundle}
              onNotify={onNotify}
            />
          )}

          {(activeTab === 'deliverables' || activeTab === 'milestones' || activeTab === 'changes') && (
            <ExecutionPanel
              backend={backend}
              projectId={bundle.project.id}
              role={membershipRole}
              section={activeTab}
              milestones={bundle.milestones}
              deliverables={bundle.deliverables}
              changeRequests={bundle.changeRequests}
              requirements={bundle.requirements}
              onRefresh={loadBundle}
              onNotify={onNotify}
            />
          )}

          {(activeTab === 'activity' || activeTab === 'tickets' || activeTab === 'notifications') && (
            <ActivityAndTicketsPanel
              backend={backend}
              projectId={bundle.project.id}
              role={membershipRole}
              section={activeTab}
              activityEvents={bundle.activityEvents}
              tickets={bundle.tickets}
              notifications={notifications}
              onRefresh={loadBundle}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'settings' && (
            <div style={{ display: 'grid', gap: 16 }}>
              <Surface padding="md">
                <h3 style={{ marginTop: 0 }}>Profile Settings</h3>
                <div style={{ display: 'grid', gap: 10, maxWidth: 420 }}>
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="Full name"
                    className="input-field"
                  />
                  <input
                    type="text"
                    value={profileCompany}
                    onChange={(e) => setProfileCompany(e.target.value)}
                    placeholder="Company"
                    className="input-field"
                  />
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={async () => {
                      const updated = await backend.updateProfile({
                        full_name: profileName,
                        company: profileCompany,
                      });
                      onUserUpdated(updated);
                      onNotify('Profile updated.');
                    }}
                  >
                    Save profile
                  </Button>
                </div>
              </Surface>

              {bundle.project.owner_id === user.id && (
                <Surface padding="md">
                  <h3 style={{ marginTop: 0, color: 'var(--status-missing-ink)' }}>Danger Zone</h3>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    Permanently delete this project and all associated briefs, deliverables, and activity logs.
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={async () => {
                      await backend.deleteProject(bundle.project.id);
                      setSelectedProjectId('');
                      onNotify('Project deleted.');
                      await loadProjectsAndNotifications();
                    }}
                  >
                    Delete project permanently
                  </Button>
                </Surface>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
