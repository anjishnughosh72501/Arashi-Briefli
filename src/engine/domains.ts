import { classifyClauseModality, type CandidateMatch } from './extractors.ts';
import type { ProjectDomain } from './types.ts';

const DOMAIN_SIGNALS: Array<{ domain: Exclude<ProjectDomain, 'mixed' | 'general'>; rx: RegExp }> = [
  { domain: 'ecommerce', rx: /\b(?:ecommerce|e-commerce|online store|shopify|woocommerce|cart|checkout|catalog|sku|product page)\b/i },
  { domain: 'mobile_app', rx: /\b(?:mobile app|iOS|Android|React Native|Flutter|App Store|Google Play|push notification)\b/i },
  { domain: 'branding', rx: /\b(?:branding|brand identity|logo|brand guide|typography|color palette|visual identity|stationery)\b/i },
  { domain: 'marketing', rx: /\b(?:marketing|campaign|SEO|ad creative|email funnel|social media|newsletter|lead gen)\b/i },
  { domain: 'backend_api', rx: /\b(?:API|REST|GraphQL|microservice|webhook|database|PostgreSQL|backend|SDK|CLI)\b/i },
  { domain: 'desktop_app', rx: /\b(?:desktop app|Electron|Tauri|macOS|Windows app|Linux app|system tray)\b/i },
  { domain: 'website', rx: /\b(?:website|web app|landing page|portfolio|brochure site|marketing site|WordPress|Webflow|Next\.?js)\b/i },
];

export function detectProjectDomain(original: string): ProjectDomain {
  const matched: Array<Exclude<ProjectDomain, 'mixed' | 'general'>> = [];
  for (const sig of DOMAIN_SIGNALS) {
    if (sig.rx.test(original)) {
      matched.push(sig.domain);
    }
  }
  if (matched.length === 0) return 'general';
  if (matched.length === 1) return matched[0]!;
  // If website + ecommerce, prefer ecommerce; otherwise mixed
  if (matched.length === 2 && matched.includes('website') && matched.includes('ecommerce')) {
    return 'ecommerce';
  }
  return 'mixed';
}

export function extractDomainSpecificItems(
  original: string,
  nextId: () => string
): CandidateMatch[] {
  const results: CandidateMatch[] = [];

  // 1. Budget extraction
  const budgetRx = /(?:budget(?:\s+is|\s+of|\s+around|\s+under|\s+capped at)?\s*(?:(?:[$£€₹]|Rs\.?|INR|USD)\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?(?:k|K|m|M|lakhs?|crores?))?|\d[\d,]*(?:\.\d{1,2})?\s*(?:k|K|m|M|lakhs?|crores?|USD|INR|Rs\.?))|(?:[$£€₹]|Rs\.?|INR)\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?(?:k|K|m|M|lakhs?|crores?))?(?:\s*[-–—to]+\s*(?:[$£€₹]|Rs\.?|INR)?\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?(?:k|K|m|M|lakhs?|crores?))?)?)/gi;
  let m: RegExpExecArray | null;
  while ((m = budgetRx.exec(original)) !== null) {
    const quote = m[0];
    const start = m.index;
    const end = start + quote.length;
    const modality = classifyClauseModality(original, start, end);
    if (modality === 'negated') continue;
    results.push({
      item: {
        id: nextId(),
        category: 'budget',
        status: modality === 'tentative' ? 'unclear' : 'confirmed',
        title: modality === 'tentative' ? 'Tentative budget' : 'Budget',
        detail: quote,
        decisionKey: 'budget',
        priority: 1,
        evidence: {
          doc: 'request',
          start,
          end,
          text: quote,
        },
        source: 'rules',
      },
      ...(modality === 'tentative'
        ? { questionText: `Please confirm whether "${quote}" is a firm budget.` }
        : {}),
    });
    break; // Capture primary budget statement
  }

  // 2. Platform extraction
  const platformRx = /\b(?:React|Next\.?js|Vue|Angular|Svelte|WordPress|Webflow|Shopify|Squarespace|Wix|React Native|Flutter|Swift|Kotlin|Electron|Tauri|Node\.?js|Python|Django|FastAPI|PostgreSQL|Supabase|Vercel|Netlify|AWS)\b/g;
  const seenPlatforms = new Set<string>();
  while ((m = platformRx.exec(original)) !== null) {
    const quote = m[0];
    const start = m.index;
    const end = start + quote.length;
    const modality = classifyClauseModality(original, start, end);
    if (modality === 'negated') continue;
    const key = quote.toLowerCase();
    if (seenPlatforms.has(key)) continue;
    seenPlatforms.add(key);
    results.push({
      item: {
        id: nextId(),
        category: 'platform',
        status: modality === 'tentative' ? 'unclear' : 'confirmed',
        title: modality === 'tentative' ? `Tentative platform: ${quote}` : `Platform / Stack: ${quote}`,
        detail: quote,
        decisionKey: 'platform',
        priority: 2,
        evidence: {
          doc: 'request',
          start,
          end,
          text: quote,
        },
        source: 'rules',
      },
      ...(modality === 'tentative'
        ? { questionText: `Should we use "${quote}" or are you open to alternatives?` }
        : {}),
    });
  }

  // 3. Dependencies / Integrations
  const depRx = /\b(?:integrat(?:e|ion)\s+with\s+[A-Za-z0-9 ._-]{2,30}|Stripe|HubSpot|Salesforce|Zapier|Mailchimp|SendGrid|Google Analytics|OAuth|SSO)\b/gi;
  const seenDeps = new Set<string>();
  while ((m = depRx.exec(original)) !== null) {
    const quote = m[0].trim();
    const start = m.index;
    const end = start + quote.length;
    const modality = classifyClauseModality(original, start, end);
    if (modality === 'negated') continue;
    const key = quote.toLowerCase();
    if (seenDeps.has(key)) continue;
    seenDeps.add(key);
    results.push({
      item: {
        id: nextId(),
        category: 'dependency',
        status: modality === 'tentative' ? 'unclear' : 'confirmed',
        title:
          modality === 'tentative'
            ? `Tentative integration: ${quote}`
            : `Integration / Dependency: ${quote}`,
        detail: quote,
        priority: 2,
        evidence: {
          doc: 'request',
          start,
          end,
          text: quote,
        },
        source: 'rules',
      },
      ...(modality === 'tentative'
        ? { questionText: `Is "${quote}" required for launch?` }
        : {}),
    });
  }

  // 4. Acceptance Criteria
  const acRx = /\b(?:acceptance criteria|definition of done|done when|complete when|must pass|WCAG\s*[A-Z]{1,3}|Lighthouse\s*(?:score\s*)?\d+\+?)\b[^.!?\n]{0,80}/gi;
  while ((m = acRx.exec(original)) !== null) {
    const quote = m[0].trim();
    const start = m.index;
    const end = start + quote.length;
    const modality = classifyClauseModality(original, start, end);
    if (modality === 'negated') continue;
    results.push({
      item: {
        id: nextId(),
        category: 'acceptance_criteria',
        status: 'confirmed',
        title: 'Acceptance criteria',
        detail: quote,
        decisionKey: 'definition_of_done',
        priority: 2,
        evidence: {
          doc: 'request',
          start: m.index,
          end: m.index + quote.length,
          text: quote,
        },
        source: 'rules',
      },
    });
    break;
  }

  return results;
}
