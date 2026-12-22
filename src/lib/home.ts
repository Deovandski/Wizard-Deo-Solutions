// The words of the home page that are used in more than one place: the circuit map (src/pages/index.astro) and the
// Fix the slop minigame (src/pages/fix-the-slop.astro), which shows them as the repaired page. They are Deovandski's,
// from the Squarespace site: change them only when he asks.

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
