// Recortes ampliados del área de escritorios (stage reparado vs baseline
// canónico) para juzgar la legibilidad de las plaquitas a 1440.
// Solo verificación: sin push/R2/PAT/navegador. Uso: node crop-piso2.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { loadPlaywright, chromeExe } = require('./lib-verificacion.cjs');
const { chromium } = loadPlaywright();
const EXE = chromeExe();
const ROOT = path.resolve(process.env.VERIF_RAIZ || 'stage/portafolio');
const CANON = process.env.VERIF_CANON || ''; // baseline canónico opcional
const VIVO = fs.readFileSync(process.env.VERIF_DATOS || 'tiktok-vivo.json');
const OUT = process.env.VERIF_SALIDA || path.join(process.cwd(), 'shots');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function serve(root, port) {
  const srv = http.createServer((req, res) => {
    const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  return new Promise((r) => srv.listen(port, '127.0.0.1', () => r(srv)));
}
const srv = await serve(ROOT, +(process.env.VERIF_PUERTO || 18082));
const srvC = CANON ? await serve(CANON, +(process.env.VERIF_PUERTO_CANON || 18086)) : null;
const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox', '--ignore-certificate-errors', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

async function crop(url, tag) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 3, timezoneId: 'America/Mexico_City', proxy: { server: process.env.VERIF_PROXY || 'http://127.0.0.1:18098', bypass: '127.0.0.1,localhost' } });
  const page = await ctx.newPage();
  await page.route(process.env.VERIF_RUTA_DATOS || '**/api/tiktok.json', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: VIVO }));
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  try { await page.waitForFunction(() => window.__tiktokVivo && window.__tiktokVivo.estado !== 'pendiente', { timeout: 30000 }); } catch {}
  await sleep(2500);
  const box = await page.evaluate(() => {
    const r = document.getElementById('scene-wrap').getBoundingClientRect();
    const pts = [];
    for (const a of window.__tiktok3d.asesores()) { const p = window.__posPantalla(a.id); if (p) pts.push({ x: r.left + p.x, y: r.top + p.y }); }
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    // área de escritorios + rótulos de la fila inferior (abajo ~90 px más)
    return { x: Math.max(0, Math.min(...xs) - 40), y: Math.max(0, Math.min(...ys) - 60), width: Math.max(...xs) - Math.min(...xs) + 80, height: Math.max(...ys) - Math.min(...ys) + 170 };
  });
  console.log(tag, 'bbox escritorios+rótulos:', JSON.stringify(box));
  for (let intento = 1; intento <= 3; intento++) {
    try {
      await page.screenshot({ path: `${OUT}/crop-${tag}-desks.png`, clip: box, animations: 'disabled', timeout: 90000 });
      break;
    } catch (e) { console.log(tag, 'crop intento', intento, 'falló:', String(e.message).slice(0, 80)); if (intento === 3) throw e; await sleep(2000); }
  }
  for (let intento = 1; intento <= 3; intento++) {
    try {
      await page.screenshot({ path: `${OUT}/full-${tag}-1440.png`, animations: 'disabled', timeout: 90000 });
      break;
    } catch (e) { console.log(tag, 'full intento', intento, 'falló:', String(e.message).slice(0, 80)); if (intento === 3) throw e; await sleep(2000); }
  }
  await ctx.close();
}
await crop('http://127.0.0.1:' + (process.env.VERIF_PUERTO || 18082) + '/' + (process.env.VERIF_PAGINA || 'piso-3d-tiktok/index.html'), 'stage');
if (CANON) await crop('http://127.0.0.1:' + (process.env.VERIF_PUERTO_CANON || 18086) + '/piso.html', 'baseline');
await browser.close();
srv.close(); if (srvC) srvC.close();
console.log('CROPS OK');
