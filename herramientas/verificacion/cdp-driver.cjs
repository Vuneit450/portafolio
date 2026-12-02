/* Harness CDP mínimo sobre chrome-headless-shell (sin dependencias).
   Uso: const {launch, CDP} = require('./cdp-driver.cjs');
   Env: CHROME_HEADLESS_SHELL, CDP_PORT (9333), VERIF_PERFIL,
   VERIF_MINI_PROXY (por defecto ../mini-proxy.mjs), MINI_PROXY_PORT (18099).
   El mini-proxy unificado se levanta con PORT=MINI_PROXY_PORT. */
const { spawn } = require('child_process');
const fs = require('fs');

const CHROME = process.env.CHROME_HEADLESS_SHELL || require('path').join(process.env.HOME, '.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell');
const PORT = +(process.env.CDP_PORT || 9333);
const PROFILE = process.env.VERIF_PERFIL || '/tmp/gmf-cdp-profile';

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function waitHttp(url, tries = 60) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url); if (r.ok) return r; } catch (e) { /* aún no */ }
    await sleep(500);
  }
  throw new Error('sin DevTools en ' + url);
}

const MINI_PROXY = process.env.VERIF_MINI_PROXY || require('path').join(__dirname, '..', 'mini-proxy.mjs');
const MINI_PROXY_PORT = +(process.env.MINI_PROXY_PORT || 18099);

async function waitPort(port, tries = 40) {
  const net = require('net');
  for (let i = 0; i < tries; i++) {
    const ok = await new Promise(r => {
      const s = net.connect(port, '127.0.0.1');
      s.on('connect', () => { s.end(); r(true); });
      s.on('error', () => r(false));
    });
    if (ok) return true;
    await sleep(250);
  }
  return false;
}

async function launch() {
  // Matar instancias huérfanas de corridas anteriores: si un Chrome viejo
  // sigue en el puerto 9333, waitHttp lo encuentra y el driver se cuelga
  // de ESE Chrome (sin proxy) en vez del nuevo. El patrón con [l] evita
  // que pkill case con su propia línea de comandos.
  try { require('child_process').execSync('pkill -f "chrome-headless-shel[l]" || true', { stdio: 'ignore' }); } catch (e) {}
  try { require('child_process').execSync('pkill -f "mini-proxy.mj[s]" || true', { stdio: 'ignore' }); } catch (e) {}
  await sleep(800);
  const profile = PROFILE + '-' + Date.now();
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  // Mini-proxy local (patrón establecido): Chromium -> 127.0.0.1:18099 (sin
  // auth) -> proxy de egreso del VM (con auth del entorno). Sin él, el
  // headless shell da ERR_TUNNEL_CONNECTION_FAILED.
  const proxyProc = spawn('node', [MINI_PROXY], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, PORT: String(MINI_PROXY_PORT) } });
  let proxyErr = '';
  proxyProc.stderr.on('data', d => { proxyErr += d.toString(); });
  const proxyUp = await waitPort(MINI_PROXY_PORT);
  if (!proxyUp) throw new Error('mini-proxy no levantó: ' + proxyErr.slice(0, 300));
  const args = [
    '--headless', '--no-sandbox', '--hide-scrollbars',
    '--remote-debugging-port=' + PORT, '--user-data-dir=' + profile,
    '--window-size=1440,900',
    // WebGL por software (patrón del constructor): sin esto el piso cae al 2D.
    // --ignore-certificate-errors: el proxy de egreso hace MITM y el
    // headless shell no confía en su CA: sin él, three.js (CDN) no carga.
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--ignore-certificate-errors',
    '--proxy-server=http://127.0.0.1:' + MINI_PROXY_PORT,
    '--proxy-bypass-list=127.0.0.1,localhost',
    'about:blank'
  ];
  const proc = spawn(CHROME, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';
  proc.stderr.on('data', d => { stderr += d.toString(); });
  await waitHttp('http://127.0.0.1:' + PORT + '/json/version');
  return { proc, proxy: proxyProc };
}

