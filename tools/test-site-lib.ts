// The small functions the pages are built with (src/lib/), the installed app's manifest and the pixel drawings.
// Run with `npm test`.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import sharp from 'sharp';
import type { Post } from '../src/lib/blog.ts';
import type { Lesson } from '../src/lib/course.ts';
import { load } from './testing/load.ts';

const ROOT = path.join(import.meta.dirname, '..');
const blog = await load<typeof import('../src/lib/blog.ts')>('lib/blog.ts');
const course = await load<typeof import('../src/lib/course.ts')>('lib/course.ts');
const site = await load<typeof import('../src/lib/site.ts')>('lib/site.ts');

const post = (id: string, date: string, draft = false, topics: string[] = ['ai']): Post => ({ id, data: { date: new Date(date), draft, topics } }) as unknown as Post;
const lesson = (id: string, level: string, n: number, more: object = {}): Lesson => ({ id, body: '', data: { level, lesson: n, quiz: [], ...more } }) as unknown as Lesson;

test('the blog leaves drafts out and starts with the newest post', () => {
  const posts = [post('old', '2026-01-01'), post('draft', '2026-03-01', true), post('new', '2026-02-01', false, ['ai', 'testing'])];
  assert.deepEqual(blog.published(posts).map((p) => p.id), ['new', 'old']);
  assert.deepEqual([blog.postCount(posts, 'testing'), blog.postCount(posts, 'fo')], [1, 0]);
});

test('lessons go by level, then by number, with the bonus last', () => {
  const lessons = [lesson('b', 'bonus', 1), lesson('3', '303', 1), lesson('12', '101', 2), lesson('11', '101', 1), lesson('2', '202', 1)];
  assert.deepEqual(course.inOrder(lessons).map((l) => l.id), ['11', '12', '2', '3', 'b']);
  assert.deepEqual(lessons.map(course.isBonus), [true, false, false, false, false]);
});

test('reading time is at least a minute', () => {
  const words = (n: number) => course.minutes({ ...lesson('x', '101', 1), body: 'word '.repeat(n) } as Lesson);
  assert.deepEqual([words(0), words(50), words(1000)], [1, 1, 5]);
});

test('a quiz keeps its right answer right, wherever it is put, and always puts it there', () => {
  const questions = ['Why?', 'How come?', 'Who?', 'When then?'].map((q) => ({ q, right: 'yes', wrong: ['no', 'never', 'maybe'], why: 'because' }));
  const quiz = course.quizOf(lesson('x', '101', 1, { quiz: questions }));
  for (const { options, right } of quiz) {
    assert.equal(options[right], 'yes');
    assert.deepEqual(options.filter((o) => o !== 'yes'), ['no', 'never', 'maybe']);
  }
  assert.ok(new Set(quiz.map((q) => q.right)).size > 1, 'not always in the same place');
  assert.deepEqual(course.quizOf(lesson('x', '101', 1, { quiz: questions })), quiz);
});

test('the menu knows which page you are on', () => {
  const on = (to: string, at: string): boolean => site.isCurrent(site.url(to), site.url(at));
  assert.deepEqual([on('notes/', 'notes/'), on('notes/', 'notes/first/'), on('notes/', 'notes-2/'), on('', ''), on('', 'notes/'), on('#contact', ''), site.isCurrent('https://example.org/', site.url())],
    [true, true, false, true, false, false, false]);
  assert.equal(site.url('/notes/'), site.url('notes/'));
});

test("the installed app's manifest names icons that exist, in the size it says", async () => {
  const { GET } = await load<{ GET: () => Response }>('pages/manifest.webmanifest.ts');
  const answer = GET(), manifest = await answer.json() as { name: string; start_url: string; scope: string; icons: { src: string; sizes: string }[] };
  assert.equal(answer.headers.get('content-type'), 'application/manifest+json');
  assert.deepEqual([manifest.name, manifest.start_url, manifest.scope], [site.SITE_NAME, site.url(), site.url()]);
  for (const { src, sizes } of manifest.icons) {
    const { width, height } = await sharp(path.join(ROOT, 'public', src.slice(site.BASE.length))).metadata();
    assert.equal(`${width}x${height}`, sizes, src);
  }
});

test('pictures and pages that the texts point to exist', async () => {
  for (const { src } of [site.LINK_PREVIEW, course.COURSE.shareCard]) {
    const { width, height } = await sharp(path.join(ROOT, 'public', src)).metadata();
    assert.deepEqual([width, height], [1200, 630], src);
  }
  const home = await load<typeof import('../src/lib/home.ts')>('lib/home.ts');
  const inside = [...JSON.stringify([home.PHILOSOPHY, home.FOUNDER_STORY]).matchAll(/href=\\"(\/[^"\\]*)/g)].map((m) => m[1])
    .concat(home.WEBSITES.map((w) => w.href).filter((href) => href.startsWith('/')))
    .map((href) => href.slice(site.BASE.length));
  assert.ok(inside.length > 0);
  for (const href of inside) assert.ok(['.astro', '/index.astro', '.md'].some((end) => fs.existsSync(path.join(ROOT, 'src/pages', href.replace(/\/$/, '') + end))), href);
  const { CERTIFICATIONS } = await load<typeof import('../src/lib/certifications.ts')>('lib/certifications.ts');
  for (const c of CERTIFICATIONS) assert.ok(c.href.startsWith('https://') && /^\d{4}-(0[1-9]|1[0-2])$/.test(c.date), c.name);
});

test('the loading cat fits its 32 x 32 grid', async () => {
  const { LOADER } = await load<typeof import('../src/lib/loader.ts')>('lib/loader.ts');
  const inGrid = (...numbers: number[]): boolean => numbers.every((n) => n >= 0 && n <= 32);
  for (const s of LOADER.shapes) {
    assert.match(s.c, /^#[0-9a-f]{6}$/);
    if (s.t === 'ellipse') assert.ok(inGrid(s.cx - s.rx, s.cx + s.rx, s.cy - s.ry, s.cy + s.ry));
    else if (s.t === 'rect') assert.ok(inGrid(s.x, s.y, s.x + s.w, s.y + s.h));
    else assert.ok(s.pts.every((p) => inGrid(...p)));
  }
});

test('pixel Deo shrugs: two full drawings, in his colours, that are not the same', async () => {
  const { render, GW, GH, DEFAULT_COLORS } = await load<typeof import('../src/components/reusable/pixel-deo/sprite.ts')>('components/reusable/pixel-deo/sprite.ts');
  const { SHRUG } = await load<typeof import('../src/components/reusable/pixel-deo/shrug.ts')>('components/reusable/pixel-deo/shrug.ts');
  const drawings = SHRUG.map((pose) => render(pose, DEFAULT_COLORS));
  for (const rows of drawings) {
    assert.deepEqual([rows.length, new Set(rows.map((r) => r.length))], [GH, new Set([GW])]);
    const used = new Set(rows.flat());
    for (const part of ['hat', 'skin', 'beard', 'robe'] as const) assert.ok(used.has(DEFAULT_COLORS[part]), part);
  }
  assert.notDeepEqual(drawings[0], drawings[1]);
});
