---
title: "When the Same Button Exists in Five Websites: Building Parts You Can Copy"
subtitle: "Make each part stand on its own, and find out which copies have fallen behind."
description: "How to build website parts that survive being copied between projects, with an Astro example and a script that shows which copies are out of date."
date: 2026-12-22
topics: [vibe-coding, rules]
---

You ask an AI agent for a photo viewer in your new website. It builds a good one. You already had a good one, in the website from last spring, with the fix for the iPhone that took an evening to find. Now you have two photo viewers, and only one of them has the fix.

This article shows how to build website parts that can be copied as they are, how to get your agents to look for them first, and how to see which copies have fallen behind.

## The options

**Option A: Build it again.** An AI makes this cheap, and that is the trap. You pay in the small fixes, which every version has to earn for itself.

**Option B: Publish a package.** One source, version numbers, and an update command. It is the right choice for a team with many projects. For one developer with a handful of websites, each fix becomes a release, and each website still has to take the update.

**Option C: Copy the file, and keep track.** Each part is a single file that needs nothing from its website. Copying it takes seconds, and each project can change its own copy.

I use Option C. My personal website has a [folder with more than 90 parts](https://github.com/Deovandski/Deovandski/tree/main/src/components/reusable), and several of my other websites started with a few of them.

## Building it

### Step 1: Write a part that stands alone

This is `CopyText.astro`, a button that copies an address or a code. It is written for [Astro](https://astro.build/), but the rules work anywhere.

```astro
---
/**
 * CopyText: a button that copies a short text, such as an address or a code, and says that it did.
 *
 *   <CopyText text="12 Main Street, Fargo" label="Copy address" done="Copied" failed="Please copy it by hand" />
 *
 * Props: text and label (required); done and failed, the words shown afterwards.
 * Theme: --copy-accent and --copy-on-accent.
 * Needs nothing else from the site. Use as many as you like on one page.
 */
interface Props { text: string; label: string; done?: string; failed?: string }
const { text, label, done = 'Copied', failed = 'Could not copy' } = Astro.props;
---

<span class="copytext" data-text={text} data-done={done} data-failed={failed}>
  <button type="button">{label}</button>
  <span role="status"></span>
</span>

<script>
  for (const root of document.querySelectorAll<HTMLElement>('.copytext')) {
    const status = root.querySelector('[role="status"]')!;
    root.querySelector('button')!.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(root.dataset.text!);
        status.textContent = root.dataset.done!;
      } catch {
        status.textContent = root.dataset.failed!;
      }
    });
  }
</script>

<style>
  .copytext button {
    padding: 0.5rem 1rem;
    border: 0;
    border-radius: 0.5rem;
    background: var(--copy-accent, #1a56b0);
    color: var(--copy-on-accent, #fff);
    font: inherit;
    cursor: pointer;
  }
</style>
```

What makes it safe to copy:

- **It imports nothing.** No helper, no shared style and no setting from the website it was born in.
- **Its words come from outside.** The page says what the button says, so a Spanish page can say it in Spanish.
- **Its colors are variables with a default.** It looks fine without any setup, and `--copy-accent` changes it.
- **It works twice on one page.** The script starts from each `.copytext` and never looks for "the" button.
- **The manual is in the file.** A folder of documentation doesn't travel with a copy. A comment does.

In a test with two of these on one page, the second one copied its own text, used its own color and answered in its own language.

### Step 2: Keep a list next to the parts

Put a `README.md` in the folder, with one row for each part: its name, what it does and where it is used. This list is for your AI agents as much as for you. An agent can read one page before it decides to build something.

### Step 3: Make looking first a rule

This is the short version of the rule in my projects:

```md
## Reusable parts
- Before you build a piece of interface, read `src/components/reusable/README.md`
  here and in the website repository. Copy a part that fits.
- A new part imports nothing from the site, and works several times on one page.
- Write in the top comment where a copied part came from.
- If you fix a bug in a copy, say in the pull request that the original needs it too.
```

### Step 4: Find the copies that fell behind

The last rule is the one that people and agents forget. This script compares the copies on your computer. Save it as `tools/compare-parts.mjs`:

```js
// Shows which projects have which version of each shared component.
//   node tools/compare-parts.mjs ../website ../shop ../blog
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

const FOLDER = 'src/components/reusable';
const versions = new Map(); // component -> fingerprint -> projects

for (const project of process.argv.slice(2)) {
  const folder = join(project, FOLDER);
  if (!existsSync(folder)) { console.log(`${project} has no ${FOLDER}`); continue; }
  for (const file of readdirSync(folder).filter((name) => name.endsWith('.astro'))) {
    const text = readFileSync(join(folder, file), 'utf8').replaceAll('\r\n', '\n');
    const print = createHash('sha256').update(text).digest('hex').slice(0, 6);
    const found = versions.get(file) ?? versions.set(file, new Map()).get(file);
    found.set(print, [...(found.get(print) ?? []), basename(resolve(project))]);
  }
}

for (const [file, found] of [...versions].sort()) {
  const copies = [...found.values()].flat().length;
  if (copies < 2) continue;
  console.log(`${file}: ${copies} copies, ${found.size === 1 ? 'all the same' : `${found.size} versions`}`);
  if (found.size > 1) for (const [print, projects] of found) console.log(`  ${print}  ${projects.join(', ')}`);
}
```

Here is part of what it says about eight of my own websites:

```text
NavMenu.astro: 6 copies, 4 versions
  8cdd04  Deovandski
  235059  Deovandski-repo-template, HusbandOutWorld-SoundAlike, Wizard-Deo-Solutions
  1d8032  Vocaloid-Radio-Legacy
  b3075b  gassy-donkey
TerminalScreen.astro: 8 copies, 3 versions
  0df0d1  Deovandski, Deovandski-repo-template, HusbandOutWorld-SoundAlike, ...
  9c9527  gassy-donkey
  6a5ef5  Superb-Hawk
```

Every part that exists in more than one of them has at least two versions. That isn't automatically bad. The menu on my personal website can show a badge, and the others don't need one. But two of the websites still have the old menu, which switches to a drop-down at a fixed width. The newer one measures whether its links fit. That is a fix that didn't travel, and nothing on the websites themselves points it out.

## What this does not do

- **It doesn't say which version is best.** It shows where to look. Reading the difference is still your job, or your agent's.
- **It treats a changed comment as a new version.** A line about where the copy came from is enough.
- **It doesn't update anything.** Each website needs its own change, and its own look at the result.

## Further enhancements

- Put a version number and a short list of changes in the top comment of the parts that change often.
- Run the script once a month and give the result to an AI agent, with the task to explain each difference.
- Once a part has the same fix copied three times, reconsider Option B for that part.

## Final Thoughts

Copying code has a bad name, and part of it is deserved. A copy that nobody tracks is a bug waiting for a second visit. A copy that stands alone, says where it came from and shows up in a list is a reasonable trade for a small company.

If your company has several websites that all solve the same problems differently, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you sort out what to share.
