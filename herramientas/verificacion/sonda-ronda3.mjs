// Ronda 3 — sonda estilo vivo REAL de la Portada animada (comité/Bino):
// URL viva o stage, red real, chat abierto todo el tiempo, muestreo cada
// 500 ms durante N segundos. Además simula qué habría visto un muestreador
// cada 10 s sobre el mismo registro fino.
// Fusiona:
//   - portada-animada-ronda3/work/sonda-ronda3.mjs (URL viva GitHub Pages)
//   - portada-animada-ronda3/work/sonda-ronda3-stage.mjs (stage local en
//     18140 + registro de ultimaRonda())
// Uso: node sonda-ronda3.mjs [vivo|stage] [duracion-segundos]
// Env: VERIF_URL (viva), VERIF_STAGE (dir del stage), VERIF_PUERTO_STAGE
// (18140), VERIF_PROXY (mini-proxy, 18099), VERIF_DURACION (210).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { loadPlaywright, chromeExe, sleep, staticServer } = require('./lib-verificacion.cjs');
const { chromium } = loadPlaywright();
const EXE = chromeExe();

const ENTORNO = process.argv[2] || 'vivo';
const DURACION_S = +(process.argv[3] || process.env.VERIF_DURACION || 210);
const PROXY = process.env.VERIF_PROXY || 'http://127.0.0.1:18099';
const URL_VIVA = process.env.VERIF_URL || 'https://vuneit450.github.io/portafolio/inter-atc-portada/';

let URL = URL_VIVA;
let srv = null;
if (ENTORNO === 'stage') {
  const STAGE = path.resolve(process.env.VERIF_STAGE || 'stage');
  const PORT_STAGE = +(process.env.VERIF_PUERTO_STAGE || 18140);
  srv = await staticServer(STAGE, PORT_STAGE);
  URL = 'http://127.0.0.1:' + PORT_STAGE + '/index.html';
} else if (ENTORNO !== 'vivo') {
  console.error('uso: node sonda-ronda3.mjs [vivo|stage] [duracion-segundos]');
  process.exit(2);
}

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox', '--ignore-certificate-errors'] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, timezoneId: 'America/Mexico_City', proxy: ENTORNO === 'stage' ? { server: PROXY, bypass: '127.0.0.1,localhost' } : { server: PROXY } });
const page = await ctx.newPage();
const errs = [];
const warns = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
page.on('console', (m) => {
  const t = m.text();
  if (m.type() === 'error') errs.push('console-error: ' + t.slice(0, 200));
  if (m.type() === 'warning' || t.indexOf('[comite]') >= 0) warns.push(t.slice(0, 200));
});
const fails = [];
page.on('requestfailed', (r) => fails.push(r.url().slice(0, 100) + ' :: ' + (r.failure() || {}).errorText));

const t0 = Date.now();
const stamp = () => ((Date.now() - t0) / 1000).toFixed(1) + 's';
await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction(() => { const h = document.getElementById('hero-sub'); return h && h.textContent.indexOf('asesores') >= 0; }, { timeout: 30000 });
console.log('[' + stamp() + '] datos pintados. loadEvent:', await page.evaluate(() => Math.round(performance.timing.loadEventEnd - performance.timing.navigationStart) + 'ms'));
console.log('[' + stamp() + '] REDUCED:', await page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches), '| hidden:', await page.evaluate(() => document.hidden), '| programado:', await page.evaluate(() => window.__comite ? window.__comite.programado() : 'sin __comite'));
console.log('[' + stamp() + '] build vivo tiene aviso ronda2:', await page.evaluate(() => document.documentElement.outerHTML.indexOf('ronda sin actores') >= 0));
await page.click('#bino-bubble');
await sleep(300);
console.log('[' + stamp() + '] chat abierto:', await page.evaluate(() => document.getElementById('bino-panel').hidden === false));
// Como hizo el usuario en vivo: mandar un mensaje al chat.
try {
  await page.fill('#bino-input', 'que puedes hacer');
  await page.click('#bino-enviar');
  console.log('[' + stamp() + '] mensaje enviado al chat');
  await sleep(8000);
  console.log('[' + stamp() + '] mensajes en chat:', await page.evaluate(() => document.getElementById('bino-messages').children.length));
} catch (e) { console.log('[' + stamp() + '] enviar mensaje FALLÓ (sigo):', String(e).slice(0, 120)); }

