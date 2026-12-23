import { computeBriefContentHash, generateSecureToken, sha256Hex } from '../lib/crypto';
import type {
  ActivityEventRow,
  AnalysisRunRow,
  AttachmentRow,
  BriefApprovalRow,
  BriefChecklistItem,
  BriefVersionRow,
  ChangeRequestDecision,
  ChangeRequestRow,
  ClarificationQuestionRow,
  ClarificationResponseRow,
  CommentRow,
  DeliverableRow,
  DeliverableStatus,
  EvidenceRow,
  InvitationRow,
  MilestoneRow,
  NotificationKind,
  NotificationRow,
  ProfileRow,
  ProjectMemberRow,
  ProjectRow,
  RequirementRow,
  SourceDocumentRow,
  StructuredBriefSection,
  SupportTicketRow,
  TicketKind,
  TicketStatus,
  UserRole,
} from '../types/database';
import type {
  AuthSession,
  CreateInvitationResult,
  CreateProjectInput,
  LoginInput,
  ProjectWorkspaceBundle,
  RegisterInput,
  WorkspaceBackend,
} from './workspaceBackend';

function uuid(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function nowIso(): string {
  return new Date().toISOString();
}

export class MemoryWorkspaceBackend implements WorkspaceBackend {
  readonly mode = 'sandbox' as const;

  private users = new Map<string, { profile: ProfileRow; passwordHash: string }>();
  private currentUserId: string | null = null;

  private projects = new Map<string, ProjectRow>();
  private members: ProjectMemberRow[] = [];
  private invitations: InvitationRow[] = [];
  private sourceDocuments: SourceDocumentRow[] = [];
  private analysisRuns: AnalysisRunRow[] = [];
  private requirements: RequirementRow[] = [];
  private evidence: EvidenceRow[] = [];
  private questions: ClarificationQuestionRow[] = [];
  private responses: ClarificationResponseRow[] = [];
  private briefVersions: BriefVersionRow[] = [];
  private briefApprovals: BriefApprovalRow[] = [];
  private comments: CommentRow[] = [];
  private milestones: MilestoneRow[] = [];
  private deliverables: DeliverableRow[] = [];
  private changeRequests: ChangeRequestRow[] = [];
  private tickets: SupportTicketRow[] = [];
  private activityEvents: ActivityEventRow[] = [];
  private notifications: NotificationRow[] = [];
  private attachments: AttachmentRow[] = [];
  private ticketCounter = 100;

  /** Helper for tests & judge sandbox to switch active user without password re-entry */
  impersonateUser(userId: string): ProfileRow {
    const entry = this.users.get(userId);
    if (!entry) throw new Error('User not found');
    this.currentUserId = userId;
    return entry.profile;
  }

  private requireUser(): ProfileRow {
    if (!this.currentUserId) throw new Error('Authentication required');
    const entry = this.users.get(this.currentUserId);
    if (!entry) throw new Error('Authentication required');
    return entry.profile;
  }

  private isMember(projectId: string, userId: string): boolean {
    return this.members.some((m) => m.project_id === projectId && m.user_id === userId);
  }

  private isFreelancer(projectId: string, userId: string): boolean {
    return this.members.some(
      (m) => m.project_id === projectId && m.user_id === userId && m.role === 'freelancer'
    );
  }

  private requireMember(projectId: string): ProfileRow {
    const user = this.requireUser();
    if (!this.isMember(projectId, user.id)) {
      throw new Error('Access denied: not a member of this project');
    }
    return user;
  }

  private requireFreelancer(projectId: string): ProfileRow {
    const user = this.requireUser();
    if (!this.isFreelancer(projectId, user.id)) {
      throw new Error('Access denied: freelancer permissions required');
    }
    return user;
  }

  private logActivity(
    projectId: string,
    actor: ProfileRow | null,
    actorRole: 'freelancer' | 'client' | 'system',
    eventType: string,
    summary: string,
    metadata: Record<string, unknown> = {}
  ): void {
    this.activityEvents.push({
      id: uuid(),
      project_id: projectId,
      actor_id: actor?.id ?? null,
      actor_role: actorRole,
      event_type: eventType,
      summary,
      metadata,
      created_at: nowIso(),
    });
  }

  private notifyProjectMembers(
    projectId: string,
    excludeUserId: string,
    kind: NotificationKind,
    title: string,
    body: string,
    link = ''
  ): void {
    const memberIds = this.members
      .filter((m) => m.project_id === projectId && m.user_id !== excludeUserId)
      .map((m) => m.user_id);

    for (const userId of memberIds) {
      const ts = nowIso();
      this.notifications.push({
        id: uuid(),
        user_id: userId,
        project_id: projectId,
        kind,
        title,
        body,
        link,
        read_at: null,
        created_at: ts,
        updated_at: ts,
      });
    }
  }

  async getCurrentUser(): Promise<ProfileRow | null> {
    if (!this.currentUserId) return null;
    return this.users.get(this.currentUserId)?.profile ?? null;
  }

  async register(input: RegisterInput): Promise<AuthSession> {
    const email = input.email.trim().toLowerCase();
    for (const entry of this.users.values()) {
      if (entry.profile.email === email) {
        throw new Error('An account with this email already exists');
      }
    }
    const ts = nowIso();
    const profile: ProfileRow = {
      id: uuid(),
      email,
      full_name: input.fullName.trim() || email.split('@')[0] || 'User',
      role: input.role,
      company: input.company?.trim() ?? '',
      avatar_url: null,
      created_at: ts,
      updated_at: ts,
    };
    const passwordHash = await sha256Hex(input.password);
    this.users.set(profile.id, { profile, passwordHash });
    this.currentUserId = profile.id;
    return { user: profile };
  }

  async login(input: LoginInput): Promise<AuthSession> {
    const email = input.email.trim().toLowerCase();
    const passwordHash = await sha256Hex(input.password);
    for (const entry of this.users.values()) {
      if (entry.profile.email === email && entry.passwordHash === passwordHash) {
        this.currentUserId = entry.profile.id;
        return { user: entry.profile };
      }
    }
    throw new Error('Invalid email or password');
  }

  async logout(): Promise<void> {
    this.currentUserId = null;
  }

  async requestPasswordReset(email: string): Promise<void> {
    if (!email.trim()) throw new Error('Email is required');
  }

  async updateProfile(patch: Partial<Pick<ProfileRow, 'full_name' | 'company'>>): Promise<ProfileRow> {
    const user = this.requireUser();
    const entry = this.users.get(user.id)!;
    entry.profile = {
      ...entry.profile,
      ...patch,
      updated_at: nowIso(),
    };
    return entry.profile;
  }

  async listProjects(): Promise<ProjectRow[]> {
    const user = this.requireUser();
    const memberProjectIds = new Set(
      this.members.filter((m) => m.user_id === user.id).map((m) => m.project_id)
    );
    return Array.from(this.projects.values())
      .filter((p) => memberProjectIds.has(p.id))
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }

  async createProject(input: CreateProjectInput): Promise<ProjectRow> {
    const user = this.requireUser();
    if (user.role !== 'freelancer') {
      throw new Error('Only freelancers can create projects');
    }
    if (!input.name.trim()) {
      throw new Error('Project name is required');
    }
    const ts = nowIso();
    const project: ProjectRow = {
      id: uuid(),
      owner_id: user.id,
      name: input.name.trim(),
      client_name: input.clientName?.trim() ?? '',
      domain: input.domain?.trim() || 'general',
      status: 'scoping',
      active_brief_version_id: null,
      approved_brief_version_id: null,
      concurrency_version: 1,
      created_at: ts,
      updated_at: ts,
    };
    this.projects.set(project.id, project);
    this.members.push({
      id: uuid(),
      project_id: project.id,
      user_id: user.id,
      role: 'freelancer',
      joined_at: ts,
      created_at: ts,
      updated_at: ts,
    });
    this.logActivity(project.id, user, 'freelancer', 'project_created', `Created project "${project.name}".`);
    return project;
  }

  async updateProject(
    projectId: string,
    patch: Partial<Pick<ProjectRow, 'name' | 'client_name' | 'domain' | 'status'>>,
    expectedConcurrencyVersion?: number
  ): Promise<ProjectRow> {
    this.requireFreelancer(projectId);
    const project = this.projects.get(projectId);
    if (!project) throw new Error('Project not found');
    if (
      expectedConcurrencyVersion !== undefined &&
      project.concurrency_version !== expectedConcurrencyVersion
    ) {
      throw new Error('Concurrency conflict: project was modified by another request');
    }
    const updated: ProjectRow = {
      ...project,
      ...patch,
      concurrency_version: project.concurrency_version + 1,
      updated_at: nowIso(),
    };
    this.projects.set(projectId, updated);
    return updated;
  }

  async deleteProject(projectId: string): Promise<void> {
    const user = this.requireUser();
    const project = this.projects.get(projectId);
    if (!project) throw new Error('Project not found');
    if (project.owner_id !== user.id) {
      throw new Error('Access denied: only the project owner can delete this project');
    }
    this.projects.delete(projectId);
    this.members = this.members.filter((m) => m.project_id !== projectId);
  }

  async getProjectBundle(projectId: string): Promise<ProjectWorkspaceBundle> {
    const user = this.requireMember(projectId);
    const project = this.projects.get(projectId);
    if (!project) throw new Error('Project not found');

    const isFreelancer = this.isFreelancer(projectId, user.id);

    return {
      project,
      members: this.members
        .filter((m) => m.project_id === projectId)
        .map((m) => ({ ...m, profile: this.users.get(m.user_id)?.profile })),
      invitations: isFreelancer
        ? this.invitations.filter((i) => i.project_id === projectId)
        : [],
      sourceDocuments: this.sourceDocuments.filter((d) => d.project_id === projectId),
      analysisRuns: this.analysisRuns.filter((r) => r.project_id === projectId),
      requirements: this.requirements.filter((r) => r.project_id === projectId),
      evidence: this.evidence.filter((e) => e.project_id === projectId),
      questions: this.questions.filter(
        (q) => q.project_id === projectId && (isFreelancer || q.status !== 'draft')
      ),
      responses: this.responses.filter((r) => r.project_id === projectId),
      briefVersions: this.briefVersions
        .filter((b) => b.project_id === projectId && (isFreelancer || b.status !== 'draft'))
        .sort((a, b) => b.version_number - a.version_number),
      briefApprovals: this.briefApprovals.filter((a) => a.project_id === projectId),
      comments: this.comments.filter((c) => c.project_id === projectId),
      milestones: this.milestones.filter((m) => m.project_id === projectId),
      deliverables: this.deliverables.filter((d) => d.project_id === projectId),
      changeRequests: this.changeRequests.filter((cr) => cr.project_id === projectId),
      tickets: this.tickets.filter(
        (t) => t.project_id === projectId && (isFreelancer || t.client_visible)
      ),
      activityEvents: this.activityEvents
        .filter((a) => a.project_id === projectId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
      attachments: this.attachments.filter((a) => a.project_id === projectId),
    };
  }

  async createInvitation(
    projectId: string,
    email: string,
    role: UserRole = 'client',
    expiresInHours = 72
  ): Promise<CreateInvitationResult> {
    const user = this.requireFreelancer(projectId);
    const rawToken = generateSecureToken(24);
    const tokenHash = await sha256Hex(rawToken);
    const ts = nowIso();
    const expiresAt = new Date(Date.now() + expiresInHours * 3_600_000).toISOString();

    const invitation: InvitationRow = {
      id: uuid(),
      project_id: projectId,
      invited_by: user.id,
      email: email.trim().toLowerCase(),
      role,
      token_hash: tokenHash,
      expires_at: expiresAt,
      used_at: null,
      accepted_by: null,
      created_at: ts,
      updated_at: ts,
    };
    this.invitations.push(invitation);
    this.logActivity(
      projectId,
      user,
      'freelancer',
      'invitation_created',
      `Created ${role} invitation for ${invitation.email}.`
    );
    return { invitation, rawToken };
  }

  async acceptInvitation(rawToken: string): Promise<string> {
    const user = this.requireUser();
    const tokenHash = await sha256Hex(rawToken.trim());
    const inv = this.invitations.find((i) => i.token_hash === tokenHash);
    if (!inv) throw new Error('Invalid invitation token');
    if (inv.used_at) throw new Error('Invitation has already been used');
    if (new Date(inv.expires_at).getTime() < Date.now()) {
      throw new Error('Invitation has expired');
    }

    const ts = nowIso();
    inv.used_at = ts;
    inv.accepted_by = user.id;
    inv.updated_at = ts;

    if (!this.isMember(inv.project_id, user.id)) {
      this.members.push({
        id: uuid(),
        project_id: inv.project_id,
        user_id: user.id,
        role: inv.role,
        joined_at: ts,
        created_at: ts,
        updated_at: ts,
      });
    }

    this.logActivity(
      inv.project_id,
      user,
      inv.role,
      'member_joined',
      `${user.full_name} joined the project via invitation.`
    );
    return inv.project_id;
  }

  async runAndSaveAnalysis(
    projectId: string,
    requestText: string,
    options?: {
      aiAssist?: boolean;
      engineVersion?: string;
      precomputed?: {
        items: Array<Omit<RequirementRow, 'id' | 'project_id' | 'analysis_run_id' | 'created_at' | 'updated_at'>>;
        evidenceByItemIndex: Record<
          number,
          { doc_kind: 'request' | 'reply'; start_offset: number; end_offset: number; quote_text: string; verified: boolean }
        >;
        questions: Array<{ itemIndex: number; question_text: string; priority: 1 | 2 | 3 }>;
        briefSections: StructuredBriefSection[];
        briefChecklist: BriefChecklistItem[];
        summary: Record<string, unknown>;
      };
    }
  ) {
    const user = this.requireFreelancer(projectId);
    const ts = nowIso();
    const contentHash = await sha256Hex(requestText);
    const sourceDocument: SourceDocumentRow = {
      id: uuid(),
      project_id: projectId,
      doc_type: 'request',
      title: 'Client Request',
      content: requestText,
      content_hash: contentHash,
      created_by: user.id,
      created_at: ts,
      updated_at: ts,
    };
    this.sourceDocuments.push(sourceDocument);

    const analysisRun: AnalysisRunRow = {
      id: uuid(),
      project_id: projectId,
      source_document_id: sourceDocument.id,
      engine_version: options?.engineVersion ?? '2.0.0',
      ai_assisted: Boolean(options?.aiAssist),
      summary: options?.precomputed?.summary ?? {},
      created_by: user.id,
      created_at: ts,
      updated_at: ts,
    };
    this.analysisRuns.push(analysisRun);

    const createdRequirements: RequirementRow[] = [];
    const createdEvidence: EvidenceRow[] = [];
    const createdQuestions: ClarificationQuestionRow[] = [];

    const pre = options?.precomputed;
    if (pre) {
      // Replace current run's draft requirements/questions for clean re-analysis
      this.requirements = this.requirements.filter((r) => r.project_id !== projectId);
      this.evidence = this.evidence.filter((e) => e.project_id !== projectId);
      this.questions = this.questions.filter((q) => q.project_id !== projectId);

      pre.items.forEach((item, idx) => {
        const req: RequirementRow = {
          ...item,
          id: uuid(),
          project_id: projectId,
          analysis_run_id: analysisRun.id,
          created_at: ts,
          updated_at: ts,
        };
        this.requirements.push(req);
        createdRequirements.push(req);

        const ev = pre.evidenceByItemIndex[idx];
        if (ev) {
          const evRow: EvidenceRow = {
            id: uuid(),
            project_id: projectId,
            requirement_id: req.id,
            source_document_id: sourceDocument.id,
            doc_kind: ev.doc_kind,
            start_offset: ev.start_offset,
            end_offset: ev.end_offset,
            quote_text: ev.quote_text,
            verified: ev.verified,
            created_at: ts,
            updated_at: ts,
          };
          this.evidence.push(evRow);
          createdEvidence.push(evRow);
        }
      });

      for (const q of pre.questions) {
        const targetReq = createdRequirements[q.itemIndex];
        const qRow: ClarificationQuestionRow = {
          id: uuid(),
          project_id: projectId,
          requirement_id: targetReq?.id ?? null,
          question_text: q.question_text,
          priority: q.priority,
          status: 'draft',
          created_by: user.id,
          published_at: null,
          created_at: ts,
          updated_at: ts,
        };
        this.questions.push(qRow);
        createdQuestions.push(qRow);
      }
    }

    const nextVersionNumber =
      this.briefVersions
        .filter((b) => b.project_id === projectId)
        .reduce((max, b) => Math.max(max, b.version_number), 0) + 1;

    const sections = pre?.briefSections ?? [];
    const checklist = pre?.briefChecklist ?? [];
    const briefHash = await computeBriefContentHash({
      title: 'Project Brief',
      sections,
      checklist,
    });

    const draftBrief: BriefVersionRow = {
      id: uuid(),
      project_id: projectId,
      version_number: nextVersionNumber,
      title: 'Project Brief',
      sections,
      checklist,
      content_hash: briefHash,
      status: 'draft',
      published_by: null,
      published_at: null,
      restored_from_version_id: null,
      concurrency_version: 1,
      created_at: ts,
      updated_at: ts,
    };
    this.briefVersions.push(draftBrief);

    this.logActivity(
      projectId,
      user,
      'freelancer',
      'analysis_run',
      `Ran request analysis (${createdRequirements.length} items extracted) and generated brief v${nextVersionNumber} draft.`
    );

    return {
      sourceDocument,
      analysisRun,
      requirements: createdRequirements,
      evidence: createdEvidence,
      questions: createdQuestions,
      draftBrief,
    };
  }

  async saveBriefDraft(
    projectId: string,
    briefVersionId: string,
    patch: { title?: string; sections: StructuredBriefSection[]; checklist: BriefChecklistItem[] },
    expectedConcurrencyVersion: number
  ): Promise<BriefVersionRow> {
    const user = this.requireFreelancer(projectId);
    const brief = this.briefVersions.find(
      (b) => b.id === briefVersionId && b.project_id === projectId
    );
    if (!brief) throw new Error('Brief version not found');
    if (brief.status !== 'draft') {
      throw new Error('Published or approved brief versions are immutable');
    }
    if (brief.concurrency_version !== expectedConcurrencyVersion) {
      throw new Error('Concurrency conflict: brief draft was modified elsewhere');
    }

    const title = patch.title ?? brief.title;
    const contentHash = await computeBriefContentHash({
      title,
      sections: patch.sections,
      checklist: patch.checklist,
    });

    brief.title = title;
    brief.sections = patch.sections;
    brief.checklist = patch.checklist;
    brief.content_hash = contentHash;
    brief.concurrency_version += 1;
    brief.updated_at = nowIso();

    this.logActivity(projectId, user, 'freelancer', 'brief_edited', `Saved draft brief v${brief.version_number}.`);
    return { ...brief };
  }

  async createDraftFromBriefVersion(
    projectId: string,
    sourceVersionId?: string
  ): Promise<BriefVersionRow> {
    const user = this.requireFreelancer(projectId);
    const projectBriefs = this.briefVersions.filter((b) => b.project_id === projectId);
    const source = sourceVersionId
      ? projectBriefs.find((b) => b.id === sourceVersionId)
      : projectBriefs.sort((a, b) => b.version_number - a.version_number)[0];

    const nextVersionNumber =
      projectBriefs.reduce((max, b) => Math.max(max, b.version_number), 0) + 1;

    const sections = source ? structuredClone(source.sections) : [];
    const checklist = source ? structuredClone(source.checklist) : [];
    const title = source?.title ?? 'Project Brief';
    const contentHash = await computeBriefContentHash({ title, sections, checklist });
    const ts = nowIso();

    const draft: BriefVersionRow = {
      id: uuid(),
      project_id: projectId,
      version_number: nextVersionNumber,
      title,
      sections,
      checklist,
      content_hash: contentHash,
      status: 'draft',
      published_by: null,
      published_at: null,
      restored_from_version_id: source?.id ?? null,
      concurrency_version: 1,
      created_at: ts,
      updated_at: ts,
    };
    this.briefVersions.push(draft);
    this.logActivity(
      projectId,
      user,
      'freelancer',
      'brief_draft_created',
      source
        ? `Created draft brief v${nextVersionNumber} from v${source.version_number}.`
        : `Created draft brief v${nextVersionNumber}.`
    );
    return draft;
  }

  async publishBriefVersion(briefVersionId: string): Promise<BriefVersionRow> {
    const brief = this.briefVersions.find((b) => b.id === briefVersionId);
    if (!brief) throw new Error('Brief version not found');
    const user = this.requireFreelancer(brief.project_id);
    if (brief.status !== 'draft') {
      throw new Error('Only draft brief versions can be published');
    }

    for (const other of this.briefVersions) {
      if (other.project_id === brief.project_id && other.status === 'published') {
        other.status = 'superseded';
      }
    }

    const ts = nowIso();
    brief.status = 'published';
    brief.published_by = user.id;
    brief.published_at = ts;
    brief.updated_at = ts;

    const project = this.projects.get(brief.project_id);
    if (project) {
      project.active_brief_version_id = brief.id;
      if (project.status === 'scoping') project.status = 'review';
      project.updated_at = ts;
    }

    this.logActivity(
      brief.project_id,
      user,
      'freelancer',
      'brief_published',
      `Published brief v${brief.version_number}.`
    );
    this.notifyProjectMembers(
      brief.project_id,
      user.id,
      'approval',
      `Brief v${brief.version_number} published`,
      'A new brief version is ready for your review and approval.'
    );

    return { ...brief };
  }

  async submitBriefApproval(
    briefVersionId: string,
    decision: 'approved' | 'changes_requested',
    comment: string,
    expectedContentHash: string
  ): Promise<BriefApprovalRow> {
    const brief = this.briefVersions.find((b) => b.id === briefVersionId);
    if (!brief) throw new Error('Brief version not found');
    const user = this.requireMember(brief.project_id);

    if (brief.status !== 'published' && brief.status !== 'approved') {
      throw new Error('Only published brief versions can be approved or reviewed');
    }
    if (brief.content_hash !== expectedContentHash) {
      throw new Error('Version hash mismatch: brief was updated before approval');
    }

    const ts = nowIso();
    const approval: BriefApprovalRow = {
      id: uuid(),
      project_id: brief.project_id,
      brief_version_id: brief.id,
      approved_by: user.id,
      decision,
      comment,
      version_content_hash: brief.content_hash,
      created_at: ts,
      updated_at: ts,
    };
    this.briefApprovals.push(approval);

    if (decision === 'approved') {
      brief.status = 'approved';
      brief.updated_at = ts;
      const project = this.projects.get(brief.project_id);
      if (project) {
        project.approved_brief_version_id = brief.id;
        project.status = 'approved';
        project.updated_at = ts;
      }
    }

    this.logActivity(
      brief.project_id,
      user,
      user.role,
      decision === 'approved' ? 'brief_approved' : 'brief_changes_requested',
      decision === 'approved'
        ? `Approved brief v${brief.version_number}.`
        : `Requested changes on brief v${brief.version_number}.`
    );
    this.notifyProjectMembers(
      brief.project_id,
      user.id,
      'approval',
      decision === 'approved'
        ? `Brief v${brief.version_number} approved`
        : `Changes requested on brief v${brief.version_number}`,
      comment || `Client submitted ${decision} on v${brief.version_number}.`
    );

    return approval;
  }

  async addComment(
    projectId: string,
    targetType: CommentRow['target_type'],
    targetId: string,
    body: string
  ): Promise<CommentRow> {
    const user = this.requireMember(projectId);
    if (!body.trim()) throw new Error('Comment cannot be empty');
    const ts = nowIso();
    const comment: CommentRow = {
      id: uuid(),
      project_id: projectId,
      target_type: targetType,
      target_id: targetId,
      author_id: user.id,
      body: body.trim(),
      created_at: ts,
      updated_at: ts,
    };
    this.comments.push(comment);
    this.logActivity(projectId, user, user.role, 'comment_added', `Added a comment on ${targetType}.`);
    return comment;
  }

  async createQuestion(
    projectId: string,
    input: { requirementId?: string | null; questionText: string; priority: 1 | 2 | 3; publishNow?: boolean }
  ): Promise<ClarificationQuestionRow> {
    const user = this.requireFreelancer(projectId);
    const ts = nowIso();
    const q: ClarificationQuestionRow = {
      id: uuid(),
      project_id: projectId,
      requirement_id: input.requirementId ?? null,
      question_text: input.questionText.trim(),
      priority: input.priority,
      status: input.publishNow ? 'published' : 'draft',
      created_by: user.id,
      published_at: input.publishNow ? ts : null,
      created_at: ts,
      updated_at: ts,
    };
    this.questions.push(q);
    return q;
  }

  async updateQuestion(
    questionId: string,
    patch: Partial<Pick<ClarificationQuestionRow, 'question_text' | 'priority' | 'status'>>
  ): Promise<ClarificationQuestionRow> {
    const q = this.questions.find((item) => item.id === questionId);
    if (!q) throw new Error('Question not found');
    this.requireFreelancer(q.project_id);
    Object.assign(q, patch, { updated_at: nowIso() });
    return { ...q };
  }

  async publishQuestions(projectId: string, questionIds: string[]): Promise<void> {
    const user = this.requireFreelancer(projectId);
    const ts = nowIso();
    let count = 0;
    for (const q of this.questions) {
      if (q.project_id === projectId && questionIds.includes(q.id) && q.status === 'draft') {
        q.status = 'published';
        q.published_at = ts;
        q.updated_at = ts;
        count += 1;
      }
    }
    if (count > 0) {
      this.logActivity(
        projectId,
        user,
        'freelancer',
        'questions_published',
        `Published ${count} clarification question(s) to client.`
      );
      this.notifyProjectMembers(
        projectId,
        user.id,
        'clarification',
        'New clarification questions',
        `${count} question(s) require your input.`
      );
    }
  }

  async submitClarificationResponse(
    projectId: string,
    questionId: string,
    input: {
      responseText: string;
      explanation?: string;
      isUnknown?: boolean;
      needsClarification?: boolean;
      attachmentIds?: string[];
    }
  ): Promise<ClarificationResponseRow> {
    const user = this.requireMember(projectId);
    const q = this.questions.find((item) => item.id === questionId && item.project_id === projectId);
    if (!q) throw new Error('Clarification question not found');
    if (q.status === 'draft') throw new Error('Cannot respond to an unpublished question');

    const ts = nowIso();
    const response: ClarificationResponseRow = {
      id: uuid(),
      project_id: projectId,
      question_id: questionId,
      responder_id: user.id,
      response_text: input.responseText.trim(),
      explanation: input.explanation?.trim() ?? '',
      is_unknown: Boolean(input.isUnknown),
      needs_clarification: Boolean(input.needsClarification),
      attachment_ids: input.attachmentIds ?? [],
      review_status: 'pending',
      reviewed_by: null,
      review_note: null,
      reviewed_at: null,
      created_at: ts,
      updated_at: ts,
    };
    this.responses.push(response);
    q.status = 'answered';
    q.updated_at = ts;

    this.logActivity(
      projectId,
      user,
      user.role,
      'clarification_responded',
      `Submitted response to: "${q.question_text.slice(0, 60)}"`
    );
    this.notifyProjectMembers(
      projectId,
      user.id,
      'clarification',
      'Client responded to clarification',
      `Response submitted for "${q.question_text.slice(0, 60)}".`
    );
    return response;
  }

  async reviewClarificationResponse(
    responseId: string,
    decision: 'accepted' | 'rejected',
    reviewNote = ''
  ): Promise<ClarificationResponseRow> {
    const resp = this.responses.find((r) => r.id === responseId);
    if (!resp) throw new Error('Clarification response not found');
    const user = this.requireFreelancer(resp.project_id);
    const ts = nowIso();
    resp.review_status = decision;
    resp.reviewed_by = user.id;
    resp.review_note = reviewNote.trim() || null;
    resp.reviewed_at = ts;
    resp.updated_at = ts;

    const q = this.questions.find((item) => item.id === resp.question_id);
    if (q) {
      q.status = decision === 'accepted' ? 'resolved' : 'reopened';
      q.updated_at = ts;

      if (decision === 'accepted' && q.requirement_id) {
        const req = this.requirements.find((r) => r.id === q.requirement_id);
        if (req) {
          const prevStatus = req.status;
          req.status = 'confirmed';
          req.detail = resp.response_text || req.detail;
          req.source = 'reply';
          req.resolution_history = [
            ...req.resolution_history,
            {
              timestamp: ts,
              actor_id: user.id,
              previous_status: prevStatus,
              new_status: 'confirmed',
              note: `Accepted client clarification: ${resp.response_text}`,
            },
          ];
          req.updated_at = ts;
        }
      }
    }

    this.logActivity(
      resp.project_id,
      user,
      'freelancer',
      'clarification_reviewed',
      `${decision === 'accepted' ? 'Accepted' : 'Rejected'} clarification response.`
    );
    return { ...resp };
  }

  async createChangeRequest(
    projectId: string,
    input: {
      relatedRequirementId?: string | null;
      title: string;
      description: string;
      proposedRequirement: string;
      scopeImpact: string;
      deadlineImpact: string;
      budgetImpact: string;
    }
  ): Promise<ChangeRequestRow> {
    const user = this.requireMember(projectId);
    const ts = nowIso();
    const cr: ChangeRequestRow = {
      id: uuid(),
      project_id: projectId,
      originating_user_id: user.id,
      related_requirement_id: input.relatedRequirementId ?? null,
      title: input.title.trim(),
      description: input.description.trim(),
      proposed_requirement: input.proposedRequirement.trim(),
      scope_impact: input.scopeImpact.trim(),
      deadline_impact: input.deadlineImpact.trim(),
      budget_impact: input.budgetImpact.trim(),
      decision: 'pending',
      decided_by: null,
      decision_note: '',
      decided_at: null,
      resulting_brief_version_id: null,
      created_at: ts,
      updated_at: ts,
    };
    this.changeRequests.push(cr);
    this.logActivity(
      projectId,
      user,
      user.role,
      'change_request_created',
      `Submitted scope change request: "${cr.title}".`
    );
    this.notifyProjectMembers(
      projectId,
      user.id,
      'change_request',
      'New scope change request',
      cr.title
    );
    return cr;
  }

  async decideChangeRequest(
    changeRequestId: string,
    decision: Exclude<ChangeRequestDecision, 'pending'>,
    decisionNote: string,
    resultingBriefVersionId?: string | null
  ): Promise<ChangeRequestRow> {
    const cr = this.changeRequests.find((c) => c.id === changeRequestId);
    if (!cr) throw new Error('Change request not found');
    const user = this.requireFreelancer(cr.project_id);
    const ts = nowIso();
    cr.decision = decision;
    cr.decided_by = user.id;
    cr.decision_note = decisionNote.trim();
    cr.decided_at = ts;
    cr.resulting_brief_version_id = resultingBriefVersionId ?? null;
    cr.updated_at = ts;

    this.logActivity(
      cr.project_id,
      user,
      'freelancer',
      'change_request_decided',
      `${decision === 'approved' ? 'Approved' : 'Rejected'} change request "${cr.title}".`
    );
    this.notifyProjectMembers(
      cr.project_id,
      user.id,
      'change_request',
      `Change request ${decision}`,
      `"${cr.title}" was ${decision}.`
    );
    return { ...cr };
  }

  async createMilestone(
    projectId: string,
    input: {
      title: string;
      description?: string;
      startDate?: string | null;
      dueDate?: string | null;
      responsibleUserId?: string | null;
    }
  ): Promise<MilestoneRow> {
    const user = this.requireFreelancer(projectId);
    const ts = nowIso();
    const milestone: MilestoneRow = {
      id: uuid(),
      project_id: projectId,
      title: input.title.trim(),
      description: input.description?.trim() ?? '',
      start_date: input.startDate ?? null,
      due_date: input.dueDate ?? null,
      status: 'planned',
      responsible_user_id: input.responsibleUserId ?? user.id,
      completed_at: null,
      created_at: ts,
      updated_at: ts,
    };
    this.milestones.push(milestone);
    this.logActivity(projectId, user, 'freelancer', 'milestone_created', `Created milestone "${milestone.title}".`);
    return milestone;
  }

  async updateMilestone(
    milestoneId: string,
    patch: Partial<
      Pick<MilestoneRow, 'title' | 'description' | 'start_date' | 'due_date' | 'status' | 'responsible_user_id'>
    >
  ): Promise<MilestoneRow> {
    const m = this.milestones.find((item) => item.id === milestoneId);
    if (!m) throw new Error('Milestone not found');
    const user = this.requireFreelancer(m.project_id);
    const ts = nowIso();
    Object.assign(m, patch, {
      completed_at: patch.status === 'completed' ? ts : m.completed_at,
      updated_at: ts,
    });
    if (patch.status) {
      this.logActivity(m.project_id, user, 'freelancer', 'milestone_updated', `Milestone "${m.title}" -> ${patch.status}.`);
    }
    return { ...m };
  }

  async createDeliverable(
    projectId: string,
    input: {
      milestoneId?: string | null;
      name: string;
      description?: string;
      ownerId?: string | null;
      priority?: 1 | 2 | 3;
      dueDate?: string | null;
      acceptanceCriteria?: string;
    }
  ): Promise<DeliverableRow> {
    const user = this.requireFreelancer(projectId);
    const ts = nowIso();
    const d: DeliverableRow = {
      id: uuid(),
      project_id: projectId,
      milestone_id: input.milestoneId ?? null,
      name: input.name.trim(),
      description: input.description?.trim() ?? '',
      owner_id: input.ownerId ?? user.id,
      priority: input.priority ?? 2,
      due_date: input.dueDate ?? null,
      status: 'not_started',
      acceptance_criteria: input.acceptanceCriteria?.trim() ?? '',
      submission_note: '',
      submitted_at: null,
      reviewed_by: null,
      review_note: '',
      reviewed_at: null,
      concurrency_version: 1,
      created_at: ts,
      updated_at: ts,
    };
    this.deliverables.push(d);
    this.logActivity(projectId, user, 'freelancer', 'deliverable_created', `Created deliverable "${d.name}".`);
    return d;
  }

  async updateDeliverableStatus(
    deliverableId: string,
    status: DeliverableStatus,
    options?: {
      submissionNote?: string;
      reviewNote?: string;
      expectedConcurrencyVersion?: number;
    }
  ): Promise<DeliverableRow> {
    const d = this.deliverables.find((item) => item.id === deliverableId);
    if (!d) throw new Error('Deliverable not found');
    const user = this.requireMember(d.project_id);

    if (
      options?.expectedConcurrencyVersion !== undefined &&
      d.concurrency_version !== options.expectedConcurrencyVersion
    ) {
      throw new Error('Concurrency conflict: deliverable was updated elsewhere');
    }

    const ts = nowIso();
    d.status = status;
    d.concurrency_version += 1;
    d.updated_at = ts;

    if (status === 'submitted') {
      d.submission_note = options?.submissionNote?.trim() ?? d.submission_note;
      d.submitted_at = ts;
    }
    if (status === 'accepted' || status === 'changes_requested' || status === 'under_review') {
      d.reviewed_by = user.id;
      d.review_note = options?.reviewNote?.trim() ?? d.review_note;
      d.reviewed_at = ts;
    }

    this.logActivity(
      d.project_id,
      user,
      user.role,
      `deliverable_${status}`,
      `Deliverable "${d.name}" marked as ${status.replace('_', ' ')}.`
    );
    this.notifyProjectMembers(
      d.project_id,
      user.id,
      'deliverable',
      `Deliverable ${status.replace('_', ' ')}`,
      `"${d.name}" is now ${status.replace('_', ' ')}.`
    );
    return { ...d };
  }

  async createTicket(
    projectId: string,
    input: { kind: TicketKind; subject: string; message: string; clientVisible?: boolean }
  ): Promise<SupportTicketRow> {
    const user = this.requireMember(projectId);
    const ts = nowIso();
    this.ticketCounter += 1;
    const ticket: SupportTicketRow = {
      id: uuid(),
      project_id: projectId,
      ticket_ref: `BRF-${this.ticketCounter}`,
      kind: input.kind,
      subject: input.subject.trim(),
      message: input.message.trim(),
      status: 'open',
      assigned_to: null,
      created_by: user.id,
      client_visible: input.clientVisible ?? true,
      resolution_note: '',
      status_history: [{ status: 'open', changed_by: user.id, changed_at: ts }],
      created_at: ts,
      updated_at: ts,
    };
    this.tickets.push(ticket);
    this.logActivity(
      projectId,
      user,
      user.role,
      'ticket_created',
      `Opened ticket ${ticket.ticket_ref}: "${ticket.subject}".`
    );
    this.notifyProjectMembers(
      projectId,
      user.id,
      'ticket',
      `New ticket ${ticket.ticket_ref}`,
      ticket.subject
    );
    return ticket;
  }

  async updateTicket(
    ticketId: string,
    patch: {
      status?: TicketStatus;
      assignedTo?: string | null;
      resolutionNote?: string;
      clientVisible?: boolean;
    }
  ): Promise<SupportTicketRow> {
    const ticket = this.tickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error('Ticket not found');
    const user = this.requireFreelancer(ticket.project_id);
    const ts = nowIso();

    if (patch.status && patch.status !== ticket.status) {
      ticket.status_history = [
        ...ticket.status_history,
        {
          status: patch.status,
          changed_by: user.id,
          changed_at: ts,
          note: patch.resolutionNote,
        },
      ];
      ticket.status = patch.status;
    }
    if (patch.assignedTo !== undefined) ticket.assigned_to = patch.assignedTo;
    if (patch.resolutionNote !== undefined) ticket.resolution_note = patch.resolutionNote;
    if (patch.clientVisible !== undefined) ticket.client_visible = patch.clientVisible;
    ticket.updated_at = ts;

    this.logActivity(
      ticket.project_id,
      user,
      'freelancer',
      'ticket_updated',
      `Updated ticket ${ticket.ticket_ref} to ${ticket.status}.`
    );
    return { ...ticket };
  }

  async listNotifications(): Promise<NotificationRow[]> {
    const user = this.requireUser();
    return this.notifications
      .filter((n) => n.user_id === user.id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async markNotificationRead(notificationId: string): Promise<void> {
    const user = this.requireUser();
    const n = this.notifications.find((item) => item.id === notificationId && item.user_id === user.id);
    if (n) {
      n.read_at = nowIso();
      n.updated_at = nowIso();
    }
  }

  async markAllNotificationsRead(): Promise<void> {
    const user = this.requireUser();
    const ts = nowIso();
    for (const n of this.notifications) {
      if (n.user_id === user.id && !n.read_at) {
        n.read_at = ts;
        n.updated_at = ts;
      }
    }
  }

  async uploadAttachment(
    projectId: string,
    targetType: AttachmentRow['target_type'],
    targetId: string,
    file: File
  ): Promise<AttachmentRow> {
    const user = this.requireMember(projectId);
    const ts = nowIso();
    const att: AttachmentRow = {
      id: uuid(),
      project_id: projectId,
      uploaded_by: user.id,
      target_type: targetType,
      target_id: targetId,
      file_name: file.name,
      mime_type: file.type || 'application/octet-stream',
      size_bytes: file.size || 1,
      storage_path: `${projectId}/${targetId}/${file.name}`,
      created_at: ts,
      updated_at: ts,
    };
    this.attachments.push(att);
    return att;
  }

  async getAttachmentUrl(storagePath: string): Promise<string> {
    return `#sandbox-attachment/${encodeURIComponent(storagePath)}`;
  }
}
