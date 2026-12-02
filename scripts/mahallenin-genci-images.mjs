#!/usr/bin/env node
// Mahallenin Genci prototipinin tanıtım görsellerini üretir (ders-asistani/rota görselleriyle aynı düzen ve boyutlar).
// 1) Ekranlar: prototipin hazır web derlemesi (../../Hackathon/mahallenin-genci/dist, salt okunur) 5195 ya da
//    sonraki boş portta sunulur, başsız Edge'de açılır. Veriler uygulamanın kendi temsili örnek verisidir. Ortak demo odasına
//    (Firebase) ve ses modeline giden istekler engellenir; yalnızca OpenStreetMap harita karolarına izin verilir.
//    - Tek rol ekranları 390x844 (2x) telefon boyutunda çekilir.
//    - Akış ekranları uygulamanın /demo sahnesinden alınır: sahne adım adım ilerletilir, o adımda öne çıkan
//      telefonun iframe'i 3x ölçekte kırpılır. Sahnenin kendisi de bir galeri görseli olur.
//    Ham ekranlar assets-src/originals/projects/mahallenin-genci/ekran/ altına yazılır.
// 2) Tanıtım görselleri: ekranlar telefon çerçevesine yerleştirilir (scripts/showcase.mjs), 1600x900 çizilir.
// 3) Yayın: kapak 1120x630, galeri 1600x900 WebP, her biri 200 KB altında.
// Kullanım: node scripts/mahallenin-genci-images.mjs   (sonra: node scripts/thumbs.mjs)
//   --no-capture : ekranları yeniden çekmeden yalnızca görselleri yeniden üret
import fs from 'node:fs';
import path from 'node:path';
import { serveDir, launchEdge, sleep } from './edge-cdp.mjs';
import { fontFace, coverHtml, stepsHtml, wideHtml, renderHtml, writeWebp, W, H } from './showcase.mjs';

const APP = path.resolve('../../Hackathon/mahallenin-genci');
const DIST = path.join(APP, 'dist');
const SRC = 'assets-src/originals/projects/mahallenin-genci';
const SHOTS = path.join(SRC, 'ekran');
const OUT = 'public/assets/projects/mahallenin-genci';
const COVER = 'public/assets/projects/mahallenin-genci.webp';
const PORT = 5195;
let URL0 = ''; // sunucu açılınca dolar

// Tek rol ekranları: [dosya, adres]
const SINGLE = [
  ['acilis', '#/'], ['yasli', '#/yasli'], ['genc-dogrulama', '#/genc'], ['genc-profil', '#/genc/profil'],
  ['havuz', '#/havuz'], ['esnaf', '#/esnaf'],
];
// Demo sahnesinden: [dosya, adım (sağ ok sayısı), telefon: 0 yaşlı, 1 genç, 2 aile, bekleme ms]
// Teslim adımı birkaç saniye sonra kendiliğinden kapandığı için kısa beklenir.
const DEMO = [
  ['d-genc-gorevler', 2, 1], ['d-genc-tur', 4, 1], ['d-yasli-kapi', 5, 0], ['d-aile-harita', 6, 2],
  ['d-genc-teslim', 7, 1, 900], ['d-aile-fis', 8, 2], ['d-genc-kazanc', 10, 1],
];
const DEMO_WIDE = 5;

async function capture(page) {
  await page.send('Network.setBlockedURLs', { urls: ['*googleapis.com*', '*firebaseio.com*', '*firebaseapp.com*', '*gstatic.com*', '*huggingface*', '*jsdelivr*'] });
  for (const [name, route] of SINGLE) {
    await page.viewport(390, 844, 2, true);
    await page.goto(URL0 + route, 3500);
    await page.screenshot(path.join(SHOTS, name + '.png'));
    console.log('ekran:', name);
  }
  // Demo: sahne bir kez baştan açılır ve adım adım ilerletilir; aynı hikâyede kalsın diye (kapı kodu vb.)
  // tüm çekimler tek geçişte alınır. Çekim olan adımda yalnızca o adımın `settle` süresi kadar beklenir.
  await page.viewport(W, H, 3, false);
  await page.goto(URL0 + '#/demo', 3500);
  await page.key('Home', 'Home', 36); await sleep(1200);
  const last = Math.max(DEMO_WIDE, ...DEMO.map((d) => d[1]));
  for (let step = 1; step <= last; step++) {
    await page.key('ArrowRight', 'ArrowRight', 39);
    const here = DEMO.filter((d) => d[1] === step);
    await sleep(here.length || step === DEMO_WIDE ? (here[0]?.[3] ?? 2500) : 1800);
    for (const [name, , phoneIdx] of here) {
      // Telefonlar adım geçişinde büyüyüp küçülür: konum iki ölçümde aynı kalana dek bekle
      const rect = () => page.eval(`(() => { const r = document.querySelectorAll('iframe')[${phoneIdx}].getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`);
      let r = await rect();
      for (let i = 0; i < 20; i++) { await sleep(400); const n = await rect(); if (JSON.stringify(n) === JSON.stringify(r)) break; r = n; }
      // Öne çıkan telefonun yeşil halkası iframe kenarına biner: her kenardan 7 px içeriden kırp
      const k = 7;
      await page.screenshot(path.join(SHOTS, name + '.png'), { x: r.x + k, y: r.y + k, width: r.width - 2 * k, height: r.height - 2 * k });
      console.log('demo:', name);
    }
    if (step === DEMO_WIDE) { await page.screenshot(path.join(SHOTS, 'demo.png')); console.log('demo: sahne'); }
  }
}

