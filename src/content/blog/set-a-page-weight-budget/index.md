---
title: "When Your Website Gets Slower Every Month: Setting a Page Weight Budget"
subtitle: "Measure what each page costs a visitor, and hear about it before they do."
description: "Pages grow a little with every change. See how to measure HTML, CSS, scripts and pictures on every build, and how one home page went from 278 KB to 17 KB."
date: 2026-12-22
topics: [vibe-coding, agensi]
---

Nobody decides to build a slow website. Someone adds a map to one page, then a chart, then a gallery. Each change looks fine on a fast office computer. A year later, a visitor on a phone waits six seconds for your opening hours.

It happens faster with an AI assistant, because adding things has become so easy. This article shows how to give each page a budget, check it on every build, and find what to cut first.

## The usual choices

**Option A: Run a speed test now and then.** Tools such as Lighthouse are free and detailed. They are also run when somebody remembers, usually after a customer complains. By then, twenty changes are mixed together.

**Option B: Pay for monitoring.** A service can watch your live site and send alerts. It tells you that the site became slower, after it did.

## Option C: Put a budget in your build

A budget is a limit per page: so many kilobytes of HTML, of styles and of scripts, and so many pictures loaded at the start. A short script measures the finished site and stops when a page goes over. The person or AI that made the change finds out while the change is still open.

### Step 1: Measure every page

This script needs Node.js 20 or later. Save it as `page-weight.mjs`:

```js
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const LIMITS = { html: 40, css: 20, js: 30, pictures: 3 };   // KB after gzip, and a count
const [site = 'dist', base = ''] = process.argv.slice(2);

const kb = (text) => gzipSync(text).length / 1024;
const all = (text, pattern) => [...text.matchAll(pattern)].map((match) => match[1]);

function files(addresses) {
  return addresses
    .map((address) => join(site, address.replace(base, '').split('?')[0]))
    .filter((path) => existsSync(path))
    .map((path) => readFileSync(path, 'utf8'));
}

let over = 0;
for (const name of readdirSync(site, { recursive: true }).filter((f) => f.endsWith('index.html'))) {
  const html = readFileSync(join(site, name), 'utf8');
  const images = html.match(/<img\b[^>]*>/g) ?? [];
  const size = {
    html: kb(html),
    css: kb(files(all(html, /<link\b(?=[^>]*rel="stylesheet")[^>]*href="(\/[^"]+)"/g)).join('')),
    js: kb(files(all(html, /<script\b[^>]*src="(\/[^"]+)"/g)).join('')),
    pictures: images.filter((tag) => !tag.includes('loading="lazy"')).length,
  };
  const heavy = Object.keys(LIMITS).filter((what) => size[what] > LIMITS[what]);
  if (heavy.length) over++;
  const numbers = Object.entries(size).map(([what, n]) => `${what} ${Math.round(n)}`).join('  ');
  console.log(`${heavy.length ? 'OVER' : 'ok  '}  ${name}  ${numbers}  ${heavy.join(', ')}`.trimEnd());
}
process.exit(over ? 1 : 0);
```

It compresses each file before measuring, because that is how most web hosts send it.

### Step 2: Run it on your finished site

```bash
node page-weight.mjs dist
```

If your site lives in a subfolder of its address, add that as the second part, for example `/my-site`. On a small test site, it prints this and ends with an error:

```text
ok    index.html  html 0  css 0  js 0  pictures 0
OVER  map/index.html  html 0  css 0  js 134  pictures 12  js, pictures
```

### Step 3: Set limits you can keep

Run it once and look at the numbers. Set each limit a little above your heaviest normal page. The aim is to stop growth, and you can lower the limits as you improve things.

If one page needs more for a good reason, raise the limit on purpose and write down why. My rule is that this happens in the same pull request as the change, so that somebody has to agree to it.

### Step 4: Add it to your build

```json
{
  "scripts": {
    "build": "astro build",
    "postbuild": "node page-weight.mjs dist"
  }
}
```

### Step 5: Fix the heaviest thing first

These are common causes, roughly in the order worth checking:

1. **Content that nobody has opened.** Tabs, dialogs and folded sections are often sent in full with the page.
2. **A large library used by one feature.** Load maps and charts with `import()` when the visitor opens them.
3. **Pictures below the first screen.** Add `loading="lazy"`.
4. **Data inside the HTML.** Move anything over a few kilobytes into its own file and fetch it when needed.
5. **Games and animations that start on their own.** Start them when they come into view.

## A real example

The home page of [my personal site](https://deovandski.com) has dozens of tabs, from cooking to aviation. Every tab used to be sent with the page, including the ones nobody opened. That came to 278 KB of HTML and 147 KB of scripts, after compression.

Now every tab is a page of its own. The home page starts out with empty tabs and fetches each one the first time it is opened. It went down to 17 KB of HTML and 14 KB of scripts. The tabs still work offline once they have been opened, and each one can now be found by search engines at its own address.

## What a budget can't tell you

- **It measures size, not speed.** A small script can still be slow. Use Lighthouse or real visitor data for that.
- **This short version leaves things out.** It doesn't count fonts, scripts written inside the page, or scripts that load other scripts. A [longer version in Python](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/Measure-PageWeight) counts the last two.
- **It only reads finished HTML files.** A site that builds its pages on a server needs a different tool.

## Further enhancements

- **Show the table in the pull request.** GitHub Actions can print it on the summary page of each run.
- **Give special pages their own limits.** A page with a game may cost more than your contact page.
- **Tell your AI agent the rule.** One line in `CLAUDE.md`, such as "nothing heavy loads before the visitor opens it", prevents most problems before the script sees them.

## Final Thoughts

A page rarely becomes slow in one step. A budget turns a slow decline into a clear message on the day it happens, when the fix is still small.

If you would like an AI agent to do the review, I published a free skill that builds an Astro site, measures each page and lists the fixes in order: [Astro Performance Review](https://www.agensi.io/skills/astro-performance-review).
