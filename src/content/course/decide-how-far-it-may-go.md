---
title: "Decide How Far It May Go Alone"
description: "Give an agent a lot of room for steps you can undo, and no room for the ones you can't."
level: "303"
lesson: 3
readNext: [mark-what-ai-decided-for-you]
quiz:
  - q: "Which question decides if the agent may go ahead alone?"
    right: "Can this be undone?"
    wrong:
      - "How long does it take?"
      - "Is it difficult?"
    why: "Lots of room for steps that you can undo, and none for the ones that you can't."
  - q: "The agent prepares a newsletter while you sleep. Where should it stop?"
    right: "Before it sends it"
    wrong:
      - "Before it writes the first line"
      - "After it has sent it to a few people"
    why: "A draft can be undone. A sent newsletter can't."
  - q: "An agent must never be able to delete your database. What do you do?"
    right: "Don't give it the password"
    wrong:
      - "Write it in the prompt, in capitals"
      - "Ask it to promise"
    why: "A sentence in a prompt isn't a lock."
---

You start an agent and go to bed. In the morning, it has been waiting since 11:04 PM: "Should I continue?" Or it never asked, and it sent the newsletter.

Same reason both times. You never said where the line is.

## What the research says

[Anthropic's guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) draws the line at one question: can it be undone? Go ahead with local steps that are easy to reverse. Ask before deleting something, or doing something that other people can see. It's the maker's advice, and it's how you would brief a new colleague.

## A real example

One night I asked for blog posts about my fishing game. Then I sent this:

```deo
If you have any questions or need me to act or anything you have about 5 minutes before I go to bed otherwise take it as far as you can
```

For five minutes, questions are cheap. After that, don't wait for me.

It used the time to ask what was off limits. Nothing, I said, the game is open source. In the morning there were 31 drafts, and none was online. Posts go live when I merge them, so the last step was still mine. That's why "as far as you can" was safe.

## How to do it

| The step | The agent may |
|---|---|
| Can be undone (a draft, a branch, a copy) | Do it, and tell me after |
| Can be undone, but others will see it | Prepare it, and wait for me |
| Can't be undone (delete, send, pay, publish) | Always ask first |

```text
I'm away until 8 AM. Ask me now if something blocks you.
After that, pick the most likely answer, write down that you picked it,
and keep going. Stop before anything that deletes, sends or publishes.
```

Read the list of what it picked. You will want to change one or two.

## Where it stops

A limit in words is a rough limit. I asked an AI to look for old PDF files on a big network drive, only by reading:

```deo
if you find more than 100 matches, then pause and let me know
```

It paused at 258, because it only counted after each batch of folders. Fine for a search. Not fine for anything that costs money.

And a sentence in a prompt isn't a lock. If an agent must never delete your database, don't give it the password.

## Try it

Write down the last ten things that you let an agent do. Mark the ones that you couldn't have undone.