function shutdown(h) {
  try { h.proc.kill(); } catch (e) {}
  try { h.proxy.kill(); } catch (e) {}
}

async function newTarget(url) {
  let r = await fetch('http://127.0.0.1:' + PORT + '/json/new?about:blank', { method: 'PUT' });
  if (!r.ok) r = await fetch('http://127.0.0.1:' + PORT + '/json/new?about:blank');
  const t = await r.json();
  return t;
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.openPromise = new Promise(r => { this.ws.onopen = r; });
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    this.handlers = {};
    this.consoleErrors = [];
    this.exceptions = [];
    this.failedRequests = [];
    this.httpErrors = [];
    this.intercepted = [];
    this.ws.onmessage = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id);
        this.pending.delete(m.id);
        if (m.error) reject(new Error(m.error.message + ' (' + JSON.stringify(m.error) + ')'));
        else resolve(m.result);
      } else if (m.method) {
        this.events.push(m);
        const h = this.handlers[m.method];
        if (h) { try { h(m.params || {}); } catch (e) { /* no romper el loop */ } }
      }
    };
  }
  on(method, fn) { this.handlers[method] = fn; }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.has(id)) { this.pending.delete(id); reject(new Error('timeout CDP ' + method)); }
      }, 60000);
    });
  }
  async eval(expr, awaitPromise = true) {
    const r = await this.send('Runtime.evaluate', {
      expression: expr, awaitPromise, returnByValue: true
    });
    if (r.exceptionDetails) {
      throw new Error('eval falló: ' + JSON.stringify(r.exceptionDetails).slice(0, 500) + ' :: ' + expr.slice(0, 200));
    }
    return r.result ? r.result.value : undefined;
  }
  async click(x, y) {
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await sleep(60);
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }
  async nav(url) {
    await this.send('Page.navigate', { url });
  }
  async waitFor(expr, timeoutMs = 20000, pollMs = 400) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeoutMs) {
      try { if (await this.eval(expr)) return true; } catch (e) { /* reintentar */ }
      await sleep(pollMs);
    }
    return false;
  }
  async enableCollectors() {
    await this.send('Page.enable');
    await this.send('Runtime.enable');
    await this.send('Log.enable');
    await this.send('Network.enable');
    this.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') this.consoleErrors.push(p.args.map(a => a.value || a.description || '').join(' '));
    });
    this.on('Runtime.exceptionThrown', (p) => {
      const d = p.exceptionDetails || {};
      this.exceptions.push((d.text || '') + ' ' + ((d.exception && d.exception.description) || ''));
    });
    this.on('Network.loadingFailed', (p) => {
      this.failedRequests.push((p.errorText || '') + ' ' + (p.type || ''));
    });
    this.on('Network.responseReceived', (p) => {
      if (p.response && p.response.status >= 400) {
        this.httpErrors.push(p.response.status + ' ' + p.response.url);
      }
    });
    this.on('Log.entryAdded', (p) => {
      const e = p.entry || {};
      if (e.level === 'error') this.consoleErrors.push('LOG: ' + (e.text || '') + ' ' + (e.url || ''));
    });
  }
  /* Intercepta y ABORTA (sin tocar la red) las peticiones que casen el patrón.
     Se usa para /api/bino-examen: el examen se prueba local, nunca se gasta
     un intento en vivo. Devuelve el contador de interceptadas. */
  async blockRequests(urlPattern) {
    await this.send('Fetch.enable', { patterns: [{ urlPattern, requestStage: 'Request' }] });
    this.on('Fetch.requestPaused', async (p) => {
      this.intercepted.push((p.request.method || '') + ' ' + p.request.url);
      try { await this.send('Fetch.failRequest', { requestId: p.requestId, errorReason: 'Failed' }); } catch (e) {}
    });
  }
  summary() {
    return {
      consoleErrors: this.consoleErrors,
      exceptions: this.exceptions,
      failedRequests: this.failedRequests,
      httpErrors: this.httpErrors,
      intercepted: this.intercepted
    };
  }
}

module.exports = { launch, shutdown, newTarget, CDP, sleep };
