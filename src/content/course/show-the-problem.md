---
title: "Show the Problem"
description: "A screenshot or the raw error beats your best description, because you leave out what you didn't notice."
level: "101"
lesson: 3
readNext: [find-the-cause-before-the-fix]
quiz:
  - q: "Your program shows an error. What do you send?"
    right: "The whole error, pasted"
    wrong:
      - "The one line that looks important"
      - "A summary in your own words"
    why: "The part that you didn't notice is often the cause."
  - q: "You think that you know the cause. What do you do with your theory?"
    right: "Send it, and call it a theory"
    wrong:
      - "Keep it to yourself"
      - "Send only the theory, to save time"
    why: "In the second example, my theory was wrong and the pasted error was right."
  - q: "What do you look for before you send a screenshot?"
    right: "Passwords, keys and customer names"
    wrong:
      - "Spelling mistakes"
      - "The right file format"
    why: "Errors and screenshots love to carry them."
---

"It looks weird on my phone." The AI can't see your phone. It guesses, fixes something, and now the page looks weird in a new way.

You only describe what you noticed. The part you didn't notice is often the cause.

## What the research says

A company's advice about its own tool again. [Claude Code's guide](https://code.claude.com/docs/en/best-practices.md) says to "hand it over instead of describing it": paste the screenshot, or the output of the command that failed.

No study turned up that measures how much this helps.

## Real examples

**A screenshot and a place.** The cat on this website's homepage looked wrong. I sent a screenshot from my phone with this:

```deo
On mobile, the logo in the center is taking up too much space.

Also it is not actually centered on desktop either.
```

Two problems, each with a place. [One round fixed both](https://github.com/Deovandski/Wizard-Deo-Solutions/pull/8). On desktop, the headline had been pushing the logo down. I never mentioned the headline, because I didn't know. The AI found it because I said where to look.

**The error, even with the wrong theory.** One of my test pages stopped working, a few hours after two updates.

```deo
Whatever you did compeltely broke the test
```

Under it, I pasted the page's message: no WebGPU, which is how a website uses the graphics card. The updates hadn't touched that. The browser had switched it off, and reopening the browser fixed the page. My theory was wrong. The pasted error was right.

## How to do it

- **It looks wrong:** a screenshot, the device, and the spot.
- **It gives an error:** the whole error, pasted. Don't pick the line that looks important.
- **It does the wrong thing:** what you did, what you expected, what happened.
- **You have a theory:** send it, and call it a theory.

First, look for passwords, keys and customer names. Errors and screenshots love to carry them.

## Where it stops

A picture shows what is wrong, not what you want. Add one line about that.

## Try it

Take the last problem that you described in words. Send only the screenshot or the error, with one line of text. Compare the answers.
