---
title: "When Your AI Fixes the Wrong Thing Quickly: Finding the Cause First"
subtitle: "A guess, a measurement, and a list of what it isn't."
description: "Stop an AI agent from fixing its first guess. Ask for a measurement, the cause, what it isn't, and a before and after. With a small Python timer to copy."
date: 2026-12-23
topics: [prompt-engineering]
---

Your order page freezes for a moment, once in a while. You ask an AI agent to fix it. It reads the code, says that there is too much on the page, and removes half of the pictures. The page looks worse, and it still freezes.

The agent was fast, and its idea was reasonable. Nobody checked whether it was true.

This article shows how to ask for the cause before the fix, what a good answer looks like, and a small tool that finds one common cause of a freeze.

## The options

**Option A: Let it fix its first idea.** When the bug is a typo, this is the quickest way. When it isn't, you get changes that you didn't need, and the bug stays.

**Option B: Debug it yourself.** You learn the most this way. It also takes the longest, and you may not know the code.

**Option C: Make it prove the cause first.** The agent measures, says what it found and what it ruled out, and changes the code after that. You can follow the reasoning, even if you can't read the code.

## Where this comes from

In my open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), a rhythm minigame sometimes jumped ahead. [My report](https://github.com/Deovandski/Sinoi-the-fisherman/issues/447) came with a guess:

> I noticed that sometimes it "skips" ahead like it's hitching. I think too much stuff happening on screen? Do some research.

The last three words did the work. The agent let a computer player run the minigame and wrote down how long every frame took. A normal frame took about 12 ms. One frame took 75 to 93 ms, and it was always the same one: the moment the word "Perfect" appeared for the first time.

My guess was wrong. The graphics card had to prepare itself the first time each kind of thing was drawn, and that happened in the middle of play. The amount of things on the screen made no difference.

The fix was to draw one of each, out of sight, before the minigame starts. [The numbers](https://github.com/Deovandski/Sinoi-the-fisherman/pull/448):

| Minigame | Slowest frame before | Slowest frame after |
|---|---|---|
| Tap Tempo | 78.9 ms | 24.4 ms |
| Beat Notes | 86.1 ms | 23.8 ms |
| Reel Spin | 191.8 ms | 25.7 ms |

If the agent had believed me, it would have removed things from the screen. The minigame would have less in it, and it would still skip.

## Building it

### Step 1: Send the guess as a guess

Your idea about the cause is useful, and you should send it. Say that it's a guess, because an agent tends to agree with you:

```text
The order page freezes for a moment, once in a while.
My guess is that there are too many pictures. I may be wrong.
Find the cause before you change anything.
```

### Step 2: Ask for a report with five parts

Put this in your rules file:

```markdown
## Bugs: cause before fix
Before you change code, write:
1. **What happens**, and how to make it happen again.
2. **The cause**, with the measurement or the line of code that proves it.
3. **What it isn't.** Everything you suspected and ruled out, and how.
4. **The fix**, and why it reaches the cause.
5. **Before and after**, measured the same way.
If you can't prove the cause, say "theory" and say what would prove it.
Never write "fixed" for a theory.
```

Part 3 is the one that people leave out. It stops the next person, or the next AI, from trying the same wrong idea again. In my ticket it says that the sounds load in under half a millisecond and that "too much on screen" isn't the problem.

### Step 3: Measure what is slow, and which time it was slow

An average hides a freeze. One slow order in 400 changes the average by almost nothing. So look at the slowest run, and at *when* it happened.

Save this as `slowest.py`:

```python
import statistics, time
from collections import defaultdict

seen = defaultdict(list)          # kind of work -> how long each run took, in ms

def timed(kind, work, *args):
    start = time.perf_counter()
    result = work(*args)
    seen[kind].append((time.perf_counter() - start) * 1000)
    return result

def report():
    print(f"{'kind':<10} {'runs':>5} {'median':>9} {'slowest':>9}  slowest was run")
    for kind, times in seen.items():
        worst = max(times)
        print(f"{kind:<10} {len(times):>5} {statistics.median(times):>6.2f} ms {worst:>6.2f} ms  "
              f"{times.index(worst) + 1} of {len(times)}")
```

And this as `orders.py`. It prints 400 orders, and every 50th one needs a shipping label:

```python
from slowest import timed, report

def plain(order):
    return f"Order {order}: total {order * 1.07:.2f}"

def with_label(order):
    from xml.dom import minidom           # loaded the first time a label is needed
    page = minidom.parseString(f"<label><order>{order}</order></label>")
    return page.toprettyxml()

for order in range(1, 401):
    if order % 50 == 0:
        timed("label", with_label, order)
    else:
        timed("plain", plain, order)

report()
```

Run `python orders.py`:

```text
kind        runs    median   slowest  slowest was run
plain        392   0.00 ms   0.01 ms  1 of 392
label          8   0.02 ms   5.68 ms  1 of 8
```

Labels aren't slow. The *first* label is slow, by more than 200 times, because Python loads a part that it didn't need until then. "Labels are slow, use fewer of them" would have been the wrong fix, and it would have sounded right.

### Step 4: Fix it, and run the same measurement

The fix is the same as in my game. Do the slow thing once, before anybody waits for it. One line above the loop is enough:

```python
with_label(0)      # warm-up: do it once before the first customer
```

```text
kind        runs    median   slowest  slowest was run
plain        392   0.00 ms   0.01 ms  1 of 392
label          8   0.02 ms   0.04 ms  1 of 8
```

If the second table looked like the first one, the cause would have been something else, and you would know it right away.

## When it can't be reproduced

Sometimes the agent can't make it happen. My phone showed a spike when I tapped the home screen, and on the agent's computer there was none. [It said so](https://github.com/Deovandski/Sinoi-the-fisherman/pull/587): "I couldn't make a tap spike on a computer."

Then it improved the tool instead of guessing. The game has a small graph of its speed, and each bar in it is now split in three colors: the game's own work, the drawing, and everything else. The pull request ends with "Next time a tap spikes, a screenshot of the graph will tell us which."

That is a good result. If you can't find the cause today, make sure that the next time it happens leaves a trace.

## What this can't do

- **A measurement is only true for that computer.** My numbers came from a machine without a graphics card. The pull request says that it was still worth a look on a phone.
- **"First time" is only one kind of slow.** Memory that fills up, a busy network and a slow disk show different patterns. The habit is the same: which one, and when?
- **Not every bug needs this.** For a spelling mistake, skip the report.

## Final Thoughts

An AI agent can write a wrong fix as quickly as a right one, and both come with a confident summary. Asking for the cause takes a few more minutes. You get a fix that you can check, and a list of ideas that nobody has to try again. When the fix is meant to make something faster, [close it with its numbers](../close-an-experiment-with-its-numbers/), also when it didn't work.

If your software has a problem that was "fixed" three times already, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find out what it is.
