---
title: "When Every Import Creates Duplicates: Making IDs from Names"
subtitle: "The same name gives the same ID, on every computer, every time."
description: "Import the same file twice without creating duplicates. Make each record's ID from its name with uuid5, with working Python and the traps to avoid."
date: 2026-12-23
topics: [power-platform]
---

You load a list of project statuses into a new system. One of them has a typo, so you fix the file and load it again. Now every status is there twice. Half of your records point to the old ones, and nobody can tell which is which.

The cause is the ID. Each load gave every row a new random one, so the system had no way to know that it had seen "Active" before. This article shows how to make the ID from the name, so that loading a file again updates the rows that are already there.

## The options

**Option A: Random IDs.** This is what you get when you do nothing. They are right for records that people create, such as orders, because two orders with the same text are still two orders.

**Option B: Look up each row first.** Search by name, update the row if it exists, and create it if it doesn't. This works. It needs a connection to the system while you prepare the data, and every link between two rows needs another search.

**Option C: Make the ID from the name.** A standard kind of ID, version 5, is calculated from text. You can work it out on any computer without asking the system, and links between rows are easy, because you can calculate the other row's ID too.

Option C fits data that belongs to the setup of a system: statuses, categories, countries, roles, templates and views.

## Building it

### Step 1: One function

Save this as `ids.py`. Python has everything that it needs.

```python
import uuid

# Made once with uuid.uuid4(), then never changed.
OUR_NAMESPACE = uuid.UUID("0f6f2c1a-94b7-4d53-8a5e-6f1f0f6f7c21")


def stable_id(*parts):
    """The same names always give the same id."""
    return str(uuid.uuid5(OUR_NAMESPACE, "/".join(p.strip().lower() for p in parts)))


if __name__ == "__main__":
    print(stable_id("view", "con_Project", "Overdue projects"))
    print(stable_id("view", "con_project", "overdue projects"))
    print(stable_id("form", "con_Project", "Overdue projects"))
    print(stable_id("view", "con_Project", "Late projects"))
```

The namespace is a fixed ID that belongs to you. It keeps your "Active" apart from the "Active" of anybody else who uses the same method. Make your own once, with `python3 -c "import uuid; print(uuid.uuid4())"`, and never change it, because all your IDs change with it.

```text
$ python3 ids.py
8cdb7e80-2522-5e5f-9ae6-7de858995c13
8cdb7e80-2522-5e5f-9ae6-7de858995c13
a18d8eaf-56d8-5c34-8e55-ffd9e2a3d093
25f2ccd1-afca-5094-8c8a-1dfb95ab62b3
```

The first two are the same view, written with different capital letters. The third is a form with the same name, and the first word keeps it apart from the view. The last one has a new name, so it is a new thing.

### Step 2: Load with it

This example uses SQLite, so that you can run it as it is. It adds a row when the ID is new and updates the row when it isn't.

```python
import csv
import sqlite3
import sys

from ids import stable_id

db = sqlite3.connect("crm.db")
db.execute("create table if not exists status (id text primary key, name text, sort integer)")
with open(sys.argv[1], newline="", encoding="utf-8") as f:
    for line in csv.DictReader(f):
        db.execute(
            "insert into status values (?, ?, ?) "
            "on conflict (id) do update set name = excluded.name, sort = excluded.sort",
            (stable_id("status", line["name"]), line["name"], line["sort"]),
        )
db.commit()
for found in db.execute("select id, name, sort from status order by sort"):
    print(*found)
```

The first file has three statuses. In the second file, somebody added "On hold" in the middle:

```text
$ python3 load.py one.csv
6ef21b10-eb59-571b-96a2-fa7e865c858a Planned 1
0a256cdc-c151-59a3-98d4-0b6023488e07 Active 2
3b67daa6-4377-5810-a75b-f7448c83b118 Done 3

$ python3 load.py two.csv
6ef21b10-eb59-571b-96a2-fa7e865c858a Planned 1
0a256cdc-c151-59a3-98d4-0b6023488e07 Active 2
51ed8282-49d4-5fb7-b202-b290c0234337 On hold 3
3b67daa6-4377-5810-a75b-f7448c83b118 Done 4
```

There is one new row and no duplicates. "Done" moved to fourth place and kept its ID, so every record that points to it still does.

### Step 3: Use it in Dataverse

Dataverse lets you choose the ID of a record when you create it. Its [upsert](https://learn.microsoft.com/en-us/power-apps/developer/data-platform/use-upsert-insert-update-record) request does the same as the example above: it updates the record with that ID, or creates it when there is none.

My [New-DataverseSolution](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/New-DataverseSolution) script makes all its IDs this way, for views, forms, security roles, flows and starting rows. In a test, two builds of its example gave rows with the same IDs both times, and that is what lets a second import update the first one. The test stopped at the finished files and didn't import them into Dataverse, so try it in a development environment first.

How you load the rows matters. The script's data package carries the IDs. A CSV file loaded with **Import from CSV** doesn't, so Dataverse gives each row a new random ID, and loading the file twice brings the duplicates back.

## What to watch for

- **A new name is a new thing.** Rename "Active" to "In progress" and you get a second row, while the old one stays. If names change often, give each row a short code that never changes, and make the ID from the code.
- **Decide what counts as the same name.** The function ignores capital letters and spaces at the ends. "On hold" and "On-hold" are still two names.
- **Watch the separator.** `stable_id("a/b", "c")` and `stable_id("a", "b/c")` give the same ID. If your names can contain a slash, use a separator that they can't contain.
- **These IDs aren't secret.** Anybody who knows the namespace and the name can calculate the ID. Never use them for password resets or private links.
- **It doesn't adopt old rows.** Rows that already have random IDs stay as they are. Start with a clean environment, or move the links over first.

## Doing it in another language

The method is a standard, [RFC 9562](https://www.rfc-editor.org/rfc/rfc9562), so other languages give the same answer. The same ID came out of Python, Node and .NET in a test.

.NET has one trap. It stores the first half of a GUID in a different byte order. Use `ToByteArray(bigEndian: true)` and the matching constructor, which need .NET 8 or newer. Without them you get an ID that looks right and matches nothing.

## Further enhancements

- Print the IDs that a build would create, and compare the list with the previous build. A line that disappears is a renamed item that will leave an old copy behind.
- Keep the namespace in the same file as the function, with a comment that says never to change it. An AI agent that tidies up your code should be told as well.

## Final Thoughts

Most duplicate data doesn't come from careless people. It comes from an import that couldn't recognize its own rows. If you make the ID from the name, you can run the same import as many times as you like, and that makes fixing a typo boring again.

If your imports leave duplicates behind, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find the cause and make them safe to run twice.
