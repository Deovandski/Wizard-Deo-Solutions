---
title: "Write Rules That Stick"
description: "A rules file is a prompt that every new chat reads. Keep it short, give each rule its reason, and delete the ones that are done."
level: "303"
lesson: 1
readNext: [change-a-rule-your-ai-already-follows, write-ai-rules-for-an-xpp-project]
---

You told the agent on Monday to never touch the price list. On Thursday a new agent touches the price list. It wasn't there on Monday.

Agents start every session from zero. What you want them to remember has to be in a file that they read each time, such as `CLAUDE.md` or `AGENTS.md`.

## What the research says

This is advice from the company that makes the tool. [Claude Code's guide](https://code.claude.com/docs/en/best-practices.md) warns that when a rule keeps being ignored, the file may have "grown long enough that the line gets lost". Every line you add makes the others a bit weaker.

[Anthropic's guide for prompts](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) also asks you to tone down aggressive wording. Newer models follow instructions more closely, so "CRITICAL: You MUST" can make them overdo it.

## A real example

My fishing game has 28 minigame modes, and each one opened with a card of help text. I could have asked for shorter text. I [wrote this](https://github.com/Deovandski/sinoi-the-fisherman/issues/333):

```deo
Nobody reads that shit. We need to come up with an universal explainer
```

The first sentence is the reason, and the second is the rule. Together they became [a written standard](https://github.com/Deovandski/sinoi-the-fisherman/blob/main/docs/white-paper/14-touch-standard.md) for the whole game: every mode shows you where the finger goes, with the same few signs. An agent that adds a new mode today reads the standard and knows what to do, and it knows that help text isn't the answer.

"Remove the text from this screen" would have fixed one screen.

## How to do it

For each rule, write down:

```markdown
- **No help text before a minigame.** Show where the finger goes instead.
  Why: nobody reads it.
  Since: 2026-12-06, issue #333.
```

Then keep the file healthy:

- **Add a rule when you correct the same thing twice.** Once can be an accident.
- **Say what to do,** not only what to avoid.
- **Leave out what the agent can see for itself** in the code.
- **Replace a rule, don't stack a second one on top.** Two rules that disagree are worse than none.

## Where it stops

A rule can be wrong. An AI once took over the screen of my PC to save files to the project's history, by clicking through a program. It worked. I still told it:

```deo
Next time when checking in files, don't take over the PC and instead use the git commands you have access to that.
```

It agreed to leave my screen alone. It also told me that it had no way to run git on my PC, so the second half of my rule could never work. It offered two ways that would. When you give a new rule, ask if it can be followed.

A rule in a file is still a request. The agent will follow it almost every time. For the times when almost isn't enough, read [the next lesson](../replace-shouting-with-a-check/).

## Try it

Open your rules file. Give every rule its reason. If you can't remember the reason for one, delete that rule and see if anybody misses it.
