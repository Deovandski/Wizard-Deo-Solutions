---
title: "When the First Press Lands on Cancel: Four Questions for Every Screen"
subtitle: "What did they come for, how do they leave, what else is here, what is this?"
description: "Four questions that make any screen easier to use, with a script that counts how many key presses it takes to reach the button people came for. For any website."
date: 2026-12-23
topics: [ai, vibe-coding]
---

Somebody in accounting pays forty invoices a day in your system. They don't use the mouse, because the keyboard is faster. On each invoice, they press Tab seven times to reach the button that says "Pay". The fourth stop is "Cancel", and twice a week they press Enter too early.

Nobody designed it like that. The page grew. Somebody added a link here and a button there, and each time it looked fine.

This article shows four questions to ask about every screen, and a script that answers the first one with a number.

## The options

**Option A: Redesign everything.** It might get better. People who know the old version by heart have to start again.

**Option B: Fix complaints.** The ones who have complaints about key presses are few, and they have usually given up on telling you.

**Option C: Give every screen the same four answers.** You keep the look, and change what comes first. It can be checked by a script, so it stays that way.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), was made for touch. Then it had to work with a controller. The game I compared it with was Dave the Diver, which is "so intuitive, easy to navigate, and everything just makes sense from an UX standpoint".

An agent measured 22 of my game's screens with simulated presses. [This is what it found](https://github.com/Deovandski/Sinoi-the-fisherman/blob/main/docs/white-paper/16-controls-and-screens.md):

- On 13 of them, the first press landed on the button that leaves.
- Selling three fish took 14 presses.
- On 8 of them, the strip that explains the buttons covered something that you could press.

None of the 13 looked like a mistake. The way out sits at the top left, which is a good place for it, and the first press went there.

After [the change](https://github.com/Deovandski/Sinoi-the-fisherman/pull/1054), a screen opens on the thing that it's for. Selling all of the fish is two presses.

## The four questions

**1. What did they come for?** That comes first, and it's ready when the screen opens. On an invoice, it is paying. In a search, it's the search box.

There is one exception. If the main thing costs money or destroys something, start on the safe choice. In the game, a loan shark's screen starts on paying back, or on leaving if you owe nothing, and never on taking a loan.

**2. How do they leave?** Always in the same place, with the same key. Esc closes what is on top.

**3. What else is here?** The rest, in an order that makes sense. At most one shortcut, for the thing that people do all day.

**4. What is this?** Every word that a new person won't understand has an explanation, and it opens the same way everywhere.

Try them on a screen of yours. The first question is often the hardest, because the honest answer is "three different things". Then it may be three screens.

## Building it

### Step 1: Count the presses

You need Node.js and [Playwright](https://playwright.dev/):

```bash
npm install playwright
npx playwright install chromium
```

Save this as `first-press.js`:

```js
// node first-press.js <page> "<name of the main button or field>"
const { chromium } = require('playwright');

(async () => {
  const [url, goal] = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(url);
  const name = () => page.evaluate(() => {
    const e = document.activeElement;
    if (!e || e === document.body) return '(nothing)';
    const label = e.labels?.[0]?.textContent;
    return (e.getAttribute('aria-label') || label || e.textContent || e.placeholder || e.tagName).trim().replace(/\s+/g, ' ');
  });
  console.log(`opens on:  ${await name()}`);
  const steps = [];
  let here = await name();
  while (here !== goal && steps.length < 100) {
    await page.keyboard.press('Tab');
    here = await name();
    steps.push(here);
  }
  if (here !== goal) console.log(`never reached "${goal}"`);
  else console.log(`"${goal}" is press number ${steps.length}: ${steps.join(' > ')}`);
  await browser.close();
  process.exit(here === goal ? 0 : 1);
})();
```

It opens a page, presses Tab until it arrives at the button you named, and writes down every stop on the way.

### Step 2: Try it on a page

This is the invoice from the beginning:

```html
<!doctype html>
<html lang="en"><title>Pay an invoice</title>
<nav><a href="/">Home</a> <a href="/invoices/">Invoices</a> <a href="/help/">Help</a></nav>
<main>
  <button>Cancel</button>
  <h1>Invoice 1042, $310.00</h1>
  <a href="/terms/">Terms</a>
  <label>Card number <input name="card"></label>
  <button>Pay $310.00</button>
</main>
</html>
```

```text
$ node first-press.js http://localhost:8126/before.html 'Pay $310.00'
opens on:  (nothing)
"Pay $310.00" is press number 7: Home > Invoices > Help > Cancel > Terms > Card number > Pay $310.00
```

### Step 3: Move things

```html
<!doctype html>
<html lang="en"><title>Pay an invoice</title>
<a href="#card">Skip to payment</a>
<nav><a href="/">Home</a> <a href="/invoices/">Invoices</a> <a href="/help/">Help</a></nav>
<main>
  <h1>Invoice 1042, $310.00</h1>
  <label>Card number <input id="card" name="card" autofocus></label>
  <button>Pay $310.00</button>
  <button>Cancel</button>
  <a href="/terms/">Terms</a>
</main>
</html>
```

```text
opens on:  Card number
"Pay $310.00" is press number 1: Pay $310.00
```

The page looks nearly the same. Three things changed:

- **The card number is ready when the page opens.** That's `autofocus`. Use it only on pages with one clear purpose. Somebody with a screen reader starts in that field too, and hasn't heard what is above it. Here, that would be the amount, so the button repeats it.
- **Cancel comes after Pay.** The order in the code is the order of the Tab key. Don't change it with `tabindex` numbers. Move the elements.
- **There is a skip link** as the first thing on the page, for everybody who goes back to the top.

Pay isn't the first thing itself. It costs money, so the first stop is the field, and one more press gets you there.

### Step 4: Keep it that way

The script ends with an error when it can't reach the button. Add a limit, and put your five most important pages in your build:

```js
if (steps.length > 3) { console.log('too far away'); process.exit(1); }
```

Then give your agent the four questions, because it's the one that adds the next link:

```markdown
## Every screen answers four questions
1. What did they come for? The focus starts there. If that costs money or deletes
   something, it starts on the safe choice.
2. How do they leave? Same place on every screen, and Esc.
3. What else is here? In the order people need it. One shortcut at most.
4. What is this? The same "?" on everything that needs explaining.
Write the four answers in the pull request when you add or change a screen.
```

The last line does more than the rest. It's hard to write down "what did they come for" and then put it in seventh place.

## What this can't do

- **It counts, and it doesn't judge.** Two presses to the wrong button are worse than five to the right one.
- **Tab isn't everything.** People with screen readers jump between headings, and phone users scroll. Good headings matter as much as good order.
- **Numbers aren't people.** When the game's change was finished, the description said that nobody had tried it on a real controller yet. I did that the same evening, and [19 tickets](https://github.com/Deovandski/Sinoi-the-fisherman/issues/1075) came out of it. Five were bugs. After a script says "good", use it yourself.

## Final Thoughts

People open a screen to do one thing. Ask what it is, put it first, and make sure that the way out isn't in front of it. You don't need a new design for that, and forty invoices a day is a lot of saved presses.

If your team has learned to live with a screen that nobody likes, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you ask it four questions.
