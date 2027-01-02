# Recommendations from LinkedIn

A LinkedIn data export goes in, and the home page gets a **Recommendations** section. It opens from the Recommendations chip on
the home page's map. Nothing shows until Deo picks it. With nothing picked, the section isn't on the page at all.

**Posts aren't shown.** Deo decided against them (2026-12-22), because people can read them on his LinkedIn. So don't ask him for
`Shares.csv` or the larger archive. The code for posts left this repository (#83): a generic version is
[Import-LinkedInPosts](https://github.com/Deovandski/Deo-Scripts/tree/main/Python/Import-LinkedInPosts) in Deo-Scripts.

## Steps
1. **Ask LinkedIn for the export.** Me › Settings & Privacy › Data privacy › Get a copy of your data. The Basic archive is
   enough for recommendations. It comes by email, and the link stops working after about three days.
2. **List what's in it.** Pass the zip, the unzipped folder, or only `Recommendations_Received.csv`:
   ```sh
   npm run linkedin -- review ~/Downloads/linkedin-export.zip
   ```
3. **Pick.** Open `.linkedin/review.md` and put an x in the box, `[x]`, for each one to show. Nothing is ticked the first
   time. With Claude doing the import, Deo names his picks in the chat and Claude ticks only those.
4. **Publish the picks:**
   ```sh
   npm run linkedin -- publish
   ```
   This writes one file for each pick in `src/content/recommendations/`.
5. **Look, then commit.** `npm run dev`, then a pull request with those files. Delete `.linkedin/` and the export after.

**The next export:** do the same again. What's on the site is already ticked. Untick one to take it down. Something that
is on the site but not in the new export stays. If LinkedIn has a newer version of something on the site, the list says so.

**One that arrives between exports:** put it in a small CSV outside the repository and start at step 2 with that file. When
a later export has it too, the import sees it's the same one, so it doesn't show twice.
```csv
First Name,Last Name,Company,Job Title,Text,Creation Date,Status
Sample,Person,Example Company,Sample Role,"The words, exactly as on LinkedIn.",12/21/26,VISIBLE
```

## Privacy
This repository is public.
- **The export never goes in git.** It holds private messages and contacts. `.gitignore` covers it, and CI fails if one
  gets in anyway. From a zip or a folder, the import reads only that one file.
- **Only what the site shows is published.** A recommendation: name, job title, company, date, text.
- **Recommendations hidden on your profile are never listed.**
- **Git remembers.** Taking something down removes it from the site, but it stays in the repository's history. Think
  before you publish, and consider asking the person first: they wrote it for LinkedIn.

## How they're shown
- The words stay as written.
- They aren't translated, because they are someone's own words. For one that isn't in English, add `"lang": "pt"` (or
  its language) to its file, so screen readers read it right. Later imports keep it.
- Under a recommendation there is only the person's name and position (Deo, 2026-12-22): no date, and never how they know
  Deo, such as "client". The date is kept in the file for the order.
- The newest comes first.

## What's still a guess
LinkedIn doesn't publish the layout of this file. It was checked against Deo's export from 2026-12-22. Each guess is marked `GUESS`
in [tools/linkedin/export.ts](../tools/linkedin/export.ts):
- two spaces inside a recommendation were a paragraph break, because LinkedIn leaves the breaks out of that file;
- some exports add an id to the file name.

A file whose columns don't match stops the import and says which columns it found.

`npm test` checks the import on made-up data in `tools/linkedin/sample/`. To see how the section looks before there is a
real export, pass that folder in step 2, and delete the files it publishes afterwards: never commit them.
