// The blog's topics, and the one place its posts are read and sorted. Used by src/content.config.ts, src/pages/blog/
// and src/components/PostList.astro.
import type { CollectionEntry } from 'astro:content';

/** Every topic a post can have, in the order the blog lists them. The key goes in a post's `topics`, and is its address:
 *  /blog/topic/<key>/. To add a topic, add a line. A topic's page, and its card on the home page, are built once it has a published post.
 *
 *  Which one a post gets (Deovandski picked this split on 2026-12-23, so that AI isn't on every post):
 *  - ai: the post is about AI itself (running a model, checking its answers, a repo set up for AI agents). "An AI helped build it" isn't enough.
 *  - prompt-engineering: it teaches what to say to an AI, as a message or a written rule.
 *  - testing: finding out what is broken, by a test, a person or a bug report.
 *  - websites: building, moving or running a website.
 *  - vibe-coding: building software with AI, when prompt-engineering, testing and websites don't fit.
 *  - rules, agensi, fo, power-platform: added next to the others whenever they apply. */
export const TOPICS = {
  'ai': { label: 'AI', about: 'Posts about AI.' },
  'prompt-engineering': { label: 'Prompt Engineering', about: 'Posts about what to say to an AI.' },
  'vibe-coding': { label: 'Vibe coding', about: 'Posts about vibe coding.' },
  'testing': { label: 'Testing', about: 'Posts about finding what is broken.' },
  'websites': { label: 'Websites', about: 'Posts about building and running a website.' },
  'rules': { label: 'Rules', about: 'Posts about rules for AI coding agents.' },
  'agensi': { label: 'Agensi.IO', about: 'Posts about Agensi.IO.' },
  'fo': { label: 'F&O', about: 'Posts about Dynamics 365 Finance & Operations.' },
  'power-platform': { label: 'Power Platform', about: 'Posts about Microsoft Power Platform and Dataverse.' },
} as const;

export type Topic = keyof typeof TOPICS;
export const TOPIC_IDS = Object.keys(TOPICS) as [Topic, ...Topic[]];

export type Post = CollectionEntry<'blog'>;

/** Leaves out drafts and puts the newest first (a post's date is only for this order; no page shows it): published(await getCollection('blog')). */
export const published = (posts: Post[]): Post[] =>
  posts.filter((p) => !p.data.draft).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());

/** How many of these posts are about a topic. */
export const postCount = (posts: Post[], topic: Topic): number => posts.filter((p) => p.data.topics.includes(topic)).length;
