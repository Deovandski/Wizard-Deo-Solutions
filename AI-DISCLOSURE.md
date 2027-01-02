# AI Disclosure

This repository was built with an AI assistant, **Claude** (by Anthropic), working from Deovandski's originals and direction. This page says plainly which parts are human work, which parts the AI wrote, and how the two fit together. Keep it up to date as the project grows.

## The short version
- **The business and its words are human-made.** The services, the rates, the philosophy and the text of the home page are Deovandski Skibinski Junior's. They come from the company's Squarespace site, most of them word for word. The two exceptions are the philosophy, which the AI made punchier at his ask, and the short story under CEO & Founder. Both are in the table below.
- **The logo and photos come from the same site.** Deovandski supplied them. The AI only resized and converted them.
- **Most blog posts are drafted by the AI** from Deovandski's own projects and direction. The table below says which.
- **Some things are AI-written, and they're labeled.** The website's code and its own text (menus, buttons, picture descriptions, the Privacy page), the build and translation tools, and the docs.
- **The translations are AI-written, and every translated page says so.** The website is offered in Chinese, Japanese, Portuguese, Spanish, Arabic, Korean, Malay, Thai, German, Vietnamese, Italian, French, Hindi and Indonesian. Claude translated the English ahead of time (not machine translation on the fly), following the author's rules: names are written by sound, never translated. Each translated page carries a banner saying it was AI-translated from the original, with a link to the English. English is the source; if a translation and the English disagree, the English wins.
- **A human decides.** Deovandski directs the work, sets the rules and chooses what gets committed.

## Attribution statement
Modeled on the questions in IBM's [AI Attribution Toolkit](https://www.research.ibm.com/blog/AI-attribution-toolkit) (what AI was used, what it contributed, how much humans shaped it, and who is accountable):

> **AI system:** Claude, a large language model by Anthropic, used as an assistant with access to the repository files (December 2026).
> **Human contribution:** the business, its text, logo and photos, the design of the original site, the rules, and review of the pull requests.
> **AI contribution:** rebuilding the Squarespace page in code; coding the website and its tools; translating the interface text; writing the docs.
> **Human modification:** Deovandski reviews and requests changes.
> **Accountability:** Deovandski Skibinski Junior.

## File by file

