import './secrets-book.css';
import { emit, on, SECRETS } from '../bridge.js';
import { pick } from '../i18n.js';
import S from './strings.js';
import { el } from './dom.js';
import { setLock } from './lock.js';

const GUARD_MS = 300; // açan dokunuşun "hayalet tıklaması" katmanı hemen kapatmasın

const T = {
  title: { tr: 'Sır defteri', en: 'Secrets book' },
  hint: {
    tr: 'Odadaki eşyalarla oynadıkça yeni sırlar açılır.',
    en: 'Play with things around the room to unlock more.',
  },
  done: { tr: 'Hepsini buldun. Tebrikler!', en: 'You found them all. Well done!' },
  locked: { tr: 'Henüz bulunmadı', en: 'Not found yet' },
};

// Bulunan sırların listesi: bulunanlar adıyla, kalanlar "???" olarak görünür.
// getFound(): bulunan sır kimliklerinin Set'i (hud.js tutar).
export function createSecretsBook(root, getFound) {
  const titleEl = el('h2', { class: 'panel-title', id: 'secrets-title' });
  const closeBtn = el('button', { type: 'button', class: 'bar-btn', onclick: () => close() }, '✕');
  const countEl = el('p', { class: 'sb-count' });
  const list = el('ul', { class: 'sb-list' });
  const hintEl = el('p', { class: 'sb-hint' });
  const body = el('div', { class: 'panel-body sb-body', tabindex: '0' }, countEl, list, hintEl);
  const win = el(
    'div',
    { class: 'panel sb-panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'secrets-title' },
    el('header', { class: 'panel-bar' }, titleEl, closeBtn),
    body,
  );
  const layer = el('div', { class: 'panel-layer sb-layer', hidden: true }, win);
  root.append(layer);

  let isOpen = false;
  let openedAt = 0;
  let lastFocus = null;

  function render() {
    const found = getFound();
    titleEl.textContent = pick(T.title);
    closeBtn.setAttribute('aria-label', pick(S.panels.close));
    closeBtn.title = pick(S.panels.close);
    countEl.textContent = `${found.size}/${SECRETS.length}`;
    list.replaceChildren(
      ...SECRETS.map((id) => {
        const has = found.has(id);
        return el(
          'li',
          { class: `sb-item${has ? ' is-found' : ''}` },
          el('span', { class: 'sb-mark', 'aria-hidden': 'true', text: has ? '★' : '?' }),
          el('span', { class: 'sb-name', text: has ? pick(S.secrets[id]) : '???' }),
          has ? null : el('span', { class: 'sr-only', text: pick(T.locked) }),
        );
      }),
    );
    hintEl.textContent = pick(found.size >= SECRETS.length ? T.done : T.hint);
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    openedAt = performance.now();
    lastFocus = document.activeElement;
    render();
    layer.hidden = false;
    setLock('overlay', true);
    emit('overlay:open', { id: 'secrets' });
    body.focus({ preventScroll: true });
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    layer.hidden = true;
    setLock('overlay', false);
    if (lastFocus instanceof HTMLElement && lastFocus !== document.body && lastFocus.isConnected) {
      lastFocus.focus({ preventScroll: true });
    }
    lastFocus = null;
    emit('overlay:closed', { id: 'secrets' });
  }

  layer.addEventListener('click', (event) => {
    if (event.target !== layer) return;
    if (performance.now() - openedAt < GUARD_MS) return;
    close();
  });
  window.addEventListener('keydown', (event) => {
    if (!isOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'Tab') {
      // Odak pencerede kalsın: gövde ve kapat düğmesi
      event.preventDefault();
      (document.activeElement === closeBtn ? body : closeBtn).focus();
    }
  });

  // Başka bir panel ya da tur başlarsa yol ver; açıkken bulunan sır listeye hemen eklensin
  on('panel:open', () => close());
  on('tour:state', (detail) => {
    if (detail && detail.active) close();
  });
  on('secret:found', () => {
    if (isOpen) queueMicrotask(render);
  });
  on('lang:changed', () => {
    if (isOpen) render();
  });

  return { open, close, isOpen: () => isOpen };
}
