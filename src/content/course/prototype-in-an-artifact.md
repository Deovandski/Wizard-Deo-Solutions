---
title: "Prototype in an Artifact Before You Build"
description: "Ask for three versions that you can click, not three descriptions. Then mix them, and only then build."
level: "202"
lesson: 1
readNext: [offer-three-options-with-pictures]
---

You ask for a new landing page. The AI builds one, it isn't what you had in mind, and now you are fixing something you never wanted.

Ask for choices first. In Claude, an artifact is a small working page next to the chat. You can click through an idea before any of it touches your real project. Other AI tools have something similar under another name.

## What the research says

In a [2010 Stanford study](https://hci.stanford.edu/publications/2010/parallel-prototyping/ParallelPrototyping2010-submitted.pdf), people designed web ads. Those who made several at once got more clicks and better marks from experts than those who improved one ad at a time. They also took criticism better. It had 33 participants and no AI, so it is a hint and not a proof.

The designer behind Claude Design gives [the same advice](https://claude.com/blog/how-the-product-designer-who-built-claude-design-uses-it-to-explore-ideas-before-building-them): "Ask for ten options, then remix." Expect most of them to be bad, and one or two to be good.

## A real example

This is one of the first messages behind this website's homepage:

```deo
Push the landing page ideas into an artifact for me to choose and tweak
```

Three layouts came back in one artifact, and all three worked. The AI recommended one of them, a minigame called Fix the Slop. I picked another:

```deo
I love circuit Map! We can take the Fix the Slop as a full minigame on the website, an option they click.
```

So the winner became the homepage, and the runner-up became a part of it. You can only make that call when you can touch both.

It happened again with the way the homepage opens its sections. There were three versions in an artifact, and I didn't take the recommended one. The AI can compare designs. It can't know which one feels like you.

Small questions work the same way, without an artifact. For another app, I gave the AI this standing order:

```deo
For answering questions, make proposals with 2-3 options and I will answer.
```

It wrote two or three options under each open ticket and marked the one it would pick. Choosing is faster than inventing an answer.

## How to do it

1. Say what bothers you today, and name one or two things that you like.
2. Ask for three versions that differ in the idea, not in the color.
3. Use each one on your phone and on your computer.
4. Mix them: "B, with the menu from C."
5. Ask for the real build only after that.

You can start with this:

```text
Make one artifact with three working versions of [the thing].
Each version must be a different idea, not a different style.
Let me switch between them at the top.
Use made-up data. Don't touch the real project.
Say which one you would pick, and what is bad about it.
```

## Where it stops

A prototype proves the idea. It doesn't prove the speed or the security. Two minigames on this website started as artifacts, and both dropped frames once they were live. They needed [a performance review](https://github.com/Deovandski/Wizard-Deo-Solutions/pull/23) of their own.

## Try it

Take the next thing that you were about to ask for. Ask for three playable versions of it instead.
