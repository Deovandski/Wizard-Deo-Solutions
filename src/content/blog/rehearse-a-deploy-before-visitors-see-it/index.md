---
title: "When Your Website Shows Yesterday's Version: Building a Deploy Rehearsal"
subtitle: "Prove that returning visitors get the new version, before they tell you that they don't."
description: "Browsers and offline workers can keep serving old files after a deploy. A short script rehearses a deploy in a real browser and tells you."
date: 2026-12-22
topics: [testing, websites, rules]
---

You fixed the price, deployed the site and checked it yourself. An hour later a customer sends a screenshot with the old price. You ask them to refresh. It works for them, and you have learned nothing about the next hundred visitors.

This article shows two things: a small offline worker that prefers the new version, and a script that rehearses a deploy in a real browser, so you know what a returning visitor sees.

## Where the old version comes from

There are two places to look.

**The browser's own copy.** A server tells the browser how long it may keep each file. GitHub Pages, for example, says ten minutes. During that time, the browser may not even ask.

**A service worker.** This is the script that lets a website be installed and open without a signal. It sits between the page and the network, and it decides which copy to hand over. If it answers with its saved copy first, a visitor can keep getting an old version for as long as that copy exists.

## The options

**Option A: No service worker.** If nobody needs your site offline, this is the best answer. Old files last as long as the server allows, and no longer.

**Option B: Saved copy first.** It is fast, and it is the usual advice for files whose name changes with every build, such as `app.3f9a1c.js`. For pages and for files that keep their name, it serves yesterday's version.

**Option C: Network first.** The worker asks the network, saves the answer, and uses the saved copy only when there is no signal. Each visit costs a short question to the server.

I use Option C for pages and for every file that keeps its name.

## Building it

### Step 1: Write the worker

This is `site/sw.js` for a small example site with a page and a script:

```js
const CACHE = 'bakery-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(networkFirst(request));
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const answer = await fetch(request.url, { cache: 'no-cache' });
    if (answer.ok) await cache.put(request.url, answer.clone());
    return answer;
  } catch {
    return (await cache.match(request.url)) ?? Response.error();
  }
}
```

The part that is easy to miss is `cache: 'no-cache'`. It doesn't mean "don't save". It means "ask the server whether my copy is still good". Without it, `fetch` may be answered by the browser's own ten-minute copy, and your network first worker hands out an old file with full confidence.

### Step 2: Rehearse a deploy

The page of the example shows `Build 1`, and its script marks the page with a `1`. The rehearsal copies the site, serves it like GitHub Pages does, visits it, changes both files and visits again. Save it as `tools/check-deploy.mjs`:

```js
// Rehearses a deploy: does a returning visitor get the new version, and does the site open offline?
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const copy = mkdtempSync(join(tmpdir(), 'deploy-'));
cpSync('site', copy, { recursive: true });

// Like GitHub Pages, tell the browser that it may keep each file for 10 minutes.
const server = createServer((request, response) => {
  const path = request.url === '/' ? '/index.html' : request.url;
  try {
    const body = readFileSync(join(copy, path));
    response.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'text/plain', 'Cache-Control': 'max-age=600' });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
const address = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch();
const context = await browser.newContext();
async function visit() {
  const page = await context.newPage();
  try {
    await page.goto(address);
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    return await page.evaluate(() =>
      `${document.querySelector('#build').textContent}, script ${document.documentElement.dataset.script}`);
  } catch {
    return 'did not open';
  } finally {
    await page.close();
  }
}

function deploy(file, from, to) {
  const text = readFileSync(join(copy, file), 'utf8');
  if (!text.includes(from)) throw new Error(`${file} does not contain ${from}`);
  writeFileSync(join(copy, file), text.replace(from, to));
}

const results = [];
const check = (moment, seen, wanted) => results.push({ moment, seen, result: seen === wanted ? 'ok' : 'FAILED' });

await visit(); // installs the service worker
check('Second visit', await visit(), 'Build 1, script 1');

deploy('index.html', 'Build 1', 'Build 2');
deploy('app.js', "'1'", "'2'");
check('First visit after the deploy', await visit(), 'Build 2, script 2');

server.closeAllConnections();
await new Promise((done) => server.close(done));
check('Visit with no signal', await visit(), 'Build 2, script 2');

await browser.close();
console.table(results, ['moment', 'seen', 'result']);
process.exit(results.every((r) => r.result === 'ok') ? 0 : 1);
```

It needs [Playwright](https://playwright.dev/): `npm install --save-dev playwright`, then `npx playwright install chromium`. For your own site, change the two `deploy` lines and what `visit` reads from the page.

### Step 3: Run it, then break it

With the worker from Step 1:

```text
moment                          seen                  result
Second visit                    Build 1, script 1     ok
First visit after the deploy    Build 2, script 2     ok
Visit with no signal            Build 2, script 2     ok
```

A check that has never failed proves little, so break the worker on purpose. In a test, taking out `{ cache: 'no-cache' }` gave this:

```text
moment                          seen                  result
Second visit                    Build 1, script 1     ok
First visit after the deploy    Build 1, script 1     FAILED
Visit with no signal            Build 1, script 1     FAILED
```

A worker that answers with its saved copy first failed the same two checks. The script ends with an error in both cases, so your CI can stop the deploy.

### Step 4: Write the rule down

An AI assistant that is asked to "make it load faster" may well suggest saved copies first. My fishing game's [rules file](https://github.com/Deovandski/Sinoi-the-fisherman/blob/main/CLAUDE.md) has a section for this, "Fresh after every deploy". It says that a file may be served saved copy first only if its name changes with every build, and that the rehearsal must run after anyone touches the worker.

## What this does not do

- **It can't help visitors who already have a bad worker.** They need at least one more visit before the new worker takes over.
- **It tests one browser.** Playwright can also run Firefox and WebKit, and it is worth trying the ones your visitors use.
- **It doesn't check your host's own cache.** A content network in front of your site can hold an old copy too.
- **A slow connection waits.** This worker has no time limit. My own sites give up after four seconds and show the saved copy.

## Further enhancements

- Add the four-second limit, and then a check that a very slow server still opens the page.
- Serve files with a changing name saved copy first, because those can't be out of date.
- For a Godot game, [Test-GodotWebDeploy](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/Test-GodotWebDeploy) does this rehearsal for the exported game.

## Final Thoughts

"Try refreshing" is a support answer, and it reaches only the people who complain. A rehearsal takes seconds, and it asks the question that matters: what does someone see who was here yesterday?

If your visitors keep seeing old versions and nobody can say why, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can find out where they come from.
