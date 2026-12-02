// Oda resmindeki (room.webp) pencereden yere düşen güneş huzmesini "söndüren" yama. Akşam ve gece
// time-of-day.js bunu huzmenin üstüne, karanlıkla artan saydamlıkla çizer.
//
// Yöntem (yarım çözünürlükte):
//   bulanık = her hücrede, huzme çizgileri yönünde (birkaç eğim denenir, en düzgünü seçilir) aynı
//             malzemeden piksellerin ortalaması: döşeme derzleri ortalanır, huzme kenarı keskin kalır
//   taban   = çokgenin içi, dışarıdaki aydınlanmamış "bulanık" değerlerden Laplace ile doldurulur
// Tam çözünürlükte her piksel: doku = parlaklık / bulanık parlaklık; sonuç = taban rengi × doku.
// Zayıf ışıkta (huzme kenarı) bunun yerine kanal başına taban/bulanık çarpanı kullanılır.
// Malzemeler (döşeme, halı, püskül, bank, süpürgelik) ayrı doldurulur ki renkler birbirine karışmasın.
// Phaser'a bağımlı değildir.

// Koordinatlar oyun pikseli (312×144). Yama dikdörtgeni:
export const BEAM_CROP = { x: 131, y: 33, w: 106, h: 108 };

// Huzmeyi geniş biçimde çevreleyen çokgen (sınırı huzmenin dışında, aydınlanmamış zeminde kalır;
// üstte pencerenin altındaki süpürgelik de dahil)
const POLY = [
  [131.6, 33.2],
  [171.8, 33.2],
  [171.8, 51.6],
  [198.5, 72.8],
  [212.5, 91.2],
  [229.4, 118.3],
  [234.5, 138.5],
  [194.6, 138.5],
  [186.8, 127.9],
  [171.4, 125.8],
  [169.7, 82.4],
  [144.3, 82.4],
  [144.3, 70.7],
];
// Malzeme dikdörtgenleri (öncelik sırasıyla): 6 kitaplık, 5 süpürgelik, 3 püskül, 2 halı, 4 bank;
// geri kalan 1 döşeme. Farklı malzemeler birbirini etkilemez (aralarındaki sınır serbest kalır).
const MATS = [
  [6, 171.6, 0, 400, 52],
  [5, 0, 0, 400, 41.4],
  [3, 196.3, 79.1, 200.5, 126.4],
  [2, 113.4, 79.6, 196.3, 125.9],
  [4, 129.2, 70.3, 182.6, 82.2],
];
// Huzme çizgilerinin olası yönleri (dx/dy); resimde huzme hafifçe yelpaze gibi açılır
const SLOPES = [0.3, 0.42, 0.54, 0.66, 0.78];
// Huzmenin içindeki yaprak gölgelerinin bölgesi (oyun pikseli: x0, y0, x1, y1). Burada doku yatay
// ortalanır: döşemenin damarları yataydır, gölge lekeleri silinir.
const LEAVES = [141.5, 50, 160.5, 68];
// Aydınlık bölgede dokunun karşıtlığı azalmış; geri kazandırmak için çarpan
const CONTRAST = 1.25;

