---
title: "Ask for Proof, Not Praise"
description: "AI likes to agree with you. Ask where a claim comes from, and what nobody has checked yet."
level: "202"
lesson: 4
readNext: [make-your-ai-show-where-it-got-that, ask-what-was-not-tested]
quiz:
  - q: "Which question gets you the more honest answer?"
    right: "\"Is this a good price?\""
    wrong:
      - "\"This is a good price, right?\""
      - "\"Don't you think this price is great?\""
    why: "Hide your opinion while you ask."
  - q: "The AI gives you a link as its source. What do you do?"
    right: "Open it, and see if it says what the AI claims"
    wrong:
      - "Trust it, because there is a link"
      - "Ask the AI if the link is good"
    why: "An AI can invent a source, or link to a real page that says something else."
  - q: "You ask for the strongest case against your plan, and you get one. What does that mean?"
    right: "Not much yet, because you get one even if the plan is good"
    wrong:
      - "The plan is bad"
      - "The AI has changed its mind"
    why: "You asked for it, so you got it. You still have to decide."
---

"Great idea! Your plan is solid." You wrote a bad plan yesterday, and it said the same thing.

## What the research says

Tone can make this worse. In the [2026 study of AI writing code](https://research.google/pubs/impact-of-user-tonalities-on-coding-ai-model-performance-and-behavior/), sarcastic prompts got 82.5% more flattery than neutral ones, and polite prompts 36.4% more. Only the summary was open to read.

For facts, [Anthropic's guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) has a rule for coding tools: never speculate about code that you haven't opened. It works for a contract or a report, too.

## A real example

This blog was going to say that AI agents wrote most of the code of my fishing game. So what was my part? I could have asked for a nice paragraph. I sent this:

```deo
It's your job to not just butter me/game up about it, but to proof by seeing the specs
```

The AI had to read the design documents, the decisions and the playtest notes, and link to them. Now you can judge for yourself.

## How to do it

After any answer that matters, ask one of these:

- "Where did you get that? Link it, or mark it as a guess."
- "What did you not check?"
- "Give me the strongest case against this."

Then open one link. It tells you if the rest deserve your trust.

Hide your opinion while you ask. "Is this a good price?" beats "This is a good price, right?"

## Where it stops

An AI can invent a source, or link to a real page that says something else. And if you ask for the case against, you get one, even if the plan is good. You still have to decide.

## Try it

Go back to the last answer that made you feel smart. Ask what it did not check.
