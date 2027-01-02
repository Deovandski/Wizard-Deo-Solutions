// The course's progress and the Settings menu: what they show, what they remember, and what happens when the browser
// refuses to remember. In a pretend browser (testing/browser.ts). Run with `npm test`.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, before, test } from 'node:test';
import { openPage, type Page, type PageOptions } from './testing/browser.ts';
import { load } from './testing/load.ts';
import { render } from './testing/render.ts';

const STORE = 'test-store';
let debugPage = '';
before(async () => { [debugPage] = await render({ 'pages/debug.astro': {} }); }); // any page will do: each has the Settings menu
let page: Page;
afterEach(() => page?.close());

// ---------------------------------------------------------------- the course
// Three made-up lessons, and a bonus. The real pages need Astro's content, so only the parts that the script uses are here.
const PLAN = `<html data-store="${STORE}"><body><div data-plan><b data-count>0</b><progress max="3" value="0"></progress>
  <a data-go href="/c/one/"><span data-say="start">Start</span><span data-say="next" hidden>Next</span><span data-say="done" hidden>Done</span></a>
  ${['one', 'two', 'three', 'extra'].map((id) => `<li data-lesson="${id}"${id === 'extra' ? ' data-bonus="true"' : ''}><input type="checkbox" disabled><a href="/c/${id}/">${id}</a><b data-passed hidden>Quiz passed</b></li>`).join('')}
  <p data-locked>Pass all</p><div data-certificate hidden><div class="certificate"></div></div></div></body></html>`;
const lessonPage = (id: string): string => `<html data-store="${STORE}"><body><article data-lesson-page="${id}" data-lessons="one two three"><b data-quiz-passed hidden>Passed</b>
  <form data-quiz></form>${id === 'extra' ? '' : '<p data-quiz-last hidden>That was the last one!</p>'}</article></body></html>`;
async function course(html: string, saved: object = {}, options: PageOptions = {}): Promise<void> {
  page = openPage(html, { saved: { [STORE]: JSON.stringify(saved) }, ...options });
  await load('scripts/course.ts');
}
const remembered = () => page.saved(STORE).course as { read?: string[]; passed?: string[]; done?: string } | undefined;
const shown = (selector: string): boolean => !page.find(selector).hidden;
const pass = (): void => { page.fire(page.find('form'), 'quiz:pass'); };

test('the course pages still have every part that these tests stand in for', () => {
  const read = (file: string): string => fs.readFileSync(path.join(import.meta.dirname, '../src/pages/prompt-course', file), 'utf8');
  const parts = (html: string): string[] => [...new Set([...html.matchAll(/ (data-[\w-]+)/g)].map((m) => m[1]))].filter((p) => !['data-store', 'data-quiz'].includes(p));
  for (const [file, html] of [['index.astro', PLAN], ['[lesson].astro', lessonPage('one')]] as const) for (const part of parts(html)) assert.match(read(file), new RegExp(`\\b${part}\\b`), `${file}: ${part}`);
});

test('a first visit: nothing is ticked, and the button starts the course', async () => {
  await course(PLAN);
  assert.equal(page.find('[data-count]').textContent, '0');
  assert.deepEqual(['start', 'next', 'done'].map((s) => shown(`[data-say="${s}"]`)), [true, false, false]);
  assert.ok(!page.find('[data-lesson="one"] input').hasAttribute('disabled'), 'the boxes work once the script runs');
  assert.deepEqual([shown('[data-locked]'), shown('[data-certificate]')], [true, false]);
});

test('a lesson ticked by hand is remembered, and can be unticked', async () => {
  await course(PLAN, { size: 20 });
  const box = page.find('[data-lesson="two"] input') as HTMLInputElement;
  box.checked = true; page.fire(box, 'change');
  assert.deepEqual(remembered()?.read, ['two']);
  assert.equal(page.saved(STORE).size, 20, 'the other settings stay');
  assert.ok(shown('[data-say="next"]') && page.find('[data-count]').textContent === '0', 'ticked is not passed');
  box.checked = false; page.fire(box, 'change');
  assert.deepEqual(remembered()?.read, []);
});

test('the plan leads to the first quiz not passed yet; lessons that are gone and the bonus do not count', async () => {
  await course(PLAN, { course: { read: ['one'], passed: ['one', 'three', 'extra', 'gone'] } });
  assert.equal(page.find('[data-count]').textContent, '2');
  assert.match((page.find('[data-go]') as HTMLAnchorElement).href, /\/c\/two\/$/);
  assert.ok(shown('[data-lesson="extra"] [data-passed]') && !shown('[data-lesson="two"] [data-passed]'));
  assert.ok(!shown('[data-certificate]'));
});

