import type { DemoScenario, DemoTicketPreset } from './types';

export const DEMO_TICKET_PRESETS: DemoTicketPreset[] = [
  {
    id: 'ticket-timeline',
    label: 'Timeline complaint',
    kind: 'complaint',
    subject: 'Launch milestone still unconfirmed',
    message:
      'DEMO SIMULATION: The brief still lists the launch deadline as To be confirmed even though our team needs a March target.',
  },
  {
    id: 'ticket-scope-review',
    label: 'Scope review',
    kind: 'review',
    subject: 'Confirm mobile & accessibility coverage',
    message:
      'DEMO SIMULATION: Please confirm whether mobile breakpoints and keyboard accessibility checks are included in the quoted scope.',
  },
  {
    id: 'ticket-revisions',
    label: 'Budget & revisions complaint',
    kind: 'complaint',
    subject: 'Revision rounds not specified',
    message:
      'DEMO SIMULATION: We need the exact number of included revision rounds and pricing basis clarified before sign-off.',
  },
];

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'website-redesign',
    label: 'Website redesign',
    projectName: 'Modern Marketing Website',
    clientName: 'Northstar Studio (Demo Client)',
    freelancerName: 'Alex Rivera (Demo Freelancer)',
    originalRequest: 'Build a modern website quickly.',
    replies: {
      complete:
        'We need 5 pages (Home, About, Services, Case Studies, Contact) with a contact form and analytics. Launch deadline is 15 March, budget is $3,500, and our marketing lead will provide copy and images. Hosting on Vercel, 2 rounds of revisions, and Alex approves final sign-off.',
      partial:
        'We need 5 pages with a contact form. Not sure about the exact budget yet, and we will confirm the launch date next week.',
      changeRequest:
        'Actually, we also want a blog section with CMS editing and newsletter signup added to the website.',
    },
    feedbackFixtures: [
      {
        id: 'fb-web-positive',
        label: 'Positive feedback',
        type: 'approved',
        text: 'DEMO SIMULATION: The draft brief captures our initial website request clearly. Ready to answer the remaining questions.',
      },
      {
        id: 'fb-web-feature',
        label: 'Request additional feature',
        type: 'changes_requested',
        text: 'DEMO SIMULATION: Please add a newsletter signup form and basic SEO metadata to the proposed scope.',
      },
      {
        id: 'fb-web-timeline',
        label: 'Clarify timeline',
        type: 'comment',
        text: 'DEMO SIMULATION: We are targeting a launch before our spring event, so let us confirm the exact milestone dates.',
      },
    ],
  },
  {
    id: 'ecommerce-store',
    label: 'Ecommerce project',
    projectName: 'Boutique Online Storefront',
    clientName: 'Cedar & Clay Goods (Demo Client)',
    freelancerName: 'Alex Rivera (Demo Freelancer)',
    originalRequest:
      'We need an ecommerce store with product catalog, shopping cart, and Stripe checkout, but keep the design clean and fast.',
    replies: {
      complete:
        'We need 6 pages including shop, product detail, cart, and checkout on Shopify. Launch by 10 April, budget is $6,000, and we will supply all product photos and descriptions. 2 rounds of revisions included.',
      partial:
        'We have around 40 products and want Stripe checkout on Shopify, but we still need to confirm our launch date and budget.',
      changeRequest:
        'Can we also include customer accounts with order history and discount promo codes?',
    },
    feedbackFixtures: [
      {
        id: 'fb-ecom-positive',
        label: 'Positive feedback',
        type: 'approved',
        text: 'DEMO SIMULATION: Looks good — the catalog and checkout deliverables match what we discussed.',
      },
      {
        id: 'fb-ecom-deliverable',
        label: 'Disagree with deliverable',
        type: 'changes_requested',
        text: 'DEMO SIMULATION: We prefer Shopify over a custom backend so our team can manage inventory easily.',
      },
      {
        id: 'fb-ecom-timeline',
        label: 'Clarify timeline',
        type: 'comment',
        text: 'DEMO SIMULATION: Could we launch the core store first and add wholesale pricing in phase two?',
      },
    ],
  },
  {
    id: 'mobile-app',
    label: 'Mobile application',
    projectName: 'Appointment Booking Mobile App',
    clientName: 'Pulse Clinic (Demo Client)',
    freelancerName: 'Alex Rivera (Demo Freelancer)',
    originalRequest:
      'Build a mobile app for booking appointments with push notifications and user login.',
    replies: {
      complete:
        'Target iOS and Android using React Native with 8 screens. Deadline is 30 May, budget is $9,500, and our clinic manager will provide branding and copy. 2 revision rounds and 30 days post-launch support.',
      partial:
        'We need iOS and Android support with email login and push notifications. Budget and exact deadline are still being reviewed.',
      changeRequest:
        'We would also like calendar sync with Google Calendar and SMS reminders for patients.',
    },
    feedbackFixtures: [
      {
        id: 'fb-app-positive',
        label: 'Positive feedback',
        type: 'approved',
        text: 'DEMO SIMULATION: Clear breakdown of the booking app and open questions.',
      },
      {
        id: 'fb-app-feature',
        label: 'Request additional feature',
        type: 'changes_requested',
        text: 'DEMO SIMULATION: Please add patient intake forms and appointment rescheduling to the feature list.',
      },
      {
        id: 'fb-app-deliverable',
        label: 'Disagree with deliverable',
        type: 'changes_requested',
        text: 'DEMO SIMULATION: We need both iOS and Android store submissions included in the deliverables.',
      },
    ],
  },
];

export const DEFAULT_SCENARIO_ID = 'website-redesign';

export function getScenarioById(id: string): DemoScenario {
  return DEMO_SCENARIOS.find((s) => s.id === id) ?? DEMO_SCENARIOS[0]!;
}
