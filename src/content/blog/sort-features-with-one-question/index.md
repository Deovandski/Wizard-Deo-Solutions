---
title: "When Your Product Has Too Many Features: Sorting Them with One Question"
subtitle: "Find the sentence that your product has to pass."
description: "One question can sort a crowded product. How \"does a fish do anything in it?\" moved ten minigames out of a fishing game, and how to find yours."
date: 2026-12-23
topics: [ai, vibe-coding]
---

Your booking app started with a calendar. Now it also has invoices, a chat, a newsletter tool and a page with statistics. Each one was a good idea on its own day. New customers open the app and ask what it is for.

You could vote on what to remove. Everybody has a favorite, so the vote ends with everything still in place.

This article shows another way: find one question that says what belongs in the center of your product, and let the features answer it. The ones that fail don't have to die. They only have to move.

## The options

**Option A: Look at the usage numbers.** They tell you what people use now. A feature that is hard to find looks unloved.

**Option B: Keep everything and tidy the menu.** It helps for a while. The menu isn't the problem.

**Option C: Ask one question about each feature.** It takes an hour, and the discussion is about the question instead of somebody's favorite.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), collected minigames quickly, because [I had all of them built](../build-them-all-then-cut/). The game also has parts on land, such as running from bandits. Those felt like "fishing with a new name", because they used the same minigames.

The rule that sorted them is [one sentence](https://github.com/Deovandski/Sinoi-the-fisherman/issues/733):

> a game belongs on the line when the player feels a live fish (a pull to resist, a bite to time, a direction to read).

If the challenge is about anything else, such as the main character's body, his tools or other people, the game belongs on land.

Seven minigames failed that test and moved. One was a rhythm game with a drum, and no fish was involved. It now runs the part where you braid a rope. Nine days later, a second look with the shorter question "does a fish do anything in it?" [moved three more](https://github.com/Deovandski/Sinoi-the-fisherman/pull/1037). In one of them, the player sorts by color. That is a fine game about sorting fish scales, and a strange one about catching a fish.

None of the ten was thrown away. They moved to a place where they make sense.

## Building it

### Step 1: Find the sentence

Good questions have three things in common. They can be answered with yes or no, they are about the person who uses the product, and some of your features fail them.

| Product | Weak question | Better question |
|---|---|---|
| Booking app | "Is it useful?" | "Does it help somebody get a time slot?" |
| Recipe site | "Do people like it?" | "Does it get dinner on the table tonight?" |
| Company intranet | "Is it about us?" | "Would somebody look for this on a Tuesday morning?" |

"Is it useful?" sorts nothing, because everything is useful to somebody. If all of your features pass, sharpen the question.

An AI agent can help you find it. Ask from both ends:

```text
Here is a list of everything our product does.
1. Which 3 features would a customer describe if a friend asked what it is?
2. What do those 3 have in common that the others don't?
3. Write 3 yes/no questions that those 3 pass and that at least a third of the
   others fail.
Don't tell me what to remove.
```

### Step 2: Answer it for every feature, with a reason

Make a table, and have the reason written down before anybody argues:

| Feature | Helps somebody get a time slot? | Because |
|---|---|---|
| Calendar | Yes | It is the time slot |
| Reminder emails | Yes | People move the booking instead of missing it |
| Waiting list | Yes | A cancelled slot finds a new customer |
| Invoices | No | They come after |
| Newsletter | No | It is about us |

### Step 3: Move first, delete last

A "no" means that it isn't part of the center. There are four places to go:

1. **Another part of the product,** where a different question applies. Invoices fit under "After the visit".
2. **Behind another feature.** Statistics can be a link in the settings.
3. **Another product that does it better.** Send people to a newsletter service.
4. **Out.** This is for features that have no home in any part.

In my game, land got its own sentence too, so "no" always had somewhere to go. That made it easy to say.

### Step 4: Fill the hole that you made

When seven minigames left, the fish that had used them needed something else. First they borrowed other games that were already there. Then new ones were built, and this time the question was asked *before* building. One of them is about giving line when the fish leaps. Another is about a lure that you twitch in front of a fish that is losing interest. In both, a fish does something, and the player answers.

That is the best effect of a good question. It doesn't only sort what you have. It tells you what to make next.

### Step 5: Put it in the rules

```markdown
- A feature belongs on the main screen only if it helps somebody get a time
  slot. If it doesn't, say so, and propose where it goes instead.
```

## Exceptions

One minigame in my game fails the question, and it stays. You tie a knot, and no fish does anything. The log has my reason: "Keep it as a fight section as it fun".

You can do that. Write down that it is an exception and who made it. One exception is a decision. Five of them mean that the question is wrong.

## What this can't do

- **It doesn't measure quality.** A feature can pass the question and still be bad.
- **It isn't for every page.** Legal texts, settings and help fail most questions, and you need them.
- **It gets old.** If your business changes, ask again. The calendar may not be the center in three years.

## Final Thoughts

A crowded product rarely has bad features. It has good ones that answer different questions on the same screen. Find yours, ask it about everything, and give the rest a better home.

If you can't say in one sentence what your software is for, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find the sentence, and then the software usually gets smaller.
