---
title: "When a Version Tag Isn't a Version: Locking Your GitHub Actions"
subtitle: "The code in your build can change without a commit. Here is how to stop that."
description: "A tag like v7 can be moved to different code. Compare commit pinning with GitHub's workflow lockfile, and list every outside site your project contacts."
date: 2026-12-22
topics: [rules, agensi]
---

Your build uses an action written by someone else. The line in your workflow says `@v7`, and you reviewed that version when you added it. This morning the same line ran different code, because somebody moved the tag. Nothing in your repository changed, so there was nothing to review.

This is not a theory. In March 2025, attackers moved the version tags of a popular action, `tj-actions/changed-files`, to code that [printed secrets into the build logs](https://socket.dev/blog/github-actions-supply-chain-attack-puts-thousands-of-projects-at-risk). More than 23,000 repositories were using it at the time.

This article shows how to fix the exact code your workflows run, and how to find every other outside site your project talks to.

## The options

**Option A: Trust the tag.** `actions/checkout@v7` is easy to read and gets fixes by itself. It is also a pointer that its owner, or whoever takes over the owner's account, can move at any time.

**Option B: Pin the commit.** A full commit number can't be moved:

```yaml
- uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
```

This was the standard advice for years, and it is still far better than a tag. It has two weak spots. Nobody can read the number, so everyone relies on the comment being right. And if that action uses other actions inside, those can still move.

**Option C: Use a lockfile.** Since October 28, 2026, GitHub has a [lockfile for workflows](https://blog.github.com/changelog/2026-10-28-github-actions-workflow-lockfiles-are-generally-available/). It records the exact commit of every action you use, including the ones they use themselves, and GitHub checks it on every run. GitHub's own guide calls it [the strongest protection available](https://docs.github.com/en/actions/reference/security/secure-use), ahead of commit pinning.

If your repository can use a lockfile, choose Option C. If it can't, choose Option B.

## Setting up the lockfile

These steps follow [GitHub's guide](https://docs.github.com/en/actions/how-tos/secure-your-work/lock-workflow-dependencies). This website is locked this way, and you can read [its lockfile](https://github.com/Deovandski/Wizard-Deo-Solutions/blob/main/.github/workflows/actions.lock).

### Step 1: Install the extension

You need the GitHub command line tool, `gh`.

```bash
gh extension install github/gh-actions-lock
```

### Step 2: Create the lockfile

Lock the versions you want to keep, so update old actions first. Then, in your repository:

```bash
gh actions-lock
```

This writes `.github/workflows/actions.lock`. It also changes your workflow files to name the exact release, so `@v7` can become `@v7.0.1`. An entry looks like this in GitHub's documentation:

```yaml
dependencies:
    'octo-org/deploy-action@v3.1.0':
        ref: 'v3.1.0'
        commit: 'sha1-...'
        owner_id: 44036562
        repo_id: 197814629
```

Read the whole diff before you commit. You are choosing the code that will run with access to your repository.

### Step 3: Keep it up to date

Locked code doesn't fix its own bugs. Turn on Dependabot for actions in `.github/dependabot.yml`:

```yaml
version: 2
updates:
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
```

It opens a pull request for new releases and updates the lockfile with it. After you add or remove an action yourself, run `gh actions-lock` again.

## If you can't use a lockfile

An open source Python script in my collection, [Pin-GitHubActions](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/Pin-GitHubActions), looks up the commit behind each tag and writes Option B for you:

```bash
python3 Pin-GitHubActions.py            # shows what would change
python3 Pin-GitHubActions.py --write    # changes the files
python3 Pin-GitHubActions.py --check    # fails if something isn't pinned
```

My fishing game is pinned this way, and its build runs the check. It reports:

```text
14 actions in 5 files, all pinned to a commit.
```

This website uses the lockfile instead. At the time of writing, my other projects still use tags.

## Your workflows are only half of it

Your website may load code from outside as well. A font, a script or a counter from another company can change just like a tag can.

Another script in the same collection, [Find-OutboundContacts](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/Find-OutboundContacts), reads your source files and lists those places:

```bash
python3 Find-OutboundContacts.py site
```

For a small test page, it printed this:

```text
LOADS from another site: 1
  site/index.html:5  <link rel="stylesheet">  https://fonts.googleapis.com/css2?family=Lora

CALLS in code: 1
  site/app.js:1  request  to another site        fetch('https://stats.example.net/hit');

LINKS to other sites: 1 links to 1 hosts
  github.com  (1)  first at site/index.html:8
```

Compare that list with your privacy policy. If the policy doesn't mention a site on the list, one of the two is wrong.

## What locking doesn't do

- **It doesn't make the code safe.** You lock whatever is there today. If it is already bad, you have locked that in.
- **It doesn't cover everything a build downloads.** A step that fetches a program with `curl` needs its own check against a known checksum.
- **It doesn't limit what an action may do.** Give each workflow the smallest `permissions` it needs.

## Further enhancements

- **Require it.** GitHub has a policy that refuses to run workflows that are not in the lockfile. Start with one repository.
- **Use fewer actions.** Every action you replace with two lines of shell is one you no longer have to watch.
- **Run the outside contact check on every pull request.** With a small rule file, it fails when a new site appears.

## Final Thoughts

You review the code that your team writes. The code that builds and publishes it deserves the same. Locking it takes a few minutes and turns a silent change into a pull request that someone can read.

If you want an AI agent to go through this with you, I published [CI Supply Chain Lockdown](https://www.agensi.io/skills/ci-supply-chain-lockdown). It uses Option B, commit pinning, and also checks downloaded tools and outside contacts.
