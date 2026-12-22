---
title: "When Excel Is the Real Source: Building Web Pages from a Workbook"
subtitle: "Stop copying cells into a website. Let the build read the file."
description: "Build a web page straight from an Excel workbook with a short Python script, so a price changed in the file is the price on the website."
date: 2026-12-22
topics: [vibe-coding]
---

Somebody on your team keeps the price list in Excel. They know that file well, and it is always right. The website has the same prices, typed in by hand, and it is right on most days. When a customer points at the wrong price, nobody can say which copy was missed.

This article shows how to make the workbook the only copy, by letting the website's build read it every time.

## The options

**Option A: Copy and paste.** This works for a page that changes once a year. For anything else, it is the reason the two copies disagree.

**Option B: Move the data into a database.** You get an editing screen, permissions and history. You also ask the person who knows the data to give up the tool they are good at, and somebody has to build the replacement. For thousands of rows or several editors, that is worth it.

**Option C: Read the workbook during the build.** The file stays where it is and nobody learns anything new. A script turns it into a page and stops when something looks wrong.

My fantasy series uses Option C. Its story chronology is an Excel workbook with one sheet for each volume, 115 rows in total, and [a script](https://github.com/Deovandski/HusbandOutWorld/blob/main/tools/chronology.py) reads it on every build. When I change a date in Excel, that is the date on the website.

## Building it

The example is a bakery menu. The sheet has a note at the top, an empty row, and then a table with the headings Item, Size and Price.

### Step 1: Install the reader

```bash
pip install openpyxl
```

[openpyxl](https://openpyxl.readthedocs.io/) is a free Python library that opens `.xlsx` files. It doesn't need Excel, so it also runs on a build server.

### Step 2: Write the script

Save this as `tools/menu_page.py`:

```python
"""Builds site/menu.html from data/menu.xlsx. The workbook is only ever read."""
import html
import pathlib
import sys

import openpyxl

BOOK = "data/menu.xlsx"
HEADER = ["Item", "Size", "Price"]


def text(value):
    return "" if value is None else str(value).strip()


def read_sheet(sheet):
    rows = list(sheet.iter_rows(values_only=True))
    start = next((i for i, row in enumerate(rows)
                  if [text(v) for v in row[:3]] == HEADER), None)
    if start is None:
        sys.exit(f'{BOOK}: sheet "{sheet.title}" has no "{" | ".join(HEADER)}" row')
    items = []
    for number, row in enumerate(rows[start + 1:], start + 2):
        item, size, price = row[:3]
        if not text(item):
            break
        if not isinstance(price, (int, float)):
            sys.exit(f'{BOOK}: "{sheet.title}" row {number}: no price for {item}')
        items.append((text(item), text(size), f"${price:.2f}"))
    return items


page = ["<!doctype html>", '<html lang="en">', "<title>Menu</title>"]
for sheet in openpyxl.load_workbook(BOOK, data_only=True).worksheets:
    items = read_sheet(sheet)
    page.append(f"<h2>{html.escape(sheet.title)}</h2>")
    page.append("<table>")
    for item in items:
        page.append("<tr>" + "".join(f"<td>{html.escape(cell)}</td>" for cell in item) + "</tr>")
    page.append("</table>")
    print(f"{sheet.title}: {len(items)} items")
pathlib.Path("site/menu.html").write_text("\n".join(page) + "\n", encoding="utf-8")
```

Three details in it save trouble later:

- **It looks for the heading row.** People add notes above a table, so the script never assumes that the data starts on row 1.
- **It escapes the text.** A product called "Salt & pepper bagel" would otherwise put a broken character in your page.
- **It never writes to the workbook.** The person who owns the file can trust that it stays theirs.

### Step 3: Run it

```text
Spring menu: 4 items
```

The page now has a heading for each sheet and a table under it. Add your own layout around that, or save the rows as JSON and let your website's templates do the rest.

### Step 4: Break it on purpose

A script that reads a file made by people has to expect people. Rename the Price column to "Cost" and run it again:

```text
data/menu.xlsx: sheet "Spring menu" has no "Item | Size | Price" row
```

Leave a price empty, and you get the row to fix:

```text
data/menu.xlsx: "Spring menu" row 6: no price for Cinnamon roll
```

In both cases the build stops, so the old page stays online. A menu that is one day old is better than a menu with a missing price.

### Step 5: Put it in the build

Run the script before the step that publishes your site. In GitHub Actions, that is:

```yaml
- run: pip install openpyxl
- run: python3 tools/menu_page.py
```

To change a price, somebody now edits the workbook and uploads it to the repository. The rest happens on its own.

## What this does not do

- **It can't work out formulas.** openpyxl reads the result that Excel saved with the file. If another program wrote the file and never calculated it, the cell comes back empty. In a test, the price check above caught that.
- **It can't merge two edits.** Git shows that the workbook changed, but not which cells. One person should own the file.
- **It isn't live.** The website changes when the build runs, not when somebody presses Save.
- **It publishes only the columns you name.** That protects you on the page. If the repository is public, though, the whole workbook is public, with its hidden sheets and comments. Keep cost prices in another file.

## Further enhancements

- **Use the colors.** openpyxl can read a cell's fill. My chronology uses the colors in the workbook's legend to mark special rows, so a yellow row could mean "sold out" on your page.
- **Print what changed.** Compare the new rows with the last build, and list the differences in the pull request.
- **Check the values.** A price that doubled overnight is probably a typing mistake, and the script can ask before it publishes.

## Final Thoughts

A spreadsheet that one careful person maintains is a good source. The weak spot is the copying, so remove that and keep the spreadsheet.

If your business runs on workbooks that nobody dares to replace, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can connect them to the rest of your systems.
