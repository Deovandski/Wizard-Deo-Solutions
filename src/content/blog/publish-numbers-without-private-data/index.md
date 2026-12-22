---
title: "When You Want the Numbers but Not the Private Data: Building Safe Exports"
subtitle: "Write down what each export keeps and what it never keeps, and let the build check it."
description: "Turn a private export into numbers you can publish. Keep one list of what each export keeps, and fail the build when a file holds anything else."
date: 2026-12-22
topics: [rules, vibe-coding, ai]
---

You want a chart of your busiest months on the website. The shop system has an Export button, and the file it gives you has every order, with the customer's name, email and city. The chart needs two numbers for each month. The quickest way to build it is to put the whole file next to the page, and that is how private data ends up in a public repository.

This article shows how to keep the private file on your own computer, publish only the numbers, and have the build check that nothing else got in.

## The options

**Option A: Call the service from the page.** The numbers are always fresh. The page also needs a key, and anything a page can read, a visitor can read too. The chart breaks whenever the service is down.

**Option B: Commit the export and hide the private columns.** The page looks right, and the names are still in the file. Deleting them later doesn't help much, because Git keeps the old version.

**Option C: A script that keeps only what you list.** You download the export, run a script, and commit a small file with the totals. The website reads that file and never talks to the shop.

My personal website uses Option C for [nine exports](https://github.com/Deovandski/Deovandski/blob/main/DATA-PULLS.md), including Steam, GitHub and Google. Each one is listed in a single file that says what the script keeps and what it never keeps. For Steam, it keeps the name of each game and the minutes played, and never the key.

## Building it

### Step 1: Write the promise first

Before any code, save this as `data/exports.json`:

```json
[
  {
    "name": "Shop orders",
    "source": "The shop's Orders page, Export to CSV",
    "command": "python3 tools/orders.py ~/Downloads/orders.csv",
    "writes": "data/orders-by-month.json",
    "keeps": ["month", "orders", "total"],
    "never": "names, emails, cities, order numbers"
  }
]
```

`keeps` is for the check in Step 3. `never` is for people. When you ask an AI assistant to change the script, it reads this file too, and the limits are already written down.

### Step 2: Reduce the export

Save this as `tools/orders.py`. It reads the file from your Downloads folder, so the export itself never enters the project:

```python
"""Turns the shop's order export into monthly totals."""
import collections
import csv
import datetime
import json
import pathlib
import sys

orders, totals = collections.Counter(), collections.Counter()
with open(sys.argv[1], encoding="utf-8-sig", newline="") as export:
    for row in csv.DictReader(export):
        month = row["Date"][:7]
        orders[month] += 1
        totals[month] += round(float(row["Total"]) * 100)

rows = [{"month": m, "orders": orders[m], "total": totals[m] / 100} for m in sorted(orders)]
result = {"exported": datetime.date.today().isoformat(), "rows": rows}
pathlib.Path("data/orders-by-month.json").write_text(json.dumps(result, indent=1) + "\n")
print(f"{sum(orders.values())} orders in {len(rows)} months")
```

It builds new rows from the totals. It does not copy a row and delete columns, because then a column that the shop adds next year would be published on its own.

With five sample orders, it prints `5 orders in 2 months` and writes this:

```json
{
 "exported": "2026-12-22",
 "rows": [
  {
   "month": "2026-10",
   "orders": 2,
   "total": 36.5
  },
  {
   "month": "2026-11",
   "orders": 3,
   "total": 72.0
  }
 ]
}
```

The date is part of the file, so the page can say how old the numbers are.

### Step 3: Check the result

Save this as `tools/check_exports.py`:

```python
"""Fails when a published data file holds a field that exports.json doesn't list."""
import json
import pathlib
import sys

problems = []
for export in json.loads(pathlib.Path("data/exports.json").read_text()):
    data = json.loads(pathlib.Path(export["writes"]).read_text())
    extra = set(data) - {"exported", "rows"}
    for row in data["rows"]:
        extra |= set(row) - set(export["keeps"])
    if extra:
        problems.append(f'{export["writes"]} holds {", ".join(sorted(extra))}, which isn\'t agreed')
    print(f'{export["name"]}: exported {data["exported"]}, {len(data["rows"])} rows')
if problems:
    sys.exit("\n".join(problems))
```

Now suppose somebody asks an assistant to "add the customers to the monthly data". The script changes, the page works, and the check says no:

```text
Shop orders: exported 2026-12-22, 2 rows
data/orders-by-month.json holds customers, which isn't agreed
```

You can still decide to allow it. You would have to add `customers` to the list, in a change that somebody reads.

### Step 4: Run it before each commit and in the build

```yaml
- name: Published data holds only what was agreed
  run: python3 tools/check_exports.py
```

Run the same command on your own computer before you commit. The build only sees a file after it was pushed, and in a public repository that is already too late.

### Step 5: Keep the export out by name

Add the usual file names to `.gitignore`, in case somebody saves the export in the wrong folder:

```text
orders*.csv
*export*.zip
```

## What this does not do

- **It checks names, not values.** An email address inside a field called `month` would pass. Look at the file before you commit it.
- **Small numbers can still point to a person.** If a month has one order, its total is what that customer paid. Leave out groups that are too small, or join them together.
- **The numbers are only as fresh as your last run.** That suits a chart of months. It doesn't suit stock levels.
- **It isn't legal advice.** If you handle customer data, ask someone who knows the rules that apply to you.

## Further enhancements

- **Show the list on your website.** Mine has a page with a card for each export, built from the same file, so visitors can read what is kept.
- **Round what you keep.** A month says less than a day, and a region says less than a street.
- **Name an owner and a schedule.** An export that nobody runs turns into an old number that looks new.

## Final Thoughts

The safest private data is the data that never entered the project. Decide what you keep before you write the script, and let the build hold you to it.

If you want numbers from your business systems on a page without the risk, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can set it up with you.
