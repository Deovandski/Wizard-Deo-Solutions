---
title: "When Vibe Coding Isn't Enough: Building an App with AI Under a Real Architecture"
subtitle: "AI wrote the code for my game. Here is the human work around it, with links so you can check."
description: "AI wrote the code for an open source game. See the architecture, specs, decisions and playtests a person put around it, with links to the public record and steps you can copy."
date: 2026-12-22
topics: [vibe-coding, ai]
---

Someone shows you an app and says AI wrote it. You expect a nice demo that falls apart in a month, and you are often right. The code came quickly, but nobody decided how the parts fit together, what to leave out, or what happens when something fails.

This article shows how I direct AI on Sinoi the Fisherman, an open source fishing game. Claude writes the code, and the project [says so openly](https://github.com/Deovandski/Sinoi-the-fisherman/blob/main/AI-DISCLOSURE.md). I am the architect. Each step below links to the public record and gives you something to use on your own app.

## The usual ways to build with AI

**Option A: Prompt and accept.** You ask, it builds, you click around and ask for the next thing. This is fine for a prototype. Every decision you did not make was made for you, and nobody wrote it down.

**Option B: Read every line yourself.** This is the careful answer, and for payments or personal data you should do it. For a whole app it is slow, and it still won't tell you that a feature should not exist.

## Option C: Direct it like an architect

### Step 1: Set the rules before the code

The AI starts every task by reading [the project's rules](https://github.com/Deovandski/Sinoi-the-fisherman/blob/main/CLAUDE.md). They hold decisions that a prompt never covers. Anything shown in two places comes from one source. Every change to the save file raises its version and updates its document. A new game replays the same weather and prices on the same days, which I chose for the idea of "redoing the past".

Start yours with a few lines like these:

```markdown
## Architecture rules

- Anything shown in two places comes from one source, never a pasted copy.
- Any change to saved data raises the version and updates its document.
- If a request goes against a rule here, stop and ask me first.
```

### Step 2: Write what you know into the spec

The AI has read about games. I have played them for thousands of hours, and that is where the specs come from. When I [asked for fishing rods](https://github.com/Deovandski/Sinoi-the-fisherman/issues/45), I set out why they exist: not every rod can land every fish, better rods lower the difficulty, and gear takes up space in the backpack. The project also [credits its sources](https://github.com/Deovandski/Sinoi-the-fisherman/blob/main/docs/white-paper/12-inspired-by.md), such as DREDGE and Stardew Valley, with what was taken from each.

In a business app, this is the part only you can write: the exception your best customer gets, or the report nobody reads.

### Step 3: Record every decision, including the no

The game keeps [a log of ideas](https://github.com/Deovandski/Sinoi-the-fisherman/tree/main/docs/white-paper/ideas) with who raised each one, what happened to it and why. On December 21, 2026 it held 1,806 entries. Of those, 872 are credited to me first and 918 to Claude, so the AI does bring ideas. My job is to choose. Of Claude's ideas, 75 are marked as cut.

For example, Claude researched what keeps players coming back and proposed mastery stars, grades for each fight and daily leaderboards. [I turned them down](https://github.com/Deovandski/Sinoi-the-fisherman/issues/732). My note on the stars says "it is too cliche in games nowadays, and feels forced".

A table is enough to start:

```markdown
| Date | Idea | From | Status | Why |
| --- | --- | --- | --- | --- |
| 2026-12-13 | Daily leaderboards | AI | Cut | It's cliche |
```

The "why" matters most. It stops the AI from proposing the same thing next month.

### Step 4: Use it yourself, then cut

Tests can tell you that a mini-game works. They can't tell you that it is boring. On December 3 I played the new ones and sent back [one round of changes](https://github.com/Deovandski/Sinoi-the-fisherman/issues/177), then [another twelve](https://github.com/Deovandski/Sinoi-the-fisherman/issues/180) that evening. Five were removed after playtests. One of them was "[more frustrating than fun](https://github.com/Deovandski/Sinoi-the-fisherman/issues/383)".

Playing on a real phone also found what a fast computer hides. One mini-game ran at [14 frames per second](https://github.com/Deovandski/Sinoi-the-fisherman/issues/584). It was drawing hundreds of separate shapes in every frame, and now it draws them in about ten batches.

### Step 5: Lock what is finished

An AI that is fixing one thing can quietly change another. When a mini-game is ready, I mark it green, and the project stores a fingerprint of its code. The build fails if that code changes. [The rule I gave](https://github.com/Deovandski/Sinoi-the-fisherman/issues/409) was "when a game is green, ask me before making changes on that minigame code."

### Step 6: Ask the hard questions

Even with all of this, [a full review](https://github.com/Deovandski/Sinoi-the-fisherman/issues/636) on December 12 led to changes in 41 files, and all the tests had passed before it. Claude did the reading, and I decided what to fix. These questions work on any app:

- **What happens if it stops halfway?** The game could lose a player's progress if the phone closed it during a save.
- **What grows forever?** With 10,000 catches, the save file reached 2.3 MB and each save took about 70 milliseconds.
- **What does it accept without checking?** An imported file was read before anyone looked at its size.
- **What are the tests hiding?** A test could log an error and still pass.
- **What does the build install?** Packages were not checked against a known fingerprint.

The fix for the first one is worth copying. The game uses Godot's own language, so here is the same idea in Python:

```python
import os
from pathlib import Path


def write_safely(path, text):
    path = Path(path)
    tmp = path.with_name(path.name + ".tmp")
    backup = path.with_name(path.name + ".bak")
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(text)
        f.flush()
        os.fsync(f.fileno())
    if path.exists():
        os.replace(path, backup)
    os.replace(tmp, path)
```

It writes to a temporary file, keeps the last good copy, and only then swaps them. When you load the file, fall back to the `.bak` copy if the main one is missing or damaged.

## Further enhancements

- **Turn rules into checks.** A rule in a document can be missed. A failed build can't.
- **Add a test for each fix.** The next change from the AI can bring the bug back.
- **Be open about the AI.** A short page on who did what answers the question before anyone asks it.

## Final Thoughts

AI is the tool, not the creator. It wrote the code for this game, and it also proposed features I didn't want and wrote bugs its own tests missed. What makes the difference is a person who knows the subject, makes the decisions, writes them down and uses the result.

If you have an AI-built app that works but worries you, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can review it and give it the architecture it is missing.
