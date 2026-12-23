---
title: "When a Bug Takes Three Weeks to Reach: Preparing the Moments You Need to Test"
subtitle: "Build the situation in code, and be there in one click."
description: "Some screens only appear after weeks of use. Build those moments in code, check them on every change, and open them with one click. Python example included."
date: 2026-12-23
topics: [ai, vibe-coding]
---

Your subscription service sends an email three days before a renewal, and it stops the account after three failed payments. Does the page for a stopped account look right? To see it, you would have to sign up, and then wait for a month with a card that doesn't work.

So nobody looks at it. The people who do see that page are customers whose card failed, on a day when they are already annoyed.

This article shows how to build such moments in code, so that you or your AI agent can open them whenever you like.

## The options

**Option A: Change the clock, or the database, by hand.** It works once. You forget one field, and then you are testing a situation that can't exist.

**Option B: Keep a copy of a real customer.** It is realistic. It also has a real person's data in it, and it stops working when your database changes.

**Option C: Write a small function for each moment.** It starts with a brand-new customer and changes only what the moment needs. It is created fresh every time, so it can't get old.

## Where this comes from

The good ending of my open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), comes on day 3,333. Nobody can play that long to check a button. There are also loan sharks, who act only if you owe them money for a certain number of days.

I asked for "pre-made save files tied to a few days before major circumstances and endings", plus "a save with tons of money, and another with tons of debt". [This is what I got](https://github.com/Deovandski/Sinoi-the-fisherman/pull/324), as a list of buttons in the game's debug menu:

![The debug menu of the game. Under Story, it has buttons for each scene, such as Intro, Game over and Good ending. Under Ready-made saves, it has buttons such as 3 days before the good ending, Before the sharks' threat, Tons of money and Tons of debt](./ready-made-saves.png)

One detail in the description is the reason why this still works today:

> **They're built in code from a fresh game**, not stored as files, so they never go stale when the save format changes.

The format of a saved game has changed dozens of times since then. Files would have broken the first time.

Notice that most of them are *a few days before* something. You want to see the step into the moment, and the screen after it.

## Building it

### Step 1: The thing that you test

This is a very small subscription service. Save it as `shop.py`:

```python
"""A tiny shop, just big enough to have moments that are hard to reach."""
from dataclasses import dataclass, field
from datetime import date, timedelta


@dataclass
class Subscription:
    started: date
    paid_until: date
    failed_payments: int = 0
    orders: list = field(default_factory=list)

    def status(self, today):
        if self.failed_payments >= 3:
            return "stopped"
        if today > self.paid_until:
            return "late"
        if (self.paid_until - today).days <= 3:
            return "renews soon"
        return "active"


def new_customer(today):
    return Subscription(started=today, paid_until=today + timedelta(days=30))
```

### Step 2: One function for each moment

Save this as `moments.py`:

```python
from datetime import timedelta
from shop import new_customer


def renews_in_three_days(today):
    """Three days before the renewal: the reminder email goes out tonight."""
    customer = new_customer(today)
    customer.paid_until = today + timedelta(days=3)
    return customer, "renews soon"


def card_failed_twice(today):
    """Two payments failed. The next one stops the subscription."""
    customer = new_customer(today)
    customer.paid_until = today - timedelta(days=6)
    customer.failed_payments = 2
    return customer, "late"


def stopped(today):
    """Three payments failed: what does this person see?"""
    customer, _ = card_failed_twice(today)
    customer.failed_payments += 1
    return customer, "stopped"


def ten_years_of_orders(today):
    """The customer whose page is slow."""
    customer = new_customer(today)
    customer.orders = [today - timedelta(days=n) for n in range(3650)]
    return customer, "active"


MOMENTS = [renews_in_three_days, card_failed_twice, stopped, ten_years_of_orders]
```

Every function starts with `new_customer`. When you add a field to the customer next month, all of the moments have it too. The line in quotes says what the moment is for, and we use it as the label in a moment.

`stopped` is built on `card_failed_twice`. That is how it happens in real life, so it can't skip a step.

### Step 3: Check that each one is what it says

A ready-made moment that is slightly wrong is worse than none, because you will trust it. Each function also returns the status that it expects. Save this as `check_moments.py`, and run it with your tests:

```python
import sys
from datetime import date
from moments import MOMENTS

today = date.today()
wrong = 0
for build in MOMENTS:
    customer, expected = build(today)
    found = customer.status(today)
    wrong += found != expected
    print(f"{'ok   ' if found == expected else 'WRONG'}  {build.__name__:<22} {found:<12} {build.__doc__}")
sys.exit(1 if wrong else 0)
```

```text
ok     renews_in_three_days   renews soon  Three days before the renewal: the reminder email goes out tonight.
ok     card_failed_twice      late         Two payments failed. The next one stops the subscription.
ok     stopped                stopped      Three payments failed: what does this person see?
ok     ten_years_of_orders    active       The customer whose page is slow.
```

Now somebody decides that "renews soon" starts two days before the renewal, not three. The check says so:

```text
WRONG  renews_in_three_days   active       Three days before the renewal: the reminder email goes out tonight.
```

Either the moment is out of date, or the change broke the reminder. In both cases, you want to know today.

### Step 4: Put them behind buttons

A list in code helps developers. A list of buttons helps everybody. Ask your agent for a page that only exists on your test system:

```text
Add a page /test/moments/ that lists every function in moments.py as a button,
with its description next to it.
- A press creates that customer and logs me in as them.
- Show a clear banner on every page while I'm one of them, and a "Back to my
  own account" button.
- The page must not exist on the live site. Add a check to the build that
  fails if it does.
```

The "Back" button matters. In my game, loading one of these keeps a copy of your own saved game, and "Restore my save" brings it back. Otherwise people are afraid to press anything.

### Step 5: Add one for every sad moment

It is natural to prepare the nice ones. The others are more important:

- the first visit, with nothing in any list
- the customer with 3,650 orders
- the card that fails, once and three times
- the account that was cancelled yesterday, and the one that comes back
- the name with 60 letters, and the name with two

Then add a line to your rules file: "A new screen that only shows up in a special situation gets a moment for it, in the same change." In my game, [this is a rule](https://github.com/Deovandski/Sinoi-the-fisherman/blob/main/CLAUDE.md) too: a new story scene gets its debug button, and a new big moment gets its save.

## Your AI agent needs them even more

You might remember how to get to that page. An agent starts every session without a memory of it. With a moment, it opens the page, takes a screenshot, and sees what it changed. Without one, it reads the code and tells you that it "should work".

## What this can't do

- **It can't replace the real path once.** Before a release, somebody should go through a real renewal with a real test card. The moment shows you the page, and not whether customers ever reach it.
- **It only holds what you thought of.** When a customer reports a situation that isn't on the list, add it.
- **Keep it away from live data.** A button that creates customers doesn't belong on your live system.

## Final Thoughts

The screens that nobody can reach are the ones that nobody has checked. Pick the one that you are least sure about, write ten lines that take you there, and have a look. You may be the first person to see it.

If there are corners of your software that nobody has seen in years, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you open the door.
