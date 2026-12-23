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

I haven't run this one on my own work yet. When I do, the numbers will go here.

## Try it

Pick the line in your prompts that you believe in the most. Test it against the same prompt without that line.
