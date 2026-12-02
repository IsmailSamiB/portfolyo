// Fırfır'ın ek davranışları (yalnız mevcut kareler): müzik çalınınca gelip dinler, ara sıra masaya çıkıp
// klavyenin üstüne oturur, pencerenin altında kuşları izler. RoomScene'deki dolaşma/uyku döngüsü aynen sürer;
// bu modül catThink'in başında söz alabilir (think) ve sahnenin 'postupdate' olayında kendi pozlarını çizer.
import Phaser from 'phaser';
import { on } from '../bridge.js';
import { sfx } from '../audio.js';
import { findPath, smoothPath, isFree, tileAt, tileCenter } from './room.js';

// Masa: kedi önce masanın önündeki karoya yürür, oradan klavyenin üstüne sıçrar (oda resmine göre ölçüldü)
const DESK_FLOOR = { c: 8, r: 7 };
const DESK_SEAT = { x: 46, y: 42 };
// Pencerenin altı (pencere x 131-160); oyuncu çok yakınsa öteki karo seçilir
const WINDOW_TILES = [
  { c: 18, r: 5 },
  { c: 16, r: 5 },
  { c: 19, r: 5 },
];
// Dinleyiciye göre oturma yerleri (karo farkı), sıra tercih sırası
const NEAR = [
  [2, 0],
  [-2, 0],
  [2, 1],
  [-2, 1],
  [1, 2],
  [-1, 2],
  [0, 2],
  [3, 0],
  [-3, 0],
  [3, 1],
  [2, -1],
  [-2, -1],
];

