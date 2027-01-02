---
title: "When 100% Coverage Isn't 100%: Building Test Badges You Can Trust"
subtitle: "Two small pictures in your README, and the files that the number left out."
description: "Put test and coverage badges in your README with one free GitHub Action. No outside service, no secret key, and files that no test touches count as 0%."
date: 2027-01-01
topics: [testing]
---

Your project has tests, and they all pass. The coverage report says 100%. You put that number at the top of the README, where a customer can see it.

Then a refund goes wrong. You look for the test, and there isn't one. The file with the refund code isn't in the coverage report at all. No test ever opened it, so the tool never counted it.

This article shows how to put two badges in your README, one for tests and one for coverage, and how to make sure that the second one counts the files nobody tested. They come from [Repo-Badges](https://github.com/marketplace/actions/repo-badges-tests-and-coverage), a free GitHub Action that I published on the GitHub Marketplace.

## The options

**Option A: Type the number yourself.** It is right on the day you write it. Nobody remembers to change it.

**Option B: Use a coverage service.** You upload your report, and a service such as Codecov keeps the history and draws the badge. You get a lot more than a badge. You also get another account, and uploads from your main branch [can need a secret key](https://docs.codecov.com/docs/codecov-tokens).

**Option C: Keep the number in a gist.** An action such as [Dynamic Badges](https://github.com/Schneegans/dynamic-badges-action) writes the value to a gist, which is a small file on GitHub outside your repository. You work out the number yourself, and the action needs a token saved as a secret.

**Option D: Keep the badges in your own repository.** The build reads the results, draws two pictures and saves them on a branch of their own. Nothing leaves GitHub, and there is no key to create or renew.

Choose Option B if you want charts and comments on pull requests. If you want two correct badges, choose Option D. That is what Repo-Badges does.

## The file that wasn't counted

Here is a small shop with two source files. `src/cart.js` has tests:

```js
export function discount(total, code) {
  if (code === 'SPRING') return total * 0.1;
  return 0;
}
```

`src/refund.js` doesn't:

```js
export function refund(order, today) {
  const days = (today - order.paid) / 86400000;
  if (days > 30) return 0;
  return order.total;
}
```

The tests are in `src/cart.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { discount } from './cart.js';

test('SPRING takes 10% off', () => assert.equal(discount(20, 'SPRING'), 2));
test('any other code does nothing', () => assert.equal(discount(20, 'WINTER'), 0));
```

Repo-Badges is one Python script inside, so you can also run it on your own computer. With the coverage report as it is, it prints this:

```text
**Tests:** 2 passed, 0 failed, 0 skipped

**Coverage:** 100% (10 of 10 lines)

| File | Covered | Lines |
| --- | ---: | ---: |
| src/cart.js | 100% | 4 |
| src/cart.test.js | 100% | 6 |
```

The refund file is missing, and the test file is counted as if it were part of the shop. Now tell it which files matter:

```bash
python3 Update-RepoPills.py --tests tests.xml --coverage coverage.lcov \
  --source "src/**/*.js" --source '!src/**/*.test.js'
```

```text
**Coverage:** 44% (4 of 9 lines)

| File | Covered | Lines |
| --- | ---: | ---: |
| src/refund.js | 0% | 5 |
| src/cart.js | 100% | 4 |
```

Same code, same tests. The file that needs a test is now at the top of the list.

![Three rows of badges: tests 2 passed with coverage 100% in green, tests 2 passed with coverage 44% in amber, and tests 1 of 2 failed in red with coverage 44%](./badges.png)

This happens in real projects too. My websites start from [a template](https://github.com/Deovandski/Deovandski-repo-template) with 36 tests. Without a list of files, its coverage is 63%. With the list, it is 27%. Some of those tests copy the project to a temporary folder and run it there, so the same files were counted many times over, and 18 files that no test touches were not counted at all. The badge in that README says 27%.

## Building it

### Step 1: Let your tests write their results

Repo-Badges reads two common file formats: JUnit for the tests and LCOV for the coverage. Most test tools can write them. Node 22 does it with nothing to install. This is the whole `test` script for your `package.json`:

```json
"scripts": {
  "test": "node --test --experimental-test-coverage --test-reporter=junit --test-reporter-destination=tests.xml --test-reporter=lcov --test-reporter-destination=coverage.lcov"
}
```

For Python, install `pytest` and `coverage`, then run:

```bash
python -m coverage run -m pytest --junitxml=tests.xml
python -m coverage lcov
```

The [README of Repo-Badges](https://github.com/Deovandski/Repo-Badges#setup) has a line for .NET as well, which it marks as not tried yet. If your tool writes neither format, you can pass a count such as `41/42` and get the tests badge only.

### Step 2: Add the workflow

Save this as `.github/workflows/tests.yml`:

```yaml
name: Tests
on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
      - run: npm test
      - uses: actions/upload-artifact@v7
        if: ${{ !cancelled() && github.event_name == 'push' }}
        with:
          name: test-results
          path: |
            tests.xml
            coverage.lcov

  badges:
    needs: tests
    if: ${{ !cancelled() && github.event_name == 'push' }}
    runs-on: ubuntu-latest
    permissions:
      contents: write
    concurrency:
      group: badges
    steps:
      - uses: actions/checkout@v7
      - uses: actions/download-artifact@v8
        with:
          name: test-results
      - uses: Deovandski/Repo-Badges@v1
        with:
          tests: tests.xml
          coverage: coverage.lcov
          source: |
            src/**/*.js
            !src/**/*.test.js
```

If your project has packages to install, add `npm ci` before `npm test`.

Three lines are easy to get wrong:

- **`!cancelled()` is there twice.** Without it, a failed test also skips the upload and the second job, and your README keeps showing the last green badge.
- **`contents: write` is only on the second job.** The job that runs your tests, and every package they load, can't change the repository.
- **`source` has two patterns.** The first one says what counts. The one with the `!` takes the tests out again.

### Step 3: Put the badges in the README

Replace `OWNER/REPO` with your own:

```markdown
[![Tests](https://raw.githubusercontent.com/OWNER/REPO/badges/tests.svg)](https://github.com/OWNER/REPO/actions)
[![Coverage](https://raw.githubusercontent.com/OWNER/REPO/badges/coverage.svg)](https://github.com/OWNER/REPO/actions)
```

These addresses work for public repositories. After the first merge, the action creates a branch called `badges` and the pictures appear. Don't delete that branch when you clean up. A new number can take a few minutes to show, because GitHub keeps a copy of each picture for a short time.

### Step 4: Read the summary, not only the badge

Every run also writes the table of files into its summary page, with the least covered file first. That is your list of what to test next. The badge only tells you whether it is worth opening.

## A few decisions behind it

- **It rounds down.** 99.9% shows as 99%, so 100% means every line.
- **It never fails your build.** A low number is information. If it stops the work, people start writing tests for the number.
- **It won't overwrite your branch.** If you already have a branch called `badges` with something else on it, the action stops and asks for another name.
- **It has nothing to install.** The action is one Python script of about 260 lines. Read it before you give it write access, as you should with any action.

It started as a script in [Deo-Scripts](https://github.com/Deovandski/Deo-Scripts), my collection of scripts to copy. That was the wrong home for it, because my other repositories run this one live, and a change to it reaches all of them. Now it has a repository of its own, with its own tests, and they try it on Windows and Linux at every change. Claude wrote the code under my direction.

## What this can't do

- **Coverage isn't quality.** It shows that a line ran, not that anybody checked the result. [Finding tests that test nothing](../find-tests-that-test-nothing/) is about that gap.
- **A file without tests counts every line,** blank lines and comments included. Some tools, such as the one for Python, count only the lines that do something in files they know. An untested file can weigh a little more than it should.
- **There is no history.** You see today's number. If you want a chart, use a coverage service.
- **`@v1` moves.** It always points to the newest version 1. If you want to approve every change yourself, [lock your actions](../lock-your-github-actions/).

## Final Thoughts

A badge is a promise to whoever opens your repository. 44% with every file counted tells them more than 100% with the refunds left out, and it tells you where to start.

If you have inherited a project and want to know how much of it is really tested, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can find out with you.
