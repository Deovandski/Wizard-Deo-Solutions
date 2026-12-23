---
title: "When the Device Can Do It for You: Building a Loop Without a Seam"
subtitle: "Send the picture once, let the hardware move it, and do the math that hides the join."
description: "A device that scrolls by itself costs your app nothing, if the picture loops without a jump. The arithmetic behind it, with working Python and a test."
date: 2026-12-23
topics: [vibe-coding]
---

You want stripes to run down a small LED panel. The obvious way is to work out a new picture eight times a second and send each one. It looks good, and your app is now busy for as long as the stripes run.

Then you read the documentation of the panel and find a command called "Animate". The device can move the picture by itself. You send one picture, and your program goes to sleep. There is only one problem: once in every round, the stripes jump.

This article shows how to find work that the device can do, and how to make a picture that loops without that jump. The math fits in ten lines of Python.

## The options

**Option A: Send every picture.** The app draws and sends them all. It works for any animation, and it costs time on the computer and on the cable.

**Option B: Hand everything to the device.** It costs nothing, and it only looks right for some pictures. The others get a visible seam.

**Option C: Decide for each picture.** The device gets the ones that loop cleanly. The app draws the rest. A small check decides, so that nobody has to remember the rule.

## Building it

The example is the LED panel of the Framework Laptop 16. It is 9 lights wide and 34 high. Its [firmware](https://github.com/FrameworkComputer/inputmodule-rs), the program inside the panel, is open source. That makes the first step possible.

### Step 1: Find out what the device really does

A command list says "scroll current pattern". The source code says how: at every step, each column is rotated down by one, and the light that falls off the bottom comes back at the top.

This is a good job for an AI assistant. Ask it to read the firmware and to answer three questions, with the line that proves each answer:

- What can the device do without us?
- What does each command cost?
- What does it do while it is busy?

For this panel, a picture in pure black and white takes one command. A picture with shades of gray takes ten. Scrolling takes one command to start, and then none at all.

### Step 2: Do the arithmetic

The picture has 34 rows, and row 34 is row 0 again. A pattern only passes that point without a jump if it repeats a whole number of times in 34 rows. So the pattern has to repeat every 1, 2, 17 or 34 rows, because these are the only numbers that divide 34.

Stripes that repeat every 4 rows can't work. After eight stripes there are 2 rows left over.

![Three LED panels side by side. In the first, diagonal stripes jump sideways at the join. In the second, the last two rungs of a ladder are too close together. In the third, the ladder continues evenly across the join.](./seams.png)

Save this as `seam.py`. It compares each row with the row that is one full round later:

```python
"""Does a picture loop without a jump when the device scrolls it?"""
import math

ROWS, COLS = 34, 9


def loops(pattern):
    """The row after the last one must be the first one again, and so on for a whole screen."""
    return all(pattern(x, y) == pattern(x, y + ROWS) for y in range(ROWS) for x in range(COLS))


def stripes(x, y):
    return 255 if (x + y) % 4 < 2 else 0


def checker(x, y):
    return 255 if (x + y) % 2 else 0


def wave(x, y):
    center = 4 + 3 * math.sin(2 * math.pi * y / ROWS)
    return round(255 * max(0, 1 - abs(x - center)))


if __name__ == "__main__":
    print("periods that fit:", [n for n in range(1, ROWS + 1) if ROWS % n == 0])
    for pattern in (stripes, checker, wave):
        print(f"{pattern.__name__:<11}", "device" if loops(pattern) else "app")
```

```text
$ python3 seam.py
periods that fit: [1, 2, 17, 34]
stripes     app
checker     device
wave        device
```

The checkerboard repeats every 2 rows, so the device can have it. The wave is one round long, so it fits too. The stripes stay with the app.

### Step 3: Bend the pattern until it fits

Sometimes you don't have to give up, because a small change to the picture is enough. Think of a ladder with a rung every 4 rows. The last gap comes out too short. Space the rungs 4, 4, 4 and 5 rows apart, and the ladder repeats every 17 rows:

```python
ROWS = 34


def ladder(is_rung):
    return "".join("#" if is_rung(y) else "." for y in range(ROWS))


even = ladder(lambda y: y % 4 == 0)
fitted = ladder(lambda y: y % 17 in (0, 4, 8, 12))
for name, rows in ("every 4", even), ("4-4-4-5", fitted):
    print(f"{name}  {rows}|{rows[:8]}")
```

```text
$ python3 rungs.py
every 4  #...#...#...#...#...#...#...#...#.|#...#...
4-4-4-5  #...#...#...#....#...#...#...#....|#...#...
```

The bar marks the join. In the first line, two rungs come almost together there. In the second, nothing gives the join away, and hardly anybody will notice that one gap in four is a row longer.

This is the step where a person helps most. A program can tell you that a pattern doesn't fit. Whether a ladder with uneven rungs still looks right is up to your eyes.

### Step 4: Watch out for rounding

A wave is made with a sine, and a sine comes with rounding. On paper, the wave one round later is the same. In the computer, it is almost the same:

```python
import math

ROWS = 34


def wave(x, y):
    return 1 - abs(x - 4 - 3 * math.sin(2 * math.pi * y / ROWS))


different = sum(wave(x, y) != wave(x, y + ROWS) for y in range(ROWS) for x in range(9))
wrapped = sum(wave(x, y % ROWS) != wave(x, (y + ROWS) % ROWS) for y in range(ROWS) for x in range(9))
print("without wrapping:", different, "of", ROWS * 9, "pixels differ")
print("with wrapping:   ", wrapped)
```

```text
$ python3 drift.py
without wrapping: 219 of 306 pixels differ
with wrapping:    0
```

You can't see these differences. They matter because a test that compares two pictures fails on them. You may then make the test less strict, and it stops catching real seams. Wrap the row number before you calculate with it, and both pictures are equal to the last digit.

### Step 5: Let a test keep the rule

Write one test that goes through all animations. It plays each one for a full round and compares the last picture with the first. New animations are covered from the day they are added.

In [Deo's LED Matrix Manager](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager), this test found both problems above: the uneven rungs of a helix, and the rounding in four animations. Its [design document](https://github.com/Deovandski/Deo-s-Framework16-LED-Matrix-Manager/blob/main/docs/proposals/ANIMATION-TEXT-CRT.md) tells the story.

## What it saved

Two animations of that app, a wave and the helix, moved from the app to the panel in [its performance pass](../push-ai-written-code-to-be-fast/). The helix ran for a minute on both versions, with simulated panels:

- **Before:** 9,600 commands, and 627 milliseconds of processor time.
- **After:** 4 commands, and 8 milliseconds.

Those four commands only keep the two panels from falling asleep.

It holds on real hardware. In a log from my Framework Laptop 16, one panel showed a sliding text that it scrolled by itself, and the app sent it 2 commands a minute, 8 bytes in total. The other panel showed snow, which the app has to draw, and got 474 to 480 commands.

## What this does not do

- **It only goes one way.** This panel scrolls down. The same helix in reverse is drawn by the app.
- **You lose control.** The app no longer knows which row is on top. To change the picture, it stops the scrolling, sends the new one and starts again.
- **It doesn't work with effects.** A filter over the picture, or one picture across both panels, needs the app to draw every step.
- **It isn't free for the device.** The panel still does the work. That saves time on your computer. How much power it saves was not measured.

## Further enhancements

- Show it in the interface. A line such as "Runs on the module" tells people which choice is the light one.
- Look for the same chance elsewhere. A browser can animate with CSS instead of a script, and a database can add up a column instead of sending you every row.
- Make the check part of your drawing tool, so that people see the seam while they draw.

## Final Thoughts

The fastest code in this app is the code that doesn't run. Finding it took two things: reading what the hardware can do, and noticing that 34 can't be divided by 4. Both were written down in a design proposal before any animation was built, so there was a clear rule to build and to test.

If your software does work that another part of the system could do better, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find the right place for it.
