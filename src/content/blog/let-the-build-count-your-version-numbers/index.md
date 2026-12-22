---
title: "When Every Pull Request Wants the Next Version Number: Letting the Build Count"
subtitle: "Write the first two numbers by hand and let Git work out the third."
description: "Stop version number conflicts between pull requests. Keep the major and minor version in a file and let the build count merges for the last number."
date: 2026-12-22
topics: [rules, vibe-coding]
---

Two pull requests are open. Both change the version from 1.4.2 to 1.4.3, because both are the next release. You merge the first one, and the second one now has a conflict on a line that has nothing to do with its work. With AI agents opening several pull requests a day, this stops being a small annoyance.

This article shows how to stop writing the last number at all, and let the build work it out.

## The options

**Option A: A release tool.** Tools such as [semantic-release](https://github.com/semantic-release/semantic-release) read your commit messages and decide whether the next version is a fix, a feature or a breaking change. They also write release notes. This is a good choice for a library that other people depend on. In return, everyone has to write commit messages in a fixed format, and that includes your AI agents.

**Option B: The build's run number.** GitHub gives each run of a workflow a number that grows by one, called [`GITHUB_RUN_NUMBER`](https://docs.github.com/en/actions/reference/workflows-and-actions/variables). It takes one line to use. Failed runs count too, so there are gaps, and you can't work out the version on your own computer.

## Option C: Count the merges

Your main branch already has a number that goes up by one with each merged pull request, which is the count of its commits. You only have to decide where to start counting.

The rule is short. A person writes the first two numbers, such as `1.4`. The third number is how many merges came after that line last changed.

### Step 1: Write the first two numbers

Create a file called `VERSION` in your repository with one line in it:

```text
1.4
```

Change it when a release means something to your users. That is a decision, so a person makes it, in a pull request like any other.

### Step 2: Let Git count the rest

Save this as `tools/version.sh`:

```bash
#!/usr/bin/env bash
# Prints the version: MAJOR.MINOR from the VERSION file, then the number of
# merges to the main branch since that file last changed.
set -euo pipefail

if [ "$(git rev-parse --is-shallow-repository)" = "true" ]; then
  echo "The full history is needed to count. Use fetch-depth: 0." >&2
  exit 1
fi

base=$(cat VERSION)
if ! [[ "$base" =~ ^[0-9]+\.[0-9]+$ ]]; then
  echo "VERSION must hold MAJOR.MINOR, like 1.4, not $base." >&2
  exit 1
fi

changed=$(git log -1 --first-parent --format=%H -- VERSION)
echo "$base.$(git rev-list --count --first-parent "$changed..HEAD")"
```

The important part is `--first-parent`. It tells Git to follow the main branch only, so a pull request counts as one, however many commits it has inside.

### Step 3: Watch it count

In a test repository with four merged pull requests, it printed this after each step:

| What happened | Version |
|---|---|
| First commit, with `VERSION` at 1.4 | 1.4.0 |
| Pull request 1 merged (two commits) | 1.4.1 |
| Pull request 2 merged (two commits) | 1.4.2 |
| Pull request 3 merged, and it sets `VERSION` to 1.5 | 1.5.0 |
| Pull request 4 merged | 1.5.1 |

No pull request touched the third number, so none of them can conflict over it.

### Step 4: Use it in the build

GitHub downloads only the latest commit by default, and then there is nothing to count. Ask for the full history:

```yaml
- uses: actions/checkout@v7
  with:
    fetch-depth: 0

- name: Work out the version
  run: echo "VERSION=$(bash tools/version.sh)" >> "$GITHUB_ENV"
```

Later steps can read `$VERSION`. For a .NET project, that is `dotnet publish -p:Version=$VERSION`. If you forget `fetch-depth`, the script stops and says so, because a wrong version is worse than a failed build.

### Step 5: Never commit the full number

The build writes the full version into the app, and that change stays in the build. If someone commits `1.4.3` to the file, the script stops with this message:

```text
VERSION must hold MAJOR.MINOR, like 1.4, not 1.4.3.
```

## How it works in a real project

My fishing game has used this since the start of December. On December 21 it was at version 0.4.248, and nobody had typed the 248.

The game uses a longer version of the script, [Get-BuildVersion](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/Get-BuildVersion). It can read the version from a Godot, .NET or Python project file. It also makes the single growing number that Android needs, so version 1.5.1 becomes 1050001.

## What this does not do

- **It says nothing about what changed.** Version 1.4.7 may be a spelling fix or a new screen. If other developers rely on your version numbers to know what is safe to update, use Option A.
- **It needs a clean main branch.** Merge with merge commits or squash merges. If you push ten small commits straight to main, they count as ten.
- **It can change if history changes.** Rewriting the main branch changes the count. Never do that after you publish a version.

## Further enhancements

- **Mark test builds.** Add `-pr` to the end when the build runs for a pull request, so nobody mistakes it for a release.
- **Show the version in the app.** When someone reports a problem, the number leads you to the exact merge.
- **Tag what you release.** The build can add a Git tag with the version when it publishes.

## Final Thoughts

Most version numbers are typed by a person who is only adding one to the last. Git already knows that number. Keep the part that is a decision, and let the build do the arithmetic.

Version numbers are one of several lines that agents fight over. I wrote about the others in [building a merge-friendly repo for AI agents](../build-a-merge-friendly-repo-for-ai-agents/). If you want help setting this up for your team, [get in touch](https://www.wizarddeosolutions.com/).
