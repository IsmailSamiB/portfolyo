// Saksı çiçeklerinin büyümesi: sulama hatırlanır; farklı günlerde sulandıkça çiçekler 4 evreden geçer
// (0: resimdeki hâli · 1: filiz · 2: yeni yapraklar · 3: çiçek açmış). Evre bu tarayıcıda saklanır.
// Oda tek parça bir resim olduğu için büyüme, saksıların tepesine konan küçük pixel art katmanlarla çizilir.

const KEY = 'portfolio:plant';
export const PLANT_MAX = 3;

// Katmanların alt-orta noktası (oyun pikseli; yaprakların tepesinin biraz altı) ve derinliği (saksı tabanı)
const SPOTS = [
  { x: 219, y: 33, depth: 49.5 }, // kitaplığın yanındaki fikus
  { x: 15, y: 126, depth: 138.5 }, // sol alt saksı
  { x: 298, y: 127, depth: 138.5 }, // sağ alt saksı
];

const TEX_W = 24;
const TEX_H = 24;
const TEX_SCALE = 0.5; // 1 doku pikseli = yarım oyun pikseli: resimdeki çizim inceliğine yakın, tam sayı oranlı

const COLORS = {
  o: '#1e3b1f', // dış çizgi
  d: '#2e6b2c',
  m: '#4c9a3a',
  l: '#86c751',
  h: '#c2e57e',
  s: '#3a6e2a', // sap
  p: '#f08fb0', // taç yaprak
  q: '#c95f86',
  c: '#ffd65a', // çiçek göbeği
};

const LEAF_R = ['..oooo.', '.ommlho', 'odmmlo.', '.ooo...'];
const LEAF_L = LEAF_R.map((row) => [...row].reverse().join(''));
const BIG_R = ['....ooo.', '..oomlho', '.ommmlo.', 'odmmmo..', '.ooo....'];
const BIG_L = BIG_R.map((row) => [...row].reverse().join(''));
const LEAF_UP = ['.oo.', 'olho', 'omlo', 'odmo', '.oo.'];
const FLOWER = ['.ppp.', 'ppcpp', 'pcccp', 'qpcpq', '.qqq.'];

// Evre başına çizim: sap (x, üst y) ve [desen, sol, üst] listesi. Taban satırı 23; alttaki ~6 satır mevcut
// yaprakların üstüne biner, yeni yapraklar tepeye toplu bir taç gibi eklenir (ince uzun bir sap kalmasın).
const STAGES = [
  null,
  { stem: [12, 17], parts: [[LEAF_R, 13, 15], [LEAF_UP, 11, 13]] },
  { stem: [12, 13], parts: [[BIG_L, 4, 15], [BIG_R, 13, 13], [LEAF_L, 6, 12], [LEAF_UP, 11, 9]] },
  { stem: [12, 9], parts: [[BIG_L, 4, 15], [BIG_R, 13, 13], [LEAF_L, 6, 11], [LEAF_R, 13, 9], [FLOWER, 10, 5]] },
];

function todayKey(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!raw || typeof raw !== 'object') return { stage: 0, day: '' };
    const stage = Number.isInteger(raw.stage) ? Math.min(Math.max(raw.stage, 0), PLANT_MAX) : 0;
    const day = typeof raw.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.day) ? raw.day : '';
    return { stage, day };
  } catch {
    return { stage: 0, day: '' };
  }
}

function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // depolama yok: büyüme yalnızca bu sayfada görünür
  }
}

let state = null;
function current() {
  if (!state) state = load();
  return state;
}

// Son sulamadan bu yana gün değişti ve çiçekler daha büyüyebilir mi? (karşılamada küçük bir hatırlatma için)
export function plantsThirsty() {
  const s = current();
  return Boolean(s.day) && s.day !== todayKey() && s.stage < PLANT_MAX;
}

// Kısa etiketler (eşyanın üstünde) ve büyüme anında bir kez çıkan satır
const TEXT = {
  grew: { tr: 'Çiçekler biraz büyüdü!', en: 'The plants grew a little!' },
  bloom: { tr: 'Çiçek açtı!', en: 'It bloomed!' },
  happy: { tr: 'Çiçekler bakımlı ve mutlu', en: 'The plants look happy' },
  grewLine: {
    tr: 'Bak, yeni yapraklar çıkmış! Gelip sulaman iyi geliyor.',
    en: 'Look, new leaves! Your visits are doing them good.',
  },
  bloomLine: {
    tr: 'Çiçek açtı! Bunu senin sayende gördüm.',
    en: 'It bloomed! I have you to thank for that.',
  },
};

function drawStage(scene, stage) {
  const key = `plantGrow${stage}`;
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, TEX_W, TEX_H);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  const dot = (ch, x, y) => {
    const color = COLORS[ch];
    if (!color) return;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  };
  const def = STAGES[stage];
  const [sx, top] = def.stem;
  for (let y = top; y < TEX_H; y++) dot('s', sx, y);
  for (const [rows, left, up] of def.parts) {
    rows.forEach((row, r) => [...row].forEach((ch, c) => dot(ch, left + c, up + r)));
  }
  tex.refresh();
  return key;
}

function paint(scene, pop) {
  const growth = scene.plantGrowth;
  const { stage } = current();
  growth.sprites.forEach((sprite) => {
    if (!stage) {
      sprite.setVisible(false);
      return;
    }
    sprite.setTexture(drawStage(scene, stage)).setVisible(true);
    if (!pop) return;
    // Kısa "filizlenme": dikeyde basamaklı uzama (pixel görünüm bozulmasın diye yumuşak geçiş yok)
    scene.tweens.add({
      targets: sprite,
      scaleY: { from: TEX_SCALE * 0.5, to: TEX_SCALE },
      duration: 360,
      ease: 'Stepped',
      easeParams: [3],
    });
  });
}

// Sahne kurulurken bir kez: kayıtlı evreye göre katmanları çizer.
export function createPlantGrowth(scene) {
  if (scene.plantGrowth) return;
  const sprites = SPOTS.map((spot) =>
    scene.add.image(spot.x, spot.y, '__DEFAULT').setOrigin(0.5, 1).setScale(TEX_SCALE).setDepth(spot.depth).setVisible(false),
  );
  scene.plantGrowth = { sprites };
  scene.events.once('shutdown', () => {
    scene.plantGrowth = null;
  });
  paint(scene, false);
}

// Sulama: günde bir kez büyüme evresi ilerler (ilk sulama yalnızca hatırlanır).
// { label, line } döner: label kısa etiket (yoksa sahne kendi "Çiçek sulandı" etiketini gösterir), line büyüme satırı.
export function waterPlants(scene) {
  if (!scene.plantGrowth) createPlantGrowth(scene);
  const s = current();
  const today = todayKey();
  if (s.day === today) return { label: null, line: null };
  const firstEver = !s.day;
  s.day = today;
  if (firstEver) {
    save(s);
    return { label: null, line: null };
  }
  if (s.stage >= PLANT_MAX) {
    save(s);
    return { label: TEXT.happy, line: null };
  }
  s.stage += 1;
  save(s);
  paint(scene, true);
  const bloom = s.stage >= PLANT_MAX;
  return { label: bloom ? TEXT.bloom : TEXT.grew, line: bloom ? TEXT.bloomLine : TEXT.grewLine };
}
