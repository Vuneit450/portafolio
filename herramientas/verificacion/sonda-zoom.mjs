// Sonda: ¿tras acercar (rueda / Enfocar) las plaquitas se leen?
// Solo verificación. Uso: node sonda-zoom2.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { loadPlaywright, chromeExe } = require('./lib-verificacion.cjs');
const { chromium } = loadPlaywright();
const EXE = chromeExe();
const ROOT = path.resolve(process.env.VERIF_RAIZ || 'stage/portafolio');
const VIVO = fs.readFileSync(process.env.VERIF_DATOS || 'tiktok-vivo.json');
const OUT = process.env.VERIF_SALIDA || path.join(process.cwd(), 'shots');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => srv.listen(+(process.env.VERIF_PUERTO || 18083), '127.0.0.1', r));
const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox', '--ignore-certificate-errors', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, timezoneId: 'America/Mexico_City', proxy: { server: process.env.VERIF_PROXY || 'http://127.0.0.1:18098', bypass: '127.0.0.1,localhost' } });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 150)));
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 150)); });
await page.route(process.env.VERIF_RUTA_DATOS || '**/api/tiktok.json', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: VIVO }));
await page.goto('http://127.0.0.1:' + (process.env.VERIF_PUERTO || 18083) + '/' + (process.env.VERIF_PAGINA || 'piso-3d-tiktok/index.html'), { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction(() => window.__tiktokVivo && window.__tiktokVivo.estado !== 'pendiente', { timeout: 30000 });
await sleep(2000);
const span = () => page.evaluate(() => {
  const r = document.getElementById('scene-wrap').getBoundingClientRect();
  const pts = [];
  for (const a of window.__tiktok3d.asesores()) { const p = window.__posPantalla(a.id); if (p) pts.push({ x: r.left + p.x, y: r.top + p.y }); }
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  return { n: pts.length, spanX: Math.round(Math.max(...xs) - Math.min(...xs)), spanY: Math.round(Math.max(...ys) - Math.min(...ys)) };
});
console.log('inicial:', JSON.stringify(await span()));
// 1) zoom de rueda sobre el centro del piso (4 pasos)
const c = await page.evaluate(() => { const r = document.getElementById('scene-wrap').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
for (let i = 0; i < 4; i++) { await page.mouse.move(c.x, c.y); await page.mouse.wheel(0, -600); await sleep(500); }
console.log('tras rueda x4:', JSON.stringify(await span()));
await page.screenshot({ path: `${OUT}/zoom-rueda.png`, timeout: 90000, animations: 'disabled' });
// 2) Enfocar en el piso (ficha José Arturo -> botón Enfocar)
await page.evaluate(() => window.__tiktok3d.abrirFichaPorLogin('byjesusperez.ddwl'));
await sleep(1200);
await page.click('[data-accion="enfocar"]');
await sleep(1500);
console.log('tras Enfocar (José Arturo):', JSON.stringify(await span()));
await page.screenshot({ path: `${OUT}/zoom-enfocar.png`, timeout: 90000, animations: 'disabled' });
console.log('errores:', JSON.stringify(errs));
await browser.close(); srv.close();
