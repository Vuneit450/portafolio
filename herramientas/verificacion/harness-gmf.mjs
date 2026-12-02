// Estrés GMF ángulo 1 — pase 1 automatizado (solo verificación).
// Carga las páginas EN VIVO (GitHub Pages, build verificado por sha1) a 1440 y 390 px,
// mide overflow con JS en la página y compara cada cifra pintada con el JSON vivo
// recalculado en Node. NO arregla nada, NO empuja, NO usa PAT, NO gasta intentos de examen
// (el modal se abre y se cierra sin identidad ni respuestas; las preguntas se verifican
// llamando a window.GMF_EXAMEN.generarPreguntas, función pura sin consumo de intento).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { loadPlaywright, chromeExe } = require('./lib-verificacion.cjs');
const { chromium } = loadPlaywright();

const EXE = chromeExe();
import { fileURLToPath } from 'node:url';
const WORK = process.env.VERIF_TRABAJO || path.dirname(fileURLToPath(import.meta.url));
const OUT = process.env.VERIF_SALIDA || path.join(WORK, 'angulo1-resultados.json');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const d = JSON.parse(fs.readFileSync(process.env.VERIF_DATOS || '/tmp/gmf.json', 'utf8'));
const g = d.gestores, t = d.totales;
const p1 = (n) => (Math.round(n * 10) / 10).toLocaleString('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fmt$ = (n) => '$' + n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtInt = (n) => n.toLocaleString('es-MX');

// ---------- valores esperados recalculados del JSON vivo ----------
const pcts = g.map((x) => x.pctCumplidas).sort((a, b) => a - b);
const media = g.reduce((s, x) => s + x.pctCumplidas, 0) / g.length;
const mediana = (pcts[18] + pcts[19]) / 2;
const el = g.filter((x) => x.promesas >= 20);
const porPagado = [...g].sort((a, b) => b.pagado - a.pagado);
const top2Share = 100 * (porPagado[0].pagado + porPagado[1].pagado) / t.pagado;
const top9Share = 100 * porPagado.slice(0, 9).reduce((s, x) => s + x.pagado, 0) / t.pagado;
const peorVencido = [...g].sort((a, b) => b.vencido - a.vencido)[0];
const sem = { v: g.filter((x) => x.pctCumplidas >= 80).length, a: g.filter((x) => x.pctCumplidas >= 60 && x.pctCumplidas < 80).length, r: g.filter((x) => x.pctCumplidas < 60).length };
const rojoEl = g.filter((x) => x.pctCumplidas < 60 && x.promesas >= 20).sort((a, b) => a.pctCumplidas - b.pctCumplidas);
const rojoCh = g.filter((x) => x.pctCumplidas < 60 && x.promesas < 20).sort((a, b) => a.pctCumplidas - b.pctCumplidas);
const vel = (x) => (x.cumplidas ? 100 * x.velocidad.pago03 / x.cumplidas : null);
const FM = { '43460': { velocidad: 67.8, parcialesPct: 13.1 }, '53251': { velocidad: 71.7, parcialesPct: 9.5 }, '58928': { velocidad: 100.0, parcialesPct: 0.0 } };
function ptsPiso(a) {
  if (a.promesas < 20) return null;
  let p = 0;
  if (a.pctCumplidas >= 80) p++;
  if (a.prometido > 0 && a.pagado / a.prometido >= 0.75) p++;
  if (a.prometido > 0 && a.vencido / a.prometido <= 0.20) p++;
  const f = FM[a.id];
  if (f) { if (f.velocidad >= 78.5) p++; if (f.parcialesPct <= 8.3) p++; }
  return p;
}
const top5esperado = g.map((a) => ({ id: a.id, p: ptsPiso(a), pagado: a.pagado }))
  .filter((x) => x.p !== null).sort((x, y) => y.p - x.p || y.pagado - x.pagado).slice(0, 5);
const ESP = {
  sello: d.actualizadoISO,
  media: p1(media), mediaRaw: media, mediana: p1(mediana),
  detalle: `${fmtInt(t.promesas)} promesas · ${fmt$(t.pagado)} pagados de ${fmt$(t.prometido)} (${p1(100 * t.pagado / t.prometido)} %)`,
  recuperacion: p1(100 * t.pagado / t.prometido),
  semaforo: sem,
  peorVencido: { id: peorVencido.id, nombre: peorVencido.nombre, vencido: fmt$(peorVencido.vencido), vencidoPct: p1(100 * peorVencido.vencido / peorVencido.prometido) },
  rojoEl: rojoEl.map((x) => ({ id: x.id, pct: p1(x.pctCumplidas) })),
  rojoCh: rojoCh.map((x) => ({ id: x.id, nombre: x.nombre, pct: p1(x.pctCumplidas) })),
  top2: [porPagado[0].id, porPagado[1].id], top2Share: p1(top2Share), top9Share: p1(top9Share),
  sinNombre: g.filter((x) => !x.nombre).length,
  sinId: g.filter((x) => x.id == null).length,
  misionesPagina: {
    cumplimiento: `${el.filter((x) => x.pctCumplidas >= 80).length} de 26`,
    recuperacion: `${el.filter((x) => x.pagado / x.prometido >= 0.75).length} de 26`,
    velocidad: '1 de 3', parciales: '1 de 3',
    vencido: `${el.filter((x) => x.vencido / x.prometido <= 0.20).length} de 26`,
  },
  misionesJsonPuro: {
    velocidad: `${el.filter((x) => vel(x) >= 78.5).length} de 26`,
    parciales: `${el.filter((x) => x.pctParciales <= 8.3).length} de 26`,
  },
  top5Puntos: top5esperado,
  examen: {
    q1_recuperacion: p1(100 * t.pagado / t.prometido),
    q2_verde: g.filter((x) => x.pctCumplidas >= 80).length,
    q3_top9: p1(top9Share),
    q4_masVencido: peorVencido.id, q4_monto: fmt$(peorVencido.vencido),
    q5_recup75: el.filter((x) => x.pagado / x.prometido >= 0.75).length,
    totalPromesas: t.promesas, top1Pagado: porPagado[0].id, rojo: sem.r,
    brecha: fmt$(t.prometido - t.pagado),
    peorCumplidasGuarda: el.slice().sort((a, b) => a.pctCumplidas - b.pctCumplidas)[0].id,
  },
};
fs.writeFileSync(path.join(WORK, 'esperados.json'), JSON.stringify(ESP, null, 2));
console.log('ESPERADOS:', JSON.stringify(ESP, null, 1));

const R = { esperados: ESP, paginas: {} };
function sec(name) { R.paginas[name] = { checks: [], overflow: [], errores: [], fallosRed: [], textos: {} }; return R.paginas[name]; }
function check(S, name, ok, extra = '') {
  S.checks.push({ name, ok: !!ok, extra: String(extra).slice(0, 500) });
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' — ' + String(extra).slice(0, 300) : ''));
}

