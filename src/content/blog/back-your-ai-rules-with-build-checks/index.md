---
title: "When Your AI Ignores the Rules: Backing CLAUDE.md with Build Checks"
subtitle: "A rule in a document is a request. A failed build is a rule."
description: "AI coding agents miss written rules. See how to pick the rules worth enforcing, turn one into a small script, and stop the build when it is broken."
date: 2026-12-22
topics: [rules, vibe-coding]
---

You wrote the rules down. Your AI assistant reads them at the start of every task. Three weeks later you open your own website and find four different text sizes for the same kind of paragraph, because one rule out of two hundred was missed on a busy day.

This article shows how to turn a written rule into a check that stops the build. The examples come from [deovandski.com](https://github.com/Deovandski/Deovandski), my personal website, where Claude does most of the coding.

## The usual answers

**Option A: Write the rule more firmly.** Capital letters and "never" help a little. They also make the file longer, and a longer file gives every other rule less attention.

**Option B: Review every change by hand.** You should review what matters. A person reading their tenth change of the day will not notice that a font size is 19 pixels instead of 17, and that is a poor use of the person anyway.

## Option C: Let the build check it

A build check is a small script that looks for the broken rule and stops with an error. It never gets tired, and it reads every file every time. It also tells the AI exactly what to fix, so the AI usually repairs its own mistake before you see it.

### Step 1: Pick the right rules

Not every rule can be checked. "Write clearly" can't. These can:

- A value that must come from a fixed list, such as a text size or a colour.
- Two places that must agree, such as a link that must have a link back.
- Something that must exist, such as a description on every page.
- Something that must never appear, such as a password or a direct download link.

Start with a rule that has already been broken once. On my site, the opening text of one page came out bigger than the same text on the others. I asked for a rule to stop that from happening again. The rule and its check went in together.

### Step 2: Write the rule in one place

Keep the written rule short, and name the script that checks it:

```markdown
## Text sizes

- Every font size comes from the scale: `var(--step--1)` to `var(--step-4)`.
- A deliberate exception gets the comment `/* text-size: ok, <reason> */`
  on the same line.
- Checked on every build by `scripts/check-text-sizes.mjs`.
```

The exception matters. Without one, somebody will switch the whole check off the first time a real exception comes up.

### Step 3: Write the check

This is a simpler version of the script on my site, which only looks at certain kinds of text. Save it as `scripts/check-text-sizes.mjs`. It needs Node.js 20 or later and nothing else.

```js
import fs from 'node:fs';
import path from 'node:path';

const problems = [];

for (const name of fs.readdirSync('src', { recursive: true })) {
  if (!/\.(css|astro)$/.test(name)) continue;
  const file = path.join('src', name);
  fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    const size = line.match(/font-size:\s*([^;}]+)/);
    if (!size || line.includes('/* text-size: ok')) return;
    if (!/^var\(--step-+\d\)$/.test(size[1].trim())) {
      problems.push(`${file}:${i + 1}  font-size: ${size[1].trim()}`);
    }
  });
}

if (problems.length) {
  console.error('Use a size from the scale, such as var(--step-1). See CLAUDE.md, "Text sizes".');
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('Text sizes: OK');
```

Three things make a check useful: it names the file and line, it says what to do instead, and it points to the written rule. An AI agent that reads this message has everything it needs to fix the problem.

### Step 4: Run it before every build

In `package.json`, a script named `prebuild` runs by itself every time you run `npm run build`:

```json
{
  "scripts": {
    "prebuild": "node scripts/check-text-sizes.mjs",
    "build": "astro build"
  }
}
```

If your site is built by GitHub Actions, it now runs there too, because the workflow uses the same command.

### Step 5: Break it on purpose

A check that has never failed may not work at all. Add a bad value, run the build, and read the message:

```text
Use a size from the scale, such as var(--step-1). See CLAUDE.md, "Text sizes".
src/site.css:1  font-size: 19px
```

Then fix the value and run it again:

```text
Text sizes: OK
```

## A second example

My site has many tabs that link to each other, and I wanted every link to go both ways. As a written rule, that is easy to forget, because the missing half is on a page you are not looking at. The build now reads the list of links and stops when one has no link back. When the AI adds one side, the build asks for the other.

## Further enhancements

- **Run it sooner.** Many coding agents can run a script right after they edit a file, so the mistake is caught within seconds.
- **Warn first.** For an old project with hundreds of problems, print a warning at first, fix them in batches, and only then make it fail.
- **Remove checks too.** If a check only ever finds false alarms, delete it. People and agents both learn to ignore noise.

## Final Thoughts

I still write rules down, because the reason behind a rule can't be put in a script. For the few that keep getting broken, a small check does what a stronger sentence can't. Every time you correct your AI for the same thing twice, ask whether the build could have done it.

If you have a project whose rules exist only in your head, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you write them down and enforce the ones that matter.
