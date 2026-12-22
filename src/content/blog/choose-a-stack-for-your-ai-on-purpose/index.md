---
title: "When the AI Picks Your Stack for You: Choosing Astro and TypeScript on Purpose"
subtitle: "How one question turned a default into a decision, and how to write yours down."
description: "AI assistants pick a technology without telling you it was a choice. See how to compare the options, choose for the right reasons, and record the decision."
date: 2026-12-22
topics: [vibe-coding, ai]
---

You ask an AI to build a website. It starts typing, and twenty minutes later you have one. You did not choose the language, the framework or the way it is built. The AI did, and it never mentioned that there was a choice.

This article shows how I caught that in my own project template, how the options compared, and how to record a decision like this so you only have to argue it once.

## How it happens

I wanted one template for all my websites. Claude built the first version in plain HTML and JavaScript. It worked. It was also a default, copied from an earlier project of mine, and nobody had chosen it.

I asked why it had not used Astro or TypeScript, since my personal site already ran on Astro. That one question changed the project.

## The options

**Option A: Plain HTML and JavaScript.** You open the file and it works. There is almost nothing to install or upgrade. The cost comes with the second page, because the header and footer are copied into each one. A typo in a setting shows up only when somebody runs that exact code.

**Option B: Plain JavaScript with type checks in comments.** This was the AI's first recommendation. Your editor catches more mistakes and there is still no build step. The copied header stays.

**Option C: Astro and TypeScript.** The header is written once. Pages are files, content is a folder of Markdown, and mistakes are caught before anything goes live. In return you get a build step, more packages to keep up to date, and more structure than a one-page site needs.

## What decided it

The list of pros and cons did not settle it. Two goals did, and only I could supply them:

1. **The AI does most of the typing.** So the best stack is the one that catches the AI's mistakes, even if it is less convenient for a person.
2. **One template has to fit small and large sites.** A site should be able to grow from one page to a hundred without moving to something else.

With those goals written down, Astro and TypeScript won, and the AI agreed. Someone with other goals could look at the same list and rightly choose plain HTML. One of my older sites is a finished single page, and it stays that way.

### What catching mistakes looks like

This website uses the same template. Every blog post must have a title, a description, a date and a known topic. When I left out the description and used a topic that does not exist, the check stopped with this:

```text
[InvalidContentEntryDataError] blog → zz-test data does not match collection schema.
  description**: **description: Required
  topics.0: Invalid option: expected one of "ai"|"vibe-coding"|"rules"|"agensi"|"fo"|"power-platform"
```

An AI agent can read that and fix it without asking anyone. In plain HTML, the page would have been published with a hole in it.

## Do it for your own project

### Step 1: Ask what was chosen for you

Before you add features to something an AI built, ask it this:

```text
List every technology choice you made in this project that I did not
ask for: language, framework, database, hosting and libraries.
For each one, say why you picked it, what the main alternative is,
and how hard it would be to change later. Don't change anything.
```

Pay the most attention to the last column. A colour library is easy to replace. A database is not.

### Step 2: Write your goals before the options

Two or three are enough. Be specific about who maintains it, how large it may get, and what it may cost each month. If you start with the options, you will end up defending a favourite.

### Step 3: Write the decision down

Put it in the repository, where your AI will read it:

```markdown
# Why <the choice>

## Goals
1. ...
2. ...

## Options
### <Option>
**Pros**
- ...
**Cons**
- ...

## Decision
We chose <option> because it meets goal 1 by ...

## What we gave up, on purpose
- ...

## When to revisit this
- ...
```

The last two sections are the ones people skip. "What we gave up" shows that the cost was understood. "When to revisit" tells the next person which change in the facts should reopen the question. Mine lists three, one of which is most of my projects turning out to need logins and live data. You can read [the whole document](https://github.com/Deovandski/Deovandski-repo-template/blob/main/docs/ARCHITECTURE.md).

## Further enhancements

- **Point your rules file at it.** One line in `CLAUDE.md`, such as "read this before proposing a different stack", saves you from the same argument next month.
- **Ask for the case against.** Have the AI argue for the option you rejected. If the argument is good, you have learned something cheaply.
- **Try before you commit.** For a large choice, build one real page both ways.

## Final Thoughts

An AI will always give you a stack, and it will usually work. Whether it suits your business is a different question, and the AI can't answer it until you say what you are trying to do. It took one question to turn my default into a decision.

If an AI has already made these choices for you, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can tell you which ones are fine and which will cost you later.
