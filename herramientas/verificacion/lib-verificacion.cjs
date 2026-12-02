/* Utilidades compartidas por los verificadores Playwright de
   herramientas/verificacion/ (extraídas de verificar-portada2.mjs y
   verificar-piso2.mjs, que repetían este bloque literal).
   Uso desde .mjs:
     const require = createRequire(import.meta.url);
     const { loadPlaywright, chromeExe, sleep, staticServer, makeChecker, OVERFLOW_FN } = require('./lib-verificacion.cjs');
   Uso desde .cjs: require('./lib-verificacion.cjs').
   Env:
     PLAYWRIGHT_CORE_PATH: ruta al package.json de playwright-core
       (por defecto se intenta require('playwright-core') y si no existe,
       ~/.playwright-node/node_modules/playwright-core/package.json).
     CHROME_HEADLESS_SHELL: ruta al chrome-headless-shell
       (por defecto ~/.cache/ms-playwright/chromium_headless_shell-1243/...). */
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const { createRequire } = require('node:module');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function loadPlaywright() {
  try { return require('playwright-core'); } catch (e) { /* seguir */ }
  const anchor = process.env.PLAYWRIGHT_CORE_PATH
    || path.join(process.env.HOME || '', '.playwright-node', 'node_modules', 'playwright-core', 'package.json');
  return createRequire(anchor)('playwright-core');
}

function chromeExe() {
  return process.env.CHROME_HEADLESS_SHELL
    || path.join(process.env.HOME || '', '.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell');
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp' };

/* Sirve un directorio en 127.0.0.1:port. Resuelve con el servidor. */
function staticServer(root, port) {
  const srv = http.createServer((req, res) => {
    const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  return new Promise((r) => srv.listen(port, '127.0.0.1', () => r(srv)));
}

/* Contador PASS/FAIL compartido. Uso:
   const c = makeChecker(); c.check('nombre', cond, extra); ... c.resumen('TITULO'); process.exit(c.fail ? 1 : 0); */
function makeChecker() {
  let pass = 0, fail = 0;
  const fails = [];
  function check(n, cond, extra) {
    if (cond) { pass++; console.log('PASS', n); }
    else { fail++; fails.push(n + (extra ? ' :: ' + String(extra).slice(0, 400) : '')); console.log('FAIL', n, extra ? ':: ' + String(extra).slice(0, 400) : ''); }
  }
  function resumen(titulo) {
    console.log('\n=== RESUMEN ' + titulo + ': ' + pass + ' PASS, ' + fail + ' FAIL ===');
    if (fails.length) console.log('FAILs:\n- ' + fails.join('\n- '));
    return { pass, fail };
  }
  return { check, resumen, get pass() { return pass; }, get fail() { return fail; } };
}

/* Detecta overflow horizontal: elementos fuera del viewport que no están
   dentro de un contenedor con scroll horizontal. Se pasa a page.evaluate. */
const OVERFLOW_FN = () => {
  const vw = window.innerWidth;
  const out = { vw, scrollW: document.documentElement.scrollWidth, offenders: [] };
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (r.right > vw + 1 || r.left < -1) {
      let p = el.parentElement, scrollable = false;
      while (p) { const c = getComputedStyle(p); if (/(auto|scroll)/.test(c.overflowX)) { scrollable = true; break; } p = p.parentElement; }
      if (!scrollable) out.offenders.push({ tag: el.tagName, cls: String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '').slice(0, 30), text: (el.textContent || '').trim().slice(0, 40), left: Math.round(r.left), right: Math.round(r.right) });
    }
  }
  out.offenders = out.offenders.slice(0, 8);
  return out;
};

/* Argumentos de lanzamiento del headless shell usados por todos los
   verificadores Playwright (WebGL por software + ignorar el certificado
   del proxy de egreso, que hace MITM). */
function launchArgs(extra) {
  return ['--no-sandbox', '--ignore-certificate-errors', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'].concat(extra || []);
}

module.exports = { sleep, loadPlaywright, chromeExe, staticServer, makeChecker, OVERFLOW_FN, launchArgs, MIME };
