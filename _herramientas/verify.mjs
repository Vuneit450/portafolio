// Verificación GENERICA headless de un Piso 3D (staging).
// Servidor local (index.html + JSON base) + mini-proxy opcional para los CDN
// (three.js, fuentes) + Playwright headless shell.
// Uso: node verify.mjs --json ../base/gmf.json [--dir ..] [--port 18101]
//        [--driver <modulo-playwright.mjs>] [--proxy <mini-proxy.mjs>]
//        [--exe <chrome-headless-shell>] [--vivo-global __gmfVivo]
//        [--vivo-url-global __GMF_VIVO_URL] [--gl]
//   (--gl reintenta WebGL con swiftshader)
//
// Patrón extraído de las 3 copias por campaña (GMF / TikTok / Total Play,
// ~/workspace/modelo-inter-x3/*-construccion/piso-3d-*/build/verify.mjs,
// 328-423 líneas c/u). Las copias comparten el arnés (servidor local,
// mini-proxy, lanzamiento de Chromium, secciones vivo / foto-fija /
// reduced-motion, conteo PASS/FAIL) y difieren en DOS cosas que aquí se
// parametrizan o se recortan:
//
// 1. RUTAS ABSOLUTAS DEL WORKSPACE (el bloqueante conocido): las copias
//    importaban Playwright con createRequire() desde la ruta absoluta
//    ~/workspace/estres-examen/work/f3-driver.mjs (ese archivo solo servía
//    como ancla para resolver 'playwright-core' desde su node_modules) y
//    fijaban DIR, BASE_JSON, EXE y el mini-proxy con rutas absolutas.
//    Aquí todo es parámetro o relativo:
//      --driver  módulo .mjs junto a una instalación de playwright-core
//                (o F3_DRIVER). Si se omite, se intenta resolver
//                'playwright-core' desde este mismo script.
//      --dir     directorio del piso (por defecto: el padre de build/).
//      --json    JSON base de la campaña (obligatorio).
//      --proxy   mini-proxy para CDN (o MINI_PROXY). Opcional: sin él se
//                avisa y se sigue; los CDN pueden fallar y las secciones
//                A3/A4 lo reportan.
//      --exe     chrome-headless-shell (o CHROME_HEADLESS_SHELL).
// 2. LAS 44 ASERCIONES POR CAMPAÑA (A1-A44, B1-B6, C1 en la copia GMF:
//    "38 gestores", Top 5 con IDs concretos, umbrales 80/60, zonas 9/9/20,
//    nombres de gestores...): NO son generalizables sin reescribir el
//    verificador por campaña. Este genérico trae solo las aserciones que
//    valen para cualquier campaña (estado vivo, sello, cero errores de
//    consola/JS, cero fallos de red, foto fija con fetch roto,
//    reduced-motion). Cada campaña añade sus aserciones propias en su
//    verify (puede copiar este archivo y extender las secciones A/B/C).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

// ---- argumentos ----
const args = new Map();
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a === '--gl') { args.set('gl', true); continue; }
  if (a.startsWith('--') && i + 1 < process.argv.length) { args.set(a.slice(2), process.argv[++i]); }
  else { console.error('argumento no reconocido: ' + a); process.exit(2); }
}
const DIR = path.resolve(args.get('dir') || path.join(HERE, '..'));
const BASE_JSON = args.get('json')
  ? path.resolve(args.get('json'))
  : null;
