// What happens to the pages after Astro built them, on a small made-up site in the temp folder: pictures nobody uses go
// away, every language gets its copy, AI tools and search engines get their files, and each page's cost is measured.
// Run with `npm test`.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

const ROOT = path.join(import.meta.dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'built-site-'));
// While coverage is measured (npm run test:report) the copies stay: Node reads them again once every test is done.
if (!process.env.NODE_V8_COVERAGE) after(() => fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5 }));

const page = (title: string, body: string, head = ''): string => `<!doctype html>
<html lang="en" data-base=""><head><title>${title}</title><meta name="description" content="About ${title}."><link rel="canonical" href="https://example.com/"><link rel="stylesheet" href="/_astro/site.css">${head}</head>
<body><header><a href="/">Home</a></header><main><h1>${title}</h1>${body}</main><script type="module" src="/_astro/app.js"></script></body></html>`;
const json = (data: unknown): string => JSON.stringify(data, null, 1);

/** A site that Astro has just built, with Japanese and Arabic folders that have nothing translated yet. */
function site(name: string, more: Record<string, string> = {}): string {
  const dir = path.join(temp, name);
  const files: Record<string, string> = {
    'site.config.json': json({ site: 'https://example.com', base: '', languages: ['ja', 'ar'] }),
    'perf-budget.json': json({ default: { html: 10, css: 10, js: 10, eager: 1 }, pages: {} }),
    'public/sw.js': "const VERSION = 'v7';",
    'content/i18n/ja/meta.json': json({ name: '日本語', html_lang: 'ja', banner: 'AI翻訳', english: 'English' }),
    'content/i18n/ar/meta.json': json({ name: 'العربية', html_lang: 'ar', dir: 'rtl', banner: 'ترجمة' }),
    'dist/index.html': page('Cats', '<p>Cats <b>sleep</b> a lot.</p><p>Read <a href="/notes/">my notes</a> or <a href="https://example.org/x">theirs</a>.</p><img src="/_astro/cat.123.webp" alt="A cat"><p translate="no">Meow</p>'),
    'dist/notes/index.html': page('Notes', '<ul><li>One</li><li>Two<ul><li>Deep</li></ul></li></ul><ol><li>First</li></ol><pre>let x = 1;</pre><blockquote><p>Said once.</p></blockquote><table><tr><td>A</td><td>B</td></tr></table><button>Press</button><p>A <button class="note-open">word</button> to press.</p><p hidden>Secret</p><div data-llms-skip>12:00</div><hr><p><em>Soft</em> and <code>hard</code><br>new line</p>'),
    'dist/notes/first/index.html': page('First note', '<h2>Why</h2><p>Because.</p>'),
    'dist/hidden/index.html': page('Hidden', '<p>Nobody sees this.</p>', '<meta name="robots" content="noindex">'),
    'dist/_astro/site.css': 'body { color: red }', 'dist/_astro/app.js': 'import "./part.js"; import("./late.js")', 'dist/_astro/part.js': 'let part = 1', 'dist/_astro/late.js': 'let late = 1',
    'dist/_astro/cat.123.webp': 'small', 'dist/_astro/cat.original.jpg': 'the big one', 'dist/_astro/my%20dog.png': 'dog',
    ...more,
  };
  for (const [f, text] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), text); }
  for (const tool of ['i18n', 'llms', 'stats', 'perf-budget', 'prune-originals']) { fs.mkdirSync(path.join(dir, 'tools'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'tools', `${tool}.ts`), path.join(dir, 'tools', `${tool}.ts`)); }
  fs.writeFileSync(path.join(dir, 'package.json'), '{ "type": "module" }');
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'), 'junction');
  return dir;
}
function run(dir: string, tool: string, args: string[] = [], env: Record<string, string> = {}) {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GITHUB_')));
  const r = spawnSync(process.execPath, [path.join(dir, 'tools', `${tool}.ts`), ...args], { cwd: dir, encoding: 'utf8', env: { ...clean, ...env } });
  return { code: r.status, out: r.stdout, err: r.stderr };
}
function ok(dir: string, tool: string, args: string[] = [], env: Record<string, string> = {}): string {
  const r = run(dir, tool, args, env);
  assert.equal(r.code, 0, `${tool} ${args.join(' ')}: ${r.err}`);
  return r.out;
}
const read = (dir: string, file: string): string => fs.readFileSync(path.join(dir, file), 'utf8');
const has = (dir: string, file: string): boolean => fs.existsSync(path.join(dir, file));

