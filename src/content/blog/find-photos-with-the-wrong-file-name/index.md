---
title: "When a .jpg Isn't a JPEG: Catching iPhone Photos Before They Break Your Build"
subtitle: "A file name is a claim. The first twelve bytes are the evidence."
description: "Some iPhone photos arrive as HEIC files named .jpg, and website builds fail on them. Check the first bytes of every picture, and convert the wrong ones."
date: 2026-12-23
topics: [vibe-coding]
---

You add two travel photos to your website. Both are called `.jpg`, both open on your phone, and the build fails with a message about a missing decoder. You check the file names again. They are fine. The files aren't JPEGs.

This happened to my own website. iPhones save photos in a format called HEIC, and somewhere between the phone and the repository, two of them had been given a `.jpg` name without being converted. This article shows how to find such files by their first bytes, and how to turn them into real JPEGs.

## Why the build fails

A HEIC photo is compressed with HEVC, and many tools leave out the part that reads it. This website uses an image library called sharp. In a test with a HEIC file named `.jpg`, it recognized the file, and then it gave up:

```text
heif: Error while loading plugin: Support for this compression format
has not been built in: HEVC
```

The message is honest and not much help, because nobody looking at `market.jpg` thinks of HEVC.

## The options

**Option A: Change the phone.** Under **Settings**, **Camera**, **Formats**, choose **Most Compatible**, and new photos are saved [as JPEG](https://support.apple.com/en-us/116944). This is a good fix for one phone. It doesn't help with old photos or with pictures from other people.

**Option B: Rename the file to .heic.** Now the name is honest. The build still can't read it, and most browsers can't show it.

**Option C: Check the bytes and convert.** It works for any photo from anybody. You can run it before every build, so the next one never gets that far.

## Building it

### Step 1: Ask the file what it is

Almost every picture format starts with a few fixed bytes. These are the first twelve of a real JPEG and of a HEIC file that is named `.jpg`:

```text
lake.jpg     ff d8 ff e0 00 10 4a 46 49 46 00 01
market.jpg   00 00 00 1c 66 74 79 70 68 65 69 63
```

A JPEG always starts with `ff d8 ff`. In the second file, the bytes from the fifth on spell `ftypheic`: a file type, and its name.

Save this as `what_is_it.py`. It needs only Python.

```python
import sys
from pathlib import Path

HEIC = {b"heic", b"heix", b"hevc", b"hevx", b"heim", b"heis", b"mif1", b"msf1"}
NAMES = {"jpeg": {".jpg", ".jpeg"}, "png": {".png"}, "webp": {".webp"},
         "gif": {".gif"}, "heic": {".heic", ".heif"}, "avif": {".avif"}}


def kind(path):
    """What the first bytes say, whatever the file is called."""
    with open(path, "rb") as f:
        head = f.read(12)
    if head.startswith(b"\xff\xd8\xff"):
        return "jpeg"
    if head.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if head.startswith((b"GIF87a", b"GIF89a")):
        return "gif"
    if head[:4] == b"RIFF" and head[8:] == b"WEBP":
        return "webp"
    if head[4:8] == b"ftyp":
        brand = head[8:]
        return "heic" if brand in HEIC else "avif" if brand in (b"avif", b"avis") else None
    return None


if __name__ == "__main__":
    wrong = 0
    known = set().union(*NAMES.values())
    for path in sorted(Path(sys.argv[1]).rglob("*")):
        if path.suffix.lower() not in known:
            continue
        found = kind(path)
        if found is None or path.suffix.lower() not in NAMES[found]:
            print(f"{path}: named {path.suffix}, but it is {found or 'something else'}")
            wrong += 1
    print(f"{wrong} files with the wrong name")
    sys.exit(1 if wrong else 0)
```

```text
$ python3 what_is_it.py photos
photos/market.jpg: named .jpg, but it is heic
1 files with the wrong name
```

It ends with an error code when it finds something, so it also works as a check in your build. A file it doesn't recognize counts as wrong too. That catches the web page that somebody saved as `logo.png`.

### Step 2: Convert the photos

Python's picture library, Pillow, can't read HEIC by itself. A second package adds it:

```bash
pip install pillow pillow-heif
```

Save this next to the first script as `convert.py`:

```python
import os
import sys
from pathlib import Path

import pillow_heif
from PIL import Image

from what_is_it import kind

pillow_heif.register_heif_opener()

for path in sorted(Path(sys.argv[1]).rglob("*")):
    if not path.is_file() or kind(path) != "heic":
        continue
    target = path.with_suffix(".jpg")
    if target != path and target.exists():
        print(f"skipped {path}: {target.name} already exists")
        continue
    half_done = target.with_name(target.name + ".converting")
    with Image.open(path) as photo:
        photo.convert("RGB").save(half_done, "JPEG", quality=90, exif=photo.getexif(),
                                  icc_profile=photo.info.get("icc_profile"))
    os.replace(half_done, target)
    print(f"converted {path} to {target.name}")
```

```text
$ python3 convert.py photos
converted photos/harbor.heic to harbor.jpg
converted photos/market.jpg to market.jpg
```

A photo that was only named `.jpg` is replaced by a real one with the same name, so your pages don't change. A `.heic` file keeps its original, and gets a `.jpg` next to it.

Three details are there for a reason:

- **It writes to a second file first.** If the conversion fails halfway, the original is still whole. The swap at the end is a single step.
- **It never overwrites a different photo.** If `harbor.jpg` already exists next to `harbor.heic`, the script skips it and says so.
- **It doesn't turn the picture.** Phones save a photo sideways, with a note that says how to turn it. Here the library has already followed the note and reset it. Code that turns the photo again gets it wrong.

### Step 3: Run it at the right time

You can convert before every build, as my website does. For a team, it is better to check in the build and convert by hand. A build that changes files hides the problem, and a person should look at a converted photo once.

Converting replaces the original file, so commit your work first.

## What this does not do

- **It keeps the location.** The JPEG has the same hidden details as the original, and on a phone those often include where the photo was taken. [Remove the location](../remove-photo-locations-from-git-history/) before you publish.
- **It loses a little quality.** Every conversion to JPEG does. Quality 90 is hard to tell apart on a screen. Keep the original if it matters.
- **It makes bigger files, or smaller ones.** HEIC usually needs less space than a JPEG of the same quality. If your site generator resizes your pictures, this doesn't reach your visitors.
- **It ignores Live Photos.** The moving part is a separate video, and it stays behind.
- **It ran on test files here.** The samples in this article used HEIC files that were made on a computer, with a rotated photo among them. Try it on a copy of your own photos first.

## Further enhancements

- Add PDF, SVG or video to the first script. Look up the first bytes of a format before you trust a guess.
- Use the same check on a form where people upload files. The browser tells you a type, and that is often just the file name again.
- [Convert-HeicPhotos](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/Convert-HeicPhotos) is the longer version, with a dry run, a quality setting and an option to delete the originals.

## Final Thoughts

The error said HEVC, the file said JPG, and both were telling part of the truth. Looking at the first bytes takes a moment, and it settles the argument. It is a good habit for any file that comes from outside.

If your website or app stumbles over the files that people send you, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you check them at the door.
