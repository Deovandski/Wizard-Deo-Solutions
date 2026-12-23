---
title: "Show the Problem"
description: "A screenshot or the raw error beats your best description, because you leave out what you didn't notice."
level: "101"
lesson: 3
readNext: [find-the-cause-before-the-fix]
---

"It looks weird on my phone." The AI can't see your phone. It guesses what weird means, fixes something, and now the page looks weird in a new way.

When you describe a problem, you only pass on the parts you noticed. The part you didn't notice is often the cause.

## What the research says

This is again advice from a company about its own tool. [Claude Code's guide](https://code.claude.com/docs/en/best-practices.md) says that if you already have what the AI needs, you should "hand it over instead of describing it". It names two things to paste: a screenshot of the design or the error, and the output of the command that failed.

No study turned up that measures how much this helps.

## Real examples

**A screenshot and a place.** An early version of this website's homepage had a problem with the cat in the middle. I sent a screenshot from my phone with this:

```deo
On mobile, the logo in the center is taking up too much space.

Also it is not actually centered on desktop either.
```

There are two problems there, and each one has a place: too big on mobile, not centered on desktop. [The fix](https://github.com/Deovandski/Wizard-Deo-Solutions/pull/8) took one round. The circle had filled the whole width of the map on phones, and it went down to 58%. On desktop, the headline above the logo had been pushing it down.

Look at that last part. I hadn't mentioned the headline, because I didn't know that it was the cause. The AI could find it because I said where to look.

**The error, even when you blame the wrong thing.** One of my tools runs an AI inside the browser. One evening its test page stopped working, a few hours after two updates. I wrote this:

```deo
Whatever you did compeltely broke the test
```

Under it, I pasted the message that the page showed. It said that the browser had no WebGPU, which is how a website uses the graphics card.

I was wrong about the updates. Neither of them had touched that part. The browser itself had switched WebGPU off, and closing and opening it again fixed the page. If I had only sent the blame, the AI would have searched for a mistake in code that was fine.

## How to do it

- **It looks wrong:** send a screenshot. Say which device it was, and point at the spot.
- **It gives an error:** paste the whole error. Don't retype it, and don't pick the line that looks important.
- **It does the wrong thing:** write what you did, what you expected and what happened instead.
- **You have a theory:** send it too, and call it a theory.

Before you send it, look for passwords, keys and customer names. Errors and screenshots love to carry them.

## Where it stops

A picture shows what is wrong, and it doesn't show what you want. Add one line about that, unless it's obvious.

## Try it

Take the last problem that you described in words. Send only the screenshot or the error, with one line of text. Compare the first answer you get with the one from before.
