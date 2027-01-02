---
title: "When Nobody Knows Why It's 50: Keeping the Numbers You Tune in a Data File"
subtitle: "One place for every number, and a mark on the ones that were only a guess."
description: "Move prices, limits and waiting times out of the code into one file, mark the ones that are only a guess, and try a change before you make it. Python included."
date: 2027-01-02
topics: [vibe-coding]
---

Shipping is free from 50. You want to try 40 for a month. It should take a minute.

The 50 is in the cart. It's also in an email, in a banner, and in a test. Nobody remembers who picked it, or why. Maybe it was you, after a long look at your orders. Maybe an AI agent needed a number while it was building the cart, and 50 looked about right.

This article shows how to keep numbers like that in one file, how to mark the ones that were only a guess, and how to see what a new number does before your customers do.

## The options

**Option A: Leave the numbers in the code.** It's quick on the first day. Every change after that needs somebody who can read the code, and a search for all the other places.

**Option B: Build a settings page.** The right choice when people change a number every week. It also needs a login, a database, and a record of who changed what.

**Option C: One data file next to the code.** Each number has a name, a value, and a note on where it came from. The code only reads it. Changes go through the same review as everything else, and git remembers them.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), is mostly numbers: how fast a minigame runs, what a fish sells for, how long a loan lasts. AI agents write the code under my architecture, and they need a number in every feature, long before I can know if it's a good one. So two rules apply. The numbers go into data files, and a number that the AI came up with is marked as its first guess.

On January 1, 2027, 30 of the game's 66 data files had at least one of those marks. That isn't a problem. It's a list of what I still have to try.

Two changes show what it's good for:

