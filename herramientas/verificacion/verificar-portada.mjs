// Verificación INDEPENDIENTE de la Portada (perfil de referencia: TikTok).
// Sin push/R2/PAT/navegador en vivo. 0 POST reales a /api/bino-examen:
// los GET se responden en local y los POST se abortan en la ruta (se cuentan).
// Uso: node verificar-portada.mjs [selftest|1440|390|examen|todo] [raiz-stage]
// Env: VERIF_RAIZ (stage a servir), VERIF_DATOS (JSON vivo), VERIF_SALIDA,
// VERIF_PUERTO (18081), VERIF_PROXY (mini-proxy, 18098), VERIF_PAGINA,
// VERIF_RUTA_DATOS ('**/api/tiktok.json'), VERIF_PISO_URL.
// Los valores esperados (sello, cifras, Top 5, R1) son del perfil TikTok;
// para otro libro, ajustar VERIF_PAGINA/RUTA_DATOS/PISO_URL y revisar las
// expectativas marcadas PERFIL-TIKTOK en las fases 1440/examen.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { loadPlaywright, chromeExe } = require('./lib-verificacion.cjs');
const { chromium } = loadPlaywright();
const EXE = chromeExe();
const ROOT = path.resolve(process.env.VERIF_RAIZ || process.argv[3] || 'stage/portafolio');
const VIVO = fs.readFileSync(process.env.VERIF_DATOS || 'tiktok-vivo.json');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FASE = process.argv[2] || 'todo';
const OUT = process.env.VERIF_SALIDA || process.cwd();
let pass = 0, fail = 0;
const fails = [];
function check(n, c, extra) {
  if (c) { pass++; console.log('PASS', n); }
  else { fail++; fails.push(n + (extra ? ' :: ' + String(extra).slice(0, 400) : '')); console.log('FAIL', n, extra ? ':: ' + String(extra).slice(0, 400) : ''); }
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
const srv = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
const PORT = +(process.env.VERIF_PUERTO || 18081);
await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
console.log('static stage en 127.0.0.1:' + PORT);

const browser = await chromium.launch({
  executablePath: EXE,
  args: ['--no-sandbox', '--ignore-certificate-errors', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

async function newPage(vp) {
  const ctx = await browser.newContext({
    viewport: vp, timezoneId: 'America/Mexico_City',
    proxy: { server: process.env.VERIF_PROXY || 'http://127.0.0.1:18098', bypass: '127.0.0.1,localhost' },
  });
  const page = await ctx.newPage();
  // Muestreador del anillo héroe desde el parse (el barrido dura ~1 s y
  // empieza antes de que waitForFunction devuelva; sin esto se pierde).
  await page.addInitScript(() => {
    window.__ringSamples = [];
    const t0 = Date.now();
    const iv = setInterval(() => {
      const p = document.getElementById('ring-prog');
      const v = document.getElementById('cumplimiento-valor');
      if (p) window.__ringSamples.push({ t: Date.now() - t0, off: parseFloat(p.getAttribute('stroke-dashoffset')), txt: v ? v.textContent.trim() : null });
      if (window.__ringSamples.length > 300) clearInterval(iv);
    }, 30);
  });
  const st = { consoleErrs: [], pageErrs: [], failedReqs: [], postExamen: 0, getExamen: 0, navAttempts: [] };
  page.on('console', (m) => { if (m.type() === 'error') st.consoleErrs.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => st.pageErrs.push(String(e).slice(0, 200)));
  page.on('requestfailed', (r) => st.failedReqs.push(r.url().slice(0, 140) + ' :: ' + (r.failure() || {}).errorText));
  await page.route(process.env.VERIF_RUTA_DATOS || '**/api/tiktok.json', (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: VIVO }));
  await page.route('**/api/bino-examen*', (route) => {
    const req = route.request();
    if (req.method() === 'POST') { st.postExamen++; return route.abort(); }
    st.getExamen++;
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ intentos_usados: 0, proximo_intento: 1 }) });
  });
  await page.route('**/api/bino-chat*', (route) => route.abort());
  await page.route('**/*tableau.com**', (route) => { st.navAttempts.push(route.request().url()); return route.abort(); });
  await page.route('https://vuneit450.github.io/**', (route) => { st.navAttempts.push(route.request().url()); return route.abort(); });
  return { ctx, page, st };
}

const OVERFLOW_FN = () => {
  const vw = window.innerWidth;
  const out = { vw, scrollW: document.documentElement.scrollWidth, offenders: [] };
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (r.right > vw + 1 || r.left < -1) {
      let p = el.parentElement, scrollable = false;
      while (p) { const c = getComputedStyle(p); if (/(auto|scroll)/.test(c.overflowX)) { scrollable = true; break; } p = p.parentElement; }
      if (!scrollable) out.offenders.push({ tag: el.tagName, cls: String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '').slice(0, 30), text: (el.textContent || '').trim().slice(0, 40), left: Math.round(r.left), right: Math.round(r.right) });
    }
  }
  out.offenders = out.offenders.slice(0, 8);
  return out;
};

