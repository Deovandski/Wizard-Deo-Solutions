---
title: "When All Tests Pass and the App Is Broken: Finding Tests That Test Nothing"
subtitle: "Break your code on purpose, and see who notices."
description: "Green tests can hide a broken app. A short Python script breaks your code one line at a time and lists every change that your tests don't notice."
date: 2026-12-23
topics: [testing]
---

Your AI agent wrote the shopping cart and 40 tests for it. All of them pass, after every change, for weeks. Then a customer writes that the discount code does nothing.

You look at the test for discounts. It is there, it is green, and it goes through a list of cases. The list is empty.

A passing test tells you that nothing failed. It doesn't tell you that anything was checked. This article shows how to find out, with a script that breaks your code on purpose.

## The options

**Option A: Read all of the tests.** You will find some. After the twentieth, they all look right.

**Option B: Measure the coverage.** A coverage tool shows which lines ran during the tests. A line can run without anybody looking at the result.

**Option C: Break the code and see whether a test complains.** If you turn "+" into "-" and everything is still green, nobody is watching that line.

## Where this comes from

It happened twice in my open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman).

**The test that skipped its first screen.** One test opens every screen of the game and prints "SMOKE OK" if nothing breaks. It started a moment too early, so the first screen failed to open and was skipped, on every single run. The test [still printed SMOKE OK](https://github.com/Deovandski/Sinoi-the-fisherman/pull/130).

**The game in which you couldn't fish.** A small effect was added: the picture shakes when the main character is restless. One line had the wrong object in it. After that, when a fish bit, nothing happened. It is a fishing game, and for four days nobody could catch a fish. Every test passed. They checked the minigames one by one, but [no test ever had a fish bite](https://github.com/Deovandski/Sinoi-the-fisherman/pull/868) on a real fishing trip and then looked whether a minigame started. An agent found it while it was taking screenshots.

## Building it

### Step 1: A cart with suspicious tests

This is `cart.py`:

```python
def shipping(total):
    if total >= 75:
        return 0
    return 6


def discount(total, code):
    if code == "SPRING":
        return round(total * 0.10, 2)
    return 0


def to_pay(total, code=""):
    return total - discount(total, code) + shipping(total)
```

And this is `test_cart.py`. It has four tests, with good names:

```python
import unittest
from cart import discount, shipping, to_pay


class Cart(unittest.TestCase):
    def test_small_order_pays_shipping(self):
        self.assertEqual(shipping(20), 6)

    def test_big_order_ships_free(self):
        self.assertEqual(shipping(200), 0)

    def test_discount(self):
        for total, code, expected in []:            # "I'll fill in the cases later"
            self.assertEqual(discount(total, code), expected)

    def test_to_pay(self):
        self.assertTrue(to_pay(20))


if __name__ == "__main__":
    unittest.main()
```

`python -m unittest` says "Ran 4 tests" and "OK".

### Step 2: Break it, one line at a time

Save this as `break_it.py` in the same folder:

```python
import pathlib, subprocess, sys, tempfile

CHANGES = [(">=", ">"), ("==", "!="), (" + ", " - "), (" - ", " + "), (" * ", " / "), ("return 0", "return 1")]

target = pathlib.Path(sys.argv[1])
original = target.read_text(encoding="utf-8")
lines = original.splitlines(keepends=True)
# An empty cache folder, or Python may run the old compiled copy and miss the change.
run = [sys.executable, "-B", "-X", f"pycache_prefix={tempfile.mkdtemp()}", "-m", "unittest", "-q"]

if subprocess.run(run, capture_output=True).returncode:
    sys.exit("The tests fail before anything is broken. Fix that first.")

missed = 0
try:
    for number, line in enumerate(lines):
        for old, new in CHANGES:
            if old not in line:
                continue
            broken = lines[:number] + [line.replace(old, new, 1)] + lines[number + 1:]
            target.write_text("".join(broken), encoding="utf-8")
            caught = subprocess.run(run, capture_output=True).returncode != 0
            missed += not caught
            print(f"{'caught' if caught else 'MISSED'}  line {number + 1}: {line.strip()}   ({old.strip()} became {new.strip()})")
finally:
    target.write_text(original, encoding="utf-8")

print(f"{missed} changes went unnoticed.")
```

It makes one small change, runs the tests, puts the line back, and goes on to the next one. Commit your work before you run it, so that git can bring the file back if something interrupts the script.

Look at the comment about the cache. Python keeps a compiled copy of each file, and if a change has the same length and happens within the same second, it can use the old copy. The first version of this script did exactly that. It reported a line as missed although a test covers it. A tool that looks for broken tests had tested nothing.

### Step 3: Read the list

```text
MISSED  line 2: if total >= 75:   (>= became >)
caught  line 3: return 0   (return 0 became return 1)
MISSED  line 8: if code == "SPRING":   (== became !=)
MISSED  line 9: return round(total * 0.10, 2)   (* became /)
MISSED  line 10: return 0   (return 0 became return 1)
MISSED  line 14: return total - discount(total, code) + shipping(total)   (+ became -)
MISSED  line 14: return total - discount(total, code) + shipping(total)   (- became +)
6 changes went unnoticed.
```

Six of seven changes went unnoticed. You could have turned the total into a subtraction, and all of the tests would have passed. Each miss has one of three typical reasons:

- **The empty list.** `test_discount` loops over no cases, so it checks nothing.
- **The weak question.** `assertTrue(to_pay(20))` accepts every amount except zero.
- **The missing edge.** Shipping is tested for 20 and 200. The rule changes at 75, and nobody asks about 75.

### Step 4: Ask better questions

```python
class Cart(unittest.TestCase):
    def test_shipping(self):
        self.assertEqual(shipping(74.99), 6)
        self.assertEqual(shipping(75), 0)

    def test_discount(self):
        cases = [(20, "SPRING", 2), (20, "WINTER", 0)]
        for total, code, expected in cases:
            self.assertEqual(discount(total, code), expected)

    def test_to_pay(self):
        self.assertEqual(to_pay(20, "SPRING"), 24)
```

There are three tests now instead of four. Run the script again:

```text
caught  line 2: if total >= 75:   (>= became >)
caught  line 3: return 0   (return 0 became return 1)
caught  line 8: if code == "SPRING":   (== became !=)
caught  line 9: return round(total * 0.10, 2)   (* became /)
caught  line 10: return 0   (return 0 became return 1)
caught  line 14: return total - discount(total, code) + shipping(total)   (+ became -)
caught  line 14: return total - discount(total, code) + shipping(total)   (- became +)
0 changes went unnoticed.
```

### Step 5: Give your agent the rule

```markdown
## Tests
- When you fix a bug, write the test first and show me that it fails without
  the fix.
- Compare with an exact value. "Is not empty" isn't a check.
- A test that loops over a list also checks that the list isn't empty.
- Test the value where a rule changes, and the one right before it.
- At least one test per feature does what a user does, from start to end.
```

The first line is the cheapest version of this whole article. A test that you have seen fail works. My game's pull requests now say it in a sentence, such as "Without the fix, the new test fails all three checks. With it, it passes."

The last line would have caught my fishing bug. Start a trip, wait for a bite, and check that a minigame is running.

## One more place to look

A test can also pass while the program complains. In my game, two tests printed errors to the log and ended with "OK" all the same. The build now [reads the log too](https://github.com/Deovandski/Sinoi-the-fisherman/pull/637), and it stops when it finds an error in there, even if every test passed.

## What this can't do

- **The script knows six kinds of mistakes.** Bigger tools know many more. For Python, look at [mutmut](https://pypi.org/project/mutmut/), and for JavaScript at [Stryker](https://stryker-mutator.io/). The word to search for is "mutation testing".
- **Some misses don't matter.** If a change makes no difference to anybody, you don't need a test for it.
- **It gets slow.** Every change runs all of the tests. Use it on the files where a mistake costs money.
- **It can't find code that is missing.** If nobody thought about expired discount codes, there is no line to break. [Asking your AI what it didn't check](../ask-what-was-not-tested/) finds some of those.

## Final Thoughts

AI agents write tests quickly, and it is easy to feel safe behind 40 green lines. Break one line and see what happens. If nobody complains, you know what to do next.

If you have inherited code with a lot of tests and little trust in them, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find out which ones are awake.
