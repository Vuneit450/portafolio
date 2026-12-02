// Sondas de Bino (chat) en la Portada servida en local.
// Fusiona:
//   - arreglos-tiktok/verificacion/probe-bino-fichas.mjs (preguntas de ficha)
//   - arreglos-tiktok/verificacion/probe-post-err.mjs (atribución de los
//     «Failed to load resource: net::ERR_FAILED» de consola: 1 POST abortado
//     a /api/bino-examen = 1 eco; la navegación Tableau abortada NO deja eco)
// Uso: node probe-bino.mjs [fichas|post-err] [raiz-stage]
// Env: VERIF_RAIZ, VERIF_DATOS (JSON vivo), VERIF_PUERTO (18085),
// VERIF_PROXY (mini-proxy, 18098), VERIF_PAGINA, VERIF_RUTA_DATOS,
// VERIF_PREGUNTAS (JSON con la lista de preguntas del modo fichas).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { loadPlaywright, chromeExe, sleep, staticServer } = require('./lib-verificacion.cjs');
const { chromium } = loadPlaywright();
const EXE = chromeExe();

const MODO = process.argv[2] || 'fichas';
const ROOT = path.resolve(process.env.VERIF_RAIZ || process.argv[3] || 'stage/portafolio');
const VIVO = fs.readFileSync(process.env.VERIF_DATOS || 'tiktok-vivo.json');
const PORT = +(process.env.VERIF_PUERTO || 18085);
const PAGINA = process.env.VERIF_PAGINA || 'tiktok-portada/index.html';
const PREGUNTAS = process.env.VERIF_PREGUNTAS
  ? JSON.parse(process.env.VERIF_PREGUNTAS)
  : ['José Arturo de Jesús Pérez', 'Laura Aragón', 'qué misiones hay', 'semáforo'];

const srv = await staticServer(ROOT, PORT);
const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox', '--ignore-certificate-errors'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'America/Mexico_City', proxy: { server: process.env.VERIF_PROXY || 'http://127.0.0.1:18098', bypass: '127.0.0.1,localhost' } });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 120)); });
await page.route(process.env.VERIF_RUTA_DATOS || '**/api/tiktok.json', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: VIVO }));
await page.route('**/api/bino-examen*', (route) => route.abort());
await page.route('**/api/bino-chat*', (route) => route.abort());
await page.goto('http://127.0.0.1:' + PORT + '/' + PAGINA, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__tiktokPortada && window.__tiktokPortada.datos, { timeout: 25000 });
await sleep(1200);

if (MODO === 'fichas') {
  await page.click('#bino-bubble');
  await page.waitForSelector('#bino-panel:not([hidden])', { timeout: 8000 });
  async function preguntar(q) {
    await page.fill('#bino-input', q);
    await page.keyboard.press('Enter');
    await sleep(700);
    const txt = await page.evaluate(() => {
      const msgs = [...document.querySelectorAll('#bino-messages > *')];
      return msgs.length ? msgs[msgs.length - 1].textContent : '';
    });
    console.log('Q:', q, '\nA:', txt.replace(/\s+/g, ' ').slice(0, 500), '\n---');
  }
  for (const q of PREGUNTAS) await preguntar(q);
} else if (MODO === 'post-err') {
  // Atribución: ¿de dónde salen los ecos «Failed to load resource»?
  console.log('antes del POST:', JSON.stringify(errs));
  for (let i = 1; i <= 2; i++) {
    await page.evaluate(() => fetch('https://biblioteca.jesusjonathan171.workers.dev/api/bino-examen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then((r) => r.ok).catch(() => false));
    await sleep(800);
    console.log('después de ' + i + ' POST abortado(s):', JSON.stringify(errs));
  }
  console.log('Conclusión esperada: 1 POST abortado = 1 eco en consola.');
} else {
  console.error('uso: node probe-bino.mjs [fichas|post-err] [raiz-stage]');
  process.exit(2);
}
console.log('pageerrors:', JSON.stringify(errs));
await browser.close(); srv.close();
