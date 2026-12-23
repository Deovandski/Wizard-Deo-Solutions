---
title: "When One Slow Moment Makes Everything Jump: Giving Your Animation a Steadier Clock"
subtitle: "Thirty lines that turn a jump into a short pause."
description: "A computer that hiccups for a moment makes every animation leap ahead. A small clock turns the leap into a pause, and doesn't punish slow devices. Code included."
date: 2026-12-23
topics: [vibe-coding]
---

Your warehouse training app shows boxes on a moving belt, and the trainee taps the ones that are damaged. For most people it works well. Then somebody says that a box "teleported" past them, and that they lost a point for it.

The computer was busy for a moment. When it came back, the app looked at the clock, saw that time had passed, and moved every box to where it should be by now. The math was correct. The person never had a chance.

This article shows how to build a clock that slows down for such a moment, without giving anybody extra time.

## The options

**Option A: Move a fixed step per picture.** Nothing ever jumps. On a screen that draws 120 pictures a second, though, everything moves twice as fast as on one with 60.

**Option B: Move by the time that has passed.** This is what most tutorials teach, and the speed is right on every screen. After a freeze, all of the lost time arrives at once.

**Option C: Move by the time that has passed, up to a limit.** Normal pictures are untouched. A freeze moves things a little, not all the way.

The hard part of option C is the limit. If you choose 33 milliseconds, a cheap phone that always needs 50 will run in slow motion forever.

## Where this comes from

In my open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), the notes of a rhythm minigame sometimes jumped ahead. The biggest freezes could be removed at the source. For any that were left, I asked: "maybe we should cap it to the frame rate? And choose either 30, 60 or 120 based on the phone resources?"

The agent looked up how others do it. Game engines do have such a limit, but a very high one, because it is there to protect them from a much bigger problem. A freeze of 80 milliseconds goes straight through, and 80 milliseconds is enough to miss a note.

[The answer](https://github.com/Deovandski/Sinoi-the-fisherman/pull/450) was a limit that the device sets for itself: **at most twice the time of a normal picture on this device.** One clock does that for all of the minigames, so none of them had to be changed.

## Building it

### Step 1: The clock

Save this as `clock.js`:

```js
// The seconds an animation may move by, for each picture the screen draws.
export class SteadyClock {
  recent = new Array(31).fill(1 / 60);     // the last 31 frames, about half a second
  next = 0;

  step(seconds) {
    const allowed = this.cap();
    this.recent[this.next] = seconds;
    this.next = (this.next + 1) % this.recent.length;
    return Math.min(seconds, allowed);
  }

  cap() {
    const sorted = [...this.recent].sort((a, b) => a - b);
    const normal = sorted[15];             // the one in the middle
    return Math.min(0.1, Math.max(1 / 30, 2 * normal));
  }
}
```

It remembers how long the last 31 pictures took, puts those in order, and takes the one in the middle. That is the *median*, and it is the reason why this works. With an average, one long freeze would raise the limit for the next one. The one in the middle doesn't care about a few strange values.

The two fixed numbers are guard rails. The limit is never under 1/30 of a second, so that a fast screen may miss a picture without any effect. It is never over a tenth of a second, however slow the device is.

### Step 2: See what it does

Save this as `try.mjs` and run `node try.mjs`:

```js
import { SteadyClock } from './clock.js';

const ms = (s) => `${Math.round(s * 1000)} ms`;

function freeze(name, normal, frozen, times = 1) {
  const clock = new SteadyClock();
  for (let i = 0; i < 60; i++) clock.step(normal);
  const usual = clock.step(normal);
  let moved;
  for (let i = 0; i < times; i++) moved = clock.step(frozen);
  console.log(`${name.padEnd(28)} usual ${ms(usual).padEnd(6)} freeze ${ms(frozen).padEnd(7)} moves ${ms(moved)}`);
}

freeze('60 pictures a second', 1 / 60, 0.08);
freeze('three freezes in a row', 1 / 60, 0.08, 3);
freeze('a slow phone, 30 a second', 1 / 30, 0.08);
freeze('a fast screen, 120 a second', 1 / 120, 1 / 60);
freeze('a very long freeze', 1 / 60, 0.5);
```

```text
60 pictures a second         usual 17 ms  freeze 80 ms   moves 33 ms
three freezes in a row       usual 17 ms  freeze 80 ms   moves 33 ms
a slow phone, 30 a second    usual 33 ms  freeze 80 ms   moves 67 ms
a fast screen, 120 a second  usual 8 ms   freeze 17 ms   moves 17 ms
a very long freeze           usual 17 ms  freeze 500 ms  moves 33 ms
```

The first line is the usual case. The computer was gone for 80 milliseconds, and the boxes moved as if it had been 33.

The third line is the important one. A phone that always draws 30 pictures a second gets a higher limit by itself, so its normal pictures pass untouched.

### Step 3: Use it for what moves, and not for what counts

```js
import { SteadyClock } from './clock.js';

const clock = new SteadyClock();
const endsAt = performance.now() + 60_000;   // the round takes one real minute
let last = performance.now();

function draw(now) {
  const moved = clock.step((now - last) / 1000);
  last = now;
  moveBoxes(moved);                          // the steadier clock
  showTimeLeft((endsAt - now) / 1000);       // the real one
  if (now < endsAt) requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
```

There are two clocks here, and that is on purpose. If the minute also slowed down during a freeze, a slow computer would give people more time. In the game, a test checks exactly that: a freeze of 250 milliseconds moves the fish by one small step, and the round's timer by the full 250.

### Step 4: Put it in one place

If you have ten animations, don't add this to ten files. Find the one place that all of them get their time from. If there is no such place, that is the change to ask for first:

```text
Find everything in this app that moves by itself: animations, countdowns, timers.
Make a table: the file, where it gets its time from, and whether it moves
something on the screen or counts real time.
Don't change anything yet.
```

## When not to use it

- **When there's music.** If things have to match a song, follow the song's position. The song doesn't wait, so a steadier clock would slowly drift away from it.
- **When several people see the same thing.** Two players in one race need the same time, so a freeze has to be made up somewhere.
- **For plain CSS animations.** The browser runs those by itself, and [often without your code](../let-the-device-do-the-animation/).

It also doesn't remove the freeze. Look for the reason first. This is for the ones that you can't prevent, because somebody's virus scanner has just started.

## Final Thoughts

"It jumped" is hard to believe when it never happens on your computer. Your computer is probably fast, and it wasn't doing anything else. Build for the moment when it is busy, and decide what should wait and what shouldn't.

If your app behaves on your desk and nowhere else, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find out what it does out there.
