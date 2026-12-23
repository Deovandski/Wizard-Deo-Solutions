// Content collections: folders of Markdown files with a checked shape. Big repos keep their content here.
// Add a collection by adding a folder under src/content/ and an entry below; `npm run check` validates every file.
import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { TOPIC_IDS } from './lib/blog';
import { LEVEL_IDS } from './lib/course';

// One folder per post: src/content/blog/<address>/index.md, with the post's pictures next to it.
const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    /** One line under the title. */
    subtitle: z.string().optional(),
    /** For the list of posts, search engines and link previews. */
    description: z.string(),
    date: z.coerce.date(),
    author: z.string().default('Deovandski Skibinski Junior'),
    /** One or more keys of TOPICS in src/lib/blog.ts. */
    topics: z.array(z.enum(TOPIC_IDS)).min(1),
    draft: z.boolean().default(false),
  }),
});

// The prompt engineering course: one file per lesson, named after the lesson's address.
const course = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/course' }),
  schema: z.object({
    title: z.string(),
    /** The lesson's claim in a sentence or two: under the title, in the list of lessons, for search engines and link previews. */
    description: z.string(),
    /** A key of LEVELS in src/lib/course.ts, in quotes. */
    level: z.enum(LEVEL_IDS),
    /** Its place in the level: 1, 2, 3… */
    lesson: z.number().int().positive(),
    /** Blog posts to read next, by folder name. A name that doesn't exist stops the build. */
    readNext: z.array(reference('blog')).default([]),
    /** A link shown as a card between the lesson and its quiz. */
    card: z.strictObject({ href: z.url({ protocol: /^https$/ }), title: z.string(), text: z.string() }).optional(),
    /** The quiz under the lesson: three questions, answered by the lesson's own text. The build mixes the answers (quizOf in src/lib/course.ts). */
    quiz: z.array(z.strictObject({
      q: z.string(),
      right: z.string(),
      wrong: z.array(z.string()).min(2).max(3),
      /** Shown under a right answer. */
      why: z.string(),
    })).length(3),
  }),
});

// Picked from a LinkedIn export by tools/linkedin.ts (docs/LINKEDIN.md). Text is a list of lines; '' is an empty line.
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional();
const words = { date: day, lang: z.string().optional(), text: z.array(z.string()).min(1) };
const recommendations = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/recommendations' }),
  schema: z.strictObject({ name: z.string(), jobTitle: z.string().optional(), company: z.string().optional(), ...words }),
});
const linkedinPosts = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/linkedin-posts' }),
  schema: z.strictObject({ link: z.url({ protocol: /^https$/, hostname: /(^|\.)linkedin\.com$/ }).optional(), ...words }),
});

export const collections = { blog, course, recommendations, linkedinPosts };
