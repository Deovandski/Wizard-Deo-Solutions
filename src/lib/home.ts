// The words of the home page (src/pages/index.astro). They are Deovandski's, from the Squarespace site (FOUNDER_STORY and
// CERTIFICATIONS say where they come from): change them only when he asks.

export const HEADLINE = 'Vibeslop fixer! From F&O to PHP and React.js, Deo is here to make it happen!🧙';

/** Dollars an hour, and the smallest amount of time billed. */
export const RATE = 109;
export const RATE_STEP = 0.5;

/** Our philosophy: one collapsible point each, paragraphs as HTML. */
export const PHILOSOPHY: { title: string; paragraphs: string[] }[] = [
  {
    title: 'Async Availability',
    paragraphs: [
      'Our business provides ad hoc support across many technology stacks, with a focus on x++, React.js, C# &amp; PHP.',
      'We are your go-to contact for complex issues your in-house devs can’t solve, or for lower-priority items you don’t need on a tight deadline.',
      'If you need 24/7 F&amp;O support or don’t have in-house personnel to support the system, consider companies like Stoneridge Software. They were the CEO’s stepping stone to becoming an F&amp;O-certified technical architect.',
    ],
  },
  {
    title: 'AI is a tool, not the solution',
    paragraphs: [
      "AI, like the internet itself, is a tool. We will use it to increase efficiency and cut costs, but we won't push it on everything without a second thought just because it’s the new hot thing everyone talks about.",
      'That is why we also specialize in fixing vibe slop! We know how to get the most out of AI tooling!',
      'Claude Code is our favorite tool to assist with coding.',
    ],
  },
  {
    title: 'Long term friends and partners',
    paragraphs: [
      'We’re here long-term, and we want to connect and help each other grow! It brings us satisfaction to collaborate and have a partner happy to see the fruits of our labor!',
    ],
  },
  {
    title: 'Straight to the point!',
    paragraphs: [
      'Software should make life easier. We like money, but we’ll still tell you when a requirement is unfeasible, creates <strong>massive technical debt</strong>, or wastes development budget.',
      'If something threatens the long‑term health of your architecture, we’ll help you assess the fit, explore alternatives, and bring in additional wizards to evaluate third‑party tools that reduce custom code and maintenance.',
      'Our goal is simple: deliver the strongest solution using your business needs, technical realities, and the best tools available.',
    ],
  },
];

/** CEO & Founder: Deo's short story, paragraphs as HTML. Every fact comes from deovandski.com (Family, Miku, Dev, Author
 *  and Multilingual tabs, Deovandski/Deovandski); Claude put it together and Deo reviews it (asked for 2026-12-22). */
export const FOUNDER_STORY: string[] = [
  'I was born in a gold mine in the Brazilian Amazon, in a family that came from nothing. My parents fought tooth and nail to give me a chance they never had, and I took full advantage of it: I came to the United States for college, and Fargo, North Dakota, has been my hometown since 2013.',
  'Today I’m a Senior Software Engineer and Dynamics 365 F&amp;O Architect, fully bilingual in English and Portuguese, and I run Wizard Deo Solutions. I’m also the author of the <span translate="no">#HusbandOutWorld</span> light novels, a game maker, mentor, world traveler and cat dad.',
];

/** CEO & Founder: the certifications Deovandski picked (2026-12-22), in his order. Names, dates (YYYY-MM) and Microsoft's
 *  links to check them come from his LinkedIn export (Certifications.csv). */
export const CERTIFICATIONS: { name: string; issuer: string; date: string; href: string }[] = [
  {
    name: 'Power Platform Solution Architect Expert',
    issuer: 'Microsoft Certified',
    date: '2025-10',
    href: 'https://learn.microsoft.com/api/credentials/share/en-us/Deovandski/6ED94FBC1A1AA493?sharingId=EDF36AA6C908CCD5',
  },
  {
    name: 'Dynamics 365: Finance and Operations Apps Solution Architect Expert',
    issuer: 'Microsoft Certified',
    date: '2024-08',
    href: 'https://learn.microsoft.com/api/credentials/share/en-us/Deovandski/7BD9D07CFCDB1782?sharingId=EDF36AA6C908CCD5',
  },
  {
    name: 'Azure Developer Associate',
    issuer: 'Microsoft Certified',
    date: '2026-05',
    href: 'https://learn.microsoft.com/api/credentials/share/en-us/Deovandski/B072CFACF03D9AFC?sharingId=EDF36AA6C908CCD5',
  },
];
