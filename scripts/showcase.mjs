// Uygulama ekran görüntülerinden tanıtım görselleri (kapak + galeri) üretir.
// sabah-images.mjs ve mahallenin-genci-images.mjs kullanır; düzen ders-asistani/rota görselleriyle aynı:
// - cover: solda ad, kısa tanım ve etiketler, sağda üç telefon (1600x900).
// - steps: başlık + numaralı adımlar, altlarında alttan kırpılmış telefonlar (1600x900).
// - wide: tek bir masaüstü ekran görüntüsü, başlıkla birlikte (1600x900).
// HTML başsız Edge'de 2x çizilir, sharp ile WebP'ye çevrilir (her dosya 200 KB altında).
import sharp from 'sharp';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { sleep } from './edge-cdp.mjs';

sharp.cache(false); // Windows'ta çıktı dosyasını kilitlemesin
export const W = 1600, H = 900;
const MAX_BYTES = 200 * 1024;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const dataUri = (file, type) => `data:${type};base64,${fs.readFileSync(file).toString('base64')}`;

// @font-face kuralı; yazı tipi dosyası uygulamanın kendi derlemesinden okunur (gömülü, ağ yok)
export function fontFace(family, file, weight = '100 900') {
  return `@font-face{font-family:'${family}';src:url(${dataUri(file, 'font/woff2')}) format('woff2');font-weight:${weight};font-display:block}`;
}

