// The blog's topics, and the one place its posts are read and sorted. Used by src/content.config.ts, src/pages/blog/
// and src/components/PostList.astro.
import type { CollectionEntry } from 'astro:content';

/** Every topic a post can have, in the order the blog lists them. The key goes in a post's `topics`, and is its address:
 *  /blog/topic/<key>/. To add a topic, add a line. A topic's page, and its card on the home page, are built once it has a published post. */
export const TOPICS = {
  'ai': { label: 'AI', about: 'Posts about AI.' },
  'vibe-coding': { label: 'Vibe coding', about: 'Posts about vibe coding.' },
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