function inPoly(x, y) {
  let c = false;
  for (let i = 0, j = POLY.length - 1; i < POLY.length; j = i++) {
    const a = POLY[i];
    const b = POLY[j];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

function matAt(x, y) {
  for (let i = 0; i < MATS.length; i++) {
    const r = MATS[i];
    if (x >= r[1] && x < r[3] && y >= r[2] && y < r[4]) return r[0];
  }
  return 1;
}

// Aşamalar arasında ana iş parçacığını bırak (oyun takılmasın)
const pause = () => new Promise((r) => setTimeout(r, 0));

const lumOf = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;

/**
 * @param {Uint8ClampedArray} src  yama bölgesinin RGBA pikselleri (kaynak çözünürlükte)
 * @param {number} sw genişlik  @param {number} sh yükseklik
 * @param {number} sx @param {number} sy  yamanın kaynak resimdeki sol üst köşesi
 * @param {number} kx @param {number} ky  kaynak pikseli / oyun pikseli
 * @returns {Promise<Uint8ClampedArray>} huzmesiz RGBA
 */
export async function beamlessPatch(src, sw, sh, sx, sy, kx, ky) {
  // 1) yarım çözünürlüğe indir
  const F = 2;
  const w = Math.ceil(sw / F);
  const h = Math.ceil(sh / F);
  const n = w * h;
  const c0 = new Float32Array(n);
  const c1 = new Float32Array(n);
  const c2 = new Float32Array(n);
  const cl = new Float32Array(n);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let c = 0;
      for (let j = 0; j < F; j++) {
        const yy = y * F + j;
        if (yy >= sh) continue;
        for (let i = 0; i < F; i++) {
          const xx = x * F + i;
          if (xx >= sw) continue;
          const p = (yy * sw + xx) * 4;
          r += src[p];
          g += src[p + 1];
          b += src[p + 2];
          c++;
        }
      }
      const q = y * w + x;
      c0[q] = r / c;
      c1[q] = g / c;
      c2[q] = b / c;
      cl[q] = lumOf(c0[q], c1[q], c2[q]);
    }
  }
  const mat = new Uint8Array(n);
  const free = new Uint8Array(n);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const gx = (sx + x * F + F / 2) / kx;
      const gy = (sy + y * F + F / 2) / ky;
      mat[y * w + x] = matAt(gx, gy);
      free[y * w + x] = inPoly(gx, gy) ? 1 : 0;
    }
  }
  // yalnızca çokgenin içi ve çevresi (kaba ızgaradaki komşular dahil) gerekir
  const near = new Uint8Array(n);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!free[y * w + x]) continue;
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
        const yy = y + j;
        const xx = x + i;
        if (yy >= 0 && yy < h && xx >= 0 && xx < w) near[yy * w + xx] = 1;
      }
    }
  }

  await pause();
  // 2) yönlü bulanıklaştırma: her eğim için çizgi boyunca parlaklık varyansı; en küçüğü seçilir
  const R = 12;
  const lines = SLOPES.map((s) => {
    const len = Math.hypot(s, 1);
    const off = [];
    for (let t = -R; t <= R; t++) off.push([Math.round((s / len) * t), Math.round(t / len)]);
    return off;
  });
  const b0 = new Float32Array(n);
  const b1 = new Float32Array(n);
  const b2 = new Float32Array(n);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const q = y * w + x;
      if (!near[q]) continue;
      const m = mat[q];
      let best = Infinity;
      for (let si = 0; si < lines.length; si++) {
        const off = lines[si];
        let r = 0;
        let g = 0;
        let b = 0;
        let s1 = 0;
        let s2 = 0;
        let c = 0;
        for (let k = 0; k < off.length; k++) {
          const xx = x + off[k][0];
          const yy = y + off[k][1];
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const z = yy * w + xx;
          if (mat[z] !== m) continue;
          r += c0[z];
          g += c1[z];
          b += c2[z];
          s1 += cl[z];
          s2 += cl[z] * cl[z];
          c++;
        }
        const v = s2 / c - (s1 / c) ** 2;
        if (v < best) {
          best = v;
          b0[q] = r / c;
          b1[q] = g / c;
          b2[q] = b / c;
        }
      }
    }
  }

  await pause();
  // 3) çokgen içini dışarıdaki (aydınlanmamış) değerlerden doldur: malzeme içinde Laplace (SOR).
  //    Hız için önce çeyrek çözünürlükte çözülür, sonra yarım çözünürlükte birkaç adımla inceltilir.
  const blur = [b0, b1, b2];
  const wc = Math.ceil(w / 2);
  const hc = Math.ceil(h / 2);
  const matC = new Uint8Array(wc * hc);
  const freeC = new Uint8Array(wc * hc);
  const blurC = [new Float32Array(wc * hc), new Float32Array(wc * hc), new Float32Array(wc * hc)];
  for (let y = 0; y < hc; y++) {
    for (let x = 0; x < wc; x++) {
      const Q = y * wc + x;
      const q0 = y * 2 * w + x * 2;
      const m = mat[q0];
      matC[Q] = m;
      // blokta serbest (aydınlanmış olabilecek) hücre varsa kaba hücre de serbesttir; sabit kaba
      // hücrenin değeri yalnızca sabit ince hücrelerden alınır (sınıra ışık sızmasın)
      let c = 0;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
        const xx = x * 2 + i;
        const yy = y * 2 + j;
        if (xx >= w || yy >= h || mat[yy * w + xx] !== m) continue;
        const z = yy * w + xx;
        if (free[z]) {
          freeC[Q] = 1;
          continue;
        }
        if (!near[z]) continue;
        for (let ch = 0; ch < 3; ch++) blurC[ch][Q] += blur[ch][z];
        c++;
      }
      for (let ch = 0; ch < 3; ch++) blurC[ch][Q] = c ? blurC[ch][Q] / c : blur[ch][q0];
    }
  }
  const fillC = laplaceFill(blurC, null, freeC, matC, wc, hc, 140);
  // kaba çözümden başlangıç: çevredeki aynı malzemeli kaba hücrelerin çift doğrusal ortalaması
  const init = blur.map((a) => a.slice());
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const q = y * w + x;
      if (!free[q]) continue;
      const m = mat[q];
      const fx = Math.min(wc - 1, Math.max(0, (x + 0.5) / 2 - 0.5));
      const fy = Math.min(hc - 1, Math.max(0, (y + 0.5) / 2 - 0.5));
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      let s0 = 0;
      let s1 = 0;
      let s2 = 0;
      let sw8 = 0;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
        const xx = Math.min(wc - 1, x0 + i);
        const yy = Math.min(hc - 1, y0 + j);
        const Q = yy * wc + xx;
        if (matC[Q] !== m) continue;
        const wt = (i ? fx - x0 : 1 - (fx - x0)) * (j ? fy - y0 : 1 - (fy - y0)) + 1e-4;
        s0 += fillC[0][Q] * wt;
        s1 += fillC[1][Q] * wt;
        s2 += fillC[2][Q] * wt;
        sw8 += wt;
      }
      if (sw8 > 0) {
        init[0][q] = s0 / sw8;
        init[1][q] = s1 / sw8;
        init[2][q] = s2 / sw8;
      } else init[0][q] = -1; // satır tahmini kullanılsın
    }
  }
  const [f0, f1, f2] = laplaceFill(blur, init, free, mat, w, h, 24);


  await pause();
  // 4) hücre başına katsayılar: kanal çarpanı (taban/bulanık), taban rengi, bulanık parlaklık,
  //    ışık gücü t (0 ışık yok .. 1 belirgin huzme)
  const m0 = new Float32Array(n).fill(1);
  const m1 = new Float32Array(n).fill(1);
  const m2 = new Float32Array(n).fill(1);
  const bl = new Float32Array(n).fill(1);
  const tt = new Float32Array(n);
  for (let q = 0; q < n; q++) {
    if (!free[q]) continue;
    const lb = lumOf(b0[q], b1[q], b2[q]);
    const lf = lumOf(f0[q], f1[q], f2[q]);
    if (lb <= lf) continue;
    f0[q] = Math.min(f0[q], b0[q]);
    f1[q] = Math.min(f1[q], b1[q]);
    f2[q] = Math.min(f2[q], b2[q]);
    m0[q] = f0[q] / Math.max(1, b0[q]);
    m1[q] = f1[q] / Math.max(1, b1[q]);
    m2[q] = f2[q] / Math.max(1, b2[q]);
    bl[q] = Math.max(1, lb);
    tt[q] = Math.min(1, Math.max(0, (lb - lf - 3) / 14));
  }

  await pause();
  // 5) tam çözünürlük. Hücre katsayıları çift doğrusal büyütülür; tablolar önceden hesaplanır.
  const tabX = (len, cells) => {
    const i0 = new Int32Array(len);
    const i1 = new Int32Array(len);
    const t = new Float32Array(len);
    for (let v = 0; v < len; v++) {
      const f = Math.min(cells - 1, Math.max(0, (v + 0.5) / F - 0.5));
      i0[v] = Math.floor(f);
      i1[v] = Math.min(cells - 1, i0[v] + 1);
      t[v] = f - i0[v];
    }
    return { i0, i1, t };
  };
  const TX = tabX(sw, w);
  const TY = tabX(sh, h);
  // ışık hiç olmayan hücrelerin çevresindeki pikseller olduğu gibi kopyalanır
  const act = new Uint8Array(n);
  for (let q = 0; q < n; q++) act[q] = tt[q] > 0 || m0[q] < 1 || m1[q] < 1 || m2[q] < 1 ? 1 : 0;
  const out = new Uint8ClampedArray(src);
  // önce doku oranı (yaprak bölgesinde yatay ortalanmış), sonra renk
  const tex = new Float32Array(sw * sh).fill(1);
  const coef = new Float32Array(sw * sh * 8); // t, m0..2, f0..2, aktif
  for (let y = 0; y < sh; y++) {
    const ya = TY.i0[y] * w;
    const yb = TY.i1[y] * w;
    const ty = TY.t[y];
    for (let x = 0; x < sw; x++) {
      const xa = TX.i0[x];
      const xb = TX.i1[x];
      const q00 = ya + xa;
      const q01 = ya + xb;
      const q10 = yb + xa;
      const q11 = yb + xb;
      if (!(act[q00] | act[q01] | act[q10] | act[q11])) continue;
      const tx = TX.t[x];
      const w00 = (1 - tx) * (1 - ty);
      const w01 = tx * (1 - ty);
      const w10 = (1 - tx) * ty;
      const w11 = tx * ty;
      const I = y * sw + x;
      const p = I * 4;
      const lerp = (a) => a[q00] * w00 + a[q01] * w01 + a[q10] * w10 + a[q11] * w11;
      tex[I] = lumOf(src[p], src[p + 1], src[p + 2]) / lerp(bl);
      const k = I * 8;
      coef[k] = lerp(tt);
      coef[k + 1] = lerp(m0);
      coef[k + 2] = lerp(m1);
      coef[k + 3] = lerp(m2);
      coef[k + 4] = lerp(f0);
      coef[k + 5] = lerp(f1);
      coef[k + 6] = lerp(f2);
      coef[k + 7] = 1;
    }
  }
  const lx0 = Math.max(0, Math.round(LEAVES[0] * kx - sx));
  const lx1 = Math.min(sw, Math.round(LEAVES[2] * kx - sx));
  const ly0 = Math.max(0, Math.round(LEAVES[1] * ky - sy));
  const ly1 = Math.min(sh, Math.round(LEAVES[3] * ky - sy));
  const HR = 9;
  for (let y = ly0; y < ly1; y++) {
    const row = tex.slice(y * sw, (y + 1) * sw);
    for (let x = lx0; x < lx1; x++) {
      // kenarlara doğru yumuşak geçiş
      const e = Math.min(1, (x - lx0) / 8, (lx1 - 1 - x) / 8, (y - ly0) / 8, (ly1 - 1 - y) / 8);
      let s = 0;
      let c = 0;
      for (let i = -HR; i <= HR; i++) {
        const xx = x + i;
        if (xx < 0 || xx >= sw) continue;
        s += row[xx];
        c++;
      }
      tex[y * sw + x] = row[x] + (s / c - row[x]) * e;
    }
  }
  for (let I = 0; I < sw * sh; I++) {
    const k = I * 8;
    if (!coef[k + 7]) continue;
    const p = I * 4;
    const t = coef[k];
    const d = 1 + (tex[I] - 1) * CONTRAST;
    for (let ch = 0; ch < 3; ch++) {
      const mult = src[p + ch] * coef[k + 1 + ch];
      out[p + ch] = t > 0 ? mult + (coef[k + 4 + ch] * d - mult) * t : mult;
    }
  }
  return out;
}


