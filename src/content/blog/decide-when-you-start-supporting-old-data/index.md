---
title: "When Test Data Outlives the Test: Deciding When to Support Old Versions"
subtitle: "Until that day, start fresh and say so. After it, never again."
description: "Supporting every old file from day one is slow, and never supporting them loses customers. Pick the day, write it down, and handle five cases. Python included."
date: 2026-12-23
topics: [ai, vibe-coding]
---

You are building an app for your five best customers to try. In week two, the address becomes three fields instead of one. The customers already have data, so somebody writes code that turns the old kind into the new kind. In week three, it changes again.

By week eight, half of your time goes into keeping test data alive that nobody will need. Or you stop caring, and one morning the app opens an old file, misunderstands it, and shows a customer with no name and a negative balance.

This article shows a third way: decide on which day you begin to support old data, and make the time before it honest.

## The options

**Option A: Support everything from the first day.** Nobody loses anything. Every experiment costs you twice, so you experiment less.

**Option B: Load what still fits.** It feels friendly. You get data that is half old and half new, and bugs that nobody can explain.

**Option C: Set a line.** Before it, an old file means a fresh start, with a clear message. After it, every file is supported, always. Everybody knows which side they're on.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), started with something close to option B. An older save kept whatever still fit. On December 11, I changed that:

> Anyone that has an older version has to start a fresh game. We're still a ways from 1.0. Keep it that way until we hit 1.0 then that's when we have to implement save versioning.

A day later, I moved the line. It is now [the game's "Official Alpha"](https://github.com/Deovandski/Sinoi-the-fisherman/issues/694), when all of the features are stable. What matters is that there is a line, and that one person decides when it's reached.

The format had number 53 [on that December 11](https://github.com/Deovandski/Sinoi-the-fisherman/pull/515). On December 22, it was 102. That's how much a game can still change at this stage, and none of it needed code for old files.

## The number that must only go up

I had asked to reset the save system "back to a new version", and that sounds like version 1. The agent chose 53 and explained why:

> a reset to version 1 would make anyone's version-52 save look *newer* than the game, and the game would say "Update the game first" instead of starting fresh.

A version number has one job, which is to say what is older. Once it goes backwards, it can't do that anymore. Even when you throw everything away, count up.

## Building it

### Step 1: Five cases

When a program opens a file, there are five possibilities: there is none, it's the right version, it's older, it's newer, or it's damaged. Save this as `load.py`:

```python
import json, os

VERSION = 7              # goes up by one with every change to the format
SUPPORTED_FROM = None    # set this on the day you promise to keep people's data

def load(path):
    """Returns (data, message for the user)."""
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        version = int(data["version"])
    except FileNotFoundError:
        return new(), None
    except (ValueError, KeyError, TypeError):
        keep_aside(path, "damaged")
        return new(), "Your file could not be read. We kept a copy and started a new one."
    if version > VERSION:
        return None, "This file is from a newer version. Please update the app first."
    if version < VERSION:
        if SUPPORTED_FROM and version >= SUPPORTED_FROM:
            return migrate(data), None
        keep_aside(path, "older")
        return new(), ("This version can't open files from older test versions, "
                       "so you start with a new one. Your old file is kept.")
    return data, None

def new():
    return {"version": VERSION, "customers": []}

def keep_aside(path, why):
    os.replace(path, f"{path}.{why}")

STEPS = {}               # {7: a function that turns version 7 into version 8, ...}

def migrate(data):
    while data["version"] < VERSION:
        data = STEPS[data["version"]](data)
        data["version"] += 1
    return data
```

Nothing is ever deleted. An old or damaged file gets another name and stays where it is. If somebody has put three evenings of work into it, you can still help them by hand.

A newer file is left alone. The program doesn't start fresh in that case, because then it would save over something that it doesn't understand.

### Step 2: Try all of them

Save this next to it, as `try_load.py`:

```python
import json, os, tempfile
import load

def case(name, text):
    with tempfile.TemporaryDirectory() as folder:
        path = os.path.join(folder, "data.json")
        if text is not None:
            with open(path, "w") as f:
                f.write(text)
        data, message = load.load(path)
        what = "stops" if data is None else f"{len(data['customers'])} customers"
        print(f"{name:<14}{what:<14}{sorted(os.listdir(folder))}")
        return message

def saved(version):
    return json.dumps({"version": version, "customers": ["Ana", "Ben"]})

case("no file", None)
case("same version", saved(7))
case("older", saved(6))
case("newer", saved(8))
case("damaged", saved(7)[:20])

# The day after the promise: version 8, and version 7 has to open.
load.VERSION, load.SUPPORTED_FROM = 8, 7
load.STEPS[7] = lambda d: {**d, "customers": [{"name": c} for c in d["customers"]]}
case("7 opens in 8", saved(7))
case("6 in 8", saved(6))
```

```text
no file       0 customers   []
same version  2 customers   ['data.json']
older         0 customers   ['data.json.older']
newer         stops         ['data.json']
damaged       0 customers   ['data.json.damaged']
7 opens in 8  2 customers   ['data.json']
6 in 8        0 customers   ['data.json.older']
```

The last two lines are the day after the promise. The format is now version 8. A file from version 7 opens, and both customers are there. Version 6 is from before the line, so it still starts fresh.

### Step 3: Tell people before they start, and again when it happens

"Your data might be lost" in a long email isn't enough. Say it in the app, on the screen where people begin: "This is a test version. After some updates, you will start with an empty list."

When it does happen, show the message from `load()` once. A list that is empty without a word looks like a bug, and people will report it as one.

### Step 4: Write the rule for your agent

Without a rule, an agent will be polite. It adds code for old files each time, because losing data sounds bad. Tell it what you decided, and what would change it:

```markdown
## Data format
- Every change to the format raises VERSION by one. It never goes down.
- Until I say "we support data from here on": no code for older versions.
  Older files are kept aside, and the user starts fresh, with a message.
- I name that day. When I do, set SUPPORTED_FROM, and from then on every change
  comes with a step in STEPS and a test with a real file from the version before.
```

## How to choose the day

You reach it when one of these is true:

- Somebody pays for it.
- Somebody would be upset for more than a minute.
- The format hasn't changed in a month.

On the day before, go through the format once more. Remove what isn't used, and fix the names that you never liked. It's the last time that this is free.

## What this can't do

- **It isn't for real customer data.** If people already rely on your app, the line is behind you.
- **It isn't an excuse in the law.** Invoices and personal data have rules of their own, test version or not.
- **Testers do get tired of it.** A fresh start each week costs you goodwill, so put several changes into one update.

## Final Thoughts

Both extremes cost you something, and most projects drift from one to the other without noticing. Choose the day, write it down, and be open about it. People accept a fresh start quite well if they were told.

If you are not sure whether your old data will survive the next update, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find out before your customers do.
