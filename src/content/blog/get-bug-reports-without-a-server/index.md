---
title: "When Users Can't Tell You What Broke: Getting Bug Reports Without a Server"
subtitle: "A filled-in form, a crash that is noticed next time, and one false alarm."
description: "Add a Report button that opens a GitHub issue with version, browser and last errors filled in, and notice a crash on the next visit. No server, no tracking."
date: 2026-12-23
topics: [ai, vibe-coding]
---

A customer writes: "your app doesn't work". You ask which version, which browser, and what they pressed. They answer two days later that it works now.

You could install a service that collects errors from every visitor. It also collects data about people, it belongs in your privacy policy, and it costs money every month.

For a small app or an open source project, there is a simpler way. This article shows how to build a Report button that fills in the boring parts, and how to notice a crash without sending anything to anybody.

## The options

**Option A: An email address.** Everybody can use it. You get "doesn't work", and the questions start.

**Option B: An error tracking service.** You hear about every error, even from people who would never write. In return, your app reports on its visitors.

**Option C: A link to a form that is already filled in.** The user sees everything before it is sent, and sends it from their own account. If they don't press the button, you learn nothing.

If your project is on GitHub, option C needs no server, because GitHub has the form.

## Where this comes from

I asked for this in my open source game, [Sinoi the Fisherman](https://github.com/Deovandski/Sinoi-the-fisherman): "[On app crash, have the option for the user to open an issue on the repo.](https://github.com/Deovandski/Sinoi-the-fisherman/issues/475) Everything is public anyways so that should be possible."

![Three versions of the game's Report issue window. The first has an empty title and description. The second appears after a crash, with the title "The game closed unexpectedly" and a Not now button. The third shows the details that the game adds, such as version and system](./report-issue.png)

A day later, I used it to report a problem with the report itself. More about that below, because it is the part that you can save yourself.

## Building it

### Step 1: The form

Save this as `index.html`:

```html
<!doctype html>
<meta charset="utf-8">
<title>Report a problem</title>
<p id="offer" hidden>The app closed unexpectedly last time. Sorry! You can tell us below.</p>
<form id="report">
  <label>Title <input name="title" required></label>
  <label>What happened? <textarea name="words"></textarea></label>
  <details><summary>What we add</summary><pre id="facts"></pre></details>
  <button>Open the report on GitHub</button>
</form>
<script src="report.js"></script>
```

"What we add" lets people see what goes along with their words. Nobody has to trust you.

### Step 2: The script

Save this as `report.js` next to it, and change the first two lines:

```js
const REPO = 'your-name/your-repo';
const VERSION = '1.4.2';
const MARK = 'app-running';
const ERRORS = 'app-errors';

// 1. Did the last visit end well? Ask before this visit sets its own mark.
const crashed = localStorage.getItem(MARK) === 'yes';
const errors = JSON.parse(localStorage.getItem(ERRORS) || '[]');
document.getElementById('offer').hidden = !crashed;

// 2. "I'm running." Cleared when the page is closed, reloaded or put away.
const running = () => localStorage.setItem(MARK, 'yes');
const ended = () => localStorage.removeItem(MARK);
running();
addEventListener('pagehide', ended);
document.addEventListener('visibilitychange', () => (document.hidden ? ended() : running()));

// 3. Keep the last five errors, so that they survive a crash.
addEventListener('error', (event) => {
  errors.push(`${event.message} (${(event.filename || '').split('/').pop()}:${event.lineno})`);
  localStorage.setItem(ERRORS, JSON.stringify(errors.slice(-5)));
});

function facts() {
  return [
    `Version: ${VERSION}`,
    `Page: ${location.pathname}`,
    `Browser: ${navigator.userAgent}`,
    `Window: ${innerWidth}x${innerHeight}, language ${navigator.language}`,
    `Closed unexpectedly before this visit: ${crashed ? 'yes' : 'no'}`,
    `Last errors: ${errors.slice(-5).join(' | ') || 'none'}`,
  ].join('\n');
}

// 4. A link to GitHub's own form, filled in. Nothing is sent by this page.
function link(title, words) {
  const letters = [...words];                 // whole characters, so an emoji is never cut in half
  let url;
  do {
    const body = `${letters.join('')}\n\n### From the app\n\`\`\`\n${facts()}\n\`\`\``;
    url = `https://github.com/${REPO}/issues/new?` + new URLSearchParams({ title, body });
    letters.length = Math.floor(letters.length * 0.9);
  } while (url.length > 7500 && letters.length);
  return url;
}