const muestras = []; // {t, actores, ult}
let lastActors = 0, rounds = 0, roundStarts = [], lastUlt = null;
const tEnd = Date.now() + DURACION_S * 1000;
while (Date.now() < tEnd) {
  const s = await page.evaluate(() => ({
    hidden: document.hidden,
    prog: window.__comite ? window.__comite.programado() : null,
    actores: document.querySelectorAll('.comite-actor').length,
    vistas: window.__binoV2 ? window.__binoV2.ciclo.vistas : null,
    ult: window.__comite ? window.__comite.ultimaRonda() : null,
  }));
  const t = (Date.now() - t0) / 1000;
  muestras.push({ t: +t.toFixed(1), a: s.actores, u: s.ult });
  if (s.actores > 0 && lastActors === 0) { rounds++; roundStarts.push(+t.toFixed(1)); console.log('[' + stamp() + '] >>> RONDA ' + rounds + ': actores=' + s.actores); }
  if (s.actores === 0 && lastActors > 0) console.log('[' + stamp() + '] <<< ronda terminó');
  if (s.ult && (!lastUlt || s.ult.t !== lastUlt.t)) { lastUlt = s.ult; console.log('[' + stamp() + '] ultimaRonda registrada: ' + JSON.stringify(s.ult)); }
  if (s.hidden) console.log('[' + stamp() + '] OJO: document.hidden=true prog=' + s.prog);
  lastActors = s.actores;
  await sleep(500);
}
console.log('[' + stamp() + '] FIN ' + DURACION_S + 's. rondas (actor>0):', rounds, '| inicios:', JSON.stringify(roundStarts));
// Simulación del muestreador cada 10 s sobre el registro fino.
const grid = [];
for (let gt = 10; gt <= DURACION_S; gt += 10) {
  const m = muestras.reduce((best, cur) => (Math.abs(cur.t - gt) < Math.abs(best.t - gt) ? cur : best), muestras[0]);
  grid.push({ gt, a: m.a, t: m.t, u: m.u });
}
const vistas10s = grid.filter((g) => g.a > 0).length;
console.log('Muestreo 10s: muestras con actor>0:', vistas10s, 'de', grid.length, '-> rondas que habría visto el observador en vivo:', vistas10s > 0 ? 'AL MENOS 1' : 'NINGUNA');
console.log('Muestreo 10s LEYENDO ultimaRonda(): rondas confirmables por el registro:', grid.filter((g) => g.u).length, 'de', grid.length, 'muestras ya ven una ronda registrada; ultimaRonda final:', JSON.stringify(grid[grid.length - 1].u));
const heroImgs = await page.evaluate(() => Array.from(document.querySelectorAll('.hero-pj img')).map((i) => ({ src: (i.getAttribute('src') || '').split('/').pop(), nw: i.naturalWidth, w: Math.round(i.getBoundingClientRect().width), disp: getComputedStyle(i).display })));
console.log('hero imgs:', JSON.stringify(heroImgs));
console.log('poolTamano:', await page.evaluate(() => window.__comite ? window.__comite.poolTamano() : 'sin __comite'), '| programado:', await page.evaluate(() => window.__comite ? window.__comite.programado() : 'sin __comite'), '| hidden:', await page.evaluate(() => document.hidden), '| vistas Bino:', await page.evaluate(() => window.__binoV2 ? window.__binoV2.ciclo.vistas : 'sin __binoV2'));
console.log('WARN console:', warns.length ? warns.join(' | ') : 'ninguno');
console.log('PAGEERRORS:', errs.length ? errs.join(' | ') : 'ninguno');
console.log('FALLOS RED:', fails.length ? fails.join('\n  ') : 'ninguno');
await ctx.close(); await browser.close(); if (srv) srv.close();
