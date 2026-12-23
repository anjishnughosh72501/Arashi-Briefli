import { computeBriefContentHash, generateSecureToken, sha256Hex } from '../lib/crypto';
import { getSupabaseClient } from '../lib/supabase';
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

function assertNoError<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) {
    throw new Error(result.error.message);
  }
  return result.data;
}

export class SupabaseWorkspaceBackend implements WorkspaceBackend {
  readonly mode = 'supabase' as const;

  private get client() {
    return getSupabaseClient();
  }

  private async requireUser(): Promise<ProfileRow> {
    const profile = await this.getCurrentUser();
    if (!profile) throw new Error('Authentication required');
    return profile;
  }

  async getCurrentUser(): Promise<ProfileRow | null> {
    const {
      data: { user },
      error,
    } = await this.client.auth.getUser();
    if (error || !user) return null;

    const { data: profile, error: profError } = await this.client
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (profError) throw new Error(profError.message);
    return (profile as ProfileRow | null) ?? null;
  }

  async register(input: RegisterInput): Promise<AuthSession> {
    const { data, error } = await this.client.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        data: {
          full_name: input.fullName.trim(),
          role: input.role,
          company: input.company?.trim() ?? '',
        },
      },
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Registration did not return a user');

    const profile = await this.getCurrentUser();
    if (profile) return { user: profile };

