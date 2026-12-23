---
title: "Turn a Pile of Notes into Work"
description: "Write everything down as it comes. Have the AI sort it before it fixes anything."
level: "202"
lesson: 5
readNext: [sort-a-long-list-of-notes-before-fixing]
---

You used your new app for an hour and wrote down 20 things. You paste all of them and say "fix these". The AI fixes 14, forgets 3, and makes a big decision for you in the other 3. You find out about those a week later.

A list of notes looks like a list of tasks. Usually it's a mix of four different things.

## What the research says

No study turned up about this one. The closest is the [study on tasks that arrive in pieces](https://arxiv.org/abs/2505.06120), which is a reason to send the whole pile at once instead of one note at a time.

You may also have read that you should only ask for one thing per message. No research turned up behind that rule either. It depends on the tool. A simple chat may lose half of your list. A tool that splits the work into tickets won't.

## A real example

I played my fishing game one evening and sent all of my notes in one go. They became [19 tickets](https://github.com/Deovandski/sinoi-the-fisherman/issues/1075), sorted into four kinds: 5 bugs, 10 changes, 3 questions that needed a proposal, and 1 job for me, because I make the music.

About twenty minutes later there were six pull requests, for the bugs and the clear changes. The three proposals waited for me. If nobody had sorted the pile, the AI could have picked an answer for those as well.

## How to do it

1. **Write as it comes.** Don't sort, and don't fix your spelling.
2. **Ask for the sorting, and nothing else:**

```text
Here are my notes. Don't fix anything yet.
Sort them into: broken, change, needs a decision, only I can do it.
Quote my words for each one, and add how you read it.
If two notes fight each other, tell me.
```

3. **Read how it understood you.** This is where you catch the misreadings, before they cost anything.
4. **Give the order:** "Do all of the broken ones. For the decisions, give me options."

## Where it stops

Three notes don't need this. Just send them.

## Try it

Use something that you made for ten minutes, and write down everything that bothers you. Send the pile with the prompt above, and count how many of your "tasks" were really decisions.
