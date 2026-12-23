---
title: "Say What You Want, Why, and What Done Looks Like"
description: "A reason lets the AI make a hundred small decisions the way you would. An instruction only covers one of them."
level: "101"
lesson: 2
readNext: [copy-the-reason-not-the-feature]
quiz:
  - q: "Why does a reason help more than an instruction alone?"
    right: "The AI can use it for cases that you didn't mention"
    wrong:
      - "It makes the prompt longer"
      - "The AI only follows rules that it agrees with"
    why: "An instruction covers one decision. A reason covers the ones you didn't think of."
  - q: "Which of these is a good \"done\" line?"
    right: "My mother can book on her phone in under a minute"
    wrong:
      - "The page should look professional"
      - "Use your best judgment"
    why: "You can check it, and so can the AI."
  - q: "What do you have to get exactly right?"
    right: "Names, numbers, dates and addresses"
    wrong:
      - "Grammar and commas"
      - "The order of your sentences"
    why: "Copy and paste those. Other typos rarely matter."
---

You ask for "a better homepage". You get a nice page that ignores what bothered you, because you never said what bothered you.

A request needs three things: what you want, why, and how you will know that it's done.

## What the research says

This is a company's advice about its own product. [Anthropic's guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) says to give the reason behind an instruction, because "Claude can generalize from the explanation".

Its example: a rule against "..." covers three dots. Add that a machine will read the text out loud, and the AI also avoids other things that a machine can't pronounce.

The guide has a good test, too. Show your prompt to a colleague who knows little about the task. If they are confused, the AI will be too.

## A real example

I wanted a new homepage for this website:

```deo
I hate the endless scrolling websites so none of that shite, but I want something punch, iteractive right on the landing page.
```

Not pretty, and two typos. But it says what I want and what I can't stand, and that ruled out most designs before anything was drawn. The homepage is now one screen.

## How to do it

One line each:

```text
What:  a page where people can book a visit
Why:   they call us now, and we miss half of the calls
Done:  my mother can book on her phone in under a minute
```

The third line does the most work. The AI can check it before it says "done", and you can say no.

Typos rarely matter. Names, numbers, dates and addresses do. Copy and paste those.

## Where it stops

A reason doesn't replace a hard limit. If something must never happen, say so.

## Try it

Add one "because" to each of your last three prompts. Send the one that surprised you.
