---
title: "When the Generator Is Almost Right: Patching Files Another Tool Writes"
subtitle: "Change the output safely, and find out on the day the tool changes."
description: "Fix the files that an export tool writes, every time it runs. The script changes exact text only, can run twice, and stops when the tool's output changes."
date: 2026-12-23
topics: [vibe-coding]
---

A tool exports your report, your game or your documentation as a website. The result is good, except for three lines. The page has the wrong language, there is no description, and visitors keep seeing yesterday's version. You fix the three lines by hand. The next export writes the old ones back.

This article shows how to make those fixes with a small script after every export. The interesting part isn't the replacing. It is what happens a year later, when an update of the tool changes its output and your fix no longer fits.

## Where this comes from

My fishing game is made with Godot, which can export a game as a web page that also works offline. Its offline part answered from the saved copy first. After a new release, players could still get the old game. The game needed the opposite: the newest version first, and the saved copy for bad connections. Godot writes that file itself, on every export.

## The options

**Option A: Fix the output by hand.** It works once. The export runs again on Tuesday.

**Option B: Change the tool.** Look for this first. Many tools have a template or a setting for the part you need, and then you should use it. If they don't, you would have to keep your own copy of the tool and update it forever.

**Option C: Search and replace after the export.** One line of `sed` in your build does it. When the text isn't there, `sed` changes nothing and reports nothing. The build stays green, and the old problem is back.

**Option D: Search and replace that can say no.** The same idea, with a few rules around it. That is what we build here.

## The rules

1. **Look for the exact text, and expect it exactly once.** If it is missing, the tool has changed. If it is there twice, you don't know which one you are changing.
2. **Write nothing until every change has worked.** A half-patched export is worse than the original, because it looks finished.
3. **Allow a second run.** If the new text is already there, say so and move on.
4. **Say why.** Each change has a reason next to it. In a year, somebody has to decide whether it is still needed.

## Building it

### Step 1: The script

Save this as `patch_export.py`. It needs only Python. The list at the top is the part that you change.

```python
import difflib
import sys
from pathlib import Path

# file, the exact text the tool writes, what we want instead, and why
PATCHES = [
    ("index.html",
     '<html lang="xx">',
     '<html lang="en">',
     "screen readers need the real language"),
    ("index.html",
     "</title>",
     '</title>\n  <meta name="description" content="Sales by region, updated every night.">',
     "the text that search engines and chats show"),
    ("worker.js",
     "event.respondWith(caches.match(event.request).then((saved) => saved || fetch(event.request)));",
     "event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));",
     "the newest version first, the saved copy only when offline"),
]


def patch_all(folder):
    """Work out every change first. Returns {path: (old text, new text)} and a report."""
    texts, report, problems = {}, [], []
    for name, before, after, why in PATCHES:
        path = folder / name
        if path not in texts:
            if not path.is_file():
                problems.append(f"{name} is missing")
                continue
            old = path.read_text(encoding="utf-8")
            texts[path] = (old, old)
        old, new = texts[path]
        if after in new:
            report.append(f"already done  {name}: {why}")
        elif new.count(before) == 1:
            texts[path] = (old, new.replace(before, after))
            report.append(f"changed       {name}: {why}")
        else:
            problems.append(f"{name}: expected this text once, found it {new.count(before)} times:\n    {before}")
    return texts, report, problems


folder, dry_run = Path(sys.argv[1]), "--dry-run" in sys.argv
texts, report, problems = patch_all(folder)
if problems:
    print("The tool's output has changed. Nothing was written.", *problems, sep="\n  ")
    sys.exit(1)
for path, (old, new) in texts.items():
    if dry_run:
        print(*difflib.unified_diff(old.splitlines(), new.splitlines(), path.name, path.name, lineterm="", n=0), sep="\n")
    elif new != old:
        path.write_text(new, encoding="utf-8", newline="\n")
print(*report, sep="\n")
```

The check for "already done" comes before the check for the old text, and the order matters. The second patch keeps `</title>` and adds a line after it. The other way around, each run would add one more description.

### Step 2: Look before you change anything

```text
$ python3 patch_export.py out --dry-run
--- index.html
+++ index.html
@@ -2 +2 @@
-<html lang="xx">
+<html lang="en">
@@ -4,0 +5 @@
+  <meta name="description" content="Sales by region, updated every night.">
--- worker.js
+++ worker.js
@@ -2 +2 @@
-  event.respondWith(caches.match(event.request).then((saved) => saved || fetch(event.request)));
+  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
changed       index.html: screen readers need the real language
changed       index.html: the text that search engines and chats show
changed       worker.js: the newest version first, the saved copy only when offline
```

This is also what you want to show a colleague in a review: the difference, and the reason for each line.

### Step 3: Run it, and run it again

The first run without `--dry-run` writes the files. The second one has nothing to do:

```text
$ python3 patch_export.py out
already done  index.html: screen readers need the real language
already done  index.html: the text that search engines and chats show
already done  worker.js: the newest version first, the saved copy only when offline
```

### Step 4: Break it on purpose

Now pretend that the tool had an update. Its worker uses `??` where it had `||` before. It is one small change that no human would notice:

```text
$ python3 patch_export.py out
The tool's output has changed. Nothing was written.
  worker.js: expected this text once, found it 0 times:
    event.respondWith(caches.match(event.request).then((saved) => saved || fetch(event.request)));
```

The script ends with an error, so the build stops. The changes to `index.html` would still have worked, and they weren't written either. You read the new worker, decide whether your patch is still needed, and update one line.

Do this test with your own list. A check that has never failed might not be able to.

### Step 5: Put it in the build

Run the script right after the export, in the same command or workflow. If it is a separate step that people have to remember, you are back at Option A.

## What this does not do

- **It doesn't understand the file.** It compares text. If the tool renames a function somewhere else, your patch can still fit and no longer do its job. Test the result as well.
- **It isn't for large changes.** Five short patches are easy to follow. When you replace half of a file, write your own file instead.
- **It doesn't replace asking.** If the fix would help everybody, report it to the people who make the tool. The best patch is the one that you can delete.
- **Check the license.** You are publishing a changed version of somebody else's code. Most build tools allow that for their output, but look it up.

## Further enhancements

- Write down which version of the tool the patches were made for, and print it in the error message.
- Pin the tool to that version, so that an update happens when you choose it. [Checking every program your build downloads](../check-every-program-your-build-downloads/) shows how.
- [Update-GodotWebExport](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/Update-GodotWebExport) is the script for Godot, with the network-first worker and a few more fixes. It was written for the export of Godot 4.7.

## Final Thoughts

Every project has a place where two tools almost fit together. A small patch is a fine way to close the gap. Just make sure that it speaks up when it stops working, because you will have forgotten about it by then.

If your build depends on fixes that only one person remembers, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you turn them into steps that run by themselves.
