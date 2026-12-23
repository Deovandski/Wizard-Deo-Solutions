---
title: "When Your AI Keeps Stopping to Ask: Answering Every Question in One Pass"
subtitle: "Numbered questions, a default for each, and no waiting."
description: "Let an AI agent collect its questions in one numbered list, give each a default, and build on the defaults. You answer in a few words, when it suits you."
date: 2026-12-23
topics: [prompt-engineering]
---

You ask an AI agent to add booking reminders to your website. After a minute it stops: when should the reminder go out? You answer. Two minutes later it asks whether you want email or text messages. You answer again. By the fifth question, you have spent the evening next to the computer, and you could have made the change yourself.

The opposite is worse. The agent asks nothing, picks five answers without telling you, and you find out from a customer.

This article shows a third way: the agent writes all of its questions down at once, each with the answer that it will use if you say nothing. Then it keeps working.

## The options

**Option A: Answer as they come.** Each answer is fresh and exact. You are also stuck at the keyboard, because the work stops whenever you leave.

**Option B: Tell the agent never to ask.** It works without you, and it decides without you. That is fine for a color, and not for what a customer pays.

**Option C: One numbered list, with defaults.** The agent guesses, builds on the guess, and asks you to check it. You answer once, in any order, and you skip whatever you agree with.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), is built with AI agents. One day three features had open questions at the same time. I asked for this:

> Dump all those questions into tickets so that I can go through them in one pass and reply then all and tell you to review.

[The ticket](https://github.com/Deovandski/Sinoi-the-fisherman/issues/259) that came back pointed to three lists, with 25 numbered questions between them. Each one ended with its default. Here is one, about how much travel should cost in the game:

> **Fare:** still 5 pearls a circle, paid up front. Should a long trip be cheaper per circle, now that it costs days too? *Default: as is.*

My answers were short. Some were real decisions, such as "make it 3 pearls for kingdom routes, 5 everything else". Others were "as is", "aight" and "nah". Some questions I skipped.

One sentence in that ticket is the reason why it worked: "Merging these doesn't wait on the answers: the defaults are already built, and answers become follow-up changes."

## Building it

### Step 1: Give the agent the rule

Put this in your rules file (`CLAUDE.md`, `AGENTS.md`, or whatever your tool reads):

```markdown
## Questions
- Don't stop for a question that has a sensible default. Use the default, keep
  building, and add the question to one numbered list.
- Every question ends with *Default: …*. Write what you built, not "to be decided".
- One decision per question. Say what changes for the user, not for the code.
- Stop and ask at once only when the step can't be undone, costs money, or
  reaches a customer.
- When I answer, reply with a table: every question, the decision, and whether
  I decided it or the default was used.
```

The fourth line matters most. A default is safe because it can be changed tomorrow. Deleting records, sending an email to everybody or paying for a service can't be.

### Step 2: Read a list like this one

This is what a good list looks like for the reminders. Save it as `questions.md`:

```markdown
# Questions: booking reminders

1. When does the reminder go out? *Default: 24 hours before.*
2. Email, text message, or both? *Default: email.*
3. What happens if the customer already cancelled? *Default: no reminder.*
4. Can a customer turn reminders off? *Default: yes, with a link in the email.*
5. Do we remind people about bookings made the same day? *Default: no.*
```

If a question has no default, send it back. An agent that can't suggest an answer has usually not looked into the problem yet.

### Step 3: Answer by number

Write as little as you like, in `answers.txt` or in a chat message:

```text
1) let's do 48 hours, people need time to move things
2 as is
4) nah. Not for now
```

### Step 4: Keep the table

The risk of this method is the question that you skipped by accident. After a week, nobody remembers whether question 3 was your decision or a guess. So the last step is a table that keeps the two apart. An agent can write it, or this script can. Save it as `decisions.py`:

```python
import re, sys

questions = open(sys.argv[1], encoding="utf-8").read()
answers = open(sys.argv[2], encoding="utf-8").read()

asked = re.findall(r"^(\d+)\.\s+(.*?)\s*\*Default:\s*(.*?)\*\s*$", questions, re.M)
given = dict(re.findall(r"^\s*(\d+)[).:]?\s+(.+)$", answers, re.M))

print("| # | Question | Decision | Decided by |")
print("|---|---|---|---|")
for number, question, default in asked:
    answer = given.pop(number, "").strip()
    if not answer:
        print(f"| {number} | {question} | {default} | **Default, no answer** |")
    elif re.match(r"(as is|default|ok)\W*$", answer, re.I):
        print(f"| {number} | {question} | {default} | You agreed |")
    else:
        print(f"| {number} | {question} | {answer} | You |")

if given:
    sys.exit(f"These answers match no question: {', '.join(given)}")
if len(asked) != len(re.findall(r"^\d+\.", questions, re.M)):
    sys.exit("A question has no default.")
```

Run it with `python decisions.py questions.md answers.txt`:

```text
| # | Question | Decision | Decided by |
|---|---|---|---|
| 1 | When does the reminder go out? | let's do 48 hours, people need time to move things | You |
| 2 | Email, text message, or both? | email. | You agreed |
| 3 | What happens if the customer already cancelled? | no reminder. | **Default, no answer** |
| 4 | Can a customer turn reminders off? | nah. Not for now | You |
| 5 | Do we remind people about bookings made the same day? | no. | **Default, no answer** |
```

The script doesn't treat a plain "yes" as agreement. Question 5 shows why: the default is "no", so "yes" would change it. The table keeps your word as you wrote it, and a person or the agent reads it.

In my game, the agent's reply had two parts: which pull request holds each answer, and a list called "Defaults I took where there was no answer". That second list is the one to read twice.

## When to answer right away

Some questions shouldn't wait for the evening. Ask your agent to put these on top, on their own:

- Anything where the default would be expensive to undo.
- Anything that other questions depend on. If you change your mind about "email or text message", questions 4 and 5 change too.
- Anything about what you promise to a customer, such as prices, deadlines and privacy.

## What this can't do

- **It doesn't find the question nobody asked.** If the agent never thought about time zones, the list won't mention them. Reading [what the AI decided for you](../mark-what-ai-decided-for-you/) helps with that.
- **A default is still a guess.** Building on it is cheap for one day and expensive after a month. Answer within a day or two.
- **Long lists get tired answers.** My longest list had nine questions. If yours grows past that, ask the agent to put the ones that matter most on top.

## Final Thoughts

An agent that asks good questions is worth more than one that never asks. The trouble is only the timing. With one list and a default for each question, your agent keeps its pace and you keep the decisions, even when your whole answer is "nah".

If you want AI agents that move forward without deciding your business for you, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you set up the rules.
