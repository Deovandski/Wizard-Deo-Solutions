# Recommendations and posts from LinkedIn

A LinkedIn data export goes in, and the home page gets two sections: **Recommendations** and **From LinkedIn**. Both open from
the Recommendations chip on the home page's map. Nothing shows until Deo picks it. A section with nothing picked isn't on the page at all.

**Only recommendations are shown.** Deo decided against posts (2026-12-22), because people can read them on his LinkedIn. The
posts part still works and stays empty, so don't ask him for `Shares.csv` or the larger archive.

## Steps
1. **Ask LinkedIn for the export.** Me › Settings & Privacy › Data privacy › Get a copy of your data. The Basic archive is
   enough for recommendations. It comes by email, and the link stops working after about three days.
2. **List what's in it.** Pass the zip, the unzipped folder, or only the two files (`Recommendations_Received.csv` and
   `Shares.csv`):
   ```sh
   npm run linkedin -- review ~/Downloads/linkedin-export.zip
   ```
3. **Pick.** Open `.linkedin/review.md` and put an x in the box, `[x]`, for each one to show. Nothing is ticked the first
   time. With Claude doing the import, Deo names his picks in the chat and Claude ticks only those.
4. **Publish the picks:**
   ```sh
   npm run linkedin -- publish
   ```
   This writes one file for each pick in `src/content/recommendations/` and `src/content/linkedin-posts/`.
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
  gets in anyway. From a zip or a folder, the import reads only the two files above.
- **Only what the site shows is published.** A recommendation: name, job title, company, date, text. A post: date, link, text.
- **Recommendations hidden on your profile are never listed.**
- **Git remembers.** Taking something down removes it from the site, but it stays in the repository's history. Think
  before you publish, and consider asking the person first: they wrote it for LinkedIn.

## How they're shown
- The words stay as written. Posts are cut after about 320 characters, with a link to the rest on LinkedIn.
- They aren't translated, because they are someone's own words. For one that isn't in English, add `"lang": "pt"` (or
  its language) to its file, so screen readers read it right. Later imports keep it.
- Pictures from posts aren't imported.
- Under a recommendation there is only the person's name and position (Deo, 2026-12-22): no date, and never how they know
  Deo, such as "client". The date is kept in the file for the order.
- The newest comes first.

## The two archives
There is a **Basic** archive (`Basic_LinkedInDataExport_…zip`) and a larger one. The Basic one from 2026-12-22 had the
recommendations but no `Shares.csv`, so posts would need the larger one, which can take up to two days.

## What's still a guess
LinkedIn doesn't publish the layout of these files. The recommendations file was checked against Deo's export from
2026-12-22. The posts file comes from other people's open source importers and one real `Shares.csv`, and is still to be
checked. Each guess is marked `GUESS` in [tools/linkedin/export.ts](../tools/linkedin/export.ts):
- two spaces inside a recommendation were a paragraph break, because LinkedIn leaves the breaks out of that file;
- some exports add an id to the file names;
- hashtags can arrive as `{hashtag|\#|Name}`, and mentions in the same shape.

A file whose columns don't match stops the import and says which columns it found.

`npm test` checks the import on made-up data in `tools/linkedin/sample/`. To see how the sections look before there is a
real export, pass that folder in step 2, and delete the files it publishes afterwards: never commit them.
