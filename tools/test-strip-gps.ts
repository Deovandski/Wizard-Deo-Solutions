// The location in photos (tools/strip-gps.ts): it goes, the rest of the picture stays, and what can't be cleaned is
// named. The pictures are made here, with a made-up place in them, and never leave the temp folder. Run with `npm test`.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { crc32, deflateSync } from 'node:zlib';
import sharp from 'sharp';

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'gps-'));
after(() => fs.rmSync(temp, { recursive: true, force: true }));
const run = (...args: string[]) => {
  const r = spawnSync(process.execPath, [path.join(import.meta.dirname, 'strip-gps.ts'), ...args], { cwd: temp, encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr };
};
const put = (name: string, data: Buffer | string): string => { const f = path.join(temp, name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); return f; };

const PLACE = { GPSLatitudeRef: 'N', GPSLatitude: '12/1 34/1 56/1', GPSLongitudeRef: 'W', GPSLongitude: '65/1 43/1 21/1' };
const blank = () => sharp({ create: { width: 8, height: 8, channels: 3, background: '#c33' } });
const withPlace = () => blank().withExif({ IFD0: { Make: 'TestCamera' }, IFD3: PLACE });
const xmp = (gps: string): string => `<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description xmlns:exif="http://ns.adobe.com/exif/1.0/" ${gps}</rdf:RDF></x:xmpmeta>`;
/** A PNG with one more chunk after its header. */
async function png(type: string, data: Buffer): Promise<Buffer> {
  const plain = await blank().png().toBuffer(), body = Buffer.concat([Buffer.from(type), data]), n = Buffer.alloc(4), crc = Buffer.alloc(4);
  n.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([plain.subarray(0, 33), n, body, crc, plain.subarray(33)]);
}

test('the location goes, and the picture and its other details stay', async () => {
  for (const format of ['jpeg', 'png', 'webp', 'avif'] as const) {
    const file = put(`${format}/photo.${format}`, await withPlace().toFormat(format).toBuffer()), before = fs.readFileSync(file);
    const pixels = await sharp(before).raw().toBuffer();
    const found = run('--check', file);
    assert.equal(found.code, 1, `${format}: ${found.out}`);
    assert.match(found.err, /has a location: .*\n1 of 1 pictures carry a location/);
    assert.ok(fs.readFileSync(file).equals(before), '--check changes nothing');

    assert.match(run(file).out, /Removed the location from 1 of 1 pictures/);
    const after = fs.readFileSync(file);
    assert.equal(after.length, before.length);
    assert.ok((await sharp(after).raw().toBuffer()).equals(pixels), `${format}: the same picture`);
    assert.ok(after.includes('TestCamera'), `${format}: the camera stays`);
    assert.match(run('--check', file).out, /1 pictures checked: none carries a location/);
  }
});

test('a PNG keeps checksums that fit', async () => {
  const file = put('sums.png', await withPlace().png().toBuffer());
  run(file);
  const buf = fs.readFileSync(file);
  for (let i = 8; i < buf.length; ) {
    const end = i + 8 + buf.readUInt32BE(i);
    assert.equal(buf.readUInt32BE(end), crc32(buf.subarray(i + 4, end)), buf.toString('latin1', i + 4, i + 8));
    i = end + 4;
  }
});

test('a picture without a location is left byte for byte alone, and other files are not read', async () => {
  const file = put('none/plain.jpg', await blank().withExif({ IFD0: { Make: 'TestCamera' } }).jpeg().toBuffer()), before = fs.readFileSync(file);
  const words = put('none/notes.txt', xmp('exif:GPSLatitude="12,34.5N"/>'));
  const r = run(path.join(temp, 'none'));
  assert.deepEqual([r.code, r.out.trim()], [0, '1 pictures checked: none carries a location.']);
  assert.ok(fs.readFileSync(file).equals(before));
  assert.match(fs.readFileSync(words, 'utf8'), /12,34/);
});

test('XMP loses its GPS lines, written either way', () => {
  const file = put('a.svg', xmp(`exif:GPSLatitude="12,34.5N" exif:Title="Cat"><exif:GPSLongitude>65,43.2W</exif:GPSLongitude></rdf:Description>`));
  const size = fs.statSync(file).size;
  assert.equal(run(file).code, 0);
  const text = fs.readFileSync(file, 'utf8');
  assert.ok(!/GPS|12,34|65,43/.test(text) && text.includes('exif:Title="Cat"'));
  assert.equal(text.length, size);
});

test('what cannot be cleaned is named, and the run fails', async () => {
  const gps = xmp('exif:GPSLatitude="12,34.5N"/>'), jpeg = await blank().jpeg().toBuffer(), exif = (await sharp(await withPlace().jpeg().toBuffer()).metadata()).exif!;
  const cases: [string, Buffer | string, RegExp][] = [
    ['lfs.jpg', 'version https://git-lfs.github.com/spec/v1\n', /only its Git LFS pointer/],
    ['utf16.jpg', Buffer.concat([jpeg, Buffer.from(gps, 'utf16le')]), /XMP is UTF-16/],
    ['split.jpg', Buffer.concat([jpeg, Buffer.from(`http://ns.adobe.com/xmp/extension/\0${gps}`)]), /split over several blocks/],
    ['odd.svg', '<x>exif:GPSLatitude is 12,34</x>', /does not know/],
    ['video.jpg', Buffer.concat([jpeg, Buffer.from('\xa9xyz\0\x12\x15\xc7+12.3456-065.4321/', 'latin1')]), /a motion photo/],
    ['packed.png', await png('zTXt', Buffer.concat([Buffer.from('XML:com.adobe.xmp\0\0'), deflateSync(gps)])), /compressed or hex/],
    ['packed2.png', await png('iTXt', Buffer.concat([Buffer.from('XML:com.adobe.xmp\0\x01\0en\0\0'), deflateSync(gps)])), /compressed or hex/],
    ['hex.png', await png('tEXt', Buffer.from(`Raw profile type exif\0\nexif\n      ${exif.length}\n${exif.toString('hex')}\n`)), /compressed or hex/],
  ];
  for (const [name, data, why] of cases) {
    const r = run(put(`stuck/${name}`, data));
    assert.equal(r.code, 1, name);
    assert.match(r.err, why, name);
    assert.match(r.err, /1 picture\(s\) still need you/);
  }
});

test('EXIF that is cut short or damaged is not called clean', async () => {
  const good = await withPlace().jpeg().toBuffer(), start = good.indexOf('Exif\0\0') + 6;
  const le = good[start] === 0x49, u32 = (o: number): number => (le ? good.readUInt32LE(start + o) : good.readUInt32BE(start + o)), u16 = (o: number): number => (le ? good.readUInt16LE(start + o) : good.readUInt16BE(start + o));
  let gps = 0;
  for (let i = 0, ifd = u32(4); i < u16(ifd); i++) if (u16(ifd + 2 + i * 12) === 0x8825) gps = u32(ifd + 10 + i * 12);
  assert.ok(gps, 'the test picture has a location');
  const damaged = Buffer.from(good), first = [0, 1, 2, 3, 4].map((i) => gps + 2 + i * 12).find((e) => u16(e) === 2)!; // the latitude's entry
  for (const o of [4, 5, 6, 7]) damaged[start + first + o] = 0x7f; // far more values than there are
  assert.match(run(put('bad/damaged.jpg', damaged)).err, /EXIF is damaged/);
  assert.match(run(put('bad/cut.tif', good.subarray(start, start + gps + 20))).err, /EXIF is cut short/);
});
