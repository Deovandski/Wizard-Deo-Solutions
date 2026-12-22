// Reads the two files the site uses from a LinkedIn data export, and nothing else: messages, contacts and the rest are
// never opened. Used by tools/linkedin.ts; how to run it is in docs/LINKEDIN.md.
//
// LinkedIn doesn't publish the layout of these files. What's here comes from other people's open source importers and
// one real Shares.csv. Recommendations were checked against a real export on 2026-12-22; it had no posts, so each GUESS below
// is still to be checked against the first real export with a Shares.csv.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';

export interface Recommendation { id: string; name: string; jobTitle?: string; company?: string; text: string; date?: string }
export interface Post { id: string; text: string; date?: string; link?: string; visibility?: string }
export interface Items { recommendations: Recommendation[]; posts: Post[]; notes: string[] }
type Kind = 'recommendations' | 'posts';
interface Source { name: string; kind: Kind | null; csv: string }

// GUESS: some exports add an id to the name (Shares_123.csv), and a browser adds " (1)" to a second download.
const NAMES: Record<Kind, RegExp> = {
  recommendations: /^recommendations_received([ _].*)?\.csv$/i,
  posts: /^shares([ _].*)?\.csv$/i,
};
function kindOf(file: string): Kind | null {
  const name = file.split(/[\\/]/).pop() ?? '';
  if (NAMES.recommendations.test(name)) return 'recommendations';
  return NAMES.posts.test(name) ? 'posts' : null;
}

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

/** Rows as objects, keyed by simplified header ("Job Title" -> jobtitle, SharedUrl and SharedURL alike). Lines above the
 *  header are skipped, because LinkedIn puts notes there in some of its files. Null when no row has every column. */
function table(csv: string, needed: string[]): Record<string, string>[] | null {
  const rows = parseCsv(csv);
  const at = rows.findIndex((r) => needed.every((n) => r.map(key).includes(n)));
  if (at < 0) return null;
  const headers = rows[at].map(key);
  return rows.slice(at + 1).map((r) => Object.fromEntries(headers.map((h, i) => [h, (r[i] ?? '').trim()])));
}

const NEEDED: Record<Kind, string[]> = {
  recommendations: ['firstname', 'lastname', 'text'],
  posts: ['date', 'sharecommentary'],
};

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

/** The text as it reads on LinkedIn. The words are never changed, only the export's own marks:
 *  - Shares.csv wraps every line of a post in its own quotes, so a line break arrives as "⏎" (seen in a real export);
 *  - GUESS: hashtags can arrive as {hashtag|\#|Dynamics365}, and mentions in the same shape. */
export function cleanText(raw: string): string {
  let s = raw.replace(/\r\n?/g, '\n');
  const breaks = s.split('\n').length - 1;
  if (breaks && (s.match(/"\n"/g)?.length ?? 0) === breaks) s = s.replace(/"\n"/g, '\n');
  s = s.replace(/\{(\w+)\|([^|{}]*)\|([^{}]*)\}/g, (_, type: string, _mark, label: string) => (type === 'hashtag' ? `#${label}` : label));
  return s.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
}

/** Recommendations_Received.csv has no line breaks: the real export had two spaces where a new subject started. GUESS:
 *  those were paragraph breaks. Someone who types two spaces after every sentence keeps one paragraph. */
export function restoreParagraphs(text: string): string {
  if (text.includes('\n') || !/[.!?] (?=\S)/.test(text)) return text;
  return text.replace(/([.!?]) {2,}(?=\S)/g, '$1\n\n');
}

const oneLine = (s: string | undefined) => s?.replace(/\s+/g, ' ').trim() || undefined;
const idFor = (prefix: string, ...parts: (string | undefined)[]) =>
  `${prefix}-${createHash('sha256').update(parts.map((p) => p ?? '').join('\n')).digest('hex').slice(0, 10)}`;
export function linkedInUrl(raw: string | undefined): string | undefined {
  if (!raw || !URL.canParse(raw)) return undefined;
  const u = new URL(raw);
  return u.protocol === 'https:' && /(^|\.)linkedin\.com$/.test(u.hostname) ? u.href : undefined;
}

const isZip = (b: Buffer) => b.length > 3 && b.readUInt32LE(0) === 0x04034b50;