interface Work { lang: string; items: { h: string; page: string; en: string; t: string }[] }
const todo = (dir: string, lang: string, ...more: string[]): Work => JSON.parse(ok(dir, 'i18n', ['todo', '--lang', lang, ...more])) as Work;
/** Translates everything that waits, or what `pick` says, by putting the language's code before it. */
function translate(dir: string, lang: string, pick: (en: string) => boolean = () => true): string {
  const work = todo(dir, lang);
  for (const item of work.items) if (pick(item.en)) item.t = `${lang}:${item.en}`;
  fs.writeFileSync(path.join(dir, 'work.json'), json(work));
  return ok(dir, 'i18n', ['apply', 'work.json']);
}

test('tools that need a build say so', () => {
  const dir = site('empty');
  fs.rmSync(path.join(dir, 'dist'), { recursive: true });
  for (const [tool, args] of [['prune-originals', []], ['perf-budget', []], ['i18n', ['status']], ['llms', []], ['stats', []]] as const) {
    const r = run(dir, tool, [...args]);
    assert.deepEqual([r.code, /run `n/.test(r.err)], [2, true], `${tool}: ${r.err}`);
  }
  assert.match(run(dir, 'i18n', ['dance']).err, /^usage/);
});

test('only pictures that no page mentions are deleted', () => {
  const dir = site('prune', { 'dist/_astro/my dog.png': 'dog', 'dist/_astro/my%20dog.png': 'x', 'dist/x/index.html': '<img src="/_astro/my%20dog.png">', 'dist/photo.jpg': 'from public/' });
  assert.match(ok(dir, 'prune-originals'), /removed 1 unused picture /);
  assert.deepEqual(['cat.123.webp', 'cat.original.jpg', 'my dog.png', 'site.css'].map((f) => has(dir, `dist/_astro/${f}`)), [true, false, true, true]);
  assert.ok(has(dir, 'dist/photo.jpg'), 'public/ is never touched');
});

test('what waits for a translation is listed once, and a saved one is never asked for again', () => {
  const dir = site('todo'), all = todo(dir, 'ja').items;
  const english = all.map((i) => i.en);
  assert.ok(english.includes('Cats <b>sleep</b> a lot.') && english.includes('A cat'), 'text with its tags, and what a picture is called');
  assert.ok(!english.some((t) => /Meow|let x/.test(t)), 'translate="no" and code are left alone');
  assert.equal(english.filter((t) => t === 'Home').length, 1, 'the header is on every page, but waits once');
  assert.ok(todo(dir, 'ja', '--page', 'notes/first/').items.every((i) => ['Why', 'Because.', 'First note', 'About First note.', 'Home'].includes(i.en)));
  assert.equal(todo(dir, 'ja', '--max-words', '3').items.length < all.length, true);

  assert.match(translate(dir, 'ja', (en) => en.startsWith('Cats <b>') || en === 'Home'), /saved 2 translations into 2 files/);
  assert.equal(todo(dir, 'ja').items.length, all.length - 2);
  assert.match(read(dir, 'content/i18n/ja/_shared.json'), /ja:Home/);
  assert.match(read(dir, 'content/i18n/ja/pages/home.json'), /ja:Cats/);
  assert.match(ok(dir, 'i18n', ['status']), /^English: 4 pages[\s\S]*ja: \d+% · \d+ segments waiting\nar: 0%/);
});

test('a translation that lost a tag is pointed out', () => {
  const dir = site('tags'), work = todo(dir, 'ja');
  work.items = work.items.filter((i) => i.en.includes('<b>')).map((i) => ({ ...i, t: 'no tag' }));
  fs.writeFileSync(path.join(dir, 'work.json'), json(work));
  assert.match(run(dir, 'i18n', ['apply', 'work.json']).err, /the HTML tags differ/);
  assert.match(run(dir, 'i18n', ['apply']).err, /needs a work file/);
  assert.match(run(dir, 'i18n', ['todo']).err, /needs --lang/);
});

test('every language gets its own copy of each page', () => {
  const dir = site('build');
  translate(dir, 'ja');
  ok(dir, 'i18n', ['build']);
  const ja = read(dir, '_site/ja/index.html'), ar = read(dir, '_site/ar/index.html'), en = read(dir, '_site/index.html');
  for (const attribute of ['lang="ja"', 'dir="ltr"', 'data-lang="ja"']) assert.ok(/<html[^>]*>/.exec(ja)?.[0].includes(` ${attribute}`), attribute);
  assert.match(ar, /<html[^>]* dir="rtl"/);
  assert.match(ja, /<p>ja:Cats <b>sleep<\/b> a lot\.<\/p>/);
  assert.match(ja, /<a href="\/ja\/notes\/">/, 'a link stays in the language');
  assert.ok(ja.includes('href="https://example.org/x"') && ja.includes('/_astro/cat.123.webp') && ja.includes('href="/_astro/site.css"'), 'other sites and files do not move');
  assert.match(ja, /i18n-banner[^>]*>AI翻訳 <a href="\/"/);
  assert.match(ja, /rel="canonical" href="https:\/\/example\.com\/ja\/"/);
  // Nothing of the Arabic one is translated: it says so, and search engines leave it out.
  assert.match(ar, /<p dir="ltr" lang="en">Cats/);
  assert.match(ar, /<meta name="robots" content="noindex">/);
  assert.ok(!ja.includes('noindex'));
  assert.deepEqual([...en.matchAll(/hreflang="([^"]+)"/g)].map((m) => m[1]), ['en', 'ja', 'x-default']);
});

test('new style ids from Astro keep a translation, and the page gets the new ones', () => {
  const dir = site('ids', { 'dist/index.html': page('Cats', '<p data-astro-cid-old1>Cats <b data-astro-cid-old1>sleep</b>.</p>') });
  translate(dir, 'ja');
  fs.writeFileSync(path.join(dir, 'dist/index.html'), page('Cats', '<p data-astro-cid-new2>Cats <b data-astro-cid-new2>sleep</b>.</p>'));
  assert.equal(todo(dir, 'ja', '--page', 'index.html').items.length, 0);
  ok(dir, 'i18n', ['build']);
  assert.match(read(dir, '_site/ja/index.html'), /ja:Cats <b data-astro-cid-new2(?:="")?>sleep<\/b>/);
});

test('prune drops what is gone, and rehash finds a translation again after its English was renamed', () => {
  const dir = site('prune-i18n');
  translate(dir, 'ja');
  fs.writeFileSync(path.join(dir, 'dist/notes/first/index.html'), page('First note', '<h2>Why</h2>'));
  assert.match(ok(dir, 'i18n', ['prune']), /ja: dropped 1 /);
  assert.ok(!read(dir, 'content/i18n/ja/pages/notes/first.json').includes('Because'));
  const home = path.join(dir, 'content/i18n/ja/pages/home.json');
  fs.writeFileSync(home, fs.readFileSync(home, 'utf8').replaceAll('Cats <b>', 'Dogs <b>'));
  fs.writeFileSync(path.join(dir, 'dist/index.html'), read(dir, 'dist/index.html').replace('Cats <b>', 'Dogs <b>'));
  assert.match(ok(dir, 'i18n', ['rehash']), /ja: re-keyed 1 /);
  assert.equal(todo(dir, 'ja', '--page', 'index.html').items.length, 0);
});

test('AI tools and search engines get the pages as plain text', () => {
  const dir = site('llms');
  translate(dir, 'ja');
  ok(dir, 'i18n', ['build']);
  assert.match(ok(dir, 'llms'), /3 pages, 1 section\(s\)/);
  assert.equal(read(dir, '_site/notes/index.md').split('\n\n').slice(2).join('\n\n').trim(), [
    '- One\n- Two\n  - Deep', '1. First', '```\nlet x = 1;\n```', '> Said once.', 'A · B', 'A word to press.', '---', '*Soft* and `hard`\nnew line',
  ].join('\n\n'), 'no button except a word that opens a note, nothing hidden, no clock');
  const cats = read(dir, '_site/index.md');
  assert.match(cats, /^# Cats\n\n> About Cats\.\n> Web page: https:\/\/example\.com\/\n/);
  assert.match(cats, /Cats \*\*sleep\*\* a lot\.\n\nRead \[my notes\]\(https:\/\/example\.com\/notes\/\) or \[theirs\]\(https:\/\/example\.org\/x\)\./);
  assert.match(cats, /!\[A cat\]\(https:\/\/example\.com\/_astro\/cat\.123\.webp\)/);
  const index = read(dir, '_site/llms.txt');
  assert.match(index, /Also published in: 日本語 \(https:\/\/example\.com\/ja\/\)\./);
  assert.match(index, /## Notes\n\n- \[First note\]\(https:\/\/example\.com\/notes\/first\/index\.md\): About First note\./);
  const map = read(dir, '_site/sitemap.xml'), full = read(dir, '_site/llms-full.txt');
  assert.ok(map.includes('<loc>https://example.com/ja/notes/</loc>') && !map.includes('/ar/'));
  for (const text of [map, index, full]) assert.ok(!/hidden/i.test(text), 'a noindex page is nowhere');
  assert.match(full, /## First note\n[\s\S]*### Why/, 'headings move down one level');
  assert.match(read(dir, '_site/robots.txt'), /Sitemap: https:\/\/example\.com\/sitemap\.xml/);
});

test('robots.txt from public/ is kept, and a site under a folder writes none', () => {
  const own = site('robots-own', { 'dist/robots.txt': 'mine' });
  ok(own, 'i18n', ['build']);
  assert.match(ok(own, 'llms'), /kept the one from public/);
  assert.equal(read(own, '_site/robots.txt'), 'mine');
  const under = site('robots-base', { 'site.config.json': json({ site: 'https://example.com', base: '/folder', languages: [] }) });
  ok(under, 'i18n', ['build']); ok(under, 'llms');
  assert.ok(!has(under, '_site/robots.txt'));
  assert.match(read(under, '_site/llms.txt'), /https:\/\/example\.com\/folder\/notes\/index\.md/);
});

test('stats.json says which pull request a build came from, and nothing about a private repository', () => {
  const dir = site('stats');
  translate(dir, 'ja');
  ok(dir, 'i18n', ['build']);
  const event = (isPrivate: boolean): Record<string, string> => {
    fs.writeFileSync(path.join(dir, 'event.json'), json({ repository: { private: isPrivate }, head_commit: { message: 'Add a cat (#12)\n\nMore', timestamp: '2026-01-02T03:04:05Z' } }));
    return { GITHUB_ACTIONS: 'true', GITHUB_EVENT_PATH: path.join(dir, 'event.json'), GITHUB_REPOSITORY: 'someone/cats', GITHUB_SHA: 'abcdef1234', GITHUB_RUN_ID: '5', GITHUB_RUN_NUMBER: '3', GITHUB_REF_NAME: 'main' };
  };
  const stats = (env: Record<string, string>) => { ok(dir, 'stats', [], env); return JSON.parse(read(dir, '_site/stats.json')) as Record<'code' | 'site', Record<string, unknown>> & { i18n: { languages: { code: string; percent: number; pagesIndexed: number }[] } }; };
  const open = stats(event(false));
  assert.deepEqual([open.code.pr, open.code.prUrl, open.code.commitSubject, open.code.run], [12, 'https://github.com/someone/cats/pull/12', 'Add a cat (#12)', 3]);
  assert.deepEqual([open.site.url, open.site.pages, open.site.languages, open.site.serviceWorker], ['https://example.com', 4, 3, 'v7']);
  assert.deepEqual(open.i18n.languages.map((l) => [l.code, l.percent, l.pagesIndexed]), [['ja', 100, 4], ['ar', 0, 0]]);
  const shut = stats(event(true));
  assert.equal(shut.code.public, false);
  for (const key of ['repo', 'branch', 'commit', 'commitSubject', 'pr']) assert.ok(!(key in shut.code), key);
  assert.ok(!/someone|abcdef/.test(read(dir, '_site/stats.json')));
});

test('a page over its budget is named, and what loads later is not counted', () => {
  const heavy = `<script>${Array.from({ length: 4000 }, (_, i) => `let v${i * 7919} = ${i ** 3};`).join('')}</script>`;
  const dir = site('perf');
  assert.match(ok(dir, 'perf-budget'), /every page within budget/);
  fs.writeFileSync(path.join(dir, 'dist/_astro/late.js'), heavy);
  assert.match(ok(dir, 'perf-budget'), /every page within budget/, 'late.js is only fetched on demand');
  fs.writeFileSync(path.join(dir, 'dist/_astro/part.js'), heavy);
  let r = run(dir, 'perf-budget');
  assert.equal(r.code, 1);
  assert.match(r.out, /OVER {2}\/notes\/ .*over: js/);
  fs.writeFileSync(path.join(dir, 'dist/_astro/part.js'), '');
  fs.writeFileSync(path.join(dir, 'dist/notes/index.html'), page('Notes', '<img src="a.png"><img src="b.png"><img loading="lazy" src="c.png"><img data-src="d.png">'));
  r = run(dir, 'perf-budget', ['--markdown']);
  assert.match(r.out, /1 page over[\s\S]*\| ⚠️ `\/notes\/` \|.*\*\*2\*\* \(budget 1\) \|/);
  fs.writeFileSync(path.join(dir, 'perf-budget.json'), json({ default: { html: 10, css: 10, js: 10, eager: 1 }, pages: { 'notes/index.html': { eager: 2 } } }));
  assert.match(ok(dir, 'perf-budget', ['--markdown']), /all pages within budget/);
});

test('the preview answers the way GitHub Pages does', async () => {
  const dir = site('serve', { 'site.config.json': json({ site: 'https://example.com', base: '/cats', languages: [] }), 'dist/404.html': page('Lost', '') });
  ok(dir, 'i18n', ['build']);
  const port = 20000 + (process.pid % 20000), server = spawn(process.execPath, [path.join(dir, 'tools/i18n.ts'), 'serve', '--port', String(port)], { cwd: dir });
  try {
    await new Promise<void>((ready, fail) => { server.stdout.once('data', () => ready()); server.once('exit', () => fail(new Error('the server stopped'))); });
    const get = (p: string) => fetch(`http://localhost:${port}${p}`, { redirect: 'manual' });
    const notes = await get('/cats/notes/');
    assert.deepEqual([notes.status, notes.headers.get('content-type')], [200, 'text/html; charset=utf-8']);
    assert.match(await notes.text(), /<h1>Notes/);
    assert.equal((await get('/cats/_astro/site.css')).headers.get('content-type'), 'text/css');
    assert.equal((await get('/elsewhere')).headers.get('location'), '/cats/');
    const lost = await get('/cats/nothing/');
    assert.equal(lost.status, 404);
    assert.match(await lost.text(), /Lost/);
    assert.equal((await get('/cats/..%2f..%2fpackage.json')).status, 404, 'nothing outside the site');
  } finally { server.kill(); }
});
