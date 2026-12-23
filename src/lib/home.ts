// The words of the home page (src/pages/index.astro). They are Deovandski's, from the Squarespace site (FOUNDER_STORY says
// where it comes from): change them only when he asks.
import { url } from './site';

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
      // Deovandski asked for this line on 2026-12-23. The page it links to explains the site's architecture.
      `The architecture of this very website is a perfect example of using the best tools for the job. <a href="${url('tech-specs/')}">See in depth how we roll!</a>`,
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

/** CEO & Founder: Deo's short story, paragraphs as HTML. The facts and most of the words are his, from deovandski.com
 *  (Family, Miku, Dev, Author and Multilingual tabs) and from a LinkedIn post about him that he sent on 2026-12-22.
 *  The 701x line is his too; "beef cattle" is what 701x calls its industry (press release, 2026-06-01).
 *  Claude put them together and Deo reviews it. */
export const FOUNDER_STORY: string[] = [
  'I was born in a gold mine in the Brazilian Amazon, in a family that came from nothing. My parents fought tooth and nail to give me a chance they never had, and I took full advantage of it: I came to the United States for college, and stayed. Fargo, North Dakota, has been my hometown since 2013, and voluntarily spending weekends ice fishing was not on my childhood bingo card.',
  'I’ve spent my career in software development, architecture and consulting, across retail, manufacturing, supply chain, agriculture and ERP systems. I built large-scale retail solutions at Scheels and partnered with agriculture clients at Stoneridge Software. Then I launched Wizard Deo Solutions, to keep learning from organizations across many industries. I also joined 701x to shake up the beef cattle industry: they use cutting-edge technology, in both software and hardware, to advance humanity.',
  'Today I’m a Senior Software Engineer and Dynamics 365 F&amp;O Architect, fully bilingual in English and Portuguese. Outside of technology, I’m the author of the <span translate="no">#HusbandOutWorld</span> light novels, a game maker, mentor, world traveler and cat dad.',
];

/** The taglines of the cards under the line in the Blog part (2026-12-23). Tech Specs is in Deovandski's words. The
 *  Stoneridge one is his, with the grammar fixed and made punchier at his ask. The GitHub one is Claude's. */
export const TECH_SPECS_LINE = 'Explore the technical architecture of this very website!';
export const GITHUB_LINE = 'Look under the hood! All the code behind this website is open source.';
export const STONERIDGE_LINE = 'Where Deo was summoned into the F&O world, and went from “What’s X++?” to certified architect in 3 years and 9 months!';
