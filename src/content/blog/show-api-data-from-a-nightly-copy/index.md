---
title: "When Every Visitor Calls the API: Building a Nightly Copy"
subtitle: "Ask once a night, save the answer, and let every visitor read the same file."
description: "Stop spending API calls on every page view. A nightly GitHub Actions job saves a small copy, and a button still fetches live data."
date: 2026-12-22
topics: [vibe-coding]
---

Your page shows the latest releases of the tools you support, straight from GitHub. It worked while you were testing. Then a customer opened it from an office where forty people share one internet connection, and the list was empty. GitHub allows [60 calls an hour](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) without a key, and the office had used them up.

This article shows how to ask for the data once a night, keep a copy next to your page, and leave a button for people who need it live.

## The options

**Option A: Call the API from the page.** The data is always current, and there is nothing to run. It is a good choice when the limit is generous and the service allows calls from a browser. Each visitor spends calls, though, and waits for the answer.

**Option B: Put a small server in between.** The server holds the key and remembers the answer for a few minutes. This is the right design when the data changes all day. It also gives you a server to pay for, update and watch.

**Option C: A nightly copy.** A scheduled job asks the API with a key, keeps the few fields you show, and saves them as a file. Visitors read the file, which costs them no calls at all.

My personal website had this problem with three lists about my own GitHub projects. They needed about 40 calls for one of the lists alone. Now [a script](https://github.com/Deovandski/Deovandski/blob/main/scripts/github-tracker.mjs) runs before each deploy, and the deploy is set to run every night. Each list opens with that copy, and has a button that asks GitHub live.

## Building it

### Step 1: Write the script

Save this as `tools/snapshot.mjs`. It needs Node 18 or newer and nothing else.

```js
// Asks GitHub for our latest releases and writes public/releases.json.
import { writeFileSync } from 'node:fs';

const REPOS = ['withastro/astro', 'microsoft/TypeScript'];
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('No token, so no copy was made.');
  process.exit(0);
}

try {
  const releases = [];
  for (const repo of REPOS) {
    const answer = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
    });
    if (!answer.ok) throw new Error(`${answer.status} for ${repo}`);
    const { tag_name, html_url, published_at } = await answer.json();
    releases.push({ repo, tag: tag_name, url: html_url, published: published_at });
  }
  const copy = { fetched: new Date().toISOString(), releases };
  writeFileSync('public/releases.json', JSON.stringify(copy, null, 1) + '\n');
  console.log(`Saved ${releases.length} releases.`);
} catch (error) {
  console.log(`::warning::No nightly copy: ${error.message}`);
}
```

Two decisions are worth a second look. The script writes the file only after every answer arrived, so visitors never get half a list. And when GitHub fails, it warns and lets the build go on, because a missing list shouldn't stop you from publishing the rest of the site.

### Step 2: Run it every night

In the workflow that publishes your website, add a schedule and one step before the build:

```yaml
on:
  push:
    branches: [main]
  schedule:
    - cron: '17 9 * * *'

# ...in the build job, before the site is built:
      - name: Nightly copy of the releases
        run: node tools/snapshot.mjs
        env:
          GITHUB_TOKEN: ${{ github.token }}
```

GitHub creates that token for each run, so there is no key to store. It allows [1,000 calls an hour](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) for each repository. The time is in UTC unless you set a time zone. The example starts at 17 minutes past the hour because GitHub says that [scheduled runs can be delayed](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) at busy times, and the start of each hour is one of them.

### Step 3: Show the copy, and say how old it is

```html
<ul id="releases"></ul>
<p id="when" role="status"></p>
<button id="live" type="button">Check now</button>

<script type="module">
const list = document.querySelector('#releases');
const when = document.querySelector('#when');

function show(releases) {
  list.replaceChildren(...releases.map(({ repo, tag, url }) => {
    const link = document.createElement('a');
    link.href = url;
    link.textContent = `${repo}: ${tag}`;
    const item = document.createElement('li');
    item.append(link);
    return item;
  }));
}

const copy = await fetch('/releases.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
if (copy) {
  show(copy.releases);
  when.textContent = `From the nightly copy, taken ${new Date(copy.fetched).toLocaleString()}.`;
} else {
  when.textContent = 'There is no nightly copy yet. Press Check now.';
}
</script>
```

The sentence with the time is not decoration. If the job stops working, it is the only thing on the page that tells anyone.

### Step 4: Keep a button for live data

Add this before the closing `</script>`:

```js
document.querySelector('#live').addEventListener('click', async () => {
  try {
    const releases = await Promise.all(['withastro/astro', 'microsoft/TypeScript'].map(async (repo) => {
      const answer = await fetch(`https://api.github.com/repos/${repo}/releases/latest`);
      if (!answer.ok) throw new Error(answer.status);
      const { tag_name, html_url } = await answer.json();
      return { repo, tag: tag_name, url: html_url };
    }));
    show(releases);
    when.textContent = 'Checked just now.';
  } catch {
    when.textContent = 'GitHub did not answer. The list above is unchanged.';
  }
});
```

Now only the people who press the button spend calls, and when the limit is used up they keep the list they had.

In a test, this script and this page ran against a stand-in for GitHub's answers, including a refusal and a missing copy. This exact workflow has not been run on GitHub.

## What this does not do

- **It isn't for data that changes by the minute.** Stock, prices and bookings need Option A or B.
- **It can stop without telling you.** In a public repository, GitHub turns off scheduled runs after [60 days without activity](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows).
- **It makes the data public.** The key stays private, but the file doesn't. If the token can see private projects, choose the fields with care.
- **Not every service allows copies.** Read the terms before you store somebody else's data.

## Further enhancements

- **Warn when the copy is old.** If `fetched` is more than two days ago, show a different sentence.
- **Keep the last good copy.** If the job fails, download yesterday's file from your own website before you build.
- **Share the code.** The list of projects is written twice above. In a real project, keep it in one file that both parts read.

## Final Thoughts

Ask yourself how old the answer may be before somebody makes a wrong decision. If one day is fine, one call a night can serve everyone.

If your pages depend on a service that keeps saying no, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you design around it.
