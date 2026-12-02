// Ángulo 1 (parte 5) — Examen en la Portada en vivo, respondiendo POR TEXTO
// (las opciones se barajan con Math.random en cada generación; el índice no
// se puede reutilizar entre generaciones). Intento 1: fallar Q1 -> 4/5.
// Intento 2: gráfico por pregunta (esperar a que termine el conteo) + 5/5.
// POST a /api/bino-examen abortados.
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { loadPlaywright, chromeExe } = require('./lib-verificacion.cjs');
const { chromium } = loadPlaywright();
const EXE = chromeExe();
const OUT = process.env.VERIF_SALIDA || path.join(process.cwd(), 'shots');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PORTADA = process.env.VERIF_PORTADA || 'https://vuneit450.github.io/portafolio/portafolio/tiktok-portada/?examen=ya';
function log(...a) { console.log(a.join(' ')); }

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox', '--ignore-certificate-errors'] });
const OVERFLOW_FN = () => {
  const vw = window.innerWidth;
  const out = { vw, scrollW: document.documentElement.scrollWidth, offenders: [], clipped: [] };
  const els = document.querySelectorAll('body *');
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (r.right > vw + 1 || r.left < -1) {
      let p = el.parentElement, scrollable = false;
      while (p) { const c = getComputedStyle(p); if (/(auto|scroll)/.test(c.overflowX)) { scrollable = true; break; } p = p.parentElement; }
      if (!scrollable) out.offenders.push({ tag: el.tagName, cls: String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '').slice(0, 50), id: el.id || '', text: (el.textContent || '').trim().slice(0, 70), left: Math.round(r.left), right: Math.round(r.right) });
    }
  }
  for (const el of els) {
    if (el.children.length) continue;
    if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX === 'hidden')
      out.clipped.push({ tag: el.tagName, cls: String(el.className || '').slice(0, 50), text: (el.textContent || '').trim().slice(0, 70), sw: el.scrollWidth, cw: el.clientWidth });
  }
  out.offenders = out.offenders.slice(0, 25); out.clipped = out.clipped.slice(0, 25);
  return out;
};
function reportOverflow(name, o) {
  log(`--- overflow ${name}: vw=${o.vw} scrollW=${o.scrollW} -> ${o.scrollW > o.vw + 1 ? 'SI' : 'no'}`);
  if (o.offenders.length) o.offenders.forEach((x) => log('    fuera: ' + JSON.stringify(x))); else log('    elementos fuera: ninguno');
  if (o.clipped.length) o.clipped.forEach((x) => log('    recortado: ' + JSON.stringify(x))); else log('    texto recortado: ninguno');
}

// responde una pregunta por TEXTO de opción; devuelve el texto elegido
async function responderPorTexto(page, correctaTexto, fallar) {
  const ops = await page.evaluate(() => Array.from(document.querySelectorAll('.ex-op')).map((b, i) => ({ i, t: b.textContent.trim() })));
  let elegido;
  if (fallar) elegido = ops.find((o) => o.t !== correctaTexto);
  else elegido = ops.find((o) => o.t === correctaTexto);
  if (!elegido) { log('  NO se encontró la opción buscada. Opciones: ' + JSON.stringify(ops)); return null; }
  await page.click(`.ex-op[data-i="${elegido.i}"]`);
  return elegido.t;
}

