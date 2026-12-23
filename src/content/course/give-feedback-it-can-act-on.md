---
title: "Give Feedback It Can Act On"
description: "\"Make it better\" has a thousand meanings. A place, a direction and a number have one."
level: "101"
lesson: 4
readNext: [write-feedback-an-ai-can-act-on]
quiz:
  - q: "Which feedback can the AI act on best?"
    right: "Reduce the gap between the two rows on mobile, so that it all fits on one screen"
    wrong:
      - "Make the page feel lighter on mobile"
      - "The spacing is off, please improve it"
    why: "It says where, which way, and when to stop."
  - q: "You ask for something that may turn out to be impossible. What helps?"
    right: "A plan B in the same message"
    wrong:
      - "Asking for it twice"
      - "A deadline"
    why: "Without one, the AI may come back with a question or with half a fix."
  - q: "Something is off, and you can't say what. What do you do?"
    right: "Say so, and ask for three versions"
    wrong:
      - "Make up a number"
      - "Write \"make it better\""
    why: "Pretending to know sends the AI in a random direction."
---

You write "nice, but make it pop more". You get more color, bigger text and an animation. You wanted more space around the title.

## What the research says

No study turned up that compares vague and exact feedback for AI. The closest is [the Wharton test of threats and tips](https://gail.wharton.upenn.edu/research-and-insights/techreport-threaten-or-tip/). The tricks didn't help, and the authors recommend "simple, clear instructions".

So this lesson stands on examples. Judge it by what happens when you try it.

## Real examples

**A place and a goal.** Sent with a screenshot of this website:

```deo
On mobile can we reduce the gap between the top and bottom row to fit it all in one screen?
```

Where: between the rows, on mobile. Which way: smaller. When to stop: it fits on one screen. [The next version](https://github.com/Deovandski/Wizard-Deo-Solutions/pull/9) did.

**An exact version.** I kept getting screenshots of the wrong version of my game. [This ended it](https://github.com/Deovandski/sinoi-the-fisherman/issues/234):

```deo
0.2.x screenshots are still wrong. Use the code from PR #124.
```

"The old version" can be many versions. There is only one number 124.

**A goal with a plan B.** My game [flashed at the end of a trip](https://github.com/Deovandski/sinoi-the-fisherman/issues/301):

```deo
If you can't get rid of that flash or whatever is changing very quickly, put up a dark fade to handle it
```

Half of the flash could be removed. The other half belongs to the game engine, so it got the fade. Without the plan B, I would have got a question or half a fix.

**No place.** I wanted a badge on this course that explains my typos:

```deo
On the same pr, have a "(!)" notification badge that if the user clicks/hovers it expands
```

I never said where. The AI noticed, and [put it next to the title](https://github.com/Deovandski/Wizard-Deo-Solutions/pull/62) without asking me. I wanted it on the boxes with my messages:

```deo
Have the (!) on the top right of the boxes themselves, not on the heading.
```

One question would have saved a second round. So say where, and add: "If I left something out, ask me first."

## How to do it

1. **Where:** the page, the button, the second paragraph.
2. **Which way:** bigger, shorter, slower, gone.
3. **How much:** a number, even a rough one.
4. **What must stay:** the parts you like.

## Where it stops

Sometimes you only know that something is off. Say that, and ask for [three versions](../prototype-in-an-artifact/). Don't make up a number.

## Try it

Rewrite "make it better" for something you are working on. Use a place, a direction and a number.
