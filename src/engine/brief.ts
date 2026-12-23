import type { BriefChecklistItem, StructuredBriefSection } from '../types/database.ts';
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
  editedByUser?: boolean;
}

export interface ChecklistEntry {
  id: string;
  label: string;
  checked: boolean;
  isConfirmed: boolean;
  editedByUser?: boolean;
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

/**
 * Merges a newly generated brief with an existing brief, preserving any
 * sections or checklist items manually edited by the user.
 */
export function mergeBriefPreservingEdits(
  nextBrief: GeneratedBrief,
  previousBrief: GeneratedBrief | null | undefined
): GeneratedBrief {
  if (!previousBrief) return nextBrief;

  const prevSectionMap = new Map(previousBrief.sections.map((s) => [s.id, s]));
  const sections = nextBrief.sections.map((section) => {
    const prev = prevSectionMap.get(section.id);
    if (prev?.editedByUser) {
      return { ...section, content: prev.content, editedByUser: true };
    }
    return section;
  });

  const prevChecklistById = new Map(previousBrief.checklist.map((c) => [c.id, c]));
  const mergedChecklist: ChecklistEntry[] = nextBrief.checklist.map((entry) => {
    const prev = prevChecklistById.get(entry.id);
    if (prev?.editedByUser) {
      return { ...entry, label: prev.label, checked: prev.checked, editedByUser: true };
    }
    if (prev) {
      return { ...entry, checked: prev.checked };
    }
    return entry;
  });

  // Preserve custom or edited checklist entries whose IDs are no longer in nextBrief
  const nextIds = new Set(mergedChecklist.map((c) => c.id));
  for (const prev of previousBrief.checklist) {
    if (prev.editedByUser && !nextIds.has(prev.id)) {
      mergedChecklist.push(prev);
    }
  }

  return {
    ...nextBrief,
    sections,
    checklist: mergedChecklist,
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

export function generateStructuredBrief(analysis: Analysis): {
  sections: StructuredBriefSection[];
  checklist: BriefChecklistItem[];
} {
  const confirmed = analysis.items.filter((i) => i.status === 'confirmed');
  const unresolved = analysis.items.filter(
    (i) => i.status === 'missing' || i.status === 'unclear' || i.status === 'conflict'
  );

  const deliverables = confirmed.filter((i) => i.category === 'deliverable');
  const features = confirmed.filter((i) => i.category === 'feature');
  const constraints = confirmed.filter(
    (i) => i.category === 'constraint' || i.category === 'budget'
  );
  const dates = confirmed.filter((i) => i.category === 'date');
  const responsibilities = confirmed.filter((i) => i.category === 'responsibility');
  const tech = confirmed.filter(
    (i) => i.category === 'platform' || i.category === 'dependency'
  );
  const designItems = confirmed.filter(
    (i) => i.decisionKey === 'visual_references' || i.decisionKey === 'content_owner'
  );
  const acceptance = confirmed.filter(
    (i) => i.category === 'acceptance_criteria' || i.decisionKey === 'definition_of_done'
  );

  const overviewText =
    deliverables.length > 0
      ? `Domain: ${analysis.domain ?? 'general'}. Confirmed scope: ${deliverables
          .map((d) => d.evidence?.text ?? d.detail)
          .join(', ')}.`
      : TBC;

  const unresolvedText =
    unresolved.length > 0
      ? unresolved
          .map((i) => `[${i.status.toUpperCase()}] ${i.title}: ${i.detail}`)
          .join('\n')
      : 'None — all tracked decisions are confirmed.';

  const sections: StructuredBriefSection[] = [
    { id: 'project_overview', title: 'Project Overview', content: overviewText },
    {
      id: 'scope_of_work',
      title: 'Scope of Work',
      content: formatConfirmedList([...deliverables, ...constraints]),
    },
    {
      id: 'functional_requirements',
      title: 'Functional Requirements',
      content: formatConfirmedList(features),
    },
    {
      id: 'design_and_content',
      title: 'Design & Content Requirements',
      content: formatConfirmedList(designItems),
    },
    {
      id: 'technical_requirements',
      title: 'Technical Requirements',
      content: formatConfirmedList(tech),
    },
    {
      id: 'responsibilities',
      title: 'Responsibilities',
      content: formatConfirmedList(responsibilities),
    },
    {
      id: 'timeline',
      title: 'Timeline',
      content: formatConfirmedList(dates),
    },
    {
      id: 'deliverables',
      title: 'Deliverables',
      content: formatConfirmedList(deliverables),
    },
    {
      id: 'acceptance_criteria',
      title: 'Acceptance Criteria',
      content: formatConfirmedList(acceptance),
    },
    {
      id: 'exclusions_and_unresolved',
      title: 'Exclusions & Unresolved Decisions',
      content: unresolvedText,
    },
  ];

  const missingP1 = analysis.items.filter(
    (i) => (i.status === 'missing' || i.status === 'conflict') && i.priority === 1
  );

  const checklist: BriefChecklistItem[] = [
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

  return { sections, checklist };
}
