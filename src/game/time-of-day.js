// Odanın gün saati ve mevsimi: ziyaretçinin yerel saatine göre oda renklenir, pencerede uygun gökyüzü görünür,
// gece lambalar ve süs ışıkları parlar; mevsime göre pencerenin dışında kar, yağmur ya da yaprak olur.
// RoomScene yalnızca createTimeOfDay(scene) ve controller.update(time, delta) çağırır.
// Saat/mevsim/hava hesabı Phaser'sız olarak src/phase.js'te (geliştirmede ?saat= ?mevsim= ?hava=).

import Phaser from 'phaser';
import { ROOM_W, ROOM_H } from './room.js';
import { localHour, dayPhase, season, weather } from '../phase.js';
import { reducedMotion } from '../ui/dom.js';
import { rain as rainSound } from '../audio.js';
import { BEAM_CROP, beamlessPatch } from './sunbeam.js';

const ADD = Phaser.BlendModes.ADD;
const MULTIPLY = Phaser.BlendModes.MULTIPLY;

// Pencere camı, oyun pikseli cinsinden (room.webp'ten ölçüldü: cam 777..916 × 67..156 px, kayıt 1838×856).
// Orta dikme ve yatay kayıt camı dörde böler.
const GLASS = { x0: 131.9, x1: 155.66, y0: 11.27, y1: 26.41, mx0: 142.59, mx1: 144.63, by0: 18.34, by1: 19.85 };
// Kaplama resminin kapsadığı alan (camın biraz dışına taşar; çerçeve pikselleri olduğu gibi kopyalanır)
const CROP = { x: 129, y: 9, w: 30, h: 20 };
// Parçacıkların dolaştığı tamsayı ızgara
const GX = 131;
const GY = 11;
const GW = 26;
const GH = 17;

// Oda renklendirmesi (MULTIPLY, tam opak): renk, kanal başına çarpan (beyaz = değişmez). [saat, renk]
const TINT = [
  [0, 0x6670b0],
  [5, 0x6670b0],
  [6.5, 0xd8b4c4],
  [8, 0xfff2e2],
  [10, 0xffffff],
  [16, 0xffffff],
  [18, 0xffc890],
  [19.5, 0xa680b4],
  [21, 0x6670b0],
  [24, 0x6670b0],
];
// Karanlık (lambaların gücü): 0 gündüz .. 1 gece
const DARK = [
  [0, 1],
  [5, 1],
  [7, 0],
  [17, 0],
  [19, 0.6],
  [21, 1],
  [24, 1],
];
// Gökyüzü katmanları: gün batımı/şafak ve gece
const DUSK = [
  [0, 0],
  [4.5, 0],
  [6, 0.75],
  [8, 0],
  [16.5, 0],
  [18.5, 1],
  [19.6, 1],
  [21, 0],
  [24, 0],
];
const NIGHT = [
  [0, 1],
  [4.5, 1],
  [6.2, 0],
  [19, 0],
  [21, 1],
  [24, 1],
];

function curve(keys, h) {
  for (let i = 1; i < keys.length; i++) {
    if (h <= keys[i][0]) {
      const a = keys[i - 1];
      const t = (h - a[0]) / (keys[i][0] - a[0] || 1);
      return a[1] + (keys[i][1] - a[1]) * t;
    }
  }
  return keys[keys.length - 1][1];
}

function mixColor(a, b, t) {
  const r = ((a >> 16) & 255) + ((((b >> 16) & 255) - ((a >> 16) & 255)) * t);
  const g = ((a >> 8) & 255) + ((((b >> 8) & 255) - ((a >> 8) & 255)) * t);
  const bl = (a & 255) + (((b & 255) - (a & 255)) * t);
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
}

function tintAt(h) {
  for (let i = 1; i < TINT.length; i++) {
    if (h <= TINT[i][0]) {
      const a = TINT[i - 1];
      const t = (h - a[0]) / (TINT[i][0] - a[0] || 1);
      return mixColor(a[1], TINT[i][1], t);
    }
  }
  return TINT[0][1];
}

