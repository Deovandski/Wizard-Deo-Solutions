---
title: "When the Spreadsheet Has to Be Online Today: Making a Web Page from Excel"
subtitle: "Copy the cells, paste them, save the page. Nothing to install."
description: "Create a web page from an Excel spreadsheet. Compare Excel's own export and a live embed with a small tool that turns copied cells into a searchable page."
date: 2026-12-25
topics: [websites]
---

You have a list in Excel: prices, opening times, parts in stock, the program for Saturday. Somebody asks whether they can see it on the website. You could send the file, and then they need Excel, and next week there are four versions of it in four inboxes.

This article shows three ways to turn a spreadsheet into a web page. The third is a small tool of your own, in one file, that makes a page people can search and sort.

## The options

**Option A: Let Excel do it.** Excel for Windows can save a sheet as a web page: **File**, **Save As**, then choose **Web Page** as the type, and [press Publish](https://support.microsoft.com/en-us/excel/save-all-or-part-of-a-workbook-to-a-static-web-page) to pick a sheet or a range. You have a page in a minute. It looks like a spreadsheet, because it copies the look of one, and it wasn't made for a phone. Good enough for an internal list.

**Option B: Show the real workbook.** If the file is in OneDrive, you can [embed it](https://support.microsoft.com/en-us/excel/share-it-embed-an-excel-workbook-on-your-web-page-or-blog-from-onedrive): select it, choose **Embed**, and paste the code into your website. The page shows the workbook itself, so it follows your changes. Everyone who visits can see it without signing in, so check every sheet first. For a file in a company's SharePoint, the steps are [different](https://support.microsoft.com/en-us/excel/embed-your-excel-workbook-on-your-web-page-or-blog-from-sharepoint-or-onedrive-for-business), and an administrator may have turned this off.

**Option C: Make a page from the cells.** You copy the cells and get a clean page that belongs to you. It works on a phone, visitors can search it, and it runs on any host. It is a copy, so you make it again when the numbers change.

Choose B if the numbers change every day. Choose C if the page should look like part of your website. If you have a developer and the list changes often, let [the website read the workbook by itself](../build-web-pages-from-an-excel-workbook/) instead.

## Building Option C

When you copy cells in Excel, it also puts them on the clipboard as plain text, with a tab between the cells and a new line after each row. A web page can read that. So the whole tool is one HTML file: no Excel library, no server, and nothing to install.

### Step 1: Save the tool

Open Notepad or any text editor, paste this, and save it as `maker.html`:

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Spreadsheet to web page</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 60rem; margin: 2rem auto; padding: 0 1rem; }
  input, textarea { font: inherit; width: 100%; box-sizing: border-box; }
  iframe { width: 100%; height: 26rem; border: 1px solid #999; }
</style>
<h1>Spreadsheet to web page</h1>
<p><label>Page title <input id="title" value="Price list"></label></p>
<p><label>Copy the cells in Excel, headings included, and paste them here
  <textarea id="cells" rows="6"></textarea></label></p>
<p><button id="save" disabled>Save web page</button> <span id="status" role="status"></span></p>
<iframe id="preview" title="Preview"></iframe>
<script>
const $ = (id) => document.getElementById(id);
const escape = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const isNumber = (text) => /^[^\w\s]?\s?-?[\d.,]+\s?%?$/.test(text);

// Excel puts a tab between cells and a new line between rows. A cell with a line break inside comes in quotes.
function readCells(text) {
  const rows = [[]];
  const cell = /(?:"((?:[^"]|"")*)"(?=[\t\r\n]|$)|([^\t\r\n]*))(\t|\r?\n|$)/y;
  while (cell.lastIndex < text.length) {
    const [, quoted, plain, end] = cell.exec(text);
    rows.at(-1).push((quoted?.replaceAll('""', '"') ?? plain).trim());
    if (end && end !== '\t') rows.push([]);
  }
  return rows.filter((row) => row.some(Boolean));
}

