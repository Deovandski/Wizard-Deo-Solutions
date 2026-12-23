---
title: "Write Rules That Stick"
description: "A rules file is a prompt that every new chat reads. Keep it short, give each rule its reason, and delete the ones that are done."
level: "303"
lesson: 1
readNext: [change-a-rule-your-ai-already-follows, write-ai-rules-for-an-xpp-project]
quiz:
  - q: "Your rules file keeps growing. What happens?"
    right: "Every new line makes the others a bit weaker"
    wrong:
      - "The AI gets more careful"
      - "Nothing, because it reads all of them anyway"
    why: "Claude Code's guide warns that a rule can get lost in a long file."
  - q: "When do you add a rule?"
    right: "When you correct the same thing twice"
    wrong:
      - "After every mistake"
      - "Before you start, for everything that you can think of"
    why: "Once can be an accident."
  - q: "A new rule disagrees with an old one. What do you do?"
    right: "Replace the old one"
    wrong:
      - "Add the new one at the end, in capitals"
      - "Keep both, so that the AI can choose"
    why: "Two rules that disagree are worse than none."
---

On Monday, you told the agent to never touch the price list. On Thursday, a new agent touches the price list. It wasn't there on Monday.

Agents start every session from zero. What they must remember goes in a file that they read each time, such as `CLAUDE.md` or `AGENTS.md`.

## What the research says

This is advice from the company that makes the tool. [Claude Code's guide](https://code.claude.com/docs/en/best-practices.md) warns that if a rule keeps being ignored, the file may have "grown long enough that the line gets lost". Every line you add makes the others a bit weaker.

[Anthropic's guide for prompts](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) says to tone it down, too. "CRITICAL: You MUST" can make newer models overdo it.

## A real example

My fishing game has 28 minigame modes, and each one opened with a card of help text. I could have asked for shorter text. [I wrote this](https://github.com/Deovandski/sinoi-the-fisherman/issues/333):

```deo
Nobody reads that shit. We need to come up with an universal explainer
```

First the reason, then the rule. Together they became [a standard for the whole game](https://github.com/Deovandski/sinoi-the-fisherman/blob/main/docs/white-paper/14-touch-standard.md): every mode shows you where the finger goes. "Remove the text from this screen" would have fixed one screen.

## How to do it

```markdown
- **No help text before a minigame.** Show where the finger goes instead.
  Why: nobody reads it.
  Since: 2026-12-06, issue #333.
```

- **Add a rule when you correct the same thing twice.** Once can be an accident.
- **Say what to do,** not only what to avoid.
- **Leave out what the agent can see for itself** in the code.
- **Replace a rule, don't stack a second one on top.** Two rules that disagree are worse than none.

## Where it stops

A rule can be wrong. An AI once took over the screen of my PC to save files to a project's history. It worked. I still told it:

```deo
Next time when checking in files, don't take over the PC and instead use the git commands you have access to that.
```

It had no way to run git on my PC, so half of my rule could never work. It told me, and offered two ways that would. Ask if a new rule can be followed.

And a rule is still a request. When "almost every time" isn't enough, read [the next lesson](../replace-shouting-with-a-check/).

## Try it

Give every rule in your file its reason. If you can't remember one, delete that rule and see if anybody misses it.
