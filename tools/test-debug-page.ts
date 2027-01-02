// Stats for nerds (/debug/): what it says about a build and a browser, and that a browser which tells nothing breaks
// nothing. On the real page's markup, in a pretend browser. Run with `npm test`.
import assert from 'node:assert/strict';
import { afterEach, before, test } from 'node:test';
import { openPage, type Page, type PageOptions } from './testing/browser.ts';
import { load } from './testing/load.ts';
import { render } from './testing/render.ts';

let html = '', page: Page;
before(async () => { [html] = await render({ 'pages/debug.astro': {} }); });
const real = { entries: performance.getEntriesByType.bind(performance), named: performance.getEntriesByName.bind(performance) };
afterEach(() => { page.close(); performance.getEntriesByType = real.entries; performance.getEntriesByName = real.named; });

const STATS = {
  code: { builtAt: '2026-01-02T03:04:05Z', builtBy: 'GitHub Actions', public: true, run: 7, runUrl: 'https://github.com/a/b/actions/runs/1', repo: 'a/b', repoUrl: 'javascript:alert(1)', branch: 'main',
    commit: 'abcdef1234567', commitUrl: 'https://github.com/a/b/commit/abcdef1', commitDate: null, commitSubject: 'Add a cat', pr: 12, prUrl: 'http://example.org/12', tools: { node: 'v22.1.0', astro: '7.0.0', none: null } },
  site: { url: 'https://example.com', pages: 4, languages: 3, files: 20, bytes: 1536, byType: { '.html': { files: 4, bytes: 1024 } }, serviceWorker: 'v9' },
  i18n: { english: { pages: 4, segments: 10, words: 1234 }, indexCoverage: 0.9, languages: [
    { code: 'ja', name: '日本語', dir: 'ltr', percent: 100, words: 9, segments: 10, pagesIndexed: 4 }, { code: 'ar', name: 'العربية', dir: 'rtl', percent: 25, words: 1, segments: 2, pagesIndexed: 0 }] },
};
/** Opens the page and waits until the typing starts. */
async function open(fetch: (url: string, init?: RequestInit) => Promise<Response>, more: Record<string, unknown> = {}, options: PageOptions = {}): Promise<{ started: () => boolean }> {
  page = openPage(html, { url: 'https://example.com/debug/', ...options, more: {
    fetch, sessionStorage: { length: 0 }, navigator: { userAgent: '', onLine: false }, screen: { width: 800, height: 600, colorDepth: 24 }, isSecureContext: true, crossOriginIsolated: false,
    PerformanceObserver: class { observe() { throw new TypeError('not supported'); } }, ...more } });
  let started = false;
  page.find('.debug-terminal').addEventListener('terminal:start', () => { started = true; });
  Object.defineProperty(page.document, 'readyState', { value: 'complete', configurable: true });
  await load('scripts/debug.ts');
  for (let i = 0; i < 300 && !started; i++) { await new Promise((r) => setImmediate(r)); page.play(0.05); }
  return { started: () => started };
}
const says = (key: string): string => page.find(`[data-v="${key}"]`).textContent ?? '';
const word = (key: string): string => page.find(`.debug-words [data-k="${key}"]`).textContent ?? '';
const link = (key: string): string | null | undefined => page.find(`[data-v="${key}"]`).querySelector('a')?.getAttribute('href');

test('the build, the site and the languages come from stats.json', async () => {
  const asked: string[] = [];
  const run = await open((url, init) => { asked.push(`${init?.method ?? 'GET'} ${url.split('?')[0]}`); return Promise.resolve(new Response(init?.method === 'HEAD' ? null : JSON.stringify(STATS), { headers: { server: 'GitHub.com', age: '5', 'x-cache': 'HIT' } })); });
  assert.ok(run.started());
  assert.deepEqual([says('build'), says('commit'), says('pr'), says('tools')], ['#7 · GitHub Actions', 'abcdef1 Add a cat', '#12', 'node 22.1.0 · astro 7.0.0']);
  assert.match(says('builtAt'), /^2026-01-0\d \d\d:\d\d:05$/);
  assert.equal(says('commitDate'), word('na'));
  assert.deepEqual([says('pages'), says('deployed'), says('types')], ['4 × 3 languages', '20 files · 1.5 KB', '.html 1.0 KB']);
  assert.match(page.find('.debug-terminal').textContent!, /ja 日本語\[█{12}\] 100\.0% 10\/10 seg[\s\S]*ar العربية\[███░{9}\] {2}25\.0% 2\/10 seg/);
  assert.deepEqual([says('server'), says('cdnCache')], ['GitHub.com', 'HIT · age 5s']);
  assert.match(says('ping'), /3 HEAD requests/);
  assert.deepEqual(asked, ['GET /stats.json', 'HEAD /stats.json', 'HEAD /stats.json', 'HEAD /stats.json'], 'nothing else is asked or sent');
});

