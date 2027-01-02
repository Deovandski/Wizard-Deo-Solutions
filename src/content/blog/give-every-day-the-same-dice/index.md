---
title: "When Random Should Be the Same for Everybody: Rolling Dice From the Date"
subtitle: "Daily offers, fair tests and slow roll-outs, without storing anything."
description: "Pick a random daily offer that survives a reload, or show a new feature to 10% of customers and always the same ones. A few lines of Python and no database."
date: 2026-12-23
topics: [vibe-coding]
---

Your lunch place has a "surprise soup of the day" on its website. A customer sees pumpkin and tells a colleague. The colleague opens the page and sees lentil. The first one reloads and now it's tomato.

The website picks a random soup each time that somebody looks. What you wanted was one surprise per day, and the same one for everybody.

You could store today's soup in a database, with a job that picks a new one at midnight. This article shows a simpler way: dice that always fall the same way for the same day.

## The options

**Option A: Roll each time.** One line of code. Every reload is a new roll, and customers learn to reload until they like the result.

**Option B: Roll once, and store it.** It's correct. You now have a database, a job at midnight, and a question about what happens when the job doesn't run.

**Option C: Work the roll out from the date.** The same date always gives the same number, on every server and on every phone. There is nothing to store.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), has weather, market prices and events on the road. They are random, but they come from the day and the place. If you don't like today's prices, closing the game and opening it again won't help you.

A code review found one roll that didn't follow this: whether the loan sharks come tonight. I decided to turn the habit [into a rule](https://github.com/Deovandski/Sinoi-the-fisherman/issues/636):

> Let's solidify the concept of same rolls in every game. Gives an interesting concept of 'redoing the past' rather than starting fresh.

So when you start a new game, day 12 has the same weather as before. You know what's coming, and you can choose differently. A technical detail became part of the story.

Not everything follows the date. Which fish bites, and how big it is, stays really random. The rule says which is which: **what the world decides comes from the day and the place. What you do in the moment doesn't.**

## Building it

### Step 1: Dice with a name

Save this as `dice.py`:

```python
import hashlib

def roll(*what):
    """A number from 0 to 1 that depends only on its name."""
    text = "|".join(str(part) for part in what)
    first = hashlib.sha256(text.encode()).digest()[:8]
    return int.from_bytes(first, "big") / 2**64

def pick(things, *what):
    return things[int(roll(*what) * len(things))]
```

A *hash* turns any text into a very large number. The same text always gives the same number, and a tiny change in the text gives a completely different one. We squeeze that number between 0 and 1, which is what normal dice functions give you.

Don't use Python's own `hash()` for this. For text, it gives different numbers every time that you start Python.

### Step 2: The soup of the day

Save this as `shop.py`:

```python
from datetime import date, timedelta
from dice import roll, pick

SOUPS = ["tomato", "lentil", "pumpkin", "chicken"]

start = date(2027, 1, 4)
for city in ("Fargo", "Austin"):
    week = [pick(SOUPS, "soup", start + timedelta(days=d), city) for d in range(5)]
    print(f"{city:<8}{', '.join(week)}")
```

```text
Fargo   pumpkin, chicken, pumpkin, lentil, chicken
Austin  chicken, chicken, pumpkin, chicken, tomato
```

Run it again tomorrow, or on another computer, and you get the same two lines.

The first part of the name, `"soup"`, says what the roll is for. Always include that. Without it, the soup and the dessert would use the same number, and pumpkin soup would come with the same dessert every time.

### Step 3: Show something new to 10% of your customers

The same dice solve a more expensive problem. You have a new checkout, and you want to try it with a few customers first. Add this to the file:

```python
def sees_new_checkout(customer, percent):
    return roll("new-checkout", customer) * 100 < percent

customers = range(10_000)
ten = {c for c in customers if sees_new_checkout(c, 10)}
thirty = {c for c in customers if sees_new_checkout(c, 30)}
print(len(ten), "customers at 10%,", len(thirty), "at 30%")
print("everybody from the first group is still in:", ten <= thirty)
```

```text
951 customers at 10%, 2971 at 30%
everybody from the first group is still in: True
```

Nobody jumps between the old checkout and the new one, because a customer's number never changes. When you go from 10% to 30%, the first group stays in, and others are added.

It isn't exactly 1,000 customers. Dice are like that.

### Step 4: Write the rule down

When an AI agent needs something random, it uses the normal random function, and in most projects that is right. If yours works like this, say so in the rules file:

```markdown
## Random
- Anything that all visitors should see the same (offers, soup of the day, who is
  in a test) uses roll() from dice.py. The first part of the name says what it's for.
- Never use random() for those, and never the time of day.
- Things that belong to one visit, such as a confetti animation, use random().
```

And add a test that calls it twice and compares. In my game, the test for the loan sharks fails if somebody puts the normal random function back.

## Where to be careful

- **Everybody can know tomorrow's result.** Whoever reads your code can work it out. That's fine for soup. Never use this for prizes, passwords, or anything with money in it.
- **"Today" depends on where you are.** At 11 pm in Fargo, it's already tomorrow in Lisbon. Decide which clock counts, and use that one.
- **Changing the list changes the past.** When you add a fifth soup, most days get a different one, including last Tuesday. If the history matters, store it.
- **It repeats itself.** Look at Austin: chicken twice in a row. Real dice do that as well, but people don't believe it. If you don't want repeats, shuffle the list once per week with the same trick, and go through it in order.
- **Tests need the same trick.** A test with random numbers should get the same ones each time. [Giving every test its own dice](../fix-a-test-that-fails-at-random/) shows how.

## Final Thoughts

"Random" can mean two things. Sometimes you want a surprise for each person, and sometimes one surprise for all of them. Ask which one it is before you or your agent writes the line, because both look the same until two customers compare their screens.

If your systems sometimes give two answers to the same question, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you get back to one.
