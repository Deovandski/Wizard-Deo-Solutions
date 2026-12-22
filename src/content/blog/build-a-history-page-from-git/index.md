---
title: "When Progress Is Hard to Show: Building a History Page from Git"
subtitle: "Let the project count its own work, and keep the numbers of finished versions as they were."
description: "Turn your Git history into a public page with the dates, changes and size of each version, using two short scripts and one file you write yourself."
date: 2026-12-22
topics: [vibe-coding]
---

Your client asks what happened in the last three months. You know that it was a lot. You open the list of changes, and it says "fix", "fix again" and "update packages". The work is all there, and none of it is visible.

This article shows how to build a history page that counts the work from your Git repository, and adds the one thing that Git can't know: what each version meant.

## The options

**Option A: Write a changelog by hand.** It has the best sentences, and it is the first thing to be skipped in a busy week.

**Option B: Generate a changelog from commits.** It never forgets. It also publishes every "fix again", and few clients want to read that.

**Option C: Your words, counted numbers.** You write one sentence for each version. A script adds the dates, the merged changes and the size.

My fishing game has [such a page](https://deovandski.github.io/Sinoi-the-fisherman/history.html). The reason was simple: "This is history in the making so I want to preserve the progress." Each version has its numbers, what a player could do in it, and screenshots.

## Building it

### Step 1: Write down your versions

Create `versions.json` with the first and last commit of each version. The current one has no end yet.

```json
[
  { "name": "0.1", "from": "7b663b0", "to": "f2e4aad", "summary": "The groundwork, before there was a game to play." },
  { "name": "0.2", "from": "8bf9b7c", "to": null, "summary": "The game becomes a game." }
]
```

Dates would be easier to write. Commits are exact, and nobody has to ask what "early December" included.

### Step 2: Count

Save this as `count-versions.mjs`. It needs Node 18 or newer and Git, and it reads your repository without changing it. Change `CODE` to the kinds of files that you write yourself.

```js
// Works out the numbers for each version in versions.json from the Git history.
// A version with an end keeps its numbers. The one with "to": null is counted again.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const CODE = ['*.js', '*.ts', '*.css', '*.html', '*.py', '*.gd'];
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1e9 }).trim();
const day = (commit) => git('log', '-1', '--format=%cs', commit);

if (git('rev-parse', '--is-shallow-repository') === 'true') {
  console.error('This copy has only part of the history. Run: git fetch --unshallow');
  process.exit(1);
}

function linesOfCode(commit) {
  let counts = [];
  try { counts = git('grep', '-I', '-c', '', commit, '--', ...CODE).split('\n'); }
  catch { /* git grep ends with an error when no file matches: no code yet */ }
  return counts.reduce((sum, line) => sum + Number(line.slice(line.lastIndexOf(':') + 1)), 0);
}

const versions = JSON.parse(readFileSync('versions.json', 'utf8'));
versions.forEach((version, i) => {
  if (version.to && version.numbers) return;
  const end = version.to ?? 'HEAD';
  const range = i === 0 ? end : `${versions[i - 1].to}..${end}`;
  const merges = git('log', '--first-parent', '--format=%s', range).split('\n')
    .filter((subject) => /^Merge pull request #\d+|\(#\d+\)$/.test(subject));
  version.numbers = {
    from: day(version.from),
    to: day(end),
    commits: Number(git('rev-list', '--count', range)),
    pullRequests: merges.length,
    linesOfCode: linesOfCode(end),
  };
});

writeFileSync('versions.json', JSON.stringify(versions, null, 2) + '\n');
console.table(Object.fromEntries(versions.map((version) => [version.name, version.numbers])));
```

With the four versions of my game, it gives this:

```text
version  from        to          commits  pullRequests  linesOfCode
0.1      2026-11-08  2026-12-02       65            25        11586
0.2      2026-12-02  2026-12-04      221            89        38105
0.3      2026-12-04  2026-12-11      324           138        59917
0.4      2026-12-11  2026-12-22      615           269       112141
```

Two decisions are worth a second look:

- **A finished version keeps its numbers.** The script skips a version that has an end and has been counted. Your page doesn't change its story when you later clean up the repository.
- **It refuses to count half a history.** Build services often download only the newest commit, and every number would be wrong without any error. In GitHub Actions, set `fetch-depth: 0` on the checkout step.

### Step 3: Write the page

Save this as `history-page.mjs`:

```js
// Writes history.html from versions.json, newest version first.
import { readFileSync, writeFileSync } from 'node:fs';

const safe = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const count = (number) => number.toLocaleString('en-US');

const versions = JSON.parse(readFileSync('versions.json', 'utf8')).reverse();
const sections = versions.map(({ name, summary, to, numbers }) => `
<section>
  <h2>Version ${safe(name)}</h2>
  <p>${numbers.from} to ${to ? numbers.to : 'today'}. ${safe(summary)}</p>
  <ul>
    <li>${count(numbers.pullRequests)} changes merged</li>
    <li>${count(numbers.commits)} commits</li>
    <li>${count(numbers.linesOfCode)} lines of code at the end</li>
  </ul>
</section>`);

writeFileSync('history.html', `<!doctype html>
<html lang="en">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>History</title>
<h1>History</h1>${sections.join('\n')}
</html>
`);
console.log(`Wrote history.html with ${versions.length} versions.`);
```

Run both scripts before each deploy, and the numbers of the current version stay up to date.

### Step 4: Add a picture of each version

Numbers convince people who already care. A screenshot shows the progress to everyone else. Take them when a version ends, because it is much harder later. For my game, a script goes back to an old commit, starts the game as it was then and takes the pictures again.

## What the numbers don't say

- **Lines of code aren't progress.** A good cleanup makes the number smaller. I show it because it gives a feeling for size, next to numbers that mean more to a player, such as how many kinds of fish there are.
- **Commits aren't effort.** With AI agents, a day can have a hundred of them. My game's counts are high for that reason, and [the disclosure](../write-an-honest-ai-disclosure/) says who wrote the code.
- **It counts merged pull requests by their title.** Git has no such number. The script looks for the titles that GitHub writes, and a team that renames them will get a zero.
- **It publishes your pace.** Think about whether clients should see a quiet month before you make the page public.

## Further enhancements

- Count what your users care about, such as reports, languages or supported devices. If they are in a data file, Git can read that file at every version.
- [Get-GitHistoryStats](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/Get-GitHistoryStats) is a longer version of the first script. It also counts issues from GitHub and lists in data files.
- Use the same numbers in your monthly report to a client, so both come from one place.

## Final Thoughts

People forget what a project looked like at the start, and the people who built it forget first. The history is already in your repository. It needs one honest sentence for each version, and someone to count.

If you need to show a client or an owner where the time went, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you build that view from what you already have.
