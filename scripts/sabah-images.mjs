#!/usr/bin/env node
// Sabah uygulamasının tanıtım görsellerini üretir (ders-asistani/rota görselleriyle aynı düzen ve boyutlar).
// 1) Ekranlar: Sabah'ın hazır web derlemesi (../Sabah/dist, salt okunur) 5193 ya da sonraki boş portta sunulur, başsız Edge'de
//    390x844 (2x) telefon boyutunda açılır. Ayarlar yalnızca örnek veridir (ad "Deniz", örnek yurt konumu);
//    saat sabit bir Pazartesi sabahına/akşamına alınır. Dış kaynaklar (hava, haber, döviz…) engellenir, uygulama
//    tarayıcıda kendi örnek verisini gösterir; yalnızca rota için İBB'nin açık ulaşım servislerine izin verilir.
//    Ham ekranlar assets-src/originals/projects/sabah/ekran/ altına yazılır.
// 2) Tanıtım görselleri: ekranlar telefon çerçevesine yerleştirilir (scripts/showcase.mjs), 1600x900 çizilir.
// 3) Yayın: kapak 1120x630 (public/assets/projects/sabah.webp), galeri 1600x900 WebP, her biri 200 KB altında.
// Kullanım: node scripts/sabah-images.mjs   (sonra: node scripts/thumbs.mjs)
//   --no-capture : ekranları yeniden çekmeden yalnızca görselleri yeniden üret
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { serveDir, launchEdge, sleep } from './edge-cdp.mjs';
import { fontFace, coverHtml, stepsHtml, renderHtml, writeWebp, W, H } from './showcase.mjs';

const APP = path.resolve('../Sabah');
const DIST = path.join(APP, 'dist');
const SRC = 'assets-src/originals/projects/sabah';
const SHOTS = path.join(SRC, 'ekran');
const OUT = 'public/assets/projects/sabah';
const COVER = 'public/assets/projects/sabah.webp';
const PORT = 5193;

// Örnek ayarlar (kişisel veri yok): yurt Topkapı-Ulubatlı yakınında, kampüs YTÜ Davutpaşa
const SETTINGS = {
  schema: 13, onboarded: true, name: 'Deniz',
  routine: { places: { dorm: { label: 'Yurt', minutes: 40, lat: 41.0247, lon: 28.9293 }, campus: { label: 'Kampüs', minutes: 0, lat: 41.0255, lon: 28.8894 } } },
};
const MORNING = '2026-12-07T07:25:00+03:00';
const EVENING = '2026-12-07T17:40:00+03:00';

// [dosya, saat, adres, turda aranacak kartın metni (yoksa ilk ekran)]
const CAPTURES = [
  ['ana-sayfa', MORNING, '#/', null],
  ['gunaydin', MORNING, '#/brief?mode=morning', null],
  ['hava', MORNING, '#/brief?mode=morning', 'Hava ·'],
  ['cikis', MORNING, '#/brief?mode=morning', 'Evden çıkış'],
  ['takvim', MORNING, '#/brief?mode=morning', 'Takvim ·'],
  ['aliskanlik', MORNING, '#/brief?mode=morning', 'iş seni bekliyor'],
  ['donus', EVENING, '#/brief?mode=evening', 'Dönüş ·'],
  ['yarin', EVENING, '#/brief?mode=evening', 'Alarm'],
  ['kapanis', EVENING, '#/brief?mode=evening', 'görüşürüz'],
  ['rutin', MORNING, '#/routine', null],
  ['yerler', MORNING, '#/places', null],
  ['kaynaklar', MORNING, '#/sources', null],
];

async function capture(page, port) {
  // İBB servisleri (*.gov.tr) dışındaki tüm dış adresler kapalı
  await page.send('Network.setBlockedURLs', { urls: ['https://*.com/*', 'https://*.org/*', 'https://*.net/*', 'https://*.io/*', 'https://*.istanbul/*', 'http://*.*/*'] });
  let id = null;
  for (const [name, at, route, find] of CAPTURES) {
    if (id) await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: id });
    ({ identifier: id } = await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
      const base = new Date(${JSON.stringify(at)}).getTime(), start = Date.now(), R = Date;
      class D extends R { constructor(...a) { a.length ? super(...a) : super(base + (R.now() - start)); } static now() { return base + (R.now() - start); } }
      globalThis.Date = D;
      localStorage.setItem('CapacitorStorage.sabah.settings.v1', ${JSON.stringify(JSON.stringify(SETTINGS))});
    })();` }));
    await page.viewport(390, 844, 2, true);
    await page.goto('about:blank', 100);
    await page.goto(`http://localhost:${port}/${route}`, 4500);
    // Tur kartları dikey kayar: ekranın ortasındaki kart aranan metni içerene dek aşağı geç
    const here = () => page.eval(`(document.elementFromPoint(195, 560)?.closest('section.reel')?.innerText || '')
      .toLocaleUpperCase('tr').includes(${JSON.stringify(String(find).toLocaleUpperCase('tr'))})`);
    for (let i = 0; find && !(await here()); i++) {
      if (i > 20) throw new Error('Turda bulunamadı: ' + find);
      await page.key('ArrowDown', 'ArrowDown', 40); await sleep(1300);
    }
    await sleep(600);
    await page.screenshot(path.join(SHOTS, name + '.png'));
    console.log('ekran:', name);
  }
}

