---
title: "Correct It, or Start Over"
description: "Correct once with new information. If it misses twice, put everything you learned into one message and open a new chat."
level: "202"
lesson: 3
readNext: [correct-an-ai-that-misread-you]
---

You are twelve messages in. Every fix breaks something else, and the AI keeps bringing back an idea that you rejected an hour ago. You keep going, because you have already spent an hour on it.

That hour is still in the chat, and the AI reads all of it every time, wrong turns included.

## What the research says

The [study from the last lesson](https://arxiv.org/abs/2505.06120) has a name for this: models get lost in conversation. Once they take a wrong turn, they rarely come back. The authors give two tips to people who use chatbots. Try again in a new conversation, and put everything into one message before you do.

The study didn't look at how many tries you should wait. Two is my rule of thumb, not a result.

## A real example

When this website moved to a new home, the links in my invoice emails broke. They still pointed to the old address. The AI and I went through a few ways to patch the links. Then I asked this:

```deo
and why we couldn't use a subdomain of wizarddeosolutions.com for this?
```

There was no good reason why not. The invoices got an address of their own, billing.wizarddeosolutions.com, and the links worked.

I didn't correct the patch. I questioned the route. When every fix is ugly, the problem is often one step earlier.

## How to do it

**The first miss:** correct it with something new. "Still wrong" isn't new. Name what it misread, what you meant and what must stay. I once asked for a small mark on a menu link, and the AI put it inside the text. This was my answer:

```deo
You did it wrong.

Not within the text of the header but literally like a "unread notification badge" like in iOS/android.
```

It's blunt, and it still helps. It says what went wrong, and it names something that everybody has seen on a phone. [The next version](https://github.com/Deovandski/Deovandski/pull/611) put the badge on the corner.

**The second miss:** ask about the route. "What are you assuming here?" and "Why can't we do X instead?" are both good.

**After that:** start over. Send this in the old chat first:

```text
Write one message that I can paste into a new chat. Include:
- what I want, and why
- what we decided, and what is already done
- what we tried that didn't work, and why it failed
Leave out everything else.
```

Read it before you paste it. If the misunderstanding is in there, you will carry it over.

## Where it stops

Don't start over because of one small mistake in a long piece of good work. A new chat also forgets everything that went right.

## Try it

Find a chat that went in circles. Write the one message that you should have sent at the beginning, and send it in a new chat.
