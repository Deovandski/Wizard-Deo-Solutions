// A minimal zip for the tests, since Node can't write one.
import { crc32, deflateRawSync } from 'node:zlib';

export function zip(files: Record<string, string>): Buffer {
  const locals: Buffer[] = [], central: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const n = Buffer.from(name), raw = Buffer.from(text), data = deflateRawSync(raw);
    // The same five facts stand before the file and in the list at the end, two bytes further on.
    const facts = (b: Buffer, at: number): void => { b.writeUInt16LE(8, at); b.writeUInt32LE(crc32(raw), at + 6); b.writeUInt32LE(data.length, at + 10); b.writeUInt32LE(raw.length, at + 14); b.writeUInt16LE(n.length, at + 18); };
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); facts(l, 8);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); facts(c, 10); c.writeUInt32LE(offset, 42);
    locals.push(l, n, data); central.push(c, n); offset += 30 + n.length + data.length;
  }
  const list = Buffer.concat(central);
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0);
  for (const at of [8, 10]) end.writeUInt16LE(Object.keys(files).length, at);
  end.writeUInt32LE(list.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, list, end]);
}
