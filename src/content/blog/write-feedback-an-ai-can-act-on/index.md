---
title: "When \"It Feels Off\" Is All You Have: Writing Feedback an AI Can Act On"
subtitle: "One line per problem, what you saw, and a number when you have one."
description: "Turn a few minutes of trying your app into notes an AI agent can build from: one line per item, what you saw, a number, and a verdict. With real examples."
date: 2026-12-23
topics: [prompt-engineering]
---

Your AI agent finishes a new booking form, and you try it on your phone. Something is off. You write "the form feels slow and a bit confusing, can you improve it?" and the agent rewrites half of the page.

It had nothing else to go on. "Slow" could be the loading, the number of fields, or the animation between two steps.

You already know which one it is, because you were there. This article shows how to write it down in a few minutes, so that the agent changes the thing that bothered you and leaves the rest alone.

## The options

**Option A: Describe the feeling.** It is honest, and it is a good first line. As the whole message, it hands the decision to somebody who hasn't used the app.

**Option B: Write a specification.** You can say exactly how everything should work. It takes an evening, and you will only do it once.

**Option C: Take notes while you use it.** One line per problem, in your own words, with a number if you have one. It takes as long as trying the app.

## Where this comes from

The minigames in my open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), were tuned this way. I played them, typed notes, and sent them. These are from [one round](https://github.com/Deovandski/Sinoi-the-fisherman/issues/382), as I wrote them:

> scale colors needs to give more points to the progress bar, like 40% more. Took me nearly 1 min to finish it.

> Shadow taps can go 30% faster, and with difficulty add other fish colors.

> slingshort cast needs the fingergap removed.

Three notes, two typos, and nothing to discuss. The plan that came back was three lines long, and the first one was "`fill` ×1.4".

[An earlier round](https://github.com/Deovandski/Sinoi-the-fisherman/issues/180) covered twelve things at once. Two of those lines were about removing a whole minigame, each with its reason: "Net Sweep has most of it and is more fun".

## What makes a line useful

Look at the first note again. It has four parts:

| Part | In the note | Why it helps |
|---|---|---|
| Which thing | "scale colors" | The agent opens one file, not ten |
| What to change | "more points to the progress bar" | It says which knob you mean |
| How much | "like 40% more" | A first number to try |
| What you saw | "took me nearly 1 min" | The reason, and a way to check the result |

The last part is the most valuable one. If 40% turns out to be wrong, "it shouldn't take a minute" is still right, and the agent can aim for it.

You won't always have all four. If you can only write two, write which thing it was and what you saw.

## Building it

### Step 1: Take notes during, not after

Keep a note open next to the app, and type the moment something bothers you. Spelling doesn't matter. After ten minutes you remember only the last problem and the worst one.

This is a sheet for the booking form:

```text
date step: took me 3 taps to get to next month. should be 1
phone number: keyboard shows letters, want the number one
send button: pressed it twice, nothing told me it was sending
prices page: good, dont touch
photo upload: remove it. nobody will do that on a phone
colors: idk, something is off next to the logo
```

The fourth line protects what works. An agent that is busy with improvements will improve that page too, if you don't say it.

The last line is a feeling, and that's fine. It is one line out of six, and it says where to look.

### Step 2: Have the agent turn notes into tickets

Send the notes with this prompt:

```text
These are my notes from trying the app. Turn them into tickets.
- One ticket per thing I named. Quote my line word for word at the top.
- Under it, write a plan of one or two lines: what changes, from what value to
  what value.
- If a line has no number, propose one and mark it "first guess".
- If I said "don't touch", write no ticket. Repeat it in your summary.
- If you can't tell what a line means, list it at the end. Don't guess.
Don't change any code yet.
```

For the first line, you should get something like this:

```markdown
## Date step: next month in one tap
"date step: took me 3 taps to get to next month. should be 1"

**Plan:** the arrow next to the month's name goes straight to the next month,
instead of opening the list of months first (3 taps → 1).
```

You can check that plan in a few seconds. If it's wrong, no code has been written yet.

### Step 3: Keep the numbers where you can reach them

"40% more" is only easy if the speed is a number in one place. Ask the agent for this once:

```text
Put every number I might want to tune in one settings file, with a name I
understand. No tuning numbers inside the code.
```

The next round of notes then changes a few lines in one file. You can even change them yourself.

### Step 4: Try it again, and compare with the note

When the change is ready, read your own line first, then do the same thing again. Is it one tap now? Did it take a minute? The note is your test.

Expect a second round, and a third. In the earlier round I asked for the minigame Shadow Taps to be 25% faster. Three days later I asked for another 30%. That is normal. Nobody can feel 25% before trying it.

## When other people test

Ask them the same thing: what were you doing, and what did you see? Write down their words, not your translation. A tester once told me that they weren't sure what the numbers in the circles meant. [That one sentence](https://github.com/Deovandski/Sinoi-the-fisherman/issues/364) said more than "the rhythm game is confusing", and it led to [a clear fix](https://github.com/Deovandski/Sinoi-the-fisherman/pull/365): each group of circles got its own color, with dots that lead from one circle to the next.

## What this can't do

- **Notes only cover what you tried.** If you never opened the page in German, no line mentions it.
- **You are one person, with one phone.** Something that takes you a minute may take a new customer three. [Watching one person use it](../watch-one-person-use-your-app/) shows you those.
- **It doesn't replace bug details.** When something breaks, the agent also needs the error and the version. [A debug page](../build-a-debug-page-for-better-bug-reports/) helps with those.

## Final Thoughts

You don't need the right words, and you don't need to know how the code works. You need to be specific about what you saw. Ten short lines from ten minutes of use will move a project further than a page of careful wishes.

If you have a prototype and don't know what to tell the people or the AI building it, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can try it with you and write the list.
