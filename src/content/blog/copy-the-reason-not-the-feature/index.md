---
title: "When You Want It \"Like That Other App\": Copying the Reason, Not the Feature"
subtitle: "What it does, what it solves, and what you take."
description: "\"Make it like that app\" gets you a copy of the surface. How to have an AI agent find out what a feature solves, then build your own answer and credit the idea."
date: 2026-12-23
topics: [prompt-engineering]
---

You love how your bank's app shows your spending, and you tell an AI agent: "make our order page like that". You get rounded cards and a colored ring. Your customers wanted to know when their package arrives, and the ring doesn't say.

The bank has the ring because its customers ask "where did my money go?". Yours ask something else. You copied the answer to a question that nobody asked you.

Taking ideas from products that you like is a good habit. This article shows how to take the part that is worth having.

## The options

**Option A: "Make it like that."** The agent copies what it can see. You get a familiar look, and sometimes a problem with somebody's design rights.

**Option B: Invent everything yourself.** You repeat mistakes that others made and fixed years ago.

**Option C: Find out what the feature solves, then solve that.** What you build may look nothing like the original.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), borrows from many games, and it keeps [a chapter](https://github.com/Deovandski/Sinoi-the-fisherman/blob/main/docs/white-paper/12-inspired-by.md) that names them. The rule at the top is one sentence: "we take mechanics and feelings only, never names, characters or assets."

**A setting that holds a button for you.** Dave the Diver has "Automate button tapping". Players complained about fights in which you hammer one button, and the setting turns the hammering into holding. My game has no such fights. It has minigames where you rub back and forth, or follow a target for a long time. The reason is the same: some hands can't do that for long. So [ours is called "Hold to play"](https://github.com/Deovandski/Sinoi-the-fisherman/pull/549). A finger that stays down rubs by itself, or glides toward the target. The agent measured one of them with a finger held still. Without the setting, the progress bar falls. With it, it fills.

**A shop with two bags.** In DREDGE, you sell fish from the same grid that you carry them in. When I asked for a new market, [the proposal](https://github.com/Deovandski/Sinoi-the-fisherman/issues/245) didn't stop at the look. It said why the grid is worth having: "the backpack's room becomes part of shopping". A new fishing rod takes up space, and at the counter you can see whether it fits. That was the part to take.

## Building it

### Step 1: Ask for the reason first

```text
I like how <product> does <feature>. Before you design anything, answer:
1. What does it do, step by step? Link to where you read or saw it.
2. What did people do or complain about before it existed?
3. What problem does it solve for them?
4. Do our users have that problem? How do we know?
5. If yes, give me two ways to solve it here. One may look like theirs, and one
   must not.
```

Question 2 is the shortcut. Release notes and reviews often say it plainly: "players complained, so we added". A feature that was added after complaints solves a real problem.

Question 4 can end the whole thing, and that is a good outcome.

### Step 2: Write the three columns

| They do | It solves | We take |
|---|---|---|
| The bank shows a ring with this month's spending | "Where did my money go?" | Nothing. Nobody asks us that |
| The pizza shop shows a bar with five steps | "Is somebody working on it?" | One line at the top: where the order is right now |
| The airline sends a message only when something changes | "Do I have to keep checking?" | An email when the date moves, and no other emails |

The third column is short, and it is what you hand to the agent. "One line at the top: where the order is right now" can be built today. "Like the pizza app" can't.

### Step 3: Keep out what isn't yours

An idea for how something works is free to use in most cases. The pictures, the words, the name and the exact look are somebody's work. Put this in your rules file:

```markdown
- We take how things work, and never names, texts, pictures or sounds from
  other products.
- Don't open their code or copy their styles. Work from our own description.
```

When something is close enough to make you wonder, ask a lawyer and not an AI.

### Step 4: Write down where it came from

```markdown
| Source | What we took | Where |
|---|---|---|
| Pizza shop's order page | One line that says where the order is | `/orders/` |
```

It is polite, and it is practical. When you want to improve the feature later, you know where to look at how they have changed theirs. My game's list also has [a section](https://github.com/Deovandski/Sinoi-the-fisherman/blob/main/docs/white-paper/12-inspired-by.md#what-we-chose-not-to-be) for the products that showed us what to avoid. [That list](../write-down-what-you-will-never-build/) deserves its own article.

### Step 5: Test the reason, not the likeness

You are done when the problem is gone. Whether it looks like the original doesn't matter. For the order page, count the emails that ask "where is my package?". If they stop, you copied the right thing.

## What this can't do

- **You can't always know the reason.** From the outside, you see the feature and not the meeting. Write "our guess" when it is one.
- **Popular isn't the same as good.** A feature may be everywhere because everybody copied everybody. Cookie banners are common too.
- **Some things are worth copying exactly.** People expect the shopping cart at the top right. Don't be original there.

## Final Thoughts

The next time you say "like that app", add "because". If you can finish the sentence, you have found what to build. If you can't, you like how it looks, and that is worth knowing before you pay for it.

If there is a product that you wish yours was more like, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find out which part of it you need.
