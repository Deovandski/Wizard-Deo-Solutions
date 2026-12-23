---
title: "When One Change Needs Another That Isn't Merged Yet: Stacking Pull Requests"
subtitle: "Small reviews in a fixed order, and the two ways it goes wrong."
description: "Let an AI agent keep building on changes you haven't reviewed: stack the pull requests, say which goes first, and avoid the two mistakes that lose work."
date: 2026-12-23
topics: [ai, vibe-coding]
---

Your AI agent finishes a price list for your website in the morning. You are busy until the evening. The checkout page needs that price list, so the agent has a choice: wait for you, or put both into one large change.

Waiting wastes a day. A large change is hard to review, and if you don't like the checkout page, you can't take the price list alone.

Stacked pull requests are the way out. This article shows how they work, what to write in them, and the two mistakes that can lose work without an error message.

## The options

**Option A: One big pull request.** There is no order to think about. You review everything at once, or, more likely, you skim it.

**Option B: Wait for each review.** Every change is small and clean. The agent stands still whenever you do.

**Option C: Stack them.** The second change starts from the first one's branch. Each gets its own review, and you merge them in order.

## Where this comes from

My open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman), had 534 pull requests when I counted, and 134 of them say that they build on another one. Many start with a line like this:

> **Merge #1031 first:** this branch is stacked on it, so its diff shrinks to just this change once that one is in.

The longest row had eight: six new minigames, then a cleanup, then some polish. [The first one](https://github.com/Deovandski/Sinoi-the-fisherman/pull/1031) starts with "First of eight stacked PRs" and asks to "merge them in order". Each new minigame has its own page with its own picture and its own numbers, and I could read them one at a time.

## Building it

### Step 1: Start the second branch from the first

```bash
git checkout -b prices main
# ... build the price list, commit, push, open pull request 1

git checkout -b checkout-page prices
# ... build the checkout page, commit, push, open pull request 2
```

The second branch contains the first one. That is all a stack is.

### Step 2: Say it in the first line

Whoever merges needs to know the order before anything else. Put this in your rules file:

```markdown
## Stacked pull requests
- If a change needs one that isn't merged, start from that branch and don't wait.
- The first line of the description is "Merge #N first".
- Say what the second one would lose without the first.
- If two changes don't need each other, don't stack them. Start both from main.
- After a merge, never push to that branch again. Start a new one from main.
```

The fourth line keeps stacks short. In a stack of three, a problem in the first one holds up all three. My agents sometimes write the opposite too, and I like reading it: "It can merge in any order."

### Step 3: Move the second branch after the first is merged

This is the first trap. It depends on how you merge.

With a normal merge commit, git knows that the first change is in `main`, and there is nothing to do. With "Squash and merge", GitHub writes *one new commit* that contains the same changes. Git doesn't know that it's the same work. The checkout branch still carries the old commits:

```bash
git fetch origin
git log --oneline origin/main..checkout-page
```

```text
e54dc5f Add the checkout page
881035d Round the prices
6975638 Add the price list
```

Two of those three are in `main` already, under another name. Left like this, they can show up as conflicts in lines that nobody touched twice. Move only the last part over:

```bash
git rebase --onto origin/main prices checkout-page
git log --oneline origin/main..checkout-page
```

```text
9df0f4a Add the checkout page
```

Read the command as "take what `checkout-page` has on top of `prices`, and put it on top of `main`". The branch then has to be pushed with `git push --force-with-lease`. Only do that on a branch that nobody else works on.

### Step 4: Never add to a merged branch

This is the second trap, and it's worse, because nothing fails. You merge a pull request. A minute later the agent pushes one more fix to the same branch. The push works, the agent reports success, and the fix never reaches `main`.

It happened in my game. A pop-up froze the game, the agent fixed it, and the fix was gone. The next pull request [explains why](https://github.com/Deovandski/Sinoi-the-fisherman/pull/296):

> I pushed it to #294 after you had already merged that PR, so it never reached main.

Before any push to a branch with a pull request, ask GitHub whether it is still open:

```bash
gh api repos/OWNER/REPO/pulls/294 --jq '.merged'
```

If the answer is `true`, start a new branch from `main` and bring the commit with you:

```bash
git fetch origin
git checkout -b fix-popup-freeze origin/main
git cherry-pick <commit>
```

And if you are the one who merges, tell the agent. "Merged #294" is enough.

## How to review a stack

- **Start at the bottom.** If the first one is wrong, stop there. The ones above it will change.
- **Look at the diff against its parent.** On GitHub, set the base of the second pull request to the first one's branch. You then see only the new part. If you do this, check that the base is `main` again before you merge.
- **Merge from the bottom, one at a time,** and let the checks run in between.

## What this can't do

- **It doesn't make a bad order good.** If you can't say what the second change needs from the first, they shouldn't be stacked.
- **It doesn't prevent conflicts.** Two changes in the same lines still meet. [A repository that is laid out for it](../build-a-merge-friendly-repo-for-ai-agents/) has fewer of those.
- **Long stacks grow old.** A row of eight worked for me because they came out of one review and went in together. A stack that waits for two weeks is a lot of rebasing.

## Final Thoughts

An AI agent can build faster than you can review. Stacking accepts that, and keeps every review small enough to be a real one. The price is some care about the order, and a rule about branches that are already merged.

If your team's changes pile up behind each other, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you set up a flow that fits how you work.
