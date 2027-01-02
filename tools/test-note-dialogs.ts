// A word that opens a note (NoteDialog) only names the note's id, so nothing else notices when the two stop matching: the
// button would just do nothing. Every translation has to keep the button too. Run with `npm test`.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { load } from './testing/load.ts';

const ROOT = path.join(import.meta.dirname, '..');
const targets = (html: string): string[] => [...html.matchAll(/popovertarget="([^"]+)"/g)].map((m) => m[1]!);

test('"Vibeslop" in the headline and under Our philosophy opens its note, and the note is on the home page', async () => {
  const { HEADLINE, PHILOSOPHY, VIBESLOP_NOTE } = await load<typeof import('../src/lib/home')>('lib/home.ts');
  assert.deepEqual(targets(HEADLINE), [VIBESLOP_NOTE]);
  assert.deepEqual(targets(PHILOSOPHY.flatMap((p) => p.paragraphs).join('')), [VIBESLOP_NOTE]);
  assert.match(fs.readFileSync(path.join(ROOT, 'src/pages/index.astro'), 'utf8'), /<VibeslopNote \/>/);
});

test('every translation keeps the words that open a note', () => {
  const store = path.join(ROOT, 'content/i18n');
  for (const file of (fs.readdirSync(store, { recursive: true }) as string[]).filter((f) => f.endsWith('.json'))) {
    for (const v of Object.values(JSON.parse(fs.readFileSync(path.join(store, file), 'utf8')) as Record<string, { en?: string; t?: string }>)) {
      if (v?.en && v.t) assert.deepEqual(targets(v.t).sort(), targets(v.en).sort(), `${file}: ${v.t}`);
    }
  }
});
