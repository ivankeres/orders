// Генерирует простые PNG-иконки PWA (фиолетовый фон + белый «блок»), без внешних зависимостей.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
function png(s) {
  const raw = Buffer.alloc((s * 3 + 1) * s);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const o = y * (s * 3 + 1) + 1 + x * 3;
    const inner = x > s * 0.3 && x < s * 0.7 && y > s * 0.3 && y < s * 0.7;
    const [r, g, b] = inner ? [255, 255, 255] : [0x6c, 0x5c, 0xe7];
    raw[o] = r; raw[o + 1] = g; raw[o + 2] = b;
  }
  const h = Buffer.alloc(13); h.writeUInt32BE(s, 0); h.writeUInt32BE(s, 4); h[8] = 8; h[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
for (const s of [192, 512]) writeFileSync(`public/icons/icon-${s}.png`, png(s));
