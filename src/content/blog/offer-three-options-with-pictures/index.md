---
title: "When \"Make It Better\" Gets You the Wrong Thing: Asking AI for Options You Can See"
subtitle: "Three options, one picture each, and a recommendation."
description: "Ask an AI agent for a proposal with options, pictures and a recommendation before it builds. The prompt to copy, and why the recommended option often loses."
date: 2026-12-23
topics: [prompt-engineering]
---

You tell an AI agent that your checkout page is confusing and that it should make it better. An hour later you have a new checkout page. It is well made, and it isn't what you had in mind.

Now you have two choices. You can explain what you wanted, which you only know now that you have seen the wrong one. Or you can live with it.

Building with AI is so fast that it is tempting to skip the part where you decide. This article shows how to put that part back, for the price of a few minutes: ask for two or three options, a picture of each, and a recommendation, before any code changes.

## The options

**Option A: Describe exactly what you want.** This works when you know. For most screens, you know what is wrong long before you know what is right.

**Option B: Let the agent build, then correct it.** Each round costs a full build. By the third round you are fixing details of a design that you never picked.

**Option C: Ask for a proposal with options.** The agent does its research, draws the choices next to each other, says which one it would take, and waits. You pick with one letter.

## Where this comes from

I work this way on my open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), and the proposals are public. This is the picture from [one of them](https://github.com/Deovandski/Sinoi-the-fisherman/issues/456), about how to draw the stops on a journey across the map:

![Four small maps of the same road between two towns. The first shows the map as it was, full of colored circles. The second shows the clean map with white arrows only. Option A has rings on a thin line, and option B has numbered stepping stones](./four-maps.png)

It has what is needed to decide: how it looks today, and how each option would look on the same piece of map. My whole answer was:

> B. Stepping stones. No #s on the UX to make it cleaner.

So I took option B and removed a part of it. That happens a lot. The options are there to help you find out what you want, and the answer can be a mix.

The recommended option loses regularly too. For a pop-up about a fish, [the agent recommended option B](https://github.com/Deovandski/Sinoi-the-fisherman/issues/290), and I took C, where the main character mumbles a hint. The agent's note about C was that "it's the most fun, but his slur is hard to read". The warning was fair, and I still wanted that one. An agent can compare designs, and it can't know what you want your product to feel like.

## Building it

### Step 1: Ask for the proposal

Copy this into your rules file, or send it with the request:

```markdown
## Proposals
When I say "propose", or when a change alters how a screen looks or works:
1. Change no code yet. Write a proposal.
2. Start with what happens today and what is wrong with it.
3. Research how two or three well-known products solve it, with links.
4. Give 2 or 3 options that really differ. Name them A, B and C.
5. For each one: a picture, what it is good at, and what it costs.
6. Say which one you recommend, and why in one sentence.
7. End with numbered questions I can answer in a word.
Then stop and wait for my letter.
```

"That really differ" is there for a reason. Without it, you get three shades of the same idea.

### Step 2: Insist on pictures

A paragraph about a layout sounds good in every version. A picture doesn't let you skip the problems. Pictures are also cheap now, because the agent can make them from a small web page.

Ask for all of the options in one image, at the same size, with the same real data. If your customers have long names, the mockup needs long names too. The first frame should always be what you have today, because "leave it alone" is an option as well.

### Step 3: Answer with a letter, and more if you have it

These are all good answers:

```text
B
B, without the numbers
A for the phone, B for the computer
None. The problem is the second step, not the colors
```

The last one is the most useful of all. It cost you five minutes instead of a week.

### Step 4: Write down what lost

When you pick, have the agent save the options that you turned down, and why. In three months somebody will suggest option A again, and it may be you. [An ideas log](../keep-an-ideas-log-your-ai-agents-can-read/) is a good place for it.

### Step 5: Look again when it's real

A mockup doesn't move. In one proposal I had three ways to stop the map from jumping at the end of a journey. The agent recommended A, and I picked C, a small zoom at the arrival. [Seeing it move](https://github.com/Deovandski/Sinoi-the-fisherman/issues/299) was enough to know that I didn't want the zoom:

> Can we not the zoom in that it does?

What we kept is close to option A. The proposal wasn't a waste. The other ways were already written down, so changing course took one sentence.

It can take longer to notice. The game has an office where the player borrows money. From three mockups I picked [a menu with four tiles](https://github.com/Deovandski/Sinoi-the-fisherman/issues/495), each opening its own pop-up. Three days later I asked for [tabs over one panel](https://github.com/Deovandski/Sinoi-the-fisherman/issues/820) instead. In the tabs, the loan is open from the start, so the most common visit needs one tap less. A picture of a menu looks fine, and it doesn't show you how often you will press it.

## When to skip it

- **Bugs.** A broken button has one right answer. Let the agent fix it.
- **Changes smaller than the proposal.** If building it takes ten minutes, build it and look.
- **Things only you can know.** An agent can't propose your prices or your tone of voice. Tell it.

## What this can't do

- **Three options are not all options.** They come from what the agent has seen before. If all three feel wrong, say what is missing instead of picking the least bad one. When pictures can't settle it, [build them all, then cut](../build-them-all-then-cut/).
- **A recommendation can steer you.** Look at the pictures before you read which one it prefers.
- **A mockup hides the hard parts.** It shows one screen, on one day, with friendly data. Ask what happens with no data, with too much, and in German.

## Final Thoughts

AI made building cheap, so the expensive part is now choosing. A proposal with pictures lets you choose first, and it only takes a few minutes of the agent's time. Start with the next screen that bothers you, and ask for A, B and C.

If you have a product in mind and want to see choices before you pay for code, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can draw them with you.
