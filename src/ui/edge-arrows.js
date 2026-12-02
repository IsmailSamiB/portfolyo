import { el } from './dom.js';

// Ekran dışında kalan ipuçlarına (bölüm "!"leri, defter, arcade) ekran kenarında küçük pixel oklar.
// Oda sahnesi her karede konumları verir; yalnızca değişen değerler DOM'a yazılır.
// Oklar tuvaldeki dokunmanın kısayoludur (eşyaya dokunmakla aynı iş): ekran okuyucudan gizlenir, sekmeyle odaklanmaz.

// 5×9 pixel ok (sağa bakar): koyu çerçeve, krem iç. Ok ve simge 3 kat büyütülür (tam sayı ölçek, keskin kenar)
const SCALE = 3;
const ARROW = ['X....', 'XX...', 'XcX..', 'XccX.', 'XcccX', 'XccX.', 'XcX..', 'XX...', 'X....'];
const ARROW_SVG = (() => {
  const fill = { X: '#3a2a2a', c: '#f6ebcd' };
  let rects = '';
  ARROW.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (fill[ch]) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${fill[ch]}"/>`;
    });
  });
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="5" height="9" viewBox="0 0 5 9" shape-rendering="crispEdges">${rects}</svg>`)}`;
})();

export function createEdgeArrows(root, { onPick }) {
  const layer = el('div', { class: 'edge-arrows', 'aria-hidden': 'true' });
  root.append(layer);
  const nodes = new Map();

  function node(item) {
    let entry = nodes.get(item.id);
    if (entry) return entry;
    const button = el(
      'button',
      {
        type: 'button',
        class: 'edge-arrow',
        tabindex: '-1',
        hidden: true,
        onclick: (event) => {
          event.preventDefault();
          onPick(item.id);
        },
      },
      el('img', { class: 'edge-arrow-tip', src: ARROW_SVG, alt: '', width: 5 * SCALE, height: 9 * SCALE, draggable: 'false' }),
      el('img', { class: 'edge-arrow-icon', src: item.icon.src, alt: '', width: item.icon.w * SCALE, height: item.icon.h * SCALE, draggable: 'false' }),
    );
    layer.append(button);
    entry = { button, side: '', x: NaN, y: NaN };
    nodes.set(item.id, entry);
    return entry;
  }

  return {
    // items: [{ id, icon: { src, w, h }, side: 'left'|'right'|'top'|'bottom', x, y }] (CSS px, ok ucunun ortası)
    update(items) {
      const shown = new Set();
      for (const item of items) {
        const entry = node(item);
        shown.add(item.id);
        const x = Math.round(item.x);
        const y = Math.round(item.y);
        if (entry.side !== item.side) {
          entry.button.dataset.side = item.side;
          entry.side = item.side;
        }
        if (entry.x !== x || entry.y !== y) {
          entry.button.style.transform = `translate(${x}px, ${y}px)`;
          entry.x = x;
          entry.y = y;
        }
        if (entry.button.hidden) entry.button.hidden = false;
      }
      for (const [id, entry] of nodes) {
        if (!shown.has(id) && !entry.button.hidden) entry.button.hidden = true;
      }
    },
    hide() {
      for (const entry of nodes.values()) if (!entry.button.hidden) entry.button.hidden = true;
    },
    destroy() {
      layer.remove();
      nodes.clear();
    },
  };
}
