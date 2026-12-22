// Content collections: folders of Markdown files with a checked shape. Big repos keep their content here.
// Add a collection by adding a folder under src/content/ and an entry below; `npm run check` validates every file.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notes' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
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

export const collections = { notes, recommendations, linkedinPosts };
