---
title: "When You Forgot to Take Screenshots: Photographing an Old Version from Git"
subtitle: "The code is still there, so the pictures are too."
description: "Take screenshots of your website as it was months ago. Check out an old commit in a temporary folder, open it, photograph it, and leave your work alone."
date: 2026-12-23
topics: [vibe-coding]
---

You are writing a page about how far the project has come. You have the numbers and the dates. What you don't have is a picture of the first version, because on the day it was finished, nobody thought of taking one.

It isn't lost. Every version is in Git, and a program that ran then can usually run again. This article shows how to photograph an old version without touching the work you have open.

I needed this for [the history page](https://deovandski.github.io/Sinoi-the-fisherman/history.html) of my fishing game. These are its home screens in version 0.1 and version 0.4. The left one was taken from the old code, when the game had already moved on to a later version.

![Two phone screens side by side. The first is a plain dark menu titled Sinoi the Fisherman with buttons such as Fish test and Export save. The second has pixel art of a sunset, a logo and a man fishing from a boat](./home-screen-then-and-now.png)

## The options

**Option A: Check out the old commit.** `git checkout v0.1` turns your folder back in time. Git refuses when that would overwrite your changes, so you put them away first, and have to remember to bring them back.

**Option B: Clone the repository again.** It is safe and simple. For a big project with a long history, it is also slow, and you do it for every version.

**Option C: A second folder on the same repository.** Git calls it a [worktree](https://git-scm.com/docs/git-worktree). It has the files of one commit, it shares the history with your normal folder, and it doesn't notice your open changes.

## Building it

This version photographs a website, because most readers have one. It needs Python, Git and Chrome or Chromium, and nothing to install.

### Step 1: The script

Save it as `old_shots.py`, and list the pages that you want in `PAGES`.

```python
import http.server
import shutil
import subprocess
import sys
import tempfile
import threading
from functools import partial
from pathlib import Path

PAGES = {"home": "index.html"}                   # picture name: page in the site
CHROME = shutil.which("chromium") or shutil.which("google-chrome") or "chrome"


def run(*words):
    return subprocess.run(words, check=True, capture_output=True, text=True, timeout=120).stdout


def photograph(site, out):
    missing = [page for page in PAGES.values() if not (site / page).is_file()]
    if missing:
        sys.exit(f"this version has no {', '.join(missing)}")
    handler = partial(http.server.SimpleHTTPRequestHandler, directory=site)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    out.mkdir(parents=True, exist_ok=True)
    for name, page in PAGES.items():
        run(CHROME, "--headless", "--hide-scrollbars", "--window-size=1280,800",
            f"--screenshot={(out / name).resolve()}.png",
            f"http://127.0.0.1:{server.server_port}/{page}")
    server.shutdown()


for wanted in sys.argv[1:]:
    commit = run("git", "rev-parse", "--short", "--verify", wanted + "^{commit}").strip()
    with tempfile.TemporaryDirectory() as folder:
        old = Path(folder) / "site"
        run("git", "worktree", "add", "--detach", str(old), commit)
        try:
            photograph(old, Path("history") / wanted)
        finally:
            run("git", "worktree", "remove", "--force", str(old))
    print(f"{wanted} ({commit}): pictures in history/{wanted}")
```

On Windows and macOS, `chrome` usually isn't a command. Put the full path to the program in `CHROME` instead.

### Step 2: Run it

The test site has two versions, and a change that isn't committed yet. Run the script from inside your repository:

```text
$ python3 old_shots.py v0.1 v0.2
v0.1 (e5e8cf1): pictures in history/v0.1
v0.2 (b508524): pictures in history/v0.2

$ git worktree list
/home/me/shop  b508524 [main]

$ git status --short
 M index.html
?? history/
```

Both pictures show their own version. The open change is in neither of them, and it is still there afterwards. The second folder is gone.

## Why it is built this way

- **`--detach` keeps your branches clean.** The worktree looks at a commit, not at a branch, so nothing you do there can move one.
- **The cleanup is in `finally`.** The folder is removed even when a page is missing or Chrome fails. A forgotten worktree isn't dangerous, but Git remembers it. `git worktree prune` clears the list.
- **It uses a small web server.** Opening the file directly would break pages that load their styles from `/css`. The server picks a free port, so it doesn't collide with the one you have running.
- **It stops when a page doesn't exist.** Without that check, you would get a neat picture of "File not found" and maybe publish it.

## When the project needs a build

Many sites have to be built first. Add the build after the worktree is made, and photograph its output folder instead:

```python
subprocess.run(["npm", "ci"], cwd=old, check=True)
subprocess.run(["npm", "run", "build"], cwd=old, check=True)
photograph(old / "dist", Path("history") / wanted)
```

This is where old versions fight back. They may want an older Node, or a package that is no longer published. Try the version you need most, and give it a time limit. Only build old code that you trust, because installing packages runs other people's scripts.

For my game, the pictures also needed test data. A screen with an empty journal shows nothing. So each version has its own small script that makes up a saved game and opens the screens, written for the code of that day. A script written for today's code would fail, because the names have changed since.

## What this does not do

- **It can't bring back a server.** A page that gets its data from a service shows today's data, or an error. Use sample data.
- **It shows today's browser.** The page may have looked slightly different in the browser of that time.
- **It isn't proof.** You made these pictures afterwards. On a public page, say so if it matters to the reader.

## Further enhancements

- Take pictures at phone size too, by adding a second window size.
- Write the commit into your list of versions, so that anybody can take the same picture again. [Building a history page from Git](../build-a-history-page-from-git/) shows such a list.
- Photograph the version before your change and the version after it, and put both in the pull request.
- [Capture-GodotScreens](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/Capture-GodotScreens) does the same for games made with Godot, and can put a banner on each picture.

## Final Thoughts

The best time to take a screenshot is the day you finish a version. The second best is any day after that, as long as the code still runs. Do it soon, because it gets harder every year.

If you have years of work and nothing to show for it, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you bring the old versions back long enough for a picture.
