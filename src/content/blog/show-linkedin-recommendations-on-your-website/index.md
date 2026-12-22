---
title: "When Your Best Reviews Are Stuck on LinkedIn: Showing Them on Your Site"
subtitle: "Use the export that LinkedIn gives you, pick by hand, and keep the private parts private."
description: "Bring your LinkedIn recommendations to your own website with a short Python script that opens one file of the export and publishes only your picks."
date: 2026-12-22
topics: [vibe-coding, rules]
---

People you worked with have written kind, specific things about you on LinkedIn. A visitor to your website will never see them, because they are at the bottom of a profile on another website, behind a sign-in. You could copy and paste them. Then you get a new one, and somebody has to remember to do it again.

This article shows how to bring them to your website from LinkedIn's own export, with your choice in the middle and without exposing the rest of that export.

## The options

**Option A: Copy and paste.** For two or three recommendations that rarely change, this is fine.

**Option B: A tool that reads your profile page.** It is automatic until LinkedIn changes the page. LinkedIn also [doesn't allow software](https://www.linkedin.com/help/linkedin/answer/a1341387/prohibited-software-and-extensions?lang=en) that collects data from its pages.

**Option C: The export that LinkedIn gives you.** You can ask LinkedIn for a copy of your data. One of its files has your recommendations, word for word.

The recommendations on [my own website](https://deovandski.github.io/Wizard-Deo-Solutions/) come from Option C. One of them arrived after the export, so it was typed in from the page, and the import knows not to show it twice later.

## Before you start: what is in that file

The export is not a list of recommendations. It is a copy of your account, and it can include private messages and the contact details of other people. That decides three things:

- **It never goes into Git.** Add it to `.gitignore` before you download it. Git keeps old files, so a mistake can't be fixed by deleting it afterwards.
- **The script opens one file and no other.**
- **An AI agent gets the script, and not the archive.** It can write and test the import with made-up data.

## Building it

### Step 1: Ask for the export

On LinkedIn, open your settings and look under **Data privacy** for a way to get a copy of your data. The archive comes by email, and the larger one can take a day or two. The link in the email stops working after a few days, so download it when it arrives.

Then add this to `.gitignore`:

```text
*LinkedInDataExport*
review.md
found.json
```

### Step 2: Write the import

Save this as `recommendations.py`. It needs Python 3.8 or newer and nothing else.

```python
"""Puts the LinkedIn recommendations that you pick on your website.

    python recommendations.py review export.zip    writes review.md, for you to tick
    python recommendations.py publish              writes recommendations.json from the ticks
"""
import csv
import hashlib
import io
import json
import re
import sys
import zipfile
from pathlib import Path

REVIEW, FOUND, SITE = Path("review.md"), Path("found.json"), Path("recommendations.json")
WANTED = "Recommendations_Received"
COLUMNS = ["First Name", "Last Name", "Job Title", "Text", "Status"]


def read_export(path):
    """Opens one file in the archive. The rest holds messages and contacts, and stays closed."""
    with zipfile.ZipFile(path) as archive:
        names = [n for n in archive.namelist() if Path(n).name.startswith(WANTED) and n.endswith(".csv")]
        if len(names) != 1:
            sys.exit(f"Expected one {WANTED} file in the export and found {len(names)}.")
        rows = csv.DictReader(io.StringIO(archive.read(names[0]).decode("utf-8-sig")))
        missing = [c for c in COLUMNS if c not in (rows.fieldnames or [])]
        if missing:
            sys.exit(f"LinkedIn changed the file. Missing: {', '.join(missing)}. Found: {rows.fieldnames}")
        return list(rows)


def review(path):
    shown = {r["id"] for r in json.loads(SITE.read_text("utf-8"))} if SITE.exists() else set()
    found, lines, hidden = [], [], 0
    for row in read_export(path):
        if row["Status"].strip().upper() != "VISIBLE":
            hidden += 1  # hidden on your profile, so not a candidate for your website
            continue
        name = f"{row['First Name']} {row['Last Name']}".strip()
        text = row["Text"].strip()
        key = hashlib.sha256(f"{name}|{text}".encode()).hexdigest()[:10]
        found.append({"id": key, "name": name, "position": row["Job Title"].strip(), "text": text})
        tick = "x" if key in shown else " "
        lines.append(f"- [{tick}] {key} **{name}**, {row['Job Title']}\n\n  > " + text.replace("\n", "\n  > "))
    FOUND.write_text(json.dumps(found, ensure_ascii=False, indent=1), "utf-8")
    REVIEW.write_text("\n\n".join(lines) + "\n", "utf-8")
    print(f"{len(found)} to look at in {REVIEW}, {hidden} hidden on your profile and left out.")


def publish():
    picked = set(re.findall(r"^- \[[xX]\] ([0-9a-f]{10}) ", REVIEW.read_text("utf-8"), re.M))
    chosen = [r for r in json.loads(FOUND.read_text("utf-8")) if r["id"] in picked]
    SITE.write_text(json.dumps(chosen, ensure_ascii=False, indent=1) + "\n", "utf-8")
    print(f"{len(chosen)} on the website.")


if sys.argv[1:2] == ["review"] and len(sys.argv) == 3:
    review(sys.argv[2])
elif sys.argv[1:] == ["publish"]:
    publish()
else:
    sys.exit(__doc__)
```

### Step 3: Make your list

```text
> python recommendations.py review Basic_LinkedInDataExport.zip
2 to look at in review.md, 1 hidden on your profile and left out.
```

Recommendations that you have hidden on your profile are not offered. You had a reason to hide them, and a script shouldn't forget it for you.

### Step 4: Pick by hand

Open `review.md` and put an `x` in the box of each one that you want to show:

```md
- [x] b718e25698 **Sample Person One**, Sample Manager

  > Made-up text with a comma, a "quote" and
  >
  > a second paragraph.
```

Nothing is ticked the first time. The easy design would show everything and let you remove what doesn't fit. But these are other people's words, with their names, and they were written for LinkedIn. Choose them on purpose, and tell the person before you publish.

### Step 5: Publish

```text
> python recommendations.py publish
1 on the website.
```

This writes `recommendations.json` with a name, a position and the text. Your website reads that file. Next year, run the same steps with a new export. What you already show is ticked.

## Showing them honestly

- **Don't change the words.** If one is too long, show the beginning and a way to read the rest.
- **Say who wrote it, and leave out what they didn't agree to.** My website shows the name and the position. It doesn't say how we know each other.
- **Don't translate them silently.** They are quotes. On the translated pages of my website, they stay in their original language.

## What this does not do

- **It depends on LinkedIn's file.** LinkedIn doesn't publish a description of it. If a column is missing, the script stops and says which one, because an empty review is worse than none.
- **A changed text counts as a new one.** If someone edits their recommendation, it isn't ticked in your next list.
- **It shows only what is in the newest export.** One that you typed in by hand has to be added again. My own import keeps those, and it is [public](https://github.com/Deovandski/Wizard-Deo-Solutions/blob/main/docs/LINKEDIN.md).

The outputs above come from made-up people. My website uses a longer version of this script, which has worked with a real export.

## Further enhancements

- Let your CI fail when a file with the name of the export is in the repository.
- Do the same with your best posts. They are in another file of the larger archive.
- Ask for a recommendation when a project ends well. No script helps with that part.

## Final Thoughts

The words that convince a new client were already written, by people who had no reason to flatter you. They deserve a place where clients can find them, and the people who wrote them deserve some care on the way there.

If your proof is spread over websites that you don't control, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you bring it home.
