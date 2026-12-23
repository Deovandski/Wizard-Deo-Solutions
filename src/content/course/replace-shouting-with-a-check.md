---
title: "Replace Shouting with a Check"
description: "If a rule can't have exceptions, writing IMPORTANT in front of it won't save you. Let a script say no."
level: "303"
lesson: 2
readNext: [back-your-ai-rules-with-build-checks]
quiz:
  - q: "A written rule keeps being ignored. What helps the most?"
    right: "A script that stops the work when the rule is broken"
    wrong:
      - "IMPORTANT in front of it"
      - "The same rule in three places"
    why: "The agent can't forget a check that it doesn't run itself."
  - q: "What do you do with a brand new check?"
    right: "Break the rule on purpose, and see it fail"
    wrong:
      - "Trust it when it passes"
      - "Wait until somebody breaks the rule"
    why: "A check that has never failed may not be checking anything."
  - q: "Which of these can't become a script?"
    right: "\"Write clearly\""
    wrong:
      - "\"No picture carries a location\""
      - "\"Every text uses a size from the list\""
    why: "There is no script for good taste. A person has to look."
---

The rule was ignored, so you wrote IMPORTANT in front of it. It was ignored again, so now it says CRITICAL, twice. That's screaming at AI, only in a file.

## What the research says

The people who make the tool are clear about it. If Claude keeps ignoring a line, says [Claude Code's guide](https://code.claude.com/docs/en/best-practices.md), "adding IMPORTANT probably won't fix it". Shorten the file, or use a hook.

A hook is a small script that the tool runs by itself, for example before it saves a file. The agent can't forget it, because the agent doesn't run it. However strongly you word a rule, following it "is still Claude's call".

## Real examples

**Photos without a location.** Phones write the place into every photo, and I don't want that on my websites. The rule in this website's [rules file](https://github.com/Deovandski/Wizard-Deo-Solutions/blob/main/CLAUDE.md) isn't in capitals. A script looks at every picture, and nothing is published while one carries a location. The rule explains why. The script makes sure.

**One size for the same kind of text.** On my personal website, a new text was too big. I asked for more than the fix:

```deo
Fix that, and also do a scan for other text that is also not matching the format, and put up a rule to prevent that from happening again
```

The scan found four more. [The rule came with a script](https://github.com/Deovandski/Deovandski/pull/614) that stops the build when it happens again.

## How to do it

What happens if the rule is broken on a bad day?

| If it breaks | Then |
|---|---|
| Slightly annoying | Keep it as a written rule |
| Costs you an hour | Add a test or a build check |
| Can't be undone, or gets private data out | Block it: a hook, or no permission at all |

The agent can write the check for you:

```text
Rule: no picture in this project may carry a location.
Write a check that fails the build when one does, and that names the file.
Then break the rule on purpose and show me that it fails.
```

Don't skip the last line. A check that has never failed may not be checking anything.

## Where it stops

There is no script for good taste. "Write clearly" stays a written rule, and a person has to look.

## Try it

Search your rules for words in capitals. Pick one that has been broken before, and turn it into a check.