document.getElementById('facts').textContent = facts();
document.getElementById('report').addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(event.target);
  window.open(link(data.get('title'), data.get('words')), '_blank', 'noopener');
});
```

A crashed page can't report anything, because it's gone. So the trick is to look at it from the other side. While the app runs, there is a mark in the browser's storage. A normal goodbye removes it. If the mark is still there on the next visit, the last one didn't end normally.

GitHub reads `title` and `body` from the address of its new-issue page. An address can't be endless, so the script shortens the text until it fits. It cuts by whole characters. A cut in the middle of an emoji or an accent breaks the link, which is a mistake that [my game had to fix](https://github.com/Deovandski/Sinoi-the-fisherman/issues/636).

### Step 3: Test the crash, and test the opposite

I tested this page in Chrome with a script that loads it, reloads it, and then really crashes the tab:

| Step | What the page does |
|---|---|
| First visit | no offer |
| Reload, twice | no offer |
| The tab crashes, then a new visit | offers the report |
| Reload after that | no offer |

After the crash, the details include the last error from before it:

```text
Version: 1.4.2
Page: /
Window: 1280x720, language en-US
Closed unexpectedly before this visit: yes
Last errors: Uncaught Error: the cart is empty (:1)
```

You can try the crash yourself. Open the page in Chrome, type `chrome://crash` into the address bar of that tab, and then open the page again.

## The false alarm

This is the report that I sent from my own game, [through its own form](https://github.com/Deovandski/Sinoi-the-fisherman/issues/505):

> Claude, this message is appearing after every update... There was no crash before so something is off.

The first version kept the mark in a file. In a browser, a game's files aren't saved right away, but a moment later. An update reloads the page. The mark was removed, the page was gone before that was saved, and the next visit found the old mark. Every update looked like a crash.

[The fix](https://github.com/Deovandski/Sinoi-the-fisherman/pull/506) was to use `localStorage`, as in the script above, because it writes at once. A test now loads the game, reloads it three times, crashes it, and checks each answer.

The lesson is in the table. It's easy to test that a crash is noticed. The rows that say "no offer" are the ones that keep people from learning to ignore your message.

## What to put in, and what to leave out

- **Put in** what you always ask for: version, page, browser, window size, language, and the last errors.
- **Leave out** names, email addresses, what is in the cart, and anything from a form. An issue on GitHub is public. Say so next to the button.
- **Write it in your privacy policy.** The page stores two small things in the browser and sends nothing by itself. That fits in one sentence.
- **Expect strangers.** A report is text from the internet. If an AI agent reads your issues, it should treat them as information, and [not as instructions](../write-an-outside-contribution-rule-for-your-ai-agent/).

## What this can't do

- **It needs a GitHub account.** That's fine for developers and players of an open source game. For your hairdresser's customers, use the same script with a `mailto:` link, and keep the text shorter.
- **It can't see everything.** An empty battery looks like a crash. If two tabs are open, closing one removes the mark for both.
- **Nobody is forced to press.** You won't learn how many people had the problem.

## Final Thoughts

People do want to tell you what went wrong. They don't know what you need, and they shouldn't have to. Fill in the form for them, show them what is in it, and let them press the button.

If your users say "it doesn't work" and you would like to know more, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you build the button.
