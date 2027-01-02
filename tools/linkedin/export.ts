// Reads the recommendations from a LinkedIn data export, and nothing else: messages, contacts and the rest are never opened. Used by tools/linkedin.ts; how to run it is in docs/LINKEDIN.md.
//
// LinkedIn doesn't publish the layout of this file. It was checked against a real export on 2026-12-22. What one export
// can't show is marked GUESS. The same import for your posts is in Deo-Scripts: Python/Import-LinkedInPosts.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';

export interface Recommendation { id: string; name: string; jobTitle?: string; company?: string; text: string; date?: string }
export interface Items { recommendations: Recommendation[]; notes: string[] }
interface Source { name: string; csv: string }

// GUESS: some exports add an id to the name (Recommendations_Received_123.csv), and a browser adds " (1)" to a second download.
const isWanted = (file: string) => /^recommendations_received([ _].*)?\.csv$/i.test(file.split(/[\\/]/).pop() ?? '');

/** RFC 4180: quoted fields may hold commas, line breaks and doubled quotes. */
export function parseCsv(input: string): string[][] {
  const s = input.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [], field = '', quoted = false;
  const endRow = () => {
    row.push(field);
    if (row.some((f) => f.trim())) rows.push(row);
    row = []; field = '';
  };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (s[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && field === '') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') endRow();
    else if (c !== '\r') field += c;
  }
  if (quoted) throw new Error('The file ends in the middle of a quoted field. Is the download complete?');
  if (field || row.length) endRow();
  return rows;
}

const key = (header: string) => header.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Rows as objects, keyed by simplified header ("Job Title" -> jobtitle, First Name and FirstName alike). Lines above the
 *  header are skipped, because LinkedIn puts notes there in some of its files. Null when no row has every column. */
function table(csv: string, needed: string[]): Record<string, string>[] | null {
  const rows = parseCsv(csv);
  const at = rows.findIndex((r) => needed.every((n) => r.map(key).includes(n)));
  if (at < 0) return null;
  const headers = rows[at].map(key);
  return rows.slice(at + 1).map((r) => Object.fromEntries(headers.map((h, i) => [h, (r[i] ?? '').trim()])));
}

const NEEDED = ['firstname', 'lastname', 'text'];

/** "03/14/25, 10:12 AM" or "2025-03-14 10:12:00" -> "2025-03-14". Slashes mean month first. */
export function toDate(raw: string): string | undefined {
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})\b/.exec(raw);
  const iso = us
    ? `${us[3].length === 2 ? `20${us[3]}` : us[3]}-${us[1].padStart(2, '0')}-${us[2].padStart(2, '0')}`
    : /^\d{4}-\d{2}-\d{2}/.exec(raw)?.[0];
  if (!iso) return undefined;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.valueOf()) && d.toISOString().startsWith(iso) ? iso : undefined;
}

/** The text as it reads on LinkedIn: only line ends and loose spaces are tidied, never the words. */
export function cleanText(raw: string): string {
  return raw.replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
}

/** Recommendations_Received.csv has no line breaks: the real export had two spaces where a new subject started. GUESS:
 *  those were paragraph breaks. Someone who types two spaces after every sentence keeps one paragraph. */
export function restoreParagraphs(text: string): string {
  if (text.includes('\n') || !/[.!?] (?=\S)/.test(text)) return text;
  return text.replace(/([.!?]) {2,}(?=\S)/g, '$1\n\n');
}

const oneLine = (s: string | undefined) => s?.replace(/\s+/g, ' ').trim() || undefined;
const idFor = (name: string, date = '') => `rec-${createHash('sha256').update(`${name}\n${date}`).digest('hex').slice(0, 10)}`;

const isZip = (b: Buffer) => b.length > 3 && b.readUInt32LE(0) === 0x04034b50;

/** The wanted file inside a zip. Only it is unpacked, in memory; nothing else in the archive is read or written. */
export function readZip(b: Buffer): Source[] {
  let end = b.length - 22;
  while (end >= 0 && b.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error('This zip is damaged or incomplete. Download it again.');
  const out: Source[] = [];
  let p = b.readUInt32LE(end + 16);
  for (let n = b.readUInt16LE(end + 10); n > 0; n--) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error('This zip is damaged or incomplete. Download it again.');
    const nameLength = b.readUInt16LE(p + 28);
    const name = b.toString('utf8', p + 46, p + 46 + nameLength);
    if (isWanted(name)) {
      if (b.readUInt16LE(p + 8) & 1) throw new Error('This zip has a password. Unzip it first and pass the folder.');
      const local = b.readUInt32LE(p + 42);
      const from = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28);
      const data = b.subarray(from, from + b.readUInt32LE(p + 20));
      const method = b.readUInt16LE(p + 10);
      if (method !== 0 && method !== 8) throw new Error(`Can't unpack ${name}. Unzip the export and pass the folder.`);
      out.push({ name, csv: (method === 8 ? inflateRawSync(data) : data).toString('utf8') });
    }
    p += 46 + nameLength + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return out;
}

/** The wanted files in what was passed: the zip, the unzipped folder, or the CSV files themselves under any name. */
function sources(input: string): Source[] {
  if (fs.statSync(input).isDirectory()) {
    return fs.readdirSync(input, { recursive: true, encoding: 'utf8' })
      .filter(isWanted)
      .map((f) => ({ name: f, csv: fs.readFileSync(path.join(input, f), 'utf8') }));
  }
  const bytes = fs.readFileSync(input);
  return isZip(bytes) ? readZip(bytes) : [{ name: path.basename(input), csv: bytes.toString('utf8') }];
}

export function readExport(inputs: string[]): Items {
  const recommendations = new Map<string, Recommendation>();
  const notes: string[] = [];
  let found = false, hidden = 0, empty = 0;

  for (const source of inputs.flatMap(sources)) {
    if (/recommendations_given/i.test(source.name)) throw new Error(`${source.name} holds recommendations you wrote for others. Pass Recommendations_Received.csv.`);
    const rows = table(source.csv, NEEDED);
    if (!rows) throw new Error(`${source.name} doesn't have the columns of recommendations. Its first line has: ${parseCsv(source.csv)[0]?.join(', ') || 'nothing'}.`);
    // A renamed file is recognised by its columns.
    if (!isWanted(source.name)) notes.push(`${source.name}: check that these are about you. LinkedIn's file of recommendations you gave has the same columns.`);
    found = true;

    for (const r of rows) {
      const text = restoreParagraphs(cleanText(r.text));
      const name = oneLine(`${r.firstname} ${r.lastname}`);
      if (!text || !name) { empty++; continue; }
      // VISIBLE is the status of one you show on your profile. Anything else is left out.
      if (r.status !== undefined && r.status.toUpperCase() !== 'VISIBLE') { hidden++; continue; }
      const id = idFor(name, r.creationdate);
      recommendations.set(id, { id, name, jobTitle: oneLine(r.jobtitle), company: oneLine(r.company), text, date: toDate(r.creationdate ?? '') });
    }
  }
  if (!found) throw new Error('No Recommendations_Received.csv in there. Ask LinkedIn for a copy of your data and pass the whole archive.');
  if (hidden) notes.push(`${hidden} recommendation(s) left out: they aren't visible on your LinkedIn profile.`);
  if (empty) notes.push(`${empty} row(s) left out: they have no text or no name.`);

  const newest = [...recommendations.values()].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
  return { recommendations: newest, notes };
}
