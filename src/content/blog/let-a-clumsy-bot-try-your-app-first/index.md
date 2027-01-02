---
title: "When You Are Too Good at Your Own App: Letting a Clumsy Bot Try It First"
subtitle: "One dial for skill, one for difficulty, and a table that shows the problem."
description: "A test bot that plays perfectly finds little. Give it slow hands and typos, run it a thousand times, and see where real people will fail. Python included."
date: 2026-12-23
topics: [testing]
---

Your website sends a login code by email. The code is valid for 30 seconds, because that is safer. You try it, and it works. You have the mail open on a second screen, and you type fast.

Your customer opens the mail on a phone, scrolls past two others, and types with one thumb. They get "code expired", three times in a row.

You can't test as somebody slower than you are. A bot can. This article shows how to build a test bot with bad hands, and how to read what it finds.

## The options

**Option A: Try it yourself.** You find what is broken. You don't find what is hard, because you have done it a hundred times.

**Option B: Ask real people.** Nothing replaces that. You get a few tries per person, though, and nobody wants to log in a thousand times.

**Option C: Give a bot a skill level.** It tries every setting, as a beginner and as an expert, in seconds. You then ask real people about the settings that look suspicious.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), has dozens of minigames, and each one can be easy or hard. Nobody can play all of them at every level after each change.

So the game has a computer player with one dial for skill. At 10, it plays as well as it can. Lower on the dial, it does everything later, aims a bit off, and sometimes lets go by mistake. At 0 it is a quarter of a second late, which is about how fast an average person reacts.

[The first full run](https://github.com/Deovandski/Sinoi-the-fisherman/pull/339) was 918 fights in 39 seconds. Each square shows how many out of three the computer won:

![A table of minigames in the game's debug menu. Each has nine squares, for three levels of difficulty and three levels of skill, in green, gold or red. Most rows go from red to green as the skill grows. Wave Ride, Scale Colours and Ice Jig are red everywhere](./stress-test.png)

Three rows of fishing games are red from left to right. Even the best player couldn't win those, at any difficulty. They filled their progress bar too slowly for the game's time limit, and that limit had been added *after* those minigames were made. Each of the two was fine alone. [The fix](https://github.com/Deovandski/Sinoi-the-fisherman/pull/474) was mostly a few numbers.

## Building it

This is the login code from the beginning. It needs only Python.

### Step 1: Describe a person, with a dial

Save this as `code_bot.py`:

```python
import random, sys, zlib

RULES = {                       # seconds until the code expires, tries allowed
    "strict":  (30, 1),
    "normal":  (60, 3),
    "relaxed": (300, 5),
}
SKILLS = (0, 5, 10)             # 0 = slow and clumsy, 10 = quick and careful
DIGITS = 6

def one_person(skill, expires, tries, dice):
    """Plays one person who waits for a code by email and types it in."""
    clumsy = 1 - skill / 10
    clock = 8 + dice.uniform(0, 45) * (0.2 + clumsy)        # opening the mail
    for _ in range(tries):
        clock += DIGITS * (0.4 + 1.2 * clumsy)              # typing
        typo = any(dice.random() < 0.08 * clumsy for _ in range(DIGITS))
        if clock > expires:
            return False
        if not typo:
            return True
        clock += 3 + 5 * clumsy                             # noticing the mistake
    return False

def success(rule, skill, people=1000):
    dice = random.Random(zlib.crc32(f"{rule}/{skill}".encode()))
    return sum(one_person(skill, *RULES[rule], dice) for _ in range(people)) / people
```

`clumsy` goes from 0 to 1, and everything scales with it: how long the mail takes, how fast the person types, how often they hit the wrong key, and how long it takes them to notice. One dial for all of it is simpler to read than four, and people tend to be slow and unsure at the same time.

The dice have a fixed start for each rule and skill, so the same run gives the same result tomorrow.

### Step 2: Try everybody with everything

```python
print(f"{'rule':<9}" + "".join(f"skill {skill:<5}" for skill in SKILLS))
wrong = []
for rule in RULES:
    scores = [success(rule, skill) for skill in SKILLS]
    print(f"{rule:<9}" + "".join(f"{score:<11.0%}" for score in scores))
    if scores != sorted(scores):
        wrong.append(rule)
if wrong:
    sys.exit(f"More skill does worse here: {', '.join(wrong)}. Check the bot first.")
```

Run it with `python code_bot.py`:

```text
rule     skill 0    skill 5    skill 10   
strict   14%        40%        100%       
normal   57%        98%        100%       
relaxed  100%       100%       100%       
```

Read it from right to left. The last column is you, testing at your desk, and it says that everything is fine. The first column is a customer in a hurry with a small phone. Under the strict rule, 86 of 100 of them can't log in.

### Step 3: Check the bot too

A bot is code, and it can be wrong. There is one thing that must always be true: **more skill never does worse.** If it does, either the bot or the rule has a mistake. That is the last part of the script, and it is the only thing that makes it fail.

In my game this is what runs [on every change](https://github.com/Deovandski/Sinoi-the-fisherman/pull/339). The build stops when a better player catches less. It doesn't stop because a game is too hard. Whether something is too hard is a decision, and a test shouldn't make it for you.

The same idea helped in a later round, where the best computer player won one minigame less often than the average one did. [The bot was the problem](https://github.com/Deovandski/Sinoi-the-fisherman/issues/935): it threw the harpoon as soon as it could, and hit only the edge of the fish.

### Step 4: Make the bot more like a person where it matters

At first, my computer player was late by the same amount in everything. For a surprise, that is right. For a beat in the music it isn't, because people hear the beat coming and play ahead. Some rhythm games looked impossible for an average player, and they weren't. [Now it plays ahead](https://github.com/Deovandski/Sinoi-the-fisherman/pull/944) in games where a person would.

Start simple, and only improve the bot when its table disagrees with what you see real people do.

## Where else this helps

- **A quiz or a course:** how many beginners pass, and how many experts fail?
- **A form that logs people out after ten minutes:** can a slow typist finish it?
- **A checkout with a countdown:** who runs out of time?
- **A price or discount rule:** what do careless, average and clever customers end up paying?

## What this can't do

- **It doesn't know what is fun, or what is annoying.** A bot is never bored.
- **Its numbers are guesses.** The 8% typos in this example are made up. Watch a few people, and put in what you see.
- **It isn't a test of accessibility.** Somebody with a screen reader or a tremor isn't a "skill 0" version of you. Ask people who know.
- **A green table isn't the end.** It tells you which settings are worth a real person's time. [Ten minutes next to one person](../watch-one-person-use-your-app/) come after it.

## Final Thoughts

You are the best user that your app will ever have, and that makes you a bad tester. Build one with slow hands, let it fail a thousand times tonight, and fix the first column.

If your customers fail at something that works fine for you, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you see it from their side.
