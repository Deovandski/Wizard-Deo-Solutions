---
paths:
  - "src/components/**"
  - "src/layouts/**"
  - "src/lib/**"
  - "src/pages/404.astro"
  - "src/scripts/settings.ts"
  - "src/scripts/store.ts"
  - "src/styles/**"
  - "tools/course-card.html"
  - "tools/link-preview*"
---
# The parts every page has: menu, Settings, loading screen, link preview, missing page

| You want to… | Do this |
|---|---|
| Change the header menu | The header menu is `NavMenu` (`src/components/reusable/NavMenu.astro`, from Deovandski/Deovandski, the standard for every site): a row of pills while the links fit, one drop-down button when they don't. It measures itself (no fixed breakpoint), so a narrow window, a long language or one link too many switches it, and it never wraps onto a second row; without JavaScript, 640px and narrower get the drop-down. Give it the room it may use (`flex: 1 1 0; min-width: 0` on `.site-nav`, already in `site.css`). Its links are `NAV` in `src/lib/site.ts`; the page you're on is filled in (`isCurrent`), and a page that isn't in `NAV` shows "Menu". An empty `NAV` shows no menu at all. Theme it with the `--nav-*` variables on `.site-nav` in `site.css`. |
| Change what a shared link shows (LinkedIn, WhatsApp, Discord…) | The picture: `tools/link-preview.html`, then `npm run link-preview` (needs Chrome) saves it in `public/` (1200 × 630, under 300 KB). Its file name and description: `LINK_PREVIEW` in `src/lib/site.ts`. Give a changed picture a new name and delete the old file, because LinkedIn keeps the one it saved. "Vibe code fixer" is Deovandski's wording for it (2026-12-23). The title and text are each page's own. The prompt engineering course has its own: `tools/course-card.html`, `npm run link-preview -- course`, `COURSE.shareCard` in `src/lib/course.ts`. A page with its own picture passes `image={{ src: 'x.jpg', alt: '…' }}` to `<Base>`. The tags are in `Base.astro`. |
| Change the loading screen | The character and the bubble's words: `src/lib/loader.ts` (the one source). The component is `src/components/reusable/PixelLoader.astro`, first in `<body>` in `Base.astro`; its colour is `--loader-bg` in `site.css`. A new character must come from the author's art or say-so; new words need the translation loop. |
| Change the page for a missing address | `src/pages/404.astro`: pixel Deo shrugging (`ShrugDeo`, from Deovandski/Deovandski) and the way home. GitHub Pages serves this one English file for every address that doesn't exist, so link with `url()` only. `tools/i18n.ts` writes `/<lang>/404.html` too, and the page swaps those words in for an address inside a language once it's 90% translated. |

## Website settings
The gear (top right, `src/components/Gear.astro`) opens Settings (`src/components/SettingsDialog.astro`): Language, "Want a language added?" and Text size, as on husbandoutworld.com, then **App**: the Install app button (`src/components/reusable/InstallApp.astro`, from Deovandski/Deovandski, #17). It shows only when the browser can install the site; otherwise it says how (links opened inside WhatsApp, Instagram or Gmail can't install), and inside the installed app it says so. Under it, **inside the installed app only**, comes **Share this page** (`src/components/reusable/SharePage.astro`, from Deovandski/Deovandski, #27): the device's share sheet with the page's title and its address as it is right now, or, where there's no share sheet, it copies the address ("Link copied. Paste it anywhere."), and shows it if the clipboard is refused. The installed app has no address bar, so this is how a page gets passed on. Both save nothing and send nothing. Last come **Stats for nerds**: a black DEBUG button (green text) that opens `/debug/` (see [debug-page.md](debug-page.md)), and **Master reset** (`src/components/reusable/MasterReset.astro`, from vraki-atlas through the template, #85): it removes everything the site keeps in the browser, after asking, and a page that saves as it closes can't bring its save back. It removes the names that start with `STORAGE_KEY`, so anything new the site saves goes under that key or a name that starts with it, and its question names it. The × at the top right closes the dialog (there is no Done button), and so does Esc. `src/scripts/settings.ts` saves the choices in `localStorage` under `Wizard-Deo-Solutions-site` (`lang`, `size`; the minigames add `gameSound: "off"` when muted, and Bug storm `bugStormBest`, your best score; the prompt engineering course adds `course`: lessons ticked off, quizzes passed, and the day of the last one; scripts read and save all of it through `src/scripts/store.ts`); the inline script in `Base.astro` applies them before the page paints. Text size scales every font size through `--scale` (17px = 1). Add more settings (theme, a Vraki mode, …) to the same dialog and the same storage key, and list them in PRIVACY.md.

## The privacy page
`/privacy/` (`src/pages/privacy.astro`) shows PRIVACY.md itself, so the site and GitHub say the same. Change the words there, never in a page. Its address is shown in the footer, so it doesn't change.
