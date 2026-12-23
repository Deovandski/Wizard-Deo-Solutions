---
title: "Give Feedback It Can Act On"
description: "\"Make it better\" has a thousand meanings. A place, a direction and a number have one."
level: "101"
lesson: 4
readNext: [write-feedback-an-ai-can-act-on]
---

You get a first version, and it's almost right. You write "nice, but make it pop more". The next version has more color, bigger text and an animation. You wanted more space around the title.

The second message decides if the AI gets closer or starts to wander.

## What the research says

No study turned up that compares vague feedback with exact feedback for AI. What exists points the same way: in [the Wharton tests on threats and tips](https://gail.wharton.upenn.edu/research-and-insights/techreport-threaten-or-tip/), the tricks didn't help, and the authors recommend "simple, clear instructions" instead.

So this lesson stands on examples. Judge it by what happens when you try it.

## Real examples

**A place and a goal.** After the logo on this website was fixed, I sent a screenshot and this:

```deo
On mobile can we reduce the gap between the top and bottom row to fit it all in one screen?
```

It says where (between the two rows, on mobile), which direction (smaller) and when to stop (it all fits on one screen). [The next version](https://github.com/Deovandski/Wizard-Deo-Solutions/pull/9) fit.

**An exact version.** I had asked for screenshots of older versions of my game, and the wrong ones came back. [This message](https://github.com/Deovandski/sinoi-the-fisherman/issues/234) ended it:

```deo
0.2.x screenshots are still wrong. Use the code from PR #124.
```

"The old version" can be many versions. There is only one number 124.

**A goal with a plan B.** My game flashed for a moment at the end of a trip. [I wrote](https://github.com/Deovandski/sinoi-the-fisherman/issues/301):

```deo
If you can't get rid of that flash or whatever is changing very quickly, put up a dark fade to handle it
```

The flash turned out to have two parts. One could be removed. The other belongs to the game engine, so it got the dark fade. Without the plan B, the AI would have come back with a question or with half a fix.

## How to do it

Give each note as many of these as you have:

1. **Where:** the page, the button, the second paragraph.
2. **Which way:** bigger, shorter, slower, gone.
3. **How much:** a number, even a rough one. "About 30% faster" is fine.
4. **What must stay:** the parts you already like.

## Where it stops

Sometimes you only know that something is off. Say that, and ask for [three versions](../prototype-in-an-artifact/) instead of pretending to have a number.

## Try it

Rewrite "make it better" for something that you are working on right now. Use a place, a direction and a number.
