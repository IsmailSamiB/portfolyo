#!/usr/bin/env node
// Raylı sistemler projesinin kapak görselini (hat_bazli_yolcu.webp, 1200x1200) piksel stilinde çizer.
// Veri: İBB Açık Veri Portalı, 2025, hat bazında yıllık yolcu (milyon). Değerler özgün grafikteki
// etiketlerden alınmıştır (en yoğun 8 hat); gösterilirken en yakın tam sayıya yuvarlanır.
// Kart rozeti ("Öne çıkan · tarih") sol üstte durur; dar ekranda kare kapak 16:9 kutuya sığdırılınca
// rozet görselin üst ~%25'ini örter. Bu yüzden üst şerit (~76 piksel satırı) boş bırakılır.
// Kullanım: node scripts/rayli-kapak.mjs   (çıktı baştan yazılır)
import sharp from 'sharp';
import fs from 'node:fs';

sharp.cache(false);
const OUT = 'public/assets/projects/rayli/hat_bazli_yolcu.webp';
const U = 4, G = 300; // 4 px'lik piksel, 300x300 ızgara -> 1200x1200

const BG = '#2a1f2e', CREAM = '#f4e4c1', MUTED = '#8a7a86';
const KIND = { metro: '#4f86c6', tram: '#e08a30', rail: '#b5654a' };
const DATA = [
  ['MARMARAY', 211.0, 'rail'], ['M2', 144.9, 'metro'], ['T1', 107.5, 'tram'], ['M5', 105.9, 'metro'],
  ['M1', 104.6, 'metro'], ['M4', 102.3, 'metro'], ['M7', 75.4, 'metro'], ['T4', 57.1, 'tram'],
];

// 5x7 piksel yazı tipi (yalnızca gereken harfler)
const F = {
  A: ['01110','10001','10001','11111','10001','10001','10001'],
  C: ['01110','10001','10000','10000','10000','10001','01110'],
  G: ['01110','10001','10000','10111','10001','10001','01111'],
  H: ['10001','10001','10001','11111','10001','10001','10001'],
  I: ['01110','00100','00100','00100','00100','00100','01110'],
  L: ['10000','10000','10000','10000','10000','10000','11111'],
  M: ['10001','11011','10101','10101','10001','10001','10001'],
  N: ['10001','11001','10101','10011','10001','10001','10001'],
  O: ['01110','10001','10001','10001','10001','10001','01110'],
  R: ['11110','10001','10001','11110','10100','10010','10001'],
  T: ['11111','00100','00100','00100','00100','00100','00100'],
  U: ['10001','10001','10001','10001','10001','10001','01110'],
  Y: ['10001','10001','01010','00100','00100','00100','00100'],
  0: ['01110','10001','10011','10101','11001','10001','01110'],
  1: ['00100','01100','00100','00100','00100','00100','01110'],
  2: ['01110','10001','00001','00010','00100','01000','11111'],
  3: ['11110','00001','00001','01110','00001','00001','11110'],
  4: ['00010','00110','01010','10010','11111','00010','00010'],
  5: ['11111','10000','11110','00001','00001','10001','01110'],
  6: ['00110','01000','10000','11110','10001','10001','01110'],
  7: ['11111','00001','00010','00100','01000','01000','01000'],
  8: ['01110','10001','10001','01110','10001','10001','01110'],
  9: ['01110','10001','10001','01111','00001','00010','01100'],
  ' ': ['00000','00000','00000','00000','00000','00000','00000'],
};

const px = Buffer.alloc(G * G * 3);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function rect(x, y, w, h, color) {
  const [r, g, b] = hex(color);
  for (let j = Math.max(0, y); j < Math.min(G, y + h); j++)
    for (let i = Math.max(0, x); i < Math.min(G, x + w); i++) { const o = (j * G + i) * 3; px[o] = r; px[o + 1] = g; px[o + 2] = b; }
}
function glyph(ch) {
  if (ch === 'İ') return { rows: F.I, dot: true };
  if (ch === 'Ğ') return { rows: F.G, breve: true };
  return { rows: F[ch] || F[' '] };
}
const textW = (t, s) => t.length * 6 * s - s;
function text(t, x, y, s, color) {
  let cx = x;
  for (const ch of t) {
    const { rows, dot } = glyph(ch);
    rows.forEach((row, ry) => [...row].forEach((v, rx) => { if (v === '1') rect(cx + rx * s, y + ry * s, s, s, color); }));
    if (dot) rect(cx + 2 * s, y - 2 * s, s, s, color);
    cx += 6 * s;
  }
}

rect(0, 0, G, G, BG);
// Çerçeve çizilmez: kapak 16:9 kutuya ya da uzun sütuna sığdırılınca boşluk aynı zeminle dolar (classic.js
// sol üst pikseli okur), çerçeve olsaydı ortada asılı bir kutu gibi görünürdü.

const LEFT = 28; // sol boşluk (rozet ve kenar için)
text('2025 YOLCU', LEFT, 80, 3, CREAM);
text('MİLYON', LEFT, 108, 2, MUTED);

const ROW0 = 134, PITCH = 19, LABEL_END = LEFT + textW('MARMARAY', 2), BAR_X = LABEL_END + 8, BAR_MAX = 104, BAR_H = 14;
rect(BAR_X - 2, ROW0 - 4, 2, PITCH * DATA.length - 4, MUTED); // eksen
DATA.forEach(([name, v, kind], i) => {
  const y = ROW0 + i * PITCH;
  text(name, LABEL_END - textW(name, 2), y, 2, CREAM);
  const w = Math.max(2, Math.round((v / 211) * BAR_MAX));
  rect(BAR_X, y, w, BAR_H, KIND[kind]);
  rect(BAR_X, y + BAR_H - 2, w, 2, '#1d1522'); // alt gölge çizgisi
  text(String(Math.round(v)), BAR_X + w + 5, y, 2, CREAM);
});

const buf = await sharp(px, { raw: { width: G, height: G, channels: 3 } })
  .resize(G * U, G * U, { kernel: 'nearest' }).webp({ lossless: true }).toBuffer();
fs.writeFileSync(OUT, buf);
console.log(`${OUT}: ${(buf.length / 1024).toFixed(1)} KB`);
