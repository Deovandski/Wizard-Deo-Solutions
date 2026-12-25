// Shared helpers for pages and components.
import config from '../../site.config.json' with { type: 'json' };

export const site = config;

// One source for what the site says about itself. Pages, the layout and the app manifest read these; don't type them
// again anywhere (see "One source" in CLAUDE.md). `npm run init -- <repo> --name "…"` fills in SITE_NAME.
/** The site's name: header, home page, browser tab and installed app. */
export const SITE_NAME = 'Wizard Deo Solutions';
/** One or two sentences: the home page's description for search engines and link previews, and the app's. */
export const SITE_DESCRIPTION = 'Wizard Deo Solutions offers expert software development services including D365 F&O, C#, React.js, PHP, and solution architecture with a focus on long-term partnership and practical AI use.';
/** What a shared link shows (LinkedIn, WhatsApp, Discord…): a 1200 × 630 picture in public/, made from
 *  tools/link-preview.html by `npm run link-preview`, and its description. A changed picture gets a new name, because
 *  LinkedIn and others keep the picture they saved under the old one. */
export const LINK_PREVIEW = { src: 'link-preview-vibe-code-fixer.jpg', alt: 'Vibe code fixer! The Wizard Deo Solutions cat zaps red bugs with a crystal staff, on a circuit map with D365 F&O, React.js, C#, PHP, Architecture and Technical Blogs' };
/** Browser bar and app colour: the icon's background. CSS can't import this, so --night in site.css repeats it. */
export const THEME_COLOR = '#000000';
/** localStorage key for Settings. Base.astro puts it on <html data-store>, where its inline script and
 *  src/scripts/settings.ts both read it. */
export const STORAGE_KEY = 'Wizard-Deo-Solutions-site';

/** The base path without a trailing slash: "/Wizard-Deo-Solutions", or "" at a domain root. */
export const BASE = (config.base || '').replace(/\/$/, '');

/** A link inside the site: url('notes/') -> "/Wizard-Deo-Solutions/notes/". tools/i18n.ts moves these into each language. */
export function url(path = ''): string {
  return `${BASE}/${path.replace(/^\//, '')}`;
}

/** The repository on GitHub, for "source" and "issues" links. */
export const REPO_URL = 'https://github.com/Deovandski/Wizard-Deo-Solutions';

/** The back office on Squarespace: the contact form, invoices and client accounts. If it ever moves, change it here. */
const BACK_OFFICE = 'https://billing.wizarddeosolutions.com';

/** How to reach the company. The home page and the Privacy page read these. */
export const COMPANY = {
  legalName: 'Wizard Deo Solutions, LLC',
  address: ['Wizard Deo Solutions PMB: 17646240', '3523 45th St. S', 'Suite 100', 'Fargo, ND 58104'],
  email: 'Deovandski@wizarddeosolutions.com',
  /** The company's SIC code (US industry code): Computer Programming Services. For forms and records; no page shows it. */
  sic: '7371',
  /** The F&O posts Deovandski wrote while he worked at Stoneridge Software. They are Stoneridge's: link, don't copy. */
  stoneridgeBlogs: 'https://stoneridgesoftware.com/author/deovandskis/',
  linkedin: 'https://www.linkedin.com/in/deovandski',
  blog: 'https://deovandski.com/',
  /** The contact form stays on Squarespace. The part after # is the form's place on that page. */
  contactForm: `${BACK_OFFICE}/#block-8510f64e2f90849cf2ba`,
  /** Where clients sign in. It's /account/login because /login alone is a missing page on Squarespace. */
  login: `${BACK_OFFICE}/account/login`,
};

/** The header menu (NavMenu in Base.astro): a row of links on wide screens, a drop-down on phones. Add a page by adding
 *  a file under src/pages/ and, if it belongs in the menu, a line here. An empty list shows no menu at all.
 *  Only Login is left in it (Deovandski, 2026-12-23): Privacy is in the footer, Blog is a chip on the home page, and Tech
 *  Specs and GitHub are cards in that Blog part. */
export const NAV: { href: string; label: string }[] = [
  { href: COMPANY.login, label: 'Login' },
];

/** Is this menu link the page you're on? A link to a page matches that page and the pages under it (Notes is current
 *  on /notes/first-note/); the home link only matches the home page. Links to a #section or another site never do. */
export function isCurrent(href: string, pathname: string): boolean {
  if (href.includes('#') || /^[a-z]+:/i.test(href)) return false;
  const path = (p: string) => p.replace(/\/?$/, '/');
  return path(href) === url() ? path(pathname) === url() : path(pathname).startsWith(path(href));
}
