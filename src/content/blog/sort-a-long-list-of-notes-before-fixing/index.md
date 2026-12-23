---
title: "When One Message Has Nineteen Problems: Sorting Before Fixing"
subtitle: "Bugs, changes, proposals and homework are four different things."
description: "You tried your app and wrote down everything at once. Have your AI agent check, sort and group the list before it fixes anything. With the prompt to do it."
date: 2026-12-23
topics: [prompt-engineering]
---

You spend an evening with your new booking system and write down everything that you notice. It becomes one long message. A button doesn't work. A page needs a picture. The calendar "jumps around too much". You should really write that welcome text yourself. And could the prices be shown differently?

You send it to your AI agent, and it starts at the top. It fixes the button. It decides on its own how the calendar should move. It writes the welcome text, because that was on the list. At the end, you get one enormous change with nineteen things in it, and you like fifteen of them.

The message was fine. What was missing is a step between reading and fixing. This article shows what belongs in that step.

## The options

**Option A: Send one problem at a time.** Each one gets full attention. You will be sitting there until midnight, and you forget half of them.

**Option B: Send everything, and let the agent go.** It's quick, until you have to separate the parts you want from the parts you don't.

**Option C: Send everything, and ask for a sorted list first.** You write as it comes to your mind. The agent checks each point, sorts it, and only then starts to work.

## Where this comes from

On the evening of December 22, I played my open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), with a controller. I called my notes "just a few things that I want to dump here". They became [19 tickets and one that holds them together](https://github.com/Deovandski/Sinoi-the-fisherman/issues/1075):

| Kind | How many | An example |
|---|---|---|
| Bugs | 5 | The "Keep" button doesn't answer the controller |
| Changes | 10 | "Eat the bait" instead of "Eat the food" |
| Proposals to write | 3 | How the stick should move around the map |
| For me | 1 | A new song |

The last kind is easy to miss. I make the game's music myself, with Suno, so the agent didn't try. It wrote [a ticket for me](https://github.com/Deovandski/Sinoi-the-fisherman/issues/1062), with what the song would have to fit.

About twenty minutes later, there were six pull requests for the bugs and the clear changes. Nothing had been built for the three proposals except one part that I had asked for outright. Those wait until I pick.

## Four kinds, and what each one needs

- **A bug** doesn't do what it should. It needs a cause, and nobody has to decide anything.
- **A change** works, and you want it another way. It needs your words and a clear end.
- **A proposal** is a problem without an answer yet. "It jumps around too much" says what is wrong, and there are five ways to solve it. It needs two or three options, and then you.
- **Homework** can only be done by you: a text in your voice, a photo, a price, a phone call.

The third kind is the one that goes wrong when nobody sorts. If the agent treats it as a change, it picks an answer and builds it, and you only find out at the end that there was a choice.

## Building it

### Step 1: Write as it comes

Don't sort while you try the app. One line per thing is enough, in any order and with typos. How to make those lines useful is [an article of its own](../write-feedback-an-ai-can-act-on/).

### Step 2: Ask for the list, and nothing else

```text
These are my notes from trying the app. Don't fix anything yet.

For every point:
1. Quote my words exactly.
2. If they can be read in two ways, or look like a typo, add a line that starts
   with "Reading:" and says how you understood them.
3. Try it yourself in the current version. Say "reproduced" and how, or say that
   you couldn't.
4. Sort it into one kind:
   - Bug: it doesn't do what it should. Write the cause.
   - Change: it's clear what I want. Write what "done" looks like.
   - Proposal: I described a problem and not a solution, or I asked for ideas.
     Build nothing. Write what the proposal has to answer.
   - For me: only I can do it. Write what I need to know to do it.
5. If several points have the same cause, make them one ticket with all quotes.

Then make one ticket that lists all of them, by kind, and say which ones touch
the same code.
```

### Step 3: Read the readings

This takes two minutes, and it saves the most. A real one from [my list](https://github.com/Deovandski/Sinoi-the-fisherman/issues/1066): I had written that a row "is not selectable by the controller". The ticket says:

> *Reading:* "is not selectable" is what he wants, not what it does today.

That isn't what the sentence says, and it's right. If it had been wrong, one short answer would have [cleared it up](../correct-an-ai-that-misread-you/) before anybody wrote code.

### Step 4: Look at what was tried

"Reproduced" means that the agent saw the problem too. This is worth more than it sounds, because what you noticed is often not where the problem is.

Three of my notes were about three different screens where the controller did nothing: a card, the backpack, and a dialog. The agent tried all three and found [one cause](https://github.com/Deovandski/Sinoi-the-fisherman/issues/1056). The minigame behind them had ended, but it was still taking the buttons. Fixed one by one, that would have been three patches, and the fourth screen would still be broken.

If the agent couldn't reproduce something, don't let it fix it anyway. Tell it what you did, on which device, and in which order.

### Step 5: Give the order

You now have a list that you can answer in a few lines:

```text
Bugs: all of them, first. One pull request per cause.
Changes: all except the prices. Group the ones that touch the same page.
Proposals: write the one about the calendar. The others can wait.
Mine: I'll have the text on Friday.
```

Or decide it in advance: "fix the bugs and the clear changes, write the proposals, and stop there". Then the work can start while you sleep, and what needs you is still there in the morning.

## What this can't do

- **It can't tell a wish from a bug every time.** "The map should start at my town" may be both. If the kind doesn't change what happens next, don't argue about it.
- **It takes a few minutes longer.** For two small things, skip all of this and just say them.
- **Tickets can become a pile.** Everything that is still open after a month needs a decision, and "no" is a good one.

## Final Thoughts

Write down everything, in whatever order it comes. That part should be easy, or you won't do it. But don't let a list turn into work until somebody has asked four questions about each line: is it broken, is it clear, is it open, or is it yours?

If you have a long list and don't know where to start, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you sort it.
