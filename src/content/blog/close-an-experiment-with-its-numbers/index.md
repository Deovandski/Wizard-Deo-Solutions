---
title: "When the Clever Optimization Makes It Slower: Closing an Experiment with Its Numbers"
subtitle: "Measure the noise, keep the result, and delete the branch."
description: "How to test a performance idea fairly, tell a real gain from noise, and record a failed attempt so nobody, person or AI, spends another day on it."
date: 2026-12-23
topics: [ai, vibe-coding]
---

Your AI agent has an idea for making your shop faster: it should remember prices that it has already worked out, instead of calculating them again. It sounds obvious. The agent builds it, the tests pass, and it reports that performance is improved.

Is it? Nobody measured. And if you measure and it's slower, what do you do with the work?

This article shows how to test such an idea fairly, and how to close it when it fails, so that it doesn't come back in three months with a new name.

## The options

**Option A: Merge it, because it should be faster.** Your code gets more complicated, for a gain that may not exist.

**Option B: Throw it away quietly.** The code stays simple. In spring, another session has the same obvious idea.

**Option C: Measure, decide, and write down the numbers.** It takes ten more minutes. The idea is then finished, whatever the result.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), colors its playing field for each season. Every line and circle on it gets recolored on its own. An agent suggested doing it once, on the finished picture, and I said "makes sense".

It did make sense, and it wasn't faster. [The ticket](https://github.com/Deovandski/Sinoi-the-fisherman/issues/965) has the result, as the usual time to draw one frame:

| Minigame | Before | After |
|---|---|---|
| Reel Spin | 10.8 ms | 13.8 ms |
| Tap Tempo | 11.6 ms | 13.3 ms |
| Coral Spiral | 13.7 ms | 13.4 ms |

The comment explains why: the extra copy of the picture cost as much as the coloring had saved. It also found something that the numbers don't show. Six minigames looked different afterwards, because transparent parts were already mixed with what was behind them.

So the branch was set aside. A smaller idea came out of it: keep the old way, and make the math in it cheaper. [That one was merged](https://github.com/Deovandski/Sinoi-the-fisherman/pull/990). The pictures are the same, byte for byte, and its description is honest about the speed: "These are within the noise."

The ticket also says what would reopen it, which is a measurement on a real phone.

## Building it

### Step 1: Write down what would convince you

Do it before you measure, or you will find a reason to like the result:

```markdown
Idea: remember prices that were already calculated.
Keep it if: the price list takes less than half the time, and no price changes.
Drop it if: the gain is smaller than the noise.
```

### Step 2: Measure "before" twice

Two runs of the same code never take exactly the same time. The difference between them is the noise. If your improvement isn't clearly bigger than that, you haven't measured anything.

This script tests the idea from the beginning. Save it as `compare.py`:

```python
import statistics, time
from functools import lru_cache

prices = [round(5 + i % 40 * 0.25, 2) for i in range(20_000)]

def with_tax(price):
    return price * 1.07

remembered = lru_cache(maxsize=None)(with_tax)      # the idea: don't work out the same price twice

def run(work, times=60):
    results = []
    for _ in range(times):
        start = time.perf_counter()
        for price in prices:
            work(price)
        results.append((time.perf_counter() - start) * 1000)
    return statistics.median(results)

run(with_tax), run(remembered)                      # warm up, not counted
before, before_again = run(with_tax), run(with_tax)
after = run(remembered)
noise = abs(before - before_again)
gain = min(before, before_again) - after

print(f"before        {before:6.2f} ms")
print(f"before, again {before_again:6.2f} ms   so the noise is {noise:.2f} ms")
print(f"after         {after:6.2f} ms")
print("faster" if gain > noise * 2 else "slower" if gain < -noise * 2 else "no difference you can measure")
```

Run it with `python compare.py`:

```text
before          0.68 ms
before, again   0.48 ms   so the noise is 0.20 ms
after           1.02 ms
slower
```

The idea made it slower. Looking up a remembered price takes longer than one multiplication. All of the prices repeat, so this was the best case for it.

Then I changed one line, so that each price is also rounded to cents: `return round(price * 1.07, 2)`. Rounding is more work, and now remembering pays off:

```text
before          6.25 ms
before, again   6.31 ms   so the noise is 0.06 ms
after           1.76 ms
faster
```

The same idea is wrong in one place and right in another, a single line apart. That is why "it should be faster" isn't enough.

### Step 3: Check that the result is still the same

Speed is worth nothing if the output changed. Compare the old and the new output exactly. For text and numbers, compare the files. For pictures, compare the pixels, and do it with your eyes as well. In my game, that check found the six changed minigames.

### Step 4: Close it properly

Whatever the result, the ticket gets a last comment:

```markdown
**Result: set aside.** Remembering prices was slower: 0.48 ms before, 1.02 ms after.
**Why:** the lookup costs more than the multiplication it saves.
**Measured on:** one Linux computer, Python 3.13, 20,000 prices, 60 runs, median.
**Try it again if:** the calculation gets heavier, for example with rounding or
a tax table. Then it was 3.6 times faster.
```

"Try it again if" is the line that makes a failed experiment useful. It turns "no" into "not until".

Then delete the branch. A half-working optimization that is still lying around will be merged by somebody who doesn't know the story. Put a line in [your ideas log](../keep-an-ideas-log-your-ai-agents-can-read/) that links to the ticket.

### Step 5: Make it a rule

```markdown
## Performance ideas
- Say what result would convince you before you build it.
- Measure before, before again, and after. Same machine, same data.
- Never write "faster" without both numbers and the machine.
- If it isn't faster, say so. A closed experiment is a finished task.
```

The last line is for the agent. Without it, an agent tends to defend what it has built.

## What this can't do

- **It speaks for one machine only.** My game's test computer has no graphics card, so a phone could behave differently. The ticket says that.
- **Small tests can mislead.** A loop of 20,000 prices isn't your shop with customers in it. Use it to rule out bad ideas, and measure the real thing before you celebrate.
- **It doesn't say what to optimize.** Find out what is slow, and when, before you have ideas about it.

## Final Thoughts

A failed experiment that is written down is worth more than a lucky guess, because you can build on it. Decide what would convince you, measure the noise, and close the ticket with numbers. Then nobody has to be clever about it a second time.

If your software was "optimized" and doesn't feel any faster, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can measure it with you.
