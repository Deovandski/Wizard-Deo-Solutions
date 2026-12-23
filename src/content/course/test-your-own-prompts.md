---
title: "Test Your Own Prompts"
description: "One good answer proves nothing. Run the same task ten times each way, count what passes, and trust the count."
level: "303"
lesson: 5
readNext: [check-ai-answers-before-anyone-sees-them]
---

You changed one line in a prompt, and the answer got better. So the line works.

Or you got lucky. Ask the same question twice, and you get two different answers. A single try can't tell you which it was.

## What the research says

This is the biggest lesson from the studies on tone. When [Wharton](https://gail.wharton.upenn.edu/research-and-insights/techreport-threaten-or-tip/) looked at single questions, a threat could move the score by 36 points, up or down. Over all of the questions, the effect was gone. If you had tried only one of those questions, you would have learned a trick that doesn't exist.

They asked every question 25 times in each version. You don't need that many to start, but you need more than one.

## A real example

I have a website that [rewrites your text in the voice of a character](https://deovandski.github.io/HusbandOutWorld-SoundAlike/) from my books. In the first rounds, I pasted a text and read the answers. Some got better and some got worse, and I couldn't say how much.

So it got a [test page](https://deovandski.github.io/HusbandOutWorld-SoundAlike/smoke-test/). The same 12 texts go through all 15 characters, and each of the 180 answers gets a light. Green is fine, yellow needs a look, and red is a real problem, such as a lost name or a "no" that turned into a "yes". These are five runs in a row:

| Main change before the run | Green | Yellow | Red |
|---|---|---|---|
| First full run, with a small model | 27 | 148 | 5 |
| A fix for copied wording and a lost name | 28 | 148 | 4 |
| A bigger model, and parts that fail are left out | 65 | 59 | 56 |
| Whole paragraphs at once, and more example lines | 91 | 77 | 12 |
| The prompt says which names to keep | 138 | 39 | 3 |

After the third run, I wrote:

```deo
Ran it... Less yellows and more reds or greens. I think we are in the right space.
```

Going from 4 reds to 56 doesn't look like the right space. But the yellows had split up, so there was something clear to fix. You can't see any of this by reading a few answers:

- **The second row is a fix that did almost nothing.** It sounded good, but one more green light is luck.
- **The bigger model needed another setup.** The old one cut the text into small pieces, because the small model needed that. When a piece failed, the names in it were gone too.
- **The test can be wrong.** Some red lights were good answers that a check had misread. Those checks were fixed along the way, so part of the gain in the last two rows is a fairer test. More than one thing changed each time, too, so the table can't say how much each change did.

Later, the prompt got new example lines, and they came from good answers in this same test. The AI started to copy them when it saw the same texts again. Now those lines are left out during a test. **Never test a prompt with something that is already in it.**

## An example you can run

This is the scream test, so that you don't have to believe the first lesson:

1. **Pick a real task with a clear pass or fail.** "Turn this email into a JSON record with these five fields" is good. "Write a nice text" isn't.
2. **Write two prompts** that differ in one thing. Here it's the tone:

```text
A:
Extract the five fields from this email as JSON.

B:
Extract the five fields from this email as JSON.
DON'T MESS THIS UP AGAIN!!!
```

3. **Run each one ten times,** and use a new chat every time. In the same chat, the second answer copies the first.
4. **Decide what passes before you look.** Better yet, let a script decide.
5. **Count.**

Then be careful with small differences:

| Out of 10 each | What it tells you |
|---|---|
| 7 against 9 | Nothing. Luck does this more than half of the time |
| 6 against 10 | Maybe. Run ten more |
| 3 against 9 | Probably real |

If the two are close, keep the shorter prompt. It's cheaper, and it's easier to read.

## Where it stops

Your result is true for your task, on this model, this month. When the model changes, run it again. Keep the task, the two prompts and the counts in a file, and that takes a few minutes.

I haven't run the scream test on my own work yet. When I do, the numbers will go here.

## Try it

Pick the line in your prompts that you believe in the most. Test it against the same prompt without that line.