/** The wanted files inside a zip. Only they are unpacked, in memory; nothing else in the archive is read or written. */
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
    const kind = kindOf(name);
    if (kind) {
      if (b.readUInt16LE(p + 8) & 1) throw new Error('This zip has a password. Unzip it first and pass the folder.');
      const local = b.readUInt32LE(p + 42);
      const from = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28);
      const data = b.subarray(from, from + b.readUInt32LE(p + 20));
      const method = b.readUInt16LE(p + 10);
      if (method !== 0 && method !== 8) throw new Error(`Can't unpack ${name}. Unzip the export and pass the folder.`);
      out.push({ name, kind, csv: (method === 8 ? inflateRawSync(data) : data).toString('utf8') });
    }
    p += 46 + nameLength + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return out;
}

/** The wanted files in what was passed: the zip, the unzipped folder, or the CSV files themselves under any name. */
function sources(input: string): Source[] {
  if (fs.statSync(input).isDirectory()) {
    return fs.readdirSync(input, { recursive: true, encoding: 'utf8' })
      .filter((f) => kindOf(f))
      .map((f) => ({ name: f, kind: kindOf(f), csv: fs.readFileSync(path.join(input, f), 'utf8') }));
  }
  const bytes = fs.readFileSync(input);
  return isZip(bytes) ? readZip(bytes) : [{ name: path.basename(input), kind: kindOf(input), csv: bytes.toString('utf8') }];
}

export function readExport(inputs: string[]): Items {
  const recommendations = new Map<string, Recommendation>();
  const posts = new Map<string, Post>();
  const notes: string[] = [];
  const seen = new Set<Kind>();
  let hidden = 0, empty = 0;

  for (const source of inputs.flatMap(sources)) {
    if (/recommendations_given/i.test(source.name)) throw new Error(`${source.name} holds recommendations you wrote for others. Pass Recommendations_Received.csv.`);
    // A renamed file is recognised by its columns.
    const kinds: Kind[] = source.kind ? [source.kind] : ['recommendations', 'posts'];
    const kind = kinds.find((k) => table(source.csv, NEEDED[k]));
    if (!kind) {
      const found = source.kind ? ` Its first line has: ${parseCsv(source.csv)[0]?.join(', ') || 'nothing'}.` : '';
      throw new Error(`${source.name} doesn't have the columns of ${source.kind ?? 'recommendations or posts'}.${found}`);
    }
    if (!source.kind && kind === 'recommendations') notes.push(`${source.name}: check that these are about you. LinkedIn's file of recommendations you gave has the same columns.`);
    seen.add(kind);

    for (const r of table(source.csv, NEEDED[kind]) ?? []) {
      if (kind === 'recommendations') {
        const text = restoreParagraphs(cleanText(r.text));
        const name = oneLine(`${r.firstname} ${r.lastname}`);
        if (!text || !name) { empty++; continue; }
        // VISIBLE is the status of one you show on your profile. Anything else is left out.
        if (r.status !== undefined && r.status.toUpperCase() !== 'VISIBLE') { hidden++; continue; }
        const id = idFor('rec', name, r.creationdate);
        recommendations.set(id, { id, name, jobTitle: oneLine(r.jobtitle), company: oneLine(r.company), text, date: toDate(r.creationdate ?? '') });
      } else {
        const text = cleanText(r.sharecommentary);
        if (!text) { empty++; continue; }
        const link = linkedInUrl(r.sharelink);
        const id = link ? idFor('post', link) : idFor('post', r.date, text);
        posts.set(id, { id, text, date: toDate(r.date), link, visibility: oneLine(r.visibility) });
      }
    }
  }
  if (!seen.size) throw new Error('No Recommendations_Received.csv or Shares.csv in there. Ask LinkedIn for the larger data archive, not the quick one.');
  if (!seen.has('recommendations')) notes.push('No recommendations file was found, so only posts are listed.');
  if (!seen.has('posts')) notes.push('No posts file was found, so only recommendations are listed.');
  if (hidden) notes.push(`${hidden} recommendation(s) left out: they aren't visible on your LinkedIn profile.`);
  if (empty) notes.push(`${empty} row(s) left out: they have no text, such as a repost without a comment.`);

  const newest = (a: { date?: string }, b: { date?: string }) => (b.date ?? '').localeCompare(a.date ?? '');
  return { recommendations: [...recommendations.values()].sort(newest), posts: [...posts.values()].sort(newest), notes };
}
