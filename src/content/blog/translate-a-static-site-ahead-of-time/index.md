---
title: "When Translation Plugins Aren't Enough: Translating a Static Site Ahead of Time"
subtitle: "Translate each sentence once, keep it in your repository, and never pay for it twice."
description: "Translate a static website with an AI, keep every translation in your repository, and redo only the sentences that changed. With a short script to copy."
date: 2026-12-22
topics: [ai, websites, agensi]
---

Your website is in English, and a good share of your visitors would rather read something else. You add a translation widget. Now every visit waits for it, the wording changes from one day to the next, and nobody at your company can fix the sentence that calls your product a vegetable.

This article shows how to translate a static website before it is published, store the result next to your code, and translate a sentence again only when its English changes. My own sites work this way, and most of them are offered in English and 14 other languages.

## The usual choices

**Option A: A widget that translates in the browser.** It takes minutes to add. You can't correct it, search engines usually see only your English pages, and your visitors' reading goes through another company.

**Option B: A copy of every page for each language.** You control every word. After the third edit to the English page, the copies no longer match, and nobody knows which sentences are out of date.

## Option C: Translate the built pages, one sentence at a time

A static site is a folder of finished HTML files. A script can read that folder, pull out each piece of text, look up its translation and write a translated copy of the page. Your pages and your framework stay as they are.

The key is how each text is remembered. The script turns the English into a short fingerprint, called a hash. If the English stays the same, so does the fingerprint, and the stored translation is found again. If the English changes, the fingerprint changes too, and only that text comes up for translation.

### Step 1: Install one package

You need Node.js 20 or later. The script reads HTML with a small library:

```bash
npm install linkedom
mkdir translations
```

### Step 2: Add the script

This is a short version of [the one in my project template](https://github.com/Deovandski/Deovandski-repo-template/blob/main/tools/i18n.ts). It expects your finished site in a folder named `dist`. Save it as `translate.mjs`:

```js
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseHTML } from 'linkedom';

const [command, lang] = process.argv.slice(2);
const file = `translations/${lang}.json`;
const store = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
const tidy = (html) => html.replace(/\s+/g, ' ').trim();
const key = (html) => createHash('sha1').update(tidy(html)).digest('hex').slice(0, 12);
const tags = (html) => (html.match(/<[^>]+>/g) ?? []).sort().join('');

let missing = 0;
for (const name of readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('.html'))) {
  const { document } = parseHTML(readFileSync(join('dist', name), 'utf8'));
  for (const element of document.querySelectorAll('title, h1, h2, h3, p, li, a, button')) {
    if (element.closest('[translate="no"]') || element.parentElement?.closest('h1, h2, h3, p, li')) continue;
    const id = key(element.innerHTML);
    const entry = (store[id] ??= { en: tidy(element.innerHTML), t: '' });
    if (entry.t && tags(entry.t) !== tags(entry.en)) throw new Error(`Tags differ: ${entry.en}`);
    if (entry.t) element.innerHTML = entry.t;
    else { element.setAttribute('lang', 'en'); missing++; }
  }
  if (command !== 'build') continue;
  document.documentElement.setAttribute('lang', lang);
  for (const link of document.querySelectorAll('a[href^="/"]')) {
    link.setAttribute('href', `/${lang}${link.getAttribute('href')}`);
  }
  const out = join('dist-translated', lang, name);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, document.toString());
}

const sorted = Object.fromEntries(Object.entries(store).sort(([a], [b]) => (a < b ? -1 : 1)));
writeFileSync(file, JSON.stringify(sorted, null, 1) + '\n');
console.log(`${lang}: ${Object.keys(store).length} texts, ${missing} places still in English`);
```

Three choices in there matter:

- Anything marked `translate="no"` is left alone. Use it for your company name and product names.
- A text without a translation stays in English and is marked `lang="en"`, so that screen readers pronounce it properly. A half-finished language still works.
- If a translation lost or changed an HTML tag, the script stops. AI translations do this now and then, and a broken link is hard to spot in a language you can't read.

### Step 3: Collect the texts

```bash
node translate.mjs collect pt
```

For a small test site with two pages, it prints this and writes `translations/pt.json`:

```text
pt: 6 texts, 8 places still in English
```

Each entry looks like this:

```json
"e1cdfa2f0b7f": {
  "en": "Bring your tools on a <strong>Monday</strong> and collect them on Friday.",
  "t": ""
}
```

### Step 4: Have the AI fill in the blanks

```text
Open translations/pt.json. Fill in "t" for every entry where it is empty,
in Brazilian Portuguese. Keep every HTML tag exactly as it is in "en".
Follow glossary.md for names and terms. Don't change entries that already
have a translation.
```

The glossary is a short list of how your names and terms are written in that language. Without one, the same product can end up with three names.

Commit the finished file. From then on, a person who speaks the language can correct a line, and the correction stays.

### Step 5: Build the translated pages

```bash
node translate.mjs build pt
```

The pages are written to `dist-translated/pt/`:

```html
<h1>Consertamos ferramentas de jardim</h1>
<p>Traga suas ferramentas na <strong>segunda-feira</strong> e retire na sexta-feira.</p>
<p translate="no">Green Garden Repairs</p>
<a href="/pt/about/">Sobre nós</a>
```

Copy that folder into the site you publish. When you later change "Friday" to "Thursday" in the English page, `collect` adds one new entry to fill in. Everything else stays as it was.

## What it doesn't do

- **It is not a professional translator.** For contracts, medical text or safety instructions, pay one.
- **The short script skips some text.** It ignores picture descriptions, tables and form labels. Add those tags to the list as you need them.
- **Arabic and Hebrew need more.** They are read from right to left, so set `dir="rtl"` and check the layout.

Tell your readers as well. My translated pages carry a banner that says they were translated by AI from the English original.

## Further enhancements

- **Tell search engines.** Add `hreflang` links so that each language version is found. I only do this once a page is at least 90 percent translated.
- **Give the menu its own file.** Text that appears on every page is worth checking first.
- **Remove old entries.** Texts that no longer appear in the English pages can be deleted now and then.

## Final Thoughts

Most of the cost of translation comes from doing it again. Once each sentence has a fingerprint and a home in your repository, a small edit in English costs one sentence in each language, whether you have two of them or fourteen.

I packaged the full workflow, with search engine tags and right-to-left support, as a free skill for AI coding agents: [Static Site Translation Pipeline](https://www.agensi.io/skills/static-site-translation-pipeline).
