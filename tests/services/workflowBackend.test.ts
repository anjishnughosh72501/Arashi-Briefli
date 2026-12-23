import { describe, expect, it } from 'vitest';
import { analyzeAndPersistProject } from '../../src/services/analysisService';
import { runJudgeSandboxEvaluation } from '../../src/services/judgeSandbox';
import { MemoryWorkspaceBackend } from '../../src/services/memoryBackend';

describe('Workflow backend isolation, security, concurrency & lifecycle', () => {
  it('enforces project isolation between independent users and role permissions', async () => {
    const backend = new MemoryWorkspaceBackend();
    const freelancer1 = await backend.register({
      email: 'f1@example.com',
      password: 'password123',
      fullName: 'Freelancer One',
      role: 'freelancer',
    });
    const project = await backend.createProject({ name: 'Isolated Project', domain: 'website' });

    const outsider = await backend.register({
      email: 'outsider@example.com',
      password: 'password123',
      fullName: 'Outsider',
      role: 'freelancer',
    });

    expect(await backend.listProjects()).toHaveLength(0);
    await expect(backend.getProjectBundle(project.id)).rejects.toThrow(/Access denied/);
    await expect(backend.deleteProject(project.id)).rejects.toThrow(/Access denied/);

    // Client cannot create a project
    await backend.register({
      email: 'client@example.com',
      password: 'password123',
      fullName: 'Client User',
      role: 'client',
    });
    await expect(backend.createProject({ name: 'Client Project' })).rejects.toThrow(
      /Only freelancers/
    );

    // Freelancer 1 can still access
    backend.impersonateUser(freelancer1.user.id);
    expect((await backend.listProjects()).map((p) => p.id)).toEqual([project.id]);
    expect(outsider.user.id).not.toBe(freelancer1.user.id);
  });

  it('enforces single-use and expiring invitation tokens', async () => {
    const backend = new MemoryWorkspaceBackend();
    const f = await backend.register({
      email: 'owner@example.com',
      password: 'password123',
      fullName: 'Owner',
      role: 'freelancer',
    });
    const project = await backend.createProject({ name: 'Invite Test' });
    const { rawToken } = await backend.createInvitation(project.id, 'c@example.com', 'client', 24);
    const { rawToken: expiredToken } = await backend.createInvitation(
      project.id,
      'expired@example.com',
      'client',
      -1
    );

    await backend.register({
      email: 'c@example.com',
      password: 'password123',
      fullName: 'Client',
      role: 'client',
    });

    // Expired token rejected
    await expect(backend.acceptInvitation(expiredToken)).rejects.toThrow(/expired/);

    // Valid token succeeds once
    const joinedId = await backend.acceptInvitation(rawToken);
    expect(joinedId).toBe(project.id);

    // Reuse rejected
    await expect(backend.acceptInvitation(rawToken)).rejects.toThrow(/already been used/);

    backend.impersonateUser(f.user.id);
  });

  it('enforces brief immutability, concurrency checks, and exact-hash approvals', async () => {
    const backend = new MemoryWorkspaceBackend();
    const freelancer = await backend.register({
      email: 'f@example.com',
      password: 'password123',
      fullName: 'Freelancer',
      role: 'freelancer',
    });
    const project = await backend.createProject({ name: 'Brief Versioning' });
    const { saved } = await analyzeAndPersistProject(
      backend,
      project.id,
      'Build a 5-page marketing website with contact form by 2027-06-01 for $4,000.'
    );

    // Save draft with valid concurrency version
    const updated = await backend.saveBriefDraft(
      project.id,
      saved.draftBrief.id,
      {
        title: 'Updated Brief',
        sections: saved.draftBrief.sections,
        checklist: saved.draftBrief.checklist,
      },
      saved.draftBrief.concurrency_version
    );
    expect(updated.concurrency_version).toBe(2);

    // Stale concurrency version fails
    await expect(
      backend.saveBriefDraft(
        project.id,
        saved.draftBrief.id,
        {
          title: 'Stale Edit',
          sections: saved.draftBrief.sections,
          checklist: saved.draftBrief.checklist,
        },
        1
      )
    ).rejects.toThrow(/Concurrency conflict/);

    // Publish brief
    const published = await backend.publishBriefVersion(updated.id);
    expect(published.status).toBe('published');

    // Published brief cannot be edited directly
    await expect(
      backend.saveBriefDraft(
        project.id,
        published.id,
        {
          title: 'Illegal Edit',
          sections: published.sections,
          checklist: published.checklist,
        },
        published.concurrency_version
      )
    ).rejects.toThrow(/immutable/);

    // Client joins & approves exact hash
    const { rawToken } = await backend.createInvitation(project.id, 'cl@example.com', 'client');
    await backend.register({
      email: 'cl@example.com',
      password: 'password123',
      fullName: 'Client',
      role: 'client',
    });
    await backend.acceptInvitation(rawToken);

    // Stale hash rejected
    await expect(
      backend.submitBriefApproval(published.id, 'approved', 'LGTM', 'wrong-hash')
    ).rejects.toThrow(/hash mismatch/);

    const approval = await backend.submitBriefApproval(
      published.id,
      'approved',
      'Approved v1',
      published.content_hash
    );
    expect(approval.version_content_hash).toBe(published.content_hash);

    backend.impersonateUser(freelancer.user.id);
  });

  it('runs the randomized judge sandbox deterministically with zero failed checks', async () => {
    const r1 = await runJudgeSandboxEvaluation({
      seed: 424242,
      domain: 'ecommerce',
      ambiguity: 'high',
      includeConflicts: true,
      missingDeadline: true,
      missingBudget: false,
    });
    const r2 = await runJudgeSandboxEvaluation({
      seed: 424242,
      domain: 'ecommerce',
      ambiguity: 'high',
      includeConflicts: true,
      missingDeadline: true,
      missingBudget: false,
    });

    expect(r1.input).toBe(r2.input);
    expect(r1.failedChecks).toHaveLength(0);
    expect(r1.evidenceChecks.violations).toHaveLength(0);
    expect(r1.workflowOperationsCompleted.length).toBeGreaterThanOrEqual(6);
  });
});
