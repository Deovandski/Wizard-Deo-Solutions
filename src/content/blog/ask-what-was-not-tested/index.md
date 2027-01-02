---
title: "When Your AI Says \"All Tests Pass\": Asking What It Didn't Check"
subtitle: "The most useful line in a summary is the one about what is missing."
description: "Have your AI agent end every change with what it didn't test, then collect those lines from GitHub into one list. Includes the rule and a short script."
date: 2026-12-23
topics: [prompt-engineering, testing, rules]
---

An AI agent changes the checkout on your website and reports: "Done. All tests pass." You publish it. On an iPhone, the Pay button is behind the keyboard.

The report was true. The tests passed. They ran on a server without a screen, and nobody has an iPhone in there.

An agent knows what it couldn't try. It usually won't bring it up unless you ask. This article shows how to get that line in every summary, and how to collect the lines so that they don't get lost.

## The options

**Option A: Trust the green check mark.** It tells you that what was tested works. It says nothing about the rest.

**Option B: Test everything by hand, every time.** It's safe, and nobody keeps it up after the second week.

**Option C: Ask for the gaps.** The agent lists what it didn't check. You spend your ten minutes there, and nowhere else.

## Where this comes from

The pull requests of my open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), have lines like these:

- "Nobody has tried it on a real controller, a Steam Deck or a phone yet." ([#1054](https://github.com/Deovandski/Sinoi-the-fisherman/pull/1054), after a long list of passing tests)
- "**Not checked:** no native speaker has read these." ([#1042](https://github.com/Deovandski/Sinoi-the-fisherman/pull/1042), a batch of translations)
- "The CPU never jerks the rod, so it can't tell us whether the strain is fair on a phone. That's the thing to feel for here." ([#1034](https://github.com/Deovandski/Sinoi-the-fisherman/pull/1034), a new minigame)

The first one paid off within hours. I played it that evening with a real controller, and after catching a fish, [the buttons "Keep" and "Throw back" didn't answer](https://github.com/Deovandski/Sinoi-the-fisherman/issues/1056). There was a test for that card, and it passed. In the test, the card was on an empty screen. In the game, there was a finished minigame behind it, still listening to the controller.

The third one is the best of them. It says what wasn't tested, why the test can't see it, and what I should pay attention to when I play. That is one line, and it tells me how to spend my time.

## Building it

### Step 1: Ask for it in the rules

```markdown
## End of every change
End the summary with two lists:
- **Checked:** what you ran, on what, and the result.
- **Not checked:** what you couldn't or didn't try, and what I should look at.
"Not checked" is never empty. If you think that it is, say which device,
language, browser or size you did not use.
Don't write "should work". Write "not tested on …".
```

The rule about the empty list looks strict. There is always something, and an agent that has to fill in the line will think about it.

### Step 2: Put it where the change is

If you use GitHub, add the two headings to `.github/pull_request_template.md`, so that people see them too:

```markdown
## Checked

## Not checked
```

A chat message is gone tomorrow. In a pull request, the note stays next to the change that it is about.

### Step 3: Collect the open ones

One line in one pull request is easy to read. After fifty of them, you want one list. This script reads merged pull requests and prints every sentence that admits a gap. Save it as `untested.py`:

```python
import json, re, sys

WORDS = re.compile(
    r"[^.\n|]*\b(?:not (?:tested|tried|checked|played)|nobody has"
    r"|(?:can.t|couldn.t) (?:test|try|run|reproduce))\b[^.\n|]*", re.I)

pulls = json.load(sys.stdin)
for pull in sorted(pulls, key=lambda p: p["number"]):
    if not pull.get("merged_at"):
        continue
    for line in WORDS.findall(pull["body"] or ""):
        print(f"#{pull['number']}  {line.strip(' -*')}")
```

You need the [GitHub command line](https://cli.github.com/) for this. Run it with your own repository's name. This is mine, with the last 100 closed pull requests:

```bash
gh api "repos/Deovandski/Sinoi-the-fisherman/pulls?state=closed&per_page=100" | python untested.py
```

```text
#916  Not tested on a phone**: there's no device here
#1013  py --check` couldn't run here (no fontTools); no string changed
#1039  I couldn't run Godot here, so CI runs the tests
#1042  Not checked:** no native speaker has read these
#1044  I couldn't run Godot here, so CI is the first run of the tests
#1050  Not checked:** no native speaker has read these
#1052  Not played by hand or on a real device
#1054  Nobody has tried it on a real controller, a Steam Deck or a phone yet
#1055  Nobody has tried it on a real phone yet
```

The output isn't pretty, because it cuts sentences at every period. It is still a test plan. Three of the last four lines say the same thing: take a real phone and a real controller, and play for an hour. One session covers three changes.

### Step 4: Close the gap in the same place

When you have tried it, write a comment on the pull request: what you used, and what you saw. "Tried on a Pixel, works" is enough. The next time that somebody asks whether it was ever tested on a phone, there is an answer with a date.

## Good and bad versions

| The agent writes | Better |
|---|---|
| "Should work on mobile" | "Not tested on a phone. I looked at it in a 390 px wide window" |
| "Fully tested" | "The 12 tests for the cart ran. None of them opens the payment page" |
| "Translated into 14 languages" | "No native speaker has read these" |
| "Performance improved" | "Measured on my machine only: 80 ms before, 24 ms after" |

The right column is longer, and you can plan with it.

## What this can't do

- **It doesn't find what the agent doesn't know about.** If it never heard of an old browser that your customers use, it can't list it. Put your customers' devices in the rules file.
- **An admitted gap is still a gap.** The list has a value only if somebody works through it. Before a release, read it from top to bottom.
- **The script looks for words.** A gap that is described in another way is missed. Fixed headings make this more reliable, because you can then read everything under "Not checked".
- **A test that ran may have checked nothing.** That is a different gap, and the agent doesn't know about it either. [How to find tests that test nothing](../find-tests-that-test-nothing/) is about that one.

## Final Thoughts

"All tests pass" and "it works" are different sentences, and the distance between them is what you need to know before you publish. An agent will tell you, in one line, if the rules ask for it. Add the rule today, and read that line first.

If you want a second pair of eyes on what your AI hasn't checked, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can go through it with you before your customers do.
