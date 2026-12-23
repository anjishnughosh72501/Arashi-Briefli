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

export interface AuthSession {
  user: ProfileRow;
}

export interface RegisterInput {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  company?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface CreateProjectInput {
  name: string;
  clientName?: string;
  domain?: string;
}

export interface CreateInvitationResult {
  invitation: InvitationRow;
  rawToken: string;
}

export interface ProjectWorkspaceBundle {
  project: ProjectRow;
  members: Array<ProjectMemberRow & { profile?: ProfileRow }>;
  invitations: InvitationRow[];
  sourceDocuments: SourceDocumentRow[];
  analysisRuns: AnalysisRunRow[];
  requirements: RequirementRow[];
  evidence: EvidenceRow[];
  questions: ClarificationQuestionRow[];
  responses: ClarificationResponseRow[];
  briefVersions: BriefVersionRow[];
  briefApprovals: BriefApprovalRow[];
  comments: CommentRow[];
  milestones: MilestoneRow[];
  deliverables: DeliverableRow[];
  changeRequests: ChangeRequestRow[];
  tickets: SupportTicketRow[];
  activityEvents: ActivityEventRow[];
  attachments: AttachmentRow[];
}

export interface WorkspaceBackend {
  readonly mode: 'supabase' | 'sandbox';

  // Auth & Profile
  getCurrentUser(): Promise<ProfileRow | null>;
  register(input: RegisterInput): Promise<AuthSession>;
  login(input: LoginInput): Promise<AuthSession>;
  logout(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  updateProfile(patch: Partial<Pick<ProfileRow, 'full_name' | 'company'>>): Promise<ProfileRow>;

  // Projects & Membership
  listProjects(): Promise<ProjectRow[]>;
  createProject(input: CreateProjectInput): Promise<ProjectRow>;
  updateProject(
    projectId: string,
    patch: Partial<Pick<ProjectRow, 'name' | 'client_name' | 'domain' | 'status'>>,
    expectedConcurrencyVersion?: number
  ): Promise<ProjectRow>;
  deleteProject(projectId: string): Promise<void>;
  getProjectBundle(projectId: string): Promise<ProjectWorkspaceBundle>;

  // Invitations
  createInvitation(
    projectId: string,
    email: string,
    role?: UserRole,
    expiresInHours?: number
  ): Promise<CreateInvitationResult>;
  acceptInvitation(rawToken: string): Promise<string>;

  // Source Documents & Analysis
  runAndSaveAnalysis(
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
  ): Promise<{
    sourceDocument: SourceDocumentRow;
    analysisRun: AnalysisRunRow;
    requirements: RequirementRow[];
    evidence: EvidenceRow[];
    questions: ClarificationQuestionRow[];
    draftBrief: BriefVersionRow;
  }>;

  // Brief Versions & Approvals
  saveBriefDraft(
    projectId: string,
    briefVersionId: string,
    patch: {
      title?: string;
      sections: StructuredBriefSection[];
      checklist: BriefChecklistItem[];
    },
    expectedConcurrencyVersion: number
  ): Promise<BriefVersionRow>;
  createDraftFromBriefVersion(
    projectId: string,
    sourceVersionId?: string
  ): Promise<BriefVersionRow>;
  publishBriefVersion(briefVersionId: string): Promise<BriefVersionRow>;
  submitBriefApproval(
    briefVersionId: string,
    decision: 'approved' | 'changes_requested',
    comment: string,
    expectedContentHash: string
  ): Promise<BriefApprovalRow>;

  // Comments
  addComment(
    projectId: string,
    targetType: CommentRow['target_type'],
    targetId: string,
    body: string
  ): Promise<CommentRow>;

  // Clarification Questions & Responses
  createQuestion(
    projectId: string,
    input: { requirementId?: string | null; questionText: string; priority: 1 | 2 | 3; publishNow?: boolean }
  ): Promise<ClarificationQuestionRow>;
  updateQuestion(
    questionId: string,
    patch: Partial<Pick<ClarificationQuestionRow, 'question_text' | 'priority' | 'status'>>
  ): Promise<ClarificationQuestionRow>;
  publishQuestions(projectId: string, questionIds: string[]): Promise<void>;
  submitClarificationResponse(
    projectId: string,
    questionId: string,
    input: {
      responseText: string;
      explanation?: string;
      isUnknown?: boolean;
      needsClarification?: boolean;
      attachmentIds?: string[];
    }
  ): Promise<ClarificationResponseRow>;
  reviewClarificationResponse(
    responseId: string,
    decision: 'accepted' | 'rejected',
    reviewNote?: string
  ): Promise<ClarificationResponseRow>;

  // Change Requests
  createChangeRequest(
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
  ): Promise<ChangeRequestRow>;
  decideChangeRequest(
    changeRequestId: string,
    decision: Exclude<ChangeRequestDecision, 'pending'>,
    decisionNote: string,
    resultingBriefVersionId?: string | null
  ): Promise<ChangeRequestRow>;

  // Milestones & Deliverables
  createMilestone(
    projectId: string,
    input: {
      title: string;
      description?: string;
      startDate?: string | null;
      dueDate?: string | null;
      responsibleUserId?: string | null;
    }
  ): Promise<MilestoneRow>;
  updateMilestone(
    milestoneId: string,
    patch: Partial<
      Pick<MilestoneRow, 'title' | 'description' | 'start_date' | 'due_date' | 'status' | 'responsible_user_id'>
    >
  ): Promise<MilestoneRow>;
  createDeliverable(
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
  ): Promise<DeliverableRow>;
  updateDeliverableStatus(
    deliverableId: string,
    status: DeliverableStatus,
    options?: {
      submissionNote?: string;
      reviewNote?: string;
      expectedConcurrencyVersion?: number;
    }
  ): Promise<DeliverableRow>;

  // Support Tickets
  createTicket(
    projectId: string,
    input: { kind: TicketKind; subject: string; message: string; clientVisible?: boolean }
  ): Promise<SupportTicketRow>;
  updateTicket(
    ticketId: string,
    patch: {
      status?: TicketStatus;
      assignedTo?: string | null;
      resolutionNote?: string;
      clientVisible?: boolean;
    }
  ): Promise<SupportTicketRow>;

  // Notifications
  listNotifications(): Promise<NotificationRow[]>;
  markNotificationRead(notificationId: string): Promise<void>;
  markAllNotificationsRead(): Promise<void>;

  // Attachments
  uploadAttachment(
    projectId: string,
    targetType: AttachmentRow['target_type'],
    targetId: string,
    file: File
  ): Promise<AttachmentRow>;
  getAttachmentUrl(storagePath: string): Promise<string>;
}
