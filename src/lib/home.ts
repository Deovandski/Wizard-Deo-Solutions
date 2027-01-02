// The words of the home page (src/pages/index.astro). They are Deovandski's, from the Squarespace site (PHILOSOPHY and
// FOUNDER_STORY say what changed): change them only when he asks.
import { url } from './site';

/** The id of the note that explains vibeslop (src/components/VibeslopNote.astro). */
export const VIBESLOP_NOTE = 'vibeslop-note';
/** The word as a small button that opens the note (Deovandski, 2027-01-02, #83). */
const vibeslop = (word: string): string => `<button type="button" class="note-open" popovertarget="${VIBESLOP_NOTE}">${word}</button>`;

/** As HTML. WizardDeoCard, the card for Deovandski's other sites, has the same words: change both (a component that other repos copy can't import this). */
export const HEADLINE = `${vibeslop('Vibeslop')} fixer! From F&amp;O to PHP and React.js, Deo is here to make it happen!🧙`;

/** Dollars an hour, and the smallest amount of time billed. */
export const RATE = 109;
export const RATE_STEP = 0.5;

/** Our philosophy: one collapsible point each, paragraphs as HTML. Claude made the Squarespace texts punchier, and
 *  Deovandski picked all of them on 2026-12-23. `websites` puts the WEBSITES table under the paragraphs. */
export const PHILOSOPHY: { title: string; paragraphs: string[]; websites?: boolean }[] = [
  {
    title: 'Async Availability',
    paragraphs: [
      'Got an issue your in-house devs can’t crack? Or a task that keeps sliding down the list? Send it our way. We do ad hoc support across many tech stacks, mostly X++, React.js, C# and PHP.',
      // Deovandski asked for this line on 2027-01-02: the other stacks in WEBSITES, below. Change both.
      'We also work with .NET, WPF, TypeScript, JavaScript, HTML, CSS, Astro, Python, Rust, WebAssembly, WebGL, WebLLM, Transformers.js, Godot and Squarespace.',
    ],
  },
  {
    // Deovandski asked for this one on 2027-01-02. The first two paragraphs are his words with the grammar fixed; the last one moved here from Async Availability.
    title: 'F&O Development',
    paragraphs: [
      'You provide the dev box and the developer account, and you manage access. You own the code. Want to provide a laptop for even more controlled access? Sure thing!',
      'We work best when you have a DevOps person on your side to coordinate deployments, but we can help if you’re struggling with that.',
      'Need 24/7 F&amp;O support, or have nobody in-house to run the system? Consider a company like Stoneridge Software. It was our CEO’s stepping stone to becoming an F&amp;O-certified technical architect.',
    ],
  },
  {
    title: 'AI is a tool, not the solution',
    paragraphs: [
      'AI is a tool, just like the internet. We use it where it saves time and money, not because it’s the hot new thing.',
      `Stuck with ${vibeslop('vibe slop')}? We specialize in fixing it, because we know how to get the most out of AI tooling!`,
      'Claude Code is our favorite coding sidekick.',
      // Deovandski's words (2026-12-23, and 2027-01-02 with the other websites), with the grammar fixed.
      'The architecture of this very website, and of many others our CEO built, is a perfect example of using the best tools for the job. See in depth how we roll:',
    ],
    websites: true,
  },
  {
    title: 'Long term friends and partners',
    paragraphs: [
      'We’re in it for the long run. We help each other grow, and nothing beats a partner who’s happy with what we built together!',
    ],
  },
  {
    title: 'Straight to the point!',
    paragraphs: [
      'Software should make life easier. We like money, but we’ll still tell you when a requirement is unfeasible, creates <strong>massive technical debt</strong>, or burns your budget.',
      'If something threatens your architecture’s long-term health, we’ll find alternatives and summon more wizards to evaluate third-party tools. Less custom code, less maintenance.',
      'The goal: the strongest solution for your business needs, your technical realities, and the best tools available.',
    ],
  },
];

/** The table under "AI is a tool, not the solution" (Deovandski, 2027-01-02): the websites he picked, with the names he
 *  gave them. Each links to its own Tech Specs, and its stack comes from that page and the code. No version numbers,
 *  so a row stays true when a site updates its tools. A new tool also goes in Async Availability, above. */
export const WEBSITES: { name: string; href: string; text: string }[] = [
  { name: 'Wizard Deo Solutions', href: url('tech-specs/'), text: 'Astro, TypeScript, Squarespace' },
  { name: 'Vraki Atlas', href: 'https://atlas.husbandoutworld.com/tech-specs/', text: 'Astro, TypeScript' },
  { name: 'HusbandOutWorld', href: 'https://www.husbandoutworld.com/tech-specs/', text: 'Python, Astro' },
  { name: 'Deovandski', href: 'https://deovandski.com/tech-specs/', text: 'Astro, TypeScript' },
  { name: 'Wanderer', href: 'https://wanderer.husbandoutworld.com/tech-specs/', text: 'Rust, WebAssembly, WebGL 2, Astro, TypeScript' },
  { name: 'SoundAlike', href: 'https://soundalike.husbandoutworld.com/tech-specs/', text: 'Astro, TypeScript, WebLLM, Transformers.js' },
  { name: 'Sinoi the Fisherman', href: 'https://sinoi.husbandoutworld.com/tech-specs.html', text: 'Godot, GDScript, Python, HTML' },
  { name: 'LED Framework', href: 'https://deovandski.github.io/Deo-s-Framework16-LED-Matrix-Manager/tech-specs/', text: 'C#, .NET, WPF, HTML, CSS, JavaScript' },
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