- **A minigame was too easy.** I wrote "Scale up beat notes speed by 20%. Too easy right now". [The change](https://github.com/Deovandski/Sinoi-the-fisherman/pull/416) was one line in a data file, plus a test and a note. No code was touched.
- **Two prices were only guesses.** The shop sold two items for 20 and 25. Later, the written lore of the game's world had real prices for both: 8 and 6. [The guesses were replaced](https://github.com/Deovandski/Sinoi-the-fisherman/pull/1010), and the file now says where the new prices come from. A third item in the same shop has no official price yet, so its note still says that it's a guess.

## Building it

The example is a small shop. The same four files work for appointment lengths, late fees, or how many days you wait before a reminder.

### Step 1: Put the numbers in one file

Save this as `settings.json`:

```json
{
  "free_shipping_from":   {"value": 50,   "min": 20,  "max": 200, "from": "Maria, 2026-11-02", "why": "Most orders are around 40. This invites one more item."},
  "shipping_fee":         {"value": 6.5,  "min": 0,   "max": 20,  "from": "price list of the parcel service, 2026"},
  "regular_from_orders":  {"value": 5,    "min": 1,   "max": 50,  "from": "guess"},
  "regular_discount":     {"value": 0.05, "min": 0,   "max": 0.2, "from": "guess", "why": "5% is what many shops do."}
}
```

`from` is the important part. It names a person, a document, or it says `guess`. A reason in `why` helps whoever wants to change the number next year. `min` and `max` catch typing mistakes.

### Step 2: Let the code read them

Save this as `shop.py`. There isn't a single price in it:

```python
import json

def load(path="settings.json"):
    """Every number by its name. The code below never writes one out."""
    with open(path, encoding="utf-8") as f:
        return {name: entry["value"] for name, entry in json.load(f).items()}

def total(goods, orders_before, s):
    """What a customer pays: the goods, less the discount for regulars, plus shipping."""
    if orders_before >= s["regular_from_orders"]:
        goods *= 1 - s["regular_discount"]
    shipping = 0 if goods >= s["free_shipping_from"] else s["shipping_fee"]
    return round(goods + shipping, 2)

if __name__ == "__main__":
    s = load()
    for goods, orders_before in [(40, 0), (52, 0), (52, 8)]:
        print(f"goods {goods}, {orders_before} orders before: pays {total(goods, orders_before, s)}")
```

```text
goods 40, 0 orders before: pays 46.5
goods 52, 0 orders before: pays 52
goods 52, 8 orders before: pays 55.9
```

Look at the last two lines. We'll come back to them.

### Step 3: List the guesses

Save this as `check_settings.py`, and run it in your build:

```python
import json, sys

with open("settings.json", encoding="utf-8") as f:
    settings = json.load(f)

wrong = []
for name, entry in settings.items():
    if not entry.get("from"):
        wrong.append(f"{name}: say where this number comes from, or write \"guess\"")
    if not entry["min"] <= entry["value"] <= entry["max"]:
        wrong.append(f"{name}: {entry['value']} is outside {entry['min']} to {entry['max']}")

guesses = [name for name, entry in settings.items() if entry.get("from") == "guess"]
print(f"{len(guesses)} of {len(settings)} numbers are still a guess: {', '.join(guesses)}")
for line in wrong:
    print("WRONG ", line)
sys.exit(1 if wrong else 0)
```

```text
2 of 4 numbers are still a guess: regular_from_orders, regular_discount
```

Somebody who types 5 and means 5% gets stopped:

```text
2 of 4 numbers are still a guess: regular_from_orders, regular_discount
WRONG  regular_discount: 5 is outside 0 to 0.2
```

The first line is the useful one. Those are the numbers to look at when you have real orders. When you have decided on one, write your name and the date in place of `guess`. Do it even if the number stays the same, because now somebody has looked at it.

### Step 4: Try a number before you change it

Numbers have neighbors. Save this as `what_if.py`, with orders that look like your own:

```python
import sys
from shop import load, total

# Orders like those of a normal week: (goods, orders before)
WEEK = [(18, 0), (32, 2), (38, 0), (41, 6), (44, 1), (52, 0), (52, 9), (90, 12)]

name, value = sys.argv[1], float(sys.argv[2])
now = load()
if name not in now:
    sys.exit(f"There is no number called {name}.")
then = {**now, name: value}

print(f"{'goods':>5}  {'orders before':>13}  {'pays now':>8}  {'would pay':>9}")
before = after = 0
for goods, orders in WEEK:
    a, b = total(goods, orders, now), total(goods, orders, then)
    before, after = before + a, after + b
    print(f"{goods:>5}  {orders:>13}  {a:>8.2f}  {b:>9.2f}{'' if a == b else '  <'}")
print(f"{'all':>5}  {'':>13}  {before:>8.2f}  {after:>9.2f}")
```

Here is free shipping from 40, without changing any file:

```text
$ python what_if.py free_shipping_from 40
goods  orders before  pays now  would pay
   18              0     24.50      24.50
   32              2     38.50      38.50
   38              0     44.50      44.50
   41              6     45.45      45.45
   44              1     50.50      44.00  <
   52              0     52.00      52.00
   52              9     55.90      49.40  <
   90             12     85.50      85.50
  all                   396.85     383.85
```

Free shipping from 40 brings in 13 less on these eight orders. Whether it also brings more orders is something that only your customers can tell you.

The table shows something else. Two people bought goods for 52. The new customer pays 52.00. The regular, who has ordered nine times, pays 55.90. The 5% discount takes the order below 50, so the regular loses the free shipping. Neither number is wrong. Together, they punish your best customers.

My minigame had the same kind of surprise. With 20% more notes a second, a good player also filled the meter faster, so the harder version was easier to win. The game has a computer player for its tests, and it gave this away: it started to win at a level where it used to lose. Each note now fills about 20% less, and only the speed has changed.

### Step 5: Tell your agent

```markdown
## Numbers somebody may want to change
- Prices, limits, waiting times and percentages go in settings.json, never
  in the code.
- Every number has a "from". If nobody gave you the number, write "guess".
  Never write a person's name next to a number they didn't choose.
- Don't change a number that has a person's name next to it. Propose the
  new one, with the output of what_if.py.
- In your summary, list the guesses that you added.
```

The second rule matters most. Without it, a guess looks exactly like a decision a week later. It's the same idea as [marking what the AI decided for you](../mark-what-ai-decided-for-you/), for numbers.

## Which numbers belong in the file

- **Yes: a number that somebody could argue about.** Prices, limits, days, percentages, how many items to show.
- **No: a number that is a fact.** An hour has 60 minutes. Nobody will tune that.
- **No: a number that only makes sense inside one calculation.** If you can't give it a name that the owner of the business would understand, leave it in the code.
- **No: anything secret.** Passwords and keys don't go in this file, because it's in git.

Waiting times deserve a second look, because some people need longer than others. [Give people more time in one place](../give-people-more-time-in-one-place/) is about those.

## What this can't do

- **It can't change a rule.** "Check for free shipping before taking off the discount" is code. The file only holds the numbers that the rule uses.
- **It doesn't tell you the right number.** It makes trying one cheap.
- **A change still needs a deploy.** If somebody in the office has to change a price at 5 PM, you need the settings page after all. The file is a good start for it.
- **The eight orders are made up.** Use a real week of yours, without the names.

## Final Thoughts

Every project starts with guesses, and an AI makes more of them per hour than anybody before. There is nothing wrong with a guess that says it's one. Put the numbers where you can see them, mark the ones that nobody has chosen, and go through the list once you know more.

If your business runs on numbers that nobody can explain, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find them and put them in one place.