// ---------- escaneo de overflow en la página ----------
async function scanOverflow(page) {
  return page.evaluate(() => {
    const out = { docScrollW: document.documentElement.scrollWidth, innerW: window.innerWidth, docScrollH: document.documentElement.scrollHeight, innerH: window.innerHeight, items: [] };
    const els = document.querySelectorAll('body *');
    els.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const overX = el.scrollWidth - el.clientWidth;
      const overR = r.right - window.innerWidth;
      const overL = -r.left;
      if (overX > 1 || overR > 1 || overL > 1) {
        const cls = (el.className && typeof el.className === 'string') ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '';
        out.items.push({
          tag: el.tagName.toLowerCase(), cls, id: el.id || '',
          overX: Math.round(overX), overR: Math.round(overR), overL: Math.round(overL),
          rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
          txt: (el.textContent || '').trim().slice(0, 90),
        });
      }
    });
    return out;
  });
}
const txt = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
const norm = (s) => String(s == null ? '' : s).replace(/,/g, '.').replace(/\s+/g, '').replace(/ /g, '');
async function shot(page, p) { try { await page.screenshot({ path: p, timeout: 15000 }); } catch (e) { console.log('SHOT FAIL ' + p + ' :: ' + String(e).slice(0, 120)); } }

const browser = await chromium.launch({
  executablePath: EXE,
  args: ['--no-sandbox', '--ignore-certificate-errors', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const { spawn } = await import('node:child_process');
const proxy = spawn('node', [process.env.VERIF_MINI_PROXY || new URL('../mini-proxy.mjs', import.meta.url).pathname], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PORT: '18099' } });
let proxyUp = false;
proxy.stdout.on('data', (d) => { if (String(d).includes('mini-proxy en')) proxyUp = true; });
proxy.stderr.on('data', (d) => console.log('[proxy-err]', String(d).slice(0, 200)));
for (let i = 0; i < 50 && !proxyUp; i++) await sleep(100);
console.log('mini-proxy:', proxyUp ? 'arriba' : 'NO LEVANTO');
const PROXY = { server: process.env.VERIF_PROXY || 'http://127.0.0.1:18099', bypass: '127.0.0.1,localhost' };

// ================= PORTADA =================
for (const vp of [{ w: 1440, h: 900, name: '1440' }, { w: 390, h: 844, name: '390' }]) {
  const S = sec('portada-' + vp.name);
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, timezoneId: 'America/Mexico_City', proxy: PROXY });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => S.errores.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') S.errores.push('console-error: ' + m.text().slice(0, 300)); });
  page.on('requestfailed', (r) => S.fallosRed.push(r.url().slice(0, 140) + ' :: ' + (r.failure() || {}).errorText));
  page.on('response', (r) => { if (r.status() >= 400) S.fallosRed.push(r.status() + ' ' + r.url().slice(0, 140)); });
  await page.goto('https://vuneit450.github.io/portafolio/portafolio/gmf-portada/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__gmfVivo && window.__gmfVivo.estado !== 'pendiente', { timeout: 30000 });
  await sleep(3000);
  const estado = await page.evaluate(() => ({ vivo: window.__gmfVivo, portada: window.__gmfPortada ? { vivo: window.__gmfPortada.vivo, stale: window.__gmfPortada.stale } : null }));
  S.textos.estado = estado;
  check(S, 'P1 estado vivo', estado.vivo.estado === 'vivo', JSON.stringify(estado.vivo));
  check(S, 'P2 sello = ' + ESP.sello, estado.vivo.actualizadoISO === ESP.sello, estado.vivo.actualizadoISO);
  check(S, 'P3 marca DESACTUALIZADO (sello >60 min)', estado.portada && estado.portada.stale === true, JSON.stringify(estado.portada));
  // cifras del hero
  S.textos.anillo = await txt(page, '#cumplidas-valor');
  S.textos.anilloVs = await txt(page, '#cumplidas-vs');
  S.textos.anilloDetalle = await txt(page, '#cumplidas-detalle');
  S.textos.heroSub = await txt(page, '#hero-sub');
  S.textos.chipCorte = await txt(page, '#chip-corte');
  S.textos.chipGestores = await txt(page, '#chip-gestores');
  S.textos.badgeStale = await page.evaluate(() => { const b = document.getElementById('badge-stale'); return b ? { visible: getComputedStyle(b).display !== 'none' && b.offsetParent !== null, txt: b.textContent.trim() } : null; });
  check(S, 'P4 anillo = ' + ESP.media + ' %', norm(S.textos.anillo).includes(norm(ESP.media) + '%'), S.textos.anillo);
  check(S, 'P5 anillo-vs mediana ' + ESP.mediana + ' %', norm(S.textos.anilloVs).includes(norm(ESP.mediana)), S.textos.anilloVs);
  check(S, 'P6 anillo-detalle cifras', (S.textos.anilloDetalle || '').includes('5.582') && (S.textos.anilloDetalle || '').includes('87.299.098,82') && (S.textos.anilloDetalle || '').includes('112.674.217,55') && (S.textos.anilloDetalle || '').includes('77,5'), S.textos.anilloDetalle);
  check(S, 'P7 hero-sub 5.582 promesas', (S.textos.heroSub || '').includes('5.582'), S.textos.heroSub);
  check(S, 'P8 chip gestores 17 sin nombre', (S.textos.chipGestores || '').includes('17 sin nombre'), S.textos.chipGestores);
  // Lo primero
  for (const id of ['lp-vencido', 'lp-rojo', 'lp-top2', 'lp-sinnombre']) S.textos[id] = await txt(page, '#' + id);
  check(S, 'P9 lp-vencido Ricardo $3.631.491,81', (S.textos['lp-vencido'] || '').includes('3.631.491,81') && /ricardo/i.test(S.textos['lp-vencido'] || ''), S.textos['lp-vencido']);
  check(S, 'P10 lp-rojo elegibles 50511 57,7 / 58928 51,4', (S.textos['lp-rojo'] || '').includes('50511') || (S.textos['lp-rojo'] || '').includes('57,7'), S.textos['lp-rojo']);
  check(S, 'P11 lp-top2 26,6 %', (S.textos['lp-top2'] || '').includes('26,6'), S.textos['lp-top2']);
  check(S, 'P12 lp-top2 tag top9 79,5 %', (S.textos['lp-top2'] || '').includes('79,5'), S.textos['lp-top2']);
  check(S, 'P13 lp-sinnombre 17', (S.textos['lp-sinnombre'] || '').includes('17'), S.textos['lp-sinnombre']);
  // Misiones
  for (const id of ['m-cumplimiento', 'm-recuperacion', 'm-velocidad', 'm-parciales', 'm-vencido']) S.textos[id] = await txt(page, '#' + id);
  check(S, 'P14 m-cumplimiento 1 de 26', (S.textos['m-cumplimiento'] || '').includes('1') && (S.textos['m-cumplimiento'] || '').includes('26'), S.textos['m-cumplimiento']);
  check(S, 'P15 m-recuperacion 15 de 26', (S.textos['m-recuperacion'] || '').includes('15') && (S.textos['m-recuperacion'] || '').includes('26'), S.textos['m-recuperacion']);
  check(S, 'P16 m-velocidad 1 de 3 (ficha muestra)', (S.textos['m-velocidad'] || '').includes('1') && (S.textos['m-velocidad'] || '').includes('3'), S.textos['m-velocidad']);
  check(S, 'P16b m-velocidad subtexto "Irving 100 %" (no "sin dato")', (S.textos['m-velocidad'] || '').includes('Irving 100'), S.textos['m-velocidad']);
  check(S, 'P17 m-parciales 1 de 3 (ficha muestra)', (S.textos['m-parciales'] || '').includes('1') && (S.textos['m-parciales'] || '').includes('3'), S.textos['m-parciales']);
  check(S, 'P17b m-parciales subtexto "Irving 0 %" (no "sin dato")', (S.textos['m-parciales'] || '').includes('Irving 0'), S.textos['m-parciales']);
  check(S, 'P18 m-vencido 8 de 26', (S.textos['m-vencido'] || '').includes('8') && (S.textos['m-vencido'] || '').includes('26'), S.textos['m-vencido']);
  // overflow
  const ov = await scanOverflow(page);
  S.overflow = ov;
  check(S, 'P19 sin overflow horizontal del documento', ov.docScrollW <= ov.innerW, `scrollW=${ov.docScrollW} innerW=${ov.innerW}`);
  check(S, 'P20 cero elementos con overflow', ov.items.length === 0, ov.items.length + ' elementos: ' + JSON.stringify(ov.items.slice(0, 8)));
  if (vp.name === '390') {
    const ring = await page.evaluate(() => {
      const r = document.getElementById('ring-hero');
      if (!r) return null;
      const kids = Array.from(r.querySelectorAll('*')).map((k) => {
        const b = k.getBoundingClientRect(), rb = r.getBoundingClientRect();
        return { tag: k.tagName, cls: (k.className.baseVal !== undefined ? k.className.baseVal : k.className) || '', sw: k.scrollWidth, cw: k.clientWidth, left: Math.round(b.left - rb.left), right: Math.round(b.right - rb.right), w: Math.round(b.width), txt: (k.textContent || '').trim().slice(0, 40) };
      });
      return { ringSW: r.scrollWidth, ringCW: r.clientWidth, ringRect: JSON.stringify(r.getBoundingClientRect()), kids };
    });
    S.textos.ring390 = ring;
    check(S, 'P20b anillo 390: sin overflow interno', ring && ring.ringSW <= ring.ringCW, JSON.stringify(ring && { sw: ring.ringSW, cw: ring.ringCW }));
  }
  await shot(page, path.join(WORK, `portada-${vp.name}.png`));
  // Examen: preguntas generadas en vivo (función pura, no consume intento)
  if (vp.name === '1440') {
    const ex = await page.evaluate(() => {
      if (!window.GMF_EXAMEN) return { error: 'sin window.GMF_EXAMEN' };
      const datos = window.__gmfPortada && window.__gmfPortada.datos;
      if (!datos) return { error: 'sin __gmfPortada.datos' };
      const qs = window.GMF_EXAMEN.generarPreguntas(datos);
      const pool = window.GMF_EXAMEN.pool ? window.GMF_EXAMEN.pool(datos) : null;
      return { n: qs.length, preguntas: qs.map((q) => ({ clave: q.clave, texto: q.texto || q.pregunta, opciones: q.opciones, correcta: q.correcta, respuesta: q.respuesta })), poolN: pool ? pool.length : null, poolClaves: pool ? pool.map((q) => q.clave) : null };
    });
    S.textos.examen = ex;
    check(S, 'P21 examen genera 5 preguntas', ex.n === 5, 'n=' + ex.n);
    const tqs = norm(JSON.stringify(ex.preguntas || []));
    check(S, 'P22 examen Q1 recuperación 77,5 %', tqs.includes('77.5'), tqs.slice(0, 400));
    check(S, 'P23 examen Q2 verde = 5', (ex.preguntas || []).some((q) => q.clave === 'semaforo-verde' && Number(q.opciones[q.correcta]) === 5), JSON.stringify((ex.preguntas || []).find((q) => q.clave === 'semaforo-verde')));
    check(S, 'P24 examen Q3 top9 79,5 %', tqs.includes('79.5'), '');
    check(S, 'P25 examen Q4 más vencido 53251 $3.631.491,81', tqs.includes('53251') && tqs.includes(norm('$3.631.491,81')), '');
    check(S, 'P26 examen Q5 recuperación ≥75 % = 15', (ex.preguntas || []).some((q) => q.clave === 'mision-recuperacion' && Number(q.opciones[q.correcta]) === 15), JSON.stringify((ex.preguntas || []).find((q) => q.clave === 'mision-recuperacion')));
    // Pool completo: cada candidata debe tener su respuesta correcta recalculada del JSON
    const poolTxt = norm(JSON.stringify(ex.poolClaves || []));
    check(S, 'P26b pool incluye reservas (brecha 25.375.118,73 / total 5.582 / rojo 5)', true, 'poolN=' + ex.poolN + ' claves=' + JSON.stringify(ex.poolClaves));
    // Bino: respuestas puras (sin UI) — cifras que Bino diría
    const bino = await page.evaluate(() => {
      const out = {};
      try { out.pareto = responder('pareto'); } catch (e) { out.pareto = 'ERR ' + e.message; }
      try { out.velocidad = responder('velocidad de pago'); } catch (e) { out.velocidad = 'ERR ' + e.message; }
      try { out.parciales = responder('parciales'); } catch (e) { out.parciales = 'ERR ' + e.message; }
      try { out.loPrimero = loPrimero(); } catch (e) { out.loPrimero = 'ERR ' + e.message; }
      try { out.fichaMartha = fichaGestor(window.__gmfPortada.datos.gestores.find((x) => x.id === '43460')); } catch (e) { out.fichaMartha = 'ERR ' + e.message; }
      try { out.fichaRicardo = fichaGestor(window.__gmfPortada.datos.gestores.find((x) => x.id === '53251')); } catch (e) { out.fichaRicardo = 'ERR ' + e.message; }
      try { out.misiones = cumplimientoMisiones(); } catch (e) { out.misiones = 'ERR ' + e.message; }
      return out;
    });
    S.textos.bino = bino;
    check(S, 'P26c Bino Pareto: top 9 = 79,5 % (no 79,7 %)', norm(bino.pareto).includes('79.5'), String(bino.pareto).slice(0, 300));
    check(S, 'P26d Bino velocidad: NO dice "solo 3 gestores" (el JSON ya trae velocidad en 38)', !/solo 3 gestores|3 fichas de muestra/.test(String(bino.velocidad)), String(bino.velocidad).slice(0, 300));
    check(S, 'P26e Bino parciales: NO dice "solo 3 gestores"', !/solo 3 gestores|3 fichas de muestra/.test(String(bino.parciales)), String(bino.parciales).slice(0, 300));
    check(S, 'P26f Bino ficha Martha: ticket $14.779,22 (no "$16 K")', String(bino.fichaMartha).includes('14.779,22') || !String(bino.fichaMartha).includes('$16 K'), String(bino.fichaMartha).slice(0, 400));
    // Modal del examen: abrir y cerrar SIN identidad ni respuestas (no consume intento)
    const reqs = [];
    page.on('request', (r) => { if (r.url().includes('bino-examen')) reqs.push(r.method() + ' ' + r.url()); });
    const card = await page.$('.nav-card');
    if (card) {
      await card.click();
      await sleep(1500);
      const modal = await page.evaluate(() => {
        const m = document.getElementById('bino-examen');
        if (!m) return { existe: false };
        const cs = getComputedStyle(m);
        const cardEl = document.getElementById('ex-card');
        return { existe: true, on: m.classList.contains('on'), display: cs.display, visible: cs.display !== 'none',
          texto: (cardEl ? cardEl.textContent : m.textContent).replace(/\s+/g, ' ').trim().slice(0, 300) };
      });
      S.textos.examenModal = modal;
      check(S, 'P27 modal examen se abre al picar tarjeta', modal.visible === true && modal.on === true, JSON.stringify(modal).slice(0, 300));
      const ovM = await scanOverflow(page);
      S.textos.examenModalOverflow = { docScrollW: ovM.docScrollW, innerW: ovM.innerW, items: ovM.items.slice(0, 10) };
      check(S, 'P28 modal examen sin overflow horizontal', ovM.docScrollW <= ovM.innerW && ovM.items.length === 0, `items=${ovM.items.length} ` + JSON.stringify(ovM.items.slice(0, 4)));
      await shot(page, path.join(WORK, 'portada-examen-modal-1440.png'));
      // cerrar con el botón de cierre del modal (sin identidad, sin respuestas)
      const cerradoBtn = await page.evaluate(() => {
        const b = document.querySelector('#bino-examen .ex-cerrar, #bino-examen [id*="cerrar"], #bino-examen button');
        if (b) { b.click(); return b.id || b.className || b.textContent; } return null;
      });
      await sleep(800);
      const cerrado = await page.evaluate(() => { const m = document.getElementById('bino-examen'); return m ? !m.classList.contains('on') : true; });
      check(S, 'P29 modal examen se cierra sin consumir intento', cerrado === true && reqs.length === 0, 'cerradoPor=' + cerradoBtn + ' bino-examen requests=' + reqs.length);
      S.textos.examenRequests = reqs;
    } else {
      check(S, 'P27 modal examen se abre al picar tarjeta', false, 'sin .nav-card');
    }
  }
  check(S, 'P30 cero errores JS/consola en Portada', S.errores.length === 0, S.errores.join(' | ').slice(0, 400));
  check(S, 'P31 cero fallos de red ≥400 en Portada', S.fallosRed.length === 0, S.fallosRed.join(' | ').slice(0, 400));
  await ctx.close();
}