const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'America/Mexico_City', proxy: { server: process.env.VERIF_PROXY || 'http://127.0.0.1:18098' } });
const page = await ctx.newPage();
const errs = [], fails = [];
page.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console-error: ' + m.text().slice(0, 300)); });
page.on('requestfailed', (r) => fails.push(r.url().slice(0, 130) + ' :: ' + (r.failure() || {}).errorText));
page.on('crash', () => errs.push('PAGE CRASH'));
const binoReqs = [];
await page.route('**/api/bino-examen*', async (route) => {
  const req = route.request();
  binoReqs.push(req.method());
  if (req.method() === 'POST') { log('POST a bino-examen ABORTADO (no se gasta intento)'); await route.abort(); }
  else await route.continue();
});
await page.goto(PORTADA, { waitUntil: 'domcontentloaded', timeout: 60000 });
try { await page.waitForFunction(() => window.__tiktokVivo && window.__tiktokVivo.estado !== 'pendiente', { timeout: 25000 }); } catch (e) { log('examen: vivo no resolvió'); }
await page.waitForSelector('#ex-nombre', { timeout: 15000 });
await sleep(400);
const qs1 = await page.evaluate(() => window.TIKTOK_EXAMEN.generarPreguntas(window.__tiktokPortada.datos).map((p) => ({ id: p.id, texto: p.texto, correctaTexto: p.opciones[p.correcta] })));
log('ronda1: ' + JSON.stringify(qs1.map((q) => q.id + '=' + q.correctaTexto)));
await page.fill('#ex-nombre', 'Prueba Estres');
await page.click('#ex-empezar');
await page.waitForSelector('#ex-empezar-2', { timeout: 15000 });
await page.click('#ex-empezar-2');
await page.waitForSelector('.ex-preg', { timeout: 20000 });
await sleep(300);
for (let i = 0; i < 5; i++) {
  const q = await page.evaluate(() => ({ texto: document.querySelector('.ex-preg').textContent, prog: document.querySelector('.ex-prog').textContent, fuente: document.querySelector('.ex-fuente').textContent, hayGrafico: !!document.getElementById('ex-ver-grafico') }));
  const esp = qs1.find((x) => x.texto === q.texto);
  if (!esp) { log('INTENTO1 Q' + (i + 1) + ': NO coincide: ' + q.texto); break; }
  const elegido = await responderPorTexto(page, esp.correctaTexto, i === 0);
  log(`INTENTO1 Q${i + 1} [${esp.id}] ${q.prog} | graficoBtn=${q.hayGrafico} | fuente=${q.fuente} | elijo ${JSON.stringify(elegido)} (correcta ${JSON.stringify(esp.correctaTexto)})`);
  await sleep(1200);
}
await page.waitForSelector('.ex-puntaje', { timeout: 10000 });
const res1 = await page.evaluate(() => ({ puntaje: document.querySelector('.ex-puntaje').textContent, envio: document.getElementById('ex-envio').textContent, lista: document.querySelector('.ex-lista').textContent.replace(/\s+/g, ' ').slice(0, 1500), hayIntento2: !!document.getElementById('ex-intento-2') }));
log('RESULTADO intento 1: puntaje=' + res1.puntaje + ' | envio=' + res1.envio + ' | hayIntento2=' + res1.hayIntento2);
log('  lista: ' + res1.lista);
await page.screenshot({ path: OUT + '/examen-resultado-1-1440.png', timeout: 60000 });
await page.click('#ex-intento-2');
await page.waitForSelector('.ex-preg', { timeout: 20000 });
await sleep(400);
const qs2 = await page.evaluate(() => {
  const d = window.__tiktokPortada.datos;
  const r1 = window.TIKTOK_EXAMEN.generarPreguntas(d);
  const excl = {}; r1.forEach((p) => { excl[p.clave] = true; });
  return window.TIKTOK_EXAMEN.generarPreguntas(d, { excluir: excl }).map((p) => ({ id: p.id, texto: p.texto, correctaTexto: p.opciones[p.correcta], grafico: p.grafico }));
});
log('ronda2: ' + JSON.stringify(qs2.map((q) => q.id + '=' + q.correctaTexto)));
for (let i = 0; i < 5; i++) {
  const q = await page.evaluate(() => ({ texto: document.querySelector('.ex-preg').textContent, prog: document.querySelector('.ex-prog').textContent, hayGrafico: !!document.getElementById('ex-ver-grafico') }));
  const esp = qs2.find((x) => x.texto === q.texto);
  if (!esp) { log('INTENTO2 Q' + (i + 1) + ': NO coincide: ' + q.texto); break; }
  log(`INTENTO2 Q${i + 1} [${esp.id}] ${q.prog} | graficoBtn=${q.hayGrafico} | spec=${esp.grafico.tipo}:${esp.grafico.titulo} valor=${esp.grafico.valor}`);
  if (q.hayGrafico) {
    await page.click('#ex-ver-grafico');
    await sleep(2600); // dejar terminar el conteo animado
    const g = await page.evaluate(() => { const n = document.getElementById('ex-grafico'); return n ? { hidden: n.hidden, text: n.textContent.replace(/\s+/g, ' ').slice(0, 600) } : null; });
    log('  gráfico visible=' + (!g.hidden) + ' | texto final: ' + g.text.slice(0, 350));
    log('  título del spec presente: ' + g.text.includes(esp.grafico.titulo));
    if (esp.grafico.tipo === 'anillo') {
      const m = g.text.match(/(\d,\d\s?%)/);
      log('  valor final del anillo: ' + (m ? m[1] : 'no detectado') + ' (spec valor=' + esp.grafico.valor + ')');
    }
    if (i === 0) await page.screenshot({ path: OUT + '/examen-grafico-intento2-1440.png', timeout: 60000 });
    reportOverflow('portada 1440 examen intento2 Q' + (i + 1) + ' con gráfico', await page.evaluate(OVERFLOW_FN));
  } else log('  FAIL: intento 2 sin botón Ver gráfico');
  const elegido = await responderPorTexto(page, esp.correctaTexto, false);
  log(`  elijo ${JSON.stringify(elegido)} (correcta ${JSON.stringify(esp.correctaTexto)})`);
  await sleep(1200);
}
await page.waitForSelector('.ex-puntaje', { timeout: 10000 });
const res2 = await page.evaluate(() => ({ puntaje: document.querySelector('.ex-puntaje').textContent, envio: document.getElementById('ex-envio').textContent, lista: document.querySelector('.ex-lista').textContent.replace(/\s+/g, ' ').slice(0, 1800), hayCerrar: !!document.getElementById('ex-cerrar') }));
log('RESULTADO intento 2: puntaje=' + res2.puntaje + ' | envio=' + res2.envio + ' | hayCerrar=' + res2.hayCerrar);
log('  lista: ' + res2.lista);
await page.screenshot({ path: OUT + '/examen-resultado-2-1440.png', timeout: 60000 });
await sleep(1500);
log('envio tras 1.5s: ' + (await page.evaluate(() => document.getElementById('ex-envio').textContent)));
await page.click('#ex-cerrar');
await sleep(800);
const gate = await page.evaluate(() => ({ modalOn: document.getElementById('bino-examen').classList.contains('on'), ls: localStorage.getItem('bino-examen-hecho'), ss: sessionStorage.getItem('bino-examen-hecho') }));
log('puerta tras 5/5: ' + JSON.stringify(gate));
log('requests bino-examen (métodos): ' + JSON.stringify(binoReqs));
log('errores examen 1440: ' + (errs.length ? errs.join(' || ') : '0'));
log('requests fallidos examen 1440: ' + (fails.length ? fails.join(' || ') : '0'));
await ctx.close();

