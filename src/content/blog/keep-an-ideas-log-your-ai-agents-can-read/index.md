---
title: "When Nobody Remembers Why: Keeping an Ideas Log Your AI Agents Can Read"
subtitle: "Record the ideas you turned down, and stop having the same conversation."
description: "Set up a simple decision log in your repository, with one small file per subject, a reason for every idea, and a script that checks it."
date: 2026-12-22
topics: [ai, vibe-coding, rules]
---

You open a new chat with your AI assistant and it suggests a feature. It sounds familiar. You turned it down last month, for a good reason, in a conversation that neither of you can see any more. So you explain it again.

This article shows how to keep a log of ideas in your repository, so that your AI agents and your colleagues can look up what was decided and why.

## The usual places

**Option A: The chat history.** Everything is there, spread over dozens of conversations. A new chat starts without it, and a colleague never had it.

**Option B: Issues and tickets.** These are good for work to be done. Ideas that were turned down get closed and disappear from view, often with no reason given.

Larger teams also use architecture decision records, which are one document per decision. They work well for big technical choices. They are too heavy for "should the button be on the left".

## Option C: A small table in the repository

My open source game, Sinoi the Fisherman, has kept [a log like this](https://github.com/Deovandski/Sinoi-the-fisherman/tree/main/docs/white-paper/ideas) since November 2026. On December 21 it held 1,806 entries, and 96 of them are ideas that were cut. The cut ones are often the most useful, because nothing in the finished product shows that they were ever considered.

### Step 1: Agree on five columns

```markdown
| Date | Idea | From | Status | Why |
| --- | --- | --- | --- | --- |
| 2026-12-13 | A list of open quests | Me | Done | There is a lot to do, so players need help keeping track |
| 2026-12-13 | Daily leaderboards | AI | Cut | It's cliche |
| 2026-12-13 | Yearly chapters | AI | Cut | Too much scope for this game |
```

**From** matters more than it looks. When you read the log a year later, an idea the AI proposed and nobody questioned deserves less trust than one you asked for.

**Why** is the reason to keep the log at all. Short is fine, and your own words are best.

These rows are simplified from the real log. **Status** is one of Proposed, Testing, Done, Cut or Replaced.

### Step 2: Use one file per subject

My log began as a single large table. Every pull request added a row at the bottom, so every two open pull requests conflicted there. Now each issue has a small file of its own, named by date, number and subject:

```text
docs/ideas/2026-12-13-732-keeping-players.md
```

The old table stays where it is and takes no new rows.

### Step 3: Tell your agents to use it

In `CLAUDE.md` or `AGENTS.md`:

```markdown
## Ideas log

- Before you propose a feature, search `docs/ideas/` for it.
- When an idea is proposed, kept, cut or replaced, add a row in the issue's
  own file. Always fill in the reason.
- Use my words for the reason when I gave one. If you are guessing, add
  *(inferred)*. If you can't tell, write "Why: ask me".
```

The last line is there because an AI will happily invent a reason that sounds right. Marking the guesses keeps the log honest, and it gives you a list of questions to answer.

### Step 4: Check it in your build

This script stops when a row has no reason, an unknown status or the wrong number of columns. Save it as `check_ideas.py`. It needs Python 3 and nothing else.

```python
import re
import sys
from pathlib import Path

FOLDER = Path("docs/ideas")
HEADER = "| Date | Idea | From | Status | Why |"
STATUSES = {"Proposed", "Testing", "Done", "Cut", "Replaced"}

problems = []
for path in sorted(FOLDER.glob("*.md")):
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.md", path.name):
        problems.append(f"{path}: name it YYYY-MM-DD-<issue>-<subject>.md")
    lines = path.read_text(encoding="utf-8").splitlines()
    if HEADER not in lines:
        problems.append(f"{path}: the table header is missing")
    for line in lines:
        if not re.match(r"\| \d{4}-\d{2}-\d{2} \|", line):
            continue
        cells = [cell.strip() for cell in line.strip("|").split("|")]
        if len(cells) != 5:
            problems.append(f"{path}: a row has {len(cells)} cells, not 5")
        elif cells[3] not in STATUSES:
            problems.append(f"{path}: unknown status '{cells[3]}'")
        elif not cells[4]:
            problems.append(f"{path}: '{cells[1]}' has no reason")

print("\n".join(problems) or "Ideas log: OK")
sys.exit(1 if problems else 0)
```

With the reason missing from the third row, it prints this:

```text
docs/ideas/2026-12-13-732-keeping-players.md: 'Yearly chapters' has no reason
```

With the reason filled in:

```text
Ideas log: OK
```

The script splits each row at the `|` character, so don't use that character inside a cell.

### Step 5: Use it in a conversation

The log pays off when you ask questions like these:

```text
Read docs/ideas/. Which ideas did we cut because of scope?
Has anything changed since then that would make one worth another look?
```

## Further enhancements

- **Link the details.** Add a sixth column that points to the document or issue where the idea is described. My game does this.
- **Keep the old status.** When an idea is replaced, say what replaced it and leave the row in place.
- **Review the guesses.** Once a month, search for *(inferred)* and correct the ones that are wrong.

## Final Thoughts

Code shows what you built. It can't show what you decided against. A few lines for each idea are cheap to write while you still remember the reason, and they are nearly impossible to reconstruct later.

If your project has grown past the point where anyone remembers the reasons, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you recover them and set up a log that lasts.
