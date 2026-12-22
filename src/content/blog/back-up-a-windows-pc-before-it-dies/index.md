---
title: "When Your PC Dies: Backing Up What Windows Forgets"
subtitle: "Your documents are the easy part. The list of programs, the settings and the proof that it works are the rest."
description: "Back up a Windows PC to your own server with a PowerShell script, keep a list of your programs, and test that the files really come back."
date: 2026-12-22
topics: [vibe-coding]
---

The laptop doesn't turn on. Your documents are in OneDrive, so you buy a new one and sign in. Then the questions start. Which programs did you have? Where was the export folder of the accounting program? Which printer settings made the labels fit? Nobody ever wrote that down, because it was all on the laptop.

This article shows how to back up a Windows PC to a server in your own network, including the things that a synced folder leaves out, and how to check that the backup is good.

## The options

**Option A: Sync your folders to the cloud.** It is easy, and it covers most documents. It is not a complete backup. A file that you delete or damage is soon deleted or damaged in the cloud too, and you depend on how long your provider keeps old versions.

**Option B: Make an image of the whole disk.** It brings back everything, exactly as it was. It is large, it is slow, and it is awkward when you only want one folder or when the new PC is a different model.

**Option C: Copy your files and settings, and write a list of the rest.** You get normal folders that you can open anywhere. Programs are installed again from the list.

I use Option C, with [a script](https://github.com/Deovandski/Deo-Scripts/tree/main/PowerShell/Backup-PC) that is free to copy.

## What is worth saving

| Save | Leave out |
|---|---|
| Documents, pictures, desktop | Windows itself |
| Settings of your programs | Programs you can install again |
| Bookmarks and profiles | Caches and temporary files |
| A list of your programs | Code that is already in Git |

The right column matters as much as the left one. A backup that copies every cache takes hours, and a backup that takes hours gets switched off.

## Building it

### Step 1: Try it without copying anything

Download the script, open PowerShell as administrator, and start with a dry run. Replace the destination with a folder on your own server or on an external disk.

```powershell
.\Backup-PC.ps1 -DestinationRoot '\\YOUR-NAS\Backup' -DryRun
```

It writes a list of what it would copy. Read it. This is the moment to notice that your project folder is on `D:`, which you can add with `-AdditionalPaths 'D:\Projects'`.

### Step 2: Run it

```powershell
.\Backup-PC.ps1 -DestinationRoot '\\YOUR-NAS\Backup' -KeepLast 8
```

Each run goes into a folder with the name of the PC and the date. `-KeepLast 8` deletes older backups once there are more than eight. Leave it out, and the script never deletes a backup.

This is the backup folder on my own server. Each computer has its own folder, and the script sits next to them, so every PC on the network can run the same copy.

![The PC Backup folder on a home server in Windows Explorer: three folders, one for each computer, with their names covered, next to the Backup-PC script and its runner](./backup-folder.png)

It should run as administrator for a reason. Windows can then make a snapshot of the disk, and the script copies from it. Without the snapshot, files that are open, such as your mailbox, may be skipped.

### Step 3: Look at the list of programs

Inside the backup, the `_System` folder has the part that a synced folder doesn't give you:

- `installed-programs.csv` lists every program that Windows knows about.
- `winget-packages.json` can install many of them again with one command: `winget import -i winget-packages.json`. It only covers the programs that [winget](https://learn.microsoft.com/en-us/windows/package-manager/winget/export) recognizes.
- There are also lists of your printers, network drives and environment variables.

### Step 4: Check that the files come back

A backup is a promise until you have opened a file from it. This script picks 50 random files from a folder and compares their content with the backup. Save it as `Test-Backup.ps1`:

```powershell
# Picks random files from your folder and checks that the backup holds the same content.
#   .\Test-Backup.ps1 -Original "$HOME\Documents" -Backup '\\YOUR-NAS\Backup\MYPC\2026-12-20\Documents' -Before 2026-12-20
param(
    [Parameter(Mandatory)] [string]$Original,
    [Parameter(Mandatory)] [string]$Backup,
    [Parameter(Mandatory)] [datetime]$Before,   # the day of the backup: newer files can't be in it
    [int]$Count = 50
)
$ErrorActionPreference = 'Stop'

$root = (Resolve-Path -LiteralPath $Original).ProviderPath.TrimEnd('\', '/')
$files = @(Get-ChildItem -LiteralPath $root -Recurse -File -ErrorAction SilentlyContinue |
    Where-Object { $_.LastWriteTime -lt $Before })
if (-not $files) { throw "No file in $Original is older than $Before." }

$checked = [Math]::Min($Count, $files.Count)
$problems = 0
foreach ($file in $files | Get-Random -Count $checked) {
    $relative = $file.FullName.Substring($root.Length + 1)
    $copy = Join-Path $Backup $relative
    if (-not (Test-Path -LiteralPath $copy)) { $state = 'MISSING' }
    elseif ((Get-FileHash -LiteralPath $file.FullName).Hash -ne (Get-FileHash -LiteralPath $copy).Hash) { $state = 'DIFFERENT' }
    else { continue }
    Write-Host "$state  $relative"
    $problems++
}
Write-Host "Checked $checked of $($files.Count) files: $problems with a problem."
if ($problems) { exit 1 }
```

In a test, one file was deleted from the copy and another one was damaged:

```text
DIFFERENT  f3.txt
MISSING  f2.txt
Checked 6 of 6 files: 2 with a problem.
```

A file that you changed after the backup is left out by `-Before`. A `MISSING` file can also be one that the backup skips on purpose, such as an installer.

This check was tested with PowerShell 7 on Linux, on a small folder. It uses only standard commands, but run it once on a folder that you know before you rely on it.

### Step 5: Put it on a schedule

The script's page has the commands for a weekly task. Then put a date in your calendar, twice a year, to restore one folder by hand. A task that quietly stopped in March is a very common way to lose a year.

## What this does not do

- **It isn't enough on its own.** A fire or a thief takes the PC and the server together, and an attacker who controls your PC may reach the share. Keep one more copy somewhere else, and disconnect it.
- **It doesn't encrypt.** The copy contains private files, and possibly keys and browser profiles. Limit who can open the share.
- **Saved browser passwords may not open on another PC.** Browsers protect them with your Windows account. Use a password manager, and don't count on the copied file.
- **Files that exist only in the cloud are skipped,** so the backup doesn't download your whole OneDrive.
- **It doesn't bring back Windows.** You start with a fresh installation.

## Further enhancements

- Let the task send you a message when it fails. The script ends with a different number for a clean run, for skipped files and for a failure.
- Write one page about how to restore, and print it. You will need it when the PC doesn't start.
- Add the folders of the programs that are special to your business to the test in Step 4.

## Final Thoughts

People plan for losing their files, and then spend a week on everything else. A list of programs takes no space and saves days. A backup that you have tested once is worth more than ten that you haven't.

If nobody in your company knows what would happen if one important PC died tonight, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find out calmly.
