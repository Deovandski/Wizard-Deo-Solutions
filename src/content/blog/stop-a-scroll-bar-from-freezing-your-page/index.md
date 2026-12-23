---
title: "When a Scroll Bar Freezes Your Page: Finding a Layout That Chases Itself"
subtitle: "Two parts that answer each other, sixty times a second."
description: "A layout that reacts to its own size can flicker or freeze: the scroll bar appears, the text shrinks, the bar goes. A page to try it on, and three ways out."
date: 2026-12-23
topics: [vibe-coding]
---

A customer sends you a video. The list on your page is shaking. It gets wider, then narrower, then wider again, as fast as the screen can draw it. On your computer it's perfectly still.

You ask an AI agent, and it finds nothing wrong. Each piece of the code is correct. The list gets a scroll bar when it's too long, and the cards become smaller when there is less room.

Those two sentences are the bug. This article shows how two correct rules can chase each other, how to recognize it, and how to stop it.

## How it happens

1. The cards are roomy, and the list is a little too tall. A scroll bar appears.
2. The scroll bar takes 16 pixels, so the cards have less room. They switch to their compact form.
3. The compact cards are shorter. Everything fits, and the scroll bar goes away.
4. There is more room again, so the cards become roomy. Back to step 1.

It needs a very particular length. With one card less, there is never a scroll bar. With one card more, there always is. That is why it happens to one customer and not to you.

Text does the same without any code. When the room gets narrower, a line wraps, and the text gets taller.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), had this several times. These three came within a week, in three different places.

- **It flickered.** A pop-up on the map [jumped between two positions](https://github.com/Deovandski/Sinoi-the-fisherman/issues/291), above and below a town. My report said that it was "flashing in two places like crazy".
- **It froze.** One pop-up, for one trip between two towns, [locked up the game](https://github.com/Deovandski/Sinoi-the-fisherman/pull/296). The cards and the scroll bar kept resizing each other inside a single frame, so the frame never ended.
- **It crashed, on the German settings.** They had [just enough text](https://github.com/Deovandski/Sinoi-the-fisherman/pull/662) to need a scroll bar in a wide window. A test that opens every screen in every language found it.

A game engine can freeze from this. A browser is kinder. It stops the circle once per picture, and you see the shaking.

## Building it

### Step 1: See it

Save this as `loop.html` and open it in Chrome on a computer:

```html
<!doctype html>
<meta charset="utf-8">
<style>
  .list { width: 200px; height: 120px; overflow-y: auto; font: 16px/20px monospace; }
  .list::-webkit-scrollbar { width: 16px; }
  .steady { scrollbar-gutter: stable; }
</style>
<div class="list"><div class="text"></div></div>
<script>
  const list = document.querySelector('.list');
  const text = document.querySelector('.text');
  if (location.hash === '#steady') list.classList.add('steady');

  let changes = 0, last = 0;
  function fit() {
    const width = list.clientWidth;                       // smaller while the scroll bar shows
    if (width === last) return;
    last = width;
    changes++;
    // Roomy cards when there's space, compact ones when there isn't.
    const roomy = width > 190;
    text.innerHTML = `<p style="margin:0;height:${roomy ? 44 : 36}px">Order</p>`.repeat(3);
  }
  new ResizeObserver(fit).observe(text);
  setTimeout(() => { document.title = changes + ' changes'; }, 1000);
</script>
```

After a second, the title of the tab shows how often the layout changed its mind. In a test, that was:

```text
61 changes
```

That is once for every picture that the screen draws. It never stops.

### Step 2: Reserve the room

Now open `loop.html#steady`. The title says `1 changes`.

The difference is one line of CSS:

```css
scrollbar-gutter: stable;
```

It keeps the space for the scroll bar free, whether the bar is there or not. The width no longer depends on the height, so the circle is broken. This is the best fix when a scroll bar is part of the problem, and [current browsers support it](https://developer.mozilla.org/en-US/docs/Web/CSS/scrollbar-gutter).

My game has no CSS, and its fix is the same idea: the column has one width, with room for the bar.

### Step 3: If you can't reserve it, don't answer so quickly

Sometimes the circle has no scroll bar in it. A pop-up that sits above a button when it fits, and below it when it doesn't, can flip forever as well. Give it a reason to stay where it is:

```js
// Goes to the other side only when it is clearly too big for this one.
if (side === 'above' && roomAbove < height - 8) side = 'below';
if (side === 'below' && roomBelow < height - 8 && roomAbove >= height) side = 'above';
```

A heater works like that. It switches on at 19 degrees and off at 21. If both were 20, it would click all day.

In the game, the pop-up now remembers the side that it opened on, and it has to be 8 pixels too big before it moves.

### Step 4: Put a stop behind it

If your own code changes sizes, count how often it does so:

```js
let tries = 0;
function resize() {
  if (++tries > 5) return;                 // it won't settle, so leave it as it is
  requestAnimationFrame(() => { tries = 0; });
  // ... measure and change the size here
}
```

This isn't a fix. It turns a frozen page into a page that is slightly too tall, and customers can live with that one. It helps only when a circle runs inside one frame, which is the kind that freezes.

## How to recognize it

Look for these signs in a bug report:

- It shakes, flickers or freezes, and nobody touched anything.
- It happens in one language, at one window size, or with one customer's data.
- It goes away when you open the developer tools, because the window is then smaller.
- The browser's console says "ResizeObserver loop completed with undelivered notifications".

When you ask an AI agent, describe the circle and not the shaking:

```text
This list flickers for one customer. I suspect that its size depends on itself.
Find everything that changes the width or height of the list or of what's in it.
For each: what does it read, and what does it change?
Show me any circle, step by step. Don't change the code yet.
```

"What does it read, and what does it change" is the question that finds it. If one rule reads what another one changes, and the other way round, you have your circle.

## What this can't do

- **You may not see it on your computer.** On phones and on many Macs, scroll bars float above the page and take no room. The example page sets the width of the bar, so that it always counts.
- **A reserved gutter shows.** There is a thin empty strip when there is no bar. Most people never notice.
- **Not every flicker is a circle.** A picture that loads late moves things once. This moves them forever.

## Final Thoughts

When two correct rules shake your page, don't look for the broken one. Look for the circle, and take away the piece that lets it close. Usually that is 16 pixels, reserved in advance.

If your page does something strange for one customer and never for you, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find out why.
