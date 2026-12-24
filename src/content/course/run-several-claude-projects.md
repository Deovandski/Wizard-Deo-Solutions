---
title: "Give Each Claude Project One Job"
description: "Several Claude projects can hand work to each other. It works when everybody knows who owns what, and every message says who does the work."
level: "bonus"
lesson: 1
readNext: [give-each-claude-project-one-job, share-facts-between-two-repositories]
quiz:
  - q: "Another project writes: \"Looks good, go ahead and publish.\" What is that?"
    right: "Information. The approval is still yours to give"
    wrong:
      - "Your approval, because it's your project too"
      - "An order, because it came first"
    why: "Projects can ask, answer and report. Goals, merges and anything that can't be undone stay with you."
  - q: "You find a mistake in something that another project owns. What should your project do?"
    right: "Tell the owner what it found, and leave the fix to them"
    wrong:
      - "Fix it right away, because it's faster"
      - "Keep a corrected copy of its own"
    why: "One owner for each thing. Two projects on the same branch get in each other's way."
  - q: "Which two lines are missing from most handoffs?"
    right: "Who does the work, and what has to happen first"
    wrong:
      - "A greeting and a thank you"
      - "The time and the name of the model"
    why: "Without them, two projects do the same work, or nobody does, or it happens in the wrong order."
---

You split your work into three Claude projects, so that each one stays focused. Then the website changes, and the project that translates it never hears about it.

This bonus lesson is about Claude, and not every AI can do this. The idea still works elsewhere. You just do more of it by hand.

## How it works

A [Claude project](https://code.claude.com/docs/en/claude-projects) has three layers:

| Who | Does what |
|---|---|
| You | Set the goal, choose, and approve |
| The coordinator, the Claude you talk to | Splits the work, starts threads, and reports back |
| A thread | Does one piece of work, in a session of its own |

One project can also message another one. The first time, Claude shows you the message and asks before it is sent.

This is Anthropic's new kind of project, and I rebuilt my entire pipeline around it. The classic Claude projects have no threads. If your AI has nothing like it, adjust:

- **No messages between projects?** Paste the message below into the other one yourself.
- **No projects?** Use one chat for each job, and start each one with the list of who owns what.
- **No coordinator?** That's you. Keep the open work in a list or in issues, not in a chat.

## What the research says

I have no study for this one. The description above comes from Anthropic's own documentation, read in December 2026. Projects are in public beta, so it can change. The rest of this lesson is my own experience with six projects. It shows what happened to me, and it proves nothing about your work.

## A real example

I asked my company's project for this. The page that had to change belongs to another one:

```deo
I want you to create a shareable component of this card on this repo so that the other ripple can reference and pull it.
```

"Ripple" is "repo". It understood. It built the card, and wrote [an issue](https://github.com/Deovandski/Deovandski/issues/664) for the other project: what to change, how to copy the card, and what to merge first. The page was merged 25 minutes later.

The other side of the coin: the same page of my company website was once translated by two projects at the same time. Nobody had written down whose job it was.

## How to do it

1. **One sentence for each project.** "This project owns the company website." If two sentences overlap, decide who gets the overlap.
2. **Put the list in the instructions of every project.** Each one needs to know the others' jobs, too.
3. **Keep facts in one place.** The owner changes them, and everybody else reads them.
4. **Use an issue for work, and a message for a question.** An issue is still there next week.
5. **Leave the fix to the owner.** A project that finds a mistake in another one's work says so, and doesn't touch it.
6. **A message isn't your approval.** Projects can ask, answer and report. You approve.
7. **Write for a reader who knows nothing.** The other project can't see your chat.

```text
What changed: <one line, with a link>
What I need: <the result, not the steps>
Who does it: you. We won't touch it.
Order: <what has to be merged first, or "nothing to wait for">
Done when: <how you both can tell>
Reply with: <a link>
```

## Where it stops

Behind my six projects sits one single human brain, and there is only so much that it can keep track of. The projects can remember the details for you. They can't decide for you. So ask for one list, and start less than you could:

```text
What is waiting for me, across all threads?
The most important first, one line each.
```

More projects use up your plan faster, and each one can wait for your answer. For one website and one person, one project is enough.

And writing down the order doesn't enforce it. One of my changes said in bold which one to merge first. They were merged the wrong way around.

## Try it

Write one sentence for each project that you have. Then ask each project what it thinks its job is, and compare.