if (!BASE_JSON) {
  console.error('Falta --json <base.json> (JSON base de la campaña).');
  console.error('Uso: node verify.mjs --json ../base/gmf.json [--dir ..] [--port 18101]');
  process.exit(2);
}
const JSON_ROUTE = '/' + (args.get('json-route') || path.basename(BASE_JSON));
const PORT = Number(args.get('port') || 18101);
const VIVO_GLOBAL = args.get('vivo-global') || '__vivo';
const VIVO_URL_GLOBAL = args.get('vivo-url-global') || '__VIVO_URL';
const EXE = args.get('exe') || process.env.CHROME_HEADLESS_SHELL ||
  (process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell');
const PROXY_SCRIPT = args.get('proxy') || process.env.MINI_PROXY || null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- Playwright: --driver (o F3_DRIVER) o resolución local ----
let chromium;
{
  const driverPath = args.get('driver') || process.env.F3_DRIVER || null;
  const anchor = driverPath ? path.resolve(driverPath) : fileURLToPath(import.meta.url);
  try {
    ({ chromium } = createRequire(anchor)('playwright-core'));
  } catch (e) {
    console.error('No se pudo resolver playwright-core desde ' + anchor);
    console.error('Pasa --driver <modulo .mjs junto a playwright-core> o define F3_DRIVER.');
    console.error('(Antes: createRequire("/home/hatch/workspace/estres-examen/work/f3-driver.mjs") — ruta absoluta no portable.)');
    process.exit(2);
  }
}

let pass = 0, fail = 0;
const results = [];
function check(name, ok, extra = '') {
  if (ok) { pass++; results.push('PASS ' + name + (extra ? ' — ' + extra : '')); }
  else { fail++; results.push('FAIL ' + name + (extra ? ' — ' + extra : '')); }
  console.log(results[results.length - 1]);
}

// --- servidor local ---
const server = http.createServer((req, res) => {
  if (req.url === JSON_ROUTE) {
    res.writeHead(200, { 'content-type': 'application/json' });
    fs.createReadStream(BASE_JSON).pipe(res);
    return;
  }
  if (req.url === '/' || req.url === '/index.html') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    fs.createReadStream(path.join(DIR, 'index.html')).pipe(res);
    return;
  }
  res.writeHead(404); res.end('no');
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
console.log('servidor local en 127.0.0.1:' + PORT + ' (piso: ' + DIR + ', datos: ' + JSON_ROUTE + ')');

// --- mini-proxy (CDN), opcional ---
let proxy = null;
if (PROXY_SCRIPT) {
  proxy = spawn('node', [PROXY_SCRIPT], { stdio: ['ignore', 'pipe', 'pipe'] });
  let proxyUp = false;
  proxy.stdout.on('data', (d) => { if (String(d).includes('mini-proxy en')) proxyUp = true; });
  proxy.stderr.on('data', (d) => console.log('[proxy-err]', String(d).slice(0, 200)));
  for (let i = 0; i < 50 && !proxyUp; i++) await sleep(100);
  console.log('mini-proxy:', proxyUp ? 'arriba' : 'NO LEVANTÓ (los CDN pueden fallar)');
} else {
  console.log('mini-proxy: no configurado (--proxy o MINI_PROXY); los CDN pueden fallar');
}

const glArgs = args.get('gl')
  ? ['--no-sandbox', '--ignore-certificate-errors', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  : ['--no-sandbox', '--ignore-certificate-errors'];
const browser = await chromium.launch({ executablePath: EXE, args: glArgs });

async function newPage(vivoUrl, extraCtx = {}) {
  const ctx = await browser.newContext({
    viewport: { width: 1600, height: 900 },
    timezoneId: 'America/Mexico_City',
    proxy: { server: 'http://127.0.0.1:18099', bypass: '127.0.0.1,localhost' },
    ...extraCtx,
  });
  const page = await ctx.newPage();
  const errs = [], fails = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('console-error: ' + m.text().slice(0, 300)); });
  page.on('requestfailed', (r) => fails.push(r.url().slice(0, 120) + ' :: ' + (r.failure() || {}).errorText));
  await page.addInitScript(({ u, k }) => { window[k] = u; }, { u: vivoUrl, k: VIVO_URL_GLOBAL });
  await page.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  return { ctx, page, errs, fails };
}
const ev = (page, fn, ...args2) => page.evaluate(fn, ...args2);
const vivoUrl = 'http://127.0.0.1:' + PORT + JSON_ROUTE;
async function waitVivo(page) {
  await page.waitForFunction((k) => window[k] && window[k].estado !== 'pendiente', VIVO_GLOBAL, { timeout: 30000 });
}

// ================= A. Datos en vivo =================
{
  const { ctx, page, errs, fails } = await newPage(vivoUrl);
  await waitVivo(page);
  await sleep(2500); // escena 3D / plano 2D + primer render
  const estado = await ev(page, (k) => window[k], VIVO_GLOBAL);
  check('A1 estado vivo', estado.estado === 'vivo', JSON.stringify(estado));
  const sello = await ev(page, () => {
    const el = document.getElementById('sello-vivo');
    return el ? el.textContent : '';
  });
  check('A2 sello presente', sello.length > 0, sello);
  const modo = await ev(page, () => (window.__modoEscena ? window.__modoEscena() : 'sin-hook'));
  console.log('    modo escena:', modo);
  fs.mkdirSync(path.join(DIR, 'build'), { recursive: true });
  await page.screenshot({ path: path.join(DIR, 'build', 'verify-shot-1600.png') });
  check('A3 cero errores de consola/JS en vivo', errs.length === 0, errs.join(' | ').slice(0, 400));
  check('A4 cero fallos de red en vivo', fails.length === 0, fails.join(' | ').slice(0, 400));
  await ctx.close();
}

// ================= B. Foto fija (fetch roto) =================
{
  const { ctx, page, errs } = await newPage('http://127.0.0.1:' + PORT + '/no-existe.json');
  await waitVivo(page);
  await sleep(2000);
  const estado = await ev(page, (k) => window[k], VIVO_GLOBAL);
  check('B1 fetch roto -> foto-fija', estado.estado === 'foto-fija', JSON.stringify(estado));
  // El único error esperado es el 404 del fetch roto que dispara la foto fija.
  check('B2 cero errores en foto fija salvo el 404 intencional',
    errs.every((e) => e.includes('no-existe.json') || e.includes('404')), errs.join(' | ').slice(0, 400));
  await ctx.close();
}

// ================= C. Reduced motion =================
{
  const { ctx, page, errs } = await newPage(vivoUrl, { reducedMotion: 'reduce' });
  await waitVivo(page);
  await sleep(2000);
  const estado = await ev(page, (k) => window[k], VIVO_GLOBAL);
  check('C1 reduced-motion: carga y 0 errores', estado.estado !== 'pendiente' && errs.length === 0,
    'estado=' + estado.estado + ' errs=' + errs.join('|'));
  await ctx.close();
}

await browser.close();
server.close();
if (proxy) proxy.kill();
console.log('\n==== RESULTADO: ' + pass + ' PASS, ' + fail + ' FAIL ====');
console.log('(Aserciones por campaña — conteos, IDs, Top 5, umbrales — van en el verify de cada campaña.)');
process.exit(fail ? 1 : 0);
