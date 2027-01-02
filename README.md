# Wizard Deo Solutions

[![Group](https://raw.githubusercontent.com/Deovandski/Wizard-Deo-Solutions/badges/group.svg)](https://github.com/Deovandski/Repo-Badges#who-uses-it) [![Tests](https://raw.githubusercontent.com/Deovandski/Wizard-Deo-Solutions/badges/tests.svg)](https://github.com/Deovandski/Wizard-Deo-Solutions/actions/workflows/ci.yml) [![Coverage](https://raw.githubusercontent.com/Deovandski/Wizard-Deo-Solutions/badges/coverage.svg)](https://github.com/Deovandski/Wizard-Deo-Solutions/actions/workflows/ci.yml)

<img src="src/assets/home/wizard-deo-solutions-logo.jpg" width="240" alt="A cartoon black and white cat in a blue wizard hat, holding a crystal staff, over the words Wizard Deo Solutions">

The website of [Wizard Deo Solutions](https://www.wizarddeosolutions.com/), Deovandski's software company: Dynamics 365 F&O, C#, React.js, PHP and solution architecture.

It moved here from Squarespace in December 2026. The **contact form**, **invoicing** and **client accounts** stay on Squarespace, and this site links to the form and to the login.

## How it is built

- Astro and TypeScript, published on GitHub Pages. The reasons are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
- The home page is `src/pages/index.astro`: one screen, a circuit map whose chips open each part. Its words are in that file and in `src/lib/home.ts`.
- **Minigames** on the home page offers two games: **Bugs vs. Wizard** (`src/pages/bugs-vs-wizard.astro`), where you guard five servers lane by lane, and **Bug storm** (`src/pages/bug-storm.astro`), where bugs come from every side. They replaced Fix the slop, and its address leads to them.
- The company's address, email, SIC code and links are in `COMPANY` in `src/lib/site.ts`.
- [Tech Specs](src/pages/tech-specs.astro) (`/tech-specs/`) explains how the site works and why payments, client accounts and the contact form stay on Squarespace.
- Blog posts are Markdown files in `src/content/blog/`, and the lessons of the free prompt engineering course (`/prompt-course/`) are in `src/content/course/`.
- The site is set up for 15 languages. Everything is translated, blog posts and the course included, except the recommendations, which stay as their authors wrote them. A new post is in English until its translations follow ([.claude/rules/translations.md](.claude/rules/translations.md)).
- Every build also writes `llms.txt`, a Markdown copy of each page and `sitemap.xml`.
- A shared link shows `public/link-preview-vibe-code-fixer.jpg`. To change it, edit `tools/link-preview.html` and run `npm run link-preview`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Live English site while editing |
| `npm run check` | Type check: TypeScript, `.astro` files, content schemas |
| `npm run build` | Astro builds `dist/`, then every language goes into `_site/` |
| `npm run preview` | Serves `_site/` at the base path, the way GitHub Pages does |
| `npm run i18n -- status` | How much of each language is translated (`todo`, `apply`, `prune`, `rehash` too) |
| `npm test` | Tests the LinkedIn import on made-up data, the stored translations, the rules in `.claude/rules/`, the workflows' time limits and a move to another address |
| `npm run template:diff` | Which shared files differ from the [repository template](https://github.com/Deovandski/Deovandski-repo-template) |
| `npm run test:report` | The same tests, plus how much of the code they run. The badges at the top show both numbers, drawn by [Repo-Badges](https://github.com/Deovandski/Repo-Badges) |
| `npm run perf` | What each page costs a visitor, against `perf-budget.json` |
| `npm run photos:strip-gps` | Takes the location out of every picture; run it before committing a photo (`-- --check` only looks) |

## Disclosure

Built with Claude (Anthropic) from Deovandski's site and [repository template](https://github.com/Deovandski/Deovandski-repo-template). See [AI-DISCLOSURE.md](AI-DISCLOSURE.md).

## License

[MIT](LICENSE) for the code, © 2026 Deovandski Skibinski Junior. The name, logo, photos and business text are not covered.
