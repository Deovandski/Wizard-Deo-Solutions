---
title: "When a Test Fails for No Reason: Giving Every Test Its Own Dice"
subtitle: "Why a new test can break an old one, and how to stop it."
description: "Tests with random numbers fail at random, and one shared seed makes it stranger. Give each test its own dice, made from its name. Runnable Python example."
date: 2026-12-23
topics: [ai, vibe-coding]
---

You add a small test for the newsletter page. The build turns red, and the test that fails is for the search. You haven't touched the search. You run it again, and it fails again. You take your newsletter test out, and the search is fine.

An AI agent will gladly "fix" the search for you now. There is nothing wrong with it.

This article explains how that can happen, and how to give each test its own luck, so that a red build means something again.

## The options

**Option A: Run it again until it's green.** Everybody has done it. After a few weeks, nobody looks at a red build anymore, and that is when a real bug gets in.

**Option B: Remove everything random from the tests.** That's a good idea wherever it works. Some tests need surprises, for example when they press buttons in a random order to see what breaks.

**Option C: Keep the dice, and make them repeatable, one set for each test.** The same test always gets the same numbers, whoever runs before it.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), tests its minigames by poking them at random. All of the minigames shared one set of dice. When a new one was added in the middle of the list, a different one started to fail, a minigame about tying knots that nobody had changed. The first workaround was to put the new one last. Then [the cause was fixed](https://github.com/Deovandski/Sinoi-the-fisherman/pull/926):

> With one shared seed, adding a game shifted every later game's run, and Knot Tying's then failed. That's why #925 put Fake Lips last; now order doesn't matter.

## Building it

### Step 1: See the problem

A computer doesn't really throw dice. It works through a long list of numbers that looks random. The *seed* decides where it starts, so the same seed always gives the same list. That sounds like the solution, and many people stop there.

Save this as `shared.py`. Each "test" here is a stand-in: it takes 20 random numbers, and it needs enough good ones.

```python
import random, sys

random.seed(18)         # "now it's repeatable"

def play(name, limit):
    """A stand-in for a test with some luck in it: 20 random pokes, and it needs enough good ones."""
    good = sum(random.random() < 0.5 for _ in range(20))
    print(f"{'ok  ' if good >= limit else 'FAIL'}  {name:<12} {good} good pokes, needs {limit}")

if "--new" in sys.argv:
    play("newsletter", 5)
play("calendar", 8)
play("invoice", 8)
play("search", 8)
```

Run `python shared.py` as often as you like. It always prints this:

```text
ok    calendar     12 good pokes, needs 8
ok    invoice      9 good pokes, needs 8
ok    search       11 good pokes, needs 8
```

Now add the newsletter test in front, with `python shared.py --new`:

```text
ok    newsletter   12 good pokes, needs 5
ok    calendar     9 good pokes, needs 8
ok    invoice      11 good pokes, needs 8
FAIL  search       7 good pokes, needs 8
```

The newsletter took the first 20 numbers. The calendar got the ones that used to belong to the invoice, and so on down the line. The search is now looking at numbers that no test had seen before, and it fails.

The test is repeatable, and it still depends on its neighbors.

### Step 2: One set of dice for each test

Make the seed from the test's own name. Only two things change:

```python
import random, sys, zlib

def play(name, limit):
    """A stand-in for a test with some luck in it: 20 random pokes, and it needs enough good ones."""
    dice = random.Random(zlib.crc32(name.encode()))      # its own dice, from its own name
    good = sum(dice.random() < 0.5 for _ in range(20))
    print(f"{'ok  ' if good >= limit else 'FAIL'}  {name:<12} {good} good pokes, needs {limit}")
```

`zlib.crc32` turns a name into a number, and it's the same number on every computer. Don't use Python's own `hash()` for this. For text, it gives a different number each time that Python starts.

Without the new test, and with it:

```text
ok    calendar     8 good pokes, needs 8
ok    invoice      9 good pokes, needs 8
ok    search       11 good pokes, needs 8

ok    newsletter   10 good pokes, needs 5
ok    calendar     8 good pokes, needs 8
ok    invoice      9 good pokes, needs 8
ok    search       11 good pokes, needs 8
```

The three old tests have the same results in both runs. You can add tests, sort them, or run only one of them, and nothing else moves.

### Step 3: When a test fails now, believe it

A random test that fails has found something. There are two kinds, and they need different fixes:

1. **The app is wrong.** The random order found a case that you didn't think of. Keep that seed as its own test, so that the case is checked forever.
2. **The test is wrong.** It expects something that isn't always true.

My game had one of the second kind. A test starts a fishing trip, waits for a bite, and checks that a minigame starts. It failed once in a while. The bite was random, and [some fish are too heavy for the first rod](https://github.com/Deovandski/Sinoi-the-fisherman/pull/872). The line snaps, and no minigame starts. That is how the game should work, so the test was corrected: after a snapped line, it lets another fish bite.

It would have been easy to write "run it three times, one pass is enough". That hides the first kind as well. The better fix says *why* a second try is fair.

### Step 4: Tell your agent

```markdown
## Tests with random numbers
- Every test makes its own random generator, seeded from the test's name.
  Never use the shared one.
- Print the seed when a test fails.
- A test that fails sometimes is a bug, in the app or in the test. Find out
  which. Don't add a retry and don't skip it.
- Never change a seed to get a green build.
```

The last line is there because it works so well. Some seed is always green.

## Other reasons for a test that fails sometimes

Random numbers are one reason. These look the same from the outside:

- **The clock.** It fails at midnight, on the 31st, or in another time zone. Give the test a fixed date.
- **Waiting.** It expects an answer within a second, on a busy machine. Wait for the thing itself, not for a number of seconds.
- **Leftovers.** One test leaves a file or a customer behind, and the next one stumbles over it. One of my tests read the real saved game of the computer that it ran on.
- **Order.** Run the tests backwards once. If something fails, two of them are connected.

## What this can't do

- **One seed is one path.** A repeatable test always takes the same way through your app. If you want to explore, run it at night with many seeds, and print the one that fails.
- **It isn't for secrets.** Passwords and login codes need real randomness. Never use a seed there.

## Final Thoughts

A test suite is only useful if you believe it. Every red build that means nothing teaches your team, and your AI, to ignore the next one. Give each test its own dice, and find out why the last one failed before you press "run again".

If your builds are red on some days and nobody knows why, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you make them boring again.
