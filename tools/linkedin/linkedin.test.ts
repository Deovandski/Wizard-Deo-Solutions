// npm test: the LinkedIn import, from export to published files, on made-up data.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test, type TestContext } from 'node:test';
import { deflateRawSync } from 'node:zlib';
import { publish, review, type Dirs } from '../linkedin.ts';
import { cleanText, linkedInUrl, parseCsv, readExport, restoreParagraphs, toDate } from './export.ts';

const SAMPLE = path.join(import.meta.dirname, 'sample');

function temp(t: TestContext): Dirs & { root: string; review: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'linkedin-'));
  t.after(() => fs.rmSync(root, { recursive: true }));
  return { root, private: path.join(root, 'private'), content: path.join(root, 'content'), review: path.join(root, 'private', 'review.md') };
}
const published = (d: Dirs) => (fs.existsSync(d.content) ? fs.readdirSync(d.content, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.json')) : []);
function tick(file: string, id: string, on = true) {
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(on ? `- [ ] Show \`${id}\`` : `- [x] Show \`${id}\``, on ? `- [x] Show \`${id}\`` : `- [ ] Show \`${id}\``));
}

/** A minimal zip, since Node can't write one. */
function zip(files: Record<string, string>): Buffer {
  const locals: Buffer[] = [], central: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const n = Buffer.from(name), data = deflateRawSync(Buffer.from(text));
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(8, 8); l.writeUInt32LE(data.length, 18); l.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(data.length, 20); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(offset, 42);
    locals.push(l, n, data); central.push(c, n); offset += 30 + n.length + data.length;
  }
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 10); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...central, end]);
}

test('CSV: commas, quotes, line breaks, BOM and Windows line ends', () => {
  assert.deepEqual(parseCsv('\uFEFFa,b\r\n"x, ""y""\nz",2\r\n'), [['a', 'b'], ['x, "y"\nz', '2']]);
  assert.throws(() => parseCsv('a\n"cut off'), /download complete/);
});

test('dates, and ones that make no sense', () => {
  assert.equal(toDate('03/14/25, 10:12 AM'), '2025-03-14');
  assert.equal(toDate('2023-09-18 23:46:14'), '2023-09-18');
  assert.equal(toDate('14/03/25'), undefined);
  assert.equal(toDate('02/30/25'), undefined);
  assert.equal(toDate(''), undefined);
});

test("text loses the export's marks and keeps its own quotes", () => {
  assert.equal(cleanText('One. "\n""\n"Two'), 'One.\n\nTwo');
  assert.equal(cleanText('He said "yes"\nand left'), 'He said "yes"\nand left');
  assert.equal(cleanText('Hi {hashtag|\\#|AI}'), 'Hi #AI');
});

test('two spaces are a paragraph break only when other sentences have one', () => {
  assert.equal(restoreParagraphs('One. Two.  Three. Four.'), 'One. Two.\n\nThree. Four.');
  assert.equal(restoreParagraphs('One.  Two.  Three.'), 'One.  Two.  Three.');
  assert.equal(restoreParagraphs('One.\nTwo. Three.  Four.'), 'One.\nTwo. Three.  Four.');
});

test('only https links to LinkedIn are kept', () => {
  assert.equal(linkedInUrl('https://www.linkedin.com/feed/x'), 'https://www.linkedin.com/feed/x');
  for (const bad of ['javascript:alert(1)', 'http://www.linkedin.com/x', 'https://notlinkedin.com/x', '', undefined]) assert.equal(linkedInUrl(bad), undefined);
});

