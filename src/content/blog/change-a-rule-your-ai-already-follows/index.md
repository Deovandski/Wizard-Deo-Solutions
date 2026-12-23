---
title: "When You Change Your Mind: Updating a Rule Your AI Already Follows"
subtitle: "Replace the rule, find its copies, and keep the reason for both."
description: "An AI agent keeps following last month's rule until you replace it everywhere. How to write a rule that can be changed, and how to find every copy of it."
date: 2026-12-23
topics: [prompt-engineering, rules]
---

Your shop used to ship for free from $50. You told your AI agent so, and it wrote that into its rules. In November you raise the limit to $75 and tell the agent in the chat. It changes the cart.

In December, a new session starts. It reads the rules file, finds "$50", sees $75 in the cart, and helpfully corrects the mistake.

Rules make an agent reliable, and that includes the rules that you don't believe in anymore. This article shows how to write a rule so that you can change it later, and what to do on the day that you change your mind.

## The options

**Option A: Tell the agent in the chat.** It works until the conversation ends. The rules file is what the next session reads.

**Option B: Add the new rule below the old one.** Now there are two, and the agent has to guess which one wins. It may guess differently each time.

**Option C: Replace the rule, everywhere, in one change.** The rule says what it replaces and why. Every copy goes with it.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), started with a rule that said "No seasons". I wanted to keep the project small. A few weeks later I asked for a calendar. The game's world has four months, one for each season. The agent built it, and [wrote this](https://github.com/Deovandski/Sinoi-the-fisherman/pull/148) in its summary:

> **Seasons:** the months keep their season names (Adrian is winter), but nothing changes with them, because CLAUDE.md says no seasons.

That is what a good agent does. It followed the rule, and it said that the rule was the reason. The sentence also showed that the rule had stopped making sense. A game with a calendar needs seasons. [My next ticket](https://github.com/Deovandski/Sinoi-the-fisherman/issues/154) turned them on, and one line of its plan reads "CLAUDE.md's 'No seasons' rule changes."

The new rule starts like this:

> **Seasons** (Deo, 2026-12-03, issue #154; replaces "no seasons"): the Vraki months are the seasons […]

It has who, when, where the discussion is, and what it replaces, in one pair of brackets. An agent that finds "no seasons" in an old document can now tell which of the two is older.

## Building it

### Step 1: Write rules that can be replaced

```markdown
- **Free shipping starts at $75** (Ana, 2026-11-14, ticket 88; replaces "$50"):
  shipping costs went up. The number lives in `src/cart.py`.
```

| Part | What it is for |
|---|---|
| The rule, in bold | What to do |
| Who and when | Which of two rules is newer, and whom to ask |
| The ticket | The whole discussion, for the rare day that you need it |
| "replaces" | Old copies are recognized as old |
| The reason | Tells you when the rule can go |

The reason is the part that ages best. If shipping gets cheaper next year, you know that this rule is up for discussion.

### Step 2: Find every copy

A rule is never in one place only. Search for the words and for the value, before you change anything:

```bash
git grep -n -i -E 'free.shipping|ships? free|\$50'
```

```text
CLAUDE.md:1:- Free shipping starts at $50. Never show a shipping fee above that.
docs/shipping.md:1:Orders over $50 ship free.
site/faq.html:1:<p>Free shipping on all orders over $50!</p>
src/cart.py:1:FREE_SHIPPING_FROM = 50
tests/test_cart.py:1:def test_free_shipping():
```

Five places, for one number: the agent's rules, a document, a page that customers read, the code, and a test. The test is found by its name only. Its next line says `total=50`, without a dollar sign, so read around each result.

In my game, a rule about old saved games moved from "until version 1.0" to ["until the Official Alpha"](https://github.com/Deovandski/Sinoi-the-fisherman/issues/694). The list had six entries: the rules file, the policy document, the design document, a page on the website, and two messages inside the game.

### Step 3: Change them together

Send this:

```text
I'm changing a rule. Old: free shipping from $50. New: from $75, because
shipping costs went up.
1. List every place that says or uses the old rule. Include tests, pages that
   customers read, translations and comments.
2. Replace the rule in the rules file. Don't add a second one. Keep the format:
   who, date, ticket, what it replaces, why.
3. Change all of the places in one pull request.
4. In the ideas log, mark the old decision as replaced. Don't delete it.
5. Tell me what else was decided because of the old rule.
```

Point 5 is where the surprises are. When the game had no seasons, other decisions leaned on that. The weather, for example, was made not to follow the months. The log said that this was *because* there were no seasons. So once the seasons were back, [the weather was the next question](https://github.com/Deovandski/Sinoi-the-fisherman/issues/160), and now it snows in winter.

### Step 4: Keep the old decision

Don't delete the old row in your log. Mark it, and link the new one:

```markdown
| Date | Idea | Status | Why |
|---|---|---|---|
| 2026-11-07 | Seasons | Cut, then brought back on 2026-12-03 (#154) | Scope |
```

If you delete it, somebody will ask next year whether you ever thought about it without seasons. You did.

## Let the agent point at rules

Add one line to your rules file:

```markdown
- When a rule makes you leave something out, say so and name the rule.
```

You can't remember all of your rules. Mine fill a long file. A sentence like "because CLAUDE.md says no seasons" is how you find out that one of them is in the way.

What the agent shouldn't do is change the rule by itself. It points, and you decide.

## What this can't do

- **Search finds words, not meaning.** "Orders of fifty dollars and up" slips past the command above. Ask the agent to read the customer pages too.
- **Rules in other places stay as they are.** Your other repositories, a colleague's settings and the memory of a chat app may still have the old one.
- **Changing often has a price.** If a rule changes every week, it isn't a rule yet. Leave it out until it settles, and make it a setting.

## Final Thoughts

You are allowed to change your mind. Your AI can't tell that you did, unless the old rule is gone and the new one says so. Take the ten minutes to replace it everywhere, and write down the reason. It helps the next session, and it helps you in a year.

If your AI follows rules that nobody remembers writing, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you clean them up.