export function createCatAI(scene) {
  const cat = scene.cat;
  const ai = {
    deskAt: 15000, // masaya/pencereye en erken gidiş zamanları (art arda olmasın)
    windowAt: 8000,
    pianoOpen: false,
    listening: false,
    nextTry: 0,
    nextFx: 0,
    nextTwitch: 0,
    twitchUntil: 0,
  };
  const now = () => scene.time.now;
  const sheet = () => cat.sheet;

  const walkTo = (tile, onArrive) => {
    const tiles = findPath(tileAt(cat.x, cat.y - 3), tile);
    if (!tiles) return false;
    const points = tiles.map((t) => tileCenter(t.c, t.r));
    if (!points.length) points.push(tileCenter(tile.c, tile.r));
    scene.stopCatTween();
    cat.path = smoothPath(cat, points);
    cat.mode = 'walk';
    cat.phase = 0;
    cat.onArrive = onArrive;
    return true;
  };

  // Yay çizerek bir noktadan ötekine sıçrar (masaya çıkış/iniş). Hareket azaltılmışsa doğrudan yerine geçer.
  const hop = (to, done) => {
    const from = { x: cat.x, y: cat.y };
    if (Math.abs(to.x - from.x) > 1) cat.faceLeft = to.x < from.x;
    const finish = () => {
      cat.x = to.x;
      cat.y = to.y;
      done();
    };
    if (scene.reducedMotion || !sheet()) {
      finish();
      return;
    }
    cat.mode = 'jump';
    cat.thinkAt = Infinity;
    const s = { t: 0 };
    const up = to.y < from.y;
    cat.tween = scene.tweens.add({
      targets: s,
      t: 1,
      duration: 820,
      onUpdate: () => {
        const t = s.t;
        if (t < 0.3) {
          scene.drawCat('crouch', t / 0.3);
          return;
        }
        if (t < 0.8) {
          const u = (t - 0.3) / 0.5;
          cat.x = from.x + (to.x - from.x) * u;
          cat.y = from.y + (to.y - from.y) * u;
          cat.hop = -(up ? 9 : 5) * Math.sin(Math.PI * u);
          scene.drawCat('air', u);
          return;
        }
        cat.x = to.x;
        cat.y = to.y;
        cat.hop = 0;
        scene.drawCat('land', (t - 0.8) / 0.2);
      },
      onComplete: () => {
        cat.tween = null;
        scene.stopCatTween();
        finish();
      },
      // Sevilince ya da başka bir iş kesince yarıda kalmasın: yakın olan uca yerleşir
      onStop: () => {
        const t = s.t;
        cat.tween = null;
        cat.hop = 0;
        if (t >= 0.55) {
          cat.x = to.x;
          cat.y = to.y;
          cat.perch = up ? 'desk' : null;
        } else {
          cat.x = from.x;
          cat.y = from.y;
          cat.perch = up ? null : 'desk';
        }
      },
    });
  };

  // Masadan yere iner; sonra then() (yoksa ayakta kısa bir duraklama)
  const hopDown = (then) => {
    const floor = tileCenter(DESK_FLOOR.c, DESK_FLOOR.r);
    hop(floor, () => {
      cat.perch = null;
      if (then) then();
      else {
        cat.mode = 'idle';
        cat.thinkAt = now() + Phaser.Math.Between(900, 1600);
        scene.drawCat('stand');
      }
    });
  };

  const goDesk = () =>
    walkTo(DESK_FLOOR, () =>
      hop(DESK_SEAT, () => {
        cat.perch = 'desk';
        cat.faceLeft = false;
        scene.catSit(now(), 9000, 15000);
      }),
    );

  const goWindow = () => {
    const spots = WINDOW_TILES.filter((t) => {
      const p = tileCenter(t.c, t.r);
      return isFree(t.c, t.r) && Math.hypot(p.x - scene.px, p.y - scene.py) > 10;
    });
    for (const tile of spots) {
      const ok = walkTo(tile, (time) => {
        cat.mode = 'watch';
        cat.faceLeft = false;
        cat.thinkAt = time + Phaser.Math.Between(9000, 15000) * (scene.reducedMotion ? 1.5 : 1);
        cat.nextTwitch = time + 1500;
        drawWatch(time);
      });
      if (ok) return true;
    }
    return false;
  };

  // Kuş izleme: pencereye dönük (arkadan) durur; kuyruk ara sıra kıpırdar (arkadan yürüme şeridinin iki karesi)
  const drawWatch = (time) => {
    const sprite = cat.sprite;
    if (!sheet()) {
      scene.drawCat('sit');
      return;
    }
    if (!scene.reducedMotion && time > ai.nextTwitch) {
      ai.nextTwitch = time + Phaser.Math.Between(1300, 3200);
      ai.twitchUntil = time + 240;
    }
    const frame = time < ai.twitchUntil ? 'cat-back2' : 'cat-back1';
    if (sprite.anims.isPlaying) sprite.anims.stop();
    sprite.setFlipX(false);
    if (sprite.frame.name !== frame) sprite.setFrame(frame);
  };

  // Dinlenen kişinin (oyuncunun) çizildiği yer: otururken koltuk, yoksa ayak noktası
  const listener = () => (scene.pose ? { x: scene.pose.x, y: scene.pose.y } : { x: scene.px, y: scene.py });

  const faceListener = () => {
    const at = listener();
    if (Math.abs(at.x - cat.x) > 1) cat.faceLeft = at.x < cat.x;
  };

  // Müzik başladı: yanına gelip ona dönük oturur
  const comeListen = (time) => {
    const at = listener();
    if (cat.perch) {
      hopDown(() => comeListen(now()));
      ai.listening = true;
      return true;
    }
    if (Math.hypot(at.x - cat.x, at.y - cat.y) < 26 && cat.mode !== 'walk') {
      scene.stopCatTween();
      cat.path = null;
      faceListener();
      scene.catSit(time, 7000, 11000);
      ai.listening = true;
      return true;
    }
    const base = tileAt(at.x, at.y - 3);
    for (const [dc, dr] of NEAR) {
      const tile = { c: base.c + dc, r: base.r + dr };
      if (!isFree(tile.c, tile.r)) continue;
      const ok = walkTo(tile, (t) => {
        faceListener();
        scene.catSit(t, 7000, 11000);
        scene.fx.heart.emitParticleAt(cat.x, cat.y - 12, 2);
      });
      if (ok) {
        ai.listening = true;
        return true;
      }
    }
    return false;
  };

  const playing = () => ai.pianoOpen || scene.pose?.type === 'strum';

  const update = (time) => {
    if (!scene.cat) return;
    if (cat.mode === 'watch') drawWatch(time);
    if (playing()) {
      if (!ai.listening) {
        if (time > ai.nextTry && cat.mode !== 'jump' && cat.mode !== 'belly' && !cat.tween) {
          ai.nextTry = time + 1500;
          comeListen(time);
        }
      } else if (cat.mode === 'sit' && !cat.path?.length && !cat.perch) {
        // dinlerken kalkmaz; arada bir nota/kalp
        cat.thinkAt = Math.max(cat.thinkAt, time + 2500);
        if (time > ai.nextFx) {
          ai.nextFx = time + Phaser.Math.Between(2600, 4200);
          if (!scene.reducedMotion) scene.fx[Math.random() < 0.5 ? 'heart' : 'note'].emitParticleAt(cat.x, cat.y - 12, 1);
        }
      }
    } else if (ai.listening) {
      ai.listening = false;
    }
  };

  // catThink'in başında çağrılır; söz alırsa true döner (o zaman catThink başka bir şey yapmaz)
  const think = (time) => {
    if (cat.perch) {
      hopDown();
      return true;
    }
    if (cat.mode === 'watch') {
      // izlemeyi bitirince oturur; sıradaki işi catThink seçer
      cat.mode = 'sit';
      scene.drawCat('sit');
      return false;
    }
    if (ai.listening || !['idle', 'sit', 'stretch'].includes(cat.mode)) return false;
    const rare = scene.reducedMotion ? 0.5 : 1;
    const roll = Math.random();
    if (time > ai.deskAt && roll < 0.1 * rare) {
      ai.deskAt = time + 45000;
      return goDesk();
    }
    if (time > ai.windowAt && roll < 0.22 * rare) {
      ai.windowAt = time + 35000;
      return goWindow();
    }
    return false;
  };

  // Oyuncu bilgisayara bakarken kedi masadaysa: masadan iner, true döner (şaka satırını sahne gösterir)
  const atDesk = () => cat.perch === 'desk' && cat.mode !== 'jump';
  const leaveDesk = () => {
    if (!atDesk()) return false;
    sfx('meow');
    scene.stopCatTween();
    cat.path = null;
    hopDown();
    return true;
  };

  const offs = [
    on('overlay:open', ({ id }) => {
      if (id === 'piano') ai.pianoOpen = true;
    }),
    on('overlay:closed', ({ id }) => {
      if (id === 'piano') ai.pianoOpen = false;
    }),
  ];
  // sahne saati (time.now) oyun döngüsünün zamanıyla aynıdır
  const onPost = () => update(now());
  scene.events.on('postupdate', onPost);
  scene.events.once('shutdown', () => {
    scene.events.off('postupdate', onPost);
    offs.forEach((off) => off());
  });

  // go(): geliştirme/deneme için doğrudan davranış başlatır
  const go = (what) => ({ desk: goDesk, window: goWindow, music: () => comeListen(now()) })[what]?.();
  return { think, atDesk, leaveDesk, go, state: ai };
}
