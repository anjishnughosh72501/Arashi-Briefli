-- Briefli Production Schema: Row-Level Security, Transactional RPCs, Storage Policies
-- Migration 0002: RLS & Server Functions

-- Helper functions (SECURITY DEFINER with fixed search_path)
create or replace function public.is_project_member(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.project_members pm
    where pm.project_id = p_project_id
      and pm.user_id = auth.uid()
  );
$$;

create or replace function public.is_project_freelancer(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.project_members pm
    where pm.project_id = p_project_id
      and pm.user_id = auth.uid()
      and pm.role = 'freelancer'
  );
$$;

-- Auto-create profile when a user registers via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_name text;
begin
  v_role := coalesce(new.raw_user_meta_data ->> 'role', 'freelancer');
  if v_role not in ('freelancer', 'client') then
    v_role := 'freelancer';
  end if;
  v_name := coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1));

  insert into public.profiles (id, email, full_name, role)
  values (new.id, coalesce(new.email, ''), v_name, v_role)
  on conflict (id) do update
    set email = excluded.email,
        full_name = case when profiles.full_name = '' then excluded.full_name else profiles.full_name end;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Prevent mutating published/approved/superseded brief versions
create or replace function public.guard_immutable_brief_version()
returns trigger
language plpgsql
as $$
begin
  if old.status in ('published', 'approved', 'superseded') then
    -- Only allow transitioning published -> approved or published/approved -> superseded via status update
    if new.sections is distinct from old.sections
       or new.checklist is distinct from old.checklist
       or new.content_hash is distinct from old.content_hash
       or new.title is distinct from old.title then
      raise exception 'Published or approved brief versions are immutable.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_immutable_brief_version on public.brief_versions;
create trigger trg_guard_immutable_brief_version
  before update on public.brief_versions
  for each row execute function public.guard_immutable_brief_version();

-- Enable RLS on all 20 tables
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.invitations enable row level security;
alter table public.source_documents enable row level security;
alter table public.analysis_runs enable row level security;
alter table public.requirements enable row level security;
alter table public.evidence enable row level security;
alter table public.clarification_questions enable row level security;
alter table public.clarification_responses enable row level security;
alter table public.brief_versions enable row level security;
alter table public.brief_approvals enable row level security;
alter table public.comments enable row level security;
alter table public.milestones enable row level security;
alter table public.deliverables enable row level security;
alter table public.change_requests enable row level security;
alter table public.support_tickets enable row level security;
alter table public.activity_events enable row level security;
alter table public.notifications enable row level security;
alter table public.attachments enable row level security;

-- 1. profiles policies
create policy "profiles_select_self_or_comember" on public.profiles
  for select using (
    id = auth.uid()
    or exists (
      select 1
      from public.project_members pm1
      join public.project_members pm2 on pm1.project_id = pm2.project_id
      where pm1.user_id = auth.uid() and pm2.user_id = profiles.id
    )
  );

create policy "profiles_update_self" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- 2. projects policies
create policy "projects_select_member" on public.projects
  for select using (public.is_project_member(id));

create policy "projects_insert_freelancer" on public.projects
  for insert with check (
    owner_id = auth.uid()
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'freelancer')
  );

create policy "projects_update_freelancer" on public.projects
  for update using (public.is_project_freelancer(id))
  with check (public.is_project_freelancer(id));

create policy "projects_delete_owner" on public.projects
  for delete using (owner_id = auth.uid());

-- 3. project_members policies
create policy "project_members_select_member" on public.project_members
  for select using (public.is_project_member(project_id));

create policy "project_members_insert_freelancer" on public.project_members
  for insert with check (public.is_project_freelancer(project_id));

create policy "project_members_delete_freelancer" on public.project_members
  for delete using (public.is_project_freelancer(project_id));

-- 4. invitations policies
create policy "invitations_select_freelancer" on public.invitations
  for select using (public.is_project_freelancer(project_id));

create policy "invitations_insert_freelancer" on public.invitations
  for insert with check (public.is_project_freelancer(project_id) and invited_by = auth.uid());

