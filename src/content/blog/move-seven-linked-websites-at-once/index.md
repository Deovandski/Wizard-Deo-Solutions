---
title: "When Everything Links to Everything: Moving Seven Websites with 7 Minutes of Downtime"
subtitle: "Make every change safe on its own, and the order stops mattering."
description: "Seven websites in seven repositories, all linked to each other, moved to new addresses with 7 minutes of downtime. How the work was split, what broke, and a script to check yours."
date: 2026-12-30
topics: [websites, prompt-engineering]
---

You want to change one web address. The website is linked from three others. One of them copies its data every night. Another one has the old address in 14 translations. You fix the first link, and an hour later you have seven repositories open and no idea which one to merge first.

This article shows how I moved seven websites that link to each other to new addresses, with four Claude projects doing the work. It took 47 minutes, and 7 of them were downtime. It includes the parts that went wrong, and a script that checks a move from the outside.

![A wizard cat in the middle of a web of glowing lines that connect ten websites. The seven that moved are lit up: Vraki Atlas, Vraki Wanderer, Sound-Alike, Lenders of Vraki, West March, Vraki for Windows and Sinoi. The sign in front of the cat says 7 minutes of downtime](./web-of-links.webp)

Every line in the picture is real: it means that one website has the address of another one somewhere in its repository. There are 41 of them between ten websites, and many of them are repeated across pages and translations.

## The seven websites

Each one has its own repository, and all of them were folders under the same address, `deovandski.github.io`. Now each one has its own name under the address of my novel series.

