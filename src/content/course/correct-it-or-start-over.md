---
title: "Correct It, or Start Over"
description: "Correct once with new information. If it misses twice, put everything you learned into one message and open a new chat."
level: "202"
lesson: 3
readNext: [correct-an-ai-that-misread-you]
quiz:
  - q: "What makes a good first correction?"
    right: "Something new: what it misread, and what you meant"
    wrong:
      - "The same request, word for word"
      - "\"Still wrong, try again\""
    why: "\"Still wrong\" doesn't tell the AI anything that it didn't have before."
  - q: "The AI missed twice, and every fix is ugly. What do you question?"
    right: "The route you are both on"
    wrong:
      - "Your choice of words"
      - "The AI's attitude"
    why: "When every fix is ugly, the problem is often one step earlier."
  - q: "What do you take along to a new chat?"
    right: "What was decided, what is done, and what failed"
    wrong:
      - "The whole old chat"
      - "Nothing, a clean start is best"
    why: "Put it in one message, and read it before you paste it."
---

You are twelve messages in. Every fix breaks something else. You keep going, because you already spent an hour on it.

That hour is still in the chat, and the AI reads all of it every time, wrong turns included.

## What the research says

The [study from the last lesson](https://arxiv.org/abs/2505.06120) says that models get lost in conversation, and rarely come back after a wrong turn. The authors' advice: put everything into one message, and try again in a new chat.

They didn't look at how many tries you should wait. Two is my rule of thumb, not a result.

## Real examples

**Correct it.** I asked for a small mark on a menu link, and the AI put it inside the text:

```deo
You did it wrong.

Not within the text of the header but literally like a "unread notification badge" like in iOS/android.
```

Blunt, and useful. It says what went wrong, and it names something that everybody has seen. [The next version](https://github.com/Deovandski/Deovandski/pull/611) got it.

**Question the route.** The links in my invoice emails broke when this website moved. After a few ways to patch them, I asked:

```deo
and why we couldn't use a subdomain of wizarddeosolutions.com for this?
```

No good reason. The invoices got an address of their own, and the links worked. When every fix is ugly, the problem is often one step earlier.

## How to do it

1. **First miss:** correct it with something new. What did it misread? What did you mean? "Still wrong" isn't new.
2. **Second miss:** question the route. "What are you assuming here?"
3. **After that:** start over. Send this in the old chat first:

```text
Write one message that I can paste into a new chat. Include:
- what I want, and why
- what we decided, and what is already done
- what we tried that didn't work, and why it failed
Leave out everything else.
```

Read it before you paste it. If the misunderstanding is in there, you carry it over.

## Where it stops

Don't start over because of one small mistake. A new chat also forgets everything that went right.

## Try it

Find a chat that went in circles. Write the one message that you should have sent first, and send it in a new chat.