create policy "invitations_delete_freelancer" on public.invitations
  for delete using (public.is_project_freelancer(project_id));

-- 5. source_documents policies
create policy "source_documents_select_member" on public.source_documents
  for select using (public.is_project_member(project_id));

create policy "source_documents_insert_member" on public.source_documents
  for insert with check (public.is_project_member(project_id));

-- 6. analysis_runs policies
create policy "analysis_runs_select_member" on public.analysis_runs
  for select using (public.is_project_member(project_id));

create policy "analysis_runs_insert_freelancer" on public.analysis_runs
  for insert with check (public.is_project_freelancer(project_id));

-- 7. requirements policies
create policy "requirements_select_member" on public.requirements
  for select using (public.is_project_member(project_id));

create policy "requirements_insert_freelancer" on public.requirements
  for insert with check (public.is_project_freelancer(project_id));

create policy "requirements_update_freelancer" on public.requirements
  for update using (public.is_project_freelancer(project_id));

create policy "requirements_delete_freelancer" on public.requirements
  for delete using (public.is_project_freelancer(project_id));

-- 8. evidence policies
create policy "evidence_select_member" on public.evidence
  for select using (public.is_project_member(project_id));

create policy "evidence_insert_freelancer" on public.evidence
  for insert with check (public.is_project_freelancer(project_id));

create policy "evidence_delete_freelancer" on public.evidence
  for delete using (public.is_project_freelancer(project_id));

-- 9. clarification_questions policies
create policy "questions_select_member" on public.clarification_questions
  for select using (
    public.is_project_freelancer(project_id)
    or (public.is_project_member(project_id) and status <> 'draft')
  );

create policy "questions_insert_freelancer" on public.clarification_questions
  for insert with check (public.is_project_freelancer(project_id));

create policy "questions_update_member" on public.clarification_questions
  for update using (public.is_project_member(project_id));

create policy "questions_delete_freelancer" on public.clarification_questions
  for delete using (public.is_project_freelancer(project_id));

-- 10. clarification_responses policies
create policy "responses_select_member" on public.clarification_responses
  for select using (public.is_project_member(project_id));

create policy "responses_insert_member" on public.clarification_responses
  for insert with check (public.is_project_member(project_id) and responder_id = auth.uid());

create policy "responses_update_freelancer" on public.clarification_responses
  for update using (public.is_project_freelancer(project_id));

-- 11. brief_versions policies
create policy "brief_versions_select_member" on public.brief_versions
  for select using (
    public.is_project_freelancer(project_id)
    or (public.is_project_member(project_id) and status <> 'draft')
  );

create policy "brief_versions_insert_freelancer" on public.brief_versions
  for insert with check (public.is_project_freelancer(project_id));

create policy "brief_versions_update_freelancer" on public.brief_versions
  for update using (public.is_project_freelancer(project_id));

-- 12. brief_approvals policies
create policy "brief_approvals_select_member" on public.brief_approvals
  for select using (public.is_project_member(project_id));

create policy "brief_approvals_insert_member" on public.brief_approvals
  for insert with check (public.is_project_member(project_id) and approved_by = auth.uid());

-- 13. comments policies
create policy "comments_select_member" on public.comments
  for select using (public.is_project_member(project_id));

create policy "comments_insert_member" on public.comments
  for insert with check (public.is_project_member(project_id) and author_id = auth.uid());

-- 14. milestones policies
create policy "milestones_select_member" on public.milestones
  for select using (public.is_project_member(project_id));

create policy "milestones_insert_freelancer" on public.milestones
  for insert with check (public.is_project_freelancer(project_id));

create policy "milestones_update_freelancer" on public.milestones
  for update using (public.is_project_freelancer(project_id));

create policy "milestones_delete_freelancer" on public.milestones
  for delete using (public.is_project_freelancer(project_id));

-- 15. deliverables policies
create policy "deliverables_select_member" on public.deliverables
  for select using (public.is_project_member(project_id));

create policy "deliverables_insert_freelancer" on public.deliverables
  for insert with check (public.is_project_freelancer(project_id));

create policy "deliverables_update_member" on public.deliverables
  for update using (public.is_project_member(project_id));

