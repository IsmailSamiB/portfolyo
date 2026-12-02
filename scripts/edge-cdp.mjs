// Uygulama ekran görüntüleri için küçük yardımcılar (sabah-images.mjs, mahallenin-genci-images.mjs kullanır).
// - serveDir: bir derleme klasörünü (dist) yalnızca okuyarak yerel bir portta sunar.
// - launchEdge: başsız Edge'i geçici bir profil ile açar, Chrome DevTools Protocol (CDP) üzerinden sayfa verir.
// Ek paket gerekmez: Node 22+ içindeki WebSocket kullanılır.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

export const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon',
};

// dist klasörünü sunar; bilinmeyen yollar index.html'e düşer (HashRouter için yeterli).
// Port doluysa (başka bir geliştirme sunucusu) sıradaki boş porta geçer; gerçek port server.port içindedir.
export async function serveDir(root, port, headers = {}) {
  for (let p = port; p < port + 30; p++) {
    try { const s = await listenOn(root, p, headers); s.port = p; return s; } catch (e) { if (e.code !== 'EADDRINUSE') throw e; }
  }
  throw new Error('Boş port bulunamadı: ' + port);
}

function listenOn(root, port, headers) {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = path.join(root, url);
    if (!file.startsWith(path.resolve(root))) { res.writeHead(403).end(); return; }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', ...headers });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, 'localhost', () => resolve(server));
  });
}

class Page {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.wait = new Map(); this.handlers = [];
    ws.addEventListener('message', (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.wait.has(m.id)) {
        const { res, rej } = this.wait.get(m.id); this.wait.delete(m.id);
        m.error ? rej(new Error(m.error.message)) : res(m.result);
      } else if (m.method) for (const h of this.handlers) h(m);
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((res, rej) => this.wait.set(id, { res, rej }));
  }
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  }
  // Seçiciye uyan (ya da metni içeren) öğe görünene dek bekler
  async waitFor(expr, timeout = 15000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) { if (await this.eval(`!!(${expr})`).catch(() => false)) return; await sleep(150); }
    throw new Error('Beklenen öğe gelmedi: ' + expr);
  }
  async goto(url, settle = 1200) {
    await this.send('Page.navigate', { url });
    await this.waitFor('document.readyState === "complete"');
    await sleep(settle);
  }
  // Sayfadaki görünür metni içeren ilk tıklanabilir öğeye gerçek fare tıklaması gönderir
  async clickText(text, selector = 'button, a, [role=button], [role=tab], label') {
    const box = await this.eval(`(() => {
      const t = ${JSON.stringify(text)};
      const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.offsetParent !== null && e.textContent.replace(/\\s+/g,' ').includes(t));
      if (!el) return null; el.scrollIntoView({ block: 'center' });
      const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    })()`);
    if (!box) throw new Error('Tıklanacak öğe yok: ' + text);
    await this.click(box.x, box.y);
  }
  async click(x, y) {
    for (const type of ['mousePressed', 'mouseReleased'])
      await this.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
  async key(key, code = key, keyCode = 0) {
    for (const type of ['keyDown', 'keyUp'])
      await this.send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: keyCode });
  }
  async screenshot(file, clip) {
    const r = await this.send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 } } : {}), captureBeyondViewport: false });
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  }
  async viewport(width, height, scale = 1, mobile = false) {
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile });
    if (mobile) await this.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  }
}

// Başsız Edge'i açar; { page, close } döner. Profil geçici klasörde, iş bitince silinir.
export async function launchEdge(port = 9333) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-shots-'));
  const proc = spawn(EDGE, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars',
    '--force-color-profile=srgb', '--lang=tr-TR', 'about:blank',
  ], { stdio: 'ignore' });
  let targets;
  for (let i = 0; i < 60; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.some((t) => t.type === 'page')) break; } catch { /* henüz açılmadı */ }
    await sleep(250);
  }
  const target = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  const page = new Page(ws);
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  await page.send('Network.enable');
  const close = async () => {
    try { await page.send('Browser.close'); } catch { /* zaten kapandı */ }
    ws.close(); proc.kill();
    await sleep(800);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* Edge dosyayı tutuyor olabilir */ }
  };
  return { page, close };
}
