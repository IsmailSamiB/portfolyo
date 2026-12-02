// Ziyaretçinin yerel saati, mevsimi ve günün havası. Phaser'a bağımlı değildir (klasik görünüm de kullanır).
// ?time=day|evening|night ile gün dilimi denenebilir. Yalnızca geliştirmede (vite dev):
//   ?saat=22 (ondalık da olur: 19.5) · ?mevsim=kis|ilkbahar|yaz|sonbahar · ?hava=kar|yagmur|yaprak|acik

const DEV = Boolean(import.meta.env && import.meta.env.DEV);
const SEASONS = ['kis', 'ilkbahar', 'yaz', 'sonbahar'];
const WEATHERS = ['kar', 'yagmur', 'yaprak', 'acik'];

function param(name) {
  try {
    return new URLSearchParams(window.location.search).get(name);
  } catch {
    return null;
  }
}

function devHour() {
  if (!DEV) return null;
  const raw = param('saat');
  if (raw == null || raw === '') return null;
  const h = Number(raw);
  return Number.isFinite(h) ? ((h % 24) + 24) % 24 : null;
}

// Günün saati, ondalıklı (14.5 = 14:30)
export function localHour(now = new Date()) {
  const forced = devHour();
  if (forced != null) return forced;
  return now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
}

export function dayPhase() {
  const forced = param('time');
  if (['day', 'evening', 'night'].includes(forced)) return forced;
  const h = localHour();
  if (h >= 20 || h < 6) return 'night';
  if (h >= 17) return 'evening';
  return 'day';
}

// Kuzey yarıküre: Aralık–Şubat kış, Mart–Mayıs ilkbahar, Haziran–Ağustos yaz, Eylül–Kasım sonbahar
export function season(now = new Date()) {
  if (DEV) {
    const forced = param('mevsim');
    if (SEASONS.includes(forced)) return forced;
  }
  return SEASONS[Math.floor(((now.getMonth() + 1) % 12) / 3)];
}

// Tarihten tohumlanan sayı: aynı gün hep aynı sonuç (ziyaret boyunca hava değişmez)
function daySeed(now) {
  let h = 2166136261;
  const s = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

// { kind: 'kar' | 'yagmur' | 'yaprak' | 'acik', amount: 0..1, seed: 0..1 }
export function weather(now = new Date()) {
  const seed = daySeed(now);
  const s = season(now);
  const forced = DEV ? param('hava') : null;
  const amount = 0.4 + 0.6 * ((seed * 7.31) % 1); // hafif .. yoğun
  if (WEATHERS.includes(forced)) return { kind: forced, amount, seed };
  // geliştirmede mevsim zorlanınca o mevsimin karakteristik havası gösterilir
  const devSeason = DEV && SEASONS.includes(param('mevsim'));
  if (s === 'kis') return { kind: 'kar', amount, seed };
  if (s === 'ilkbahar') return { kind: devSeason || seed < 0.45 ? 'yagmur' : 'acik', amount, seed };
  if (s === 'sonbahar') return { kind: seed < 0.8 || devSeason ? 'yaprak' : 'acik', amount, seed };
  return { kind: 'acik', amount, seed };
}
