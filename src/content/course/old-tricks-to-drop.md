---
title: "Old Tricks to Drop"
description: "\"You are an expert\", \"think step by step\" and \"I'll tip you\" come from older models. Here is what is left of each."
level: "101"
lesson: 5
quiz:
  - q: "What does \"you are an expert\" still do?"
    right: "It changes how an answer sounds"
    wrong:
      - "It adds knowledge to the model"
      - "It makes the facts more accurate"
    why: "In a test with six models, accuracy mostly didn't change."
  - q: "When can \"think step by step\" still help?"
    right: "On small or older models that don't reason by themselves"
    wrong:
      - "On every model, if you write it at the end"
      - "Only on the newest models"
    why: "Models that already reason gain little from it, and they take longer."
  - q: "What do you write instead of \"This is VERY important\"?"
    right: "What happens if it goes wrong"
    wrong:
      - "The same words in capitals"
      - "A promise of a $200 tip"
    why: "\"A wrong date would be expensive\" tells the AI something. \"Important\" doesn't."
---

Somebody sends you a "perfect prompt". You are a world-class expert, there is a $200 tip, think step by step. Your question is one line in the middle.

Some of these tricks helped older models. The models changed, and the lists kept going around.

## What the research says

| Trick | What was found | Keep it? |
|---|---|---|
| "You are an expert in..." | [Accuracy mostly didn't change](https://arxiv.org/abs/2512.05858), six models | For tone only |
| "Think step by step" | [Little benefit](https://papers.ssrn.com/abstract=5285532) on models that already reason, and slower | Rarely |
| "I'll tip you $200" or "or else" | [No gain overall](https://gail.wharton.upenn.edu/research-and-insights/techreport-threaten-or-tip/), five models | No |
| "Please" | [No overall effect](https://arxiv.org/pdf/2503.04818) on GPT-4o | If you like |

All four come from the same group at Wharton. Only the summary of the second one was open to read.

[Anthropic's guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) still suggests giving Claude a role. Both can be true. A role changes how an answer sounds and what it looks at. It doesn't add knowledge.

## A real example

For this course, 476 of my messages were counted, from 17 chats and 9 projects. The only "please" was inside error messages that I had pasted. No "you are an expert". No "step by step". A Windows app, this website and a few other things got built anyway.

That proves nothing about your work. It only shows that you can leave them out.

## How to do it

Say what the trick was trying to do:

| Instead of | Write |
|---|---|
| "You are a senior lawyer" | "Explain this contract to somebody who has never signed one. Point out what is unusual." |
| "Think step by step" | "Compare the two options on price, time and risk before you pick one." |
| "This is VERY important" | "This goes to 400 customers tomorrow, so a wrong date would be expensive." |

## Where it stops

"Think step by step" can still help on small or older models that don't reason by themselves.

## Try it

Take a prompt that you reuse a lot, and remove every trick. Run both versions three times. If you can't tell the answers apart, keep the short one.
