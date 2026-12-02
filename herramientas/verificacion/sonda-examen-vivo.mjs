import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { loadPlaywright, chromeExe } = require('./lib-verificacion.cjs');
const { chromium } = loadPlaywright();
const EXE = chromeExe();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox', '--ignore-certificate-errors'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'America/Mexico_City', proxy: { server: process.env.VERIF_PROXY || 'http://127.0.0.1:18098' } });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR:', String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE-ERR:', m.text().slice(0, 200)); });
await page.goto(process.env.VERIF_PORTADA || 'https://vuneit450.github.io/portafolio/portafolio/tiktok-portada/', { waitUntil: 'domcontentloaded', timeout: 60000 });
for (let i = 0; i < 6; i++) {
  await sleep(2000);
  const s = await page.evaluate(() => ({
    readyState: document.readyState,
    vivo: window.__tiktokVivo,
    tiktokExamen: !!window.TIKTOK_EXAMEN,
    overlayOn: document.getElementById('bino-examen') ? document.getElementById('bino-examen').classList.contains('on') : null,
    exNombre: !!document.getElementById('ex-nombre'),
    exCardHtml: (document.getElementById('ex-card') || {}).innerHTML ? document.getElementById('ex-card').innerHTML.slice(0, 150) : null,
  }));
  console.log(i * 2 + 's:', JSON.stringify(s));
}
await browser.close();
