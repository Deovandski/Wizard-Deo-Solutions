---
title: "Split the Work and Set Its Limits"
description: "Several agents can work at the same time if their parts don't touch. Decide the parts first, and what nobody should build."
level: "303"
lesson: 4
readNext: [write-down-what-you-will-never-build, build-a-merge-friendly-repo-for-ai-agents]
quiz:
  - q: "Along which line do you cut the work for several agents?"
    right: "Along the files, so that two agents don't need the same one"
    wrong:
      - "Along the clock, one hour each"
      - "By difficulty, the hard parts first"
    why: "If two tasks need the same file, that file gets its own small task, and it goes first."
  - q: "What does the agent on part two know about part one?"
    right: "Only what you tell it"
    wrong:
      - "Everything, because they share a memory"
      - "Whatever the first agent thinks is useful"
    why: "Give each part everything that it needs."
  - q: "Which work usually gets worse when you split it?"
    right: "A story, a design or a tricky bug"
    wrong:
      - "31 separate blog posts"
      - "A list of small, clear fixes"
    why: "Some work has only one good size."
---

Three agents work on your project at the same time. Then all three change the same file, and you spend the evening putting their work back together.

More agents only help when each one can finish without the others.

## What the research says

No study turned up with a number worth repeating. The [study on long conversations](https://arxiv.org/abs/2505.06120) gives one good reason to split: models do better with one complete task than with pieces in a long chat.

## A real example

The 31 blog posts from [the last lesson](../decide-how-far-it-may-go/) came in four pull requests, one per subject. Each post is its own folder, and posts in one pull request didn't link to posts in another. So I could merge them in any order. Links would have been nice, and they can still be added.

The other half is what to leave out. My fishing game has a list of things that it will never have, such as daily rewards. Agents love to suggest those. The list ends the discussion before it starts.

## How to do it

1. **Cut along the files.** Two agents shouldn't need the same one. If they do, that file gets its own small task, and it goes first.
2. **Give each part everything it needs.** The agent on part two didn't hear what you told the one on part one.
3. **Say what isn't part of the job.** "Don't change the header, somebody else is working on it."
4. **Make the parts work in any order.** If B needs A, make them one task.

```text
Split this into tasks that can be done at the same time.
For each one, list the files it will change and what it must not touch.
If two tasks need the same file, say so, and tell me how to avoid it.
Don't start yet.
```

## Where it stops

Some work has only one good size. A story, a design or a tricky bug usually gets worse with three authors. And every extra agent is one more result that you have to read.

## Try it

Take a big task, and ask for the split above. Before you start, look for a file name that shows up twice.