const CIFRAS_FN = () => {
  const d = window.__tiktokPortada;
  if (!d) return { error: 'sin __tiktokPortada' };
  const dv = d.derivados;
  const txt = document.body.innerText;
  const cards = [...document.querySelectorAll('.nav-grid .nav-card')].map((a) => ({ h3: (a.querySelector('h3') || {}).textContent, href: a.getAttribute('href') }));
  const gridCols = getComputedStyle(document.querySelector('.nav-grid')).gridTemplateColumns.split(' ').length;
  // puntos por asesor desde misionesAsesor si existe, si no desde derivados
  let puntos = null;
  try {
    if (typeof window.__tiktokPortadaPuntos === 'function') puntos = window.__tiktokPortadaPuntos();
  } catch (e) {}
  return {
    vivo: d.vivo, stale: d.stale, sello: (d.datos && d.datos.actualizadoISO) || null,
    media: dv.media, mediana: dv.mediana, llamadas: dv.llamadas, contestadas: dv.contestadas,
    monto: dv.monto, promesas: dv.promesas,
    misiones: dv.misiones, en100: dv.en100, sem: dv.sem,
    bajo: dv.bajo.map((a) => ({ n: a.nombre || a.login, c: a.cumplimiento_meta, d: a.dias_con_llamadas })),
    top5PagoHora: dv.top5PagoHora.map((a) => a.nombre || a.login),
    anilloTxt: (document.getElementById('cumplimiento-valor') || {}).textContent,
    anilloSub: (document.getElementById('cumplimiento-vs') || {}).textContent,
    cards, gridCols,
    txt13: (txt.match(/13 \/ 13/g) || []).length,
    txt23: txt.includes('23 / 65') || txt.includes('23 de 65'),
    puntos,
  };
};

// ---------- FASE selftest ----------
if (FASE === 'selftest' || FASE === 'todo') {
  console.log('\n=== SELFTEST ?selftest=1 (1440) ===');
  const { ctx, page, st } = await newPage({ width: 1440, height: 900 });
  const PAGINA = process.env.VERIF_PAGINA || 'tiktok-portada/index.html';
const BASE = 'http://127.0.0.1:' + PORT;
const PISO_URL = process.env.VERIF_PISO_URL || 'https://vuneit450.github.io/portafolio/portafolio/piso-3d-tiktok/';
await page.goto(BASE + '/' + PAGINA + '?selftest=1', { waitUntil: 'domcontentloaded', timeout: 60000 });
  try { await page.waitForFunction(() => { const p = document.getElementById('selftest'); return p && !p.hidden && p.textContent.includes('SELFTEST'); }, { timeout: 30000 }); } catch { check('selftest aparece', false); }
  const res = await page.evaluate(() => ({ t: document.getElementById('selftest').textContent, title: document.title }));
  console.log(res.t);
  const m = res.t.match(/SELFTEST (\d+)\/(\d+)/);
  const failsST = res.t.split('\n').filter((l) => l.startsWith('FAIL'));
  check('self-test en verde (sin FAIL)', m && +m[1] === +m[2] && failsST.length === 0, res.t.slice(0, 300));
  console.log('selftest total:', m ? m[0] : '?', '| modo:', res.t.includes('(en vivo)') ? 'en vivo' : 'foto');
  check('self-test 0 errores de consola', st.consoleErrs.length === 0, JSON.stringify(st.consoleErrs));
  check('self-test 0 pageerrors', st.pageErrs.length === 0, JSON.stringify(st.pageErrs));
  await ctx.close();
}

