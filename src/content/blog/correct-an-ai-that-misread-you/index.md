---
title: "When the AI Did What You Said and Not What You Meant: Correcting It in One Message"
subtitle: "Point at an exact version, quote the words, and name what must stay."
description: "How to correct an AI agent that misread you: name the exact version, quote the sentence, and say what must stay. With a rule that catches misreadings early."
date: 2026-12-23
topics: [prompt-engineering]
---

You ask an AI agent to use last month's price list on the website. It does the work and says that it's done. The prices are wrong. You write "still wrong, use the old ones", and it changes them to different wrong prices.

It isn't being stubborn. "The old ones" can mean four different things, and it picked another one of the four.

A second try with the same words fails as often as the first. This article shows how to write the message that ends it, and how to make the agent show its reading before it builds on it.

## The options

**Option A: Say it again, louder.** It feels natural. The agent gets no new information, so it guesses again.

**Option B: Start over in a new chat.** This helps when a long conversation is full of wrong turns. The words that were misread will be misread again.

**Option C: Find the words that had two meanings, and replace them with something that has one.** It takes a minute, and it works for people too.

## Where this comes from

These are three real ones from my open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman). All three were my words.

**"The previous pictures."** I wanted a history page with screenshots of older versions of the game. I described the versions in [one ticket](https://github.com/Deovandski/Sinoi-the-fisherman/issues/232): "right before we made the change to 0.2". The pictures came out wrong. This is the message that fixed it, [in full](https://github.com/Deovandski/Sinoi-the-fisherman/issues/234):

> 0.2.x screenshots are still wrong. Use the code from PR #124. For 0.1.x use pr #40

There is only one pull request with the number 124. The agent built the game as it was on that day and took the pictures from it, and nothing was left to guess.

**"No replace the main menu."** I sent a new song for the game and wrote [that sentence](https://github.com/Deovandski/Sinoi-the-fisherman/issues/423). I meant "no, don't replace it, add to it". The agent read "now replace the main menu", and the old song was gone from the main menu. A missing comma did that.

**"LB/LT."** I asked for two controller buttons, and one of them could have been a typo. This time the agent said so, [right in the pull request](https://github.com/Deovandski/Sinoi-the-fisherman/pull/817):

> **One reading to confirm:** you wrote "LB/LT". I took that as the two shoulders (LB back, RB forward) […]. Say if you meant something else.

The third one never became a problem, because I could see the reading before it cost anything.

## Building it

### Step 1: Point at something that exists once

Words like "old", "previous", "the other one" and "like before" depend on where you stand. These don't:

| Instead of | Write |
|---|---|
| "the old prices" | "`prices.csv` as it was in commit `3ed3434`" |
| "how it looked last month" | "the page as merged in pull request 124" |
| "the blue button" | "the button that says Pay now, on `/checkout/`" |
| "like the other page" | "the same as `/contact/`, header included" |

If your files are in git, every past version has an address. These commands find it and open it:

```bash
git log --oneline -- prices.csv      # every version of that file
git show 3ed3434:prices.csv          # the file as it was then
git worktree add ../then 3ed3434     # the whole project as it was, in its own folder
```

The last one is what "use the code from PR #124" turns into. The agent gets a complete copy of the old version, next to the current one, and your work isn't touched.

### Step 2: Write the correction in four lines

```text
You read:   "No replace the main menu" as "now replace it".
I meant:    don't replace it. Add the new song next to the old one.
Must stay:  the old song, on the main menu.
Check:      the main menu's list has three songs when you are done.
```

You don't need all four every time. The third line is the one people forget. When an agent corrects a mistake, it can undo a good part with the bad one, unless you say what must survive.

The fourth line gives the agent a way to notice that it's still wrong, without you.

### Step 3: Make it show its reading

Add this to your rules file:

```markdown
## When my words can be read two ways
- If both readings lead to about the same work, pick the likelier one, and say
  so in the summary: "You wrote X. I read it as Y."
- If the wrong reading would delete, replace or publish something, ask first.
- Quote my words exactly in the ticket. Never rewrite them into what you think
  I meant.
- When I correct you, write down what you misread, so the next session knows.
```

The first line keeps small doubts from stopping the work. The second one would have saved my song.

### Step 4: Keep the original words

Every ticket in my game starts with what I typed, quoted, and the agent's plan comes under it. That looks like bookkeeping until something goes wrong. The [ticket that brought the song back](https://github.com/Deovandski/Sinoi-the-fisherman/issues/426) says:

> I misread "No replace the main menu" in #423 as "replace the main menu"; he meant don't replace it.

If the first ticket had only said "replace the main menu", it would look like my decision. Nobody could have found the mistake.

## What this can't do

- **It won't help if you don't know what you want yet.** In that case, ask for [options with pictures](../offer-three-options-with-pictures/) instead of correcting a guess.
- **It won't catch a confident misreading.** An agent that sees only one meaning has nothing to ask about. That is why you still look at the result.
- **After two failed corrections, look elsewhere.** The words are probably not the problem. The agent may be looking at the wrong file, or at an old copy.

## Final Thoughts

Most of these mistakes start in the request, and that is good news, because you can fix a request. Give the agent something that exists once, tell it what must stay, and ask to see its reading. The people you work with will like those messages too.

If your AI projects spend more time on corrections than on progress, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find out where the misunderstandings start.