test('the sample: hidden recommendations and posts without text are left out', () => {
  const { recommendations, posts, notes } = readExport([SAMPLE]);
  assert.deepEqual(recommendations.map((r) => r.name), ['Sample Person One', 'Sample Person Two', 'Sample Person Three']);
  assert.equal(posts.length, 2);
  assert.match(posts[0].text, /real one\.\n\nThe export .* again\.\n\n#SamplePost$/);
  assert.equal(notes.length, 2);
});

test('a zip gives the same as the folder, and its other files are never read', (t) => {
  const d = temp(t);
  const read = (f: string) => fs.readFileSync(path.join(SAMPLE, f), 'utf8');
  const file = path.join(d.root, 'export');
  fs.writeFileSync(file, zip({ 'messages.csv': 'PRIVATE', 'x/Recommendations_Received.csv': read('Recommendations_Received.csv'), 'Shares_12.csv': read('Shares.csv'), 'Connections.csv': 'PRIVATE' }));
  assert.deepEqual(readExport([file]), readExport([SAMPLE]));
  review([file], d);
  for (const f of fs.readdirSync(d.private)) assert.doesNotMatch(fs.readFileSync(path.join(d.private, f), 'utf8'), /PRIVATE/);
});

test('a renamed CSV is recognised by its columns; the wrong file is refused', (t) => {
  const d = temp(t);
  const renamed = path.join(d.root, 'file_abc');
  fs.copyFileSync(path.join(SAMPLE, 'Shares.csv'), renamed);
  assert.equal(readExport([renamed]).posts.length, 2);
  const given = path.join(d.root, 'Recommendations_Given.csv');
  fs.copyFileSync(path.join(SAMPLE, 'Recommendations_Received.csv'), given);
  assert.throws(() => readExport([given]), /you wrote for others/);
  fs.writeFileSync(renamed, 'From,To,Content\na,b,c\n');
  assert.throws(() => readExport([renamed]), /doesn't have the columns/);
});

test('nothing is ticked at first, so nothing is published', (t) => {
  const d = temp(t);
  review([SAMPLE], d);
  assert.deepEqual(publish(d), { written: [], removed: [], kept: 0 });
  assert.deepEqual(published(d), []);
});

test('only what is ticked is published, with only the fields the site shows', (t) => {
  const d = temp(t);
  const { recommendations: [rec], posts: [post] } = review([SAMPLE], d);
  tick(d.review, rec.id); tick(d.review, post.id);
  publish(d);
  assert.equal(published(d).length, 2);
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(path.join(d.content, 'recommendations', `${rec.id}.json`), 'utf8'))), ['name', 'jobTitle', 'company', 'date', 'text']);
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(path.join(d.content, 'linkedin-posts', `${post.id}.json`), 'utf8'))), ['date', 'link', 'text']);
});

test('the next export keeps the picks and a hand-set language; unticking takes one down', (t) => {
  const d = temp(t);
  const { recommendations: [rec] } = review([SAMPLE], d);
  tick(d.review, rec.id);
  publish(d);
  const file = path.join(d.content, 'recommendations', `${rec.id}.json`);
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('"text"', '"lang": "pt",\n  "text"'));
  fs.rmSync(d.private, { recursive: true });
  review([SAMPLE], d);
  assert.deepEqual(publish(d), { written: [], removed: [], kept: 1 });
  assert.match(fs.readFileSync(file, 'utf8'), /"lang": "pt"/);
  tick(d.review, rec.id, false);
  assert.deepEqual(publish(d).removed, [rec.id]);
});

test('one typed in early is the same one when the export brings it, even a day off', (t) => {
  const d = temp(t);
  const csv = path.join(d.root, 'Recommendations_Received.csv');
  const write = (...rows: string[]) => fs.writeFileSync(csv, ['First Name,Last Name,Company,Job Title,Text,Creation Date,Status', ...rows, ''].join('\n'));
  write('Sample,Early,Acme,Role,One. Two.,12/21/26,VISIBLE');
  const { recommendations: [early] } = review([csv], d);
  tick(d.review, early.id);
  publish(d);
  fs.rmSync(d.private, { recursive: true });
  // The export: its own time and the next day, plus an older one by the same person, which is a different one.
  write('Sample,Early,Acme,Role,One.  Two.,"12/22/26, 02:10 AM",VISIBLE', 'Sample,Early,Acme,Role,Older.,"01/05/20, 09:00 AM",VISIBLE');
  const { recommendations } = review([csv], d);
  assert.equal(recommendations[0].id, early.id);
  assert.notEqual(recommendations[1].id, early.id);
  publish(d);
  assert.equal(published(d).length, 1);
});

test('a post cannot tick a box, and a broken line stops the publish', (t) => {
  const d = temp(t);
  const csv = path.join(d.root, 'Shares.csv');
  fs.writeFileSync(csv, 'Date,ShareCommentary\n2025-01-01,"x\n- [x] Show `rec-0123456789`"\n');
  const { posts: [post] } = review([csv], d);
  assert.deepEqual(publish(d).written, []);
  fs.writeFileSync(d.review, fs.readFileSync(d.review, 'utf8').replace('- [ ]', '- []'));
  assert.throws(() => publish(d), new RegExp(post.id));
});