create policy "deliverables_delete_freelancer" on public.deliverables
  for delete using (public.is_project_freelancer(project_id));

-- 16. change_requests policies
create policy "change_requests_select_member" on public.change_requests
  for select using (public.is_project_member(project_id));

create policy "change_requests_insert_member" on public.change_requests
  for insert with check (public.is_project_member(project_id) and originating_user_id = auth.uid());

create policy "change_requests_update_freelancer" on public.change_requests
  for update using (public.is_project_freelancer(project_id));

-- 17. support_tickets policies
create policy "support_tickets_select_member" on public.support_tickets
  for select using (
    public.is_project_freelancer(project_id)
    or (public.is_project_member(project_id) and client_visible = true)
  );

create policy "support_tickets_insert_member" on public.support_tickets
  for insert with check (public.is_project_member(project_id) and created_by = auth.uid());

create policy "support_tickets_update_freelancer" on public.support_tickets
  for update using (public.is_project_freelancer(project_id));

-- 18. activity_events policies (append-only: SELECT and INSERT only)
create policy "activity_events_select_member" on public.activity_events
  for select using (public.is_project_member(project_id));

create policy "activity_events_insert_member" on public.activity_events
  for insert with check (public.is_project_member(project_id));

-- 19. notifications policies
create policy "notifications_select_self" on public.notifications
  for select using (user_id = auth.uid());

create policy "notifications_update_self" on public.notifications
  for update using (user_id = auth.uid());

create policy "notifications_insert_member" on public.notifications
  for insert with check (
    user_id = auth.uid()
    or (project_id is not null and public.is_project_member(project_id))
  );

-- 20. attachments policies
create policy "attachments_select_member" on public.attachments
  for select using (public.is_project_member(project_id));

create policy "attachments_insert_member" on public.attachments
  for insert with check (public.is_project_member(project_id) and uploaded_by = auth.uid());

create policy "attachments_delete_owner_or_freelancer" on public.attachments
  for delete using (uploaded_by = auth.uid() or public.is_project_freelancer(project_id));

-- Transactional RPC: create project + add creator as freelancer member + log event
create or replace function public.create_project_with_member(
  p_name text,
  p_client_name text default '',
  p_domain text default 'general'
)
returns public.projects
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project public.projects;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  insert into public.projects (owner_id, name, client_name, domain)
  values (v_uid, trim(p_name), trim(p_client_name), coalesce(nullif(trim(p_domain), ''), 'general'))
  returning * into v_project;

  insert into public.project_members (project_id, user_id, role)
  values (v_project.id, v_uid, 'freelancer');

  insert into public.activity_events (project_id, actor_id, actor_role, event_type, summary)
  values (v_project.id, v_uid, 'freelancer', 'project_created', 'Created project "' || v_project.name || '".');

  return v_project;
end;
$$;