const shot = (name, title, text) => ({ file: path.join(SHOTS, name + '.png'), title, text });

async function compose(page) {
  const A = path.join(DIST, 'assets');
  const font = (re) => path.join(A, fs.readdirSync(A).find((f) => re.test(f)));
  const theme = {
    bg: '#fff6e5', ink: '#1b1712', muted: '#5f564a', accent: '#f0892e', accentInk: '#1b1712',
    display: 'Bricolage', body: 'Figtree', titleWeight: 800,
    chipBg: '#ffffff', chipInk: '#1b1712', chipLine: '#1b1712', coverBg: '#ffd23f', coverMuted: '#3b3326',
    css: fontFace('Bricolage', font(/^bricolage-grotesque-latin-opsz/)) + fontFace('Bricolage', font(/^bricolage-grotesque-latin-ext-opsz/))
      + fontFace('Figtree', font(/^figtree-latin-wght/)) + fontFace('Figtree', font(/^figtree-latin-ext-wght/)),
  };
  // Logo: ana sayfadaki "Gün" maskotu, sarı yuvarlak kare üzerinde
  const sun = await sharp(path.join(SHOTS, 'ana-sayfa.png')).extract({ left: 200, top: 50, width: 380, height: 330 }).png().toBuffer();
  const logo = 'data:image/png;base64,' + (await sharp({ create: { width: 400, height: 400, channels: 4, background: '#fff6c9' } })
    .composite([{ input: sun, left: 10, top: 35 }]).png().toBuffer()).toString('base64');

  const pages = {
    kapak: await coverHtml({ ...theme, css: theme.css + '.logo{border-radius:26px;border:3px solid #1b1712;box-shadow:0 5px 0 #1b1712}' }, {
      title: 'Sabah',
      tagline: 'Uyandıran, okula zamanında yola çıkaran ve günü tek bir turda özetleyen Android uygulaması.',
      tags: ['Capacitor', 'React', 'TypeScript', 'Kotlin', 'Tailwind CSS'],
      shots: [shot('ana-sayfa'), shot('cikis'), shot('gunaydin')],
      logo,
    }),
    sabah: await stepsHtml(theme, {
      heading: 'Uyanınca,', accent: 'tek bir tur',
      sub: 'Uyandığın anlaşılınca tam ekran bir sabah turu açılır; kaydırarak geçilir.',
      steps: [
        shot('gunaydin', 'Günaydın', 'Ne zaman kalktığın ve rutinine göre durumun.'),
        shot('hava', 'Hava', 'Saatlik yağış ve havaya göre kıyafet önerisi.'),
        shot('cikis', 'Evden çıkış', 'Metro tarifelerine göre rota ve çıkış saati.'),
        shot('takvim', 'Takvim', 'Günün dersleri ve etkinlikleri, türlerine göre.'),
      ],
    }),
    aksam: await stepsHtml(theme, {
      heading: 'Gün boyu', accent: 'yanında',
      sub: 'Öğle ve akşam turları dönüş yolunu ve ertesi günü hazırlar.',
      steps: [
        shot('donus', 'Dönüş', 'Okul çıkışında yurda ya da eve dönüş rotası.'),
        shot('aliskanlik', 'Alışkanlıklar', 'Rota uygulamasındaki alışkanlıklar ve görevler.'),
        shot('yarin', 'Yarın', 'Ertesi günün alarmı, yatma saati ve ilk işi.'),
        shot('kapanis', 'Günün özeti', 'Akşam turunun sonunda kısa bir kapanış.'),
      ],
    }),
    ayarlar: await stepsHtml(theme, {
      heading: 'Rutin ve', accent: 'tercihler',
      sub: 'Hesap ve sunucu yok; ayarlar telefonda tutulur.',
      steps: [
        shot('ana-sayfa', 'Bugün', 'Sıradaki alarm, son 7 gün ve günün planı.'),
        shot('rutin', 'Rutin', 'Haftanın her günü için ayrı uyanma saati.'),
        shot('yerler', 'Yerlerim', 'Kayıtlı yerler ve rota tercihi.'),
        shot('kaynaklar', 'Kaynaklar', 'Turda hangi kartların görüneceği ve sırası.'),
      ],
    }),
  };
  for (const [name, html] of Object.entries(pages)) await renderHtml(page, html, path.join(SRC, name + '.png'));
}

fs.mkdirSync(SHOTS, { recursive: true });
const server = await serveDir(DIST, PORT);
const { page, close } = await launchEdge(9333);
try {
  if (!process.argv.includes('--no-capture')) await capture(page, server.port);
  await page.send('Network.setBlockedURLs', { urls: [] });
  await compose(page);
} finally { await close(); server.close(); }

await writeWebp(path.join(SRC, 'kapak.png'), COVER, 1120, 630);
for (const n of ['kapak', 'sabah', 'aksam', 'ayarlar']) await writeWebp(path.join(SRC, n + '.png'), path.join(OUT, n + '.webp'), W, H);
