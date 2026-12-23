---
title: "Test Your Own Prompts"
description: "One good answer proves nothing. Run the same task ten times each way, count what passes, and trust the count."
level: "303"
lesson: 5
readNext: [check-ai-answers-before-anyone-sees-them]
quiz:
  - q: "One prompt passes 7 out of 10 times, and the other 9 out of 10. What do you know?"
    right: "Nothing yet, because luck does this often"
    wrong:
      - "The second one is better"
      - "The first one is broken"
    why: "With ten runs each, luck does this about half of the time."
  - q: "Two prompts give almost the same count. Which one do you keep?"
    right: "The shorter one"
    wrong:
      - "The longer one, to be safe"
      - "The one that you wrote last"
    why: "It's cheaper, and it's easier to read."
  - q: "Why shouldn't good answers from a test go into the prompt that you test?"
    right: "The AI can copy them, and the score stops meaning anything"
    wrong:
      - "The prompt gets too polite"
      - "The AI refuses to answer twice"
    why: "Never test a prompt with something that is already in it."
---

You changed one line in a prompt, and the answer got better. So the line works.

Or you got lucky. Ask the same question twice, and you get two different answers.

## What the research says

When [Wharton](https://gail.wharton.upenn.edu/research-and-insights/techreport-threaten-or-tip/) looked at single questions, a threat could move the score by 36 points, up or down. Over all of the questions, the effect was gone. Try only one of them, and you learn a trick that doesn't exist.

They asked every question 25 times in each version. You don't need that many to start, but you need more than one.

## A real example

I have a website that [rewrites your text in the voice of a character](https://deovandski.github.io/HusbandOutWorld-SoundAlike/) from my books. At first, I read a few answers after every change. Some got better, some got worse, and I couldn't say how much.

So it got a [test page](https://deovandski.github.io/HusbandOutWorld-SoundAlike/smoke-test/): the same 12 texts, 15 characters, 180 answers. Green is fine, yellow needs a look, red is a real problem. Five runs in a row:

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

- **The second row is a fix that did almost nothing.** It sounded good, but one more green light is luck.
- **The bigger model needed another setup.** The old one cut the text into small pieces. When a piece failed, its names were gone too.
- **The test can be wrong.** Some red lights were good answers that a check had misread, and those checks got fixed. More than one thing changed each time, so the table can't say how much each change did.

Later, good answers from this test went into the prompt as examples, and the AI started to copy them. Now they are left out during a test. **Never test a prompt with something that is already in it.**

## How to do it

Run the scream test, so that you don't have to believe the first lesson:

1. **Pick a real task with a clear pass or fail.**
2. **Write two prompts** that differ in one thing:

```text
A:
Extract the five fields from this email as JSON.

B:
Extract the five fields from this email as JSON.
DON'T MESS THIS UP AGAIN!!!
```

3. **Run each one ten times,** in a new chat every time. In the same chat, the second answer copies the first.
4. **Decide what passes before you look.** Then count.

| Out of 10 each | What it tells you |
|---|---|
| 7 against 9 | Nothing. Luck does this about half of the time |
| 6 against 10 | Maybe. Run ten more |
| 3 against 9 | Probably real |

If the two are close, keep the shorter prompt. It's cheaper, and it's easier to read.

## Where it stops

Your result is true for your task, on this model, this month. Keep the prompts and the counts in a file, and run it again when the model changes.

I haven't run the scream test on my own work yet. When I do, the numbers will go here.

## Try it

Pick the line in your prompts that you believe in the most. Test it against the same prompt without that line.