// Serbest hücreleri aynı malzemeli komşuların ortalamasına doğru yineler (SOR). Sabit hücreler
// sınır değeridir; farklı malzemeli komşular yok sayılır. init verilmezse (ya da hücrede -1 ise)
// başlangıç, satırdaki en yakın sol/sağ sabit hücreler arası doğrusal geçiştir.
function laplaceFill(blur, init, free, mat, w, h, iters) {
  const fill = blur.map((a) => a.slice());
  const idx = [];
  // satır başına, her hücre için aynı malzemeli en yakın sabit hücre: soldan ve sağdan (malzeme ≤ 15)
  const L = new Int32Array(w);
  const Rt = new Int32Array(w);
  const last = new Int32Array(16);
  for (let y = 0; y < h; y++) {
    const o = y * w;
    last.fill(-1);
    for (let x = 0; x < w; x++) {
      L[x] = last[mat[o + x]];
      if (!free[o + x]) last[mat[o + x]] = x;
    }
    last.fill(w);
    for (let x = w - 1; x >= 0; x--) {
      Rt[x] = last[mat[o + x]];
      if (!free[o + x]) last[mat[o + x]] = x;
    }
    for (let x = 0; x < w; x++) {
      const q = o + x;
      if (!free[q]) continue;
      if (x > 0 && y > 0 && x < w - 1 && y < h - 1) idx.push(q);
      if (init && init[0][q] >= 0) {
        for (let ch = 0; ch < 3; ch++) fill[ch][q] = init[ch][q];
        continue;
      }
      const l = L[x];
      const r = Rt[x];
      for (let ch = 0; ch < 3; ch++) {
        const a = l >= 0 ? blur[ch][o + l] : -1;
        const b = r < w ? blur[ch][o + r] : -1;
        if (a >= 0 && b >= 0) fill[ch][q] = a + ((b - a) * (x - l)) / (r - l);
        else if (a >= 0 || b >= 0) fill[ch][q] = Math.max(a, b);
      }
    }
  }
  // her serbest hücre için aynı malzemeli komşular (en çok 4), önceden
  const nbs = new Int32Array(idx.length * 4).fill(-1);
  for (let i = 0; i < idx.length; i++) {
    const q = idx[i];
    let c = 0;
    for (const z of [q - 1, q + 1, q - w, q + w]) if (mat[z] === mat[q]) nbs[i * 4 + c++] = z;
  }
  const [f0, f1, f2] = fill;
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < idx.length; i++) {
      let c = 0;
      let r = 0;
      let g = 0;
      let b = 0;
      for (let k = i * 4; k < i * 4 + 4; k++) {
        const z = nbs[k];
        if (z < 0) break;
        r += f0[z];
        g += f1[z];
        b += f2[z];
        c++;
      }
      if (!c) continue;
      const q = idx[i];
      f0[q] += 1.9 * (r / c - f0[q]);
      f1[q] += 1.9 * (g / c - f1[q]);
      f2[q] += 1.9 * (b / c - f2[q]);
    }
  }
  return fill;
}