// ---------- FASE 1440: cifras, anillo, LifeFX, m2, overflow ----------
if (FASE === '1440' || FASE === 'todo') {
  console.log('\n=== PORTADA 1440 ===');
  const { ctx, page, st } = await newPage({ width: 1440, height: 900 });
  await page.goto(BASE + '/' + PAGINA, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__tiktokPortada && window.__tiktokPortada.datos, { timeout: 25000 });
  // anillo héroe: muestras del sampler instalado antes de la carga
  await sleep(2500);
  const ring = await page.evaluate(() => window.__ringSamples || []);
  const offs = ring.map((r) => r.off);
  const ringCambia = new Set(offs).size > 2;
  console.log('anillo muestras off:', JSON.stringify(offs.slice(0, 40)), '... total', offs.length, 'txt:', JSON.stringify([...new Set(ring.map((r) => r.txt))]));
  check('M2 anillo héroe barre (dashoffset cambia en el tiempo)', ringCambia, JSON.stringify(offs.slice(0, 20)));
  check('M2 anillo arranca cerca de 502.65 (barrido completo)', offs.some((o) => o > 450), JSON.stringify(offs.slice(0, 10)));
  check('M2 anillo termina 198.1 / 60,6 %', Math.abs(offs[offs.length - 1] - 198.1) < 0.6 && ring[ring.length - 1].txt.replace(/\s/g, '') === '60,6%', JSON.stringify(ring[ring.length - 1]));
  await sleep(500);
  const c = await page.evaluate(CIFRAS_FN);
  console.log('cifras:', JSON.stringify(c, null, 1).slice(0, 2500));
  check('dato vivo sello 00:54:18', c.sello === '2026-12-02T00:54:18-06:00', c.sello);
  check('anillo 60,6 % (media 19)', Math.abs(c.media - 60.6) < 0.05, 'media=' + c.media);
  check('mediana 67,7', Math.abs(c.mediana - 67.7) < 0.05, 'mediana=' + c.mediana);
  check('llamadas 584.415 / contestadas 18.670 / monto $4.612.942,86 / promesas 2.052',
    c.llamadas === 584415 && c.contestadas === 18670 && Math.abs(c.monto - 4612942.86) < 0.01 && c.promesas === 2052,
    JSON.stringify({ l: c.llamadas, co: c.contestadas, m: c.monto, p: c.promesas }));
  check('misión llamadas 13/13 al 20 %', c.misiones.llamadas.pasan === 13 && c.misiones.llamadas.total === 13, JSON.stringify(c.misiones.llamadas));
  check('misión conexión 1/13', c.misiones.conexion.pasan === 1, JSON.stringify(c.misiones.conexion));
  check('misión efectividad 2/13', c.misiones.efectividad.pasan === 2, JSON.stringify(c.misiones.efectividad));
  check('misión tasa 2/13', c.misiones.tasa.pasan === 2, JSON.stringify(c.misiones.tasa));
  check('misión pago/hora top5 5/13', c.misiones.pagoHora.pasan === 5, JSON.stringify(c.misiones.pagoHora));
  check('total puntos 23/65', c.misiones.llamadas.pasan + c.misiones.conexion.pasan + c.misiones.efectividad.pasan + c.misiones.tasa.pasan + c.misiones.pagoHora.pasan === 23, JSON.stringify(c.misiones));
  check('semáforo 17 en meta / 2 bajo (20 %)', c.sem.enMeta === 17 && c.sem.bajo === 2, JSON.stringify(c.sem));
  check('bajo meta: Ana Isabel 2,6 % y oscar 0,0 %', c.bajo.length === 2 && c.bajo[0].c === 0 && c.bajo[1].c === 2.6, JSON.stringify(c.bajo));
  check('en100 = 0', c.en100 === 0, 'en100=' + c.en100);
  check('6 tarjetas (5 vistas + Piso 3D)', c.cards.length === 6, JSON.stringify(c.cards.map((x) => x.h3)));
  check('6ª tarjeta href exacto piso', c.cards[5] && c.cards[5].href === PISO_URL, JSON.stringify(c.cards[5]));
  check('retícula 3×2 (3 columnas)', c.gridCols === 3, 'cols=' + c.gridCols);
  check('Top 5 pago/hora: Fátima, Nancy, Alison, Aleksandra, Montserrat',
    JSON.stringify(c.top5PagoHora) === JSON.stringify(['Fátima Berenice Rosas Ordaz', 'Nancy Dharani Hernandez Martinez', 'Alison Denisse Rios Rosas', 'Aleksandra Denis Villafuerte Sandoval', 'Montserrat Ruiz Guillen']),
    JSON.stringify(c.top5PagoHora));
  // m2: títulos de misión, el % en una sola línea (Range)
  const m2 = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('.mision .mk').forEach((h) => {
      const t = h.textContent;
      if (/%/.test(t)) {
        const range = document.createRange();
        const idx = t.lastIndexOf('%');
        range.setStart(h.firstChild, Math.max(0, idx - 4));
        range.setEnd(h.firstChild, idx + 1);
        out.push({ t: t.trim(), rects: range.getClientRects().length });
      }
    });
    return out;
  });
  console.log('m2 títulos:', JSON.stringify(m2));
  check('m2: % de títulos de misión en 1 línea (4 títulos)', m2.length === 4 && m2.every((x) => x.rects === 1), JSON.stringify(m2));
  const ov = await page.evaluate(OVERFLOW_FN);
  check('1440 sin overflow horizontal', ov.scrollW <= ov.vw + 1 && ov.offenders.length === 0, 'scrollW=' + ov.scrollW + ' ' + JSON.stringify(ov.offenders));
  check('1440 0 errores de consola', st.consoleErrs.length === 0, JSON.stringify(st.consoleErrs));
  check('1440 0 pageerrors', st.pageErrs.length === 0, JSON.stringify(st.pageErrs));
  const failsReales = st.failedReqs.filter((u) => !u.includes('bino-chat') && !u.includes('bino-examen'));
  check('1440 0 fallos de red reales', failsReales.length === 0, JSON.stringify(failsReales));
  // Bino: texto del examen por el chat REAL (responder() vive en un IIFE,
  // no es global). ¿Sigue diciendo 5 tarjetas tras añadir la 6ª?
  await page.click('#bino-bubble');
  await page.waitForSelector('#bino-panel:not([hidden])', { timeout: 8000 });
  await page.fill('#bino-input', 'hazme el examen');
  await page.keyboard.press('Enter');
  await sleep(800);
  const binoTxt = await page.evaluate(() => {
    const msgs = [...document.querySelectorAll('#bino-messages > *')];
    return msgs.length ? msgs[msgs.length - 1].textContent : '';
  });
  console.log('Bino hazme el examen:', binoTxt.slice(0, 300));
  check('Bino examen menciona las 6 tarjetas / Piso 3D (no solo 5 vistas)', /6 tarjetas|Piso 3D/i.test(binoTxt), binoTxt.slice(0, 200));
  check('Bino examen ya NO dice "5 tarjetas"', !/5 tarjetas/.test(binoTxt), binoTxt.slice(0, 200));
  // REPARO BINO: singular «1 punto» (José Arturo) y plural intacto (Aragón)
  async function binoPreguntar(q) {
    await page.fill('#bino-input', q);
    await page.keyboard.press('Enter');
    await sleep(800);
    return page.evaluate(() => {
      const msgs = [...document.querySelectorAll('#bino-messages > *')];
      return msgs.length ? msgs[msgs.length - 1].textContent : '';
    });
  }
  const binoJA = await binoPreguntar('José Arturo de Jesús Pérez');
  console.log('Bino ficha José Arturo:', binoJA.slice(0, 300));
  check('Bino ficha José Arturo dice "1 punto" (singular)', /1 punto\)/.test(binoJA), binoJA.slice(0, 200));
  check('Bino ficha José Arturo ya NO dice "1 puntos"', !/1 puntos/.test(binoJA), binoJA.slice(0, 200));
  const binoAr = await binoPreguntar('Laura Aragón');
  console.log('Bino ficha Aragón:', binoAr.slice(0, 300));
  check('Bino ficha Aragón dice "3 puntos" (plural intacto)', /3 puntos\)/.test(binoAr), binoAr.slice(0, 200));
  // --- LifeFX: cada efecto con su gesto, medido en panel réplica visible ---
  console.log('\n--- LifeFX por efecto (panel réplica) ---');
  const fx = await page.evaluate(async () => {
    const sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));
    const scaleX = (el) => {
      const t = getComputedStyle(el).transform;
      if (!t || t === 'none') return 1;
      const m = t.match(/matrix\(([^)]+)\)/);
      return m ? parseFloat(m[1].split(',')[0]) : 1;
    };
    const pool = window.__binoPoolExamen();
    const porEfecto = {};
    pool.forEach((p) => { if (p.grafico && !porEfecto[p.grafico.efecto]) porEfecto[p.grafico.efecto] = p; });
    const out = {};
    for (const ef of Object.keys(porEfecto)) {
      const spec = porEfecto[ef];
      const host = document.createElement('div');
      host.style.cssText = 'position:fixed;left:10px;top:10px;width:520px;z-index:99999;background:#fff;border:1px solid #000';
      document.body.appendChild(host);
      host.innerHTML = window.__binoGraficoPregunta(spec);
      window.__binoAnimarGrafico(host, ef);
      const muestras = [];
      for (let i = 0; i < 30; i++) {
        const prog = host.querySelector('.ring .prog');
        const bars = [...host.querySelectorAll('.ex-gbar i')];
        const riesgo = host.querySelector('.ex-gfila[data-riesgo="1"]');
        muestras.push({
          off: prog ? parseFloat(getComputedStyle(prog).strokeDashoffset) : null,
          txt: host.querySelector('.ring [data-contar]') ? host.querySelector('.ring [data-contar]').textContent : null,
          scales: bars.map((b) => Math.round(scaleX(b) * 1000) / 1000),
          widths: bars.map((b) => Math.round(b.getBoundingClientRect().width * 10) / 10),
          anims: [...new Set(bars.map((b) => getComputedStyle(b).animationName))],
          filtroRiesgo: riesgo ? getComputedStyle(riesgo).filter : null,
          animRiesgo: riesgo ? getComputedStyle(riesgo).animationName : null,
        });
        await sleep2(200);
      }
      const allScales = muestras.flatMap((m) => m.scales);
      const lastScales = muestras[muestras.length - 1].scales;
      out[ef] = {
        tipo: spec.grafico.tipo, titulo: spec.grafico.titulo, id: spec.id,
        offSerie: muestras.map((m) => m.off),
        txtSerie: [...new Set(muestras.map((m) => m.txt))],
        scaleMin: allScales.length ? Math.min(...allScales) : null,
        scaleMax: allScales.length ? Math.max(...allScales) : null,
        scaleFinal: lastScales.length ? lastScales[0] : null,
        widthFinal: muestras[muestras.length - 1].widths,
        anims: [...new Set(muestras.flatMap((m) => m.anims))],
        filtrosRiesgo: [...new Set(muestras.map((m) => m.filtroRiesgo))].slice(0, 8),
        animRiesgo: [...new Set(muestras.map((m) => m.animRiesgo))],
        cambia: JSON.stringify(muestras[0]) !== JSON.stringify(muestras[muestras.length - 1]),
      };
      host.remove();
    }
    return out;
  });
  console.log('LifeFX:', JSON.stringify(fx, null, 1));
  check('LifeFX anillo-progreso: dashoffset cambia y texto cuenta', fx['anillo-progreso'] && new Set(fx['anillo-progreso'].offSerie).size > 2 && fx['anillo-progreso'].txtSerie.length > 1, JSON.stringify(fx['anillo-progreso'] && { off: fx['anillo-progreso'].offSerie, txt: fx['anillo-progreso'].txtSerie }));
  check('LifeFX escalonado: scaleX sube 0→1', fx.escalonado && fx.escalonado.scaleMin < 0.5 && fx.escalonado.scaleFinal >= 0.99, JSON.stringify(fx.escalonado && { min: fx.escalonado.scaleMin, fin: fx.escalonado.scaleFinal, anims: fx.escalonado.anims }));
  check('LifeFX resorte-barra: sobreimpulso scaleX>1.05 y final 1', fx['resorte-barra'] && fx['resorte-barra'].scaleMax > 1.05 && Math.abs(fx['resorte-barra'].scaleFinal - 1) < 0.01, JSON.stringify(fx['resorte-barra'] && { max: fx['resorte-barra'].scaleMax, fin: fx['resorte-barra'].scaleFinal, anims: fx['resorte-barra'].anims }));
  check('LifeFX meta-pulso: fila en riesgo late (filter cambia)', fx['meta-pulso'] && fx['meta-pulso'].filtrosRiesgo.length > 1, JSON.stringify(fx['meta-pulso'] && { filtros: fx['meta-pulso'].filtrosRiesgo, anim: fx['meta-pulso'].animRiesgo }));
  check('LifeFX acumulado-periodo: scaleX sube 0→1 (serie 19 filas)', fx['acumulado-periodo'] && fx['acumulado-periodo'].scaleMin < 0.5 && fx['acumulado-periodo'].scaleFinal >= 0.99, JSON.stringify(fx['acumulado-periodo'] && { min: fx['acumulado-periodo'].scaleMin, fin: fx['acumulado-periodo'].scaleFinal }));
  check('LifeFX acumulado-periodo es la pregunta serie-diaria-top', fx['acumulado-periodo'] && fx['acumulado-periodo'].id === 'serie-diaria-top', fx['acumulado-periodo'] && fx['acumulado-periodo'].id);
  // pool en página = 13
  const poolInfo = await page.evaluate(() => {
    const p = window.__binoPoolExamen();
    return { n: p.length, ids: p.map((x) => x.id), efectos: p.map((x) => x.grafico.efecto) };
  });
  check('pool en página = 13', poolInfo.n === 13, JSON.stringify(poolInfo));
  await page.screenshot({ path: OUT + '/portada-1440.png' });
  await ctx.close();
}

