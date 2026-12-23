# Briefli Architecture, Setup & Deployment Guide

## 1. System Overview

Briefli is a collaborative project-scoping and workflow-management platform built around three pillars:
1. **Evidence-backed project intelligence** (`src/engine/`): Deterministic extraction with exact substring verification (`source.slice(start, end) === quote`), generalized domain classification, conflict detection, 12-key decision readiness, and optional AI assist with deterministic fallback.
2. **Genuine client-freelancer collaboration** (`src/services/supabaseBackend.ts`, `supabase/migrations/`): Authenticated accounts via Supabase Auth, PostgreSQL with Row-Level Security (RLS) across 20 tables, hashed single-use expiring invitation tokens, two-way clarifications, immutable versioned briefs, and exact-hash client approvals.
3. **Traceable scope and execution** (`src/components/saas/`): Post-approval scope change requests, milestone & deliverable tracking (separate from brief readiness), append-only activity timeline, server-referenced tickets, and in-app notifications.

## 2. Database Setup & Migrations

Migrations live in `supabase/migrations/`:
- `202612220001_initial_schema.sql`: Creates all 20 tables (`profiles`, `projects`, `project_members`, `invitations`, `source_documents`, `analysis_runs`, `requirements`, `evidence`, `clarification_questions`, `clarification_responses`, `brief_versions`, `brief_approvals`, `comments`, `milestones`, `deliverables`, `change_requests`, `support_tickets`, `activity_events`, `notifications`, `attachments`) with UUID PKs, foreign keys, indexes, and `updated_at` triggers.
- `202612220002_rls_and_functions.sql`: Enables RLS on all 20 tables, creates `is_project_member` / `is_project_freelancer` helpers, immutable brief trigger, transactional RPCs (`create_project_with_member`, `accept_invitation`, `publish_brief_version`, `approve_brief_version`), and `project-attachments` storage bucket policies.

### Applying Migrations
Using Supabase CLI:
```bash
supabase link --project-ref <your-project-ref>
supabase db push
```
Or execute both SQL files in order in the Supabase Dashboard SQL Editor.

## 3. Environment & Deployment

1. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. In Supabase Auth -> URL Configuration, add your production URL and `/auth` / `/invite` redirect URLs.
3. Deploy the frontend + `api/analyse.ts` serverless function (e.g., on Vercel with `vercel.json` SPA rewrites).

## 4. Randomized Judge Sandbox

Visit `/sandbox` to evaluate the analysis engine and complete collaborative workflow without registration.
The sandbox runs in an isolated in-memory backend (`MemoryWorkspaceBackend`) with reproducible seeds, `SIMULATION` labeling, and an evaluation report verifying evidence invariants, conflict detection, and workflow operations.

## 5. Testing

- `npm run check`: Runs ESLint, TypeScript typecheck, Vitest unit/property/workflow tests, and the 20-fixture evaluation script.
- `npm run build`: Runs `tsc -b && vite build`.
- `npm run test:e2e`: Runs Playwright end-to-end tests against the production preview build.
