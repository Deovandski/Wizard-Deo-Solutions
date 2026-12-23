---
title: "Split the Work and Set Its Limits"
description: "Several agents can work at the same time if their parts don't touch. Decide the parts first, and what nobody should build."
level: "303"
lesson: 4
readNext: [write-down-what-you-will-never-build, build-a-merge-friendly-repo-for-ai-agents]
---

Three agents work on your project at the same time. That should take a third of the time. Then all three change the same file, and you spend the evening putting their work back together.

More agents only help when each one can finish without the others.

## What the research says

No study turned up with a number that is worth repeating here. The [study on long conversations](https://arxiv.org/abs/2505.06120) gives you one good reason to split: an agent with one complete task and a fresh start does better than one that gets its task in pieces, in a long chat.

## A real example

The 31 blog posts from [the last lesson](../decide-how-far-it-may-go/) came in four pull requests, one per subject: working with AI, research, testing and architecture. Each post is a folder of its own, and the posts in one pull request didn't link to the posts in another. So I could merge the four in any order.

That was a small sacrifice. Links between them would have been nice. They can be added now that everything is in.

The other half is what to leave out. My fishing game has a list of things that it will never have, such as daily rewards and timers that run while you are away. Agents love to suggest those, because so many games have them. The list ends the discussion before it starts.

## How to do it

1. **Cut along the files.** Two agents should not need the same file. If they do, that file gets its own small task, and it goes first.
2. **Give each part everything it needs.** The agent on part two didn't hear what you told the one on part one.
3. **Say what isn't part of the job.** "Don't change the header, somebody else is working on it."
4. **Make the parts work in any order.** If B needs A, tell B to wait, or make them one task.

```text
Split this into tasks that can be done at the same time.
For each one, list the files it will change and what it must not touch.
If two tasks need the same file, say so, and tell me how to avoid it.
Don't start yet.
```

## Where it stops

Some work has only one good size. A story, a design or a tricky bug usually gets worse with three authors. And every extra agent is one more result that you have to read.

## Try it

Take a big task, and ask for the split above. Before you start anything, check the lists of files for a name that shows up twice.
