---
title: "When Deleting the Photo Isn't Enough: Removing GPS Locations from Git History"
subtitle: "Your repository remembers where every picture was taken, even after you fix it."
description: "Phone photos can carry the exact place they were taken. Find them, remove the location without touching the picture, and clear the old copies from Git."
date: 2026-12-22
topics: [agensi]
---

You publish a few photos on your website. One is of your garden. Hidden in the file are the coordinates of your home, because your phone saves the location with every picture. You notice, remove the location, and publish again. The old file is still in your Git history, where anyone who can copy the repository can read it.

This article shows how to find photos with a location, remove it without touching the picture, clear the old copies, and stop it from happening again. I had to do this for my own website.

## The usual fixes

**Option A: Turn off location in the camera app.** Do this if you like. It helps with future photos and does nothing for the ones you already published.

**Option B: Export the photos again without the extra data.** Most photo editors can do this. It usually compresses the picture a second time and may drop the date as well. The old copies stay in Git.

**Option C: Clean the files, then the history.** This takes three commands for the files and a careful half hour for the history.

## Part 1: Clean the files

You need [ExifTool](https://exiftool.org), which is free and runs on Windows, macOS and Linux.

### Step 1: Find the photos

```bash
exiftool -r -if '$GPSLatitude' -p '$Directory/$FileName  $GPSPosition' photos
```

In a test folder with two pictures, one of them had a location:

```text
photos/garden.jpg  46 deg 52' 37.92" N, 96 deg 47' 23.28" W
```

On Windows, use double quotes in the Command Prompt instead of single quotes.

### Step 2: Remove the locations

This changes the files in place. Keep a copy of any photo whose location you want for your own albums.

```bash
exiftool -r -overwrite_original "-gps:all=" "-xmp:geotag=" photos
```

The picture itself is not compressed again. In the test, every pixel was the same before and after, and the date was still there.

### Step 3: Check and commit

Run the command from Step 1 again. When it lists no photos, commit and push the clean files.

## Part 2: Clear the history

### Step 4: Decide whether it is worth it

This step rewrites your repository for everyone. Commit numbers change, open pull requests break, and every copy on every computer has to be replaced. GitHub recommends it [only for data that can't be revoked or replaced](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository), such as personal information. A home address fits that. A photo of a public monument probably doesn't.

If you go ahead, make a backup first, merge or close open pull requests, and ask everyone to stop pushing.

### Step 5: List the old copies

You need `git-filter-repo` version 2.47 or later (`pip install git-filter-repo`). Work in a fresh mirror and not in your normal folder:

```bash
git clone --mirror https://github.com/you/your-site.git
cd your-site.git

# Photos that are in use now, on any branch or tag
for ref in $(git for-each-ref --format='%(refname)' refs/heads refs/tags); do
  git ls-tree -r "$ref"
done | grep -iE '\.jpe?g$' | awk '{print $3}' | sort -u > keep.txt

# Every version of every photo there has ever been
git rev-list --objects --all | grep -iE '\.jpe?g$' | awk '{print $1}' | sort -u > all.txt

# The difference: old versions only
comm -23 all.txt keep.txt > drop.txt
wc -l drop.txt
```

Be aware of what this includes. `drop.txt` holds every old version of every JPEG, with or without a location, and every JPEG you have deleted. If you want any of them, save them first. If an old branch or tag still uses a photo with a location, that photo is kept, so clean or delete those branches before you start.

### Step 6: Rewrite and compare

```bash
git ls-tree -r main > before.txt
git filter-repo --sensitive-data-removal --strip-blobs-with-ids drop.txt
git ls-tree -r main | diff before.txt - && echo "Current files unchanged"
```

Continue only if you see `Current files unchanged`. Until this point nothing has left your computer, and you can delete the folder and start over.

### Step 7: Push, and finish the job on GitHub

```bash
git push --force --mirror origin
```

GitHub refuses to update the parts that belong to old pull requests, and that is expected. The old commits can still be reached there, so [ask GitHub Support to remove them](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository#fully-removing-the-data-from-github). The page lists what they need from you.

Then have everyone delete their copy and clone the repository again. One push from an old copy brings the photos back.

Steps 1 to 6 were tested on a small sample repository for this article. Try them on a copy of yours before you do it for real.

## Part 3: Stop it from happening again

Add a check that fails when a photo has a location. In GitHub Actions:

```yaml
- run: sudo apt-get update && sudo apt-get install -y libimage-exiftool-perl
- run: |
    found=$(exiftool -q -r -if '$GPSLatitude' -p '$Directory/$FileName' photos || true)
    if [ -n "$found" ]; then
      echo "These photos have a location:"
      echo "$found"
      exit 1
    fi
```

A check in GitHub runs after the push, when the photo is already in the history. Run the same command on your computer before you commit, and use this one as a safety net.

## What this can't fix

Copies that someone has already downloaded, forks, search engine caches and web archives are out of reach. Treat the location as known if the photo was public for long.

A picture can also give away a place without any coordinates. A street sign or a view from a window may be enough.

## Further enhancements

- **Clean on arrival.** My website removes locations from new photos before every build, so nobody has to remember.
- **Look at other formats.** ExifTool can read HEIC, PNG and video files too. Test on a copy first.
- **Resize at the same time.** Old full-size originals are often what makes a repository heavy.

## Final Thoughts

Fixing the current file feels like the end of the job, and with Git it is only the first half. Clean the files today, because that takes five minutes. Then decide with a clear head whether the history is worth rewriting.

If you would like an AI agent to find the photos and write the clean-up plan for you to approve, I published a skill for it: [Photo Privacy Cleanup](https://www.agensi.io/skills/photo-privacy-cleanup).
