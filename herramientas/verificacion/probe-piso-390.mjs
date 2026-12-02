import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { loadPlaywright, chromeExe } = require('./lib-verificacion.cjs');
const { chromium } = loadPlaywright();
const EXE = chromeExe();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox', '--ignore-certificate-errors'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'America/Mexico_City', proxy: { server: process.env.VERIF_PROXY || 'http://127.0.0.1:18098' } });
const page = await ctx.newPage();
await page.goto(process.env.VERIF_PISO_URL || 'https://vuneit450.github.io/portafolio/portafolio/piso-3d-tiktok/', { waitUntil: 'domcontentloaded', timeout: 60000 });
const N_ASESORES = +(process.env.VERIF_ASESORES || 22);
await page.waitForFunction((n) => window.__tiktok3d && window.__tiktok3d.asesores && window.__tiktok3d.asesores().length === n, N_ASESORES, { timeout: 40000 });
await sleep(2000);
const r = await page.evaluate(() => {
  const info = (sel) => {
    const n = document.querySelector(sel);
    if (!n) return sel + ': NO EXISTE';
    const b = n.getBoundingClientRect(); const cs = getComputedStyle(n);
    return sel + ': display=' + cs.display + ' vis=' + cs.visibility + ' rect=[' + Math.round(b.left) + ',' + Math.round(b.top) + ',' + Math.round(b.right) + ',' + Math.round(b.bottom) + '] txt=' + JSON.stringify(n.textContent.trim().replace(/\s+/g, ' ').slice(0, 90));
  };
  return ['header', '#sello-vivo', '#now-counts', '#leyenda', '.topbar', '#btn-proyeccion', '#scene-wrap'].map(info);
});
r.forEach((x) => console.log(x));
console.log('scrollW=' + (await page.evaluate(() => document.documentElement.scrollWidth)) + ' innerW=' + (await page.evaluate(() => window.innerWidth)));
await browser.close();
