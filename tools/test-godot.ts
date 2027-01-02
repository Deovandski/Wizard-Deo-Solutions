// The Godot download (tools/godot.ts): what it installs, and above all what it refuses. Nothing is downloaded here: the
// files are made up, and so are GitHub's answers. Run with `npm test`.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { zip } from './testing/zip.ts';

const TOOL = path.join(import.meta.dirname, 'godot.ts');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'test-godot-'));
after(() => fs.rmSync(temp, { recursive: true, force: true }));
const V = '1.2.3-stable', EDITOR = `Godot_v${V}_linux.${process.arch === 'arm64' ? 'arm64' : 'x86_64'}.zip`, TEMPLATES = `Godot_v${V}_export_templates.tpz`;
/** The names and folders below are Linux's, where CI runs. */
const linux = { skip: process.platform !== 'linux' && 'made for Linux' };
const sha = (data: Buffer | string): string => createHash('sha512').update(data).digest('hex');

/** A folder with the release's files on a made-up GitHub, and the checksums this repo wrote down for them. */
function setUp(name: string, online: Record<string, Buffer | string>, pinned: Record<string, Buffer | string> = online) {
  const dir = path.join(temp, name), at = (f: string): string => path.join(dir, f);
  fs.mkdirSync(at('online'), { recursive: true });
  for (const [f, data] of Object.entries(online)) fs.writeFileSync(at(`online/${f}`), data);
  fs.writeFileSync(at('sums'), `# made up\n\n${Object.entries(pinned).map(([f, data]) => `${sha(data)}  ${f}`).join('\n')}\n`);
  // Replaces fetch: a file of online/ for an address of this release, and a missing page for the rest.
  fs.writeFileSync(at('github.mjs'), `import fs from 'node:fs';
    const wait = globalThis.setTimeout; globalThis.setTimeout = (run) => wait(run, 0); // no pause between tries
    globalThis.fetch = async (url) => {
      fs.appendFileSync(${JSON.stringify(at('asked'))}, url + '\\n');
      const file = ${JSON.stringify(at('online/'))} + url.split('/').pop();
      return url.startsWith('https://github.com/godotengine/godot/releases/download/${V}/') && fs.existsSync(file) ? new Response(fs.readFileSync(file)) : new Response('', { status: 404 });
    };`);
  const run = (...args: string[]) => {
    const r = spawnSync(process.execPath, ['--import', at('github.mjs'), TOOL, '--sums', at('sums'), '--dest', at('dest'), '--cache', at('cache'), ...args],
      { encoding: 'utf8', env: { ...process.env, XDG_DATA_HOME: at('data') } });
    return { code: r.status, out: r.stdout, err: r.stderr };
  };
  const asked = (): number => (fs.existsSync(at('asked')) ? fs.readFileSync(at('asked'), 'utf8').trim().split('\n').length : 0);
  return { at, run, asked, has: (f: string) => fs.existsSync(at(f)) };
}
const editor = zip({ [`Godot_v${V}`]: 'the editor' });
const templates = zip({ 'templates/version.txt': '1.2.3.stable', 'templates/web_release.zip': 'web', 'templates/android_release.apk': 'android' });

test("this repo's own checksum file is well formed", () => {
  const r = spawnSync(process.execPath, [TOOL, '--check'], { encoding: 'utf8' });
  assert.match(r.stdout, /Godot \d+\.\d+(\.\d+)?-stable, \d+ files pinned/);
  assert.match(spawnSync(process.execPath, [TOOL, '--version'], { encoding: 'utf8' }).stdout, /^\d+\.\d+(\.\d+)?-stable\n$/);
});

