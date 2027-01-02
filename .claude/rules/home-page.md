---
paths:
  - "src/components/ContactCard.astro"
  - "src/components/VibeslopNote.astro"
  - "src/components/reusable/CircuitMap.astro"
  - "src/components/reusable/WizardDeoCard.astro"
  - "src/lib/home.ts"
  - "src/pages/index.astro"
  - "src/pages/tech-specs.astro"
---
# The home page, the cards and Tech Specs

| You want to… | Do this |
|---|---|
| Add or change a part of the home page | `src/pages/index.astro`: a chip is a line in `nodes`, and its part is a `<section id>` inside `CircuitMap` (up to 6 chips). Deovandski's words are in `src/lib/home.ts`. Keep it one screen: a page that fills the window is `<Base bodyClass="page-full">` (`site.css`; the home page adds `page-fit`, so on phones the map and the footer fit one screen), and long parts scroll inside their own box. |
| Change what "Vibeslop" explains when it's pressed | `src/components/VibeslopNote.astro`, one note for every place the word is a button. `vibeslop()` in `src/lib/home.ts` makes the button. |
| Change the contact card | `src/components/ContactCard.astro`: the home page's Let's Talk part and the card that pops up from "Work with me" on the course page both show it. The course page's other card is in `CARDS` in `src/lib/course.ts`. |
| Change the card that other sites show for this one | `src/components/reusable/WizardDeoCard.astro`. This repo has the original, and no page here shows it; other repos copy it with the commands at the top of the file. After a change, they run those again. |
| Change Tech Specs | `src/pages/tech-specs.astro` (`/tech-specs/`, laid out like the one on deovandski.com, opened from its card in the home page's Blog/Courses part): how the site works, and why payments, client accounts and the contact form stay on Squarespace. The reasons are Deovandski's (2026-12-23). Numbers are read from the code, never typed in. When what it describes changes (the build, what the browser saves, what is on Squarespace), change it in the same PR. What it says about Squarespace and GitHub Pages comes from the pages it links to: check them again before changing a claim, and keep the note that a compliant service does not remove the company's own PCI duties. |
