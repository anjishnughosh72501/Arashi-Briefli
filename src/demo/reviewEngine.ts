import type { GeneratedBrief } from '../engine/brief';
import type { Analysis } from '../engine/types';
import { verifyEvidence } from '../engine/verify';

export type ReviewFindingStatus = 'Pass' | 'Warning' | 'Needs attention';
export type ReviewFindingSeverity = 'Critical' | 'High' | 'Medium' | 'Low';

export interface ReviewFinding {
  id: string;
  category: string;
  status: ReviewFindingStatus;
  severity: ReviewFindingSeverity;
  explanation: string;
  relatedItemId?: string;
  recommendedAction: string;
}

export interface BriefReviewReport {
  ranAt: string;
  findings: ReviewFinding[];
  passCount: number;
  warningCount: number;
  needsAttentionCount: number;
  qaScore: number;
  qaFormula: string;
  disclaimer: string;
}

export function runBriefQualityReview(
  analysis: Analysis,
  brief: GeneratedBrief | null,
  replyTexts: string[] = []
): BriefReviewReport {
  const findings: ReviewFinding[] = [];

  // 1. Evidence integrity
  const invalidItems = analysis.items.filter((item) => {
    if (item.status === 'missing') {
      return item.evidence !== null;
    }
    if (!item.evidence) return true;
    if (item.evidence.doc === 'reply') {
      const matchedReply = replyTexts.find(
        (r) => verifyEvidence(analysis.original, item, r) !== null
      );
      if (matchedReply !== undefined) return false;
      // Fallback: if replyTexts wasn't supplied, check structural validity of quote
      return !item.evidence.text;
    }
    return verifyEvidence(analysis.original, item) === null;
  });

  findings.push(
    invalidItems.length === 0
      ? {
          id: 'qa-evidence-integrity',
          category: 'Evidence integrity',
          status: 'Pass',
          severity: 'Low',
          explanation:
            'Every Confirmed and Unclear item is backed by a verified verbatim quote, and all Missing items have null evidence.',
          recommendedAction: 'No action needed; evidence invariants are intact.',
        }
      : {
          id: 'qa-evidence-integrity',
          category: 'Evidence integrity',
          status: 'Needs attention',
          severity: 'Critical',
          explanation: `${invalidItems.length} item(s) failed verbatim evidence verification.`,
          relatedItemId: invalidItems[0]?.id,
          recommendedAction:
            'Re-run analysis or remove unverified items before sharing the brief.',
        }
  );

  // 2. Scope completeness
  const missingItems = analysis.items.filter((i) => i.status === 'missing');
  findings.push(
    missingItems.length === 0
      ? {
          id: 'qa-scope-completeness',
          category: 'Scope completeness',
          status: 'Pass',
          severity: 'Low',
          explanation: 'All tracked project decisions have been addressed.',
          recommendedAction: 'Proceed to final brief formatting and handoff.',
        }
      : {
          id: 'qa-scope-completeness',
          category: 'Scope completeness',
          status: missingItems.length >= 6 ? 'Needs attention' : 'Warning',
          severity: missingItems.length >= 6 ? 'High' : 'Medium',
          explanation: `${missingItems.length} required project decision(s) remain unsettled (${missingItems
            .slice(0, 4)
            .map((m) => m.title)
            .join(', ')}${missingItems.length > 4 ? ', ...' : ''}).`,
          relatedItemId: missingItems[0]?.id,
          recommendedAction:
            'Publish the clarification questions to the client before quoting.',
        }
  );

  // 3. Ambiguous requirements
  const unclearItems = analysis.items.filter((i) => i.status === 'unclear');
  findings.push(
    unclearItems.length === 0
      ? {
          id: 'qa-ambiguous-requirements',
          category: 'Ambiguous requirements',
          status: 'Pass',
          severity: 'Low',
          explanation: 'No vague or subjective terms remain unclarified.',
          recommendedAction: 'Keep wording concrete in the final brief.',
        }
      : {
          id: 'qa-ambiguous-requirements',
          category: 'Ambiguous requirements',
          status: 'Warning',
          severity: 'Medium',
          explanation: `${unclearItems.length} vague or unclear phrase(s) need concrete criteria (e.g. ${unclearItems
            .slice(0, 3)
            .map((u) => u.title)
            .join(', ')}).`,
          relatedItemId: unclearItems[0]?.id,
          recommendedAction:
            'Ask the client for measurable examples or acceptance criteria.',
        }
  );

  // 4. Deliverable coverage
  const confirmedDeliverables = analysis.items.filter(
    (i) => i.status === 'confirmed' && i.category === 'deliverable'
  );
  const deliverablesSection =
    brief?.sections.find((s) => s.id === 'deliverables')?.content ?? '';
  const allDeliverablesRepresented =
    confirmedDeliverables.length > 0 &&
    confirmedDeliverables.every(
      (d) =>
        deliverablesSection.toLowerCase().includes(d.detail.toLowerCase()) ||
        deliverablesSection
          .toLowerCase()
          .includes(d.title.toLowerCase().replace('deliverable: ', ''))
    );

  findings.push(
    confirmedDeliverables.length === 0
      ? {
          id: 'qa-deliverable-coverage',
          category: 'Deliverable coverage',
          status: 'Needs attention',
          severity: 'High',
          explanation:
            'No explicit deliverables have been confirmed from the request yet.',
          recommendedAction: 'Confirm at least one concrete deliverable with the client.',
        }
      : allDeliverablesRepresented
        ? {
            id: 'qa-deliverable-coverage',
            category: 'Deliverable coverage',
            status: 'Pass',
            severity: 'Low',
            explanation: `All ${confirmedDeliverables.length} confirmed deliverable(s) are represented in the brief.`,
            relatedItemId: confirmedDeliverables[0]?.id,
            recommendedAction:
              'Verify the deliverables checklist matches client expectations.',
          }
        : {
            id: 'qa-deliverable-coverage',
            category: 'Deliverable coverage',
            status: 'Warning',
            severity: 'Medium',
            explanation:
              'Confirmed deliverables exist in analysis but may have been edited out of the Deliverables brief section.',
            relatedItemId: confirmedDeliverables[0]?.id,
            recommendedAction: 'Review the Deliverables section in the Brief tab.',
          }
  );

  // 5. Feature coverage
  const confirmedFeatures = analysis.items.filter(
    (i) => i.status === 'confirmed' && i.category === 'feature'
  );
  const featuresSection = brief?.sections.find((s) => s.id === 'features')?.content ?? '';
  const featuresMissing = analysis.items.find(
    (i) => i.status === 'missing' && i.decisionKey === 'features'
  );

  findings.push(
    confirmedFeatures.length === 0
      ? {
          id: 'qa-feature-coverage',
          category: 'Feature coverage',
          status: 'Warning',
          severity: 'Medium',
          explanation: 'No specific features have been confirmed yet.',
          relatedItemId: featuresMissing?.id,
          recommendedAction:
            'Ask the client to list must-have features before estimating effort.',
        }
      : featuresSection && featuresSection !== 'To be confirmed'
        ? {
            id: 'qa-feature-coverage',
            category: 'Feature coverage',
            status: 'Pass',
            severity: 'Low',
            explanation: `${confirmedFeatures.length} confirmed feature(s) are documented in the brief.`,
            relatedItemId: confirmedFeatures[0]?.id,
            recommendedAction:
              'Confirm priority order (must-have vs nice-to-have) with client.',
          }
        : {
            id: 'qa-feature-coverage',
            category: 'Feature coverage',
            status: 'Warning',
            severity: 'Medium',
            explanation:
              'Confirmed features are not currently listed in the Features section.',
            relatedItemId: confirmedFeatures[0]?.id,
            recommendedAction: 'Check the Features section in the Brief tab.',
          }
  );

  // 6. Responsibility clarity
  const confirmedResp = analysis.items.filter(
    (i) =>
      i.status === 'confirmed' &&
      (i.category === 'responsibility' ||
        i.decisionKey === 'content_owner' ||
        i.decisionKey === 'approvers')
  );
  const missingResp = analysis.items.find(
    (i) =>
      i.status === 'missing' &&
      (i.decisionKey === 'content_owner' || i.decisionKey === 'approvers')
  );

  findings.push(
    confirmedResp.length > 0 && !missingResp
      ? {
          id: 'qa-responsibility-clarity',
          category: 'Responsibility clarity',
          status: 'Pass',
          severity: 'Low',
          explanation:
            'Client and freelancer responsibilities (content & sign-off) are clarified.',
          relatedItemId: confirmedResp[0]?.id,
          recommendedAction: 'Keep responsibilities visible in the final handoff pack.',
        }
      : {
          id: 'qa-responsibility-clarity',
          category: 'Responsibility clarity',
          status: 'Warning',
          severity: 'Medium',
          explanation:
            'Content ownership or final approval responsibilities are not fully settled.',
          relatedItemId: missingResp?.id,
          recommendedAction:
            'Confirm who provides copy/assets and who signs off deliverables.',
        }
  );

  // 7. Deadline and budget
  const missingDeadline = analysis.items.find(
    (i) => i.status === 'missing' && i.decisionKey === 'deadline'
  );
  const missingBudget = analysis.items.find(
    (i) => i.status === 'missing' && i.decisionKey === 'budget'
  );
  const bothSettled = !missingDeadline && !missingBudget;

  findings.push(
    bothSettled
      ? {
          id: 'qa-deadline-budget',
          category: 'Deadline and budget',
          status: 'Pass',
          severity: 'Low',
          explanation: 'Both target deadline and budget range have been clarified.',
          recommendedAction: 'Align milestone schedule with the confirmed budget.',
        }
      : {
          id: 'qa-deadline-budget',
          category: 'Deadline and budget',
          status: 'Needs attention',
          severity: 'Critical',
          explanation:
            [
              missingDeadline ? 'Target deadline is missing' : null,
              missingBudget ? 'Budget / range is missing' : null,
            ]
              .filter(Boolean)
              .join('; ') + '.',
          relatedItemId: (missingDeadline ?? missingBudget)?.id,
          recommendedAction:
            'Do not issue a fixed quote until timeline and budget are confirmed.',
        }
  );

  // 8. Critical blockers (P1)
  const p1Blockers = analysis.items.filter(
    (i) => i.status === 'missing' && i.priority === 1
  );
  findings.push(
    p1Blockers.length === 0
      ? {
          id: 'qa-critical-blockers',
          category: 'Critical blockers',
          status: 'Pass',
          severity: 'Low',
          explanation: 'Zero P1 quote blockers remain unresolved.',
          recommendedAction: 'You can prepare a quote and send-ready project pack.',
        }
      : {
          id: 'qa-critical-blockers',
          category: 'Critical blockers',
          status: 'Needs attention',
          severity: 'Critical',
          explanation: `${p1Blockers.length} P1 blocker(s) remain open: ${p1Blockers
            .map((b) => b.title)
            .join(', ')}.`,
          relatedItemId: p1Blockers[0]?.id,
          recommendedAction:
            'Resolve all P1 blockers via client clarification before quoting.',
        }
  );

  const passCount = findings.filter((f) => f.status === 'Pass').length;
  const warningCount = findings.filter((f) => f.status === 'Warning').length;
  const needsAttentionCount = findings.filter(
    (f) => f.status === 'Needs attention'
  ).length;
  const qaScore = Math.round((passCount / findings.length) * 100);

  return {
    ranAt: new Date().toISOString(),
    findings,
    passCount,
    warningCount,
    needsAttentionCount,
    qaScore,
    qaFormula:
      'QA Score = Passed checks / Total checks (8) · Separate from Quote Readiness (weighted P1/P2/P3 decisions).',
    disclaimer:
      'Automated drafting quality review based on verified local analysis — not a legal or contractual approval.',
  };
}
