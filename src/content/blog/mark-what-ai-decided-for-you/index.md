---
title: "When the Old Spec Has Gaps: Marking What AI Decided for You"
subtitle: "An AI will fill every hole in your notes. Make it tell you where the holes were."
description: "Give every decision in a design document a source, mark the ones an AI made, and let a small script list them so you can review those first."
date: 2026-12-22
topics: [prompt-engineering, rules]
---

You hand an AI assistant the notes for an old project and ask it to finish the job. A day later it works. Customers can cancel up to 24 hours before a booking, which sounds sensible, so nobody questions it. Your notes never said 24 hours. The AI needed a number, so it picked one, and now it looks exactly like something you decided.

This article shows how to keep a design table where every decision has a source, so that the choices an AI made for you are easy to find, review and change.

## The usual answers

**Option A: Write a complete spec first.** This is the best answer when you can do it. With an old project the person who knew the answer may be gone, and with a new one you often find the question halfway through the work.

**Option B: Tell the AI to ask about everything.** You keep control, but you also get forty questions, and most of them don't matter. After the tenth you start answering "whatever you think", which is where you began.

**Option C: Let it decide, and make it sign.** The AI keeps working. Each time the notes are silent, it writes down what it chose and says that the choice was its own. You review a short list instead of the whole project.

## Where this comes from

[Gassy Donkey](https://deovandski.github.io/gassy-donkey/) is a game I sketched in 2014, planned in 2016 and never finished. In 2026 Claude finished it from those two sets of notes. The rule was that the notes win, and that anything they didn't cover had to be written down as a new choice.

The result is a [design document](https://github.com/Deovandski/gassy-donkey/blob/master/docs/DESIGN.md) with 23 features traced to a sketch or a page of notes, and a separate table of what was decided while finishing it. Near the top it says that those choices are open to change, because the originals didn't say.

That second table did its job. One row said that the floor never ends, because falling out of the world felt unfair on a touch screen. It was marked as inferred. When I reviewed it, I asked for pits. Claude then proposed that a fall should cost one heart, and I chose to have it end the run. Without the mark, I would have seen a floor without holes and assumed there was a reason for it.

## Building it

### Step 1: Write the table

Use one row for each decision, and make the last column the source. Here is a small booking app, in `docs/design.md`:

```markdown
| Feature | Decision | Source |
|---|---|---|
| Bookings | A customer picks a day and a time | 2016 notes, page 1 |
| Deposit | 20 percent when booking | 2016 notes, page 3 |
| Cancelling | Free until 24 hours before | *(chosen by AI)* The notes mention cancelling but give no limit |
| Reminder | One email, the day before | *(inferred)* The sketch shows an envelope next to the calendar |
| Time zone | The shop's own time zone | |
```

The two marks mean different things. **Inferred** means that something in the notes points that way. **Chosen by AI** means that nothing does.

### Step 2: Tell the AI the rule

Add this to your rules file, such as `CLAUDE.md`:

```markdown
- Every decision goes in docs/design.md with its source: a page of the notes,
  or the person who said it and the date.
- If the notes point to an answer without saying it, start the source with
  *(inferred)* and say what points to it.
- If the notes don't cover it, choose something simple, start the source with
  *(chosen by AI)* and say what was missing.
- Never remove a mark yourself. Only my answer removes it.
```

The last line matters most. Without it, a later session may tidy up the table and turn a guess into a fact.

### Step 3: Check it in the build

Save this as `tools/check_design.py`:

```python
"""Checks docs/design.md: every decision needs a source. Lists the ones to review."""
import pathlib
import sys

missing, review = [], []
for line in pathlib.Path("docs/design.md").read_text(encoding="utf-8").splitlines():
    if not line.startswith("|"):
        continue
    cells = [cell.strip() for cell in line.strip().strip("|").split("|")]
    if len(cells) != 3 or cells[0] == "Feature" or set(cells[0]) <= {"-", ":"}:
        continue
    feature, decision, source = cells
    if not source:
        missing.append(feature)
    elif source.startswith(("*(chosen by AI)*", "*(inferred)*")):
        review.append(f"{feature}: {decision}")

print(f"To review ({len(review)}):")
for item in review:
    print(f"  {item}")
if missing:
    sys.exit(f"No source for: {', '.join(missing)}")
```

Run it on the table from Step 1:

```text
To review (2):
  Cancelling: Free until 24 hours before
  Reminder: One email, the day before
No source for: Time zone
```

The build fails because of the time zone, which has no source at all. The two marked rows don't fail it. They are questions for you, and the work can go on while they wait.

### Step 4: Review the short list

Read only the marked rows. For each one, say yes, no, or give a different answer. Then replace the mark with your name and the date, such as `Confirmed by Maria, 2026-12-22`. The row now has a real source, and it drops off the list.

## What this does not do

- **It can't find a choice that was never written down.** An AI can still decide something in the code without adding a row. When you review a change, ask "What did you decide that isn't in the table?"
- **It doesn't check that a source is true.** The script sees that a page number is there. Open the page for the decisions that cost money.
- **It suits decisions, not details.** The color of a border doesn't need a row. The cancellation limit does.

## Further enhancements

- **Sort the review by cost.** Look first at anything about money, privacy or deleted data.
- **Record what you rejected too.** [An ideas log](../keep-an-ideas-log-your-ai-agents-can-read/) keeps the reason, so nobody proposes it again next month.
- **Do this for people as well.** A new developer fills gaps in the same way, and the table works just as well for them.

## Final Thoughts

An AI that fills a gap is doing what you asked. The trouble starts when the filled gap looks like your own decision. Ask for one extra column, and you will know which parts of the project are yours.

If you have an unfinished project and a folder of old notes, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you finish it.
