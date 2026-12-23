---
title: "When AI Assistants Can't Read Your Website: Building Markdown Copies and llms.txt"
subtitle: "What stops ChatGPT and Claude from reading a page, and how to give them a clean copy."
description: "What stops ChatGPT and Claude from reading a page, and how to publish a clean Markdown copy of every page along with an llms.txt file."
date: 2026-12-22
topics: [ai, websites, agensi]
---

You ask an AI assistant about your own business. It says it cannot open your website, or it describes services you stopped offering two years ago. Your customers are asking the same question and getting the same answer.

This happened with my own site, where an AI reader could not open the pages at all. This article explains the usual causes, then shows how to publish a clean text copy of every page.

## Why an assistant can't read a page

- **The content needs JavaScript.** Many tools read only the HTML your server sends. If a script fills in the page, they see an empty one.
- **The content is hidden.** Text inside closed tabs and menus can be dropped.
- **The page is too long.** Tools cut off long pages, and the part you care about may be at the bottom.
- **The page isn't in a search index.** Some assistants only know the pages a search engine has found.
- **The address is blocked.** Some tools and company networks refuse shared addresses such as `github.io`. Your own domain avoids this.

## The usual answers

**Option A: Rely on normal search work.** A sitemap, clear titles and real text in the HTML help people and assistants alike. Do this first. If your pages are empty without JavaScript, nothing below will make up for it.

**Option B: Write an llms.txt file by hand.** [llms.txt](https://llmstxt.org/) is a proposal from September 2024 for a short Markdown file that tells AI tools what your site holds. Writing one is quick. Keeping it right is harder, because nobody remembers it when a page changes.

## Be realistic about llms.txt

Ahrefs [looked at 137,000 sites](https://ahrefs.com/blog/llmstxt-study/) and found that 97% of llms.txt files received no requests in May 2026. Its authors call the file "largely decoration" if your goal is to show up in ChatGPT.

So I would not build one in the hope of more traffic. I generate mine in case the format becomes a standard. It costs nothing once the script runs, and it gives me one clean address to hand to an assistant today. The Markdown copies are the useful part.

## Option C: Generate everything from the finished site

[New-LlmsTxt](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/New-LlmsTxt) is an open source Python script from my collection. It reads the HTML your site already produces, so the copies always match the pages.

### Step 1: Put the content in one place

The script reads what is inside the `<main>` element and leaves out scripts, forms, buttons and hidden parts. A page can be this simple:

```html
<!doctype html>
<html lang="en">
<head>
  <title>Services</title>
  <meta name="description" content="Repairs and custom orders.">
</head>
<body>
  <main>
    <h1>Services</h1>
    <h2>Repairs</h2>
    <p>Most repairs take two days.</p>
    <button>Book now</button>
  </main>
</body>
</html>
```

### Step 2: Run the script on the built site

Point it at the folder you publish, and give it your address:

```bash
python3 New-LlmsTxt.py site --url https://www.example.com
```

For a test site with two pages, it printed:

```text
llms.txt: 2 pages, 0 section(s), 0 translation(s) · llms-full.txt: 1 KB · 2 Markdown twins · sitemap.xml: 6 URLs · robots.txt: written
```

Add `--dry-run` to see the result without writing any files.

### Step 3: Check what it made

This is the `llms.txt` file from that run:

```markdown
# Contoso Widgets

> Industrial widgets, made to order.

Web site: https://www.example.com/. Every page below links to its Markdown copy; on the site, the same page is at the address without index.md.

## Pages

- [Contoso Widgets](https://www.example.com/index.md): Industrial widgets, made to order.
- [Services](https://www.example.com/services/index.md): Repairs and custom orders.

## Optional

- [Every page in one file](https://www.example.com/llms-full.txt): 1 KB
- [Sitemap](https://www.example.com/sitemap.xml)
```

Each page also has its own Markdown copy next to it. Open one and read it. If something important is missing there, a simple AI reader is probably missing it on the page as well.

### Step 4: Link each page to its copy

Add these lines to the `<head>` of the page, with the right address for each one:

```html
<link rel="alternate" type="text/markdown" href="/services/index.md">
<link rel="alternate" type="text/markdown" href="/llms.txt" title="llms.txt">
```

### Step 5: Tell the search engines

Submit your sitemap in Google Search Console and in Bing Webmaster Tools. For assistants that depend on a search index, this step matters more than any of the files above.

### Step 6: Test it

Give two different assistants the address of one page and ask them to summarize it. Then ask about a detail near the bottom. If one of them fails, give it the Markdown address and compare.

## Further enhancements

- **Run it on every publish.** Put the command after your build step so the copies are never out of date.
- **Leave pages out on purpose.** Add `data-llms-skip` to any part of a page you do not want copied. Pages marked `noindex` are skipped already.
- **Check your logs.** They will show whether anything reads these files, so you can decide if they are worth keeping.

## Final Thoughts

Most of what helps an AI assistant read your site is what always helped: real text, clear headings, your own domain and a sitemap. Markdown copies are a small step on top, and they give you an honest view of what a machine sees when it visits.

I packaged the full checklist as a free skill: [AI-Readable Website on Agensi](https://www.agensi.io/skills/ai-readable-website).
