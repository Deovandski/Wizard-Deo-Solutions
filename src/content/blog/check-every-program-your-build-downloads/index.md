---
title: "When a Download Changes Without a New Version: Checking Every Program Your Build Fetches"
subtitle: "Two small files that stop your build when a program is not the one you approved."
description: "Stop your build when a downloaded program changes. A short script and a checksum file verify every tool that your GitHub Actions workflow fetches."
date: 2026-12-22
topics: [rules, agensi]
---

Your build downloads a program with one line of `curl`, unpacks it and runs it. The address has a version number in it, so you feel safe. The version number is only part of a file name, though. Whoever controls that release page can put a different file behind the same address.

This article shows how to make your build notice, with a list of approved files and a script of about 15 lines.

## This happened in October

On October 19, 2026, someone used a developer's GitHub account to [replace the files in five existing releases](https://securityonline.info/ovhcloud-cli-supply-chain-attack/) of the OVHcloud command line tool. The new files looked for secrets on the computer that ran them. No new version was published, so nothing looked different to anyone who downloaded version 0.11.0 to 0.15.0.

It was found because one customer's build compared the download with a checksum it had saved earlier. The checksum did not match, the build failed, and the customer reported it. OVHcloud says it blocked the files within 94 minutes.

A checksum is a short code worked out from the contents of a file. If one byte changes, the code changes too.

## The options

**Option A: Trust the version number.** This is what most build scripts do. It protects you from nothing in the story above.

**Option B: Let GitHub vouch for the release.** If a project turned on immutable releases, its files cannot be replaced, and [one command checks your copy](https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/secure-your-dependencies/verify-release-integrity):

```text
gh release verify-asset v1.2.3 ./the-file.zip --repo owner/project
```

Use it where you can. It only works when the project has turned that setting on, and you cannot do that for them.

## Option C: Keep your own list

This works for any file from any website, because the approved checksums are in your repository.

### Step 1: Record the checksum once

Download the file, work out its checksum, and compare it with the one the project publishes:

```bash
curl -fsSLO https://github.com/gohugoio/hugo/releases/download/v0.150.0/hugo_0.150.0_linux-amd64.tar.gz
sha256sum hugo_0.150.0_linux-amd64.tar.gz
```

Save the result in `tools/checksums.txt`, with one line for each program:

```text
62ff18d68f0bec73118d7dade9ffcfef8c174d6560469a838dcbdfe92ecd0a65  hugo_0.150.0_linux-amd64.tar.gz
```

This is the one moment when you trust the network. If the project posts its checksums in a second place, such as its own website, compare with that one as well.

### Step 2: Download through a script

Save this as `tools/fetch.sh`:

```bash
#!/usr/bin/env bash
# Downloads a file and keeps it only when it matches tools/checksums.txt.
set -euo pipefail
url=$1
file=$(basename "$url")

curl -fsSL --retry 3 -o "$file" "$url"

if ! awk -v f="$file" '$2 == f' tools/checksums.txt | sha256sum --check --strict; then
  rm -f "$file"
  echo "$file was deleted. Nothing was installed." >&2
  exit 1
fi
```

### Step 3: Use it in the workflow

Replace the `curl` line with the script:

```yaml
- name: Get Hugo
  run: |
    bash tools/fetch.sh https://github.com/gohugoio/hugo/releases/download/v0.150.0/hugo_0.150.0_linux-amd64.tar.gz
    tar -xzf hugo_0.150.0_linux-amd64.tar.gz hugo
```

When the file is the one you approved, the log says so:

```text
hugo_0.150.0_linux-amd64.tar.gz: OK
```

### Step 4: See it fail

A check that you have never seen fail is hard to trust. Change one character in `checksums.txt` and run it again:

```text
hugo_0.150.0_linux-amd64.tar.gz: FAILED
sha256sum: WARNING: 1 computed checksum did NOT match
hugo_0.150.0_linux-amd64.tar.gz was deleted. Nothing was installed.
```

The build stops there. It also stops when a file has no line in the list, so nobody can add a new download without approving it.

### Step 5: Update on purpose

A new version now needs a new line in `checksums.txt`. That is a small change in a pull request that somebody can read, and it is the point of the whole exercise. When the check fails and you did not change the version, do not update the list to make it pass. Find out why first.

## The version I use for games

My fishing game is built with Godot, and the build needs both the editor and a large set of export files. [Get-GodotVerified](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/Get-GodotVerified) applies the same idea to them. It reads the version from the checksum file, so the version is written in one place, and it can write the list for a new version.

## What this does not do

- **It doesn't tell you that the file is safe.** It tells you that the file is the same one you approved. If it was bad that day, it still is.
- **It doesn't cover package managers.** npm, NuGet and pip have lock files of their own. Turn those on too.
- **It doesn't cover the actions in your workflow.** I wrote about [locking your GitHub Actions](../lock-your-github-actions/) separately.

## Further enhancements

- **Search for the other downloads.** Look for `curl`, `wget` and `Invoke-WebRequest` in your workflows and scripts. There are often more than you remember.
- **Fail on direct downloads.** Add a build step that searches the workflow files for `curl` and stops when it finds one outside the script.
- **Give the build fewer secrets.** A bad program can only steal what the machine has. Keep passwords and keys out of the steps that don't need them.

## Final Thoughts

One customer with one saved checksum caught what everybody else had missed. It costs one line for each program, and after that your build runs the file you approved or it does not run at all.

If you want an AI agent to go through your build with you, I published [CI Supply Chain Lockdown](https://www.agensi.io/skills/ci-supply-chain-lockdown), which checks downloaded tools, actions and outside contacts.
