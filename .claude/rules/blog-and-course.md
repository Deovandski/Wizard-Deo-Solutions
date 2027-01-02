---
paths:
  - "src/content/**"
  - "src/content.config.ts"
  - "src/lib/blog.ts"
  - "src/lib/course.ts"
  - "src/components/LinkedInSections.astro"
  - "src/pages/blog/**"
  - "src/pages/prompt-course/**"
  - "tools/linkedin/**"
---
# Blog posts, course lessons and LinkedIn

| You want to… | Do this |
|---|---|
| Add a blog post | A folder in `src/content/blog/` named after the post's address, with an `index.md` and the post's pictures next to it (`![alt text](./picture.png)`). The top of the file needs `title`, `description`, `date` and `topics` (keys of `TOPICS` in `src/lib/blog.ts`); `subtitle` and `draft: true` are optional. Fence X++ code as ` ```xpp `. The comment above `TOPICS` says which topics a post gets. A new topic is a line in `TOPICS`. |
| Add or change a course lesson | A file in `src/content/course/`, named after the lesson's address (`/prompt-course/<name>/`). The top needs `title`, `description` (the lesson's claim), `level` (a key of `LEVELS` in `src/lib/course.ts`, in quotes; a `bonus` lesson doesn't count for the certificate), `lesson` (its place in the level) and `quiz` (three questions that the lesson itself answers: `q`, `right`, `wrong`, `why`; the build mixes the answers, and a changed lesson needs its quiz read again); `readNext` lists blog posts by folder name, and `card` (a key of `CARDS` in `src/lib/course.ts`) shows that card before the quiz. Keep research and Deovandski's own examples apart, say when a source is a company's advice or was only read as a summary, and ask him before quoting a private chat. His messages go in a ` ```deo ` box, exactly as he sent them, typos included (his call, 2026-12-23); each of those boxes gets the (!) on its corner by itself (`NoteBadge`, words in `COURSE.typedNotice`). |
| Update the LinkedIn recommendations | [docs/LINKEDIN.md](../../docs/LINKEDIN.md): `npm run linkedin -- review <export>`, **Deo picks**, then `npm run linkedin -- publish`. Never commit the export, never tick for him, and don't edit the words in `src/content/recommendations/`. `LinkedInSections.astro` shows them. LinkedIn posts aren't shown (Deovandski, 2026-12-22). |
