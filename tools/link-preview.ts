// Takes the picture a shared link shows: opens tools/link-preview.html in Chrome and saves it as LINK_PREVIEW in public/.
//   npm run link-preview                    uses the Chrome or Chromium it finds
//   CHROME=/path/to/chrome npm run link-preview
// Shared links keep the old picture for a while. When the picture changes, give it a new name in LINK_PREVIEW and delete
// the old file, so every app fetches the new one; LinkedIn's Post Inspector (linkedin.com/post-inspector) refreshes a page.
import { spawnSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import sharp from 'sharp';
import { LINK_PREVIEW } from '../src/lib/site.ts';

const root = join(import.meta.dirname, '..'), out = join(root, 'public', LINK_PREVIEW.src);
const MAX_KB = 300; // WhatsApp skips bigger ones
const TYPES: Record<string, string> = { '.html': 'text/html', '.ts': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2' };

const chrome = [
  process.env.CHROME, 'google-chrome', 'chromium', 'chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find((c) => c && (/[\\/]/.test(c) ? existsSync(c) : spawnSync(c, ['--version']).status === 0));
if (!chrome) throw new Error('No Chrome found. Say where it is: CHROME=/path/to/chrome npm run link-preview');

// The page borrows the bugs from the minigame's TypeScript, which a browser can't read, so it is served with the types taken out.
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname)), file = join(root, path), type = TYPES[extname(file)];
  if (!type || !/^[\\/](tools|src)[\\/]/.test(path) || !existsSync(file)) { res.writeHead(404).end(); return; }
  const body = readFileSync(file);
  res.writeHead(200, { 'Content-Type': type }).end(extname(file) === '.ts' ? stripTypeScriptTypes(body.toString()) : body);
});
await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
const temp = mkdtempSync(join(tmpdir(), 'link-preview-')), shot = join(temp, 'shot.png');
try {
  // Taken at twice the size, then made smaller, so the edges are smooth.
  const args = ['--headless', '--hide-scrollbars', '--force-device-scale-factor=2', '--window-size=1200,630', '--virtual-time-budget=5000', `--user-data-dir=${join(temp, 'profile')}`, `--screenshot=${shot}`];
  if (process.getuid?.() === 0) args.push('--no-sandbox'); // Chrome refuses to start as root without it
  const code = await new Promise((done, fail) => spawn(chrome, [...args, `http://127.0.0.1:${(server.address() as AddressInfo).port}/tools/link-preview.html`], { stdio: 'ignore' }).on('error', fail).on('exit', done));
  if (code !== 0 || !existsSync(shot)) throw new Error(`Chrome took no picture (exit code ${code}).`);
  await sharp(shot).resize(1200, 630).jpeg({ quality: 84, mozjpeg: true }).toFile(out);
} finally {
  server.close();
  rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
}
const kb = Math.round(statSync(out).size / 1024);
console.log(`public/${LINK_PREVIEW.src}: ${kb} KB`);
if (kb > MAX_KB) { console.error(`Over ${MAX_KB} KB: WhatsApp would skip it.`); process.exitCode = 1; }
