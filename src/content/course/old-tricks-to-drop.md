---
title: "Old Tricks to Drop"
description: "\"You are an expert\", \"think step by step\" and \"I'll tip you\" come from older models. Here is what is left of each."
level: "101"
lesson: 5
---

Somebody sends you a "perfect prompt". It starts with "You are a world-class expert with 30 years of experience", it promises a $200 tip, and it ends with "think step by step". Your question is one line in the middle.

Some of these tricks helped older models. Models changed, and the lists kept going around.

## What the research says

| Trick | What was found | Keep it? |
|---|---|---|
| "You are an expert in..." | [Accuracy mostly didn't change](https://arxiv.org/abs/2512.05858) in a test with six models | For tone and focus only |
| "Think step by step" | [Little benefit](https://papers.ssrn.com/abstract=5285532) on models that already reason by themselves, and more time spent | Rarely |
| "I'll tip you $200" or "or else" | [No gain overall](https://gail.wharton.upenn.edu/research-and-insights/techreport-threaten-or-tip/) on five models | No |
| "Please" | [No overall effect](https://arxiv.org/pdf/2503.04818) on GPT-4o | If you like |

All four are from the same group at Wharton. The second one was only open to read as a summary, not as the full paper.

They don't all agree with the companies. [Anthropic's guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) still suggests giving Claude a role, and says that a single sentence makes a difference. Both can be true. A role changes how an answer sounds and what it pays attention to. It doesn't add knowledge.

## A real example

For this course, 476 of my own messages were counted, from 17 chats and 9 projects between October and December 2026. The only "please" in them came from error messages that I had pasted. I never wrote "you are an expert" or "step by step". A Windows app, this website and a few other things got built anyway.

That proves nothing about your work. It only shows that you can leave all of them out and still get somewhere.

## How to do it

Replace each trick with the thing that it was trying to do:

| Instead of | Write |
|---|---|
| "You are a senior lawyer" | "Explain this contract to somebody who has never signed one. Point out what is unusual." |
| "Think step by step" | "Compare the two options on price, time and risk before you pick one." |
| "This is VERY important" | "This goes to 400 customers tomorrow, so a wrong date would be expensive." |

The right side is longer, and every word in it tells the AI something.

## Where it stops

"Think step by step" can still help on small or older models that don't reason by themselves. If you use one of those, try both.

## Try it

Take a prompt that you reuse a lot. Remove every trick from it, and run both versions three times. If you can't tell the answers apart, keep the short one.
