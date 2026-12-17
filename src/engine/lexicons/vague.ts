export interface VagueLexiconEntry {
  key: string;
  pattern: RegExp;
  reason: string;
  question: string;
  priority: 1 | 2 | 3;
}

export const VAGUE_LEXICON: VagueLexiconEntry[] = [
  {
    key: 'modern',
    pattern: /\bmodern\b/gi,
    reason: '"modern" has no concrete visual or functional reference.',
    question:
      'What does "modern" look like to you? Can you share 2–3 reference websites?',
    priority: 2,
  },
  {
    key: 'clean',
    pattern: /\bclean\b/gi,
    reason: '"clean" is subjective without layout or style examples.',
    question: 'Could you share examples of designs you consider "clean"?',
    priority: 2,
  },
  {
    key: 'simple',
    pattern: /\bsimple\b/gi,
    reason: '"simple" does not define which pages or features are included or excluded.',
    question: 'Which specific pages and features are essential for it to feel "simple"?',
    priority: 1,
  },
  {
    key: 'sleek',
    pattern: /\bsleek\b/gi,
    reason: '"sleek" is a subjective style word without visual references.',
    question: 'What visual references capture the "sleek" style you have in mind?',
    priority: 2,
  },
  {
    key: 'intuitive',
    pattern: /\bintuitive\b/gi,
    reason: '"intuitive" does not specify user flows or usability criteria.',
    question: 'Which user journeys matter most to keep simple and easy to navigate?',
    priority: 2,
  },
  {
    key: 'user-friendly',
    pattern: /\buser[- ]friendly\b/gi,
    reason: '"user-friendly" is vague without target audience or accessibility needs.',
    question:
      'Who are the primary users, and are there specific usability or accessibility requirements?',
    priority: 2,
  },
  {
    key: 'professional',
    pattern: /\bprofessional\b/gi,
    reason: '"professional" varies widely by industry and brand tone.',
    question:
      'What brand tone or industry examples represent "professional" for your audience?',
    priority: 2,
  },
  {
    key: 'nice',
    pattern: /\bnice\b/gi,
    reason: '"nice" does not describe concrete design or functional expectations.',
    question: 'Can you share 2–3 examples of sites or styles you like?',
    priority: 2,
  },
  {
    key: 'good-looking',
    pattern: /\bgood[- ]looking\b/gi,
    reason: '"good-looking" is subjective without visual references.',
    question:
      'What visual references or brand guidelines should guide the look and feel?',
    priority: 2,
  },
  {
    key: 'fast',
    pattern: /\bfast\b/gi,
    reason: '"fast" could mean quick delivery or page-load performance.',
    question:
      'By "fast", do you mean an urgent delivery date, page-load speed targets, or both?',
    priority: 1,
  },
  {
    key: 'quickly',
    pattern: /\bquickly\b/gi,
    reason: '"quickly" does not specify a target date or timeframe.',
    question: 'What specific launch date or timeframe do you mean by "quickly"?',
    priority: 1,
  },
  {
    key: 'asap',
    pattern: /\basap\b/gi,
    reason: '"ASAP" is not a concrete deadline.',
    question: 'What is the exact target date you need this delivered by?',
    priority: 1,
  },
  {
    key: 'soon',
    pattern: /\bsoon\b/gi,
    reason: '"soon" is ambiguous without a calendar date.',
    question: 'Which specific date or week are you aiming to launch?',
    priority: 1,
  },
  {
    key: 'urgent',
    pattern: /\burgent\b/gi,
    reason: '"urgent" signals time pressure without a stated deadline.',
    question: 'What is the hard deadline driving the urgency?',
    priority: 1,
  },
  {
    key: 'cheap',
    pattern: /\bcheap\b/gi,
    reason: '"cheap" does not state a numeric budget or pricing range.',
    question: 'What specific budget range are you working within?',
    priority: 1,
  },
  {
    key: 'affordable',
    pattern: /\baffordable\b/gi,
    reason: '"affordable" is relative without a stated budget.',
    question: 'What budget range feels affordable for this project?',
    priority: 1,
  },
  {
    key: 'scalable',
    pattern: /\bscalable\b/gi,
    reason: '"scalable" does not specify expected traffic, users, or data volume.',
    question:
      'What traffic, user count, or growth targets should the system be built to handle?',
    priority: 2,
  },
  {
    key: 'robust',
    pattern: /\brobust\b/gi,
    reason:
      '"robust" does not define reliability, uptime, or error-handling requirements.',
    question:
      'What reliability, uptime, or edge-case requirements are critical for launch?',
    priority: 2,
  },
  {
    key: 'secure',
    pattern: /\bsecure\b/gi,
    reason:
      '"secure" does not specify authentication, compliance, or data-protection standards.',
    question:
      'Are there specific security standards, compliance rules, or login requirements?',
    priority: 2,
  },
  {
    key: 'similar to',
    pattern: /\bsimilar to\b/gi,
    reason:
      '"similar to" does not clarify which aspects (layout, features, or tone) to match.',
    question:
      'Which specific parts of that reference should we match, and what should be different?',
    priority: 2,
  },
  {
    key: 'like [brand]',
    pattern: /\blike\s+(?:[A-Z][A-Za-z0-9&.-]+(?:\s+[A-Z][A-Za-z0-9&.-]+)?)\b/g,
    reason:
      '"like [brand]" does not specify whether you want their layout, features, or branding.',
    question: 'Which specific features or design elements from that brand do you want?',
    priority: 2,
  },
  {
    key: 'some',
    pattern: /\bsome\b/gi,
    reason: '"some" leaves quantity and scope uncounted.',
    question: 'Approximately how many items or pages do you mean by "some"?',
    priority: 1,
  },
  {
    key: 'a few',
    pattern: /\ba few\b/gi,
    reason: '"a few" does not give an exact count for scoping.',
    question: 'Can you confirm the exact number you have in mind instead of "a few"?',
    priority: 1,
  },
  {
    key: 'etc',
    pattern: /\betc\.?(?=\s|$|[,;!?])/gi,
    reason: '"etc" leaves additional requirements open-ended.',
    question: 'Could you list the remaining items covered by "etc" so nothing is missed?',
    priority: 1,
  },
  {
    key: 'and so on',
    pattern: /\band so on\b/gi,
    reason: '"and so on" leaves the list of requirements open-ended.',
    question: 'What specific items are included beyond what you already listed?',
    priority: 1,
  },
  {
    key: 'standard',
    pattern: /\bstandard\b/gi,
    reason: '"standard" varies by team and project.',
    question: 'What specific features or pages do you expect as "standard"?',
    priority: 2,
  },
  {
    key: 'basic',
    pattern: /\bbasic\b/gi,
    reason: '"basic" does not define the minimum feature set.',
    question: 'Which exact features are included in your "basic" version?',
    priority: 1,
  },
  {
    key: 'minimal',
    pattern: /\bminimal\b/gi,
    reason: '"minimal" could refer to visual minimalism or minimal features.',
    question: 'Do you mean a minimal visual style, a minimal feature set, or both?',
    priority: 2,
  },
];