// ---------- FASE 390 ----------
if (FASE === '390' || FASE === 'todo') {
  console.log('\n=== PORTADA 390 ===');
  const { ctx, page, st } = await newPage({ width: 390, height: 844 });
  await page.goto(BASE + '/' + PAGINA, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__tiktokPortada && window.__tiktokPortada.datos, { timeout: 25000 });
  await sleep(2500);
  const ov = await page.evaluate(OVERFLOW_FN);
  check('390 sin overflow horizontal', ov.scrollW <= ov.vw + 1 && ov.offenders.length === 0, 'scrollW=' + ov.scrollW + ' ' + JSON.stringify(ov.offenders));
  const m2 = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('.mision .mk').forEach((h) => {
      const t = h.textContent;
      if (/%/.test(t)) {
        const range = document.createRange();
        const idx = t.lastIndexOf('%');
        range.setStart(h.firstChild, Math.max(0, idx - 4));
        range.setEnd(h.firstChild, idx + 1);
        out.push({ t: t.trim(), rects: range.getClientRects().length });
      }
    });
    return out;
  });
  check('390 m2: % de títulos en 1 línea (4)', m2.length === 4 && m2.every((x) => x.rects === 1), JSON.stringify(m2));
  const c390 = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('.nav-grid .nav-card')];
    const gridCols = getComputedStyle(document.querySelector('.nav-grid')).gridTemplateColumns.split(' ').length;
    return { n: cards.length, cols: gridCols, txt: document.body.innerText.includes('13 / 13') };
  });
  check('390 6 tarjetas, retícula 2 cols (3×2)', c390.n === 6 && c390.cols === 2, JSON.stringify(c390));
  check('390 misión 13/13 visible', c390.txt);
  check('390 0 errores de consola', st.consoleErrs.length === 0, JSON.stringify(st.consoleErrs));
  check('390 0 pageerrors', st.pageErrs.length === 0, JSON.stringify(st.pageErrs));
  await page.screenshot({ path: OUT + '/portada-390.png' });
  await ctx.close();
}

