---
title: "Replace Shouting with a Check"
description: "If a rule can't have exceptions, writing IMPORTANT in front of it won't save you. Let a script say no."
level: "303"
lesson: 2
readNext: [back-your-ai-rules-with-build-checks]
---

The rule was ignored once, so you wrote IMPORTANT in front of it. It was ignored again, so now it says CRITICAL, in capitals, twice. This is screaming at AI, only in a file.

## What the research says

[Claude Code's guide](https://code.claude.com/docs/en/best-practices.md) is clear about it, and it comes from the people who make the tool. If Claude keeps ignoring a line, "adding IMPORTANT probably won't fix it". Either the file is too long, or the rule belongs in a hook.

A hook is a small script that the tool runs by itself at a fixed moment, for example before it saves a file. The agent can't forget it, because the agent isn't the one who runs it. The guide puts it like this: no matter how strongly you word a rule, following it "is still Claude's call".

## Real examples

Phones write the place where a photo was taken into the photo. I don't want that on my websites. That is a rule in this website's [rules file](https://github.com/Deovandski/Wizard-Deo-Solutions/blob/main/CLAUDE.md), and it isn't in capitals. It doesn't need to be. A script looks at every picture, and the website isn't published while one of them still carries a location.

The rule explains why. The script makes sure. If an agent forgets, it gets an error with the name of the file, and it can fix that without me.

Another one started with a small annoyance. A new text on my personal website was bigger than the same kind of text on other pages. I asked for more than the fix:

```deo
Fix that, and also do a scan for other text that is also not matching the format, and put up a rule to prevent that from happening again
```

The scan found four other tabs with the same mistake. [The rule came with a script](https://github.com/Deovandski/Deovandski/pull/614) that stops the build when one of these texts gets another size.

## How to do it

Go through your rules, and ask what happens if one is broken on a bad day:

| If it breaks | Then |
|---|---|
| Slightly annoying | Keep it as a written rule |
| Costs you an hour | Add a test or a build check |
| Can't be undone, or gets private data out | Block it: a hook, or no permission at all |

Agents are good at writing these checks. You can ask for one like this:

```text
Rule: no picture in this project may carry a location.
Write a check that fails the build when one does, and that names the file.
Then break the rule on purpose and show me that it fails.
```

Don't skip the last line. A check that has never failed may not be checking anything.

## Where it stops

You can't write a script for good taste. "Write clearly" stays a written rule, and a person has to look.

## Try it

Search your rules for words in capitals. Pick the one that has been broken before, and turn it into a check.
