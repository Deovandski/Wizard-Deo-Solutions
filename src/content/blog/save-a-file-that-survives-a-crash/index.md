---
title: "When the Power Goes Out While You Save: Writing Files That Survive"
subtitle: "A program was stopped 100 times. This is what was left of its file."
description: "A crash in the middle of saving can leave an empty file. Write to a second file, then swap the names, and keep one backup. Python code with a test that proves it."
date: 2026-12-23
topics: [vibe-coding]
---

A small shop keeps its open orders in one file. The program saves it after each change, and that has worked for two years. Then somebody trips over the cable at the wrong moment. The program starts again, and the list is empty.

The old orders weren't deleted by a bug. The program did what most programs do. It emptied the file, and then began to write the new content. For a short moment on every save, the only copy of your orders is half a file.

This article shows how to save in a way that always leaves a complete file behind, and how to prove it.

## The options

**Option A: Open the file and write.** It's what every tutorial shows, and what an AI agent usually writes unless you ask for more. It works until the wrong moment.

**Option B: Use a database.** SQLite is a single file, needs no server, and has solved this problem. If you store many things and search through them, use it.

**Option C: Write a new file, then swap the names.** For one file with settings, a saved game or a short list, that is enough. It's about twenty lines.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), saves everything in one file. An agent reviewed the whole project, and [the first point on its list of fixes](https://github.com/Deovandski/Sinoi-the-fisherman/issues/636) was this one. Phones close apps whenever they like, and a damaged file meant a new game.

[The change](https://github.com/Deovandski/Sinoi-the-fisherman/pull/637) did three things: write to a second file first, keep the save from before, and open that one when the newest can't be read.

The same review measured how long saving takes. After 10,000 fish, it was 69 milliseconds each time, because every fish was written again. A slow save is also a dangerous one, since there is more time for something to go wrong. The game now keeps the newest 1,000 fish in full, and only daily totals for the older ones.

## Building it

### Step 1: Save and read

Save this as `safe.py`:

```python
import json, os

def write_safely(path, data):
    text = json.dumps(data)
    with open(path + ".tmp", "w", encoding="utf-8") as f:
        f.write(text)
        f.flush()
        os.fsync(f.fileno())            # really on the disk, not only on its way
    if os.path.exists(path):
        os.replace(path, path + ".bak")
    os.replace(path + ".tmp", path)

def read_safely(path):
    for name in (path, path + ".bak"):
        try:
            with open(name, encoding="utf-8") as f:
                return json.load(f)
        except FileNotFoundError:
            continue
        except ValueError:              # damaged: keep it, and try the backup
            os.replace(name, name + ".damaged")
    return None
```

The order of the steps is everything:

1. The new content goes into `orders.json.tmp`. If the power goes out now, the real file hasn't been touched.
2. `fsync` waits until it is really on the disk. Without it, the computer may say "done" while the content is still in memory.
3. The old file becomes the backup.
4. The new file gets the real name. [Renaming happens in one piece](https://docs.python.org/3/library/os.html#os.replace), so there is never half a file with that name.

Between steps 3 and 4, there is no file with the real name for a tiny moment. That is why `read_safely` also looks for the backup when the file is missing, and not only when it's damaged.

A damaged file is kept under another name. You may want to look at it, or get something out of it.

### Step 2: A program that saves all the time

Now we want proof. This program does nothing but save. Its first argument says how. Save it as `writer.py`:

```python
import json, sys
from safe import write_safely

def write_plainly(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f)

write = {"plain": write_plainly, "safe": write_safely}[sys.argv[1]]
orders = [{"id": n, "item": "soup", "price": 7.5} for n in range(20_000)]
print("ready", flush=True)
while True:
    write("orders.json", orders)
```

### Step 3: Pull the plug

This one starts the writer, stops it at a random moment without a warning, and looks at what's left. Save it as `pull_the_plug.py`:

```python
import json, os, random, subprocess, sys, tempfile, time
from safe import read_safely

HERE = os.path.dirname(os.path.abspath(__file__))

def plain_read(path):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (ValueError, FileNotFoundError):
        return None

for how, read in (("plain", plain_read), ("safe", read_safely)):
    lost = 0
    for _ in range(50):
        with tempfile.TemporaryDirectory() as folder:
            p = subprocess.Popen([sys.executable, os.path.join(HERE, "writer.py"), how],
                                 cwd=folder, stdout=subprocess.PIPE)
            p.stdout.readline()
            time.sleep(0.3 + random.random() * 0.2)
            p.kill()                    # no goodbye, like a crash
            p.wait()
            lost += read(os.path.join(folder, "orders.json")) is None
    print(f"{how:<6} {lost} of 50 crashes lost the file")
```

```text
plain  49 of 50 crashes lost the file
safe   0 of 50 crashes lost the file
```

The first number looks terrible because this program never stops saving, so it is nearly always hit in the middle of it. Yours saves for a fraction of a second now and then. The chance is much smaller, but what you lose is the same.

### Step 4: Ask your agent about every file

There is probably more than one place in your code that saves something:

```text
List every place in this project that writes a file.
For each one: what is in it, could we create it again if it was gone, and what
happens when the program stops in the middle of writing?
Use write_safely() for the ones that we can't create again. Leave the others.
```

The second question saves work. A cache or a report can be built again, so it doesn't need any of this.

## What this can't do

- **It isn't a backup.** Both files are on the same disk. When that dies, they're both gone.
- **The backup is one save old.** You can lose the last change, but not the last two years.
- **It doesn't help against wrong content.** If your program saves an empty list on purpose, the empty list is saved very safely. After the next save, the backup is empty too.
- **Stopping a program isn't the same as a power cut.** This test covers the first. For the second, `fsync` is the important line, and nobody has cut the power here to check it.
- **Two programs at once need more.** If two of them write the same file, use a database.
- **It doesn't help when the format changes.** A complete file can still be too old for your program. [When to start supporting old data](../decide-when-you-start-supporting-old-data/) is the next question.

## Final Thoughts

Losing a file this way is rare, and it happens to somebody who did nothing wrong. Twenty lines prevent it. Look for the one file in your project that nobody could create again, and start there.

If your business depends on a file like that, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you keep it whole.