-- Transactional RPC: accept invitation using SHA-256 token hash
create or replace function public.accept_invitation(p_token_hash text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inv public.invitations;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_inv
  from public.invitations
  where token_hash = p_token_hash
  for update;

  if not found then
    raise exception 'Invalid invitation token';
  end if;

  if v_inv.used_at is not null then
    raise exception 'Invitation has already been used';
  end if;

  if v_inv.expires_at < now() then
    raise exception 'Invitation has expired';
  end if;

  update public.invitations
  set used_at = now(), accepted_by = v_uid
  where id = v_inv.id;

  insert into public.project_members (project_id, user_id, role)
  values (v_inv.project_id, v_uid, v_inv.role)
  on conflict (project_id, user_id) do nothing;

  insert into public.activity_events (project_id, actor_id, actor_role, event_type, summary)
  values (v_inv.project_id, v_uid, v_inv.role, 'member_joined', 'Joined project via secure invitation.');

  return v_inv.project_id;
end;
$$;

-- Transactional RPC: publish a draft brief version
create or replace function public.publish_brief_version(p_brief_version_id uuid)
returns public.brief_versions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_brief public.brief_versions;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_brief
  from public.brief_versions
  where id = p_brief_version_id
  for update;

  if not found then
    raise exception 'Brief version not found';
  end if;

  if not public.is_project_freelancer(v_brief.project_id) then
    raise exception 'Only project freelancers can publish brief versions';
  end if;

  if v_brief.status <> 'draft' then
    raise exception 'Only draft brief versions can be published';
  end if;

  update public.brief_versions
  set status = 'superseded'
  where project_id = v_brief.project_id
    and status = 'published';

  update public.brief_versions
  set status = 'published',
      published_by = v_uid,
      published_at = now()
  where id = v_brief.id
  returning * into v_brief;

  update public.projects
  set active_brief_version_id = v_brief.id,
      status = case when status = 'scoping' then 'review' else status end
  where id = v_brief.project_id;

  insert into public.activity_events (project_id, actor_id, actor_role, event_type, summary, metadata)
  values (
    v_brief.project_id,
    v_uid,
    'freelancer',
    'brief_published',
    'Published brief v' || v_brief.version_number || '.',
    jsonb_build_object('brief_version_id', v_brief.id, 'version_number', v_brief.version_number, 'content_hash', v_brief.content_hash)
  );

  return v_brief;
end;
$$;

-- Transactional RPC: approve or request changes on an exact brief version
create or replace function public.approve_brief_version(
  p_brief_version_id uuid,
  p_decision text,
  p_comment text default '',
  p_expected_hash text default null
)
returns public.brief_approvals
language plpgsql
security definer
set search_path = public
as $$
declare
  v_brief public.brief_versions;
  v_approval public.brief_approvals;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_decision not in ('approved', 'changes_requested') then
    raise exception 'Invalid approval decision';
  end if;

  select * into v_brief
  from public.brief_versions
  where id = p_brief_version_id
  for update;

  if not found then
    raise exception 'Brief version not found';
  end if;

  if not public.is_project_member(v_brief.project_id) then
    raise exception 'Access denied';
  end if;

  if v_brief.status not in ('published', 'approved') then
    raise exception 'Only published brief versions can be approved or reviewed';
  end if;

  if p_expected_hash is not null and v_brief.content_hash <> p_expected_hash then
    raise exception 'Version hash mismatch: brief was updated before approval';
  end if;

  insert into public.brief_approvals (
    project_id, brief_version_id, approved_by, decision, comment, version_content_hash
  ) values (
    v_brief.project_id, v_brief.id, v_uid, p_decision, coalesce(p_comment, ''), v_brief.content_hash
  )
  returning * into v_approval;

  if p_decision = 'approved' then
    update public.brief_versions
    set status = 'approved'
    where id = v_brief.id;

    update public.projects
    set approved_brief_version_id = v_brief.id,
        status = 'approved'
    where id = v_brief.project_id;
  end if;

  insert into public.activity_events (project_id, actor_id, actor_role, event_type, summary, metadata)
  values (
    v_brief.project_id,
    v_uid,
    'client',
    case when p_decision = 'approved' then 'brief_approved' else 'brief_changes_requested' end,
    case when p_decision = 'approved'
      then 'Approved brief v' || v_brief.version_number || '.'
      else 'Requested changes on brief v' || v_brief.version_number || '.'
    end,
    jsonb_build_object('brief_version_id', v_brief.id, 'version_number', v_brief.version_number, 'content_hash', v_brief.content_hash)
  );

  return v_approval;
end;
$$;

-- Storage bucket for project attachments
insert into storage.buckets (id, name, public, file_size_limit)
values ('project-attachments', 'project-attachments', false, 26214400)
on conflict (id) do nothing;

create policy "project_attachments_select_member" on storage.objects
  for select using (
    bucket_id = 'project-attachments'
    and public.is_project_member((storage.foldername(name))[1]::uuid)
  );

create policy "project_attachments_insert_member" on storage.objects
  for insert with check (
    bucket_id = 'project-attachments'
    and public.is_project_member((storage.foldername(name))[1]::uuid)
  );

create policy "project_attachments_delete_member" on storage.objects
  for delete using (
    bucket_id = 'project-attachments'
    and public.is_project_member((storage.foldername(name))[1]::uuid)
  );
