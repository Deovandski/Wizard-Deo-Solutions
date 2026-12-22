---
title: "When Two Projects Need the Same Facts: Building a Copy That Can't Drift"
subtitle: "Pick one owner for each fact, copy it with a script, and let the build catch the rest."
description: "Two projects that keep their own copy of the same list will disagree one day. A small script and a build check keep them in step."
date: 2026-12-22
topics: [vibe-coding, rules]
---

Your website lists the opening hours of your stores. So does your ordering app. They are two projects in two repositories, and last month someone changed the hours in one of them. A customer drove to a closed store with a confirmation from your app in their hand.

This article shows how to give each fact one owner, copy it to the other project with a script, and make the build fail when the copy is wrong.

## The options

**Option A: Ask at run time.** The app reads the hours from the website each time. They are always current, and the app stops working when the website does.

**Option B: A shared package.** You publish the facts as a package with version numbers. This is a good choice for many projects, or for facts that come with code. For one list, it is a lot of ceremony.

**Option C: A generated copy with a check.** One repository owns the file. A script copies it into the other one, and a check in the build refuses copies that were edited by hand.

## How it works in my projects

My novel series has a public [world lore](https://husbandoutworld.com/), and it says where every creature lives. My fishing game is in another repository, and it needs the same answers to decide where each fish bites. A game can't read another repository while someone is playing, so [a script](https://github.com/Deovandski/Sinoi-the-fisherman/blob/main/tools/habitats.py) writes a copy into it.

The script settles the technical part. The harder part is the rule on top: "The game needs to obey the world lore always, if there is something discrepant we will need to fix on HusbandOutWorld." When the two disagree, nobody has to discuss which one is right. The fix goes to the owner, and then the copy is made again.

## Building it

### Step 1: Decide who owns the fact

Choose the project where the person who knows the answer already works. In this example, the website owns `data/stores.json`:

```json
{
  "stores": [
    { "id": "fargo", "city": "Fargo", "opens": "07:00", "closes": "18:00" },
    { "id": "moorhead", "city": "Moorhead", "opens": "08:00", "closes": "17:00" }
  ]
}
```

The app adds what only the app knows, in a file of its own called `data/app-stores.json`:

```json
[
  { "id": "fargo", "pickup": true },
  { "id": "moorhead", "pickup": false }
]
```

It refers to a store by its `id` and never repeats the city or the hours.

### Step 2: Write the copy script

Save this in the app as `tools/pull-stores.mjs`. It needs Node 18 or newer.

```js
// Copies the store facts from the company website, which owns them, into this app.
//   node tools/pull-stores.mjs                       from GitHub
//   node tools/pull-stores.mjs --from ../website     from a copy on this computer
//   node tools/pull-stores.mjs --check               for CI: no network, changes nothing
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SOURCE = 'https://raw.githubusercontent.com/your-name/website/main/data/stores.json';
const COPY = 'data/stores.json';
const APP = 'data/app-stores.json';

const args = process.argv.slice(2);
const hash = (stores) => createHash('sha256').update(JSON.stringify(stores)).digest('hex').slice(0, 12);

async function readSource() {
  const at = args.indexOf('--from');
  if (at >= 0) return readFileSync(join(args[at + 1], 'data/stores.json'), 'utf8');
  const answer = await fetch(SOURCE);
  if (!answer.ok) throw new Error(`${SOURCE} answered ${answer.status}`);
  return answer.text();
}

function check() {
  const problems = [];
  const { _hash, stores } = JSON.parse(readFileSync(COPY, 'utf8'));
  if (hash(stores) !== _hash) problems.push(`${COPY} was edited by hand. Change it in the website, then pull again.`);

  const known = new Set(stores.map((store) => store.id));
  for (const { id } of JSON.parse(readFileSync(APP, 'utf8'))) {
    if (!known.has(id)) problems.push(`${APP} uses the store "${id}", which the website does not have.`);
  }
  return problems;
}

if (!args.includes('--check')) {
  const stores = JSON.parse(await readSource()).stores.sort((a, b) => (a.id < b.id ? -1 : 1));
  const lines = stores.map((store) => `    ${JSON.stringify(store)}`).join(',\n');
  writeFileSync(COPY, `{
  "_about": "Copied from the website by tools/pull-stores.mjs. Never edit it by hand.",
  "_hash": "${hash(stores)}",
  "stores": [\n${lines}\n  ]\n}\n`);
  console.log(`Copied ${stores.length} stores.`);
}

const problems = check();
problems.forEach((problem) => console.error(problem));
if (problems.length) process.exit(1);
console.log('The app and the website agree.');
```

Three details do most of the work:

- **The copy says that it is a copy.** The `_about` line is for the next person, or the next AI agent, who opens the file to change it.
- **It carries a fingerprint.** `_hash` is calculated from the stores. If someone edits a line, it no longer matches.
- **One store per line, sorted by `id`.** A reviewer sees exactly which store changed.

### Step 3: Check it in every build

Add `node tools/pull-stores.mjs --check` to your CI. It doesn't use the network, so your build doesn't depend on the other project being reachable. In a test, changing an opening time by hand gave this:

```text
data/stores.json was edited by hand. Change it in the website, then pull again.
```

And when the website renamed the store `fargo`, pulling the new list gave this:

```text
data/app-stores.json uses the store "fargo", which the website does not have.
```

The second message is the more useful one. The copy itself was perfect, and the app would still have broken.

### Step 4: Tell your AI agents

Add two lines to your rules file: which project owns the facts, and that the copy is never edited by hand. An agent that is asked to fix the hours in the app will otherwise do exactly that.

## What this does not do

- **It doesn't update by itself.** The check proves that the copy is untouched, and it can't tell that the website has moved on. Someone or something has to run the script again.
- **The fingerprint isn't a lock.** Anyone can calculate a new one. It catches accidents, and it won't stop a person who wants to get around it.
- **Private repositories need a key.** The address in the script works for public ones. For a private one, use `--from` with a copy on the same computer.

## Further enhancements

- Run the script on a schedule and let it open a pull request when something changed.
- Print the exceptions that your app makes, each with its reason. My game's check lists them, so they stay visible.
- Read a branch of the owner's repository, to try a change in both projects before it is final.

## Final Thoughts

Two copies of a fact aren't the problem. Two owners are. Once everybody knows where a fact is changed, the copying is a small script, and the disagreement shows up in your build and not in front of a closed store.

If your systems disagree about the same customers, products or prices, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you decide who owns what and connect them.