// ---------- FASE examen ----------
const POOL_FN = () => {
  const p = window.__binoPoolExamen();
  return p.map((q) => ({ id: q.id, texto: q.texto, opciones: q.opciones, correcta: q.correcta, correctaTxt: q.opciones[q.correcta], efecto: q.grafico && q.grafico.efecto, tipoGraf: q.grafico && q.grafico.tipo, nFilas: q.grafico && q.grafico.filas && q.grafico.filas.length }));
};
async function abrirPuerta(page) {
  // pica la 6ª tarjeta (Piso 3D) sin 5/5: debe abrir el modal en pasoNombre
  await page.click('.nav-grid .nav-card:nth-child(6)');
  await page.waitForSelector('#ex-nombre', { timeout: 8000 });
  return true;
}
async function aPregunta(page, nombre) {
  await page.fill('#ex-nombre', nombre);
  await page.click('#ex-empezar');
  // pasoConfirmar única -> Sí, soy yo (o selector de canal si aplica)
  await sleep(600);
  const siSoy = await page.$('#ex-si-soy');
  if (siSoy) await page.click('#ex-si-soy');
  await page.waitForSelector('.ex-preg', { timeout: 10000 });
}
async function responderActual(page, correcta) {
  const pool = await page.evaluate(POOL_FN);
  const pregTxt = await page.evaluate(() => (document.querySelector('.ex-preg') || {}).textContent);
  const q = pool.find((x) => x.texto === pregTxt);
  if (!q) throw new Error('pregunta sin match en pool: ' + pregTxt);
  const objetivo = correcta ? q.correctaTxt : q.opciones.find((o) => o !== q.correctaTxt);
  const btns = await page.$$('.ex-op');
  for (const b of btns) {
    const t = (await b.textContent()).trim();
    if (t === objetivo.trim()) { await b.click(); return q; }
  }
  throw new Error('opción no encontrada: ' + objetivo);
}
async function esperarPreguntaOResultado(page, prevTxt) {
  await page.waitForFunction((prev) => {
    const p = document.querySelector('.ex-preg');
    const res = document.querySelector('.ex-puntaje');
    return (res && true) || (p && p.textContent !== prev);
  }, prevTxt, { timeout: 10000 });
}
async function muestraGrafico(page) {
  return page.evaluate(async () => {
    const sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));
    const scaleX = (el) => {
      const t = getComputedStyle(el).transform;
      if (!t || t === 'none') return 1;
      const m = t.match(/matrix\(([^)]+)\)/);
      return m ? parseFloat(m[1].split(',')[0]) : 1;
    };
    const panel = document.getElementById('ex-grafico');
    if (!panel) return { error: 'sin panel' };
    const muestras = [];
    for (let i = 0; i < 20; i++) {
      const prog = panel.querySelector('.ring .prog');
      const bars = [...panel.querySelectorAll('.ex-gbar i')];
      const riesgo = panel.querySelector('.ex-gfila[data-riesgo="1"]');
      muestras.push({
        off: prog ? parseFloat(getComputedStyle(prog).strokeDashoffset) : null,
        txt: panel.querySelector('.ring [data-contar]') ? panel.querySelector('.ring [data-contar]').textContent : null,
        scales: bars.map((b) => Math.round(scaleX(b) * 1000) / 1000),
        nBars: bars.length,
        filtroRiesgo: riesgo ? getComputedStyle(riesgo).filter : null,
      });
      await sleep2(200);
    }
    const allScales = muestras.flatMap((m) => m.scales);
    const lastScales = muestras[muestras.length - 1].scales;
    return {
      muestras, cambia: JSON.stringify(muestras[0]) !== JSON.stringify(muestras[muestras.length - 1]),
      scaleMin: allScales.length ? Math.min(...allScales) : null,
      scaleMax: allScales.length ? Math.max(...allScales) : null,
      scaleFinal: lastScales.length ? lastScales[0] : null,
      sobreimpulso: allScales.length ? Math.max(...allScales) > 1.05 : false,
      filtrosRiesgo: [...new Set(muestras.map((m) => m.filtroRiesgo))],
      nBars: muestras[0].nBars,
    };
  });
}

