-- Briefli Production Schema: Core Tables, Foreign Keys, Indexes, and Constraints
-- Migration 0001: Initial Schema

create extension if not exists "pgcrypto";

-- Trigger function to maintain updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null check (role in ('freelancer', 'client')),
  company text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 2. projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  name text not null check (char_length(trim(name)) > 0),
  client_name text not null default '',
  domain text not null default 'general',
  status text not null default 'scoping' check (status in ('scoping', 'review', 'approved', 'in_execution', 'completed', 'archived')),
  active_brief_version_id uuid,
  approved_brief_version_id uuid,
  concurrency_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_owner_id on public.projects(owner_id);
create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- 3. project_members
create table if not exists public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('freelancer', 'client')),
  joined_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, user_id)
);

create index if not exists idx_project_members_user_id on public.project_members(user_id);
create index if not exists idx_project_members_project_id on public.project_members(project_id);
create trigger trg_project_members_updated_at
  before update on public.project_members
  for each row execute function public.set_updated_at();

-- 4. invitations (token stored only as SHA-256 hash, expiring, single-use)
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  invited_by uuid not null references public.profiles(id) on delete restrict,
  email text not null,
  role text not null default 'client' check (role in ('freelancer', 'client')),
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  accepted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_invitations_project_id on public.invitations(project_id);
create index if not exists idx_invitations_token_hash on public.invitations(token_hash);
create trigger trg_invitations_updated_at
  before update on public.invitations
  for each row execute function public.set_updated_at();