// İki çarpan rengin çarpımı
function mulColor(a, b) {
  const r = (((a >> 16) & 255) * ((b >> 16) & 255)) / 255;
  const g = (((a >> 8) & 255) * ((b >> 8) & 255)) / 255;
  const bl = ((a & 255) * (b & 255)) / 255;
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
}

function inGlass(x, y) {
  if (x < GLASS.x0 || x >= GLASS.x1 || y < GLASS.y0 || y >= GLASS.y1) return false;
  if (x >= GLASS.mx0 && x < GLASS.mx1) return false;
  if (y >= GLASS.by0 && y < GLASS.by1) return false;
  return true;
}

function rng(seed) {
  let s = Math.floor(seed * 4294967296) >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hex = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];

// ---------- dokular ----------

function canvasTex(scene, key, w, h) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  return { tex, ctx };
}

// 4×4 Bayer eşikleri (sıralı titreşim)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// Kademeli (bulanık olmayan) ışık havuzu: küçük adımlı iç içe halkalar, en dışta yoğunluğu dışa
// doğru azalan seyrek titreşim (dama deseni gibi ağır durmasın)
function poolTexture(scene, key, rx, ry) {
  const w = rx * 2 + 1;
  const h = ry * 2 + 1;
  const { tex, ctx } = canvasTex(scene, key, w, h);
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (x - rx) / (rx + 0.5);
      const dy = (y - ry) / (ry + 0.5);
      const d = Math.sqrt(dx * dx + dy * dy);
      let a = 0;
      if (d < 0.3) a = 0.6;
      else if (d < 0.48) a = 0.47;
      else if (d < 0.64) a = 0.35;
      else if (d < 0.77) a = 0.25;
      else if (d < 0.87) a = 0.16;
      else if (d < 1) a = BAYER[(y & 3) * 4 + (x & 3)] / 16 < ((1 - d) / 0.13) * 0.75 ? 0.1 : 0;
      const i = (y * w + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = Math.round(a * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  tex.refresh();
}

function buildBasics(scene) {
  let t = canvasTex(scene, 'tod-px', 1, 1);
  t.ctx.fillStyle = '#fff';
  t.ctx.fillRect(0, 0, 1, 1);
  t.tex.refresh();
  // süs ampulü: artı biçimli 3×3
  t = canvasTex(scene, 'tod-bulb', 3, 3);
  t.ctx.fillStyle = 'rgba(255,255,255,0.55)';
  t.ctx.fillRect(1, 0, 1, 3);
  t.ctx.fillRect(0, 1, 3, 1);
  t.ctx.fillStyle = '#fff';
  t.ctx.fillRect(1, 1, 1, 1);
  t.tex.refresh();
  // dolunay: köşeleri kırık 4×4, iki gölge pikseli
  t = canvasTex(scene, 'tod-moon', 4, 4);
  t.ctx.fillStyle = '#fff6d0';
  t.ctx.fillRect(1, 0, 2, 4);
  t.ctx.fillRect(0, 1, 4, 2);
  t.ctx.fillStyle = '#d8cc98';
  t.ctx.fillRect(2, 1, 1, 1);
  t.ctx.fillRect(1, 2, 1, 1);
  t.tex.refresh();
}

// Pencere kaplamaları: oda resminin pencere bölgesi kaynak çözünürlükte kopyalanır, yalnızca camdaki
// gökyüzü ve ağaç pikselleri yeniden boyanır. Oda resmiyle aynı ölçekte çizildiği için birebir oturur.
function buildWindow(scene, kind, s) {
  const src = scene.textures.get('room').getSourceImage();
  const W = src.naturalWidth || src.width;
  const H = src.naturalHeight || src.height;
  const kx = W / ROOM_W;
  const ky = H / ROOM_H;
  const sx = Math.floor(CROP.x * kx);
  const sy = Math.floor(CROP.y * ky);
  const sw = Math.ceil((CROP.x + CROP.w) * kx) - sx;
  const sh = Math.ceil((CROP.y + CROP.h) * ky) - sy;

  const tmp = document.createElement('canvas');
  tmp.width = sw;
  tmp.height = sh;
  const tctx = tmp.getContext('2d', { willReadFrequently: true });
  tctx.drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
  const base = tctx.getImageData(0, 0, sw, sh).data;

  // her kaynak pikseli için: 0 çerçeve/duvar · 1 gök · 2 bulut · 3 ağaç
  const cls = new Uint8Array(sw * sh);
  const lum = new Float32Array(sw * sh);
  // dünya hücresi başına gök oranı (yıldız/ay yerleşimi için)
  const skyCount = new Uint16Array(GW * GH);
  const cellCount = new Uint16Array(GW * GH);
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const p = y * sw + x;
      const wx = (sx + x + 0.5) / kx;
      const wy = (sy + y + 0.5) / ky;
      const r = base[p * 4];
      const g = base[p * 4 + 1];
      const b = base[p * 4 + 2];
      lum[p] = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
      if (!inGlass(wx, wy)) continue;
      const tree = g - b > 45 && g > r - 25;
      cls[p] = tree ? 3 : lum[p] > 0.86 && b > 170 ? 2 : 1;
      const cx = Math.floor(wx) - GX;
      const cy = Math.floor(wy) - GY;
      if (cx >= 0 && cx < GW && cy >= 0 && cy < GH) {
        cellCount[cy * GW + cx]++;
        if (cls[p] !== 3) skyCount[cy * GW + cx]++;
      }
    }
  }

  // t: camın üstünden altına 0..1, dünya satırına göre (bantlar piksel ızgarasına oturur)
  const band = (wy) => Math.min(1, Math.max(0, (Math.floor(wy) - 11) / 15));

  const palettes = {
    // gece renkleri odanın gece çarpanına (TINT) bölünmüş halde: renklendirmeden sonra koyu lacivert kalır
    night: (c, l, wx, wy) => {
      const t = band(wy);
      if (c === 3) return mixColor(0x0f1216, 0x23292a, l);
      if (c === 2) return 0x5f6d82;
      const steps = [0x1e2948, 0x324068, 0x465f8b];
      return steps[Math.min(2, Math.floor(t * 3))];
    },
    dusk: (c, l, wx, wy) => {
      const t = band(wy);
      if (c === 3) return mixColor(0x2e1e2a, 0x5a3a3a, l);
      if (c === 2) return mixColor(0xf09a8a, 0xffd0a8, l);
      const steps = [0x6a5a9a, 0xb06a8a, 0xe8845a, 0xffb060];
      return steps[Math.min(3, Math.floor(t * 4))];
    },
    winter: (c, l) => {
      if (c === 3) return l > 0.62 ? mixColor(0xdfe8f0, 0xffffff, l) : mixColor(0x5a6676, 0x8a96a6, l);
      if (c === 2) return 0xeef3f8;
      return mixColor(0x9fb8d2, 0xc8d8e8, l);
    },
    rain: (c, l) => {
      if (c === 3) return mixColor(0x2e4a3a, 0x6a8a6a, l);
      if (c === 2) return 0xb8c0c8;
      return mixColor(0x8a96a4, 0xa8b2bc, l);
    },
    autumn: (c, l) => {
      if (c === 3) return l > 0.7 ? 0xf0a83a : l > 0.5 ? 0xd8682a : 0x8a3a1e;
      return -1; // gökyüzü olduğu gibi
    },
  };

  const make = (key, fn) => {
    const { tex, ctx } = canvasTex(scene, key, sw, sh);
    const img = ctx.createImageData(sw, sh);
    const out = img.data;
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const p = y * sw + x;
        const i = p * 4;
        let col = -1;
        if (cls[p]) col = fn(cls[p], lum[p], (sx + x + 0.5) / kx, (sy + y + 0.5) / ky);
        if (col < 0) {
          out[i] = base[i];
          out[i + 1] = base[i + 1];
          out[i + 2] = base[i + 2];
        } else {
          out[i] = (col >> 16) & 255;
          out[i + 1] = (col >> 8) & 255;
          out[i + 2] = col & 255;
        }
        out[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    tex.refresh();
    tex.setFilter(Phaser.Textures.FilterMode.LINEAR); // oda resmiyle aynı süzgeç
    return scene.add
      .image(sx / kx, sy / ky, key)
      .setOrigin(0)
      .setScale(1 / kx, 1 / ky)
      .setAlpha(0);
  };

  let day = null;
  if (s === 'kis') day = make('tod-win-day', palettes.winter);
  else if (kind === 'yagmur') day = make('tod-win-day', palettes.rain);
  else if (s === 'sonbahar') day = make('tod-win-day', palettes.autumn);
  const dusk = make('tod-win-dusk', palettes.dusk);
  const night = make('tod-win-night', palettes.night);

  const fullSky = (cx, cy) => {
    if (cx < 0 || cy < 0 || cx >= GW || cy >= GH) return false;
    const n = cellCount[cy * GW + cx];
    return n > 20 && skyCount[cy * GW + cx] === n;
  };
  return { day, dusk, night, fullSky };
}

// Yerdeki güneş huzmesi olmayan oda parçası (src/game/sunbeam.js). Doku, oda resmiyle aynı boyutta
// ve saydamdır; yalnızca huzme bölgesi doludur. Görüntü odayla aynı köşelere (0,0 .. ROOM_W,ROOM_H)
// oturur: pixelArt'ın roundPixels yuvarlaması küçük bir parçayı ekranda yarım piksel kaydırabilir,
// tam boy dokuda köşeler odanınkiyle aynı yuvarlanır ve pikseller birebir çakışır.
async function buildBeamless(scene, alive) {
  const src = scene.textures.get('room').getSourceImage();
  const W = src.naturalWidth || src.width;
  const H = src.naturalHeight || src.height;
  const kx = W / ROOM_W;
  const ky = H / ROOM_H;
  const C = BEAM_CROP;
  const sx = Math.floor(C.x * kx);
  const sy = Math.floor(C.y * ky);
  const sw = Math.ceil((C.x + C.w) * kx) - sx;
  const sh = Math.ceil((C.y + C.h) * ky) - sy;
  const tmp = document.createElement('canvas');
  tmp.width = sw;
  tmp.height = sh;
  const tctx = tmp.getContext('2d', { willReadFrequently: true });
  tctx.drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
  const pixels = await beamlessPatch(tctx.getImageData(0, 0, sw, sh).data, sw, sh, sx, sy, kx, ky);
  if (!alive()) return null; // bu arada sahne kapandıysa
  const { tex, ctx } = canvasTex(scene, 'tod-beamless', W, H);
  ctx.putImageData(new ImageData(pixels, sw, sh), sx, sy);
  tex.refresh();
  tex.setFilter(Phaser.Textures.FilterMode.LINEAR); // oda resmiyle aynı süzgeç
  return scene.add.image(0, 0, 'tod-beamless').setOrigin(0).setDisplaySize(ROOM_W, ROOM_H).setDepth(0.15).setAlpha(0);
}

// ---------- denetleyici ----------

export function createTimeOfDay(scene) {
  const reduced = reducedMotion();
  const s = season();
  const w = weather();
  buildBasics(scene);

  // oda renklendirmesi (eski gece katmanının yerini alır)
  const shade = scene.add.rectangle(0, 0, ROOM_W, ROOM_H, 0xffffff, 1).setOrigin(0).setBlendMode(MULTIPLY).setDepth(9000);

  // pencere
  let win = null;
  try {
    win = buildWindow(scene, w.kind, s);
  } catch {
    win = null; // resim okunamazsa pencere olduğu gibi kalır
  }
  if (win) {
    win.day?.setDepth(0.2);
    win.dusk.setDepth(0.21);
    win.night.setDepth(0.22);
  }

  // yıldızlar ve ay: renklendirmenin üstünde, ADD ile (gece katmanında sönük kalmasınlar)
  const stars = [];
  let moon = null;
  if (win) {
    const rand = rng(w.seed + 0.17);
    const clear = w.kind === 'acik' || w.kind === 'yaprak';
    const want = clear ? 7 : 3;
    if (clear) {
      // üst camlarda 4×4 açık gök bulunursa ay (önce sağ cam)
      for (let cy = 1; cy < 4 && !moon; cy++) {
        for (let cx = GW - 5; cx >= 1 && !moon; cx--) {
          let ok = true;
          for (let j = 0; j < 4 && ok; j++) for (let i = 0; i < 4 && ok; i++) ok = win.fullSky(cx + i, cy + j);
          if (ok) moon = scene.add.image(GX + cx, GY + cy, 'tod-moon').setOrigin(0).setBlendMode(ADD).setDepth(9001).setAlpha(0);
        }
      }
    }
    for (let tries = 0; tries < 200 && stars.length < want; tries++) {
      const cx = Math.floor(rand() * GW);
      const cy = Math.floor(rand() * GH);
      if (!win.fullSky(cx, cy) || !win.fullSky(cx + 1, cy) || !win.fullSky(cx, cy + 1)) continue;
      const x = GX + cx;
      const y = GY + cy;
      if (moon && x >= moon.x - 1 && x <= moon.x + 4 && y >= moon.y - 1 && y <= moon.y + 4) continue;
      if (stars.some((st) => Math.abs(st.x - x) + Math.abs(st.y - y) < 4)) continue;
      const star = scene.add.image(x, y, 'tod-px').setOrigin(0).setBlendMode(ADD).setDepth(9001).setAlpha(0);
      star.setTint(rand() < 0.3 ? 0xfff0b0 : 0xffffff);
      star.base = 0.65 + 0.35 * rand();
      star.ph = rand() * 6.28;
      stars.push(star);
    }
  }

  // ---------- hava: parçacıklar yalnızca tamamen camın içine düşen piksellerde görünür ----------
  const grid = new Uint8Array(GW * GH);
  for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++) grid[cy * GW + cx] = inGlass(GX + cx + 0.05, GY + cy + 0.05) && inGlass(GX + cx + 0.95, GY + cy + 0.95) ? 1 : 0;
  const visibleAt = (x, y, h = 1) => {
    for (let j = 0; j < h; j++) {
      const cx = x - GX;
      const cy = y + j - GY;
      if (cx < 0 || cy < 0 || cx >= GW || cy >= GH || !grid[cy * GW + cx]) return false;
    }
    return true;
  };

  const rand = rng(w.seed + 0.53);
  const parts = []; // { img, x, y, vx, vy, ph, h, kind }
  const add = (kind, count, tint, alpha, sy, depth) => {
    for (let i = 0; i < count; i++) {
      const img = scene.add.image(0, 0, 'tod-px').setOrigin(0).setTint(tint).setAlpha(alpha).setScale(kind === 'leaf' ? 2 : 1, sy).setDepth(depth).setVisible(false);
      parts.push({ img, kind, x: GX + rand() * GW, y: GY + rand() * GH, vx: 0, vy: 0, ph: rand() * 6.28, h: sy, wait: 0 });
    }
  };
  if (win && w.kind === 'kar') {
    add('snow', reduced ? 12 : Math.round(14 + 16 * w.amount), 0xffffff, 0.95, 1, 0.3);
  } else if (win && w.kind === 'yagmur') {
    if (!reduced) add('rain', Math.round(16 + 14 * w.amount), 0xc8d6f0, 0.45, 3, 0.3);
    add('drop', reduced ? 4 : 6, 0xe8f0ff, 0.6, 2, 0.32);
  } else if (win && w.kind === 'yaprak' && !reduced) {
    const leafTints = [0xd8682a, 0xf0a83a, 0xb84a22, 0xe0902e, 0xc85a26];
    for (let i = 0; i < 5; i++) add('leaf', 1, leafTints[i], 1, 1, 0.3);
  }
  for (const p of parts) {
    if (p.kind === 'snow') {
      p.vy = 3 + rand() * 4;
      p.vx = -1 + rand() * 2;
    } else if (p.kind === 'rain') {
      p.vy = 80 + rand() * 30;
      p.vx = -12;
    } else if (p.kind === 'drop') {
      p.vy = 0;
      p.wait = rand() * 4;
    } else if (p.kind === 'leaf') {
      p.x = GX - rand() * 40;
      p.vx = 5 + rand() * 5;
      p.vy = 2 + rand() * 3;
    }
  }
  const place = (p) => {
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    p.img.setPosition(x, y).setVisible(visibleAt(x, y, p.h));
  };
  parts.forEach(place);

  const stepParts = (dt, time) => {
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p.kind === 'snow') {
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(time / 900 + p.ph) * 1.5) * dt;
        if (p.y > GY + GH) {
          p.y = GY - 1;
          p.x = GX + rand() * GW;
        }
        if (p.x < GX) p.x += GW;
        else if (p.x > GX + GW) p.x -= GW;
      } else if (p.kind === 'rain') {
        p.y += p.vy * dt;
        p.x += p.vx * dt;
        if (p.y > GY + GH) {
          p.y = GY - 3 - rand() * 6;
          p.x = GX + rand() * (GW + 4);
        }
      } else if (p.kind === 'drop') {
        // camda yavaşça süzülen damla: bekler, kayar, aşağıda yeniden başlar
        if (p.wait > 0) p.wait -= dt;
        else {
          p.vy = Math.min(8, p.vy + 6 * dt);
          p.y += p.vy * dt;
          if (rand() < dt * 0.8) {
            p.wait = 0.4 + rand() * 1.5;
            p.vy = 0;
          }
        }
        if (p.y > GY + GH) {
          p.y = GY + rand() * 4;
          p.x = GX + rand() * GW;
          p.wait = 1 + rand() * 3;
          p.vy = 0;
        }
      } else if (p.kind === 'leaf') {
        p.x += p.vx * dt;
        p.y += (p.vy + Math.sin(time / 500 + p.ph) * 4) * dt;
        if (p.x > GX + GW + 2 || p.y > GY + GH + 2) {
          p.x = GX - 2 - rand() * 50;
          p.y = GY - 2 + rand() * 8;
        }
      }
      place(p);
    }
  };

  // ---------- ışıklar ----------
  poolTexture(scene, 'tod-pool-18', 18, 18);
  poolTexture(scene, 'tod-pool-30', 30, 30);
  poolTexture(scene, 'tod-pool-27', 27, 27);
  poolTexture(scene, 'tod-pool-14', 14, 14);
  poolTexture(scene, 'tod-floor-16', 16, 5);
  poolTexture(scene, 'tod-floor-12', 12, 4);
  const lampTex = { deskLamp: 'tod-pool-18', floorLamp: 'tod-pool-30', nightLamp: 'tod-pool-27' };
  const lamps = scene.lamps || {};
  for (const id of Object.keys(lamps)) {
    const lamp = lamps[id];
    if (!lampTex[id]) continue;
    lamp.setTexture(lampTex[id]).setScale(1).setPosition(Math.round(lamp.x), Math.round(lamp.y));
  }
  const pool = (x, y, key, tint) => scene.add.image(x, y, key).setTint(tint).setBlendMode(ADD).setDepth(9001).setAlpha(0);
  const floorPools = [
    lamps.floorLamp && { lamp: lamps.floorLamp, img: pool(206, 51, 'tod-floor-16', 0xffd880) },
    lamps.nightLamp && { lamp: lamps.nightLamp, img: pool(273, 58, 'tod-floor-12', 0xffd880) },
  ].filter(Boolean);
  const monitor = pool(51, 27, 'tod-pool-14', 0x7fe0e0);

  const bulbs = scene.bulbs || [];
  for (const b of bulbs) b.setTexture('tod-bulb').setScale(1).setPosition(Math.round(b.x), Math.round(b.y));
  // kış: yılbaşı süsü gibi kırmızı/yeşil sırayla yer değiştirir, araya altın sarısı
  const XMAS = [0xff4040, 0x40d060, 0xffd050];
  const xmas = s === 'kis';
  const paintBulbs = (step) => {
    for (let i = 0; i < bulbs.length; i++) bulbs[i].setTint(i % 4 === 3 ? XMAS[2] : XMAS[(i + step) % 2]);
  };
  if (xmas) paintBulbs(0);

  // ---------- yerdeki güneş huzmesi: karanlıkla söner ----------
  // Huzmesiz yama yalnızca gerektiğinde (akşam/gece) ve parça parça hazırlanır; hazır olunca
  // kısa bir geçişle belirir.
  let alive = true;
  let beam = null;
  let beamAsked = false;
  let beamFade = 0;
  const wantBeam = () => {
    if (beamAsked) return;
    beamAsked = true;
    buildBeamless(scene, () => alive)
      .then((img) => {
        beam = img;
        if (beam && reduced) beamFade = 1;
      })
      .catch(() => {}); // resim okunamazsa huzme olduğu gibi kalır
  };

  // ---------- saat ----------
  let dark = 0;
  let nightK = 0;
  let lastPhase = dayPhase();
  const applyClock = () => {
    const h = localHour();
    let color = tintAt(h);
    // yağmurlu gün biraz daha gri
    if (w.kind === 'yagmur') color = mulColor(color, 0xd4d8e0);
    // MULTIPLY tam opak çizilir: WebGL ve Canvas aynı sonucu verir
    shade.setFillStyle(color, 1).setVisible(color !== 0xffffff);
    dark = curve(DARK, h);
    if (dark > 0.005) wantBeam();
    if (win) {
      const dusk = curve(DUSK, h);
      const night = curve(NIGHT, h);
      nightK = night;
      win.day?.setAlpha(1);
      win.dusk.setAlpha(dusk).setVisible(dusk > 0.005);
      win.night.setAlpha(night).setVisible(night > 0.005);
      for (const st of stars) st.setAlpha(st.base * night).setVisible(night > 0.05);
      moon?.setAlpha(night).setVisible(night > 0.05);
    }
    const lampAlpha = 0.3 + 0.4 * dark;
    for (const id of Object.keys(lampTex)) lamps[id]?.setAlpha(lampAlpha);
    monitor.setAlpha(0.45 * dark).setVisible(dark > 0.05);
    // ziyaret sırasında akşam olursa lambalar yanar
    const phase = dayPhase();
    if (lastPhase === 'day' && phase !== 'day') for (const id of Object.keys(lampTex)) lamps[id]?.setVisible(true);
    lastPhase = phase;
  };
  applyClock();

  if (w.kind === 'yagmur') rainSound(true);

  let clockAt = 0;
  let twinkleAt = 0;
  let twinkleStep = 0;

  const update = (time, delta) => {
    if (document.hidden) return;
    if (time >= clockAt) {
      clockAt = time + 1000;
      applyClock();
    }
    for (let i = 0; i < floorPools.length; i++) {
      const fp = floorPools[i];
      const on = fp.lamp.visible && dark > 0.05;
      fp.img.setVisible(on);
      if (on) fp.img.setAlpha(0.3 * dark);
    }
    if (beam) {
      if (beamFade < 1) beamFade = Math.min(1, beamFade + delta / 700);
      beam.setAlpha(dark * beamFade).setVisible(dark > 0.005);
    }
    if (reduced) return;
    const dt = Math.min(delta, 50) / 1000;
    if (parts.length) stepParts(dt, time);
    if (stars.length && stars[0].visible) {
      for (let i = 0; i < stars.length; i += 2) {
        const st = stars[i];
        st.setAlpha(st.base * nightK * (0.65 + 0.35 * Math.sin(time / 650 + st.ph)));
      }
    }
    if (xmas && time >= twinkleAt) {
      twinkleAt = time + 1100;
      paintBulbs(++twinkleStep);
    }
  };

  const destroy = () => {
    alive = false;
    rainSound(false);
  };
  scene.events.once('shutdown', destroy);

  return { update, destroy, season: s, weather: w.kind };
}
