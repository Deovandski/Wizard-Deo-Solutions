---
title: "When Translators Ask for the Text: Collecting Every String in Your Game"
subtitle: "One file with every sentence, that changes only when a sentence does."
description: "Collect every translatable text from a Godot game's scripts and data files into one POT file, keep it in order, and let the build notice missing ones."
date: 2026-12-23
topics: [vibe-coding]
---

Somebody offers to translate your game into Portuguese. All they need is the text. It is in forty scripts, in the list of fish, in the names of the towns, and in one message that only shows up when the bag is full. You copy what you can find into a spreadsheet. A week later you change three sentences, and the spreadsheet is wrong.

This article shows how to let a script collect the text, in a format that translators and their tools already know. My fishing game does it this way, with about 3,500 texts and 14 languages.

## The format

[gettext](https://www.gnu.org/software/gettext/) is decades old and still everywhere. It has two kinds of files:

- **A template**, `messages.pot`, with every English text and no translations. A script writes it.
- **One file for each language**, such as `pt.po`, with the same texts and their translations. People, or an AI, fill them in.

Godot [reads `.po` files directly](https://docs.godotengine.org/en/4.7/tutorials/i18n/localization_using_gettext.html). So do many other tools, and free editors such as Poedit.

## The options

**Option A: A spreadsheet.** Godot reads CSV files too. For a small game with two languages, this is enough.

**Option B: Godot's own generator.** In the project settings, under **Localization**, **Template Generation**, you list your scenes and scripts and press **Generate**. It also finds text that you typed into a scene. Try this first. Somebody has to press the button, though, and text in your own data files needs a plugin.

**Option C: A script.** It reads your scripts and your data files, and it runs in the build. It is worth it when much of the text is in data, or when nobody should have to remember the button.

## Building it

### Step 1: Mark the text

In Godot, text that should be translated goes through `tr()`. Always give it a fixed text, and fill in names and numbers afterwards:

```text
# yes
tr("You have %d pearls") % pearls

# no
tr("You have " + str(pearls))
```

In the second one, the finished sentence exists only while the game runs. No tool can find it in the code, and no translator can move the number to where their language needs it.

Text from your data goes through it as well, as `tr(fish.name)`. The script can't see the name there, so you tell it which data file and field to read.

### Step 2: Collect it

Save this as `collect_text.py` next to your `game` folder. It needs only Python. `DATA` lists the data files, and the fields in them that players see.

```python
import json
import re
import sys
from pathlib import Path

GAME = Path("game")
OUT = GAME / "i18n" / "messages.pot"
CALL = re.compile(r'\btr\(\s*"((?:[^"\\\n]|\\.)*)"\s*\)')   # tr("a fixed text")
ANY_CALL = re.compile(r'\btr\(\s*"')                       # tr(" with anything after it
DATA = {"data/fish.json": ("fish", ["name", "about"])}          # file: (list, fields to translate)

HEADER = r'''msgid ""
msgstr ""
"Content-Type: text/plain; charset=UTF-8\n"
"Content-Transfer-Encoding: 8bit\n"
'''


def escape(text):
    return text.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n").replace("\t", "\\t")


found, unreadable = {}, []
for path in sorted(GAME.rglob("*.gd")):
    name = path.relative_to(GAME).as_posix()
    for number, line in enumerate(path.read_text(encoding="utf-8").split("\n"), 1):
        if line.lstrip().startswith("#"):
            continue
        texts = CALL.findall(line)
        for text in texts:
            found.setdefault(text, set()).add(f"#: {name}")
        if len(ANY_CALL.findall(line)) > len(texts):
            unreadable.append(f"{name}:{number}: {line.strip()}")

for name, (items, fields) in DATA.items():
    for item in json.loads((GAME / name).read_text(encoding="utf-8"))[items]:
        for field in fields:
            if item.get(field):
                found.setdefault(escape(item[field]), set()).add(f"#. {name}: {item['id']}.{field}")

parts = [HEADER]
for text in sorted(found, key=lambda t: (t.casefold(), t)):
    kind = ["#, c-format"] if re.search(r"%[\d.]*[dsf]", text) else []
    parts.append("\n".join([*sorted(found[text]), *kind, f'msgid "{text}"', 'msgstr ""', ""]))
result = "\n".join(parts)

for problem in unreadable:
    print(f"can't read the text in {problem}")
if "--check" in sys.argv:
    fresh = OUT.is_file() and OUT.read_text(encoding="utf-8") == result
    print(f"{OUT}: {'up to date' if fresh else 'out of date, run collect_text.py'}")
    sys.exit(0 if fresh and not unreadable else 1)
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(result, encoding="utf-8", newline="\n")
print(f"{OUT}: {len(found)} texts")
```

It finds the texts in the scripts and in the data, and it complains about the one that it can't read:

```text
$ python3 collect_text.py
can't read the text in scripts/shop.gd:7: $Bad.text = tr("Hello " + player)
game/i18n/messages.pot: 8 texts
```

This is part of the file:

```text
#: scripts/boat.gd
#: scripts/shop.gd
msgid "Buy"
msgstr ""

#. data/fish.json: eel.about
msgid "Only bites after dark."
msgstr ""

#: scripts/shop.gd
#, c-format
msgid "You have %d pearls"
msgstr ""
```

"Buy" is used in two places and gets translated once. The comments tell the translator where a text comes from. "Only bites after dark" is much easier to translate when you know that it is about an eel.

### Step 3: Update the languages

The gettext tools do this part. `msgmerge` brings the new texts into each language and keeps what is already translated:

```bash
msgmerge --update --backup=none game/i18n/pt.po game/i18n/messages.pot
```

In the test, "Fish market" became "The fish market" after it had been translated. This is what `msgmerge` made of it:

```text
#: scripts/shop.gd
#, fuzzy
msgid "The fish market"
msgstr "Mercado de peixes"
```

It kept the old translation as a suggestion and marked it `fuzzy`. Godot doesn't show fuzzy texts, so the player sees English until somebody has looked at it.

### Step 4: Let the build check it

```bash
python3 collect_text.py --check
```

This writes nothing. It ends with an error when the template is out of date, or when a text can't be read. Now nobody can add a sentence and forget the translators.

## Why the file is so plain

Two choices were made on purpose, and both were learned from real merge conflicts.

**There are no line numbers.** Most tools write `scripts/shop.gd:42`. Add one line at the top of the script, and every number below it changes, along with the template. In my game, two open pull requests nearly always had a conflict in this file until the line numbers were removed.

**It is sorted by the English text.** Sorted by script, two people who work on the same screen add their lines in the same place. Sorted by text, new lines land all over the file, and Git can merge them by itself. [Building a merge-friendly repository](../build-a-merge-friendly-repo-for-ai-agents/) has more of these.

There is also no creation date, so the same game always gives the same file.

## What this does not do

- **It doesn't read scenes.** Text that you typed into a label in the Godot editor isn't found. Set it from a script, or use Godot's own generator.
- **It doesn't know plurals.** "1 pearl" and "2 pearls" need `tr_n()`, and some languages have more than two forms. The longer version below handles them.
- **It reads one line at a time.** It doesn't see a `tr()` call with its text on the next line.
- **It doesn't judge.** A correct file can hold a bad translation. Ask a player who speaks the language.

## Further enhancements

- Keep a short list of names and how to write them in each language, and give it to every translator, human or AI.
- Use the same idea for an app. Change the pattern in `CALL` to the function that your code uses.
- [New-GodotPot](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/New-GodotPot) is the longer version, with plurals and with rules for data files on the command line. For websites, there is [translating a static site ahead of time](../translate-a-static-site-ahead-of-time/).

## Final Thoughts

Translators can only work with what they can see. A script that finds the text answers their question every time, not only on the day they ask. The conflicts it avoids are a bonus.

If your app or game should speak more languages, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you get the text out of the code and keep it in order.