test('only https links and links to this site become links', async () => {
  await open(() => Promise.resolve(new Response(JSON.stringify(STATS))));
  assert.match(link('commit')!, /^https:\/\/github\.com\//);
  assert.deepEqual([link('repo'), says('repo')], [undefined, 'a/b'], 'javascript: stays text');
  assert.deepEqual([link('pr'), says('pr')], [undefined, '#12'], 'plain http too');
});

test('offline, in a browser that tells nothing, every line still says something', async () => {
  const run = await open(() => Promise.reject(new Error('offline')));
  assert.ok(run.started(), 'the page does not wait for ever');
  for (const key of ['repo', 'build']) assert.equal(says(key), word('noStats'));
  for (const key of ['browser', 'cpu', 'deviceMemory', 'battery', 'connection', 'ping', 'server', 'lcp', 'cls', 'heap', 'gpu', 'storage']) assert.equal(says(key), word('na'), key);
  assert.equal(says('online'), word('offline'));
  assert.equal(says('sw'), word('noWorker'));
});

test('a browser that tells a lot', async () => {
  const entry = { nextHopProtocol: 'h2', workerStart: 0, transferSize: 2048, decodedBodySize: 4096, domainLookupStart: 1, domainLookupEnd: 5, connectStart: 5, connectEnd: 25, secureConnectionStart: 10, startTime: 0, responseStart: 40, responseEnd: 50, domContentLoadedEventEnd: 90, loadEventEnd: 0 };
  performance.getEntriesByType = ((type: string) => (type === 'navigation' ? [entry] : [{ transferSize: 1024 }, { transferSize: 1024 }])) as unknown as typeof performance.getEntriesByType;
  performance.getEntriesByName = (() => [{ startTime: 61.4 }]) as unknown as typeof performance.getEntriesByName;
  const seen: Record<string, object[]> = { 'largest-contentful-paint': [{ startTime: 50 }, { startTime: 120 }], 'layout-shift': [{ value: 0.02, hadRecentInput: false }, { value: 0.5, hadRecentInput: true }] };
  const waiting = { scope: 'https://example.com/' };
  await open(() => Promise.resolve(new Response(JSON.stringify(STATS))), {
    PerformanceObserver: class { type = ''; observe(o: { type: string }) { this.type = o.type; } takeRecords() { return seen[this.type] ?? []; } disconnect() {} },
    caches: { keys: async () => ['site/v9'], open: async () => ({ keys: async () => [1, 2, 3] }) },
    navigator: {
      userAgent: 'x', userAgentData: { brands: [{ brand: 'Not.A/Brand', version: '8' }, { brand: 'Chromium', version: '140' }], mobile: true, platform: 'Android' }, onLine: true, hardwareConcurrency: 8, deviceMemory: 4, cookieEnabled: true, languages: ['en', 'pt'], maxTouchPoints: 5,
      connection: { type: 'wifi', effectiveType: '4g', downlink: 10, rtt: 50, saveData: false }, getBattery: async () => ({ level: 0.42, charging: false }), gpu: {},
      storage: { estimate: async () => ({ usage: 1024, quota: 1024 ** 3 }), persisted: async () => false }, serviceWorker: { controller: {}, getRegistration: async () => waiting },
    },
  }, { media: ['(pointer: coarse)', '(prefers-color-scheme: dark)', '(prefers-reduced-motion: reduce)'], saved: { 'Wizard-Deo-Solutions-site': '{"size":20}' } });
  const expected: Record<string, string> = {
    browser: 'Chromium 140', platform: 'Android (mobile)', cpu: '8 logical cores', memtest: `${4 * 1024 * 1024}K`, langs: 'en, pt', saved: '{"size":20}', input: 'touch · 5 touch points', scheme: 'dark', motion: word('reduce'),
    connection: 'wifi · 4g', saveData: word('no'), battery: `42% · ${word('unplugged')}`, storage: `1.0 KB used of 1.0 GB · persistent: ${word('no')}`, caches: 'site/v9: 3 files',
    sw: `${word('controlled')} · v9 · scope /`, protocol: 'h2', servedFrom: word('network'), dns: '4 ms', tls: '15 ms', ttfb: '40 ms', domReady: '90 ms', load: word('na'), fcp: '61 ms', lcp: '120 ms', cls: '0.020', online: word('online'),
  };
  for (const [key, text] of Object.entries(expected)) assert.equal(says(key), text, key);
  assert.match(says('resources'), /^2 files · 2\.0 KB/);
});

test('without brands, the browser is named by its user agent', async () => {
  for (const [userAgent, name] of [['Mozilla/5.0 Gecko/20100101 Firefox/130.0', 'Firefox 130.0'], ['Mozilla/5.0 Version/18.1 Safari/605', 'Safari 18.1'], ['Mozilla/5.0 Edg/140.0', 'Edge 140.0']]) {
    await open(() => Promise.reject(new Error('offline')), { navigator: { userAgent } });
    assert.equal(says('browser'), name);
    page.close();
  }
});

test('after the typing, the clock, the uptime and the frame rate go on', async () => {
  await open(() => Promise.reject(new Error('offline')));
  assert.equal(says('fps'), '…');
  page.fire(page.find('.debug-terminal'), 'terminal:done');
  page.play(2.1);
  assert.match(says('fps'), /^(59|60|61) fps$/);
  const before = says('uptime');
  page.play(61);
  assert.notEqual(says('uptime'), before);
  assert.match(says('uptime'), /^[1-9]\d*m \d\ds on this page$/);
});
