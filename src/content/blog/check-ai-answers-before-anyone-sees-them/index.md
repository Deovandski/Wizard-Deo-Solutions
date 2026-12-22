---
title: "When a Small Model Goes Off Script: Checking AI Answers Before Anyone Sees Them"
subtitle: "Ask for three tries, throw out the bad ones with plain code, and keep every failure as a test."
description: "Small AI models drop facts and turn answers around. See how to check every answer with plain Python, retry, and save each failure as a test."
date: 2026-12-22
topics: [ai]
---

Your support team uses a small AI model to rewrite order updates in a friendlier tone. It works well for weeks. Then a customer whose order is stuck in the warehouse gets a cheerful message saying it has shipped.

This article shows how to put a layer of plain code between the model and the reader. The idea comes from [SoundAlike](https://deovandski.github.io/HusbandOutWorld-SoundAlike/tech-specs/), a page I built that rewrites your text in the voice of a character from my light novels. It runs a small model on the visitor's own computer, so I had to assume that some of its answers would be bad.

## The usual fixes

**Option A: Improve the prompt.** Do this first, because it is free. A better prompt makes bad answers less common. It can't rule them out, and you won't know which answer is the bad one.

**Option B: Use a larger model.** This also helps, and it costs more. Sometimes you can't, because the text has to stay on your own hardware. Larger models make fewer mistakes, but they still make them.

**Option C: Ask a second model to judge the first.** This is useful for questions of tone. It doubles the cost, and you now have two models that can be wrong.

## Option D: Check with code, and try again

Many bad answers can be caught without any AI. You know what went in, so you can test what must still be true of what comes out. Ask for three answers, check each one, and show the first that passes.

### Step 1: List what must never go wrong

Write down the mistakes that would hurt. For a rewritten order update:

- The order number or an amount is missing.
- A number appears that was not in the original.
- "Has not shipped" becomes "has shipped".
- The model refuses, or talks about being an AI.
- The answer is empty or runs on for a page.

### Step 2: Turn the list into code

Save this as `checks.py`. It needs Python 3 and nothing else.

```python
import re

REFUSALS = ("as an ai", "i can't help", "i cannot help", "i'm sorry, but")
NEGATIVES = re.compile(r"\b(no|not|never|cannot|without)\b|n't\b", re.IGNORECASE)


def numbers(text):
    """Order numbers, amounts and dates, such as 4471, 129.90 or 2026-12-22."""
    return set(re.findall(r"\d+(?:[.,:/-]\d+)*", text))


def problems(answer, source):
    found = []
    if not answer.strip():
        return ["empty"]
    if any(phrase in answer.lower() for phrase in REFUSALS):
        found.append("refuses")
    lost = numbers(source) - numbers(answer)
    if lost:
        found.append(f"lost {', '.join(sorted(lost))}")
    added = numbers(answer) - numbers(source)
    if added:
        found.append(f"made up {', '.join(sorted(added))}")
    if bool(NEGATIVES.search(source)) != bool(NEGATIVES.search(answer)):
        found.append("may have turned a yes or no around")
    if not 0.3 <= len(answer) / len(source) <= 2.5:
        found.append("much shorter or longer than the source")
    return found


def pick(tries, source):
    """The first try with no problems, or None when a person should look."""
    return next((t for t in tries if not problems(t, source)), None)
```

Each check returns a reason in plain words. You will want those reasons in your logs, because they tell you what to fix in the prompt.

### Step 3: Try it on real answers

```python
from checks import pick, problems

source = "Order 4471 has not shipped yet. The refund is 129.90."
tries = [
    "Good news! Your order 4471 has shipped, and your refund is 129.90.",
    "Your order hasn't shipped yet, and we will refund you soon.",
    "Order 4471 hasn't shipped yet. You will get a refund of 129.90.",
]

for answer in tries:
    print(problems(answer, source) or "OK", "|", answer)
print("Picked:", pick(tries, source))
```

These three answers were written by hand to show the kinds of failure. The output is:

```text
['may have turned a yes or no around'] | Good news! Your order 4471 has shipped, and your refund is 129.90.
['lost 129.90, 4471'] | Your order hasn't shipped yet, and we will refund you soon.
OK | Order 4471 hasn't shipped yet. You will get a refund of 129.90.
Picked: Order 4471 hasn't shipped yet. You will get a refund of 129.90.
```

The first answer reads well and contains both numbers. A person skimming a queue of messages would probably approve it. The check caught one missing "not".

### Step 4: Decide what happens when nothing passes

`pick` returns `None` when every try fails. Choose what that means before it happens:

- **For customers:** send the original text, or pass it to a person.
- **For a draft that a colleague will read:** show the best try with a clear warning. SoundAlike does this, because a weak joke does no harm.

Set a limit on time and on the number of tries as well. Before I added one, a single text once kept a model busy for 38 minutes.

### Step 5: Keep every failure as a test

When a bad answer gets through, save it with its source and mark it as bad. Save good answers too, so that a stricter check does not start rejecting them.

```json
[
  {
    "source": "Order 4471 has not shipped yet. The refund is 129.90.",
    "answer": "Good news! Your order 4471 has shipped, and your refund is 129.90.",
    "good": false
  },
  {
    "source": "Order 4471 has not shipped yet. The refund is 129.90.",
    "answer": "Order 4471 hasn't shipped yet. You will get a refund of 129.90.",
    "good": true
  }
]
```

This test replays the saved answers through your checks:

```python
import json
from pathlib import Path

from checks import problems


def test_saved_tries():
    for path in sorted(Path("saved-tries").glob("*.json")):
        for case in json.loads(path.read_text(encoding="utf-8")):
            passed = not problems(case["answer"], case["source"])
            assert passed == case["good"], f"{path.name}: {case['answer']}"
```

Run it with `pytest`. It never calls the model, so it finishes in a moment and costs nothing. SoundAlike went through 18 rounds of fixes in four days this way, and its tests now replay more than 12,000 saved tries.

## What this can't do

- **It checks facts you can name.** It will not notice that the tone is rude or that the advice is wrong.
- **Word lists have gaps.** The "yes or no" check looks for words like "not" and "never". A sentence such as "we are still waiting to ship" can slip past it or set it off for no reason.
- **It is written for English.** Other languages need their own lists.

For health, legal or money matters, have a person approve the answer, whatever the checks say.

## Further enhancements

- **Compare meanings.** A small embedding model gives each text a set of numbers, and texts with similar meanings land close together. SoundAlike uses one to reject answers that drift too far from what you wrote.
- **Count the reasons.** If "lost a number" is your most common failure, tell the model in the prompt to repeat every number exactly.
- **Rerun it when you change models.** Collect a few hundred answers from the new model and compare how many pass.

## Final Thoughts

You can't make a language model promise anything. You can decide what reaches your customers, and most of that decision fits in forty lines of ordinary code. Begin with the mistake that would embarrass you most.

If you already have an AI feature and are not sure what it says when nobody is looking, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find out.
