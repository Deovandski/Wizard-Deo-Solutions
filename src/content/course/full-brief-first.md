---
title: "Full Brief First, Short Follow-Ups After"
description: "Models do worse when a task arrives in pieces. Say everything you know at the start, even if it's messy."
level: "202"
lesson: 2
readNext: [answer-your-ais-questions-in-one-pass]
quiz:
  - q: "What happened when the same tasks arrived in pieces instead of all at once?"
    right: "Models scored 39% lower on average"
    wrong:
      - "Models scored a little higher"
      - "It made no difference"
    why: "They guessed early, and then they held on to the guess."
  - q: "Your brief is messy, but it has everything in it. What now?"
    right: "Send it as it is"
    wrong:
      - "Shorten it to one line"
      - "Split it over several messages"
    why: "A messy brief with everything in it beats a tidy one with holes."
  - q: "When does a short \"check again\" work?"
    right: "While the AI still knows what you are talking about"
    wrong:
      - "Always, if you say it firmly"
      - "Best in a new chat"
    why: "In a new chat, or the next day, name the thing."
---

You start with "make me a game". Then it's for phones. Then it should be short. Then it's about your company. After six messages, the game is a pile of patches.

The AI made its big decisions after your first message, when it knew the least.

## What the research says

A [2025 study](https://arxiv.org/abs/2505.06120) gave 15 models the same tasks in two ways: all at once, or in pieces. In pieces, they scored 39% lower on average. They guessed early, and then they held on to the guess.

The conversations were simulated, so real ones may differ. A [later study](https://arxiv.org/pdf/2602.07338) saw the same kind of drop on a newer model.

## A real example

The minigames on this website started with one long message that I dictated: what was wrong with the old game, two classics to learn from, and the limits. It ended like this:

```deo
I want you to create an artifact for each and go as far as you can and let me know when ready so that I can have a rough idea on the artifact play for me to approve or not going with it
```

It isn't good English. But it says what to hand back, how far to go and who decides. About ten minutes later I had two playable games, and [both are live](../../bugs-vs-wizard/).

After that, short messages were enough. Half of my 476 counted messages have 17 words or fewer, and about one in twelve starts with "Also". Short works when the big picture is already there.

## How to do it

Talk instead of typing. A messy brief with everything in it beats a tidy one with holes. Cover this:

- What is wrong today
- What you like, with one or two names
- The limits: devices, money, time, what must not change
- What you want back

Don't know what to say? Turn it around:

```text
I want [one line]. Before you start, ask me everything that would change
what you build. Number the questions, and give each one a default.
```

Then answer all of them in one message.

## Where it stops

"Check again" is clear five minutes later. In a new chat, or the next day, it means nothing. Name the thing.

## Try it

Before your next project, talk for two minutes and send all of it. Don't clean it up.
