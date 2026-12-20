// Menggambar ikon Catatan Haid (tetes darah putih di atas ungu mulberry) menjadi PNG tanpa pustaka luar.
// Jalankan: node icons/make-icons.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const BG = [0x7a, 0x2e, 0x55], FG = [255, 255, 255], HL = [0xf3, 0xcf, 0xe0];
// Bentuk dalam koordinat 512: lingkaran (256,290) r 98, ujung atas (256,118)
const C = { x: 256, y: 290 }, R = 98, A = { x: 256, y: 118 };
const d = C.y - A.y, alpha = Math.asin(R / d);
function inDrop(x, y) {
  if ((x - C.x) ** 2 + (y - C.y) ** 2 <= R * R) return true;
  if (y < A.y || y > C.y) return false;
  const ang = Math.atan2(Math.abs(x - A.x), y - A.y);
  // titik singgung berada pada jarak d*cos(alpha) dari ujung
  return ang <= alpha && Math.hypot(x - A.x, y - A.y) <= d * Math.cos(alpha) + 1;
}
function inHighlight(x, y) {
  const r = Math.hypot(x - 256, y - 300);
  return r >= 38 && r <= 54 && x < 256 && y > 300 && Math.atan2(y - 300, 256 - x) < 1.35;
}
function render(size, pad) {
  // pad: bagian tepi (0..1) agar aman untuk ikon "maskable"
  const ss = 4, buf = Buffer.alloc(size * (size * 4 + 1));
  const scale = 512 / (size * (1 - 2 * pad)), off = pad * size;
  for (let py = 0; py < size; py++) {
    buf[py * (size * 4 + 1)] = 0;
    for (let px = 0; px < size; px++) {
      let fg = 0, hl = 0;
      for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
        const x = (px + (sx + .5) / ss - off) * scale, y = (py + (sy + .5) / ss - off) * scale;
        if (inDrop(x, y)) { if (inHighlight(x, y)) hl++; else fg++; }
      }
      const n = ss * ss, bgw = (n - fg - hl) / n, fw = fg / n, hw = hl / n;
      const o = py * (size * 4 + 1) + 1 + px * 4;
      for (let c = 0; c < 3; c++) buf[o + c] = Math.round(BG[c] * bgw + FG[c] * fw + HL[c] * hw);
      buf[o + 3] = 255;
    }
  }
  return png(size, size, buf);
}
function crc32(b) { let c, t = crc32.t || (crc32.t = Array.from({ length: 256 }, (_, n) => { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; })); let x = 0xffffffff; for (const v of b) x = t[(x ^ v) & 0xff] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); }
function png(w, h, raw) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const dir = __dirname;
for (const s of [192, 512]) {
  fs.writeFileSync(path.join(dir, 'icon-' + s + '.png'), render(s, 0));
  fs.writeFileSync(path.join(dir, 'maskable-' + s + '.png'), render(s, 0.1));
}
fs.writeFileSync(path.join(dir, 'apple-touch-icon.png'), render(180, 0.06));
console.log('Ikon dibuat:', fs.readdirSync(dir).filter(f => f.endsWith('.png')).join(', '));