| Path | Where it comes from | What the AI did |
|---|---|---|
| [src/](src) | The text, colours and typefaces of the Squarespace site. Deovandski picked the circuit map layout and the minigames from ideas the AI proposed. | Designed and coded the home page's layout, and coded the components, pages, the Settings menu (Language, Text size) and the styles. The site's own interface text is AI-written. |
| `FOUNDER_STORY` in [src/lib/home.ts](src/lib/home.ts), the story under CEO & Founder | Deovandski's own words and facts on [deovandski.com](https://deovandski.com/) and in a LinkedIn post about him that he supplied. He asked for it and reviews it. | **Drafted by the AI**: picked the facts, shortened them and joined them. |
| `PHILOSOPHY` in [src/lib/home.ts](src/lib/home.ts) and the first line of Services, under Our philosophy | Deovandski's own texts from the Squarespace site, the line about this website's architecture that he asked for, and what he wrote for F&O Development. | **Rewritten by the AI** to be shorter and punchier. He read the new versions and picked them. In F&O Development and the line above the websites, the AI only fixed the grammar of his new text. He picked the websites in the table; the AI looked up what each is built with. |
| [src/components/VibeslopNote.astro](src/components/VibeslopNote.astro), the note behind "Vibeslop" on the home page | Deovandski's idea, and his view that AI is a tool. He reviews the text. | **Drafted by the AI.** |
| [src/content/blog/](src/content/blog) | Posts and screenshots supplied by Deovandski (the first one as a Word document). | Converted to Markdown, with the descriptions and picture alt texts written by the AI. Corrections to a post are listed in the pull request that makes them. |
| [src/content/blog/](src/content/blog), the posts dated December 22, 2026 and later | Deovandski's public repositories: their code, rules, decisions and history. He picked the subjects from a list the AI proposed, and gave direction on the drafts. | **Drafted by the AI** in the structure of his first post, then checked against the repositories and the pages they link to. Each is published when he merges its pull request. |
| [src/content/course/](src/content/course), the prompt engineering course | Deovandski's idea and levels, his own messages to AI (he approved every quote from a private chat), and the published studies each lesson links to. | **Drafted by the AI** in his voice, from an outline he approved: researched the studies, picked the examples, and wrote the exercises and the quizzes. The lesson plan, the quizzes and the certificate are his idea, built by the AI. It goes online when he merges its pull request. |
| [src/pages/tech-specs.astro](src/pages/tech-specs.astro), the Tech Specs page | Deovandski's decision to split the site and his reasons for it, and the layout of the Tech Specs page on [deovandski.com](https://deovandski.com/tech-specs/). | **Drafted by the AI** in his voice, then checked against this repository and the Squarespace and GitHub pages it links to. |
| [src/components/reusable/BugStorm.astro](src/components/reusable/BugStorm.astro) and [bug-storm/](src/components/reusable/bug-storm) | Deovandski's idea: his cat in the middle, casting spells at red bugs from every side, like Asteroids. He approved it after playing a prototype. The cat is the one from the company logo. | Designed and coded the Bug storm minigame, drew the bugs in code, made the sounds in code, and named the bugs and the spells. The game draws moving eyes over the cat's picture. |
| [src/components/reusable/BugsVsWizard.astro](src/components/reusable/BugsVsWizard.astro) and [bugs-vs-wizard/](src/components/reusable/bugs-vs-wizard) | Deovandski's idea: lanes like Plants vs. Zombies, his cat defending a company's servers from bugs, and defenses that show what the company does. He approved a prototype. | Designed and coded the game, drew the bugs, guardrails and servers in code, and wrote the names and what the cat says. |
| [tools/](tools) | `i18n.ts` is a TypeScript port of [HusbandOutWorld's](https://github.com/Deovandski/HusbandOutWorld) `tools/i18n.py`. | Written by the AI. |
| [src/assets/games/](src/assets/games) | Screenshots of the minigames. | Taken by the AI. The cat in them is the logo's. |
| [src/assets/home/](src/assets/home) | The logo and photos on the Squarespace site, supplied by Deovandski. | Logo made smaller and converted from PNG to JPEG. The cat on the home page and in the minigames is cut out of the logo, not redrawn. The photos are unchanged. |
| [public/icons/](public/icons) | The company logo. | Cropped to a square and converted to app icons. |
| [public/link-preview-vibe-code-fixer.jpg](public/link-preview-vibe-code-fixer.jpg) | The cat from the company logo, the site's typefaces, words from the site's description, and Deovandski's idea: the circuit map and "vibe code fixer". | Laid out by the AI in HTML and CSS, with the map, the bugs and the spell drawn in code (`tools/link-preview.html`). |
| [public/prompt-engineering-course.jpg](public/prompt-engineering-course.jpg) | Deovandski's idea, the cat from the company logo and the site's typefaces. | Written and laid out by the AI in HTML and CSS (`tools/course-card.html`). |
| [content/i18n](content/i18n) | The website's English. | **Translated by the AI**, segment by segment. Name spellings in each `glossary.json` follow the author's rule (by sound, never translated) and match HusbandOutWorld's. |
| [.github/](.github) | The workflows of Deovandski's other repositories. | Written by the AI. |
| [README.md](README.md), [CLAUDE.md](CLAUDE.md), [.claude/rules/](.claude/rules), [docs/](docs), [PRIVACY.md](PRIVACY.md), [SECURITY.md](SECURITY.md), this page | Patterns from Deovandski's other repositories. | Written by the AI, from [Deovandski-repo-template](https://github.com/Deovandski/Deovandski-repo-template). |

## Contributing
PRs are welcome, with or without AI help. If you used AI for a contribution, say so in the PR description and add a line to the table above.

Every issue, pull request or suggested code from anyone other than Deovandski is flagged (the `needs-deo-interview` label) for him to talk with you first. Nobody, human or agent, runs its code until he has reviewed and approved it.

© Deovandski Skibinski Junior.