- **Vraki Atlas:** [atlas.husbandoutworld.com](https://atlas.husbandoutworld.com/)\
  before: `deovandski.github.io/vraki-atlas/`
- **Sound-Alike:** [soundalike.husbandoutworld.com](https://soundalike.husbandoutworld.com/)\
  before: `deovandski.github.io/HusbandOutWorld-SoundAlike/`
- **West March campaign:** [westmarch.husbandoutworld.com](https://westmarch.husbandoutworld.com/)\
  before: `deovandski.github.io/Vraki-West-March-Campaign-D-D/`
- **Vraki for Windows:** [vraki.husbandoutworld.com](https://vraki.husbandoutworld.com/)\
  before: `deovandski.github.io/vraki-windows/`
- **Sinoi The Fisherman:** [sinoi.husbandoutworld.com](https://sinoi.husbandoutworld.com/)\
  before: `deovandski.github.io/Sinoi-the-fisherman/`
- **The Lenders of Vraki:** [lenders.husbandoutworld.com](https://lenders.husbandoutworld.com/)\
  before: `deovandski.github.io/The-Lenders-of-Vraki/`
- **Vraki Wanderer:** [wanderer.husbandoutworld.com](https://wanderer.husbandoutworld.com/)\
  before: `deovandski.github.io/Vraki-wanderer/`

Three more websites link to them: the [lore](https://www.husbandoutworld.com/), my personal website and this one.

## Why it's more than a DNS change

My first question was whether the DNS and GitHub's settings were enough. For the address, they are. For the websites, they aren't. Three things were tangled:

- **The address inside the code.** Each website was built to live in a folder. At the top of its own address that folder doesn't exist, so the page opens without its styles and scripts. The same thing hit [this website](../move-from-squarespace-to-github-pages/) when it moved.
- **The links between them.** A link to a new address is broken until that website has moved. A link to an old one is out of date right after.
- **The data they copy.** The lore website takes the shared world map from the Atlas every day. Give it the new address too early, and the copy stops.

## The options

**Option A: One website at a time.** It's the careful choice for websites that don't know each other. Here, every move touches the links in the others, so you go through the same repositories again and again.

**Option B: One big search and replace.** One agent opens every repository and swaps the address everywhere. It's fast, and it doesn't know that one website has an offline copy in the browser and another one has saved games.

**Option C: Everyone prepares, then one switch.** Each repository gets its change from the project that knows it. Nothing visible happens until everything is ready.

I chose Option C. My repositories already belong to [different Claude projects](../give-each-claude-project-one-job/), so the split was there. One project kept the whole picture. The others changed only their own code.

## Doing it

### Step 1: Draw the web

Clone the repositories into one folder, and ask who mentions the old address:

```bash
for repo in */; do
  echo "$repo: $(git -C "$repo" grep -IF 'your-account.github.io' | wc -l) lines"
done
```

Then sort what you find into three piles: a website's own address, links to the others, and data that it copies. Each pile moves at a different time.

### Step 2: Say the rules before anyone starts

These were mine, in short: broken old links are acceptable. Everything in progress becomes a pull request, and nothing new starts. Merge, switch everything in one go, then go back to work.

The first rule keeps the job small. Without it, an AI will happily spend an hour on redirects that you never asked for.

If you give this to AI agents, write it so that a project that knows nothing about the others can follow it:

```text
We are moving these websites to new addresses: <old> to <new>, one line each.
Your part: only the repositories that you own. Don't touch the others.
Freeze: push what you have as a pull request. Start nothing new until I say so.
Pull request 1: make your website work at the old AND the new address,
so that it is safe to merge at any time.
Pull request 2: your links to the other websites. Keep it as a draft.
It is merged last, when the new addresses work.
Tell me: what is lost for a visitor who used the old address.
Not sure whether I approved something? Ask me. Don't guess.
```

This is a cleaned-up version. Mine came in pieces, and the list grew from four websites to seven along the way.

### Step 3: Make every change safe in any order

This is the step that made the evening possible. Instead of replacing the old address in the code with the new one, the build asks GitHub where the website lives. This is the part of [the Atlas's workflow](https://github.com/Deovandski/vraki-atlas/blob/main/.github/workflows/pages.yml) that does it, a little shortened:

```yaml
- uses: actions/configure-pages@v6
  id: address

- name: The site's address
  env:
    ORIGIN: ${{ steps.address.outputs.origin }}
    BASE_PATH: ${{ steps.address.outputs.base_path }}
  run: |
    jq --arg site "${ORIGIN/#http:/https:}" --arg base "${BASE_PATH%/}" \
      '.site = $site | .base = $base' site.config.json > "$RUNNER_TEMP/site.config.json"
    mv "$RUNNER_TEMP/site.config.json" site.config.json
```

Before the switch, `base` is `/vraki-atlas`. After it, `base` is empty. The website reads both values from `site.config.json`, so the same code is right in both places. Merged early, it changes nothing that a visitor can see. Merged late, it repairs the website by itself.

### Step 4: Keep the links for last

Links to the other websites went into [a pull request of their own](https://github.com/Deovandski/HusbandOutWorld/pull/644), which said in bold to merge it only once the four addresses in it work. It stayed a draft until then.

### Step 5: Switch

For each website, that is a CNAME record that points to `your-account.github.io`, without the name of the repository, and the new address under **Settings**, **Pages**, **Custom domain**. Then run the build again, because the last one was made for the old address.

[GitHub says](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) to enter the domain in the settings before you create the DNS record, so that nobody else can publish a website on it. We created the records first. If you do that, verify your domain with GitHub before you start.

### Step 6: Check from the outside

A green check mark on a settings page says that the address works. It doesn't say that the website does. A few minutes after the switch, one of the seven answered "200, all good" for its page and "404" for its stylesheet and its script.

Save this as `check-sites.sh`. It opens each page, and then every stylesheet and script that the page asks for:

```bash
#!/usr/bin/env bash
# Usage: bash check-sites.sh https://one.example.com/ https://two.example.com/
# Reads href="..." and src="..." of .css and .js files. Other files aren't checked.
failed=0
for site in "$@"; do
  site="${site%/}/"
  origin=$(grep -oE '^https?://[^/]+' <<< "$site")
  if ! html=$(curl -fsSL -m 20 "$site"); then
    echo "DOWN    $site"; failed=1; continue
  fi
  bad=0; count=0
  while read -r file; do
    [ -z "$file" ] && continue
    case "$file" in
      http*) url="$file" ;;
      //*)   url="https:$file" ;;
      /*)    url="$origin$file" ;;
      *)     url="$site$file" ;;
    esac
    count=$((count + 1))
    curl -fsSL -m 20 -o /dev/null "$url" 2>/dev/null || { echo "MISSING $url"; bad=1; }
  done < <(grep -oE '(href|src)="[^"]+\.(css|js)(\?[^"]*)?"' <<< "$html" | sed -E 's/^[a-z]+="//; s/"$//' | sort -u)
  if [ "$bad" = 1 ]; then failed=1; else echo "OK      $site ($count files)"; fi
done
exit $failed
```

Zero files deserves a look, too. It can mean that the page has everything inside it, or that you are looking at the wrong page.

## How long it took

All times are from the evening of December 30, 2026, US Central:

- **9:02 PM:** my first message about the move.
- **9:11 to 9:32 PM:** the seven pull requests that prepare the websites are opened.
- **9:41 PM:** the downtime starts, about two minutes before the first merge.
- **9:43 to 9:46 PM:** all seven pull requests are merged, in less than three minutes. The first one with links follows 15 seconds after the last of them.
- **9:48 PM:** the last website that was still broken is online again, and a check from the outside finds every page with its styles and scripts.

That is 7 minutes of downtime, counted from the first website that could be broken to the last one that was repaired. Each website had its own share of it. Sound-Alike had its new build online at 9:44 PM, and the Wanderer at 9:48 PM.

The fishing game didn't need its new build to work. Its pages ask for their files by relative names, such as `style.css` instead of `/Sinoi-the-fisherman/style.css`, so they don't care which folder they are in. The build takes about half an hour, so that was lucky.

Most of the 7 minutes went into waiting for builds. No pull request had to wait for another one.

## What went wrong

**The switch came too early.** I saved the new addresses before the pull requests were merged, although I had been asked to wait. That is where the 7 minutes come from. Some websites were online without their styles until their change was merged and built. Step 3 is the reason that nobody had to repair anything: the next build picked up the new address.

**Visitors who had been there before.** These websites keep a copy in the browser, so that they open without a signal. The old version of that helper, the service worker, followed the redirect by itself. Browsers refuse such an answer for a page, so the visitor sees an error at the old address. The fix is one setting:

```js
const redirect = request.mode === 'navigate' ? 'manual' : 'follow';
const response = await fetch(request.url, { redirect });
```

It only helps a browser that opened the website once between the merge and the switch. I had left almost no time in between, and I became one of those visitors myself: my old addresses failed with `https://`, and worked with `http://` and in a private window. That fits, because browsers run service workers only on secure addresses, and a private window starts without the old one. In a test with the old helper, a browser that had been there before got an error, and a new one was sent to the new address.

A visitor can get around it by opening the new address, or by clearing the data that the browser saved for the old one. You can't do it for them, because the old address can no longer deliver the fix. If your website works offline, merge this part days before the move.

**Saved games stay behind.** A browser keeps saves for each address. A game at a new address starts empty, and once the old address redirects, you can't open the old save to export it. Tell your players before the switch.

**An approval without its question.** I approved something in one project with a single word, and it reached other projects without the question. Two of them stopped, and asked me again. That is the behavior that I want. When you pass on a yes, pass on what it was a yes to.

## One thing that went better than planned

I had accepted that the old links would break. For somebody who has never been there, they didn't: GitHub sends the old address on to the new one, including the pages below it. I checked that from the outside for all seven, with `http://` and with `https://`.

One of them needed more time. An old `https://` link goes to the plain `http://` version of the new address first, and there the home page of the fishing game still answered with a 404. GitHub's servers had most likely remembered that from before the domain was set. That is one more thing that you only see from the outside.

## What this does not do

- **It doesn't move what is in the browser.** Saves, settings and downloaded files belong to the old address.
- **It doesn't find every link.** Store pages, profiles and other people's websites aren't in your repositories.
- **It isn't for every change.** If the new version can't work next to the old one, you need a real order. See [stacked pull requests](../stack-pull-requests-that-depend-on-each-other/).

## Final Thoughts

The hard part of a tangled web looks like the order: who goes first, and who waits for whom. The better question is how to need less order. Let every repository take care of itself, keep the links for the end, and let one person decide when to switch. And when your AI asks you to wait, wait. It turns out that it had a reason.

If your own systems are so tangled that nobody dares to move the first one, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help.
