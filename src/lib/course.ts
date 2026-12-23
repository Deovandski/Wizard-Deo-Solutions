// The prompt engineering course: its name, its levels, and the one place its lessons are put in order. Used by
// src/content.config.ts, src/pages/prompt-course/ and the Prompt Engineering topic page.
import type { CollectionEntry } from 'astro:content';

export const COURSE = {
  title: 'Prompt Engineering Course',
  description: 'A free course on talking to AI, in three levels: say it clearly, work in rounds, and run a crew of agents. Built on published research and real prompts.',
  /** On the course page, and under every lesson that shows one of his messages (a ```deo box). His idea, 2026-12-23. */
  typedNotice: 'My brain runs faster than my mouth or my fingers, and the AI has to take that into account too. In the lessons, the boxes with a blue edge are my messages, word for word, typos included.',
};

/** The three levels, in order. */
export const LEVELS = {
  '101': { name: 'Say it clearly', about: 'For anyone who uses a chat window.' },
  '202': { name: 'Work in rounds', about: 'For people who build something with AI.' },
  '303': { name: 'Run a crew of agents', about: 'For developers and teams who let agents work on their own.' },
} as const;

export type Level = keyof typeof LEVELS;
export const LEVEL_IDS = Object.keys(LEVELS) as [Level, ...Level[]];

export type Lesson = CollectionEntry<'course'>;

/** Every lesson in reading order: inOrder(await getCollection('course')). */
export const inOrder = (lessons: Lesson[]): Lesson[] =>
  [...lessons].sort((a, b) => a.data.level.localeCompare(b.data.level) || a.data.lesson - b.data.lesson);