// Ekranın en üst satırının rengi: telefonun durum çubuğu aynı renkte olsun
export async function topColor(file) {
  const { data } = await sharp(file).extract({ left: 4, top: 2, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
  return `rgb(${data[0]},${data[1]},${data[2]})`;
}

// Telefon çerçevesi: durum çubuğu (9:41) + ekran görüntüsü
async function phone(shot, width, extra = '') {
  const bg = await topColor(shot.file);
  const ink = shot.darkBar ? '#fff' : '#111';
  return `<div class="phone" style="width:${width}px;${extra}">
    <div class="screen">
      <div class="bar" style="background:${bg};color:${ink}"><b>9:41</b><i class="cam"></i><span class="sig"><i></i><i></i><i></i><i></i></span><span class="bat"></span></div>
      <img src="${dataUri(shot.file, 'image/png')}">
    </div></div>`;
}

const BASE = (t) => `
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:${W}px;height:${H}px;overflow:hidden}
  body{background:${t.bg};color:${t.ink};font-family:'${t.body}',sans-serif;position:relative}
  .phone{position:absolute;background:#17181b;border-radius:52px;padding:11px;box-shadow:0 30px 60px -20px rgba(0,0,0,.35),inset 0 0 0 2px #2c2d31}
  .screen{border-radius:42px;overflow:hidden;background:#fff}
  .screen img{display:block;width:100%}
  .bar{height:40px;display:flex;align-items:center;padding:0 26px;font:600 15px '${t.body}',sans-serif;position:relative}
  .bar b{font-weight:700}
  .cam{position:absolute;left:50%;top:13px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:#111}
  .sig{margin-left:auto;display:flex;gap:2px;align-items:flex-end;margin-right:8px}
  .sig i{display:block;width:3px;background:currentColor;border-radius:1px}
  .sig i:nth-child(1){height:5px}.sig i:nth-child(2){height:7px}.sig i:nth-child(3){height:9px}.sig i:nth-child(4){height:11px}
  .bat{width:22px;height:11px;border:1.5px solid currentColor;border-radius:3px;position:relative}
  .bat:after{content:'';position:absolute;inset:1.5px;right:5px;background:currentColor;border-radius:1px}
  h1,h2,.display{font-family:'${t.display}',serif}
  ${t.css || ''}`;

// Kapak: solda ad ve tanım, sağda üç telefon (ortadaki önde)
export async function coverHtml(t, { title, tagline, tags, shots, logo }) {
  const pw = 330;
  const [a, b, c] = shots;
  return `<!doctype html><meta charset="utf-8"><style>${BASE(t)}
    body{background:${t.coverBg || t.bg}}
    .txt{position:absolute;left:96px;top:0;bottom:0;width:640px;display:flex;flex-direction:column;justify-content:center}
    .logo{width:104px;height:104px;margin-bottom:34px}
    h1{font-size:112px;line-height:1;letter-spacing:-2px;font-weight:${t.titleWeight || 800};color:${t.titleInk || t.ink}}
    p{font-size:31px;line-height:1.38;margin:28px 0 34px;color:${t.coverMuted || t.muted};max-width:600px}
    .tags{display:flex;flex-wrap:wrap;gap:12px;max-width:620px}
    .tags span{font-size:23px;font-weight:600;padding:9px 22px;border-radius:999px;background:${t.chipBg};color:${t.chipInk};border:2px solid ${t.chipLine || t.chipBg}}
  </style>
  <div class="txt">${logo ? `<img class="logo" src="${logo}">` : ''}<h1>${esc(title)}</h1><p>${esc(tagline)}</p>
    <div class="tags">${tags.map((x) => `<span>${esc(x)}</span>`).join('')}</div></div>
  ${await phone(a, pw, `left:870px;top:150px;transform:rotate(-7deg);opacity:.97`)}
  ${await phone(c, pw, `left:1250px;top:150px;transform:rotate(7deg);opacity:.97`)}
  ${await phone(b, 350, `left:1050px;top:60px;z-index:2`)}`;
}

// Adımlar: başlık, alt başlık, numaralı 3-4 sütun ve alttan kırpılmış telefonlar
export async function stepsHtml(t, { heading, accent, sub, steps }) {
  const n = steps.length, pad = 70, gap = 44;
  const colW = (W - pad * 2 - gap * (n - 1)) / n;
  const pw = Math.min(330, colW);
  const cols = await Promise.all(steps.map(async (s, i) => `
    <div class="col" style="left:${pad + i * (colW + gap)}px;width:${colW}px">
      <div class="st"><span class="num">${i + 1}</span><h2>${esc(s.title)}</h2></div>
      <p>${esc(s.text)}</p>
      ${await phone(s, pw, `left:0;top:${s.textLines === 1 ? 128 : 150}px`)}
    </div>`));
  return `<!doctype html><meta charset="utf-8"><style>${BASE(t)}
    h1{position:absolute;left:${pad}px;top:66px;font-size:56px;letter-spacing:-1px;font-weight:${t.titleWeight || 800}}
    h1 em{font-style:normal;color:${t.accent}}
    .sub{position:absolute;left:${pad}px;top:142px;font-size:24px;color:${t.muted}}
    .col{position:absolute;top:200px;bottom:0}
    .st{display:flex;align-items:center;gap:12px}
    .num{flex:none;width:34px;height:34px;border-radius:9px;background:${t.accent};color:${t.accentInk || '#fff'};font:700 19px '${t.body}',sans-serif;display:grid;place-items:center}
    h2{font-size:28px;font-weight:${t.h2Weight || 700};letter-spacing:-.3px}
    .col p{font-size:19px;line-height:1.35;color:${t.muted};margin-top:12px;min-height:52px}
  </style>
  <h1>${esc(heading)}${accent ? ` <em>${esc(accent)}</em>` : ''}</h1><div class="sub">${esc(sub)}</div>
  ${cols.join('')}`;
}

// Tek masaüstü ekran görüntüsü, ince çerçeveli pencere içinde
export function wideHtml(t, { heading, accent, sub, file }) {
  return `<!doctype html><meta charset="utf-8"><style>${BASE(t)}
    h1{position:absolute;left:70px;top:56px;font-size:52px;letter-spacing:-1px;font-weight:${t.titleWeight || 800}}
    h1 em{font-style:normal;color:${t.accent}}
    .sub{position:absolute;left:70px;top:126px;font-size:23px;color:${t.muted}}
    .win{position:absolute;left:150px;right:150px;top:186px;border-radius:18px;overflow:hidden;box-shadow:0 30px 60px -24px rgba(0,0,0,.35);border:1px solid rgba(0,0,0,.12);background:#fff}
    .win .top{height:34px;background:#ecebe6;display:flex;gap:8px;align-items:center;padding-left:16px}
    .win .top i{width:12px;height:12px;border-radius:50%;background:#cfcbc2}
    .win img{display:block;width:100%}
  </style>
  <h1>${esc(heading)}${accent ? ` <em>${esc(accent)}</em>` : ''}</h1><div class="sub">${esc(sub)}</div>
  <div class="win"><div class="top"><i></i><i></i><i></i></div><img src="${dataUri(file, 'image/png')}"></div>`;
}

// HTML'i 2x ölçekte çizip PNG olarak kaydeder
export async function renderHtml(page, html, file) {
  const tmp = path.join(os.tmpdir(), `showcase-${process.pid}.html`);
  fs.writeFileSync(tmp, html);
  await page.viewport(W, H, 2, false);
  await page.goto('file:///' + tmp.replace(/\\/g, '/'), 300);
  await page.eval('document.fonts.ready.then(() => true)');
  await sleep(300);
  await page.screenshot(file);
  fs.rmSync(tmp, { force: true });
  console.log('çizildi:', file);
}

// Boyutlandırıp WebP yazar; limit aşılırsa kaliteyi 4'er puan düşürür (ders-asistani-images.mjs ile aynı)
export async function writeWebp(input, file, width, height, quality = 82) {
  let q = quality, buf;
  for (;;) {
    buf = await sharp(input).resize(width, height, { fit: 'fill' }).webp({ quality: q }).toBuffer();
    if (buf.length <= MAX_BYTES || q <= 40) break;
    q -= 4;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, buf);
  console.log(`${file}: ${width}x${height} q${q} ${(buf.length / 1024).toFixed(1)} KB`);
}