if (FASE === 'examen' || FASE === 'todo') {
  console.log('\n=== EXAMEN (local, POST abortados) ===');
  const { ctx, page, st } = await newPage({ width: 1440, height: 900 });
  await page.goto(BASE + '/' + PAGINA, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__tiktokPortada && window.__tiktokPortada.datos, { timeout: 25000 });
  await sleep(1200);
  const pool = await page.evaluate(POOL_FN);
  console.log('pool en página:', pool.length, 'ids:', pool.map((p) => p.id).join(','));
  check('examen pool 13 en página', pool.length === 13, JSON.stringify(pool.map((p) => p.id)));
  const serie = pool.find((p) => p.id === 'serie-diaria-top');
  check('serie en pool, correcta 6 oct 2026', serie && serie.correctaTxt === '6 oct 2026', JSON.stringify(serie && serie.correctaTxt));
  check('serie gráfico 19 filas', serie && serie.nFilas === 19, serie && serie.nFilas);
  const r1ids = ['cumplimiento-equipo', 'canal-mas-llamadas', 'asesor-top-llamadas', 'monto-recuperado', 'mision-cerca-meta'];
  // --- puerta bloquea + cierre en pasoNombre (X / Esc / clic-fuera) ---
  for (const modo of ['X', 'Esc', 'click-fuera']) {
    await abrirPuerta(page);
    check('puerta: modal abre en pasoNombre (' + modo + ')', await page.evaluate(() => !!document.getElementById('ex-nombre')));
    if (modo === 'X') await page.click('#ex-cerrar-x');
    else if (modo === 'Esc') await page.keyboard.press('Escape');
    else {
      const box = await page.evaluate(() => { const o = document.getElementById('bino-examen'); const r = o.getBoundingClientRect(); return { x: r.left + 5, y: r.top + 5 }; });
      await page.mouse.click(box.x, box.y);
    }
    await sleep(400);
    check('puerta: modal cierra con ' + modo + ' en pasoNombre', await page.evaluate(() => !document.getElementById('bino-examen').classList.contains('on')));
  }
  check('cierre en pasoNombre: 0 POST a /api/bino-examen', st.postExamen === 0, 'POST=' + st.postExamen);
  // --- cierre en pregunta (X / Esc / clic-fuera) sin consumir intento ---
  for (const modo of ['X', 'Esc', 'click-fuera']) {
    await abrirPuerta(page);
    await aPregunta(page, 'José Arturo');
    const progTxt = await page.evaluate(() => (document.querySelector('.ex-prog') || {}).textContent);
    check('pregunta: llega a PREGUNTA 1 (' + modo + ')', /PREGUNTA 1 DE 5/.test(progTxt), progTxt);
    if (modo === 'X') await page.click('#ex-cerrar-x');
    else if (modo === 'Esc') await page.keyboard.press('Escape');
    else {
      const box = await page.evaluate(() => { const o = document.getElementById('bino-examen'); const r = o.getBoundingClientRect(); return { x: r.left + 5, y: r.top + 5 }; });
      await page.mouse.click(box.x, box.y);
    }
    await sleep(400);
    check('pregunta: modal cierra con ' + modo + ' SIN consumir intento', await page.evaluate(() => !document.getElementById('bino-examen').classList.contains('on')));
  }
  check('cierre en pregunta: 0 POST a /api/bino-examen', st.postExamen === 0, 'POST=' + st.postExamen);
  // la puerta sigue bloqueada tras los cierres
  await abrirPuerta(page);
  check('tras cierres, la puerta sigue bloqueada (reabre en pasoNombre)', await page.evaluate(() => !!document.getElementById('ex-nombre')));
  await page.click('#ex-cerrar-x');
  await sleep(300);
  // --- homónimo Andrea Quiroz: selector BNPL M1 / PL M1 ---
  await abrirPuerta(page);
  await page.fill('#ex-nombre', 'Andrea Quiroz');
  await page.click('#ex-empezar');
  await sleep(700);
  const hom = await page.evaluate(() => [...document.querySelectorAll('.ex-op')].map((b) => b.textContent.trim()));
  console.log('homónimo Andrea Quiroz opciones:', JSON.stringify(hom));
  check('homónimo Andrea Quiroz: 2 opciones con canal BNPL M1 / PL M1', hom.length === 2 && hom.some((t) => t.includes('BNPL M1')) && hom.some((t) => t.includes('PL M1')), JSON.stringify(hom));
  await page.click('#ex-cerrar-x');
  await sleep(300);
  // --- ronda 1: 4/5 a propósito, luego intento 2 con gráfico por pregunta ---
  await abrirPuerta(page);
  await aPregunta(page, 'José Arturo');
  const r1hechas = [];
  for (let i = 0; i < 5; i++) {
    const prevTxt = await page.evaluate(() => (document.querySelector('.ex-preg') || {}).textContent);
    const q = await responderActual(page, i < 4); // Q5 mal a propósito
    r1hechas.push(q.id);
    await esperarPreguntaOResultado(page, prevTxt);
  }
  console.log('R1 hechas:', r1hechas.join(','));
  check('R1: 5 preguntas en orden (las 5 primarias)', JSON.stringify(r1hechas) === JSON.stringify(r1ids), JSON.stringify(r1hechas));
  const puntaje1 = await page.evaluate(() => (document.querySelector('.ex-puntaje') || {}).textContent);
  check('R1: puntaje 4/5', puntaje1.trim() === '4 / 5', puntaje1);
  check('R1: ofrece intento 2', await page.evaluate(() => !!document.getElementById('ex-intento-2')));
  const postTrasR1 = st.postExamen;
  console.log('POST a /api/bino-examen tras R1 (abortados, 0 reales):', postTrasR1);
  const cola1 = await page.evaluate(() => JSON.parse(localStorage.getItem('bino-examenes-pendientes') || '[]'));
  console.log('cola local tras R1:', JSON.stringify(cola1).slice(0, 300));
  check('R1: resultado en cola local (no se perdió al fallar el POST)', cola1.length >= 1, JSON.stringify(cola1.length));
  await page.click('#ex-intento-2');
  await page.waitForSelector('.ex-preg', { timeout: 10000 });
  // intento 2: gráfico por pregunta + 5/5
  const r2hechas = [];
  const fxR2 = {};
  let serieVista = false;
  for (let i = 0; i < 5; i++) {
    const prevTxt = await page.evaluate(() => (document.querySelector('.ex-preg') || {}).textContent);
    const poolNow = await page.evaluate(POOL_FN);
    const q = poolNow.find((x) => x.texto === prevTxt);
    r2hechas.push(q.id);
    if (q.id === 'serie-diaria-top') serieVista = true;
    const btnGraf = await page.$('#ex-ver-grafico');
    check('R2 Q' + (i + 1) + ' (' + q.id + '): botón Ver gráfico presente', !!btnGraf);
    if (btnGraf) {
      await page.click('#ex-ver-grafico');
      await sleep(300);
      const m = await muestraGrafico(page);
      fxR2[q.id] = { efecto: q.efecto, cambia: m.cambia, sobreimpulso: m.sobreimpulso, nBars: m.nBars, off: m.muestras.map((s) => s.off), scaleMin: m.scaleMin, scaleMax: m.scaleMax };
      check('R2 Q' + (i + 1) + ' (' + q.id + ', ' + q.efecto + '): gráfico anima de verdad', m.cambia, JSON.stringify(m).slice(0, 200));
      if (q.efecto === 'resorte-barra') check('R2 resorte-barra: sobreimpulso medido', m.sobreimpulso, 'max=' + m.scaleMax);
      if (q.efecto === 'anillo-progreso') check('R2 anillo-progreso: dashoffset cambia', new Set(m.muestras.map((s) => s.off)).size > 2, JSON.stringify(m.muestras.map((s) => s.off)));
      if (q.id === 'serie-diaria-top') check('R2 serie: 19 barras', m.nBars === 19, 'nBars=' + m.nBars);
    }
    await responderActual(page, true);
    await esperarPreguntaOResultado(page, prevTxt);
  }
  console.log('R2 hechas:', r2hechas.join(','), 'fx:', JSON.stringify(fxR2));
  check('R2: 5 preguntas nuevas (sin repetir R1)', r2hechas.length === 5 && r2hechas.every((id) => !r1ids.includes(id)), JSON.stringify(r2hechas));
  const puntaje2 = await page.evaluate(() => (document.querySelector('.ex-puntaje') || {}).textContent);
  check('R2: puntaje 5/5', puntaje2.trim() === '5 / 5', puntaje2);
  check('R2: botón Cerrar y seguir con el tablero', await page.evaluate(() => !!document.getElementById('ex-cerrar')));
  await page.click('#ex-cerrar');
  await sleep(500);
  check('tras 5/5 el modal cierra', await page.evaluate(() => !document.getElementById('bino-examen').classList.contains('on')));
  console.log('POST a /api/bino-examen totales (abortados, 0 reales):', st.postExamen, '| GET locales:', st.getExamen);
  check('examen: 0 POST reales a /api/bino-examen (solo intentos abortados en local)', st.postExamen <= 2, 'POST intentados=' + st.postExamen);
  // --- puerta abierta: la 6ª tarjeta navega al Piso ---
  await page.click('.nav-grid .nav-card:nth-child(6)');
  await sleep(800);
  console.log('intentos de navegación registrados:', JSON.stringify(st.navAttempts));
  check('puerta abierta: clic a Piso 3D navega a su URL', st.navAttempts.some((u) => u === PISO_URL), JSON.stringify(st.navAttempts));
  check('puerta abierta: NO se reabre el modal', await page.evaluate(() => { const o = document.getElementById('bino-examen'); return !o || !o.classList.contains('on'); }));
  // La navegación abortada (ruta) deja la pestaña en página de error: se
  // vuelve a la Portada y se reabre la puerta con el mismo flag que deja el
  // examen aprobado (localStorage bino-examen-hecho = fecha de hoy, como
  // verifica el propio self-test). La navegación Tableau se prueba real.
  await page.goto(BASE + '/' + PAGINA, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.evaluate(() => {
    const d = new Date();
    const f = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    localStorage.setItem('bino-examen-hecho', f);
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__tiktokPortada && window.__tiktokPortada.datos, { timeout: 25000 });
  await page.click('.nav-grid .nav-card:nth-child(1)');
  await sleep(800);
  check('puerta abierta: clic a Dirección navega a Tableau', st.navAttempts.some((u) => u.includes('online.tableau.com')), JSON.stringify(st.navAttempts));
  // Los POST abortados por el harness dejan 1 eco «Failed to load resource:
  // net::ERR_FAILED» cada uno en consola (verificado con sonda aparte:
  // 1 POST abortado = 1 eco; la navegación Tableau abortada no deja eco).
  // Se descuentan esos ecos: el resto debe ser 0.
  const errsNoPost = st.consoleErrs.filter((e) => e !== 'Failed to load resource: net::ERR_FAILED');
  check('examen: 0 errores de consola salvo ecos de POST abortados (' + st.postExamen + ')', errsNoPost.length === 0, JSON.stringify(st.consoleErrs));
  check('examen: 0 pageerrors', st.pageErrs.length === 0, JSON.stringify(st.pageErrs));
  console.log('serie vista en R1/R2 del modal:', serieVista);
  await ctx.close();
}

console.log('\n=== RESUMEN PORTADA: ' + pass + ' PASS, ' + fail + ' FAIL ===');
if (fails.length) console.log('FAILs:\n- ' + fails.join('\n- '));
await browser.close();
srv.close();
process.exit(fail ? 1 : 0);
