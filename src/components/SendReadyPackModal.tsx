import type { BriefReviewReport } from '../demo/reviewEngine';
import type { DemoProject } from '../demo/types';
import { calculateReadiness } from '../engine/readiness';
import { CopyButton } from './CopyButton';
import { Dialog } from './ui/Dialog';

interface SendReadyPackModalProps {
  open?: boolean;
  project: DemoProject;
  reviewReport: BriefReviewReport | null;
  onClose: () => void;
  onAnnounce: (message: string) => void;
}

function buildPackMarkdown(
  project: DemoProject,
  reviewReport: BriefReviewReport | null
): string {
  const analysis = project.analysis;
  const brief = project.brief;
  if (!analysis || !brief) return '';

  const readiness = calculateReadiness(analysis);
  const confirmedItems = analysis.items.filter((i) => i.status === 'confirmed');
  const unclearItems = analysis.items.filter((i) => i.status === 'unclear');
  const missingItems = analysis.items.filter((i) => i.status === 'missing');
  const p1Blockers = analysis.items.filter(
    (i) => i.status !== 'confirmed' && (i.priority ?? 2) === 1
  );
  const lines: string[] = [
    `# ${project.name} — Send-Ready Project Pack`,
    '',
    `- **Client:** ${project.clientName}`,
    `- **Freelancer:** ${project.freelancerName}`,
    `- **Quote Readiness:** ${readiness.score}% (${readiness.readyToQuote ? 'Ready to quote' : 'Not ready to quote'}) — ${readiness.p1Settled}/${readiness.p1Total} P1 settled`,
    ...(reviewReport
      ? [
          `- **Briefli Quality Review:** ${reviewReport.qaScore}% checks passed (${reviewReport.passCount}/${reviewReport.findings.length})`,
        ]
      : []),
    '',
    '## Original Client Request',
    project.originalRequest,
    '',
    '## Confirmed Requirements',
    ...(confirmedItems.length === 0
      ? ['- To be confirmed']
      : confirmedItems.map(
          (item) => `- ${item.title}${item.evidence ? ` (“${item.evidence.text}”)` : ''}`
        )),
    '',
    '## Unclear Requirements',
    ...(unclearItems.length === 0
      ? ['- None']
      : unclearItems.map(
          (item) =>
            `- [P${item.priority ?? 2}] ${item.title}${item.evidence ? ` (“${item.evidence.text}”)` : ''}`
        )),
    '',
  ];

  for (const section of brief.sections) {
    lines.push(`## ${section.title}`);
    lines.push(section.content);
    lines.push('');
  }

  lines.push('## Deliverables Checklist');
  if (brief.checklist.length === 0) {
    lines.push('- To be confirmed');
  } else {
    for (const item of brief.checklist) {
      lines.push(`- [${item.checked ? 'x' : ' '}] ${item.label}`);
    }
  }
  lines.push('');

  lines.push('## Outstanding Decisions');
  if (missingItems.length === 0) {
    lines.push('- None');
  } else {
    for (const item of missingItems) {
      lines.push(`- [P${item.priority ?? 2}] ${item.title}: To be confirmed`);
    }
  }
  lines.push('');

  lines.push('## Outstanding P1 Blockers');
  if (p1Blockers.length === 0) {
    lines.push('- None (all P1 quote blockers settled)');
  } else {
    for (const item of p1Blockers) {
      lines.push(`- [P1] ${item.title}: To be confirmed`);
    }
  }
  lines.push('');

  lines.push('## Client Clarification Questions');
  if (project.questions.length === 0) {
    lines.push('- No open questions.');
  } else {
    project.questions.forEach((q, idx) => {
      lines.push(`${idx + 1}. [P${q.priority}] ${q.text}`);
    });
  }
  lines.push('');
  lines.push('---');
  lines.push('Drafting aid, not a contract or legal advice.');

  return lines.join('\n');
}

