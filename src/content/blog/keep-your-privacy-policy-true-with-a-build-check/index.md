---
title: "When Your Privacy Policy Stops Being True: Checking It on Every Build"
subtitle: "A list of the outside sites you agreed to, and a build that fails when a new one appears."
description: "Keep your website's privacy policy honest. List the outside sites you agreed to and let the build fail when a page contacts a new one."
date: 2026-12-22
topics: [rules, vibe-coding, agensi]
---

Your privacy policy says that your website shares nothing with anyone. It was true on the day you wrote it. Since then somebody added a nicer font, a visitor counter and a video, and each of them contacts another company when a page opens. Nobody lied. Nobody checked either.

This article shows how to write down which outside sites you agreed to, and how to make the build fail when a page contacts a different one.

## Why a font matters

When a page loads a file from another company, that company receives the visitor's internet address. In January 2022, a court in Munich ordered a website owner to [pay a visitor 100 euros](https://www.activemind.legal/guides/ruling-google-fonts/) for loading a font from Google without asking first. One of the reasons was that the same font can be served without Google.

This matters more when AI writes your pages. An assistant that adds a font or a chart library will often use the outside address, because that takes one line. The page looks right, so nobody asks.

## The options

**Option A: Look in the browser.** Open the developer tools, reload the page and read the list of requests. This shows what really happened, and you should do it at least once. It covers one page, on one day.

**Option B: A Content Security Policy.** This is a setting that tells the browser to block sites you did not list. It is the strongest of the three, because it stops the request itself. When something is missing from the list, though, your visitors find out before you do. It also doesn't know what your privacy policy says.

## Option C: A list that the build checks

[Find-OutboundContacts](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/Find-OutboundContacts) is a free Python script with nothing to install. It reads your source files and compares them with a list of what you agreed to. It works well next to the other two options.

### Step 1: See what you have today

Here is a small bakery website with three things in it: a font from Google, a counter, and a link to Instagram.

```bash
python3 tools/Find-OutboundContacts.py site --own https://bakery.example.com
```

```text
Read 2 files. Own addresses: https://bakery.example.com

LOADS from another site: 1
  site/index.html:5  <link rel="stylesheet">  https://fonts.googleapis.com/css2?family=Lora

CALLS in code: 1
  site/app.js:1  request  to another site        fetch('https://stats.example.net/hit');

LINKS to other sites: 1 links to 1 hosts
  www.instagram.com  (1)  first at site/index.html:8
```

The three groups are different. A **load** happens when the page opens, without asking the visitor. A **call** is code that contacts a site. A **link** only does something when the visitor presses it.

### Step 2: Write down what you agree to

Save this as `tools/outbound.json`:

```json
{
  "root": "..",
  "scan": ["site"],
  "own": ["https://bakery.example.com"],
  "policy": "PRIVACY.md",
  "hosts": {
    "www.instagram.com": "Instagram"
  },
  "calls": {}
}
```

`hosts` holds each site you link to and the name your policy uses for it. `calls` holds how many network calls you expect in each file, and this website should have none.

### Step 3: Run the check

```bash
python3 tools/Find-OutboundContacts.py --config tools/outbound.json --check
```

```text
Outside contacts that aren't agreed:
  site/index.html:5: <link rel="stylesheet"> loads https://fonts.googleapis.com/css2?family=Lora from another site
  site/app.js:1: a request to another site: fetch('https://stats.example.net/hit');
  PRIVACY.md doesn't name "Instagram" (www.instagram.com), but site/index.html:8 links to it
  site/app.js: network code changed: found {"request": 1}, "calls" says {}. Read the new code, then update the count
```

The third line is the easiest one to miss by hand. The link is allowed, but the policy never mentions Instagram, so the build asks you to fix the policy.

### Step 4: Fix the page or the policy

For each line, decide which of the two is wrong. In this example, download the font and serve it from your own website, remove the counter, and name Instagram in the policy. Then the same command prints:

```text
Outside contacts: 1 files read, nothing loaded from another site, 1 links to 1 agreed hosts, 0 network or link-opening calls, all as agreed.
```

### Step 5: Add it to the build

```yaml
- name: Outside contacts match the privacy policy
  run: python3 tools/Find-OutboundContacts.py --config tools/outbound.json --check
```

From now on, a new font or a new counter needs a change to the list, in a pull request that somebody reads. My fishing game runs this check before each deploy. In December it read 354 files and found 74 links to 8 agreed sites, and nothing loaded from anywhere else.

## What this does not do

- **It reads your code and doesn't run it.** An address that is put together while the page runs, or hidden inside a compressed library, can get past it. Keep Option A for that.
- **It doesn't allow exceptions for loads.** Every file loaded from another site fails the check. If you need one, such as a payment form, you have to change the rule in the script.
- **It isn't legal advice.** It tells you whether the policy and the code agree. Whether the policy is good enough is a question for a lawyer.

## Further enhancements

- **Tell your AI assistant.** Add a line to its rules: "Don't load fonts, scripts or images from another site. Copy them into the project."
- **Add a Content Security Policy as well.** You now have the list of sites it needs.
- **Check what you store too.** Cookies and saved settings belong in the policy, and this script doesn't look for them.

## Final Thoughts

A privacy policy is a promise about code, and code changes every week. If the build checks the promise, you don't have to remember it.

If you want an AI agent to set this up with you, I published [CI Supply Chain Lockdown](https://www.agensi.io/skills/ci-supply-chain-lockdown), which checks outside contacts, downloaded tools and GitHub Actions.
