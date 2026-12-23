---
title: "When Working Code Isn't Fast Code: Building a Performance Pass with Claude"
subtitle: "The AI writes the code. Somebody still has to say what fast means, and ask why."
description: "AI gives you code that works, not code that is fast. How a budget, seven questions and a measurement cut an app's wake-ups from 6,479 a minute to 29."
date: 2026-12-23
topics: [vibe-coding, ai]
---

You ask an AI for a small app that sits in the tray and shows the time on a pair of LED panels. It works on the first evening. The tests pass, the picture is right, and there is nothing left to complain about.

Then you look closer. The clock on the panel changes once a minute. The app behind it wakes up twenty times a second to check whether it is time yet.

Nobody asked for that, and nobody asked for the opposite either. This article shows how to run a performance pass with an AI: the numbers to write down first, the questions to ask, and a real before and after from an app that Claude wrote under a human's architecture.

## The options

**Option A: Ship what works.** For a script that runs once a day, this is the right answer. Speed that nobody notices is not worth an evening.

**Option B: Ask the AI to "make it faster".** You get changes, and some of them help. But the AI has to guess what matters to you. It may speed up a function that takes one thousandth of the time and leave the timer that never stops.

**Option C: Give it a budget and question the design.** You decide what the app may cost and where that cost comes from. The AI finds the places, writes the code and the tests. You measure.

Option C needs somebody who knows how the parts fit together: what a timer does to a laptop, what the device can do by itself, and which work can simply be left out. That is architecture, and it is the part that you can't vibe code away.

## The example

[Deo's LED Matrix Manager](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager) is a Windows tray app for the two LED panels of a Framework Laptop 16. Claude wrote most of the code. The history is public, so you can follow who brought what:

- **The requirements came first.** The first version of [the requirements](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager/blob/main/docs/REQUIREMENTS.md) says that the app "uses almost no resources when idle". It sets about 0% processor time and less than 60 MB of memory, and it rules out third-party packages in the finished app.
- **The design was a discussion.** Before the animations were built, [a proposal](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager/blob/main/docs/proposals/ANIMATION-TEXT-CRT.md) listed what the device can do, a target for each kind of picture, and questions for the owner. The answers are written at the end of it.
- **The first build worked.** It passed all of its 100 tests, and a still picture cost next to nothing, as the target said. Almost everything else ran on a fixed clock, twenty times a second.
- **Then came the performance pass.** [One commit](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager/commit/0ee91c1), in 26 files, that adds no new feature.

## Running the pass

### Step 1: Write the budget before the code

A budget has a situation and a number. "Fast" is a wish. "0% when nothing moves" is something that a test can fail.

Put it where the AI reads it at the start of every session, such as `CLAUDE.md`:

```markdown
## Performance budget
- Nothing on screen changes: no timers, no wake-ups, no writes to the device.
- A clock that shows minutes: one wake-up a minute.
- An animation: under 1% processor time, and only while somebody can see it.
- Memory with the window closed: under 60 MB.

Work only when something is due. No polling loops and no fixed timers
without a comment that says why.
Don't add a package without asking me first.
When you say that something is faster, show the number before and after.
```

### Step 2: Ask seven questions

These go to the AI after the feature works, one at a time. Each of them has an answer in the commit above.

1. **What wakes this app up when nothing changes?** Ask for a complete list. Here it was the 50 ms clock, and a worker for each panel that woke up every second to look for work.
2. **Do we send something that the other side already has?** The app sent both pictures again whenever a setting changed or the window opened. Now it skips a picture that is already on the panel.
3. **Can somebody else do this work?** The panels can scroll a picture by themselves. Two more animations could use that. [Let the device do the work](../let-the-device-do-the-animation/) explains how.
4. **What runs while nobody is looking?** The preview in the window kept moving while the window was minimized.
5. **What do we create again and again, only to throw it away?** Lists, small arrays for each command, a text layout that was worked out again although the text was the same.
6. **Is this quality visible?** The old TV effect ran at 20 pictures a second. At 10 it costs half. This one is a decision about looks, so a person has to make it.
7. **What did we get for this package?** That answer has [its own article](../call-windows-directly-instead-of-adding-a-nuget-package/).

Ask "why" about the answers as well. In [a discussion about the app](https://community.frame.work/t/led-matrix-windows-app-white-rabbit/85889/11), I put it like this: "the more detailed the info, the more you question it, and the more you push it to create Claude rules and structure, the more changes you catch when Claude slips up and vibe-codes instead of executing the grunt work you structured."

### Step 3: Measure both versions the same way

For this article, the version before the pass and the commit itself ran side by side for one minute per situation. The panels were simulated, so that every command could be counted.

This is how often the threads of the app woke up in one minute:

| Showing | Before | After |
| --- | ---: | ---: |
| Still picture | 125 | 12 |
| Clock (HH:MM) | 6,479 | 29 |
| Helix | 7,312 | 12 |
| Digital rain | 7,413 | 3,343 |
| Old TV effect | 8,342 | 3,471 |
| LEDs off | 131 | 4 |

And this is the processor time in the same minute, in milliseconds:

| Showing | Before | After |
| --- | ---: | ---: |
| Still picture | 32 | 6 |
| Clock (HH:MM) | 654 | 38 |
| Helix | 627 | 8 |
| Digital rain | 610 | 329 |
| Old TV effect | 694 | 323 |
| LEDs off | 37 | 6 |

The clock is the row to look at. Both versions sent the same two pictures to the panels in that minute. All the rest was checking.

### Step 4: Read the row that didn't improve

Digital rain still sends 9,600 commands a minute, exactly as many as before. Its drops fall at random, so the panel can't repeat them by itself, and each picture has shades of gray, which take ten commands instead of one.

That is not a failure. It tells you where the next gain would have to come from: fewer pictures, or a rain without gray. Both change how it looks, so it is a decision and not a bug.

### Step 5: Turn the win into a test

A fast app gets slow again one harmless change at a time. The tests of this project check that a still picture is sent once and that its clock stays stopped. If a later change starts the clock for nothing, the build says so.

Ask the AI for that test in the same change as the improvement. It is good at this, and it doesn't get bored.

## What this does not show

- **It isn't a battery test.** The comparison ran on a Linux computer in the cloud with simulated panels. It covers the engine and the worker for each panel, not the window, Windows itself or a real USB port.
- **Milliseconds are small numbers.** 654 ms in a minute is about 1% of one processor core. For a tray app that runs all day, that is worth an evening. For your app, it may not be.
- **It isn't proof about AI in general.** The repository shows the requirements, the decisions and the result. It doesn't record who suggested each change in the pass.
- **The questions fit an app that waits.** A website or a report has other costs. [A budget for your pages](../set-a-page-weight-budget/) covers that side.

## Further enhancements

- Ask for a code review in a fresh session that hasn't seen the reasons for the code. It questions more.
- Keep measuring on a real computer. [A log with one line a minute](../log-performance-once-a-minute/) is enough.
- Replace your own fixed timers with [a clock that waits](../replace-a-fixed-timer/).

## Final Thoughts

Claude wrote the slow clock and Claude wrote the fast one. The difference was a number to meet, and someone who asked what the app does when nothing happens. AI is very good at the work and has no opinion about your battery. The architecture is still yours.

If you have an app that works and should cost less to run, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can go through it with you, budget first.