test('a checksum file with a mistake in it is refused', () => {
  const g = setUp('sums', {}), line = (name: string, hash = 'a'.repeat(128)): string => `${hash}  ${name}\n`;
  const cases: [string, RegExp][] = [
    ['', /lists no files/],
    [line(EDITOR, 'a'.repeat(127)), /:1 isn't '<128 hex/],
    [line('something.zip'), /isn't a Godot release file/],
    [line(EDITOR) + line(EDITOR), /listed twice/],
    [line(EDITOR) + line('Godot_v1.2.4-stable_win64.exe.zip'), /mixes Godot versions \(1\.2\.3-stable, 1\.2\.4-stable\)/],
  ];
  for (const [text, says] of cases) {
    fs.writeFileSync(g.at('sums'), text);
    const r = g.run('--check');
    assert.equal(r.code, 1);
    assert.match(r.err, says);
  }
  fs.rmSync(g.at('sums'));
  assert.match(g.run('--check').err, /no checksum file/);
  assert.match(g.run('--chekc').err, /unknown option --chekc/);
  assert.match(g.run('--templates').err, /needs a kind/);
});

test('the editor and the chosen templates are installed, and the downloads go away', linux, () => {
  const g = setUp('install', { [EDITOR]: editor, [TEMPLATES]: templates });
  const r = g.run('--templates', 'web');
  assert.equal(r.code, 0, r.err);
  assert.equal(fs.readFileSync(g.at('dest/godot'), 'utf8'), 'the editor');
  assert.ok(fs.statSync(g.at('dest/godot')).mode & 0o100, 'it can be run');
  assert.deepEqual(fs.readdirSync(g.at('data/godot/export_templates/1.2.3.stable')).sort(), ['version.txt', 'web_release.zip']);
  assert.deepEqual(fs.readdirSync(g.at('cache')), []);
});

test('a download that is not the pinned file is deleted, and nothing is installed', linux, () => {
  const g = setUp('swapped', { [EDITOR]: zip({ [`Godot_v${V}`]: 'something else' }) }, { [EDITOR]: editor });
  const r = g.run();
  assert.equal(r.code, 1);
  assert.match(r.err, /CHECKSUM MISMATCH/);
  assert.deepEqual([g.has('dest/godot'), fs.readdirSync(g.at('cache'))], [false, []]);
});

test('a kept download is used again only while it still fits its checksum', linux, () => {
  const g = setUp('kept', { [EDITOR]: editor });
  assert.equal(g.run('--keep').code, 0);
  assert.match(g.run('--keep').out, /already downloaded, checksum OK/);
  assert.equal(g.asked(), 1);
  fs.writeFileSync(g.at(`cache/${EDITOR}`), 'damaged');
  assert.equal(g.run().code, 0);
  assert.equal(g.asked(), 2);
  assert.equal(fs.readFileSync(g.at('dest/godot'), 'utf8'), 'the editor');
});

test('what is missing is said: a checksum, a kind of template, the file itself', linux, () => {
  const g = setUp('missing', { [TEMPLATES]: templates });
  assert.match(g.run().err, /no pinned checksum for Godot_v1\.2\.3-stable_linux/);
  assert.match(g.run('--no-editor', '--templates', 'ios').err, /has no 'ios_\*' templates|couldn't unpack/);
  assert.equal(g.run('--no-editor', '--templates', 'all').code, 0);
  assert.ok(g.has('data/godot/export_templates/1.2.3.stable/android_release.apk'));
  fs.rmSync(g.at(`online/${TEMPLATES}`));
  const before = g.asked(), r = g.run('--no-editor', '--templates', 'web');
  assert.match(r.err, /couldn't download .*HTTP 404/);
  assert.equal(g.asked() - before, 3, 'it tries three times');
});

test("--pin writes the release's own checksums down, only for the files this tool uses", () => {
  const g = setUp('pin', { 'SHA512-SUMS.txt': `${'A'.repeat(128)}  Godot_v${V}_linux.x86_64.zip\n${'b'.repeat(128)}  Godot_v${V}_mono_linux.zip\n` });
  const r = g.run('--pin', V);
  assert.equal(r.code, 0, r.err);
  const lines = fs.readFileSync(g.at('sums'), 'utf8').split('\n').filter((l) => l && !l.startsWith('#'));
  assert.deepEqual(lines, [`${'a'.repeat(128)}  Godot_v${V}_linux.x86_64.zip`]);
  assert.match(g.run('--check').out, /1 files pinned/);
  assert.match(g.run('--pin', 'newest').err, /isn't a release name/);
});
