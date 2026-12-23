---
title: "When a Bookmark Isn't Enough: Making a Website Installable"
subtitle: "An icon on the home screen, a window of its own, and pages that open without a signal."
description: "Turn a finished static website into an app people can install. Two short files add the manifest, the icons and offline pages, tested in a real browser."
date: 2026-12-23
topics: [vibe-coding]
---

Your customers use your website every day. They open the browser, type two letters, pick the address and wait. In the elevator, they get a dinosaur. Somebody suggests an app, and you think about two stores, two reviews and two codebases for pages that already work.

There is a step in between. A website can be installed from the browser. It gets its own icon and its own window, and it can open without a signal. This article shows how to add that to a finished static site with two short files.

## The options

**Option A: A bookmark on the home screen.** It costs nothing, and any website can do it. You get an icon, and often a blurry one. Nothing works offline.

**Option B: A store app.** You need one if you want to be found in a store, or if you use parts of the phone that a browser can't reach. For everything else, it is a lot of work for the same pages.

**Option C: An installable website.** The browser needs a small file that describes the app, and icons in the right sizes. A second file, the worker, makes it work offline. This is what we build.

## What browsers ask for

For Chrome, the [list](https://web.dev/articles/install-criteria) is short: a secure address, a name, a start page, a way to display it, and icons of 192 and 512 pixels. Chrome [no longer needs a worker](https://developer.chrome.com/blog/update-install-criteria) to install a site from its menu. You still want one, because without it your app shows an error page as soon as the signal is gone.

## Building it

You need Python with Pillow (`pip install pillow`), your finished site in a folder, and a square logo of 512 pixels or more.

### Step 1: The worker

Save this as `worker.js`. It decides what the browser does when a page is requested.

```js
// The newest version first. The saved copy is for bad days: no signal, or no answer in 4 seconds.
const CACHE = 'site-v1';
const HOME = self.registration.scope;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(new Request(HOME, { cache: 'no-cache' }))));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('site-') && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const worthSaving = ['document', 'style', 'script', 'font'].includes(request.destination);
  if (request.method !== 'GET' || !request.url.startsWith(HOME) || !worthSaving) return;
  event.respondWith(answer(request));
});

async function answer(request) {
  const cache = await caches.open(CACHE);
  const network = fetch(request.url, { cache: 'no-cache' }).then(async (response) => {
    if (response.redirected) return Response.redirect(response.url);
    if (response.ok) await cache.put(request.url, response.clone());
    return response;
  });
  const patience = new Promise((resolve) => setTimeout(resolve, 4000));
  const fresh = await Promise.race([network, patience]).catch(() => null);
  if (fresh) return fresh;
  const saved = await cache.match(request.url);
  if (saved) return saved;
  if (request.destination === 'document') {
    const home = await cache.match(HOME);
    if (home) return home;
  }
  return network;
}
```

The order is the important decision. Many examples answer from the saved copy first, because it is fast. Then your visitors get last week's prices, and you can't reach their phones to fix it. This worker asks your server first. It uses the saved copy when there is no signal, or when no answer comes within four seconds.

It saves pages as people open them, along with their styles, scripts and fonts. It leaves pictures out, so it doesn't fill anybody's phone.

### Step 2: The rest

Save this next to it as `make_installable.py`, and change the names and colors at the top.

```python
import json
import re
import sys
from pathlib import Path

from PIL import Image

NAME, SHORT_NAME = "Harbor Bakery", "Bakery"
THEME, BACKGROUND = "#7a3b12", "#fff6e9"
BASE = "/"                                       # "/my-repo/" for a site in a folder
MARK = "<!-- installable -->"

site, logo = Path(sys.argv[1]), Image.open(sys.argv[2]).convert("RGBA")
icons = site / "icons"
icons.mkdir(exist_ok=True)


def icon(name, size, share, background=None):
    """The logo in the middle of a square, taking up this share of its width."""
    square = Image.new("RGBA", (size, size), background or (0, 0, 0, 0))
    art = logo.copy()
    art.thumbnail((round(size * share), round(size * share)), Image.LANCZOS)
    square.alpha_composite(art, ((size - art.width) // 2, (size - art.height) // 2))
    (square.convert("RGB") if background else square).save(icons / name)
    return {"src": f"{BASE}icons/{name}", "sizes": f"{size}x{size}", "type": "image/png"}


manifest = {
    "id": BASE, "start_url": BASE, "scope": BASE, "display": "standalone",
    "name": NAME, "short_name": SHORT_NAME,
    "theme_color": THEME, "background_color": BACKGROUND,
    "icons": [
        icon("icon-192.png", 192, 1.0),
        icon("icon-512.png", 512, 1.0),
        {**icon("icon-maskable.png", 512, 0.72, BACKGROUND), "purpose": "maskable"},
    ],
}
icon("apple-touch-icon.png", 180, 0.86, BACKGROUND)
(site / "manifest.webmanifest").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

worker = (Path(__file__).parent / "worker.js").read_text(encoding="utf-8")
(site / "sw.js").write_text(worker, encoding="utf-8")

tags = f"""{MARK}
<link rel="manifest" href="{BASE}manifest.webmanifest">
<link rel="apple-touch-icon" href="{BASE}icons/apple-touch-icon.png">
<meta name="theme-color" content="{THEME}">
<script>navigator.serviceWorker?.register("{BASE}sw.js", {{ scope: "{BASE}" }});</script>
{MARK}"""
changed = 0
for page in site.rglob("*.html"):
    html = page.read_text(encoding="utf-8")
    without = re.sub(f"{MARK}.*?{MARK}\n?", "", html, flags=re.S)
    new = without.replace("</head>", tags + "\n</head>", 1)
    if new != html:
        page.write_text(new, encoding="utf-8")
        changed += 1
print(f"manifest, worker and 4 icons written, {changed} pages changed")
```

Run it on the finished site, after every build:

```text
$ python3 make_installable.py site logo.png
manifest, worker and 4 icons written, 2 pages changed

$ python3 make_installable.py site logo.png
manifest, worker and 4 icons written, 0 pages changed
```

### Step 3: Look at the icons

This is the part that most people get wrong, because it looks fine on their own phone. Here is a logo with a frame around it, so that you can see what gets lost:

![Four icons of a loaf of bread with a square frame. The first is the plain logo. In the second, a circle cuts off most of the frame. In the third, a smaller logo on a cream background fits inside the circle. The fourth is on a cream square with round corners](./four-icons.png)

1. **The plain logo**, for browsers and desktops.
2. **The plain logo on Android.** The phone may cut every icon into a circle, and your logo loses its edges.
3. **The maskable icon.** The logo takes up 72 percent of the width and has a background, so that a circle cuts away only the background.
4. **The Apple icon.** iPhones round the corners and don't like transparency, so it gets a background too.

## Testing it

The test ran in Chromium, against a small bakery site with two pages:

```text
Problems that stop an install       none
After a new version is published    the new page, on the first visit
Server takes 7 seconds              the saved page, after 4.0 seconds
Server is switched off, home page   opens, with its styles
Server is switched off, menu        opens, because it was visited before
Server is switched off, new page    the home page opens instead
```

Do the fourth line yourself before you publish. In Chrome, open the developer tools, go to **Application**, **Service workers**, tick **Offline** and reload.

## Before you publish

- **Never change the `id`.** It is how a browser recognizes your app. With a new one, people who have installed it are left with the old app and are offered a second one.
- **Know how to take it back.** A worker stays on people's devices. To get rid of it, publish a worker that deletes its saved copies and unregisters itself. Deleting the file isn't a plan.
- **Say what you save.** The worker keeps pages on the visitor's device. That belongs in your privacy policy, even though nothing is sent to you.
- **Leave out private pages.** If your site has pages behind a login, don't let the worker save them. On a shared computer, the next person could open them.

## What this does not do

- **It wasn't installed on a phone for this article.** The browser found nothing in the way, and the offline part was tested. Install it on your own phone before you tell your customers.
- **iPhones have no install button.** People use **Share** and then **Add to Home Screen**, and most don't know that. A short note on your site helps.
- **It doesn't send notifications.** That needs a server and permission from each person.
- **It doesn't put you in a store.** Nobody finds you there, and nobody reviews you either.

## Further enhancements

- Add `shortcuts` to the manifest, so that a long press on the icon opens your most used page.
- Show an install button on your own page. Mine is a [part that you can copy](https://github.com/Deovandski/Deovandski/tree/main/src/components/reusable).
- [Add-WebAppInstall](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/Add-WebAppInstall) is the longer version, with a settings file, shortcuts, several languages, a page that says you are offline, and a dry run.
- Publish a new version and check what a returning visitor gets. [Rehearsing a deploy](../rehearse-a-deploy-before-visitors-see-it/) does that automatically.

## Final Thoughts

Many business apps are a website with an icon. If that is what your customers need, you can build it from the pages that you already have. If they turn out to need more, you will know what, and you haven't paid for a store app to find out.

If you are thinking about an app for your customers or your team, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can help you find out whether your website can already be one.
