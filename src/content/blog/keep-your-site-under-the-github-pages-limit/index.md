---
title: "When Your Website Is Too Big to Deploy: Finding the Photos Nobody Sees"
subtitle: "How a 1.25 GB website became 180 MB without removing a single photo from its pages."
description: "Get an Astro website under the 1 GB GitHub Pages limit. Find the original photos your build copies by accident, remove them, and check the size on every build."
date: 2026-12-22
topics: [vibe-coding]
---

You add photos to your website for months and everything works. Then one day the deploy fails because the site is too big. That makes no sense to you, because your pages only show small copies of those photos, and they load quickly.

This article shows how to find the pictures that are in your build and on none of your pages, how to remove them, and how to get a warning before it happens again.

## What happened to my website

GitHub Pages has [a limit of 1 GB](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) for a published site. In November, [my personal website](https://deovandski.com/) reached 1.25 GB. It is built with Astro, which makes small copies of each photo for the pages. The full-size originals were in the build as well, some of them around 11 MB each, and no page used them.

After those originals were left out, the same website was 180 MB.

## The options

**Option A: Shrink the photos before you add them.** This helps in any case, because it also keeps your repository small. It depends on everyone remembering to do it, and you lose the originals unless you keep them somewhere else.

**Option B: Move the pictures to another service.** Storage services have room for far more than 1 GB. You also get another account, another bill, and another company that sees your visitors. For a site that really has gigabytes of pictures to show, this is the right answer.

## Option C: Leave out what no page uses

### Step 1: Find out what is taking the space

Build the site and list the biggest files. For Astro, look in `dist/_astro`:

```bash
npx astro build
du -sh dist
ls -lS dist/_astro | head
```

If you see `.jpg` files of several megabytes next to small `.webp` files with the same name, you have this problem.

### Step 2: Fix the cause

Astro normally leaves an original out when only its small copies are used. In a test with Astro 7.4 and three photos of 8 MB, the original stayed in the build as soon as the code read the photo's own address, called `src`:

```js
// This keeps the 8 MB original in the build, even if no page uses `full`.
const photo = { full: image.src, small: await getImage({ src: image, width: 800 }) };

// This leaves it out.
const photo = { small: await getImage({ src: image, width: 800 }) };
```

One line like that in a shared gallery component adds every photo on the site. If you want a large version for a photo viewer, make one with `getImage` and a width of about 1800 instead of linking to the original.

### Step 3: Add a safety net

You won't catch every case by reading code. [Remove-UnusedBuildImages](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/Remove-UnusedBuildImages) reads all the finished pages, scripts and styles, and lists each picture that none of them mention. It is a Python script with nothing to install. Start with a dry run:

```bash
python3 tools/Remove-UnusedBuildImages.py dist --dry-run
```

For the test with three photos, it printed:

```text
unused: _astro/bridge.DONc4oMI.jpg (8.1 MB)
unused: _astro/harbor.B0nJLwDq.jpg (8.1 MB)
unused: _astro/market.CVB_36lo.jpg (8.1 MB)
would remove 3 unused pictures (24 MB); the site would go from 25 MB to 1.2 MB.
```

When the list looks right, run it without `--dry-run` after every build. In `package.json`:

```json
"scripts": {
  "build": "astro build && python3 tools/Remove-UnusedBuildImages.py dist"
}
```

It only deletes from the finished build. The photos in your source folder are not touched.

### Step 4: Fail before GitHub does

Add a step that stops the build at 800 MB, so you have time to act. If your site is built into another folder, change `dist`:

```yaml
- name: Check the size of the site
  run: |
    size=$(du -sm dist | cut -f1)
    echo "The site is $size MB."
    if [ "$size" -gt 800 ]; then
      echo "::error::The site is $size MB. GitHub Pages stops at 1 GB."
      exit 1
    fi
```

## What this does not do

- **It can't see names that are put together while the page runs.** If a script builds `"photo-" + number + ".jpg"`, that picture looks unused. This is why the dry run comes first.
- **It doesn't make your repository smaller.** The originals are still in Git, and GitHub recommends keeping that under 1 GB too.
- **It doesn't make pages faster.** Nobody was downloading those files. For speed, [set a page weight budget](../set-a-page-weight-budget/).

## Further enhancements

- **Look at what you copy for each language.** If your site is translated, make sure that all the languages share one folder of pictures.
- **Lower the quality of the largest copies.** On my website, going from quality 80 to 72 for 724 large copies saved another 53 MB.
- **Check for missing pictures as well.** [Test-StaticSite](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/Test-StaticSite) checks that every picture on every page exists, which is a good test to run right after you delete some.

## Final Thoughts

A build folder is easy to ignore, because everything on the pages looks fine. Open yours once and sort it by size. The largest files in it may be ones that no visitor has ever seen.

If your website has outgrown the place it lives in, [get in touch](https://www.wizarddeosolutions.com/).