function buildPackPlainText(
  project: DemoProject,
  reviewReport: BriefReviewReport | null
): string {
  return buildPackMarkdown(project, reviewReport)
    .replace(/^#+\s*/gm, '')
    .replace(/\*\*/g, '');
}

export function SendReadyPackModal({
  open = true,
  project,
  reviewReport,
  onClose,
  onAnnounce,
}: SendReadyPackModalProps) {
  if (!project.analysis || !project.brief) return null;

  const readiness = calculateReadiness(project.analysis);
  const missingItems = project.analysis.items.filter((i) => i.status === 'missing');
  const markdownText = buildPackMarkdown(project, reviewReport);
  const plainText = buildPackPlainText(project, reviewReport);

  const handleDownloadMarkdown = () => {
    const slug =
      project.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'project';
    const blob = new Blob([markdownText], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slug}-brief.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onAnnounce(`Downloaded ${slug}-brief.md`);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      labelledBy="send-pack-title"
      className="pack-dialog"
    >
      <div className="pack-modal">
        <div className="pack-modal-header no-print">
          <div>
            <span className="brand-badge">BRIEFLI — SEND-READY PROJECT PACK</span>
            <h2 id="send-pack-title" style={{ marginTop: '0.5rem' }}>
              {project.name}
            </h2>
          </div>
          <div className="header-actions">
            <CopyButton
              text={markdownText}
              label="Copy Markdown"
              className="btn btn-primary btn-sm"
              onCopied={onAnnounce}
            />
            <CopyButton
              text={plainText}
              label="Copy plain text"
              className="btn btn-secondary btn-sm"
              onCopied={onAnnounce}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleDownloadMarkdown}
            >
              Download .md
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => window.print()}
            >
              Print / Save PDF
            </button>
            <button type="button" className="btn btn-sm" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        <div className="pack-content">
          <div className="pack-meta-grid">
            <div className="pack-meta-card">
              <div className="field-label">Project overview</div>
              <p style={{ margin: '0.25rem 0 0' }}>
                <strong>{project.name}</strong>
                <br />
                Client: {project.clientName}
                <br />
                Freelancer: {project.freelancerName}
              </p>
            </div>
            <div className="pack-meta-card">
              <div className="field-label">Quote readiness</div>
              <p style={{ margin: '0.25rem 0 0' }}>
                <strong>
                  {readiness.score}% —{' '}
                  {readiness.readyToQuote ? 'Ready to quote' : 'Not ready to quote'}
                </strong>
                <br />
                P1 settled: {readiness.p1Settled}/{readiness.p1Total}
                {reviewReport ? (
                  <>
                    <br />
                    QA checks passed: {reviewReport.passCount}/
                    {reviewReport.findings.length}
                  </>
                ) : null}
              </p>
            </div>
          </div>

          <section className="pack-section">
            <h3>Original client request</h3>
            <div className="client-original-box">{project.originalRequest}</div>
          </section>

          {project.brief.sections.map((section) => (
            <section key={section.id} className="pack-section">
              <h3>{section.title}</h3>
              <p>{section.content}</p>
            </section>
          ))}

          <section className="pack-section">
            <h3>Deliverables checklist</h3>
            {project.brief.checklist.length === 0 ? (
              <p>To be confirmed</p>
            ) : (
              <ul className="pack-list">
                {project.brief.checklist.map((entry) => (
                  <li key={entry.id}>
                    [{entry.checked ? 'x' : ' '}] {entry.label}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="pack-section">
            <h3>Outstanding decisions ({missingItems.length})</h3>
            {missingItems.length === 0 ? (
              <p>No outstanding decisions.</p>
            ) : (
              <ul className="pack-list">
                {missingItems.map((item) => (
                  <li key={item.id}>
                    [P{item.priority ?? 2}] {item.title}: To be confirmed
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="pack-section">
            <h3>Client questions ({project.questions.length})</h3>
            {project.questions.length === 0 ? (
              <p>No open questions.</p>
            ) : (
              <ol className="pack-list">
                {project.questions.map((q) => (
                  <li key={q.id}>
                    [P{q.priority}] {q.text}
                  </li>
                ))}
              </ol>
            )}
          </section>

          <p className="qa-disclaimer" role="note">
            Drafting aid, not a contract or legal advice.
          </p>
        </div>
      </div>
    </Dialog>
  );
}
