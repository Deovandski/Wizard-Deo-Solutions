---
title: "Turn a Pile of Notes into Work"
description: "Write everything down as it comes. Have the AI sort it before it fixes anything."
level: "202"
lesson: 5
readNext: [sort-a-long-list-of-notes-before-fixing]
quiz:
  - q: "You have 20 notes about your new app. What do you ask for first?"
    right: "Sort them, and don't fix anything yet"
    wrong:
      - "Fix them all, from top to bottom"
      - "Fix the easy ones, and forget the rest"
    why: "Some of them are decisions, and those are yours."
  - q: "Why should the AI quote your words and add how it read them?"
    right: "You catch misreadings before they cost anything"
    wrong:
      - "It makes the list look complete"
      - "It helps the AI to agree with you"
    why: "Reading the list takes a minute. Undoing a wrong fix takes longer."
  - q: "When can you skip the sorting?"
    right: "When there are only three notes"
    wrong:
      - "When you are in a hurry"
      - "When all of the notes are about design"
    why: "A short list doesn't need it. Just send it."
---

You paste 20 notes about your new app and say "fix these". The AI fixes 14, forgets 3, and makes a big decision for you in the other 3. You find out a week later.

A list of notes looks like a list of tasks. Usually, it's a mix.

## What the research says

No study turned up about this one. The closest is the [study on tasks that arrive in pieces](https://arxiv.org/abs/2505.06120), a reason to send the whole pile at once.

"Only ask for one thing per message"? No research turned up behind that rule either. A simple chat may lose half of your list. A tool that turns it into tickets won't.

## A real example

I played my fishing game one evening and sent all of my notes in one go. They became [19 tickets](https://github.com/Deovandski/sinoi-the-fisherman/issues/1075): 5 bugs, 10 changes, 3 that needed a decision, and 1 job for me, because I make the music.

About twenty minutes later, the bugs and the clear changes were in six pull requests. The three decisions waited for me. Without the sorting, the AI could have made those as well.

## How to do it

1. **Write as it comes.** Don't sort, and don't fix your spelling.
2. **Ask for the sorting, and nothing else:**

```text
Here are my notes. Don't fix anything yet.
Sort them into: broken, change, needs a decision, only I can do it.
Quote my words for each one, and add how you read it.
If two notes fight each other, tell me.
```

3. **Read how it understood you.** Catch the misreadings before they cost anything.
4. **Give the order:** "Do all of the broken ones. For the decisions, give me options."

## Where it stops

Three notes don't need this. Just send them.

## Try it

Use something that you made for ten minutes, and write down everything that bothers you. Send the pile with the prompt above. Count how many "tasks" were really decisions.
