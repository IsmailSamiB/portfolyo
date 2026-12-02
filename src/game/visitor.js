// Tarayıcıya özel küçük ziyaret kaydı: ilk ziyaret, son ziyaret, ziyaret sayısı.
// Ad, e-posta gibi hiçbir kişisel bilgi tutulmaz; kayıt yalnızca bu tarayıcıda kalır.
// Depolama kapalıysa her şey sessizce "ilk ziyaret" gibi davranır.
import { SECRETS } from '../bridge.js';

const KEY = 'portfolio:visits';
const KEY_SECRETS = 'portfolio:secrets'; // hud.js ile aynı anahtar
const SESSION_GAP = 30 * 60 * 1000; // bu süreden kısa aralıkla yeniden yükleme aynı ziyaret sayılır

let info = null;

function storedSecrets() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY_SECRETS) || '[]');
    return Array.isArray(raw) ? new Set(raw.filter((id) => SECRETS.includes(id))).size : 0;
  } catch {
    return 0;
  }
}

function readRecord() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!raw || typeof raw !== 'object') return null;
    const { first, last, count, secrets } = raw;
    if (!Number.isFinite(first) || !Number.isFinite(last) || !Number.isInteger(count) || count < 1) return null;
    return { first, last, count, secrets: Number.isInteger(secrets) && secrets >= 0 ? secrets : 0 };
  } catch {
    return null;
  }
}

// Sayfa yüklemesi başına bir kez hesaplanır ve kaydedilir.
// returning: daha önce (başka bir oturumda) gelmiş mi · prevSecrets: bu ziyaret başladığında bulunmuş sır sayısı
// prevVisits: bu ziyaretten önceki ziyaret sayısı
export function visitInfo() {
  if (info) return info;
  const now = Date.now();
  const prev = readRecord();
  let rec;
  if (!prev) {
    rec = { first: now, last: now, count: 1, secrets: storedSecrets() };
  } else if (now - prev.last > SESSION_GAP) {
    // yeni ziyaret: o ana kadar bulunan sırlar "geçen sefer" sayısı olur
    rec = { first: prev.first, last: now, count: prev.count + 1, secrets: storedSecrets() };
  } else {
    // aynı ziyaret içinde yenileme: sayılar değişmez
    rec = { first: prev.first, last: now, count: prev.count, secrets: prev.secrets };
  }
  let saved = false;
  try {
    localStorage.setItem(KEY, JSON.stringify(rec));
    saved = true;
  } catch {
    // depolama yok: ziyaret bu sayfa için ilk ziyaret sayılır
  }
  const returning = saved && rec.count > 1;
  info = {
    first: rec.first,
    last: prev ? prev.last : now,
    count: rec.count,
    returning,
    prevVisits: rec.count - 1,
    prevSecrets: Math.min(rec.secrets, SECRETS.length),
    totalSecrets: SECRETS.length,
  };
  return info;
}