-- 5. source_documents
create table if not exists public.source_documents (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  doc_type text not null check (doc_type in ('request', 'reply', 'attachment')),
  title text not null default 'Original Request',
  content text not null,
  content_hash text not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_source_documents_project_id on public.source_documents(project_id);
create trigger trg_source_documents_updated_at
  before update on public.source_documents
  for each row execute function public.set_updated_at();

-- 6. analysis_runs
create table if not exists public.analysis_runs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  source_document_id uuid not null references public.source_documents(id) on delete cascade,
  engine_version text not null,
  ai_assisted boolean not null default false,
  summary jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_analysis_runs_project_id on public.analysis_runs(project_id);
create trigger trg_analysis_runs_updated_at
  before update on public.analysis_runs
  for each row execute function public.set_updated_at();

-- 7. requirements
create table if not exists public.requirements (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  analysis_run_id uuid references public.analysis_runs(id) on delete set null,
  category text not null check (category in ('deliverable', 'feature', 'constraint', 'date', 'budget', 'responsibility', 'platform', 'dependency', 'acceptance_criteria', 'vague_term', 'decision', 'conflict')),
  status text not null check (status in ('confirmed', 'unclear', 'missing', 'conflict')),
  title text not null,
  detail text not null,
  reason text,
  decision_key text,
  priority smallint not null default 2 check (priority in (1, 2, 3)),
  source text not null default 'rules' check (source in ('rules', 'ai', 'user', 'reply')),
  resolution_history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_requirements_project_id on public.requirements(project_id);
create index if not exists idx_requirements_run_id on public.requirements(analysis_run_id);
create trigger trg_requirements_updated_at
  before update on public.requirements
  for each row execute function public.set_updated_at();

-- 8. evidence
create table if not exists public.evidence (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  requirement_id uuid not null references public.requirements(id) on delete cascade,
  source_document_id uuid references public.source_documents(id) on delete set null,
  doc_kind text not null check (doc_kind in ('request', 'reply')),
  start_offset integer not null check (start_offset >= 0),
  end_offset integer not null check (end_offset > start_offset),
  quote_text text not null check (char_length(quote_text) > 0),
  verified boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_evidence_project_id on public.evidence(project_id);
create index if not exists idx_evidence_requirement_id on public.evidence(requirement_id);
create trigger trg_evidence_updated_at
  before update on public.evidence
  for each row execute function public.set_updated_at();

-- 9. clarification_questions
create table if not exists public.clarification_questions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  requirement_id uuid references public.requirements(id) on delete set null,
  question_text text not null check (char_length(trim(question_text)) > 0),
  priority smallint not null default 2 check (priority in (1, 2, 3)),
  status text not null default 'draft' check (status in ('draft', 'published', 'answered', 'resolved', 'reopened')),
  created_by uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_clarification_questions_project_id on public.clarification_questions(project_id);
create trigger trg_clarification_questions_updated_at
  before update on public.clarification_questions
  for each row execute function public.set_updated_at();

-- 10. clarification_responses
create table if not exists public.clarification_responses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  question_id uuid not null references public.clarification_questions(id) on delete cascade,
  responder_id uuid not null references public.profiles(id) on delete restrict,
  response_text text not null default '',
  explanation text not null default '',
  is_unknown boolean not null default false,
  needs_clarification boolean not null default false,
  attachment_ids jsonb not null default '[]'::jsonb,
  review_status text not null default 'pending' check (review_status in ('pending', 'accepted', 'rejected')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  review_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_clarification_responses_question_id on public.clarification_responses(question_id);
create index if not exists idx_clarification_responses_project_id on public.clarification_responses(project_id);
create trigger trg_clarification_responses_updated_at
  before update on public.clarification_responses
  for each row execute function public.set_updated_at();

-- 11. brief_versions (immutable once published or approved)
create table if not exists public.brief_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  version_number integer not null check (version_number >= 1),
  title text not null default 'Project Brief',
  sections jsonb not null,
  checklist jsonb not null default '[]'::jsonb,
  content_hash text not null,
  status text not null default 'draft' check (status in ('draft', 'published', 'approved', 'superseded')),
  published_by uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  restored_from_version_id uuid references public.brief_versions(id) on delete set null,
  concurrency_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, version_number)
);

create index if not exists idx_brief_versions_project_id on public.brief_versions(project_id);
create trigger trg_brief_versions_updated_at
  before update on public.brief_versions
  for each row execute function public.set_updated_at();

-- 12. brief_approvals (explicitly tied to brief_version_id + version_content_hash)
create table if not exists public.brief_approvals (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  brief_version_id uuid not null references public.brief_versions(id) on delete restrict,
  approved_by uuid not null references public.profiles(id) on delete restrict,
  decision text not null check (decision in ('approved', 'changes_requested')),
  comment text not null default '',
  version_content_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_brief_approvals_project_id on public.brief_approvals(project_id);
create index if not exists idx_brief_approvals_version_id on public.brief_approvals(brief_version_id);
create trigger trg_brief_approvals_updated_at
  before update on public.brief_approvals
  for each row execute function public.set_updated_at();

-- 13. comments
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  target_type text not null check (target_type in ('brief_version', 'requirement', 'deliverable', 'change_request')),
  target_id uuid not null,
  author_id uuid not null references public.profiles(id) on delete restrict,
  body text not null check (char_length(trim(body)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_comments_project_target on public.comments(project_id, target_type, target_id);
create trigger trg_comments_updated_at
  before update on public.comments
  for each row execute function public.set_updated_at();

-- 14. milestones
create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text not null default '',
  start_date date,
  due_date date,
  status text not null default 'planned' check (status in ('planned', 'in_progress', 'completed')),
  responsible_user_id uuid references public.profiles(id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_milestones_project_id on public.milestones(project_id);
create trigger trg_milestones_updated_at
  before update on public.milestones
  for each row execute function public.set_updated_at();

-- 15. deliverables
create table if not exists public.deliverables (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  milestone_id uuid references public.milestones(id) on delete set null,
  name text not null check (char_length(trim(name)) > 0),
  description text not null default '',
  owner_id uuid references public.profiles(id) on delete set null,
  priority smallint not null default 2 check (priority in (1, 2, 3)),
  due_date date,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'submitted', 'under_review', 'changes_requested', 'accepted')),
  acceptance_criteria text not null default '',
  submission_note text not null default '',
  submitted_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null,
  review_note text not null default '',
  reviewed_at timestamptz,
  concurrency_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_deliverables_project_id on public.deliverables(project_id);
create index if not exists idx_deliverables_milestone_id on public.deliverables(milestone_id);
create trigger trg_deliverables_updated_at
  before update on public.deliverables
  for each row execute function public.set_updated_at();

-- 16. change_requests
create table if not exists public.change_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  originating_user_id uuid not null references public.profiles(id) on delete restrict,
  related_requirement_id uuid references public.requirements(id) on delete set null,
  title text not null check (char_length(trim(title)) > 0),
  description text not null,
  proposed_requirement text not null,
  scope_impact text not null default '',
  deadline_impact text not null default '',
  budget_impact text not null default '',
  decision text not null default 'pending' check (decision in ('pending', 'approved', 'rejected')),
  decided_by uuid references public.profiles(id) on delete set null,
  decision_note text not null default '',
  decided_at timestamptz,
  resulting_brief_version_id uuid references public.brief_versions(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_change_requests_project_id on public.change_requests(project_id);
create trigger trg_change_requests_updated_at
  before update on public.change_requests
  for each row execute function public.set_updated_at();

-- 17. support_tickets
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  ticket_ref text not null unique,
  kind text not null check (kind in ('complaint', 'review')),
  subject text not null check (char_length(trim(subject)) > 0),
  message text not null,
  status text not null default 'open' check (status in ('open', 'in_review', 'resolved')),
  assigned_to uuid references public.profiles(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete restrict,
  client_visible boolean not null default true,
  resolution_note text not null default '',
  status_history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_support_tickets_project_id on public.support_tickets(project_id);
create trigger trg_support_tickets_updated_at
  before update on public.support_tickets
  for each row execute function public.set_updated_at();

-- 18. activity_events (append-only audit timeline)
create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role text not null check (actor_role in ('freelancer', 'client', 'system')),
  event_type text not null,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_events_project_created on public.activity_events(project_id, created_at desc);

-- 19. notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  kind text not null check (kind in ('invitation', 'clarification', 'approval', 'change_request', 'deliverable', 'milestone', 'ticket', 'system')),
  title text not null,
  body text not null,
  link text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_unread on public.notifications(user_id, read_at, created_at desc);
create trigger trg_notifications_updated_at
  before update on public.notifications
  for each row execute function public.set_updated_at();

-- 20. attachments
create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  target_type text not null check (target_type in ('clarification_response', 'deliverable', 'source_document', 'comment')),
  target_id uuid not null,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 26214400),
  storage_path text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_attachments_project_id on public.attachments(project_id);
create trigger trg_attachments_updated_at
  before update on public.attachments
  for each row execute function public.set_updated_at();
