// Karakterin boşta davranışı: ~20-30 sn hiç girdi yoksa kendi başına bir şey yapar (gitar çalar, kahve içer,
// pencereden dışarı bakar; gece 00-06 arası yatıp uyur). Herhangi bir tuş/dokunma/tıklama hemen bırakır.
// Panel/diyalog, tur, İHA uçuşu, klasik görünüm ve açılış ekranında (sahne kilitliyken) hiç başlamaz.
// Hareket azaltılmışsa daha seyrek başlar ve daha uzun sürer (pozlar zaten sabit karelerle çizilir).
import Phaser from 'phaser';
import { INTERACTABLES } from './room.js';
import { localHour } from '../phase.js';
import { reducedMotion } from '../ui/dom.js';

const DELAY = [20000, 30000]; // girdisiz geçen süre (ms), sonra bir etkinlik
const AGAIN = 1.4; // bir etkinlik bittikten sonraki bekleme biraz daha uzun
const CALM = 2; // hareket azaltılmışsa bekleme çarpanı

const spot = (id) => INTERACTABLES.find((it) => it.id === id);

export function createIdle(scene) {
  const calm = () => reducedMotion();
  const pickDelay = (k = 1) => Phaser.Math.Between(DELAY[0], DELAY[1]) * k * (calm() ? CALM : 1);
  let lastInput = performance.now();
  let wait = pickDelay();
  let activity = null; // { kind, stage: 'walk' | 'do', until, next }
  let lastKind = null;

  const reset = (k = 1) => {
    lastInput = performance.now();
    wait = pickDelay(k);
  };

  const finish = () => {
    activity = null;
    reset(AGAIN);
  };

  // Girdi geldi: etkinliği hemen bırak, denetim oyuncuya geçer
  const cancel = () => {
    const act = activity;
    if (!act) return;
    activity = null;
    if (act.stage === 'walk') scene.clearPath();
    if (scene.pose && act.pose && scene.pose === act.pose) {
      scene.standUp();
      // Yataktan uyanış animasyonu üç kat hızlı oynar (kalkış ~1 sn)
      if (scene.pose?.waking) scene.player.anims.timeScale = 3;
    }
    if (scene.action === 'sip') {
      scene.action = null;
      scene.player.anims.stop();
    }
    // E/boşluk yalnızca bırakır (en yakın eşyayı ayrıca tetiklemez); yürüme tuşları hemen çalışır
    scene.cooldownUntil = Math.max(scene.cooldownUntil, scene.time.now + 200);
  };

  const onInput = () => {
    lastInput = performance.now();
    if (activity) cancel();
  };
  const opts = { capture: true, passive: true };
  const events = ['keydown', 'pointerdown', 'touchstart', 'wheel'];
  events.forEach((type) => window.addEventListener(type, onInput, opts));

  // Sahnenin kendi meşguliyeti: kilit, tur, uçuş, oyuncunun kendi oturuşu/yürüyüşü
  const busy = () =>
    scene.inputBlocked || !!scene.pose || !!scene.path || scene.moving || !!scene.action || document.hidden;

  const begin = (kind) => {
    const target = spot({ guitar: 'guitar', coffee: 'table', window: 'view', bed: 'bed' }[kind]);
    if (!target) return false;
    const act = { kind, stage: 'walk' };
    activity = act;
    lastKind = kind;
    const ok = scene.walkTo(target.stand, () => arrive(act, target));
    if (!ok) {
      activity = null;
      return false;
    }
    return true;
  };

  const arrive = (act, target) => {
    if (activity !== act) return;
    act.stage = 'do';
    const t = scene.time.now;
    const slow = calm() ? 1.5 : 1;
    if (act.kind === 'guitar') {
      scene.strum();
      if (scene.pose?.type === 'strum') {
        act.pose = scene.pose;
        act.pose.until = t + 14000 * slow;
      } else act.until = performance.now() + 6000;
    } else if (act.kind === 'coffee') {
      act.until = performance.now() + 14000 * slow;
      act.next = 0;
    } else if (act.kind === 'window') {
      scene.facing = 'up';
      act.until = performance.now() + 12000 * slow;
    } else if (act.kind === 'bed') {
      scene.sit(target, 'lie');
      act.pose = scene.pose;
    }
  };

  const update = () => {
    const nowMs = performance.now();
    if (activity) {
      const act = activity;
      // Sahne başka bir şeye geçtiyse (tur, panel...) etkinlik biter
      if (scene.inputBlocked && act.stage === 'walk') {
        scene.clearPath();
        finish();
        return;
      }
      if (act.stage !== 'do') {
        if (!scene.path) finish(); // yol kesildi
        return;
      }
      if (act.pose) {
        if (scene.pose !== act.pose) finish(); // gitar süresi doldu ya da kalktı
        return;
      }
      if (act.kind === 'coffee' && nowMs > act.next) {
        act.next = nowMs + 4600 * (calm() ? 1.5 : 1);
        scene.playOnce('sip');
        scene.steam?.emitParticleAt(153, 97, 4);
      }
      if (act.kind === 'window') scene.facing = 'up';
      if (nowMs > act.until) {
        if (act.kind === 'window') scene.facing = 'down';
        finish();
      }
      return;
    }
    if (busy()) {
      lastInput = nowMs;
      return;
    }
    if (nowMs - lastInput < wait) return;
    // gün dilimi modülüyle aynı saat (src/phase.js; geliştirmede ?saat= ile denenebilir)
    const hour = localHour();
    const night = hour >= 0 && hour < 6;
    let kind;
    if (night) kind = 'bed';
    else {
      const kinds = ['guitar', 'coffee', 'window'].filter((k) => k !== lastKind);
      kind = Phaser.Utils.Array.GetRandom(kinds);
    }
    if (!begin(kind)) reset();
  };

  scene.events.on('postupdate', update);
  scene.events.once('shutdown', () => {
    scene.events.off('postupdate', update);
    events.forEach((type) => window.removeEventListener(type, onInput, opts));
    cancel();
  });

  return {
    // geliştirme/deneme: etkinliği hemen başlatır
    start: (kind) => begin(kind),
    get activity() {
      return activity && { kind: activity.kind, stage: activity.stage };
    },
    get idleFor() {
      return performance.now() - lastInput;
    },
  };
}
