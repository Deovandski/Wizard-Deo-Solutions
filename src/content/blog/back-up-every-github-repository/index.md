---
title: "When GitHub Holds Your Only Copy: Backing Up Every Repository"
subtitle: "Keep plain files you can open and history you can restore, on a disk that you control."
description: "Two PowerShell scripts that back up all your GitHub repositories: one saves plain files, the other saves the full history and checks it."
date: 2026-12-22
topics: [vibe-coding, rules]
---

You have thirty repositories on GitHub. Four of them are on your computer. The rest exist in one place, behind one account. If you lose that account, or an AI agent with too much access cleans up the wrong repository, you have no other copy to go back to.

This article shows how to back up all of your repositories to a disk of your own, in two forms: files that you can open, and history that you can restore.

## The options

**Option A: Trust GitHub.** GitHub protects its own computers well. It can't protect you from your own mistakes, from a stolen password or from a locked account.

**Option B: Download the files.** You get the newest version of each project as normal folders. Anyone can open them without Git. The history is gone.

**Option C: Save the history.** You get every version since the beginning, in a form that only Git can read.

My own script does Option B. If the history matters to your business, do both. They answer different questions, and a second script is all it takes.

## Building it

### Step 1: Save the files

[Backup-GitHubRepos](https://github.com/Deovandski/Deo-Scripts/tree/main/PowerShell/Backup-GitHubRepos) asks GitHub for the list of your repositories, so you never have to keep that list yourself. A project that you started yesterday is in tonight's backup.

```powershell
.\Backup-GitHubRepos.ps1 -UserName your-github-name -Destination 'D:\Backups'
```

It makes a folder with today's date and one folder inside for each repository. Three details make it safe to rely on:

- **It marks what is unfinished.** While a repository is being copied, its folder has a file called `_BACKUP-INCOMPLETE.txt`. If the power goes out, you can see it, and the next run on that day does that repository again.
- **It includes large files.** Files stored with Git LFS are easy to forget, because a normal download has only a small text file in their place. You need Git LFS installed for this.
- **It writes a summary.** `_backup-summary.csv` has a line for each repository, with its size and what went wrong.

It covers public repositories only.

### Step 2: Save the history

Git can put a whole repository into one file, called a bundle. This script makes one for each repository and checks it. Save it as `Save-RepoHistory.ps1`:

```powershell
# Saves each repository with its full history as one file, and checks the file.
#   .\Save-RepoHistory.ps1 -Repos (Get-Content repos.txt) -Destination D:\Backups\History
param(
    [Parameter(Mandatory)] [string[]]$Repos,
    [Parameter(Mandatory)] [string]$Destination
)
$folder = Join-Path $Destination (Get-Date -Format 'yyyy-MM-dd')
New-Item -ItemType Directory -Path $folder -Force | Out-Null
$folder = (Resolve-Path -LiteralPath $folder).ProviderPath
$failed = 0

foreach ($repo in $Repos | Where-Object { $_.Trim() }) {
    $name = ($repo.TrimEnd('/') -split '[/\\]')[-1] -replace '\.git$', ''
    $work = Join-Path ([IO.Path]::GetTempPath()) "history-$([guid]::NewGuid())"
    $bundle = Join-Path $folder "$name.bundle"

    git clone --quiet --mirror $repo $work
    $ok = $LASTEXITCODE -eq 0
    if ($ok) { git -C $work bundle create --quiet $bundle --all; $ok = $LASTEXITCODE -eq 0 }
    if ($ok) { git -C $work bundle verify --quiet $bundle; $ok = $LASTEXITCODE -eq 0 }
    if (Test-Path $work) { Remove-Item -LiteralPath $work -Recurse -Force }

    if ($ok) { Write-Host ('{0,-30} {1:N1} MB' -f $name, ((Get-Item $bundle).Length / 1MB)) }
    else { Write-Host "$name FAILED"; $failed++ }
}
if ($failed) { exit 1 }
```

Write the addresses of your repositories in `repos.txt`, one on each line, and run it:

```powershell
.\Save-RepoHistory.ps1 -Repos (Get-Content repos.txt) -Destination 'D:\Backups\History'
```

In a test with two of my public repositories, it gave this, along with a line from Git that says that each file is okay:

```text
Deo-Scripts                    1.1 MB
Deovandski-repo-template       0.8 MB
```

It uses your own Git sign-in, so private repositories work if you can clone them on that computer.

### Step 3: Restore one

You can clone from the file as if it were a website:

```powershell
git clone D:\Backups\History\2026-12-22\Deo-Scripts.bundle
```

In the test, the whole history came back. Try it with your most important project, build it, and only then call it a backup.

### Step 4: Keep more than one date

It is tempting to keep one copy and update it every night. If someone deletes a branch by mistake, that copy faithfully deletes it too. Both scripts make a new folder for each day, so yesterday's version is still there. Delete old folders by hand, or keep one for each month.

These are the dated folders of the first script on my own server:

![The Github Backups folder on a home server in Windows Explorer: four full backups from November and December 2026, each in a folder named after its date, next to the script and its runner](./dated-backups.png)

## What this does not do

- **Issues, pull requests and settings aren't in Git.** The discussions about why something was built stay on GitHub. [GitHub's page about backups](https://docs.github.com/en/repositories/archiving-a-github-repository/backing-up-a-repository) lists other ways to get some of it.
- **Bundles don't include large files.** Files stored with Git LFS are missing from Step 2. Step 1 covers them for public repositories.
- **Secrets aren't included.** The keys that your GitHub Actions use can't be read back from GitHub. Keep them in a password manager.
- **It is still one more copy in one place.** Keep one outside your office too.

The first script runs on Windows, macOS and Linux. The second one was tested with PowerShell 7 on Linux.

## Further enhancements

- Run both on a schedule. The page of the first script has the commands for Windows.
- Compare the number of repositories in the summary with last month's. A missing one should be a decision.
- Give your AI agents an account or a key that can't delete repositories. The best backup is the one that you don't need.

## Final Thoughts

"It's on GitHub" describes where your work is. It doesn't say that you have a backup. An evening with two scripts gives you a copy that depends on nobody's account, and a restore that you have seen with your own eyes.

If your company's code lives in one account that one person controls, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you change that before it matters.
