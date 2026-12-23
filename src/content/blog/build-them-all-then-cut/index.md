---
title: "When You Can't Decide Between Ideas: Building Them All, Then Cutting"
subtitle: "Cheap prototypes, one test page, and a reason for every cut."
description: "When building costs hours instead of weeks, try every idea and cut the ones that don't work. How 24 minigame ideas became 12, and how to do it safely."
date: 2026-12-23
topics: [ai, vibe-coding]
---

You have six ideas for how customers could pick a delivery time. You meet, you discuss them, and you pick two. They are the two that were described best. The other four go into a document, and nobody opens it again.

That made sense when building one took two weeks. With an AI agent, a rough version takes an afternoon or less. You can try all six and decide with your own hands.

This article shows how to do that without filling your product with half-finished ideas.

## The options

**Option A: Pick on paper.** It is fast. You judge descriptions, and some ideas are easier to describe than to use.

**Option B: Build the best one well.** You find out late whether it was the best one, and by then you have paid for the polish.

**Option C: Build all of them roughly, on a page that customers can't see. Try them, and delete most.** You pay a little for each, and the choice is easy, because you have used them.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), is made of small fishing minigames. I asked an agent to study other mobile games and to propose at least 15 new ones. It came back with 24, and asked which five to eight it should build first. [My answer](https://github.com/Deovandski/Sinoi-the-fisherman/issues/168):

> Add all of it! Nothing better than playing it live! There's a reason we're doing pre-production

All 24 were playable the same day, less than two hours after the research had started. They were rough, and only on a test screen. Then came the notes from playing them, and this is where the 24 ended up:

| What happened | How many | Why, in my words from the log |
|---|---|---|
| Still fishing games today | 12 | |
| Moved to other parts of the game | 8 | [No fish did anything in them](../sort-features-with-one-question/) |
| Cut | 4 | "It seemed boring. Too much waiting around to take action"<br>"Net sweep has most of it and it's more fun"<br>"the sifting processes and what to keep is not easily noticeable"<br>"more frustrating than fun" |

Nobody would have found those four on paper. Each of them had a good description, and two were based on games that I had made for my own website. "Too much waiting around" isn't something that a description admits.

## Building it

### Step 1: Agree on the box before the ideas

Prototypes are only comparable if they follow the same rules. Before the 24 were proposed, the document set them: one box on the screen, at most two fingers, one common progress bar, and difficulty from 0 to 10. For delivery times, it could be this:

```markdown
## Every prototype
- Uses the same example data: 30 orders, 3 of them impossible to deliver.
- Fits on a phone, and works with a thumb.
- Ends with the same result: a date and a two-hour window.
- Has a "Demo" button that plays it once by itself.
```

The Demo button was worth a lot. You see in ten seconds how something is meant to work, before you decide that it doesn't.

### Step 2: Put them on one page that customers can't reach

```text
Build all six as rough prototypes on one page, /lab/, with a list to switch
between them.
- Leave the page out of the menu, the sitemap and search engines.
- No polish: system colors, no animation, no translations.
- Each one in its own file. Nothing in the real product may use them.
- Work in batches of two or three, and tell me after each batch.
```

"Each one in its own file" is the most important line. It makes deleting easy, and you are going to delete most of them.

### Step 3: Use every one, and write one line about it

Do it on the device that your customers use. After each prototype, write one of three words and a reason:

```text
calendar      cut     needs 5 taps for something I do every week
slots list    keep    knew what to do at once
map           cut     looks great, tells me nothing about time
chat          cut     same as the list, slower
"asap" button keep    this is what I'd press every time
slider        change  good on the phone, hopeless with a mouse
```

"Same as the list, slower" is a good reason to cut something that works. Two features that do the same thing cost you twice.

### Step 4: Combine the leftovers

The best part of a prototype often outlives it. One of my minigames existed in a tap version and a hold version. The tap version went away, and the hold version was changed into following a wave. In the example above, the winner is probably the list with the "asap" button on top, and nobody proposed that.

### Step 5: Delete, and log the reason

Remove the files of what you cut. Git still has them, and a prototype that stays "just in case" will be found and used by somebody. Then write down each cut and why, in [an ideas log](../keep-an-ideas-log-your-ai-agents-can-read/). My log says for each of the four who cut it, when, and in which words.

## What it costs

It isn't free, even when the building is cheap:

- **Your time is now the slow part.** Somebody has to try 24 things. The agent can't tell you what is boring.
- **Rough things look finished.** A prototype with your logo on it creates hopes. Leave the logo off.
- **It works for things you can feel.** A screen, a game or a flow can be tried in minutes. Whether customers will pay for something can't be found out this way, however many versions you build.
- **Don't do it with anything that touches real data.** Payments, customer records and emails belong in a plan, not in a lab.

## Final Thoughts

When building was expensive, choosing early was wise. Now a wrong idea costs you an afternoon, and an idea that you never tried may cost you more. Build them roughly, use them all, and be quick with the scissors.

If you have more ideas than time, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you get them on a screen and find the ones worth finishing.
