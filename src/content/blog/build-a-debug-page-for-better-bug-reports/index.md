---
title: "When \"It Doesn't Work\" Is the Whole Bug Report: Building a Debug Page"
subtitle: "One page that collects the answers you would otherwise ask for in five emails."
description: "Build a small debug page that shows the version, the browser and what is blocked, with a Copy button and nothing sent behind your visitor's back."
date: 2026-12-22
topics: [vibe-coding]
---

"The site doesn't work." You ask which browser they use. They say Google. You ask whether they see the new version. They don't know, and there is no reason why they should. Three days and five emails later, it turns out that their browser blocks storage.

This article shows how to build one page that collects those answers. Your visitor opens it, presses Copy and pastes the result into their message.

## The options

**Option A: Ask better questions.** A form with "Browser" and "Version" fields costs nothing to build. People fill it in with their best guess.

**Option B: An error tracking service.** It records errors as they happen, with details that no visitor could give you. For a busy product, this is worth paying for. It also sends data about your visitors to another company, which belongs in your privacy policy.

**Option C: A debug page.** It shows what the browser is willing to say, and the visitor decides whether to send it to you. It is a good fit for a company website, an internal tool or a small app.

Several of my websites have one, at `/debug/`. On [this site](https://deovandski.github.io/Wizard-Deo-Solutions/debug/) it looks like an old terminal, because I enjoy those. The version below is plain, and it does the same job.

## Building it

### Step 1: Write down what was built

The first question is always which version they have. Save this as `tools/build-facts.mjs` and run it at the end of your build:

```js
// Run at the end of the build: writes what this version of the site is.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const git = (...args) => {
  try { return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return null; }
};

const facts = {
  builtAt: new Date().toISOString(),
  commit: git('rev-parse', '--short', 'HEAD'),
  run: process.env.GITHUB_RUN_NUMBER ?? null,
};
writeFileSync('site/build.json', JSON.stringify(facts, null, 2));
console.log(facts);
```

If your repository is private, think about whether the commit should be public. The build number alone is enough to find it.

### Step 2: Write the page

This is `site/debug.html`:

```html
<!doctype html>
<html lang="en">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Debug page</title>
<style>
  body { font: 1rem system-ui; max-width: 40rem; margin: 2rem auto; padding: 0 1rem; }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: .4rem 1rem; }
  dt { font-weight: 600; } dd { margin: 0; overflow-wrap: anywhere; }
  textarea { width: 100%; height: 12rem; }
</style>
<h1>Debug page</h1>
<p>Something not working? Press Copy and paste the result into your message to us. This page sends nothing by itself.</p>
<button id="copy">Copy</button> <span id="said" role="status"></span>
<dl id="facts"></dl>
<textarea id="text" readonly hidden aria-label="The facts as text"></textarea>
<script type="module" src="debug.js"></script>
</html>
```

The `noindex` line asks search engines to leave the page out of their results.

### Step 3: Ask the browser

This is `site/debug.js`:

```js
const NA = 'not shared';
const yesNo = (value) => (value ? 'yes' : 'no');

// Each fact is on its own, so one that a browser refuses doesn't take the others down.
async function read(getFact) {
  const tooLate = new Promise((done) => setTimeout(done, 1500));
  try { return String((await Promise.race([getFact(), tooLate])) ?? NA); }
  catch { return NA; }
}

const build = fetch('build.json', { cache: 'no-store' }).then((answer) => (answer.ok ? answer.json() : {}));
build.catch(() => {});

const FACTS = {
  'Built': async () => (await build).builtAt,
  'Commit': async () => (await build).commit,
  'Build run': async () => (await build).run,
  'Time here': () => new Date().toString(),
  'Browser': () => navigator.userAgent,
  'Languages': () => navigator.languages.join(', '),
  'Window': () => `${innerWidth} x ${innerHeight}, ${devicePixelRatio} pixels per point`,
  'Online': () => yesNo(navigator.onLine),
  'Cookies allowed': () => yesNo(navigator.cookieEnabled),
  'Storage works': () => {
    try { localStorage.setItem('debug', '1'); localStorage.removeItem('debug'); return 'yes'; }
    catch { return 'no'; }
  },
  'Offline copy in charge': () => yesNo(navigator.serviceWorker.controller),
  'Less motion': () => yesNo(matchMedia('(prefers-reduced-motion: reduce)').matches),
  'Page arrived in': () => `${Math.round(performance.getEntriesByType('navigation')[0].responseEnd)} ms`,
};

const names = Object.keys(FACTS);
const values = await Promise.all(names.map((name) => read(FACTS[name])));
const list = document.querySelector('#facts');
names.forEach((name, i) => {
  const dt = document.createElement('dt');
  const dd = document.createElement('dd');
  dt.textContent = name;
  dd.textContent = values[i];
  list.append(dt, dd);
});

const text = names.map((name, i) => `${name}: ${values[i]}`).join('\n');
const said = document.querySelector('#said');
document.querySelector('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(text);
    said.textContent = 'Copied. Paste it into your message.';
  } catch {
    const box = document.querySelector('#text');
    box.value = text;
    box.hidden = false;
    box.select();
    said.textContent = 'Copy the text in the box below.';
  }
});
```

A debug page is opened when something is already broken, so it has to survive that. Each fact is read on its own, with a limit of a second and a half. Whatever fails says "not shared" and leaves the others alone. If the browser refuses to copy, the text appears in a box.

### Step 4: Break it before your visitors do

In a test, the page still worked with its build file missing, with storage blocked and with the clipboard refused. This is part of what the Copy button gave:

```text
Built: 2026-12-22T17:55:25.252Z
Commit: e6cb501
Build run: not shared
Languages: en-US
Window: 390 x 900, 1 pixels per point
Online: yes
Storage works: yes
Offline copy in charge: no
```

Each line answers a question that you no longer have to ask. "Built" tells you whether they have today's version. "Offline copy in charge" tells you whether a service worker may be giving them an old one.

### Step 5: Put the link where people get stuck

Add it to your contact page and to your error page: "Something not working? Open this page and send us what it says."

## What this does not do

- **It doesn't see the error itself.** It describes the place where it happened. You still need to know what the person was doing.
- **It can't open if your whole site is down.** Then you have a different problem, and you already know about it.
- **It isn't anonymous.** The browser, language, window size and time zone together say something about a person. That is why the page only shows them, and the visitor sends them.
- **Browsers don't always tell the truth.** Many of them simplify their name and version on purpose.

## Further enhancements

- Add the facts that caused your last three support conversations. Those are better than any list from me.
- For a program on a computer, a log file is the better form. My [LED Matrix Manager](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager) has an optional debug mode that writes one line a minute and keeps two weeks of files on the person's own computer.
- Show the last few errors of the page, after checking that they contain nothing private.

## Final Thoughts

A vague bug report is rarely the visitor's fault. They told you everything they could see. A debug page lets them show you the rest, and it lets them decide to do so.

If support for your app takes more time than building it, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you see what is going on.
