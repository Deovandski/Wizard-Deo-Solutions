---
title: "When You Leave Blogger: Turning the Export into Markdown"
subtitle: "Take your posts, pages and pictures with you, and find out what gets lost before you close the door."
description: "Turn a Blogger export into Markdown files with a short Python script that also lists the drafts, embeds and old links that need your attention."
date: 2026-12-22
topics: [vibe-coding]
---

Your company blog has been on Blogger for ten years. You are building a new website, and the old posts should come along. You ask Google for a backup and get an archive with a file called `feed.atom`. You open it, and it is one enormous block of text with your posts somewhere inside.

This article shows how to turn that file into one Markdown file for each post, which most modern website tools can read, and how to get a list of everything that didn't survive the trip.

## The options

**Option A: Copy and paste.** For ten posts, this is the fastest way, and you will notice the mistakes while you do it.

**Option B: An importer from your new platform.** If you are moving to a system that reads Blogger exports, try that first.

**Option C: Convert the export yourself.** This gives you plain files that belong to you and work with any tool. It takes a short script and an evening of checking.

I used Option C when I moved the blog of my novel series to its own website. It had 33 pages, and [the script](https://github.com/Deovandski/HusbandOutWorld/blob/main/tools/import_blogger.py) converted them without changing a word. The version below is a more general one, for posts as well as pages.

## Building it

### Step 1: Get the export

In Blogger, open **Settings**, look for **Manage blog** and choose **Back up content**. It goes through Google Takeout, and [Google's help page](https://support.google.com/blogger/answer/41387) has the current steps. In the archive, the file you want is `Takeout/Blogger/Blogs/<your blog>/feed.atom`.

Keep this archive untouched. If the script gets something wrong, you can always start again.

### Step 2: Convert it

Save this as `import_blogger.py`, and install its two helpers with `pip install beautifulsoup4 markdownify`.

```python
"""Turns a Blogger export into one Markdown file per post and page.

    python import_blogger.py path/to/feed.atom content
"""
import json
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter
from pathlib import Path

from bs4 import BeautifulSoup
from markdownify import markdownify

NS = {"a": "http://www.w3.org/2005/Atom", "b": "http://schemas.google.com/blogger/2018"}
LOST = ["iframe", "script", "object", "embed", "form"]  # Markdown has no place for these
GOOGLE = re.compile(r"googleusercontent\.com|bp\.blogspot\.com")

feed, out = sys.argv[1], Path(sys.argv[2])
counts, warnings, images = Counter(), [], []

for entry in ET.parse(feed).getroot().findall("a:entry", NS):
    def text(name):
        return entry.findtext(name, default="", namespaces=NS).strip()

    kind, status, address = text("b:type"), text("b:status"), text("b:filename")
    if kind not in ("POST", "PAGE") or status != "LIVE" or not address:
        counts[f"left out: {kind or 'no type'}, {status or 'no status'}"] += 1
        continue

    soup = BeautifulSoup(text("a:content"), "html.parser")
    for tag in soup.find_all(LOST):
        warnings.append(f"{address}: <{tag.name}> {tag.get('src', '')} was lost")
    for img in soup.find_all("img"):
        link = img.parent if img.parent.name == "a" else {}
        if GOOGLE.search(link.get("href", "")):  # Blogger links each picture to a bigger copy of itself
            images.append(link["href"])
            link.unwrap()
        else:
            images.append(img.get("src", ""))
    if "blogspot.com" in str(soup):
        warnings.append(f"{address}: still links to the old blog")

    body = markdownify(str(soup), heading_style="ATX", bullets="-", strip=["script"])
    body = re.sub(r"\n{3,}", "\n\n", body).strip()
    topics = [c.get("term") for c in entry.findall("a:category", NS)]
    front = {
        "title": text("a:title"),
        "date": text("a:published")[:10],
        "topics": topics,
        "old_address": address,
    }
    lines = [f"{key}: {json.dumps(value, ensure_ascii=False)}" for key, value in front.items()]
    folder = out / ("posts" if kind == "POST" else "pages")
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / (address.strip("/").removesuffix(".html").replace("/", "-") + ".md")
    target.write_text("---\n" + "\n".join(lines) + "\n---\n\n" + body + "\n", encoding="utf-8")
    counts[f"written: {kind}"] += 1

(out / "images.txt").write_text("\n".join(dict.fromkeys(images)) + "\n", encoding="utf-8")
for name, number in sorted(counts.items()):
    print(f"{number:4}  {name}")
print("\n".join(warnings))
```

### Step 3: Read what it tells you

```text
> python import_blogger.py feed.atom content
   1  left out: COMMENT, LIVE
   1  left out: POST, DRAFT
   1  written: PAGE
   1  written: POST
/2019/03/rye-bread-is-back.html: still links to the old blog
/p/about-us.html: <iframe> https://www.youtube.com/embed/x was lost
```

This output comes from a small example blog that was made for this article, with one problem of each kind. The list is the most valuable part of the script. A converter that says "done" leaves you to discover the missing video from a customer.

- **Drafts stay behind,** so an unfinished price list doesn't end up on your new website.
- **Comments stay behind too.** They contain other people's names and words. Decide on purpose whether you want to publish them again.
- **Embedded videos and forms** have no place in Markdown. The script names each one, so you can add it back by hand.
- **Links to the old blog** need new addresses.

Each file starts with the title, the date, the topics and the old address:

```md
---
title: "Rye bread is \"back\""
date: "2019-03-04"
topics: ["Bread"]
old_address: "/2019/03/rye-bread-is-back.html"
---
```

### Step 4: Bring the pictures

The posts still show pictures from Google's servers, often in a small size. The script writes the address of the bigger copy of each one to `images.txt`.

If you use Windows, my [Download-BloggerImages](https://github.com/Deovandski/Deo-Scripts/tree/main/PowerShell/Download-BloggerImages) script does more of the work. It reads your public blog, downloads each picture at full size into a folder for its post, and writes a list of which picture belongs where. Run it while the old blog is still online.

Then change the picture addresses in the Markdown files to your own copies. Before you publish them, check that your photos [don't say where they were taken](../remove-photo-locations-from-git-history/).

### Step 5: Compare before you close the old blog

Open five old posts next to the new ones: the longest, the oldest, one with many pictures, one with a table and one with a video. Those five show you most of what can go wrong.

## What this does not do

- **It doesn't keep the look.** Colors, fonts and pictures side by side are gone, and a complicated table may need repair.
- **It doesn't move your visitors.** People and search engines still have the old addresses. If you owned the domain, use `old_address` to send each one to its new page. If your blog was on `blogspot.com`, leave it online with a note that points to the new website.
- **It doesn't know Google's plans.** The names inside the export have changed before. If the script writes zero posts, open the file and look at them.

## Further enhancements

- Let the script replace the links between your own posts, because it knows every old address.
- Keep the original HTML of each post next to the Markdown file, for the ones that need repair.
- Ask an AI agent to compare each old post with the new file and report missing sentences. Tell it to change nothing.

## Final Thoughts

Ten years of posts are worth more than the platform they sit on. Plain files will still open in ten more, whatever happens to the next platform. The conversion is an hour of work, and the list of what got lost is the part that saves you from regret.

If you have years of content in a system that you want to leave, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you take it with you.
