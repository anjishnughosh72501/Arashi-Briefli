import { useCallback, useEffect, useMemo, useState } from 'react';
import { analyzeAndPersistProject } from '../../services/analysisService';
import type { ProjectWorkspaceBundle, WorkspaceBackend } from '../../services/workspaceBackend';
import type { NotificationRow, ProfileRow, ProjectRow } from '../../types/database';
import { Badge, Button, Surface, TabTransition } from '../ui';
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

interface NavGroup {
  groupLabel: string;
  items: Array<{ id: WorkspaceTab; label: string; badge?: number }>;
}

interface SaasWorkspaceProps {
  backend: WorkspaceBackend;
  user: ProfileRow;
  initialProjectId?: string;
  onUserUpdated: (user: ProfileRow) => void;
  onLoggedOut: () => void;
  onNotify: (msg: string) => void;
}

const SECTION_META: Record<WorkspaceTab, { title: string; description: string }> = {
  dashboard: {
    title: 'Project overview',
    description: 'Monitor requirement status, deliverables progress, and client invitations.',
  },
  analysis: {
    title: 'Request & analysis',
    description: 'Inspect the original request and evidence-linked requirements.',
  },
  brief: {
    title: 'Project brief',
    description: 'Edit, publish, compare versions, and track brief approvals.',
  },
  clarifications: {
    title: 'Clarifications',
    description: 'Manage open client questions, responses, and supporting files.',
  },
  deliverables: {
    title: 'Deliverables',
    description: 'Track deliverable submission, client review, and acceptance.',
  },
  milestones: {
    title: 'Milestones',
    description: 'Organize project phases and linked delivery dates.',
  },
  changes: {
    title: 'Change requests',
    description: 'Log and decide scope, timeline, or budget adjustments after approval.',
  },
  activity: {
    title: 'Activity',
    description: 'Chronological audit trail of project updates and decisions.',
  },
  tickets: {
    title: 'Tickets',
    description: 'Review and resolve client complaints or scope review requests.',
  },
  notifications: {
    title: 'Notifications',
    description: 'Updates on client replies, approvals, and deliverables.',
  },
  settings: {
    title: 'Account & project settings',
    description: 'Manage your profile details and project lifecycle controls.',
  },
};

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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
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
        setSelectedProjectId(
          initialProjectId && projList.some((p) => p.id === initialProjectId)
            ? initialProjectId
            : projList[0]!.id
        );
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

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileSidebarOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileSidebarOpen]);

  const membershipRole = useMemo(() => {
    if (!bundle) return user.role;
    const member = bundle.members.find((m) => m.user_id === user.id);
    return member?.role ?? user.role;
  }, [bundle, user.id, user.role]);

  const unreadCount = notifications.filter((n) => !n.read_at).length;

  const navGroups: NavGroup[] = useMemo(() => {
    const isFreelancer = membershipRole === 'freelancer';
    const groups: NavGroup[] = [
      {
        groupLabel: 'Overview',
        items: [{ id: 'dashboard', label: isFreelancer ? 'Dashboard' : 'Project Overview' }],
      },
      {
        groupLabel: 'Project',
        items: [
          { id: 'analysis', label: isFreelancer ? 'Analysis' : 'Original Request' },
          { id: 'brief', label: isFreelancer ? 'Brief' : 'Published Brief' },
          { id: 'clarifications', label: 'Clarifications' },
        ],
      },
      {
        groupLabel: 'Delivery',
        items: [
          { id: 'deliverables', label: 'Deliverables' },
          { id: 'milestones', label: 'Milestones' },
          { id: 'changes', label: 'Change requests' },
        ],
      },
      {
        groupLabel: 'Collaboration',
        items: [
          { id: 'activity', label: 'Activity' },
          { id: 'tickets', label: 'Tickets' },
          { id: 'notifications', label: 'Notifications', badge: unreadCount || undefined },
        ],
      },
    ];
    if (isFreelancer) {
      groups.push({
        groupLabel: 'Account',
        items: [{ id: 'settings', label: 'Settings' }],
      });
    }
    return groups;
  }, [membershipRole, unreadCount]);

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

  const activeMeta = SECTION_META[activeTab];

  const selectTab = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    setMobileSidebarOpen(false);
  };

  return (
    <div className={`saas-shell${sidebarCollapsed ? ' saas-shell--collapsed' : ''}`}>
      {/* Desktop Sidebar & Mobile Drawer */}
      {mobileSidebarOpen && (
        <div
          className="saas-sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      <aside
        className={`saas-sidebar${mobileSidebarOpen ? ' saas-sidebar--mobile-open' : ''}`}
        aria-label="Workspace navigation"
      >
        <div className="saas-sidebar-top">
          <div className="saas-sidebar-user">
            <Badge tone={membershipRole === 'freelancer' ? 'accent' : 'neutral'}>
              {membershipRole.toUpperCase()} WORKSPACE
            </Badge>
            {!sidebarCollapsed && (
              <span className="saas-sidebar-username">{user.full_name || user.email}</span>
            )}
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm saas-collapse-btn"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setSidebarCollapsed((c) => !c)}
          >
            {sidebarCollapsed ? '→' : '←'}
          </button>
        </div>

        <nav className="saas-sidebar-nav" aria-label="Workspace sections">
          {navGroups.map((group) => (
            <div key={group.groupLabel} className="saas-nav-group">
              {!sidebarCollapsed && (
                <div className="saas-nav-group-label">{group.groupLabel}</div>
              )}
              <div className="saas-nav-group-items">
                {group.items.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`saas-nav-item${isActive ? ' saas-nav-item--active' : ''}`}
                      aria-current={isActive ? 'page' : undefined}
                      title={sidebarCollapsed ? item.label : undefined}
                      onClick={() => selectTab(item.id)}
                    >
                      <span className="saas-nav-item-label">
                        {sidebarCollapsed ? item.label.slice(0, 2) : item.label}
                      </span>
                      {item.badge ? (
                        <span className="saas-nav-badge">{item.badge}</span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {backend.mode === 'supabase' && (
          <div className="saas-sidebar-footer">
            <Button
              variant="secondary"
              size="sm"
              className="saas-signout-btn"
              onClick={async () => {
                await backend.logout();
                onLoggedOut();
              }}
            >
              {sidebarCollapsed ? 'Out' : 'Sign out'}
            </Button>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <div className="saas-main">
        {/* Top Context Toolbar */}
        <Surface padding="md" className="saas-topbar">
          <div className="saas-topbar-row">
            <div className="saas-topbar-left">
              <button
                type="button"
                className="btn btn-secondary btn-sm saas-mobile-nav-trigger"
                aria-expanded={mobileSidebarOpen}
                onClick={() => setMobileSidebarOpen((o) => !o)}
              >
                Menu
              </button>

              {projects.length > 0 && (
                <select
                  aria-label="Select project"
                  value={selectedProjectId}
                  onChange={(e) => {
                    setSelectedProjectId(e.target.value);
                    setRequestInput('');
                    setLatestInviteLink(null);
                  }}
                  className="scenario-select saas-project-select"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.status})
                    </option>
                  ))}
                </select>
              )}

              {user.role === 'freelancer' && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setShowNewProject((s) => !s)}
                >
                  + New project
                </Button>
              )}
            </div>

            {bundle && (
              <div className="saas-topbar-meta">
                <Badge tone={bundle.project.status === 'approved' ? 'confirmed' : 'neutral'}>
                  {bundle.project.status.replace('_', ' ').toUpperCase()}
                </Badge>
              </div>
            )}
          </div>

          {showNewProject && user.role === 'freelancer' && (
            <div className="saas-new-project-bar">
              <input
                type="text"
                value={newProjName}
                onChange={(e) => setNewProjName(e.target.value)}
                placeholder="Project name"
                className="field-input"
              />
              <input
                type="text"
                value={newProjClient}
                onChange={(e) => setNewProjClient(e.target.value)}
                placeholder="Client name"
                className="field-input"
              />
              <select
                value={newProjDomain}
                onChange={(e) => setNewProjDomain(e.target.value)}
                className="scenario-select"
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

        {/* Section Heading */}
        <div className="saas-section-header">
          <div>
            <h1 className="saas-section-title">{activeMeta.title}</h1>
            <p className="saas-section-desc">{activeMeta.description}</p>
          </div>
        </div>

        {error && (
          <div className="alert-banner" role="alert">
            {error}
          </div>
        )}

        {loading && !bundle ? (
          <Surface padding="lg">
            <p className="muted-copy">Loading workspace...</p>
          </Surface>
        ) : !bundle ? (
          <Surface padding="lg">
            <h2 className="panel-title">No projects yet</h2>
            <p className="muted-copy" style={{ marginTop: 'var(--space-2)' }}>
              {user.role === 'freelancer'
                ? 'Click "+ New project" above to create your first project and analyze a client request.'
                : 'Ask your freelancer for a project invitation link to join a project.'}
            </p>
          </Surface>
        ) : (
          <TabTransition transitionKey={activeTab} className="saas-content-body">
            {activeTab === 'dashboard' && (
              <div className="stack-md">
                <Surface padding="lg">
                  <div className="panel-header">
                    <div>
                      <h2 className="panel-title">{bundle.project.name}</h2>
                      <p className="dashboard-client-meta">
                        Domain: {bundle.project.domain} · Client:{' '}
                        {bundle.project.client_name || 'Unassigned'}
                      </p>
                    </div>
                    <Badge variant={bundle.project.status === 'approved' ? 'confirmed' : 'neutral'}>
                      {bundle.project.status.replace('_', ' ').toUpperCase()}
                    </Badge>
                  </div>

                  <div className="saas-stats-grid">
                    <div className="saas-stat-card">
                      <span className="summary-card-label">Confirmed</span>
                      <strong className="summary-card-value">
                        {bundle.requirements.filter((r) => r.status === 'confirmed').length}
                      </strong>
                    </div>
                    <div className="saas-stat-card">
                      <span className="summary-card-label">Unclear / Missing</span>
                      <strong className="summary-card-value">
                        {
                          bundle.requirements.filter(
                            (r) => r.status === 'unclear' || r.status === 'missing'
                          ).length
                        }
                      </strong>
                    </div>
                    <div className="saas-stat-card">
                      <span className="summary-card-label">Conflicts</span>
                      <strong className="summary-card-value">
                        {bundle.requirements.filter((r) => r.status === 'conflict').length}
                      </strong>
                    </div>
                    <div className="saas-stat-card">
                      <span className="summary-card-label">Deliverables accepted</span>
                      <strong className="summary-card-value">
                        {bundle.deliverables.filter((d) => d.status === 'accepted').length} /{' '}
                        {bundle.deliverables.length}
                      </strong>
                    </div>
                  </div>
                </Surface>

                {membershipRole === 'freelancer' && (
                  <Surface padding="md">
                    <div className="panel-header">
                      <h3 className="panel-title">Invite client to project</h3>
                    </div>
                    <div className="saas-inline-form">
                      <input
                        type="email"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        placeholder="client@company.com"
                        className="field-input"
                      />
                      <Button variant="primary" size="sm" onClick={handleCreateInvite}>
                        Generate secure invite link
                      </Button>
                    </div>
                    {latestInviteLink && (
                      <div className="saas-invite-result">
                        <strong>Single-use invite link (expires in 72h):</strong>
                        <div className="saas-invite-code">
                          <code>{latestInviteLink}</code>
                        </div>
                      </div>
                    )}
                  </Surface>
                )}
              </div>
            )}

            {activeTab === 'analysis' && (
              <div className="stack-md">
                <Surface padding="md">
                  <div className="panel-header">
                    <h2 className="panel-title">
                      {membershipRole === 'freelancer'
                        ? 'Client request & evidence analysis'
                        : 'Original request'}
                    </h2>
                  </div>
                  {membershipRole === 'freelancer' ? (
                    <div className="stack-sm">
                      <textarea
                        rows={5}
                        value={requestInput}
                        onChange={(e) => setRequestInput(e.target.value)}
                        placeholder="Paste any client request, email, or notes here..."
                        className="field-textarea"
                      />
                      <div className="form-actions">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={handleRunAnalysis}
                          loading={analyzing}
                        >
                          {analyzing ? 'Analyzing...' : 'Analyze request & update draft brief'}
                        </Button>
                        <label className="ai-toggle-label">
                          <input
                            type="checkbox"
                            checked={aiAssist}
                            onChange={(e) => setAiAssist(e.target.checked)}
                          />
                          <span>Optional AI assist (evidence-verified)</span>
                        </label>
                      </div>
                    </div>
                  ) : (
                    <div className="original-readonly">
                      {bundle.sourceDocuments.find((d) => d.doc_type === 'request')?.content ||
                        'No original request recorded.'}
                    </div>
                  )}
                </Surface>

                <Surface padding="md">
                  <div className="panel-header">
                    <h2 className="panel-title">
                      Extracted requirements &amp; evidence ({bundle.requirements.length})
                    </h2>
                  </div>
                  <div className="stack-sm">
                    {bundle.requirements.map((req) => {
                      const ev = bundle.evidence.find((e) => e.requirement_id === req.id);
                      return (
                        <div key={req.id} className="item-card">
                          <div className="item-card-top">
                            <span className="item-title">{req.title}</span>
                            <div className="header-actions">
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
                          <p className="item-reason">{req.detail}</p>
                          {ev ? (
                            <div className="item-quote">
                              Evidence [{ev.start_offset}..{ev.end_offset}]: &ldquo;{ev.quote_text}
                              &rdquo; {ev.verified ? '· Verified' : '· Unverified'}
                            </div>
                          ) : (
                            <div className="item-quote">To be confirmed (missing decision)</div>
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

            {(activeTab === 'deliverables' ||
              activeTab === 'milestones' ||
              activeTab === 'changes') && (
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

            {(activeTab === 'activity' ||
              activeTab === 'tickets' ||
              activeTab === 'notifications') && (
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
              <div className="stack-md">
                <Surface padding="md">
                  <div className="panel-header">
                    <h2 className="panel-title">Profile settings</h2>
                  </div>
                  <div className="form-stack saas-settings-form">
                    <div className="form-field">
                      <label htmlFor="profile-name" className="field-label">
                        Full name
                      </label>
                      <input
                        id="profile-name"
                        type="text"
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        placeholder="Full name"
                        className="field-input"
                      />
                    </div>
                    <div className="form-field">
                      <label htmlFor="profile-company" className="field-label">
                        Company
                      </label>
                      <input
                        id="profile-company"
                        type="text"
                        value={profileCompany}
                        onChange={(e) => setProfileCompany(e.target.value)}
                        placeholder="Company"
                        className="field-input"
                      />
                    </div>
                    <div>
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
                  </div>
                </Surface>

                {bundle.project.owner_id === user.id && (
                  <Surface padding="md">
                    <div className="panel-header">
                      <h2 className="panel-title danger-title">Danger zone</h2>
                    </div>
                    <p className="muted-copy" style={{ marginBottom: 'var(--space-3)' }}>
                      Permanently delete this project and all associated briefs, deliverables, and
                      activity logs.
                    </p>
                    <Button
                      variant="danger"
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
          </TabTransition>
        )}
      </div>
    </div>
  );
}
