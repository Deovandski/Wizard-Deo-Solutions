---
title: "When AI Research Sounds Right: Making It Show Where It Got That"
subtitle: "Found, remembered or guessed, and what you take from it."
description: "Turn AI research into decisions you can defend: mark every claim as found, remembered or guessed, and end each row with what you take from it. With a check."
date: 2026-12-23
topics: [prompt-engineering, rules]
---

You want online bookings for your salon, and you ask an AI assistant how other salons do it. You get a page of good advice. "Reminders cut missed bookings by a third." You repeat that number to your business partner, who asks where it comes from.

You go back and ask. The assistant is sorry. It can't find a source.

The rest of the page may be right. You can't tell which part, and so you can't use any of it. This article shows how to ask for research that you can build on: every claim says where it comes from, and every row ends with a decision.

## The options

**Option A: Ask for a summary.** It reads well. Facts, memories and guesses all have the same tone.

**Option B: Do the research yourself.** You know what you read. It takes a weekend, and you will stop after the third website.

**Option C: Let the AI search, and make it label what it brings back.** You read a table instead of an essay, and you check the rows that matter.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), has a folder with its research. For the controller support I asked the agent to look at Dave the Diver, a game that does it very well. The [result](https://github.com/Deovandski/Sinoi-the-fisherman/blob/main/docs/white-paper/15-controller-prompts.md) lists what the patch notes and reviews say, and then it has this paragraph:

> Deo, please add the rest from your own play. You've played it far more than any review describes, and this list only holds what I could check. I remember button hints next to the things you can use, and LB/RB at the ends of tabs on Dave's phone, but I couldn't confirm them in a source.

The agent kept what it found apart from what it remembered. The second part wasn't thrown away. It was handed to the person who could check it.

The other direction works too. I once described a detail of my game's world from memory, and [the research came back](https://github.com/Deovandski/Sinoi-the-fisherman/issues/435) with "one difference to settle": my own notes, written earlier, said something else. The agent showed both and asked which one wins. I went with the notes.

## Building it

### Step 1: Ask with a decision in mind

"Research online bookings" has no end. A question that you have to answer does:

```text
I have to decide what our booking form asks first, and when we send reminders.
Look at three salons or clinics of our size. For each thing they do, tell me
what we would take from it.
```

### Step 2: Set the rules for sources

Put this in your rules file, so that you don't have to repeat it:

```markdown
## Research
- Write a table: what we found | source | what we take.
- The source is a link to the page you read, not to its home page.
- Something you know but didn't find: write "remembered, not checked".
- Something you worked out: write "guess", and say from what.
- A number needs a link. No link, no number.
- If two sources disagree, show both.
- If it contradicts something I said or our own documents, tell me first.
- "What we take" may be "nothing". Say why.
```

The last column turns reading into a decision. My game's [table of 18 mobile games](https://github.com/Deovandski/Sinoi-the-fisherman/blob/main/docs/white-paper/11-more-modes.md) has one row for each, and every row ends with what we would take from it.

### Step 3: Check that no row is naked

The rule is easy to check with a script, because an empty cell is an empty cell. This is the example research, saved as `research.md`:

```markdown
| What we found | Source | What we take |
|---|---|---|
| Two of the three let the customer pick a time before asking for a name | [Shop A](https://example.com/a), [Shop B](https://example.com/b) | Time first, name last |
| Shop C asks for a deposit | [Shop C](https://example.com/c) | Nothing. Deposits scare our regulars (Ana) |
| Shop B sends a text message the evening before | remembered, not checked | Reminder at 18:00 |
| Reminders cut missed bookings by a third | | Reminder at 18:00 |
```

And this is `sources.py`:

```python
import re, sys

bad = 0
for number, line in enumerate(open(sys.argv[1], encoding="utf-8"), 1):
    cells = [cell.strip() for cell in line.strip().strip("|").split("|")]
    if len(cells) != 3 or cells[0] == "What we found" or set(line.strip()) <= set("|-: "):
        continue
    found, source, take = cells
    if re.search(r"\]\(https?://", source):
        continue
    if re.search(r"remembered|guess|asked", source, re.I):
        print(f"line {number}: to check    {found}")
    else:
        bad += 1
        print(f"line {number}: NO SOURCE   {found}")
sys.exit(1 if bad else 0)
```

Run `python sources.py research.md`:

```text
line 5: to check    Shop B sends a text message the evening before
line 6: NO SOURCE   Reminders cut missed bookings by a third
```

The number that caused the trouble at the start of this article is now the one line that fails.

### Step 4: Open the links that carry a decision

A link can be real and still not say what the table says. You don't have to open all of them. Open the ones where a mistake would cost you something: prices, laws, limits, and anything that you will repeat to others.

While you are there, look at the date. A page from three years ago may describe a product that has changed twice since.

### Step 5: Say who did what

I bring the products that I know and what I want from them. The agent looks them up. Each research note in my project carries both names. That is fair, and it is also useful: when something looks odd a year later, you know whom to ask about which half.

## What this can't do

- **A link isn't the truth.** Reviews are opinions, and a company's own page is advertising. The table tells you where a claim comes from, and you decide how much that is worth.
- **It only finds what is written down.** Nobody publishes why their customers left. For that, [watch one person use it](../watch-one-person-use-your-app/).
- **The script can't read.** It sees whether there is a link, not whether it fits. Step 4 is yours.

## Final Thoughts

An AI assistant can read more in five minutes than you can in a week. What makes it usable is a small thing: one column for the source, and one for the decision. Ask for both, and the next time that somebody asks "where does this come from?", you open the page.

If you have a decision to make and too many opinions about it, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you sort out what is known.