// ================= EXAMEN modal 390 (abrir + Q1 con gráfico? no: intento 1, solo layout) =================
{
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'America/Mexico_City', proxy: { server: process.env.VERIF_PROXY || 'http://127.0.0.1:18098' } });
  const p2 = await ctx2.newPage();
  const errs2 = [], fails2 = [];
  p2.on('pageerror', (e) => errs2.push('pageerror: ' + String(e).slice(0, 300)));
  p2.on('console', (m) => { if (m.type() === 'error') errs2.push('console-error: ' + m.text().slice(0, 300)); });
  p2.on('requestfailed', (r) => fails2.push(r.url().slice(0, 130) + ' :: ' + (r.failure() || {}).errorText));
  await p2.goto(PORTADA, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p2.waitForSelector('#ex-nombre', { timeout: 15000 });
  await sleep(400);
  reportOverflow('portada 390 modal examen paso nombre', await p2.evaluate(OVERFLOW_FN));
  await p2.screenshot({ path: OUT + '/examen-paso-nombre-390.png', timeout: 60000 });
  await p2.fill('#ex-nombre', 'Prueba Estres');
  await p2.click('#ex-empezar');
  await p2.waitForSelector('#ex-empezar-2', { timeout: 15000 });
  await p2.click('#ex-empezar-2');
  await p2.waitForSelector('.ex-preg', { timeout: 20000 });
  await sleep(400);
  const q = await p2.evaluate(() => ({ texto: document.querySelector('.ex-preg').textContent, opciones: Array.from(document.querySelectorAll('.ex-op')).map((b) => b.textContent) }));
  log('examen 390 Q1: ' + q.texto + ' | opciones: ' + JSON.stringify(q.opciones));
  reportOverflow('portada 390 modal examen pregunta', await p2.evaluate(OVERFLOW_FN));
  await p2.screenshot({ path: OUT + '/examen-pregunta-390.png', timeout: 60000 });
  log('errores examen 390: ' + (errs2.length ? errs2.join(' || ') : '0'));
  log('requests fallidos examen 390: ' + (fails2.length ? fails2.join(' || ') : '0'));
  await ctx2.close();
}

log('RENDER5 TERMINADO');
await browser.close();
process.exit(0);
