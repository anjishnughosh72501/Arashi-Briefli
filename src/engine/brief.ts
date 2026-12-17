import type { Analysis, Item } from './types.ts';

export interface BriefSection {
  id:
    | 'overview'
    | 'deliverables'
    | 'features'
    | 'constraints'
    | 'dates'
    | 'responsibilities'
    | 'definition_of_done';
  title: string;
  content: string;
}

export interface ChecklistEntry {
  id: string;
  label: string;
  checked: boolean;
  isConfirmed: boolean;
}

export interface GeneratedBrief {
  header: string;
  footer: string;
  sections: BriefSection[];
  checklist: ChecklistEntry[];
}

export const BRIEF_HEADER = 'Draft built from confirmed details only.';
export const BRIEF_FOOTER = 'Drafting aid, not a contract or legal advice.';
export const TBC = 'To be confirmed';

function formatConfirmedList(items: Item[]): string {
  if (items.length === 0) return TBC;
  return items
    .map((item) => {
      const quote = item.evidence?.text ?? item.detail;
      return `${item.title} ("${quote}")`;
    })
    .join('\n');
}

export function generateBrief(analysis: Analysis): GeneratedBrief {
  const confirmed = analysis.items.filter((i) => i.status === 'confirmed');
  const missingP1 = analysis.items.filter(
    (i) => i.status === 'missing' && i.priority === 1
  );

  const deliverables = confirmed.filter((i) => i.category === 'deliverable');
  const features = confirmed.filter((i) => i.category === 'feature');
  const constraints = confirmed.filter((i) => i.category === 'constraint');
  const dates = confirmed.filter((i) => i.category === 'date');
  const responsibilities = confirmed.filter((i) => i.category === 'responsibility');
  const dod = confirmed.filter((i) => i.decisionKey === 'definition_of_done');

  const overviewText =
    deliverables.length > 0
      ? `Confirmed scope requested: ${deliverables
          .map((d) => d.evidence?.text ?? d.detail)
          .join(', ')}.`
      : TBC;

  const sections: BriefSection[] = [
    { id: 'overview', title: 'Overview', content: overviewText },
    {
      id: 'deliverables',
      title: 'Deliverables',
      content: formatConfirmedList(deliverables),
    },
    { id: 'features', title: 'Features', content: formatConfirmedList(features) },
    {
      id: 'constraints',
      title: 'Constraints',
      content: formatConfirmedList(constraints),
    },
    { id: 'dates', title: 'Dates', content: formatConfirmedList(dates) },
    {
      id: 'responsibilities',
      title: 'Responsibilities',
      content: formatConfirmedList(responsibilities),
    },
    {
      id: 'definition_of_done',
      title: 'Definition of done',
      content: dod.length > 0 ? formatConfirmedList(dod) : TBC,
    },
  ];

  const checklist: ChecklistEntry[] = [
    ...deliverables.map((item) => ({
      id: `chk-${item.id}`,
      label: `${item.title} ("${item.evidence?.text ?? item.detail}")`,
      checked: false,
      isConfirmed: true,
    })),
    ...features.map((item) => ({
      id: `chk-${item.id}`,
      label: `${item.title} ("${item.evidence?.text ?? item.detail}")`,
      checked: false,
      isConfirmed: true,
    })),
    ...missingP1.map((item) => ({
      id: `chk-${item.id}`,
      label: `${item.title}: ${TBC}`,
      checked: false,
      isConfirmed: false,
    })),
  ];

  return {
    header: BRIEF_HEADER,
    footer: BRIEF_FOOTER,
    sections,
    checklist,
  };
}

export function renderBriefMarkdown(brief: GeneratedBrief): string {
  const lines: string[] = [`> ${brief.header}`, ''];

  for (const section of brief.sections) {
    lines.push(`## ${section.title}`);
    lines.push(section.content);
    lines.push('');
  }

  lines.push('## Deliverables Checklist');
  if (brief.checklist.length === 0) {
    lines.push(`- [ ] ${TBC}`);
  } else {
    for (const entry of brief.checklist) {
      lines.push(`- [${entry.checked ? 'x' : ' '}] ${entry.label}`);
    }
  }
  lines.push('');
  lines.push(`_${brief.footer}_`);

  return lines.join('\n');
}

export function renderBriefPlainText(brief: GeneratedBrief): string {
  const lines: string[] = [brief.header, ''];

  for (const section of brief.sections) {
    lines.push(`${section.title.toUpperCase()}`);
    lines.push(section.content);
    lines.push('');
  }

  lines.push('DELIVERABLES CHECKLIST');
  if (brief.checklist.length === 0) {
    lines.push(`[ ] ${TBC}`);
  } else {
    for (const entry of brief.checklist) {
      lines.push(`[${entry.checked ? 'x' : ' '}] ${entry.label}`);
    }
  }
  lines.push('');
  lines.push(brief.footer);

  return lines.join('\n');
}
