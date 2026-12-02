// Ronda 3 — prueba de conectividad: ¿puede Chromium llegar a la Portada
// VIVA (GitHub Pages) y a los recursos del worker usando el proxy de egreso
// del VM (leído de process.env, nunca escrito en el archivo)?
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { loadPlaywright, chromeExe } = require('./lib-verificacion.cjs');
const { chromium } = loadPlaywright();

const EXE = chromeExe();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// El proxy de egreso vive en las variables de entorno del VM.
const envProxy = process.env.https_proxy || process.env.HTTPS_PROXY || '';
console.log('env proxy presente:', !!envProxy);
const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox', '--ignore-certificate-errors'] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, timezoneId: 'America/Mexico_City', proxy: { server: process.env.VERIF_PROXY || 'http://127.0.0.1:18099' } });
const page = await ctx.newPage();
const fails = [];
page.on('requestfailed', r => fails.push(r.url().slice(0, 110) + ' :: ' + (r.failure() || {}).errorText));
page.on('pageerror', e => fails.push('pageerror: ' + String(e).slice(0, 150)));
const t0 = Date.now();
try {
  const resp = await page.goto(process.env.VERIF_URL || 'https://vuneit450.github.io/portafolio/inter-atc-portada/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  console.log('goto status:', resp && resp.status(), '| ms:', Date.now() - t0);
} catch (e) { console.log('goto ERROR:', String(e).slice(0, 200)); }
await sleep(5000);
console.log('title:', await page.evaluate(() => document.title));
console.log('hero-sub:', await page.evaluate(() => { const h = document.getElementById('hero-sub'); return h ? h.textContent.slice(0, 80) : 'SIN hero-sub'; }));
console.log('loadEventEnd:', await page.evaluate(() => Math.round(performance.timing.loadEventEnd - performance.timing.navigationStart) + 'ms (0=sin disparar aún)'));
console.log('REDUCED:', await page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches), '| hidden:', await page.evaluate(() => document.hidden), '| programado:', await page.evaluate(() => window.__comite ? window.__comite.programado() : 'sin __comite'));
console.log('hero imgs:', JSON.stringify(await page.evaluate(() => Array.from(document.querySelectorAll('.hero-pj img')).map(i => ({ src: (i.getAttribute('src') || '').split('/').pop(), nw: i.naturalWidth, w: Math.round(i.getBoundingClientRect().width), disp: getComputedStyle(i).display })))));
console.log('fallos de red/página:', fails.length ? fails.join('\n  ') : 'ninguno');
await ctx.close(); await browser.close();
