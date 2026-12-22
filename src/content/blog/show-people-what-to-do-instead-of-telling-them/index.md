---
title: "When Nobody Reads the Instructions: Building a Screen That Shows"
subtitle: "Let your interface demonstrate itself, with the same code your visitors will use."
description: "People skip instructions. This article replaces them with a short looping demo that drives the real control, with care for motion and screen readers."
date: 2026-12-22
topics: [vibe-coding, rules]
---

You add a new gesture to your app: swipe an invoice to the right to approve it. To be safe, you also add a screen that explains it in two sentences. A week later, someone asks how to approve an invoice. They saw the screen. They pressed OK, because that is what people do with text that stands between them and their work.

This article shows how to replace those sentences with a short demo that plays by itself, and how to build it so that it can't go out of date.

## A lesson from a fishing game

My fishing game has dozens of small games, each with its own way of touching the screen. Each one opened with a card that explained it in writing. My verdict, kept in [the project's log](https://github.com/Deovandski/Sinoi-the-fisherman/blob/main/docs/white-paper/ideas/2026-12-06-333-touch-standard.md), was that nobody reads it, and that "we need to come up with an universal explainer".

The text went. Now the card shows only a title and a hand that plays the real game for a few seconds.

![Three intro cards from the game, each with a drawn hand playing: tracing a path, tapping numbered circles, and holding two squares at once](./intro-cards.png)

Three later decisions made it work:

- **One moving thing.** The first version had a demo, a second helper beside it and a blinking finger below. I asked for the opposite: only the hand moves, and there is one call for attention.
- **A short hold the first time.** The card stays up for three seconds when a player meets a game for the first time, because people also tap away pictures without looking.
- **The text still exists.** It is there for screen readers, which can't describe a moving hand.

## The options

**Option A: Better text.** Text is right for rules, prices and warnings, and for anything people will look up later. It is weak at describing a movement.

**Option B: A recorded video or GIF.** It shows the movement. It is also a recording of last month's design in one language and one size, and somebody has to remake it after every change.

**Option C: Let the real control play itself.** The demo calls the same code that a finger does. When you change the control, the demo changes with it.

## Building it

### Step 1: Write the page

```html
<!doctype html>
<html lang="en">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Approve invoices</title>
<style>
  body { font: 1rem system-ui; max-width: 24rem; margin: 2rem auto; padding: 0 1rem; }
  .track { position: relative; overflow: hidden; border-radius: .5rem; background: #d8f3e0; margin: .75rem 0; }
  .invoice { position: relative; padding: 1rem; background: #fff; border: 1px solid #999; border-radius: .5rem; touch-action: pan-y; }
  .finger { position: absolute; top: 50%; width: 2rem; height: 2rem; margin: -1rem; border-radius: 50%; border: 3px solid #1a56b0; background: #1a56b055; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
<h1>Approve invoices</h1>

<section id="intro">
  <p class="sr-only">Swipe an invoice to the right to approve it, or press its Approve button.</p>
  <div id="demo" aria-hidden="true" inert></div>
  <button id="start">Start</button>
</section>
<ul id="list" hidden></ul>

<script type="module" src="invoices.js"></script>
</html>
```

The demo is hidden from screen readers and can't be focused, because it isn't a real invoice. The sentence before it says the same thing in words.

### Step 2: Write the control and its demo

Save this as `invoices.js`. The first function is the row that people use. The second one drives that same row with a drawn finger.

```js
// The row people really use. The demo below drives this same row, so the two can't drift apart.
function makeRow(label, onApprove) {
  const row = document.createElement('div');
  row.className = 'track';
  row.innerHTML = '<div class="invoice"><span></span> <button>Approve</button></div>';
  const card = row.firstElementChild;
  card.querySelector('span').textContent = label;

  const moveTo = (x) => { card.style.translate = `${Math.max(0, x)}px`; };
  const letGo = (x) => (x > row.clientWidth * 0.4 ? onApprove(row) : moveTo(0));

  let from = null;
  card.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    from = e.clientX;
    card.setPointerCapture(e.pointerId);
  });
  card.addEventListener('pointermove', (e) => from !== null && moveTo(e.clientX - from));
  card.addEventListener('pointerup', (e) => { if (from !== null) letGo(e.clientX - from); from = null; });
  card.addEventListener('pointercancel', () => { from = null; moveTo(0); });
  card.querySelector('button').addEventListener('click', () => onApprove(row));
  return { row, moveTo };
}

// The demo: a drawn finger that swipes a real row, over and over.
function playDemo(box) {
  const { row, moveTo } = makeRow('Invoice 1001', () => {});
  const finger = document.createElement('div');
  finger.className = 'finger';
  row.append(finger);
  box.append(row);

  const show = (part) => {
    const x = part * row.clientWidth * 0.6;
    moveTo(x);
    finger.style.left = `${24 + x}px`;
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { show(0.6); return () => {}; }

  const LOOP = 2500;
  let frame = requestAnimationFrame(function step(now) {
    show(Math.min(1, (now % LOOP) / (LOOP * 0.7))); // swipe for 70% of the loop, then rest
    frame = requestAnimationFrame(step);
  });
  return () => cancelAnimationFrame(frame);
}

const list = document.querySelector('#list');
for (const label of ['Invoice 2041', 'Invoice 2042', 'Invoice 2043']) {
  const item = document.createElement('li');
  item.append(makeRow(label, () => item.remove()).row);
  list.append(item);
}

const intro = document.querySelector('#intro');
const seen = localStorage.getItem('approve-intro') === 'seen';
if (seen) { intro.hidden = true; list.hidden = false; }
else {
  const stop = playDemo(document.querySelector('#demo'));
  document.querySelector('#start').addEventListener('click', () => {
    stop();
    localStorage.setItem('approve-intro', 'seen');
    intro.hidden = true;
    list.hidden = false;
  });
}
```

The important line is the first one in `playDemo`. It calls `makeRow`, so the demo has the real row, with its real colors and its real movement. Its approve function does nothing.

### Step 3: Take care of the people it could hurt

- **People who are bothered by motion** can ask their device for less of it. For them, the demo shows one still picture of a half-finished swipe.
- **People who can't swipe** have an Approve button in every row. A gesture should be a shortcut, never the only way.
- **People who come back** don't see the demo again.

In a test at the size of a phone, a short swipe put the row back, a long swipe approved it, and the button worked from the keyboard. With less motion turned on, the demo stood still.

## What this does not do

- **It doesn't make a confusing control clear.** If the demo needs a second sentence, the control may be the problem.
- **It doesn't prove that people understood.** Watch someone use it who has never seen it. Look at the running version yourself, too. My notes on my own card say "too much stuff happening on the screen".
- **It teaches one movement.** Five demos in a row are instructions again.

## Further enhancements

- Add a small "Show me again" link for people who skipped it.
- Hold the Start button for a moment on the first visit, if your own testing shows that people press it at once.
- Use the function that plays the demo in your automated tests. In the game, the same computer player runs the demo and also tests how hard each game is.

## Final Thoughts

People aren't lazy because they skip your instructions. They came to do something, and the text was in the way. Showing the movement for three seconds respects that better than any paragraph.

If your app needs a manual that nobody opens, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find what to show instead.
