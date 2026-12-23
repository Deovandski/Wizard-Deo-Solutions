---
title: "Say What You Want, Why, and What Done Looks Like"
description: "A reason lets the AI make a hundred small decisions the way you would. An instruction only covers one of them."
level: "101"
lesson: 2
readNext: [copy-the-reason-not-the-feature]
---

You ask for "a better homepage". You get a nice page that has nothing to do with what bothered you. The AI couldn't know, because you never said what bothered you.

Three things turn a wish into a request: what you want, why you want it, and how you will know that it's done.

## What the research says

This one is advice from a company about its own product, so treat it as that. [Anthropic's guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) for Claude tells you to add the reason behind an instruction, because "Claude can generalize from the explanation".

Its example is a rule against using "...". Alone, the rule covers three dots. If you add that a machine will read the text out loud, the AI can work out the rest, such as other things that a machine can't pronounce.

The same guide has a good test. Show your prompt to a colleague who knows little about the task. If they would be confused, the AI will be too.

## A real example

This is part of what I wrote when I wanted a new homepage for this website:

```deo
I hate the endless scrolling websites so none of that shite, but I want something punch, iteractive right on the landing page.
```

It's not pretty, and it has two spelling mistakes. But it says what I want (something with punch, interactive, right on the landing page) and what I can't stand (endless scrolling). Those two together ruled out most of the usual designs before anything was drawn. The homepage that came out of it is one screen.

## How to do it

Write one line for each:

```text
What:  a page where people can book a visit
Why:   they call us now, and we miss half of the calls
Done:  my mother can book on her phone in under a minute
```

The third line does the most work. It gives the AI something to check before it says that it's finished, and it gives you a way to say no.

Spelling matters less than you think. Names, numbers, dates and addresses are the exception. Copy and paste those.

## Where it stops

A reason doesn't replace a hard limit. If something must never happen, say so plainly, and say why as well.

## Try it

Open your last three prompts. Add one "because" to each, and send the one that surprised you.