function buildPage(title, [headings, ...rows]) {
  const td = (text) => `<td${isNumber(text) ? ' class="number"' : ''}>${escape(text)}</td>`;
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${escape(title)}</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 60rem; margin: 2rem auto; padding: 0 1rem; }
  input { font: inherit; padding: .5rem; width: 100%; box-sizing: border-box; }
  .scroll { overflow-x: auto; }
  table { border-collapse: collapse; width: 100%; margin-top: 1rem; }
  th, td { text-align: left; padding: .5rem; border-bottom: 1px solid #ccc; white-space: pre-line; }
  th button { font: inherit; font-weight: bold; border: 0; padding: 0; background: none; cursor: pointer; }
  .number { text-align: right; }
  [aria-sort=ascending] button::after { content: ' \\2191'; }
  [aria-sort=descending] button::after { content: ' \\2193'; }
</style>
<h1>${escape(title)}</h1>
<label>Search <input id="search" type="search"></label>
<div class="scroll"><table>
<thead><tr>${headings.map((text) => `<th><button>${escape(text)}</button></th>`).join('')}</tr></thead>
<tbody>
${rows.map((row) => `<tr>${headings.map((_, i) => td(row[i] ?? '')).join('')}</tr>`).join('\n')}
</tbody>
</table></div>
<script>
const body = document.querySelector('tbody');
const rows = [...body.rows];
document.querySelector('#search').addEventListener('input', (event) => {
  const wanted = event.target.value.toLowerCase();
  for (const row of rows) row.hidden = !row.textContent.toLowerCase().includes(wanted);
});
document.querySelectorAll('th').forEach((heading, column) => heading.addEventListener('click', () => {
  const down = heading.ariaSort === 'ascending';
  document.querySelectorAll('th').forEach((other) => { other.ariaSort = null; });
  heading.ariaSort = down ? 'descending' : 'ascending';
  const value = (row) => row.cells[column].textContent.replace(/(\\d),(?=\\d{3})/g, '$1');
  const order = (a, b) => value(a).localeCompare(value(b), undefined, { numeric: true });
  body.append(...rows.sort((a, b) => (down ? order(b, a) : order(a, b))));
}));
<\/script>
</html>
`;
}

let page = '';
function update() {
  const cells = readCells($('cells').value);
  const ready = cells.length > 1;
  page = ready ? buildPage($('title').value, cells) : '';
  $('preview').srcdoc = page;
  $('save').disabled = !ready;
  $('status').textContent = ready ? `${cells.length - 1} rows, ${cells[0].length} columns` : '';
}
$('cells').addEventListener('input', update);
$('title').addEventListener('input', update);
$('save').addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([page], { type: 'text/html' }));
  link.download = 'index.html';
  link.click();
});
</script>
</html>
```

### Step 2: Paste your cells

Double-click `maker.html`, and it opens in your browser. In Excel, select the table with its headings and copy it. Click the large box, paste, and the page appears underneath:

![The tool in a browser: a box with the page title, a box with the pasted cells, a Save web page button that says 4 rows, 3 columns, and a preview of the finished bakery menu with a search box, sorted by price](./spreadsheet-to-web-page.png)

Try the preview. Type in the search box, or click a heading to sort. The prices sort as numbers, so $18.00 comes after $2.50.

### Step 3: Save the page

Press **Save web page**, and your browser downloads `index.html`. That one file is the finished page. You can open it, send it by email, or put it online.

### Step 4: Put it online

- **You have a website.** Upload the file to a folder on it, such as `menu`. The page is then at `your-website.com/menu/`.
- **You don't have one.** [GitHub Pages](https://docs.github.com/en/pages) publishes a file like this for free from a public repository. Read its rules on business use first.

When a price changes, change it in Excel, copy, paste and save again. It takes less than a minute, and the address stays the same.

## Three details in the code

- **You get what you see.** The clipboard has the cells as Excel shows them. A formula arrives as its result, and a price keeps its dollar sign.
- **Text stays text.** `escape` turns characters such as `<` and `&` into harmless ones. "Salt & pepper bagel" shows up correctly, and a cell that contains code can't run on your page.
- **Nothing is sent anywhere.** The tool works in your browser, without the internet. You can use it for a list that isn't public yet.

## Before you publish

**Look for cells you didn't mean to share.** [Microsoft says](https://support.microsoft.com/en-us/Excel/copy-visible-cells-only) that Excel copies hidden cells along with the visible ones by default. A hidden column with your cost prices would end up on the page. To leave them out, select your table and choose **Home**, **Find & Select**, **Go To Special**, **Visible cells only**, and then copy. Then read the preview, all the way to the last column.

## What this does not do

- **It isn't live.** The page is a photo of your spreadsheet. If people forget to make a new one, it goes stale, so put the date in the title.
- **It doesn't copy colors, pictures or charts.** Only the text comes along.
- **It doesn't handle merged cells well.** The text lands in the first cell, and the others stay empty. Use a plain table with one row of headings.
- **It sorts dates as text.** Write them as 2026-12-25, and the order is right.
- **It is made for a list, not a database.** Every row is in the page. Thousands of rows will feel slow on a phone.

The tool was tested in Chromium with text in the format described above, including line breaks and quotation marks inside a cell.

## Further enhancements

- **Make it yours.** The look is the ten or so lines between `<style>` and `</style>` in the part that builds the page. Change the font and the colors to match your website.
- **Ask an AI for the rest.** Give it `maker.html` and ask for one thing at a time: a logo at the top, a phone number that people can tap, a filter for one column.
- **Stop copying.** Once you do this every week, it is time to [build the page from the workbook automatically](../build-web-pages-from-an-excel-workbook/).

## Final Thoughts

You don't need a new system to put a list online. The spreadsheet is already the hard part, because somebody keeps it right. Give people a page they can search, and let that person keep working in Excel.

If your spreadsheet has outgrown copy and paste, [Wizard Deo Solutions](https://www.wizarddeosolutions.com/) can connect it to your website, or tell you when it is time for something bigger.
