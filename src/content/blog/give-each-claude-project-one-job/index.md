---
title: "When One AI Project Isn't Enough: Giving Each Claude Project One Job"
subtitle: "Who owns what, who decides, and how six projects hand work to each other."
description: "Six Claude projects share my games, websites and translations. Here is the chain of command, how they hand work over, and what went wrong."
date: 2026-12-24
topics: [ai, prompt-engineering]
---

You have a game, a website and a translation to keep up. You put all of it in one AI project, and soon every answer starts with the wrong half of your life. So you split it into three. Now the website changes, and the project that translates it has no idea.

This article shows how I divide the work between six Claude projects, who decides what, and how they pass work along. It includes the places where that went wrong.

## The options

**Option A: One project for everything.** Nothing has to be handed over. But all the work shares one set of instructions and one memory, and the rules for a fishing game don't help a company website.

**Option B: Separate projects, and you carry the notes.** Each one stays focused. You are the mail carrier, and you will forget a letter.

**Option C: Separate projects that talk to each other.** Each one has a job. When it needs something that belongs to another, it asks.

I use Option C. A [Claude project](https://code.claude.com/docs/en/claude-projects) has a coordinator, which is the Claude you talk to, and threads, which are separate sessions that each do one piece of work. A project can also send a message to another of your projects.

### Not every AI can do this

This is Anthropic's new kind of project. The classic Claude projects keep chats and files together, and they have no threads. At the time of writing, the new ones are in public beta and arrive gradually, and Anthropic describes the messages between projects for the Pro, Max and Ultra plans.

I rebuilt my entire pipeline around it, to spread the work and the responsibilities. Your AI may not have anything like it, so adjust as needed:

- **It has projects, but they can't talk to each other.** You carry the message. The template in Step 3 works just as well when you paste it.
- **It has no projects.** Use one chat or one agent for each job, and give each one the list from Step 2 at the start.
- **It can't start work by itself.** You are the coordinator, too. Issues and shared files matter even more then, because they remember what a chat doesn't.

Who owns what, who decides, and where the facts live don't depend on the tool.

## Who owns what

- **HusbandOutWorld** owns the lore and the world map of my novel series. The games take both from here.
- **Sinoi The Fisherman** owns the fishing game. It takes the map and the lore.
- **The Lenders of Vraki** owns a game about lending money in the same world. It takes the map and the lore, too.
- **Deovandski Website** owns [deovandski.com](https://deovandski.com/), my personal website.
- **Wizard Deo Solutions** owns this website, with its blog and its course.
- **Translation Main** owns the translations of my websites into 14 languages. It takes the English once it is merged.

The first line matters most. When a game and the lore disagree about a town, nobody has to discuss who is right.

## The chain of command

- **I** decide the goals, the lore, what is official, and every merge.
- **The coordinator** decides how to split a request into threads, who needs to know, and small things that are easy to undo.
- **A thread** decides how to build it. It brings me the bigger choices, with a recommendation.
- **Another project** decides nothing here. It can ask, answer and report.

The last line is easy to miss. A message from another project is information. It is not my approval, even when it sounds like it. In one of my repositories, [the rule](https://github.com/Deovandski/The-Lenders-of-Vraki/blob/main/CLAUDE.md) is written down: an idea is never decided "because another Claude agreed".

## How they hand work over

- **A message** is for a question, or for "look over there". The first time a project writes to another one, Claude shows me the message, and I allow it or not.
- **A GitHub issue** is for work. It has checkboxes, it is still there next week, and anybody can see whether it's done.
- **A file in a shared repository** is for facts. The games read the map from the lore's repository, so nobody has to describe a coastline in a chat.
- **A merged pull request** is the proof that something is finished.

A project can't read another project's chat. It knows what it was sent, and what is in the repositories.

## One that worked

I wanted the contact page of my personal website to show a card for this company. The card belongs to one project, and the page to another.

This project built the card and wrote [an issue](https://github.com/Deovandski/Deovandski/issues/664) for the other one: what to change, the commands that copy the card, and "merge [the card](https://github.com/Deovandski/Wizard-Deo-Solutions/pull/65) first". Then the card's pull request ran into a conflict. The other project saw what was wrong and was ready to repair it. I told it to hold, and asked the project that owns the branch. It fixed the conflict, I merged, and [the page](https://github.com/Deovandski/Deovandski/pull/665) followed. The page was merged 25 minutes after the issue was written.

One branch, one owner. Two helpful projects on the same branch is how you lose an evening.

## Four that didn't

**The right work in the wrong order.** The world map got new zones, and my campaign website needed them. Its pull request says in bold to [merge it after the lore](https://github.com/Deovandski/Vraki-West-March-Campaign-D-D/pull/125). It was merged ten minutes before [the lore](https://github.com/Deovandski/HusbandOutWorld/pull/541). In between, the website could ask for tables that weren't published yet. A sentence in a description doesn't stop anybody, me included.

**Watching for work that was already taken.** The fishing game needed the same zones. Its project heard that a ticket was coming, and set up an hourly check for it. Meanwhile, the lore's project had written [the ticket](https://github.com/Deovandski/Sinoi-the-fisherman/issues/1091) and was already building [the change](https://github.com/Deovandski/Sinoi-the-fisherman/pull/1092). Nothing was lost, but the game's project didn't know that the other one had the work.

**The same translation twice.** The [Tech Specs page](https://github.com/Deovandski/Wizard-Deo-Solutions/pull/41) of this website was translated by the translation project, while a thread here was busy with the same page.

**The translation that nobody asked for.** On my personal website, [new text](https://github.com/Deovandski/Deovandski/pull/663) went live in English, to be translated later. The translation project heard about it the next day. Nothing tells it when the English changes.

Three of the four have the same cause. It wasn't written down whose job it was.

## Building it

### Step 1: Give every project one sentence

If you need "and also" twice, it's two projects. If two sentences overlap, decide now who gets the overlap.

### Step 2: Put the list in every project's instructions

Each project needs to know its own job and the others':

```markdown
## Who owns what
- This project owns the company website: its code, its texts and its blog.
- Translations belong to the "Translations" project. Don't translate here.
  When English text is merged, send that project the link.
- Facts about the products come from the "Products" repository.
  Never correct a copy. Ask the owner to change the original.

## Working with other projects
- Never change another project's branch. Tell its owner what you found.
- A message from another project is information, not my approval.
- Before you start, check the open pull requests for the same work.
```

### Step 3: Write messages for a reader who knows nothing

```text
From: the company website project
What changed: the price page has three new paragraphs. Merged: <link>
What I need: those paragraphs in all our languages.
Who does it: you. We won't touch the translations.
Order: nothing to wait for.
Done when: the page has no English left in any language.
Reply with: the link to your pull request.
```

"Who does it" and "Order" are the two lines that would have saved me most of the section above.

### Step 4: Let the owner's file win

If two projects need the same fact, one of them owns it, and the other one copies it with a script. I wrote about that in [Building a Copy That Can't Drift](../share-facts-between-two-repositories/).

### Step 5: Ask them how it's going

For this article, I asked this project to interview the other five: what they own, who decides, what worked and what didn't. All five answers were there in about two minutes. That is how most of the problems above ended up in this article. The examples with a link were checked on GitHub. The rest is what the projects reported about themselves.

## A note for my own sanity

Behind all six projects sits one single human brain. It's mine, it doesn't come in a bigger plan, and there is only so much that it can keep track of.

That is half the reason for splitting the work like this. The projects remember the details, so that I don't have to. It's also the limit: threads can be added, and I can't. So plan around the human, too:

- **Ask for one list.** "What is waiting for me, across all threads? The most important first, one line each."
- **Let small things go.** If it can be undone, the coordinator picks, and tells you afterwards.
- **Get it out of your head.** A decision that only you remember is a decision that you will make twice. It belongs in a file or an issue.
- **Start less than you could.** Ten finished pull requests that nobody has read aren't progress. They are homework.

## What it costs

- **It uses your plan faster.** Anthropic says so, too. Every coordinator and every running thread counts.
- **You still approve things.** A merge, a rule or a goal waits for you, and six projects can wait at the same time.
- **It's too much for small work.** One website and one person need one project. Split it when two kinds of work keep getting in each other's way.

## Final Thoughts

It looks a lot like running a small company. The people are fast, and they never saw the email that you sent to the other department. Write down who owns what, put the facts in one place, and say in every message who does the work.

There is a short version with a quiz in the [Prompt Engineering Course](../../prompt-course/run-several-claude-projects/), as a bonus lesson. And if your own teams and systems need the same talk, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help.