test('passing the last quiz gives the certificate, with the day it happened', async () => {
  await course(lessonPage('two'), { course: { passed: ['one', 'three'] } });
  assert.ok(!shown('[data-quiz-passed]'));
  pass();
  assert.ok(shown('[data-quiz-passed]') && shown('[data-quiz-last]'));
  const done = remembered()!;
  assert.deepEqual([done.read, done.passed], [['two'], ['one', 'three', 'two']]);
  assert.match(done.done!, /^\d{4}-\d\d-\d\d$/);

  await course(PLAN, { course: { ...done, done: '2026-01-02' } });
  assert.ok(shown('[data-certificate]') && !shown('[data-locked]') && shown('[data-say="done"]'));
  assert.equal(page.find('.certificate').dataset.date, '2026-01-02');
  assert.equal(page.find('[data-go]').getAttribute('href'), '#certificate');
});

test('a bonus quiz is ticked off, and finishes nothing', async () => {
  await course(lessonPage('extra'), { course: { passed: ['one', 'two'] } });
  pass();
  assert.deepEqual([remembered()?.passed, remembered()?.done], [['one', 'two', 'extra'], undefined]);
});

test('what another tab did meanwhile is kept, and shown', async () => {
  await course(PLAN);
  page.storage.setItem(STORE, JSON.stringify({ course: { passed: ['one'] } }));
  page.fireWindow('storage');
  assert.equal(page.find('[data-count]').textContent, '1');
  page.storage.setItem(STORE, JSON.stringify({ course: { passed: ['one', 'two'] } }));
  const box = page.find('[data-lesson="three"] input') as HTMLInputElement;
  box.checked = true; page.fire(box, 'change');
  assert.deepEqual(remembered(), { passed: ['one', 'two'], read: ['three'] });
  page.storage.setItem(STORE, JSON.stringify({ course: { passed: [] } }));
  page.fireWindow('pageshow', { persisted: true });
  assert.equal(page.find('[data-count]').textContent, '0');
});

test('a browser that refuses to save still keeps the progress on the page', async () => {
  await course(PLAN);
  page.storage.full = true;
  for (const id of ['one', 'two']) { const box = page.find(`[data-lesson="${id}"] input`) as HTMLInputElement; box.checked = true; page.fire(box, 'change'); }
  assert.ok(['one', 'two'].every((id) => (page.find(`[data-lesson="${id}"] input`) as HTMLInputElement).checked));
});

test('saved settings that cannot be read count as none', async () => {
  page = openPage(PLAN, { saved: { [STORE]: '{broken' } });
  await load('scripts/course.ts');
  assert.equal(page.find('[data-count]').textContent, '0');
});

// ---------------------------------------------------------------- Settings
const KEY = (): string => page.document.documentElement.dataset.store!;
async function settings(url: string, lang = '', saved: object = {}): Promise<void> {
  const name = /data-store="([^"]+)"/.exec(debugPage)![1];
  page = openPage(debugPage.replace('<html ', `<html ${lang && `data-lang="${lang}" `}`), { url, saved: { [name]: JSON.stringify(saved) } });
  await load('scripts/settings.ts');
}
async function pick(lang: string): Promise<void> { const select = page.find('[data-setting="lang"]') as HTMLSelectElement; select.value = lang; page.fire(select, 'change'); }

test('the gear opens Settings, with the language and the size in use', async () => {
  await settings('https://example.com/ja/notes/', 'ja', { size: 21 });
  page.click('#gear');
  assert.ok(page.find('#site-settings').hasAttribute('open'));
  assert.equal((page.find('[data-setting="lang"]') as HTMLSelectElement).value, 'ja');
  assert.equal((page.find('[data-setting="size"]') as HTMLInputElement).value, '21');
});

test('another language opens the same page in it, and is remembered', async () => {
  for (const [from, to, address] of [['/notes/#two', 'ja', '/ja/notes/#two'], ['/ja/notes/', 'en', '/notes/'], ['/ja/notes/', 'pt', '/pt/notes/'], ['/', 'ar', '/ar/'], ['//example.org/', 'en', '//example.org/']]) {
    await settings(`https://example.com${from}`);
    await pick(to);
    assert.deepEqual([page.went, page.saved(KEY()).lang], [[`https://example.com${address}`], to]);
  }
});

test("the banner's link to English is a choice too", async () => {
  await settings('https://example.com/ja/notes/', 'ja', { lang: 'ja' });
  page.find('main').innerHTML = '<a href="/notes/" data-lang-switch="en"><b>English</b></a>';
  const click = page.click('main b');
  assert.ok(click.defaultPrevented);
  assert.deepEqual([page.went, page.saved(KEY()).lang], [['https://example.com/notes/'], 'en']);
});

test('the text size changes at once and is remembered', async () => {
  await settings('https://example.com/');
  const size = page.find('[data-setting="size"]') as HTMLInputElement;
  assert.equal(size.value, '17');
  size.value = '34'; page.fire(size, 'input');
  assert.equal(page.document.documentElement.style.getPropertyValue('--scale'), '2');
  assert.equal(page.saved(KEY()).size, 34);
});

test('words for scripts come from the page; a missing one shows its key', async () => {
  page = openPage('<html><body><div id="ui-strings"><span data-k="go"> Los! </span><span data-k="empty"></span></div></body></html>');
  const { t } = await load<typeof import('../src/scripts/i18n.ts')>('scripts/i18n.ts');
  assert.deepEqual([t('go'), t('empty'), t('no such')], ['Los!', 'empty', 'no such']);
});
