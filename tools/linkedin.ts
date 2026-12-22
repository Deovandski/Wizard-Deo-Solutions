// LinkedIn export -> the site's recommendations and posts. The steps are in docs/LINKEDIN.md.
//   npm run linkedin -- review <export.zip | folder | CSV files>   lists everything in .linkedin/review.md, nothing ticked
//   npm run linkedin -- publish                                    writes only what you ticked into src/content/
// .linkedin/ is private (.gitignore). What `publish` writes is public once it's pushed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readExport, type Items, type Post, type Recommendation } from './linkedin/export.ts';

type Item = Recommendation | Post;
export interface Dirs { private: string; content: string }

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DIRS: Dirs = { private: path.join(ROOT, '.linkedin'), content: path.join(ROOT, 'src', 'content') };
const TICK = /^- \[([ xX])\] Show `((?:rec|post)-[0-9a-f]{10})`/gm;

const fileFor = (dirs: Dirs, id: string) =>
  path.join(dirs.content, id.startsWith('rec-') ? 'recommendations' : 'linkedin-posts', `${id}.json`);
const readTicks = (file: string) =>
  new Map(fs.existsSync(file) ? [...fs.readFileSync(file, 'utf8').matchAll(TICK)].map((m) => [m[2], m[1] !== ' '] as const) : []);

/** What the public site gets: only the fields it shows. `lang` (the language it's written in) is set by hand and kept. */
function publicFields(item: Item, lang?: string) {
  return 'name' in item
    ? { name: item.name, jobTitle: item.jobTitle, company: item.company, date: item.date, lang, text: item.text.split('\n') }
    : { date: item.date, link: item.link, lang, text: item.text.split('\n') };
}
const toJson = (item: Item, old: string | null) =>
  `${JSON.stringify(publicFields(item, old === null ? undefined : JSON.parse(old).lang), null, 2)}\n`;
const readOld = (file: string) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null);

/** A recommendation typed in before an export has it (docs/LINKEDIN.md) has no time of day, and its date can be a day off
 *  (time zones). So one by the same person with the same words, or dated within a day, is the one already on the site. */
function idOnSite(rec: Recommendation, dirs: Dirs): string | undefined {
  const dir = path.join(dirs.content, 'recommendations');
  const words = (lines: string[]) => lines.join(' ').replace(/\s+/g, ' ').trim();
  const day = (d?: string) => Date.parse(d ?? '') / 86_400_000;
  return (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter((f) => f.endsWith('.json')).find((f) => {
    const old = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    return old.name === rec.name && (words(old.text) === words([rec.text]) || Math.abs(day(old.date) - day(rec.date)) <= 1);
  })?.replace(/\.json$/, '');
}

export function review(inputs: string[], dirs = DIRS): Items {
  const items = readExport(inputs);
  for (const r of items.recommendations) r.id = idOnSite(r, dirs) ?? r.id;
  const file = path.join(dirs.private, 'review.md');
  const ticks = readTicks(file);

  const entry = (item: Item) => {
    const old = readOld(fileFor(dirs, item.id));
    const ticked = ticks.get(item.id) ?? old !== null;
    const about = 'name' in item
      ? `**${item.name}**${[item.jobTitle, item.company].filter(Boolean).map((s) => `, ${s}`).join('')}`
      : `**Post**${item.link ? ` ([open](${item.link}))` : ', no link'}${item.visibility ? `, audience: ${item.visibility}` : ''}`;
    const state = old === null ? '' : old === toJson(item, old) ? ' (on the site)' : ' (on the site, but LinkedIn now has a different version)';
    return `- [${ticked ? 'x' : ' '}] Show \`${item.id}\` ${about}, ${item.date ?? 'date not understood'}${state}\n\n${item.text.split('\n').map((l) => `  > ${l}`.trimEnd()).join('\n')}\n`;
  };
  const list = (title: string, all: Item[]) => `## ${title} (${all.length})\n\n${all.map(entry).join('\n') || 'None.\n'}`;

  fs.mkdirSync(dirs.private, { recursive: true });
  fs.writeFileSync(path.join(dirs.private, 'items.json'), JSON.stringify(items, null, 2));
  fs.writeFileSync(file, [
    '# Pick what the website shows',
    'Put an x in the box, like [x], for each one to show. Leave the rest. Then run `npm run linkedin -- publish`.',
    'This file is private. What you tick becomes public, with the person\'s name, once it is pushed.',
    ...items.notes.map((n) => `Note: ${n}`),
    list('Recommendations', items.recommendations),
    list('Posts', items.posts),
  ].join('\n\n'));
  return items;
}

export function publish(dirs = DIRS): { written: string[]; removed: string[]; kept: number } {
  const data = path.join(dirs.private, 'items.json');
  if (!fs.existsSync(data)) throw new Error('Nothing to publish yet. Run the review step first.');
  const items: Items = JSON.parse(fs.readFileSync(data, 'utf8'));
  const ticks = readTicks(path.join(dirs.private, 'review.md'));
  const all: Item[] = [...items.recommendations, ...items.posts];
  // A line that no longer reads as a tick box would silently count as "don't show" and take a published one down.
  const lost = all.filter((i) => !ticks.has(i.id));
  if (lost.length) throw new Error(`These lines in review.md can't be read any more: ${lost.map((i) => i.id).join(', ')}. Run the review step again; it keeps your other ticks.`);

  const written: string[] = [], removed: string[] = [];
  let kept = 0;
  for (const item of all) {
    const file = fileFor(dirs, item.id);
    const old = readOld(file);
    if (!ticks.get(item.id)) {
      if (old !== null) { fs.rmSync(file); removed.push(item.id); }
      continue;
    }
    const next = toJson(item, old);
    if (next === old) { kept++; continue; }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, next);
    written.push(item.id);
  }
  return { written, removed, kept };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, ...inputs] = process.argv.slice(2);
  try {
    if (command === 'review' && inputs.length) {
      const items = review(inputs);
      console.log(`Found ${items.recommendations.length} recommendations and ${items.posts.length} posts.`);
      for (const n of items.notes) console.log(`Note: ${n}`);
      console.log('Tick the ones to show in .linkedin/review.md, then run: npm run linkedin -- publish');
    } else if (command === 'publish' && !inputs.length) {
      const { written, removed, kept } = publish();
      console.log(`Written: ${written.length}. Taken off the site: ${removed.length}. Unchanged: ${kept}.`);
      console.log('Look at the site with npm run dev before you commit. Then delete .linkedin/ and the export.');
    } else {
      console.error('usage: npm run linkedin -- review <export.zip | folder | CSV files>\n       npm run linkedin -- publish');
      process.exitCode = 2;
    }
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  }
}