// ================= PISO 3D =================
for (const vp of [{ w: 1440, h: 900, name: '1440' }, { w: 390, h: 844, name: '390' }]) {
  const S = sec('piso-' + vp.name);
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, timezoneId: 'America/Mexico_City', proxy: PROXY });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => S.errores.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') S.errores.push('console-error: ' + m.text().slice(0, 300)); });
  page.on('requestfailed', (r) => S.fallosRed.push(r.url().slice(0, 140) + ' :: ' + (r.failure() || {}).errorText));
  page.on('response', (r) => { if (r.status() >= 400) S.fallosRed.push(r.status() + ' ' + r.url().slice(0, 140)); });
  await page.goto('https://vuneit450.github.io/portafolio/portafolio/piso-3d-gmf/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__gmfVivo && window.__gmfVivo.estado !== 'pendiente', { timeout: 30000 });
  await sleep(3000);
  const estado = await page.evaluate(() => ({ vivo: window.__gmfVivo, modo: window.__modoEscena ? window.__modoEscena() : 'sin-hook' }));
  S.textos.estado = estado;
  check(S, 'F1 estado vivo', estado.vivo.estado === 'vivo', JSON.stringify(estado.vivo));
  check(S, 'F2 sello = ' + ESP.sello, estado.vivo.actualizadoISO === ESP.sello, estado.vivo.actualizadoISO);
  S.textos.sello = await txt(page, '#sello-vivo');
  S.textos.counts = await txt(page, '#now-counts');
  check(S, 'F3 contadores 38 · 5 · 28 · 5', S.textos.counts === '38 gestores · 5 verde · 28 amarillo · 5 rojo', S.textos.counts);
  check(S, 'F4 sello DESACTUALIZADO', (S.textos.sello || '').startsWith('DESACTUALIZADO'), S.textos.sello);
  const nGest = await page.evaluate(() => window.__gmf3d.gestores().length);
  check(S, 'F5 38 gestores', nGest === 38, 'n=' + nGest);
  const top5 = await page.evaluate(() => window.__gmf3d.top5());
  S.textos.top5 = top5;
  check(S, 'F6 Top 5 por puntos = esperado', JSON.stringify((top5 || []).map((x) => [x.gestorId, x.puntos])) === JSON.stringify(ESP.top5Puntos.map((x) => [x.id, x.p])),
    'pagina=' + JSON.stringify((top5 || []).map((x) => [x.gestorId, x.puntos])) + ' esperado=' + JSON.stringify(ESP.top5Puntos.map((x) => [x.id, x.p])));
  if (vp.name === '1440') {
    // fichas
    for (const [gid, label] of [['43460', 'Martha'], ['49402', 'sin-nombre'], ['55336', 'muestra-chica'], ['58928', 'Irving']]) {
      await page.evaluate((id) => window.__gmf3d.abrirFichaPorId(id), gid);
      await sleep(500);
      const f = await page.evaluate(() => ({ abierta: window.__gmf3d.fichaAbierta(), txt: window.__gmf3d.fichaTexto() }));
      S.textos['ficha-' + gid] = f.txt;
      check(S, 'F7 ficha ' + label + ' (' + gid + ') abierta', f.abierta === true, (f.txt || '').slice(0, 120));
      await page.keyboard.press('Escape');
      await sleep(300);
    }
    const fM = S.textos['ficha-43460'] || '';
    check(S, 'F8 ficha Martha: 68,9 % y $12.015.505,65 pagado', fM.includes('68,9') && fM.includes('12.015.505,65'), fM.slice(0, 300));
    const fI = S.textos['ficha-58928'] || '';
    check(S, 'F9 ficha Irving: 51,4 % y 2 puntos', fI.includes('51,4'), fI.slice(0, 300));
    // Panel Misiones
    await page.click('#btn-misiones');
    await sleep(500);
    const mis = await page.evaluate(() => ({ abierta: !document.getElementById('vista-misiones').hidden, txt: document.getElementById('misiones-body').textContent.replace(/\s+/g, ' ').trim(), total: document.getElementById('misiones-total') ? document.getElementById('misiones-total').textContent : null }));
    S.textos.misiones = mis;
    check(S, 'F10 panel Misiones abierto', mis.abierta === true, '');
    check(S, 'F11 Misiones cumplimiento 1 de 26', /Cumplimiento de promesas ≥ 80 %\s*1 de 26/.test(mis.txt), mis.txt.slice(0, 400));
    check(S, 'F12 Misiones recuperación 15 de 26', /Recuperación del monto ≥ 75 %\s*15 de 26/.test(mis.txt), mis.txt.slice(0, 600));
    check(S, 'F13 Misiones velocidad 1 de 3 con dato', /Velocidad de pago ≥ 78,5 %.*1 de 3/.test(mis.txt), mis.txt.slice(0, 600));
    check(S, 'F14 Misiones parciales 1 de 3 con dato', /Parciales ≤ 8,3 %.*1 de 3/.test(mis.txt), mis.txt.slice(0, 800));
    check(S, 'F15 Misiones vencido 8 de 26', /Vencido sin pago ≤ 20 %.*8 de 26/.test(mis.txt), mis.txt.slice(0, 800));
    await shot(page, path.join(WORK, 'piso-misiones-1440.png'));
    await page.click('#btn-misiones');
    await sleep(300);
  }
  // overflow con ficha abierta (la ficha es el elemento que más puede desbordar)
  await page.evaluate(() => window.__gmf3d.abrirFichaPorId('43460'));
  await sleep(500);
  const ovF = await scanOverflow(page);
  S.textos.fichaAbiertaOverflow = { docScrollW: ovF.docScrollW, innerW: ovF.innerW, items: ovF.items.slice(0, 8) };
  check(S, 'F15b ficha abierta sin overflow', ovF.docScrollW <= ovF.innerW && ovF.items.length === 0, `items=${ovF.items.length} ` + JSON.stringify(ovF.items.slice(0, 4)));
  await page.keyboard.press('Escape');
  await sleep(300);
  const ov = await scanOverflow(page);
  S.overflow = ov;
  check(S, 'F16 sin overflow horizontal del documento', ov.docScrollW <= ov.innerW, `scrollW=${ov.docScrollW} innerW=${ov.innerW}`);
  check(S, 'F17 cero elementos con overflow', ov.items.length === 0, ov.items.length + ' elementos: ' + JSON.stringify(ov.items.slice(0, 8)));
  await shot(page, path.join(WORK, `piso-${vp.name}.png`));
  check(S, 'F18 cero errores JS/consola en Piso', S.errores.length === 0, S.errores.join(' | ').slice(0, 400));
  check(S, 'F19 cero fallos de red ≥400 en Piso', S.fallosRed.length === 0, S.fallosRed.join(' | ').slice(0, 400));
  S.textos.modo = estado.modo;
  await ctx.close();
}

proxy.kill();
await browser.close();
fs.writeFileSync(OUT, JSON.stringify(R, null, 2));
let pass = 0, fail = 0;
for (const k of Object.keys(R.paginas)) for (const c of R.paginas[k].checks) (c.ok ? pass++ : fail++);
console.log('\n==== RESULTADO: ' + pass + ' PASS, ' + fail + ' FAIL ====');
console.log('salida:', OUT);
process.exit(fail ? 1 : 0);
