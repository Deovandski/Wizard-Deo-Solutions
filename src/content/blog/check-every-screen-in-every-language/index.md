---
title: "When German Doesn't Fit the Button: Checking Every Screen in Every Language"
subtitle: "A script that opens each page and finds text that is cut off."
description: "Translated text is longer, and it breaks layouts you never look at. A Playwright script opens every page in every language and lists the text that doesn't fit."
date: 2026-12-23
topics: [testing, websites]
---

Your website is in English, and it looks good. Now AI can translate it into fourteen languages in an evening, so you do that. A week later, a customer in Portugal sends a screenshot. Half of a button is outside of the screen, and the word on the next one ends in the middle.

You don't read Portuguese, and you never opened that page on a phone. Fifteen languages times twenty pages is 300 screens, and nobody looks at those after every change.

A script can. This article shows how to build one that opens every page in every language and complains when text doesn't fit.

## The options

**Option A: Leave room.** "Text is about 30% longer in other languages" is common advice. It's a good start, and single words don't care about averages. "Reminders" becomes "Erinnerungen".

**Option B: Take screenshots of everything and look at them.** You see every problem. You do it once.

**Option C: Let the browser measure.** It knows exactly where each word is and where the edge is. The check takes seconds, and it can stop a build.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), is in 15 languages. It had the 30% rule. Then came screenshots from two phones, in Portuguese, with words cut in half. An agent [measured every piece of text](https://github.com/Deovandski/Sinoi-the-fisherman/issues/346) on all 31 screens. These are some of the results:

| Language | English | Malay | Portuguese | Italian | German | Japanese | Chinese, Korean, Arabic, Hindi, Thai |
|---|---|---|---|---|---|---|---|
| Problems | 1 | 85 | 62 | 54 | 22 | 13 | 0 |

German, the language that everybody warns you about, had fewer problems than seven other languages. The rule was replaced with [a test](https://github.com/Deovandski/Sinoi-the-fisherman/pull/352) that runs on every change.

## Building it

### Step 1: Get Playwright

[Playwright](https://playwright.dev/) controls a real browser from a script. You need Node.js:

```bash
npm install playwright
npx playwright install chromium
```

### Step 2: Measure the letters, not the boxes

Save this as `fit.js`:

```js
const { chromium } = require('playwright');

const site = process.argv[2];
const languages = process.argv[3].split(',');
const pages = process.argv.slice(4);

// Runs inside the page: finds text that is cut off, or that leaves the screen.
function findProblems() {
  const problems = [];
  const width = document.documentElement.clientWidth;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent.trim();
    const box = walker.currentNode.parentElement;
    if (!text || !box.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (box.closest('pre, [aria-hidden="true"], [hidden]')) continue;
    const range = document.createRange();
    range.selectNodeContents(walker.currentNode);
    const area = range.getBoundingClientRect();
    if (box.getBoundingClientRect().width < 3) continue;     // only there for screen readers
    if (area.right > width + 1 || area.left < -1) problems.push(['OFF SCREEN', text]);
    for (let el = box; el && el !== document.body; el = el.parentElement) {
      const style = getComputedStyle(el);
      if (!/hidden|clip/.test(style.overflowX)) continue;
      const edge = el.getBoundingClientRect();
      if (area.right > edge.right + 1 || area.left < edge.left - 1) { problems.push(['CUT OFF', text]); break; }
    }
  }
  return problems;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
  let count = 0;
  for (const language of languages) {
    for (const path of pages) {
      await page.goto(site + (language === 'en' ? '' : `/${language}`) + path);
      await page.waitForTimeout(300);
      for (const [kind, text] of await page.evaluate(findProblems)) {
        count++;
        console.log(`${kind}  ${language}  ${path}  "${text.slice(0, 50)}"`);
      }
    }
  }
  await browser.close();
  console.log(count ? `${count} problems` : `TEXT FITS: ${languages.length} languages, ${pages.length} pages`);
  process.exit(count ? 1 : 0);
})();
```

A box is often wider than the words in it. A check that compares boxes reports problems that nobody can see. That is why the script puts a *range* around the letters and asks the browser where those are.

It then looks for two things. **Off screen** means that the letters pass the edge of the page. **Cut off** means that some box around them hides what doesn't fit, which includes text that ends in "…".

Text that is only there for screen readers is hidden in a box of one pixel. The script skips it.

### Step 3: Run it

This is a small page with three buttons and a tile, in English and in German:

```bash
node fit.js http://localhost:8123 en,de /
```

```text
OFF SCREEN  de  /  "Jetzt bezahlen"
CUT OFF  de  /  "Erinnerungen"
2 problems
```

"Jetzt bezahlen" means "Pay now". It was the third button in the row, and in German there is no room left for it. The English page has no problems, so you would never have seen it.

The addresses in the script follow a common pattern, with `/de/prices/` for German and `/prices/` for English. If yours look different, change the line with `page.goto`.

I ran it on this website too: 15 languages and four pages, at 360 pixels wide. It found one thing. In Japanese and Arabic, the menu button had no room for the word "Menu" and ended in "…". The other 13 languages were fine.

### Step 4: Fix the cause, not the word

The first idea is often to ask for a shorter translation. That fixes one word in one language. In my game, almost all of the problems had one of these causes:

| Cause | Fix |
|---|---|
| Buttons in a fixed row | Let the row wrap: `flex-wrap: wrap` |
| A fixed width on something with text in it | `min-width` instead of `width` |
| `white-space: nowrap` on a button | Let the words wrap, and the button grow taller |
| "…" at the end | Never on a button, a title or a price |

One wide row can push the entire page. In the game, three buttons for borrowing money didn't fit side by side in Portuguese. They made the column wider, and then every paragraph on that screen ran off the edge at the same point. It looked like ten problems, and it was one.

### Step 5: Make it part of the build

The script ends with an error when it finds something, so a build can stop there. If all languages take too long, run the longest ones on every change and the rest at night. Find out which are the longest for *your* text. For my game, they were Malay, Portuguese and Italian.

And tell your agent:

```markdown
- Every new page goes into the list for `fit.js`.
- No fixed width on anything that holds text. Rows of buttons wrap.
- Never shorten a translation to make it fit without asking.
```

## What this can't do

- **It doesn't see words on top of each other.** My game's test got that later, as [a check of its own](https://github.com/Deovandski/Sinoi-the-fisherman/pull/707): two texts whose letters cover each other. It found three places that nobody had reported.
- **It doesn't open your menus.** Pop-ups, error messages and the cart with 12 things in it need a step that opens them first.
- **It doesn't read.** A translation can fit perfectly and be wrong. Only somebody who speaks the language can tell you.
- **One width isn't every width.** Run it at 360 pixels first. Then add larger text, because some people set their phone that way.

## Final Thoughts

Translating a website has become cheap. Looking at it in every language hasn't, so let the browser do it. Copy the script, run it on your three most important pages, and see which language has been waiting to be noticed.

If your product speaks more languages than your team does, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you check all of them.