const shot = (name, title, text) => ({ file: path.join(SHOTS, name + '.png'), title, text });

async function compose(page) {
  const A = path.join(DIST, 'assets');
  const font = (re) => path.join(A, fs.readdirSync(A).find((f) => re.test(f)));
  const theme = {
    bg: '#f6f5f1', ink: '#1b1d22', muted: '#595750', accent: '#1f7a4d',
    display: 'Lora', body: 'Archivo', titleWeight: 600, h2Weight: 600,
    coverBg: '#1f7a4d', titleInk: '#ffffff', coverMuted: '#e2f1e7',
    chipBg: 'rgba(255,255,255,.12)', chipInk: '#ffffff', chipLine: 'rgba(255,255,255,.4)',
    css: fontFace('Lora', font(/^lora-latin-wght/)) + fontFace('Lora', font(/^lora-latin-ext-wght/))
      + fontFace('Archivo', font(/^archivo-latin-wght/)) + fontFace('Archivo', font(/^archivo-latin-ext-wght/)),
  };
  const logo = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(DIST, 'favicon.svg')).toString('base64');

  const pages = {
    kapak: await coverHtml({ ...theme, css: theme.css + '.logo{border-radius:28px;box-shadow:0 0 0 3px rgba(255,255,255,.5)}' }, {
      title: 'Mahallenin Genci',
      tagline: 'Yalnız yaşayan büyüklerin günlük dış işlerini aynı mahalledeki doğrulanmış üniversitelilerle buluşturan prototip.',
      tags: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Zustand', 'Leaflet', 'Firebase'],
      shots: [shot('yasli'), shot('d-genc-tur'), shot('d-aile-harita')],
      logo,
    }),
    akis: await stepsHtml(theme, {
      heading: 'İstekten kapıya,', accent: 'tek akış',
      sub: 'Yaşlı, mahalle genci ve uzaktaki aile aynı talebi kendi ekranından izler.',
      steps: [
        shot('yasli', 'Sesle istek', 'Büyük düğmeler; konuşarak ya da tek dokunuşla.'),
        shot('d-genc-tur', 'Mahalle turu', 'Yakındaki işler tek yürüyüş turunda birleşir.'),
        shot('d-yasli-kapi', 'Kapıda kim var?', 'Gencin yüzü ve kapıda sorulacak kod.'),
        shot('d-genc-teslim', 'Teslim', 'Teslimde açık adres ve reçete silinir.'),
      ],
    }),
    aile: await stepsHtml(theme, {
      heading: 'Aile ve', accent: 'mahalle',
      sub: 'Uzaktaki aile süreci canlı izler; genç ve mahalle esnafı da kazanır.',
      steps: [
        shot('d-aile-harita', 'Canlı takip', 'Aile, gencin rotasını haritada görür.'),
        shot('d-aile-fis', 'Fiş', 'Ödeme sanal kartla, fiş ailenin ekranında.'),
        shot('d-genc-kazanc', 'Gencin kazancı', 'Tamamlanan görevler ve aylık kazanç.'),
        shot('esnaf', 'Destekçi esnaf', 'Gençlere ödül veren mahalle esnafı.'),
      ],
    }),
    guven: await stepsHtml(theme, {
      heading: 'Güven', accent: 'adım adım',
      sub: 'Genç kaydı doğrulama adımlarıyla başlar; güven seviyeleri zamanla artar.',
      steps: [
        shot('acilis', 'Rol seçimi', 'Yaşlı, uzaktaki aile ya da mahalle genci.'),
        shot('genc-dogrulama', 'Doğrulama', 'Kimlik, selfie, yerleşim yeri ve adli sicil.'),
        shot('genc-profil', 'Güven seviyesi', 'Kapı Komşusu, Mahalle Eli, Evin Torunu.'),
        shot('havuz', 'Hediye görev', 'Bir büyüğün görevini başkası üstlenir.'),
      ],
    }),
    demo: wideHtml(theme, {
      heading: 'Üç ekran,', accent: 'tek mahalle',
      sub: 'Demo sahnesi üç rolü yan yana, adım adım gösterir.',
      file: path.join(SHOTS, 'demo.png'),
    }),
  };
  for (const [name, html] of Object.entries(pages)) await renderHtml(page, html, path.join(SRC, name + '.png'));
}

fs.mkdirSync(SHOTS, { recursive: true });
// Ses modeli için gereken başlıklar (uygulamanın vite.config.ts ayarıyla aynı)
const server = await serveDir(DIST, PORT, { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'credentialless' });
URL0 = `http://localhost:${server.port}/`;
const { page, close } = await launchEdge(9334);
try {
  if (!process.argv.includes('--no-capture')) await capture(page);
  await page.send('Network.setBlockedURLs', { urls: [] });
  await compose(page);
} finally { await close(); server.close(); }

await writeWebp(path.join(SRC, 'kapak.png'), COVER, 1120, 630);
for (const n of ['kapak', 'akis', 'aile', 'guven', 'demo']) await writeWebp(path.join(SRC, n + '.png'), path.join(OUT, n + '.webp'), W, H);
