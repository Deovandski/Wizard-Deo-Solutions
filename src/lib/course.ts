// The prompt engineering course: its name, its levels, and the one place its lessons are put in order. Used by
// src/content.config.ts, src/pages/prompt-course/ and the Prompt Engineering topic page.
import type { CollectionEntry } from 'astro:content';

export const COURSE = {
  title: 'Prompt Engineering Course',
  description: 'A free course on talking to AI, in three levels: say it clearly, work in rounds, and run a crew of agents. Built on published research and real prompts, with a quiz in every lesson and a certificate at the end.',
  /** The picture a shared link to the course shows, and the one Deovandski posts on LinkedIn: tools/course-card.html, `npm run link-preview -- course`. */
  shareCard: { src: 'prompt-engineering-course.jpg', alt: 'Free Prompt Engineering Course. Screaming at AI doesn\'t work. Here is what does.' },
  /** The course's card in the home page's Blog/Courses part. */
  card: 'Free: short lessons, quizzes and a certificate at the end!',
  /** Behind the (!) on the corner of every box with one of his messages (```deo in a lesson). His idea, words and place, 2026-12-23. */
  typedNotice: 'Deo\'s brain runs faster than his mouth or his fingers, and the AI has to take that into account too. In the lessons, the boxes with a blue edge are his messages, word for word, typos included.',
  /** The (!) button's name for screen readers. */
  typedNoticeLabel: 'About Deo\'s messages',
};

/** Cards that a lesson can show before its quiz (`card` at the top of its file) and the course page shows at the end. */
export const CARDS = {
  artifacts: { href: 'https://claude.ai/u/deovandski', title: 'Browse my artifacts', text: 'My Claude profile has the three landing pages I chose from for this website, both minigames, and more prototypes to click through.' },
} as const;
export const CARD_IDS = Object.keys(CARDS) as [keyof typeof CARDS, ...(keyof typeof CARDS)[]];

/** The three levels, in order, and the bonus after them. */
export const LEVELS = {
  '101': { name: 'Say it clearly', about: 'For anyone who uses a chat window.' },
  '202': { name: 'Work in rounds', about: 'For people who build something with AI.' },
  '303': { name: 'Run a crew of agents', about: 'For developers and teams who let agents work on their own.' },
  // Deovandski, 2026-12-24: "bonus material on Claude". The certificate doesn't need it (isBonus), so nobody who has one loses it.
  'bonus': { name: 'Claude projects', about: 'Extra, for people who use Claude. The certificate doesn\'t need it.' },
} as const;

export type Level = keyof typeof LEVELS;
export const LEVEL_IDS = Object.keys(LEVELS) as [Level, ...Level[]];

export type Lesson = CollectionEntry<'course'>;

/** Bonus lessons have a quiz, but don't count for the progress bar or the certificate. */
export const isBonus = (lesson: Lesson): boolean => lesson.data.level === 'bonus';

/** Every lesson in reading order: inOrder(await getCollection('course')). */
export const inOrder = (lessons: Lesson[]): Lesson[] =>
  [...lessons].sort((a, b) => a.data.level.localeCompare(b.data.level) || a.data.lesson - b.data.lesson);

/** About how long a lesson takes to read, in minutes, at 200 words a minute. */
export const minutes = (lesson: Lesson): number => Math.max(1, Math.round((lesson.body ?? '').split(/\s+/).filter(Boolean).length / 200));

/** The lesson's quiz for <Quiz>: the right answer goes to a place that depends on the question, so it isn't always first, and every build puts it in the same one. */
export const quizOf = (lesson: Lesson): { q: string; options: string[]; right: number; why: string }[] =>
  lesson.data.quiz.map(({ q, right, wrong, why }) => {
    const place = [...q].reduce((sum, c) => sum + c.charCodeAt(0), 0) % (wrong.length + 1);
    return { q, options: wrong.toSpliced(place, 0, right), right: place, why };
  });
