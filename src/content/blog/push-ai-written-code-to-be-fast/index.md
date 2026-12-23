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

- **The goal came first.** My brief for the project said: "The goal is to keep the most window compliant, light interface." The first version of [the requirements](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager/blob/main/docs/REQUIREMENTS.md) says that the app "uses almost no resources when idle". It sets about 0% processor time and less than 60 MB of memory, and it rules out third-party packages in the finished app.
- **The design was a discussion.** Before the animations were built, [a proposal](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager/blob/main/docs/proposals/ANIMATION-TEXT-CRT.md) listed what the device can do, a target for each kind of picture, and questions for the owner. The answers are written at the end of it.
- **The first build worked.** It passed all of its 100 tests, and a still picture cost next to nothing, as the target said. Almost everything else ran on a fixed clock, twenty times a second.
- **Then I asked for a review.** My request to Claude was to "do a code review of the code, try to find bottlenecks or things that can help make the app more efficient." It ran as a new task, apart from the work that wrote the code.
- **Claude came back with 18 findings.** The first one was the clock that ticks twenty times a second, even for a text that changes once a minute. My answer was "Go for it all." The result is [one commit](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager/commit/0ee91c1) in 26 files that adds no new feature.

So the findings are Claude's. The goal, the request for a review, and the decision what to do with it are mine. The version with the busy clock passed every test, so no test would have asked for this.

## Running the pass

### Step 1: Write the budget before the code

A budget has a situation and a number. "Fast" is a wish. "0% when nothing moves" is something that a test can fail.

Put it where the AI reads it at the start of every session, such as `CLAUDE.md`:

```markdown
## Performance budget
- Nothing on screen changes: no timers, no wake-ups, no writes to the device.
- A clock that shows minutes: one wake-up a minute.
- An animation: under 1% processor time, and only while somebody can see it.
- Memory of the app alone, with the window closed: under 60 MB.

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
4. **What runs while nobody is looking?** The preview in the window kept moving while the window was minimized. The project's website got the same treatment: "When the user scrolls away from the animation, have it pause."
5. **What do we create again and again, only to throw it away?** Lists, small arrays for each command, a text layout that was worked out again although the text was the same.
6. **Is this quality visible?** The old TV effect ran at 20 pictures a second. At 10 it costs half. Later I asked for the same with the battery and volume meters: "Have the dashboard update 2 times a second to save performance." This one is a decision about looks, so a person has to make it.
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

### Step 5: Check it on the real computer

Simulated panels are good for counting. They don't tell you what happens on a desk, so the app got [a log with one line a minute](../log-performance-once-a-minute/), and I recorded it on my Framework Laptop 16:

| On the laptop | CPU | Clock wake-ups |
| --- | ---: | ---: |
| Snow and sliding text, window closed | 0.023 to 0.039% | 480 |
| Window open, with live preview | 0.3 to 1.6% | 300 to 850 |
| Lid closed, LEDs off | 0.004% | 0 |

The CPU column is the share of all cores together. The last column counts one minute of the app's own clock, so don't compare it with the thread wake-ups in the first table.

Snow was set to 8 steps a second, and 480 a minute is exactly that. The old clock would have ticked 1,200 times. With the lid closed, there was no wake-up of the clock and nothing on the USB cable.

**Say which memory you mean.** My target was less than 60 MB for the app itself with the window closed, and the log shows 52 to 53 MB. The total was 101 to 104 MB, because Windows also counts what the app can share with other programs. The requirements document only said "working set", which is the total, so an AI that read it would have checked the wrong number. [The corrected line](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager/pull/5) names the exact measure. Do that for every limit you write down.

The goal was an app that you don't notice in the background. Today, the Task Manager shows 9.3 MB for the published version, in the tray with the laptop docked. That is a different version, and the Task Manager may count memory in another way than the log, so don't subtract one number from the other.

### Step 6: Turn the win into a test

A fast app gets slow again one harmless change at a time. The tests of this project check that a still picture is sent once and that its clock stays stopped. If a later change starts the clock for nothing, the build says so.

Ask the AI for that test in the same change as the improvement. It is good at this, and it doesn't get bored.

## What this does not show

- **The "before" is simulated only.** The comparison ran on a Linux computer in the cloud with simulated panels. It covers the engine and the worker for each panel, not the window, Windows itself or a real USB port.
- **The laptop numbers are only an "after".** The log was added after the pass. It ran in a debug build, started from Visual Studio, with its own logging switched on, and before version 1.1.
- **It isn't a battery test.** Nobody measured how much longer the laptop runs.
- **Milliseconds are small numbers.** 654 ms in a minute is about 1% of one processor core. For a tray app that runs all day, that is worth an evening. For your app, it may not be.
- **It isn't proof about AI in general.** It is one app and one review.
- **The questions fit an app that waits.** A website or a report has other costs. [A budget for your pages](../set-a-page-weight-budget/) covers that side.

## Further enhancements

- Ask for the next review when the next big feature is done, again as a task of its own.
- Replace your own fixed timers with [a clock that waits](../replace-a-fixed-timer/).

## Final Thoughts

Claude wrote the slow clock, Claude found it, and Claude wrote the fast one. In between was a person with a goal, who asked for a review of code that already worked and then checked the answer on a real laptop. AI is very good at the work and has no opinion about your battery. The architecture is still yours.

If you have an app that works and should cost less to run, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can go through it with you, budget first.