    const ts = new Date().toISOString();
    return {
      user: {
        id: data.user.id,
        email: input.email.trim().toLowerCase(),
        full_name: input.fullName.trim(),
        role: input.role,
        company: input.company?.trim() ?? '',
        avatar_url: null,
        created_at: ts,
        updated_at: ts,
      },
    };
  }

  async login(input: LoginInput): Promise<AuthSession> {
    const { error } = await this.client.auth.signInWithPassword({
      email: input.email.trim(),
      password: input.password,
    });
    if (error) throw new Error(error.message);
    const profile = await this.requireUser();
    return { user: profile };
  }

  async logout(): Promise<void> {
    const { error } = await this.client.auth.signOut();
    if (error) throw new Error(error.message);
  }

  async requestPasswordReset(email: string): Promise<void> {
    const redirectTo =
      typeof window !== 'undefined' ? `${window.location.origin}/auth/reset` : undefined;
    const { error } = await this.client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo,
    });
    if (error) throw new Error(error.message);
  }

  async updateProfile(patch: Partial<Pick<ProfileRow, 'full_name' | 'company'>>): Promise<ProfileRow> {
    const user = await this.requireUser();
    const data = assertNoError(
      await this.client
        .from('profiles')
        .update(patch)
        .eq('id', user.id)
        .select('*')
        .single()
    );
    return data as ProfileRow;
  }

  async listProjects(): Promise<ProjectRow[]> {
    const data = assertNoError(
      await this.client.from('projects').select('*').order('updated_at', { ascending: false })
    );
    return (data ?? []) as ProjectRow[];
  }

  async createProject(input: CreateProjectInput): Promise<ProjectRow> {
    const data = assertNoError(
      await this.client.rpc('create_project_with_member', {
        p_name: input.name.trim(),
        p_client_name: input.clientName?.trim() ?? '',
        p_domain: input.domain?.trim() || 'general',
      })
    );
    return data as ProjectRow;
  }

  async updateProject(
    projectId: string,
    patch: Partial<Pick<ProjectRow, 'name' | 'client_name' | 'domain' | 'status'>>,
    expectedConcurrencyVersion?: number
  ): Promise<ProjectRow> {
    let query = this.client
      .from('projects')
      .update({
        ...patch,
        ...(expectedConcurrencyVersion !== undefined
          ? { concurrency_version: expectedConcurrencyVersion + 1 }
          : {}),
      })
      .eq('id', projectId);

    if (expectedConcurrencyVersion !== undefined) {
      query = query.eq('concurrency_version', expectedConcurrencyVersion);
    }

    const data = assertNoError(await query.select('*').maybeSingle());
    if (!data) {
      throw new Error('Concurrency conflict or project not found');
    }
    return data as ProjectRow;
  }

  async deleteProject(projectId: string): Promise<void> {
    const { error } = await this.client.from('projects').delete().eq('id', projectId);
    if (error) throw new Error(error.message);
  }

  async getProjectBundle(projectId: string): Promise<ProjectWorkspaceBundle> {
    const [
      projectRes,
      membersRes,
      invitationsRes,
      docsRes,
      runsRes,
      reqsRes,
      evRes,
      qRes,
      respRes,
      briefsRes,
      approvalsRes,
      commentsRes,
      milestonesRes,
      delivRes,
      crRes,
      ticketsRes,
      activityRes,
      attRes,
    ] = await Promise.all([
      this.client.from('projects').select('*').eq('id', projectId).single(),
      this.client.from('project_members').select('*, profile:profiles(*)').eq('project_id', projectId),
      this.client.from('invitations').select('*').eq('project_id', projectId).order('created_at', { ascending: false }),
      this.client.from('source_documents').select('*').eq('project_id', projectId).order('created_at', { ascending: false }),
      this.client.from('analysis_runs').select('*').eq('project_id', projectId).order('created_at', { ascending: false }),
      this.client.from('requirements').select('*').eq('project_id', projectId).order('created_at', { ascending: true }),
      this.client.from('evidence').select('*').eq('project_id', projectId),
      this.client.from('clarification_questions').select('*').eq('project_id', projectId).order('priority', { ascending: true }),
      this.client.from('clarification_responses').select('*').eq('project_id', projectId).order('created_at', { ascending: true }),
      this.client.from('brief_versions').select('*').eq('project_id', projectId).order('version_number', { ascending: false }),
      this.client.from('brief_approvals').select('*').eq('project_id', projectId).order('created_at', { ascending: false }),
      this.client.from('comments').select('*').eq('project_id', projectId).order('created_at', { ascending: true }),
      this.client.from('milestones').select('*').eq('project_id', projectId).order('due_date', { ascending: true }),
      this.client.from('deliverables').select('*').eq('project_id', projectId).order('created_at', { ascending: true }),
      this.client.from('change_requests').select('*').eq('project_id', projectId).order('created_at', { ascending: false }),
      this.client.from('support_tickets').select('*').eq('project_id', projectId).order('created_at', { ascending: false }),
      this.client.from('activity_events').select('*').eq('project_id', projectId).order('created_at', { ascending: false }),
      this.client.from('attachments').select('*').eq('project_id', projectId).order('created_at', { ascending: false }),
    ]);

    return {
      project: assertNoError(projectRes) as ProjectRow,
      members: (assertNoError(membersRes) ?? []) as Array<ProjectMemberRow & { profile?: ProfileRow }>,
      invitations: (assertNoError(invitationsRes) ?? []) as InvitationRow[],
      sourceDocuments: (assertNoError(docsRes) ?? []) as SourceDocumentRow[],
      analysisRuns: (assertNoError(runsRes) ?? []) as AnalysisRunRow[],
      requirements: (assertNoError(reqsRes) ?? []) as RequirementRow[],
      evidence: (assertNoError(evRes) ?? []) as EvidenceRow[],
      questions: (assertNoError(qRes) ?? []) as ClarificationQuestionRow[],
      responses: (assertNoError(respRes) ?? []) as ClarificationResponseRow[],
      briefVersions: (assertNoError(briefsRes) ?? []) as BriefVersionRow[],
      briefApprovals: (assertNoError(approvalsRes) ?? []) as BriefApprovalRow[],
      comments: (assertNoError(commentsRes) ?? []) as CommentRow[],
      milestones: (assertNoError(milestonesRes) ?? []) as MilestoneRow[],
      deliverables: (assertNoError(delivRes) ?? []) as DeliverableRow[],
      changeRequests: (assertNoError(crRes) ?? []) as ChangeRequestRow[],
      tickets: (assertNoError(ticketsRes) ?? []) as SupportTicketRow[],
      activityEvents: (assertNoError(activityRes) ?? []) as ActivityEventRow[],
      attachments: (assertNoError(attRes) ?? []) as AttachmentRow[],
    };
  }

  async createInvitation(
    projectId: string,
    email: string,
    role: UserRole = 'client',
    expiresInHours = 72
  ): Promise<CreateInvitationResult> {
    const user = await this.requireUser();
    const rawToken = generateSecureToken(24);
    const tokenHash = await sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + expiresInHours * 3_600_000).toISOString();

    const invitation = assertNoError(
      await this.client
        .from('invitations')
        .insert({
          project_id: projectId,
          invited_by: user.id,
          email: email.trim().toLowerCase(),
          role,
          token_hash: tokenHash,
          expires_at: expiresAt,
        })
        .select('*')
        .single()
    ) as InvitationRow;

    await this.client.from('activity_events').insert({
      project_id: projectId,
      actor_id: user.id,
      actor_role: 'freelancer',
      event_type: 'invitation_created',
      summary: `Created ${role} invitation for ${invitation.email}.`,
    });

    return { invitation, rawToken };
  }

  async acceptInvitation(rawToken: string): Promise<string> {
    const tokenHash = await sha256Hex(rawToken.trim());
    const projectId = assertNoError(
      await this.client.rpc('accept_invitation', { p_token_hash: tokenHash })
    );
    return projectId as string;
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
    const user = await this.requireUser();
    const contentHash = await sha256Hex(requestText);
    const sourceDocument = assertNoError(
      await this.client
        .from('source_documents')
        .insert({
          project_id: projectId,
          doc_type: 'request',
          title: 'Client Request',
          content: requestText,
          content_hash: contentHash,
          created_by: user.id,
        })
        .select('*')
        .single()
    ) as SourceDocumentRow;

    const analysisRun = assertNoError(
      await this.client
        .from('analysis_runs')
        .insert({
          project_id: projectId,
          source_document_id: sourceDocument.id,
          engine_version: options?.engineVersion ?? '2.0.0',
          ai_assisted: Boolean(options?.aiAssist),
          summary: options?.precomputed?.summary ?? {},
          created_by: user.id,
        })
        .select('*')
        .single()
    ) as AnalysisRunRow;

    let createdRequirements: RequirementRow[] = [];
    const createdEvidence: EvidenceRow[] = [];
    let createdQuestions: ClarificationQuestionRow[] = [];

    const pre = options?.precomputed;
    if (pre) {
      await this.client.from('requirements').delete().eq('project_id', projectId);
      await this.client.from('clarification_questions').delete().eq('project_id', projectId);

      if (pre.items.length > 0) {
        createdRequirements = (assertNoError(
          await this.client
            .from('requirements')
            .insert(
              pre.items.map((item) => ({
                ...item,
                project_id: projectId,
                analysis_run_id: analysisRun.id,
              }))
            )
            .select('*')
        ) ?? []) as RequirementRow[];

        const evInserts = createdRequirements
          .map((req, idx) => {
            const ev = pre.evidenceByItemIndex[idx];
            if (!ev) return null;
            return {
              project_id: projectId,
              requirement_id: req.id,
              source_document_id: sourceDocument.id,
              doc_kind: ev.doc_kind,
              start_offset: ev.start_offset,
              end_offset: ev.end_offset,
              quote_text: ev.quote_text,
              verified: ev.verified,
            };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null);

        if (evInserts.length > 0) {
          const evRows = assertNoError(
            await this.client.from('evidence').insert(evInserts).select('*')
          );
          createdEvidence.push(...((evRows ?? []) as EvidenceRow[]));
        }

        if (pre.questions.length > 0) {
          createdQuestions = (assertNoError(
            await this.client
              .from('clarification_questions')
              .insert(
                pre.questions.map((q) => ({
                  project_id: projectId,
                  requirement_id: createdRequirements[q.itemIndex]?.id ?? null,
                  question_text: q.question_text,
                  priority: q.priority,
                  status: 'draft',
                  created_by: user.id,
                }))
              )
              .select('*')
          ) ?? []) as ClarificationQuestionRow[];
        }
      }
    }

    const existingBriefs = (assertNoError(
      await this.client
        .from('brief_versions')
        .select('version_number')
        .eq('project_id', projectId)
    ) ?? []) as Array<{ version_number: number }>;

    const nextVersionNumber =
      existingBriefs.reduce((max, b) => Math.max(max, b.version_number), 0) + 1;

    const sections = pre?.briefSections ?? [];
    const checklist = pre?.briefChecklist ?? [];
    const briefHash = await computeBriefContentHash({
      title: 'Project Brief',
      sections,
      checklist,
    });

    const draftBrief = assertNoError(
      await this.client
        .from('brief_versions')
        .insert({
          project_id: projectId,
          version_number: nextVersionNumber,
          title: 'Project Brief',
          sections,
          checklist,
          content_hash: briefHash,
          status: 'draft',
        })
        .select('*')
        .single()
    ) as BriefVersionRow;

    await this.client.from('activity_events').insert({
      project_id: projectId,
      actor_id: user.id,
      actor_role: 'freelancer',
      event_type: 'analysis_run',
      summary: `Ran request analysis (${createdRequirements.length} items extracted) and generated brief v${nextVersionNumber} draft.`,
    });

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
    const user = await this.requireUser();
    const title = patch.title ?? 'Project Brief';
    const contentHash = await computeBriefContentHash({
      title,
      sections: patch.sections,
      checklist: patch.checklist,
    });

    const data = assertNoError(
      await this.client
        .from('brief_versions')
        .update({
          title,
          sections: patch.sections,
          checklist: patch.checklist,
          content_hash: contentHash,
          concurrency_version: expectedConcurrencyVersion + 1,
        })
        .eq('id', briefVersionId)
        .eq('project_id', projectId)
        .eq('status', 'draft')
        .eq('concurrency_version', expectedConcurrencyVersion)
        .select('*')
        .maybeSingle()
    );

    if (!data) {
      throw new Error('Concurrency conflict or brief version is not an editable draft');
    }

    const updated = data as BriefVersionRow;
    await this.client.from('activity_events').insert({
      project_id: projectId,
      actor_id: user.id,
      actor_role: 'freelancer',
      event_type: 'brief_edited',
      summary: `Saved draft brief v${updated.version_number}.`,
    });

    return updated;
  }

  async createDraftFromBriefVersion(
    projectId: string,
    sourceVersionId?: string
  ): Promise<BriefVersionRow> {
    const user = await this.requireUser();
    const existing = (assertNoError(
      await this.client
        .from('brief_versions')
        .select('*')
        .eq('project_id', projectId)
        .order('version_number', { ascending: false })
    ) ?? []) as BriefVersionRow[];

    const source = sourceVersionId
      ? existing.find((b) => b.id === sourceVersionId)
      : existing[0];

    const nextVersionNumber =
      existing.reduce((max, b) => Math.max(max, b.version_number), 0) + 1;

    const sections = source ? source.sections : [];
    const checklist = source ? source.checklist : [];
    const title = source?.title ?? 'Project Brief';
    const contentHash = await computeBriefContentHash({ title, sections, checklist });

    const draft = assertNoError(
      await this.client
        .from('brief_versions')
        .insert({
          project_id: projectId,
          version_number: nextVersionNumber,
          title,
          sections,
          checklist,
          content_hash: contentHash,
          status: 'draft',
          restored_from_version_id: source?.id ?? null,
        })
        .select('*')
        .single()
    ) as BriefVersionRow;

    await this.client.from('activity_events').insert({
      project_id: projectId,
      actor_id: user.id,
      actor_role: 'freelancer',
      event_type: 'brief_draft_created',
      summary: source
        ? `Created draft brief v${nextVersionNumber} from v${source.version_number}.`
        : `Created draft brief v${nextVersionNumber}.`,
    });

    return draft;
  }

  async publishBriefVersion(briefVersionId: string): Promise<BriefVersionRow> {
    const data = assertNoError(
      await this.client.rpc('publish_brief_version', { p_brief_version_id: briefVersionId })
    );
    return data as BriefVersionRow;
  }

  async submitBriefApproval(
    briefVersionId: string,
    decision: 'approved' | 'changes_requested',
    comment: string,
    expectedContentHash: string
  ): Promise<BriefApprovalRow> {
    const data = assertNoError(
      await this.client.rpc('approve_brief_version', {
        p_brief_version_id: briefVersionId,
        p_decision: decision,
        p_comment: comment,
        p_expected_hash: expectedContentHash,
      })
    );
    return data as BriefApprovalRow;
  }

  async addComment(
    projectId: string,
    targetType: CommentRow['target_type'],
    targetId: string,
    body: string
  ): Promise<CommentRow> {
    const user = await this.requireUser();
    const comment = assertNoError(
      await this.client
        .from('comments')
        .insert({
          project_id: projectId,
          target_type: targetType,
          target_id: targetId,
          author_id: user.id,
          body: body.trim(),
        })
        .select('*')
        .single()
    ) as CommentRow;

    await this.client.from('activity_events').insert({
      project_id: projectId,
      actor_id: user.id,
      actor_role: user.role,
      event_type: 'comment_added',
      summary: `Added a comment on ${targetType}.`,
    });

    return comment;
  }

  async createQuestion(
    projectId: string,
    input: { requirementId?: string | null; questionText: string; priority: 1 | 2 | 3; publishNow?: boolean }
  ): Promise<ClarificationQuestionRow> {
    const user = await this.requireUser();
    return assertNoError(
      await this.client
        .from('clarification_questions')
        .insert({
          project_id: projectId,
          requirement_id: input.requirementId ?? null,
          question_text: input.questionText.trim(),
          priority: input.priority,
          status: input.publishNow ? 'published' : 'draft',
          created_by: user.id,
          published_at: input.publishNow ? new Date().toISOString() : null,
        })
        .select('*')
        .single()
    ) as ClarificationQuestionRow;
  }

  async updateQuestion(
    questionId: string,
    patch: Partial<Pick<ClarificationQuestionRow, 'question_text' | 'priority' | 'status'>>
  ): Promise<ClarificationQuestionRow> {
    return assertNoError(
      await this.client
        .from('clarification_questions')
        .update(patch)
        .eq('id', questionId)
        .select('*')
        .single()
    ) as ClarificationQuestionRow;
  }

  async publishQuestions(projectId: string, questionIds: string[]): Promise<void> {
    if (questionIds.length === 0) return;
    const user = await this.requireUser();
    const { error } = await this.client
      .from('clarification_questions')
      .update({ status: 'published', published_at: new Date().toISOString() })
      .eq('project_id', projectId)
      .in('id', questionIds);
    if (error) throw new Error(error.message);

    await this.client.from('activity_events').insert({
      project_id: projectId,
      actor_id: user.id,
      actor_role: 'freelancer',
      event_type: 'questions_published',
      summary: `Published ${questionIds.length} clarification question(s) to client.`,
    });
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
    const user = await this.requireUser();
    const resp = assertNoError(
      await this.client
        .from('clarification_responses')
        .insert({
          project_id: projectId,
          question_id: questionId,
          responder_id: user.id,
          response_text: input.responseText.trim(),
          explanation: input.explanation?.trim() ?? '',
          is_unknown: Boolean(input.isUnknown),
          needs_clarification: Boolean(input.needsClarification),
          attachment_ids: input.attachmentIds ?? [],
        })
        .select('*')
        .single()
    ) as ClarificationResponseRow;

    await this.client
      .from('clarification_questions')
      .update({ status: 'answered' })
      .eq('id', questionId);

    await this.client.from('activity_events').insert({
      project_id: projectId,
      actor_id: user.id,
      actor_role: user.role,
      event_type: 'clarification_responded',
      summary: 'Submitted response to clarification question.',
    });

    return resp;
  }

  async reviewClarificationResponse(
    responseId: string,
    decision: 'accepted' | 'rejected',
    reviewNote = ''
  ): Promise<ClarificationResponseRow> {
    const user = await this.requireUser();
    const ts = new Date().toISOString();
    const resp = assertNoError(
      await this.client
        .from('clarification_responses')
        .update({
          review_status: decision,
          reviewed_by: user.id,
          review_note: reviewNote.trim() || null,
          reviewed_at: ts,
        })
        .eq('id', responseId)
        .select('*')
        .single()
    ) as ClarificationResponseRow;

    const { data: qData } = await this.client
      .from('clarification_questions')
      .update({ status: decision === 'accepted' ? 'resolved' : 'reopened' })
      .eq('id', resp.question_id)
      .select('*')
      .maybeSingle();

    const q = qData as ClarificationQuestionRow | null;
    if (decision === 'accepted' && q?.requirement_id) {
      const { data: reqData } = await this.client
        .from('requirements')
        .select('*')
        .eq('id', q.requirement_id)
        .maybeSingle();
      const req = reqData as RequirementRow | null;
      if (req) {
        await this.client
          .from('requirements')
          .update({
            status: 'confirmed',
            detail: resp.response_text || req.detail,
            source: 'reply',
            resolution_history: [
              ...(req.resolution_history ?? []),
              {
                timestamp: ts,
                actor_id: user.id,
                previous_status: req.status,
                new_status: 'confirmed',
                note: `Accepted client clarification: ${resp.response_text}`,
              },
            ],
          })
          .eq('id', req.id);
      }
    }

    await this.client.from('activity_events').insert({
      project_id: resp.project_id,
      actor_id: user.id,
      actor_role: 'freelancer',
      event_type: 'clarification_reviewed',
      summary: `${decision === 'accepted' ? 'Accepted' : 'Rejected'} clarification response.`,
    });

    return resp;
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
    const user = await this.requireUser();
    const cr = assertNoError(
      await this.client
        .from('change_requests')
        .insert({
          project_id: projectId,
          originating_user_id: user.id,
          related_requirement_id: input.relatedRequirementId ?? null,
          title: input.title.trim(),
          description: input.description.trim(),
          proposed_requirement: input.proposedRequirement.trim(),
          scope_impact: input.scopeImpact.trim(),
          deadline_impact: input.deadlineImpact.trim(),
          budget_impact: input.budgetImpact.trim(),
        })
        .select('*')
        .single()
    ) as ChangeRequestRow;

    await this.client.from('activity_events').insert({
      project_id: projectId,
      actor_id: user.id,
      actor_role: user.role,
      event_type: 'change_request_created',
      summary: `Submitted scope change request: "${cr.title}".`,
    });

    return cr;
  }

  async decideChangeRequest(
    changeRequestId: string,
    decision: Exclude<ChangeRequestDecision, 'pending'>,
    decisionNote: string,
    resultingBriefVersionId?: string | null
  ): Promise<ChangeRequestRow> {
    const user = await this.requireUser();
    const cr = assertNoError(
      await this.client
        .from('change_requests')
        .update({
          decision,
          decided_by: user.id,
          decision_note: decisionNote.trim(),
          decided_at: new Date().toISOString(),
          resulting_brief_version_id: resultingBriefVersionId ?? null,
        })
        .eq('id', changeRequestId)
        .select('*')
        .single()
    ) as ChangeRequestRow;

    await this.client.from('activity_events').insert({
      project_id: cr.project_id,
      actor_id: user.id,
      actor_role: 'freelancer',
      event_type: 'change_request_decided',
      summary: `${decision === 'approved' ? 'Approved' : 'Rejected'} change request "${cr.title}".`,
    });

    return cr;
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
    const user = await this.requireUser();
    const milestone = assertNoError(
      await this.client
        .from('milestones')
        .insert({
          project_id: projectId,
          title: input.title.trim(),
          description: input.description?.trim() ?? '',
          start_date: input.startDate ?? null,
          due_date: input.dueDate ?? null,
          responsible_user_id: input.responsibleUserId ?? user.id,
        })
        .select('*')
        .single()
    ) as MilestoneRow;

    await this.client.from('activity_events').insert({
      project_id: projectId,
      actor_id: user.id,
      actor_role: 'freelancer',
      event_type: 'milestone_created',
      summary: `Created milestone "${milestone.title}".`,
    });

    return milestone;
  }

  async updateMilestone(
    milestoneId: string,
    patch: Partial<
      Pick<MilestoneRow, 'title' | 'description' | 'start_date' | 'due_date' | 'status' | 'responsible_user_id'>
    >
  ): Promise<MilestoneRow> {
    const user = await this.requireUser();
    const milestone = assertNoError(
      await this.client
        .from('milestones')
        .update({
          ...patch,
          ...(patch.status === 'completed' ? { completed_at: new Date().toISOString() } : {}),
        })
        .eq('id', milestoneId)
        .select('*')
        .single()
    ) as MilestoneRow;

    if (patch.status) {
      await this.client.from('activity_events').insert({
        project_id: milestone.project_id,
        actor_id: user.id,
        actor_role: 'freelancer',
        event_type: 'milestone_updated',
        summary: `Milestone "${milestone.title}" -> ${patch.status}.`,
      });
    }

    return milestone;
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
    const user = await this.requireUser();
    const d = assertNoError(
      await this.client
        .from('deliverables')
        .insert({
          project_id: projectId,
          milestone_id: input.milestoneId ?? null,
          name: input.name.trim(),
          description: input.description?.trim() ?? '',
          owner_id: input.ownerId ?? user.id,
          priority: input.priority ?? 2,
          due_date: input.dueDate ?? null,
          acceptance_criteria: input.acceptanceCriteria?.trim() ?? '',
        })
        .select('*')
        .single()
    ) as DeliverableRow;

    await this.client.from('activity_events').insert({
      project_id: projectId,
      actor_id: user.id,
      actor_role: 'freelancer',
      event_type: 'deliverable_created',
      summary: `Created deliverable "${d.name}".`,
    });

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
    const user = await this.requireUser();
    const ts = new Date().toISOString();
    const updatePayload: Record<string, unknown> = { status };
    if (status === 'submitted') {
      updatePayload.submission_note = options?.submissionNote?.trim() ?? '';
      updatePayload.submitted_at = ts;
    }
    if (status === 'accepted' || status === 'changes_requested' || status === 'under_review') {
      updatePayload.reviewed_by = user.id;
      updatePayload.review_note = options?.reviewNote?.trim() ?? '';
      updatePayload.reviewed_at = ts;
    }
    if (options?.expectedConcurrencyVersion !== undefined) {
      updatePayload.concurrency_version = options.expectedConcurrencyVersion + 1;
    }

    let query = this.client.from('deliverables').update(updatePayload).eq('id', deliverableId);
    if (options?.expectedConcurrencyVersion !== undefined) {
      query = query.eq('concurrency_version', options.expectedConcurrencyVersion);
    }

    const d = assertNoError(await query.select('*').maybeSingle()) as DeliverableRow | null;
    if (!d) throw new Error('Concurrency conflict or deliverable not found');

    await this.client.from('activity_events').insert({
      project_id: d.project_id,
      actor_id: user.id,
      actor_role: user.role,
      event_type: `deliverable_${status}`,
      summary: `Deliverable "${d.name}" marked as ${status.replace('_', ' ')}.`,
    });

    return d;
  }

  async createTicket(
    projectId: string,
    input: { kind: TicketKind; subject: string; message: string; clientVisible?: boolean }
  ): Promise<SupportTicketRow> {
    const user = await this.requireUser();
    const ts = new Date().toISOString();
    const ref = `BRF-${Date.now().toString(36).toUpperCase().slice(-5)}`;
    const ticket = assertNoError(
      await this.client
        .from('support_tickets')
        .insert({
          project_id: projectId,
          ticket_ref: ref,
          kind: input.kind,
          subject: input.subject.trim(),
          message: input.message.trim(),
          created_by: user.id,
          client_visible: input.clientVisible ?? true,
          status_history: [{ status: 'open', changed_by: user.id, changed_at: ts }],
        })
        .select('*')
        .single()
    ) as SupportTicketRow;

    await this.client.from('activity_events').insert({
      project_id: projectId,
      actor_id: user.id,
      actor_role: user.role,
      event_type: 'ticket_created',
      summary: `Opened ticket ${ticket.ticket_ref}: "${ticket.subject}".`,
    });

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
    const user = await this.requireUser();
    const current = assertNoError(
      await this.client.from('support_tickets').select('*').eq('id', ticketId).single()
    ) as SupportTicketRow;

    const ts = new Date().toISOString();
    const history =
      patch.status && patch.status !== current.status
        ? [
            ...(current.status_history ?? []),
            {
              status: patch.status,
              changed_by: user.id,
              changed_at: ts,
              note: patch.resolutionNote,
            },
          ]
        : current.status_history;

    const updated = assertNoError(
      await this.client
        .from('support_tickets')
        .update({
          ...(patch.status ? { status: patch.status } : {}),
          ...(patch.assignedTo !== undefined ? { assigned_to: patch.assignedTo } : {}),
          ...(patch.resolutionNote !== undefined ? { resolution_note: patch.resolutionNote } : {}),
          ...(patch.clientVisible !== undefined ? { client_visible: patch.clientVisible } : {}),
          status_history: history,
        })
        .eq('id', ticketId)
        .select('*')
        .single()
    ) as SupportTicketRow;

    await this.client.from('activity_events').insert({
      project_id: updated.project_id,
      actor_id: user.id,
      actor_role: 'freelancer',
      event_type: 'ticket_updated',
      summary: `Updated ticket ${updated.ticket_ref} to ${updated.status}.`,
    });

    return updated;
  }

  async listNotifications(): Promise<NotificationRow[]> {
    const user = await this.requireUser();
    const data = assertNoError(
      await this.client
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
    );
    return (data ?? []) as NotificationRow[];
  }

  async markNotificationRead(notificationId: string): Promise<void> {
    const { error } = await this.client
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('id', notificationId);
    if (error) throw new Error(error.message);
  }

  async markAllNotificationsRead(): Promise<void> {
    const user = await this.requireUser();
    const { error } = await this.client
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .is('read_at', null);
    if (error) throw new Error(error.message);
  }

  async uploadAttachment(
    projectId: string,
    targetType: AttachmentRow['target_type'],
    targetId: string,
    file: File
  ): Promise<AttachmentRow> {
    const user = await this.requireUser();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${projectId}/${targetId}/${Date.now()}-${safeName}`;

    const { error: uploadError } = await this.client.storage
      .from('project-attachments')
      .upload(storagePath, file, { upsert: false });
    if (uploadError) throw new Error(uploadError.message);

    return assertNoError(
      await this.client
        .from('attachments')
        .insert({
          project_id: projectId,
          uploaded_by: user.id,
          target_type: targetType,
          target_id: targetId,
          file_name: file.name,
          mime_type: file.type || 'application/octet-stream',
          size_bytes: file.size,
          storage_path: storagePath,
        })
        .select('*')
        .single()
    ) as AttachmentRow;
  }

  async getAttachmentUrl(storagePath: string): Promise<string> {
    const { data, error } = await this.client.storage
      .from('project-attachments')
      .createSignedUrl(storagePath, 3600);
    if (error || !data?.signedUrl) {
      throw new Error(error?.message ?? 'Failed to create signed URL');
    }
    return data.signedUrl;
  }
}
