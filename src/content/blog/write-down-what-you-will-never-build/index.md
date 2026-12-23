---
title: "When Every Good Idea Comes Back: Writing Down What You Will Never Build"
subtitle: "A short list of things you said no to, and why."
description: "Keep a list of what your product will never do, with the reason in your own words, so that neither your team nor your AI agent suggests it again next month."
date: 2026-12-23
topics: [prompt-engineering, rules]
---

You ask an AI agent for ideas to bring customers back to your app. It suggests points, daily rewards, streaks and a notification every evening. You say no, because you hate apps that do that. Next month you start a new session and ask again. Points, daily rewards, streaks, and a notification every evening.

The agent isn't ignoring you. Nobody told this session what the last one heard. And since most apps do have those features, they are the first thing that comes to its mind.

Most projects have a list of what they will build. This article is about the other list, which is shorter and saves more time.

## The options

**Option A: Say no each time.** It costs a minute per idea, and it depends on you being there. If you are tired, the idea gets in.

**Option B: Write a mission statement.** "We respect our customers' time." Everybody agrees with it, and it stops nothing, because a daily reward can be described as respectful too.

**Option C: Write down the things themselves.** "No streaks. Reason: they punish people for having a life." A person or an AI can check an idea against that.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), had one rule from its first day: active play only. Nothing happens while the game is closed, nothing refills with time, and nothing is for sale.

Later I had an agent research what keeps players coming back to games like it. It returned with a long list, and I went through it idea by idea. Nine were approved. The others went into [a table](https://github.com/Deovandski/Sinoi-the-fisherman/blob/main/docs/white-paper/research/2026-12-13-engagement-mechanics.md) with my answers, word for word:

| Idea | Why not |
|---|---|
| Yearly chapters | "Too much scope for this game" |
| Grades for each fight | "Too many games does that, it's cliche" |
| A daily challenge with leaderboards | "It's cliche" |
| A welcome-back recap | "the game already does tell that plainly" |

Below the table is a second list, of patterns to avoid: timers that run in real time, login rewards and streaks, content that is gone if you miss it, lottery-style spending, padding, treadmills, social obligation, and nagging notifications.

The two lists do different work. The first one is about ideas that are fine in other games and not in this one. The second one is about things that I don't want to do to a player at all.

## Building it

### Step 1: Collect what you already said no to

You have a list already. It is in your chats, your emails and your head. Ask an agent to gather it:

```text
Go through our tickets, notes and the chat history I'm giving you. List every
idea that I turned down.
For each: the idea in one line, when, and my reason in my own words.
If I gave no reason, write "no reason given". Don't invent one.
```

The last line matters. In my table there is a row that says "no reason recorded", and [the pull request](https://github.com/Deovandski/Sinoi-the-fisherman/pull/810) asks me for it: "What was it?" That is better than a reason that sounds like me.

### Step 2: Split it in two

```markdown
# What we don't build

## Never
Things we don't do to our customers. Changing one is a decision about who we are.
- **No streaks or daily rewards.** They punish people for taking a day off.
- **No account needed to buy.** People come for a haircut, not for a password.
- **No customer data sold or shared.** Not to partners either.

## Not here
Fine ideas that don't fit this product. Bring one back if its reason is gone.
- **Loyalty points** (2026-11): "we have 200 customers, I know them all".
- **A chat on every page** (2026-12): nobody has time to answer it.
```

"Not here" has a way out. If you have 5,000 customers in two years, the reason for the first line is gone, and the idea may come back. "Never" has no such door.

### Step 3: Put it where the AI looks

A document that no session reads won't stop anything. Add two lines to your rules file:

```markdown
- Before you suggest a feature, read `docs/what-we-dont-build.md`.
- If an idea is on it, don't suggest it. If its reason no longer holds, say
  which reason and why.
```

The second line keeps the list honest. You want to hear about it when the world has changed.

### Step 4: Let a build check hold the "never" list

Some of these can be checked by a machine. "No advertising" means that no advertising library may show up in your packages. "No data shared" means no address of another company in your code. [Backing rules with build checks](../back-your-ai-rules-with-build-checks/) shows how to do that.

### Step 5: Use it from the other side

The list isn't only for defense. My research also looked at free fishing games in the app stores, and at what their players complain about. The top answers were advertising, paying to win, and no way to play offline. For a game that does none of that, the "never" list doubles as the description of the product: free, offline, no ads, and nothing to buy.

Look at your own list. If your competitors' customers complain about something that you refuse to do, put it on your front page.

## What this can't do

- **It doesn't tell you what to build.** Ten times "no" is not a plan.
- **A long list turns into a wall.** If "Never" has more than about ten lines, some of them are taste. Move those to the second part.
- **It won't survive you ignoring it.** If you add a streak "only for December", remove the line. A rule that is broken once and still stands makes people doubt all of the others.

## Final Thoughts

Saying no is the cheapest decision there is, if you only have to make it once. Write it down with its reason, put it where your AI reads it, and spend your next meeting on the ideas that are new.

If you are planning a product and want help deciding what to leave out, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) is happy to say no with you.
