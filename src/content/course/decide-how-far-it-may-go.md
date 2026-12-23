---
title: "Decide How Far It May Go Alone"
description: "Give an agent a lot of room for steps you can undo, and no room for the ones you can't."
level: "303"
lesson: 3
readNext: [mark-what-ai-decided-for-you]
---

You start an agent and go to bed. In the morning, it has been waiting since 11:04 PM with the question "Should I continue?" Or it never asked, and it sent the newsletter.

Both happen for the same reason. You never said where the line is.

## What the research says

[Anthropic's guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) draws the line at one question: can it be undone? It suggests telling the agent to go ahead with local steps that are easy to reverse, and to ask before it deletes something, or does something that other people can see. This is advice from the maker, and it's also how you would brief a new colleague.

## A real example

One night I asked for blog posts about the history of my fishing game. Then I sent this:

```deo
If you have any questions or need me to act or anything you have about 5 minutes before I go to bed otherwise take it as far as you can
```

It has two parts. For five minutes, questions are cheap. After that, don't wait for me.

The agent used the time to ask what was off limits. I said that nothing was, because the game is open source. The next morning there were 31 drafts, in four pull requests. None of them was online. A post on this website goes live when I merge it, so the agent could go as far as it wanted, and the last step was still mine.

That is why a sentence as loose as "as far as you can" was safe.

## How to do it

Sort the steps before you leave:

| The step | The agent may |
|---|---|
| Can be undone (a draft, a branch, a copy) | Do it, and tell me after |
| Can be undone, but others will see it | Prepare it, and wait for me |
| Can't be undone (delete, send, pay, publish) | Always ask first |

Then write the handover:

```text
I'm away until 8 AM. Ask me now if something blocks you.
After that, pick the most likely answer, write down that you picked it,
and keep going. Stop before anything that deletes, sends or publishes.
```

Ask for a list of the choices that it made without you. You will want to change one or two.

## Where it stops

A limit in words is a rough limit. I once asked an AI to search a big network drive for old PDF files, only by reading, with this at the end:

```deo
if you find more than 100 matches, then pause and let me know
```

It did pause, at 258. It was going through the drive one folder at a time, and the count jumped from 54 to 258 before it looked again. For a search, that's fine. For anything that costs money, it isn't.

And a sentence in a prompt isn't a lock. If an agent must never be able to delete your database, don't give it the password.

## Try it

Write down the last ten things that you let an agent do. Mark the ones that you couldn't have undone.
