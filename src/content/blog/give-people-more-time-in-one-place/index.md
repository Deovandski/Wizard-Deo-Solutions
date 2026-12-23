---
title: "When Five Seconds Isn't Enough: Accessibility Settings in One Place"
subtitle: "One small file for all of the waiting times, and a check that nothing goes around it."
description: "Let people ask for more time, without touching every screen. One file with all the waiting times, one function that reads it, and a check for the build."
date: 2026-12-23
topics: [ai, vibe-coding]
---

A message appears at the bottom of your page: "Your order was changed. Undo?" After five seconds, it's gone.

Five seconds is plenty for you, because you wrote the message. It isn't for somebody who reads slowly, who uses a magnifier, or who is holding a child. They saw that something was there, and now they don't know what they agreed to.

You decide to add a setting for more time. Then you find out that your app waits in thirty places, each with its own number. This article shows how to bring them together, so that one setting works everywhere, including in the places that don't exist yet.

## The options

**Option A: Make everything slower for everybody.** It's simple. Most people will be annoyed, and for some it's still too fast.

**Option B: Add the setting to each screen.** You will miss some. The next screen won't have it, because the person or the agent who builds it doesn't know.

**Option C: One place that everything asks.** The numbers live in one file, and one function gives them out. The setting is applied there, and no screen needs to know about it.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), is full of moments where timing matters. I asked for a proposal on accessibility, and picked eight settings from it. Among them are a slower game, more generous timing, a higher contrast, larger text and layouts for left-handed people.

Eight settings in dozens of minigames could have been a lot of work. [It was one change](https://github.com/Deovandski/Sinoi-the-fisherman/pull/611), because the minigames already got their time and their numbers from a shared place:

- **Game speed** slows the one clock that all minigames run on. You can choose 100, 90, 80 or 70 percent.
- **Generous timing** makes the moment to press, or the target, 30% bigger. [One file](https://github.com/Deovandski/Sinoi-the-fisherman/blob/main/game/data/access.json) lists for each minigame which numbers that means.
- **All of it is kept on the device** and not in the saved game, because it belongs to the person and not to their progress.

Later came a setting for people whose headphones or TV are always a bit late. That one fits only four of the minigames. [They are in the same file](https://github.com/Deovandski/Sinoi-the-fisherman/pull/947), so adding a fifth begins with a word in a list.

## Building it

### Step 1: All waiting times in one file

Save this as `access.json`:

```json
{
  "_about": [
    "choices: how much more time a person can ask for. 1 is normal.",
    "times: seconds. Every wait in the app has its number here.",
    "never: times that stay the same for everybody, and why."
  ],
  "choices": [1, 2, 10],
  "times": {
    "message_disappears": 5,
    "cart_is_held": 600,
    "signed_out_after": 900,
    "auction_closes": 3600
  },
  "never": {
    "auction_closes": "The end has to be the same moment for all bidders."
  }
}
```

The names say what happens, not how long it takes. "message_disappears" is still true when somebody changes the number.

The last part is as important as the first. An auction has to end at the same moment for everybody, so more time isn't possible there. Write down the reason, or somebody will "fix" it.

### Step 2: One function

Save this as `access.js`:

```js
import { readFileSync } from 'node:fs';
const DATA = JSON.parse(readFileSync(new URL('access.json', import.meta.url)));

/** The seconds for one wait, for a person who chose `more` time. */
export function seconds(name, more = 1) {
  if (!(name in DATA.times)) throw new Error(`"${name}" is not in access.json`);
  if (!DATA.choices.includes(more)) more = 1;
  return DATA.times[name] * (name in DATA.never ? 1 : more);
}
```

This is what it returns when somebody has chosen normal, twice, or ten times as much time:

```text
                     x1   x2   x10
message_disappears   5    10   50
signed_out_after     900  1800 9000
auction_closes       3600 3600 3600
```

Ten times sounds like a lot. It comes from [the accessibility guidelines for the web](https://www.w3.org/WAI/WCAG21/Understanding/timing-adjustable.html). They say that people should be able to turn a time limit off, to extend it, or to adjust it to at least ten times its normal length. There are exceptions, and an auction is one of the examples.

This version reads the file with Node.js. In a browser, import the JSON through your build tool instead.

### Step 3: Use it

```js
import { seconds } from '../access.js';
export function show(box, text, person) {
  box.textContent = text;
  setTimeout(() => { box.textContent = ''; }, seconds('message_disappears', person.moreTime) * 1000);
}
```

The message doesn't know that there is a setting. It asks how long to stay, and gets an answer for this person.

### Step 4: A check that nothing goes around it

The next feature will come with `setTimeout(hideHint, 3000)`, because that's how everybody writes it. Save this as `check.mjs`, and run it in your build:

```js
// node check.mjs <folder>: finds waits that don't ask access.js
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const WAIT = /set(?:Timeout|Interval)\s*\(/;
let found = 0;
for (const file of readdirSync(process.argv[2], { recursive: true })) {
  if (!/\.(js|ts|mjs)$/.test(file)) continue;
  readFileSync(join(process.argv[2], file), 'utf8').split('\n').forEach((line, i) => {
    if (WAIT.test(line) && !line.includes('seconds(') && !line.includes('// same for everybody:')) {
      console.log(`${file}:${i + 1}  ${line.trim()}`);
      found++;
    }
  });
}
console.log(found ? `Waits that ignore access.js: ${found}` : "ok");
process.exit(found ? 1 : 0);
```

```text
$ node check.mjs src
hint.js:1  setTimeout(hideHint, 3000);
Waits that ignore access.js: 1
```

Some timers have nothing to do with people. A clock on the page has to draw itself each second. Those get a comment with a reason, and the check lets them through:

```js
setInterval(drawClock, 1000); // same for everybody: it only shows the time
```

### Step 5: Tell your agent

```markdown
- Every wait that a person notices has a name in access.json and uses seconds().
- A new one goes in the same file. If it can't be made longer, add it to "never"
  and say why.
- An accessibility setting is applied in the shared place, never in a single screen.
```

## The same idea for other settings

| Setting | The one place |
|---|---|
| Larger text | One size in the CSS that all others are calculated from |
| Less movement | The CSS rule for `prefers-reduced-motion`, which people have already set on their device |
| Contrast and colors | Color names in one block of CSS, never a color inside a component |
| Captions for sounds | The function that plays a sound also shows its text |

If there is no such place in your project yet, creating it is the actual work. The setting is a line or two afterwards.

## What this can't do

- **It doesn't tell you what people need.** I started with a list of common needs. Somebody who lives with one of them will see what's missing.
- **The best time limit is often none.** Does the message really have to go away? If it can wait until it's closed, you don't need a setting for it.
- **The check only reads lines.** It finds the usual way of writing a timer. An animation in CSS that hides something goes past it.
- **A setting has to be found.** Offer it where the time runs out: "Do you need more time?"

## Final Thoughts

It's easy to believe that accessibility is a big project for later. It gets big when every screen has its own numbers. Collect them in one file today, even without any setting. When the first person asks for more time, the answer will be yes by the afternoon.

If you'd like your software to work for more people without rebuilding it, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find the one place.
