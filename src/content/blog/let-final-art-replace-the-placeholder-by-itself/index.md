---
title: "When the Pictures Come Last: Letting Final Art Replace the Placeholder"
subtitle: "Two folders with the same names, and nobody has to touch the code."
description: "Build with placeholder pictures today, and let your designer's files take over the moment they arrive. Two folders, one function and a check, in Python."
date: 2026-12-23
topics: [ai, vibe-coding]
---

Your new online shop is ready, except for the pictures. The photographer comes next month. Until then, there are gray boxes with "photo here", and somebody has written `placeholder_final2.png` in eleven places in the code.

When the photos arrive, they come in three deliveries. They have other names and other sizes. A developer spends two days on replacing them, one by one. A gray box stays on the page for terms and conditions until a customer finds it.

This article shows how to prepare for that day, so that a delivered picture appears by itself.

## The options

**Option A: Wait for the pictures.** Nothing has to be replaced. Nothing can be tried either.

**Option B: Replace them in the code when they come.** Each delivery is a task for a developer, and nobody knows what's still missing.

**Option C: Two folders with the same names.** The app looks in the final folder first. If the picture isn't there yet, it takes the placeholder. A delivery is only files.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), runs on placeholder art, and an illustrator is going to replace it over time. I didn't want the two of us to wait for each other, so I asked for a way of working: a folder for the illustrator, a pull request for each delivery, and

> From a game standpoint when compiling prefer the Illustrator version if it exists over the placeholder

[What came out](https://github.com/Deovandski/Sinoi-the-fisherman/pull/438) has a few details that I'd use anywhere:

- **Same path, same name.** `placeholder/characters/sinoi.png` becomes `illustrations/characters/sinoi.png`. There is no list to maintain.
- **Half a delivery can't break anything.** An animation is two files, a picture and a description. The new one counts only if both are there.
- **The status shows itself.** As soon as a file arrives, the game's list of pictures says "Illustrator WIP". It says "done" only when I have approved it.
- **The original is never touched.** If a size is wrong, the tools report it. They don't "fix" the art.

So far, the folder is empty, and the game runs all the same. That's the point.

## Building it

### Step 1: Two folders

```text
placeholder/header.png
placeholder/team.png
placeholder/products/bread.png
placeholder/products/soup.png
final/
```

Make the placeholders in the right size from the beginning. They are your order to the designer: this many pictures, with these names, this large. An AI agent can create them with the size written on each.

### Step 2: One function

Save this as `art.py`:

```python
import os

PLACEHOLDER, FINAL = "placeholder", "final"

def find(name):
    """The designer's picture if it is there, else the placeholder."""
    final = os.path.join(FINAL, name)
    return final if os.path.exists(final) else os.path.join(PLACEHOLDER, name)
```

Every place in your app that shows a picture asks this function:

```text
find("products/soup.png")  ->  final/products/soup.png
find("team.png")           ->  placeholder/team.png
```

This only works if there are no exceptions, so let your agent do the boring part:

```text
Find every place that loads a picture from placeholder/.
Change each of them to find() from art.py. Don't change anything else.
Then add a check to the build that fails when "placeholder/" appears in the
code anywhere but in art.py and check_art.py.
```

### Step 3: Check the delivery

Files that come from people have typing mistakes in their names, and sizes that are almost right. Save this as `check_art.py`:

```python
import os, struct, sys
from art import PLACEHOLDER, FINAL

def size(path):
    """Width and height of a PNG, from its first bytes."""
    with open(path, "rb") as f:
        head = f.read(24)
    if head[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    return struct.unpack(">II", head[16:24])

def pictures(folder):
    return {os.path.relpath(os.path.join(where, name), folder).replace(os.sep, "/")
            for where, _, names in os.walk(folder) for name in names if name.endswith(".png")}

wrong = 0
waiting, done = pictures(PLACEHOLDER), pictures(FINAL)
for name in sorted(done):
    if name not in waiting:
        print(f"NO SUCH PICTURE  {name}")
        wrong += 1
    elif size(f"{FINAL}/{name}") != size(f"{PLACEHOLDER}/{name}"):
        print(f"OTHER SIZE       {name}: {size(f'{FINAL}/{name}')}, should be {size(f'{PLACEHOLDER}/{name}')}")
        wrong += 1
    else:
        print(f"final            {name}")
for name in sorted(waiting - done):
    print(f"placeholder      {name}")
print(f"{len(done & waiting)} of {len(waiting)} pictures delivered")
sys.exit(1 if wrong else 0)
```

This is a delivery of three pictures:

```text
OTHER SIZE       header.png: (1600, 900), should be (1600, 400)
NO SUCH PICTURE  products/Bread-v2.png
final            products/soup.png
placeholder      products/bread.png
placeholder      team.png
2 of 4 pictures delivered
```

The soup is fine, and it's already in the shop. The header has the wrong shape and would have pushed the page down. "Bread-v2.png" doesn't replace anything, because nothing has that name. Without the check, the designer would believe that the bread was delivered, and you would believe that it wasn't.

The two placeholder lines are your list of what's still missing. Nobody has to keep it up to date.

### Step 4: Let designers deliver on their own

They shouldn't need a developer, and they don't need to know Git by heart. Write one page with the steps. If they use an AI assistant, write a page for that as well. The important lines are the limits:

```markdown
- Only add or change files in final/.
- Use exactly the name and folder of the placeholder.
- Run check_art.py. If a size is wrong, say so. Never resize or redraw a picture.
- New versions keep the same name. Git remembers the old ones.
```

The third line is there because assistants like to help. A resized drawing looks fine to them and wrong to the person who drew it.

## What this can't do

- **It checks sizes, and not taste.** Somebody has to look at each picture on the page, at least once.
- **Not everything is one to one.** If the designer wants two pictures where you planned one, that is a conversation and a change in the code.
- **Browsers keep old pictures.** A new version with the same name may not show up at once. Many build tools solve this by adding a code to the file name.
- **PNG only.** For photos in JPEG or WebP, use a library such as Pillow to read the size.

## Final Thoughts

Placeholders aren't embarrassing. They're a promise about size and place, and the final art only has to keep it. Agree on the names on the first day, and the last picture can arrive on the evening before the launch without anybody calling a developer.

If your project is waiting for somebody else's files, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you keep going until they come.
