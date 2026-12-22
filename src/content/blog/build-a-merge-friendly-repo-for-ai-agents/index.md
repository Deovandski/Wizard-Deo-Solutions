---
title: "When Every Merge Breaks the Next Pull Request: Building a Merge-Friendly Repo"
subtitle: "Change how your files are written, and AI agents can work side by side."
description: "Why AI agents keep breaking each other's pull requests, and how to change the files in a repository so they can work side by side."
date: 2026-12-22
topics: [rules, ai, agensi]
---

You have three AI agents working on the same project, each with its own pull request. You merge the first one. The other two now have conflicts. You fix the second, merge it, and the third is broken again. The agents write code faster than you can untangle it.

This article shows how to change the files in a repository so that two pull requests can touch the same project without stepping on each other. It comes from one of my own projects, an open source game that has had as many as 67 merges in one day.

## The usual answers

**Option A: Update branches more often.** Each agent pulls in the latest changes before it continues. This works with two pull requests. With ten, every merge means nine more updates.

**Option B: Merge one at a time, or use a merge queue.** A queue tests each change on top of the ones before it, which keeps the main branch healthy. It does not resolve a conflict for you. The pull request that conflicts comes out of the queue and waits.

## Where they fall short

Both options treat the conflict as a timing problem. In my project, most of the conflicts were not disagreements about code. They were in generated translation files, plus six font files that got a new "modified" date every time a script ran, even when nothing in them had changed.

## Option C: Fix the files

Git reports a conflict when two branches change the same lines or lines right next to each other. So the goal is simple: keep unrelated changes on lines that are far apart, and stop rewriting files that did not change.

### Step 1: Sort what your scripts generate

When two branches both add to the end of a list, they always collide. When the entries are sorted, each addition lands in its own place. In Python:

```python
import json
from pathlib import Path


def save_sorted(path, data):
    text = json.dumps(data, ensure_ascii=False, indent=2, sort_keys=True)
    Path(path).write_text(text + "\n", encoding="utf-8", newline="\n")
```

In a test, two branches each added one entry to the same file:

| How the file is written | Result of the second merge |
| --- | --- |
| New entries at the end | Conflict |
| Entries sorted by key | Clean merge |

Two new entries that land right next to each other will still conflict. It happens far less often.

### Step 2: Make generators give the same output twice

Run your generator, record the checksums, run it again and compare. Use your own script and folder names here:

```bash
python3 build_translations.py
sha256sum content/i18n/*.json > /tmp/first.txt
python3 build_translations.py
sha256sum --check --quiet /tmp/first.txt && echo "Same output twice"
```

If the check fails, look for dates, random values and lists in no fixed order. For my font files, built with the fontTools library, two lines took care of the date:

```python
font.recalcTimestamp = False
font["head"].modified = font["head"].created
```

### Step 3: Give each log entry its own file

A shared changelog or decision log is a magnet for conflicts, because everyone adds to the same spot. Use a folder with one small file per entry, named by date and issue number, such as `2026-12-07-407-fewer-conflicts.md`. Two agents adding two entries now create two different files.

### Step 4: Stop editing the version number by hand

If every pull request raises the version, every pull request changes the same line. My project keeps only the major and minor number in the file, and counts merges in Git for the last part. The [Get-BuildVersion](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/Get-BuildVersion) script does this. Your build needs the full history for the count to be right:

```yaml
- uses: actions/checkout@v7
  with:
    fetch-depth: 0
```

### Step 5: Write the rules where your agents read them

An agent will happily add a timestamp back next week. Put the rules in the instruction file it reads at the start, such as `CLAUDE.md`:

```markdown
## Keep pull requests from conflicting

- Generated files are sorted by a stable key and hold no dates or random values.
- Running a generator twice gives the same files.
- Log entries go in their own file, never at the end of a shared one.
- Never change the version number by hand.
- Re-sorting or reformatting a file is its own pull request.
```

## What it costs

The change itself touches a lot of files, so do it when few pull requests are open. Mine regenerated 22 files in one go. There can be a price in size too. My fonts also got a fixed set of characters, so that a new translation would not change them, and the download grew from 1.4 MB to 4.4 MB. I accepted that.

## Further enhancements

- **Check it in your build.** Run the generator in your pipeline and fail if the files change.
- **Look before you start.** Have the agent list the files that open pull requests already touch, and pick work that stays clear of them.
- **Measure it.** Count conflicted pull requests for two weeks before and after, so you know whether it helped.

## Final Thoughts

Working with several agents at once exposes habits that a small team never notices. Most of the conflicts I saw came from how files were written and had nothing to do with the work itself. Sort the files, remove the dates, split the logs, and the agents mostly stay out of each other's way.

I packaged these rules as a skill for AI coding agents: [Merge-Friendly Repo Rules on Agensi](https://www.agensi.io/skills/merge-friendly-repo-rules).
