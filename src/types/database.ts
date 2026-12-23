export type UserRole = 'freelancer' | 'client';
export type ProjectStatus =
  | 'scoping'
  | 'review'
  | 'approved'
  | 'in_execution'
  | 'completed'
  | 'archived';

export type RequirementStatus = 'confirmed' | 'unclear' | 'missing' | 'conflict' | 'excluded';
export type RequirementCategory =
  | 'deliverable'
  | 'feature'
  | 'constraint'
  | 'date'
  | 'budget'
  | 'responsibility'
  | 'platform'
  | 'dependency'
  | 'acceptance_criteria'
  | 'vague_term'
  | 'decision'
  | 'conflict';

export type BriefVersionStatus = 'draft' | 'published' | 'approved' | 'superseded';
export type DeliverableStatus =
  | 'not_started'
  | 'in_progress'
  | 'submitted'
  | 'under_review'
  | 'changes_requested'
  | 'accepted';

export type MilestoneStatus = 'planned' | 'in_progress' | 'completed';
export type ChangeRequestDecision = 'pending' | 'approved' | 'rejected';
export type TicketKind = 'complaint' | 'review';
export type TicketStatus = 'open' | 'in_review' | 'resolved';

export type NotificationKind =
  | 'invitation'
  | 'clarification'
  | 'approval'
  | 'change_request'
  | 'deliverable'
  | 'milestone'
  | 'ticket'
  | 'system';

export interface ProfileRow {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  company: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectRow {
  id: string;
  owner_id: string;
  name: string;
  client_name: string;
  domain: string;
  status: ProjectStatus;
  active_brief_version_id: string | null;
  approved_brief_version_id: string | null;
  concurrency_version: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectMemberRow {
  id: string;
  project_id: string;
  user_id: string;
  role: UserRole;
  joined_at: string;
  created_at: string;
  updated_at: string;
}

export interface InvitationRow {
  id: string;
  project_id: string;
  invited_by: string;
  email: string;
  role: UserRole;
  token_hash: string;
  expires_at: string;
  used_at: string | null;
  accepted_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SourceDocumentRow {
  id: string;
  project_id: string;
  doc_type: 'request' | 'reply' | 'attachment';
  title: string;
  content: string;
  content_hash: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AnalysisRunRow {
  id: string;
  project_id: string;
  source_document_id: string;
  engine_version: string;
  ai_assisted: boolean;
  summary: Record<string, unknown>;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ResolutionHistoryEntry {
  timestamp: string;
  actor_id: string;
  previous_status: RequirementStatus;
  new_status: RequirementStatus;
  note: string;
  source_document_id?: string;
}

export interface RequirementRow {
  id: string;
  project_id: string;
  analysis_run_id: string | null;
  category: RequirementCategory;
  status: RequirementStatus;
  title: string;
  detail: string;
  reason: string | null;
  decision_key: string | null;
  priority: 1 | 2 | 3;
  source: 'rules' | 'ai' | 'user' | 'reply';
  resolution_history: ResolutionHistoryEntry[];
  created_at: string;
  updated_at: string;
}

export interface EvidenceRow {
  id: string;
  project_id: string;
  requirement_id: string;
  source_document_id: string | null;
  doc_kind: 'request' | 'reply';
  start_offset: number;
  end_offset: number;
  quote_text: string;
  verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClarificationQuestionRow {
  id: string;
  project_id: string;
  requirement_id: string | null;
  question_text: string;
  priority: 1 | 2 | 3;
  status: 'draft' | 'published' | 'answered' | 'resolved' | 'reopened';
  created_by: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClarificationResponseRow {
  id: string;
  project_id: string;
  question_id: string;
  responder_id: string;
  response_text: string;
  explanation: string;
  is_unknown: boolean;
  needs_clarification: boolean;
  attachment_ids: string[];
  review_status: 'pending' | 'accepted' | 'rejected';
  reviewed_by: string | null;
  review_note: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export type BriefSectionId =
  | 'project_overview'
  | 'scope_of_work'
  | 'functional_requirements'
  | 'design_and_content'
  | 'technical_requirements'
  | 'responsibilities'
  | 'timeline'
  | 'deliverables'
  | 'acceptance_criteria'
  | 'exclusions_and_unresolved';

export interface StructuredBriefSection {
  id: BriefSectionId;
  title: string;
  content: string;
}

export interface BriefChecklistItem {
  id: string;
  label: string;
  checked: boolean;
  isConfirmed: boolean;
}

export interface BriefVersionRow {
  id: string;
  project_id: string;
  version_number: number;
  title: string;
  sections: StructuredBriefSection[];
  checklist: BriefChecklistItem[];
  content_hash: string;
  status: BriefVersionStatus;
  published_by: string | null;
  published_at: string | null;
  restored_from_version_id: string | null;
  concurrency_version: number;
  created_at: string;
  updated_at: string;
}

export interface BriefApprovalRow {
  id: string;
  project_id: string;
  brief_version_id: string;
  approved_by: string;
  decision: 'approved' | 'changes_requested';
  comment: string;
  version_content_hash: string;
  created_at: string;
  updated_at: string;
}

export interface CommentRow {
  id: string;
  project_id: string;
  target_type: 'brief_version' | 'requirement' | 'deliverable' | 'change_request';
  target_id: string;
  author_id: string;
  body: string;
  created_at: string;
  updated_at: string;
}

export interface MilestoneRow {
  id: string;
  project_id: string;
  title: string;
  description: string;
  start_date: string | null;
  due_date: string | null;
  status: MilestoneStatus;
  responsible_user_id: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeliverableRow {
  id: string;
  project_id: string;
  milestone_id: string | null;
  name: string;
  description: string;
  owner_id: string | null;
  priority: 1 | 2 | 3;
  due_date: string | null;
  status: DeliverableStatus;
  acceptance_criteria: string;
  submission_note: string;
  submitted_at: string | null;
  reviewed_by: string | null;
  review_note: string;
  reviewed_at: string | null;
  concurrency_version: number;
  created_at: string;
  updated_at: string;
}

export interface ChangeRequestRow {
  id: string;
  project_id: string;
  originating_user_id: string;
  related_requirement_id: string | null;
  title: string;
  description: string;
  proposed_requirement: string;
  scope_impact: string;
  deadline_impact: string;
  budget_impact: string;
  decision: ChangeRequestDecision;
  decided_by: string | null;
  decision_note: string;
  decided_at: string | null;
  resulting_brief_version_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface TicketStatusHistoryEntry {
  status: TicketStatus;
  changed_by: string;
  changed_at: string;
  note?: string;
}

export interface SupportTicketRow {
  id: string;
  project_id: string;
  ticket_ref: string;
  kind: TicketKind;
  subject: string;
  message: string;
  status: TicketStatus;
  assigned_to: string | null;
  created_by: string;
  client_visible: boolean;
  resolution_note: string;
  status_history: TicketStatusHistoryEntry[];
  created_at: string;
  updated_at: string;
}

export interface ActivityEventRow {
  id: string;
  project_id: string;
  actor_id: string | null;
  actor_role: 'freelancer' | 'client' | 'system';
  event_type: string;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  project_id: string | null;
  kind: NotificationKind;
  title: string;
  body: string;
  link: string;
  read_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AttachmentRow {
  id: string;
  project_id: string;
  uploaded_by: string;
  target_type: 'clarification_response' | 'deliverable' | 'source_document' | 'comment';
  target_id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  storage_path: string;
  created_at: string;
  updated_at: string;
}
