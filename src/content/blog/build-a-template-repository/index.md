---
title: "When Every Project Starts from Zero: Building a Template Repository"
subtitle: "Put the decisions you have already made in one place, and start the next project from there."
description: "A template repository gives each new project your rules, checks and setup from day one. How to build one, and the two problems it leaves you with."
date: 2026-12-22
topics: [vibe-coding, rules]
---

You start a new project and ask your AI assistant to set it up. It does a good job, and it does a different job than last time. The new project has no secrets check, because you forgot to ask. It has no rules file, because that is in the other project. A month later you have three projects, three ways of building them and three lists of things to fix.

This article shows how to put those decisions into a template repository, how to fill in the blanks for a new project, and what to do about the projects you started last year.

## The options

**Option A: Copy your last project.** Everybody does this once. You get the setup, along with the old project's name in eleven files and a feature that you didn't want.

**Option B: A generator.** A command asks questions and writes the files. It suits a team that starts projects every week, and it is a program that you now have to maintain.

**Option C: A GitHub template repository.** It is an ordinary repository with a **Use this template** button. New projects start with its files and [a single commit](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template), without its history. It can be built, tested and improved like any other project.

I use Option C. [My template](https://github.com/Deovandski/Deovandski-repo-template) started in November, and it carries what three earlier websites had settled on. The website that you are reading was made from it.

## Building it

### Step 1: Put in decisions, and leave out features

A good test is whether you would be annoyed to find it missing in a new project. Mine has:

- **Rules for AI agents,** such as what to run before a pull request and what to do with code from strangers.
- **Checks that run on every change,** such as types, secrets in the code and photos that carry a location.
- **Honest documents,** with a privacy policy, a security policy and a statement about how AI was used.
- **One working page.** It proves that the setup builds, and it is easy to replace.

### Step 2: Use placeholders that nobody could mean

Wherever the project's name belongs, write a word that can't appear by accident. Mine is `REPO-NAME`. A friendly placeholder like `my-app` will still be there in two years, because it looks like a choice.

### Step 3: Fill them in with one command

Save this as `tools/init.mjs`. It needs Node 18 or newer and Git.

```js
// First step in a repository made from the template:
//   node tools/init.mjs --repo harbor-bakery --name "Harbor Bakery"
// In CI, to catch a name that was never filled in:
//   node tools/init.mjs --check
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const PLACEHOLDERS = { repo: 'REPO-NAME', name: 'PROJECT-TITLE' };
const SKIP = new Set(['tools/init.mjs']);
const TEXT = /\.(md|json|ya?ml|html|css|js|mjs|ts|astro|txt)$/;

const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split('\0').filter((file) => TEXT.test(file) && !SKIP.has(file));
const args = process.argv.slice(2);

if (args.includes('--check')) {
  const left = files.filter((file) => {
    const text = readFileSync(file, 'utf8');
    return Object.values(PLACEHOLDERS).some((word) => text.includes(word));
  });
  left.forEach((file) => console.error(`${file} still has a placeholder.`));
  process.exit(left.length ? 1 : 0);
}

const value = (key) => args[args.indexOf(`--${key}`) + 1];
const missing = Object.keys(PLACEHOLDERS).filter((key) => !args.includes(`--${key}`) || !value(key));
if (missing.length || !/^[\w.-]+$/.test(value('repo'))) {
  console.error('Usage: node tools/init.mjs --repo harbor-bakery --name "Harbor Bakery"');
  process.exit(2);
}

for (const file of files) {
  const before = readFileSync(file, 'utf8');
  let after = before;
  for (const [key, word] of Object.entries(PLACEHOLDERS)) after = after.replaceAll(word, () => value(key));
  if (after !== before) { writeFileSync(file, after); console.log(`Filled in ${file}`); }
}
```

It changes only text files that Git knows about, so it never touches your pictures or your installed packages. It works in the folder you start it in, so run it from the top of the repository.

```text
> node tools/init.mjs --repo harbor-bakery --name "Harbor Bakery"
Filled in README.md
Filled in site.config.json
Filled in src/index.html
```

### Step 4: Catch the ones you forgot

Run `node tools/init.mjs --check` in the CI of the new project. Before the names were filled in, a test gave this and ended with an error:

```text
README.md still has a placeholder.
site.config.json still has a placeholder.
src/index.html still has a placeholder.
```

Skip this check in the template itself, where the placeholders belong. In GitHub Actions, that is one line on the job: `if: github.repository != 'your-name/your-template'`.

### Step 5: Turn it into a template

On GitHub, open the repository's **Settings** and select **Template repository**. Then write down what GitHub doesn't copy. My template's README has a step for creating a label by hand, because labels don't come along, and one of my rules needs it.

## What this does not do

- **It doesn't update the projects you already have.** This is the big one. A new project is a copy, and it has no link back. When I fix something in the template, each older website needs its own pull request.
- **It can't include large files stored with Git LFS.** GitHub [says so](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-template-repository).
- **It spreads mistakes too.** A weak setting in the template is a weak setting in everything you start from it.

## Further enhancements

- Write a line about each fix that older projects need, with a list of the projects that have it. An AI agent can then work through the list, one pull request at a time.
- Build the template on every change, like a real project, so you find out that it is broken before you need it.
- Move the parts that change often out of the template. My [separate scripts](https://github.com/Deovandski/Deo-Scripts) can be used without the rest.

## Final Thoughts

A template is a list of lessons that you don't want to learn again. Start with the three that hurt most and add the next one when it happens.

If your company has many small projects and each one is set up differently, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you agree on one start and bring the others along.
