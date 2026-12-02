// Verificación INDEPENDIENTE del Piso 3D (perfil de referencia: TikTok).
// Sin push/R2/PAT/navegador en vivo. Uso: node verificar-piso.mjs [1440|390|todo|baseline] [raiz-stage]
// Env: VERIF_RAIZ, VERIF_DATOS (JSON vivo), VERIF_SALIDA, VERIF_PUERTO (18081),
// VERIF_PUERTO_CANON (18084), VERIF_CANON (dir baseline, opcional),
// VERIF_PROXY (18098), VERIF_PAGINA, VERIF_RUTA_DATOS, VERIF_PORTADA_URL.
// Los valores esperados (sello, Top 5, zoom 0,82, semáforo) son del perfil
// TikTok; para otro libro, ajustar las env de arriba y las expectativas.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { loadPlaywright, chromeExe } = require('./lib-verificacion.cjs');
const { chromium } = loadPlaywright();
const EXE = chromeExe();
const ROOT = path.resolve(process.env.VERIF_RAIZ || process.argv[3] || 'stage/portafolio');
const CANON = process.env.VERIF_CANON || ''; // baseline canónico opcional; sin él se omite la fase baseline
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
const { staticServer } = require('./lib-verificacion.cjs');
const PORT = +(process.env.VERIF_PUERTO || 18081);
const PORT_CANON = +(process.env.VERIF_PUERTO_CANON || 18084);
const PAGINA = process.env.VERIF_PAGINA || 'piso-3d-tiktok/index.html';
const BASE = 'http://127.0.0.1:' + PORT;
const PORTADA_URL = process.env.VERIF_PORTADA_URL || 'https://vuneit450.github.io/portafolio/portafolio/tiktok-portada/';
const srv = await staticServer(ROOT, PORT);
const srvCanon = CANON ? await staticServer(CANON, PORT_CANON) : null;
console.log('static stage ' + PORT + (CANON ? ', canonical ' + PORT_CANON : ' (sin baseline canónico)'));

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
  const st = { consoleErrs: [], pageErrs: [], failedReqs: [], navAttempts: [] };
  page.on('console', (m) => { if (m.type() === 'error') st.consoleErrs.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => st.pageErrs.push(String(e).slice(0, 200)));
  page.on('requestfailed', (r) => st.failedReqs.push(r.url().slice(0, 120) + ' :: ' + (r.failure() || {}).errorText));
  await page.route(process.env.VERIF_RUTA_DATOS || '**/api/tiktok.json', (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: VIVO }));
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
const PROJ_FN = () => {
  const wrap = document.getElementById('scene-wrap');
  const e = window.__encuadre;
  if (!e || !window.THREE || !window.MUNDO) return { error: 'sin encuadre/THREE/MUNDO' };
  const cam = new THREE.PerspectiveCamera(48, wrap.clientWidth / wrap.clientHeight, 0.1, 500);
  const s = Math.sin(Math.PI / 4), c = Math.cos(Math.PI / 4);
  cam.position.set(0, e.dVista * c, e.cz + e.dVista * s);
  cam.lookAt(0, 0, e.cz);
  cam.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  let maxX = 0, minY = 1, maxY = -1;
  function pt(x, z, contenido) { v.set(x, 0, z).project(cam); if (Math.abs(v.x) > maxX) maxX = Math.abs(v.x); if (contenido) { if (v.y < minY) minY = v.y; if (v.y > maxY) maxY = v.y; } }
  const W = window.MUNDO;
  pt(-W.w / 2, -W.d / 2, false); pt(W.w / 2, -W.d / 2, false); pt(-W.w / 2, W.d / 2, false); pt(W.w / 2, W.d / 2, false);
  (window.ZONAS || []).forEach((z) => { pt(z.x - z.w / 2, z.z - z.d / 2, true); pt(z.x + z.w / 2, z.z - z.d / 2, true); pt(z.x - z.w / 2, z.z + z.d / 2, true); pt(z.x + z.w / 2, z.z + z.d / 2, true); });
  (window.AREAS_POS || []).forEach((a) => { pt(a.x - a.w / 2, a.z - a.d / 2, true); pt(a.x + a.w / 2, a.z - a.d / 2, true); pt(a.x - a.w / 2, a.z + a.d / 2, true); pt(a.x + a.w / 2, a.z + a.d / 2, true); });
  return { wrap: { w: wrap.clientWidth, h: wrap.clientHeight }, encuadre: e, maxX: +maxX.toFixed(3), minY: +minY.toFixed(3), maxY: +maxY.toFixed(3), alto: +(maxY - minY).toFixed(3) };
};
// Distancias en px entre escritorios vecinos en pantalla (densidad de plaquitas)
// + envergadura del piso en px. Sirve para cuantificar el encogimiento o1.
const DENSIDAD_FN = async () => {
  const ases = window.__tiktok3d.asesores();
  const r = document.getElementById('scene-wrap').getBoundingClientRect();
  const pts = [];
  for (const a of ases) {
    const p = window.__posPantalla(a.id);
    if (p) pts.push({ id: a.id, x: r.left + p.x, y: r.top + p.y });
  }
  let minD = 1e9; const ds = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
    ds.push(d); if (d < minD) minD = d;
  }
  ds.sort((a, b) => a - b);
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  return { n: pts.length, spanX: Math.round(Math.max(...xs) - Math.min(...xs)), spanY: Math.round(Math.max(...ys) - Math.min(...ys)), minVecino: Math.round(minD), medianaVecino: Math.round(ds[Math.floor(ds.length / 2)]) };
};

// Medición del encuadre con la cámara REAL reconstruida desde __encuadre
// (mismo método del agente del reparo-encuadre): cuartos, rótulos (planos),
// textos de rótulo, zonas, envergadura del piso en px y plaquita (sprite
// 1,3 u, eje up de la cámara). Sirve para el veredicto o1.
const MEDIR_FN = () => {
  const wrap = document.getElementById('scene-wrap');
  const e = window.__encuadre;
  if (!e || !window.THREE || !window.MUNDO || !window.ZONAS || !window.AREAS_POS) return { error: 'sin encuadre/THREE/MUNDO' };
  const cam = new THREE.PerspectiveCamera(48, wrap.clientWidth / wrap.clientHeight, 0.1, 500);
  const s = Math.sin(Math.PI / 4), c = Math.cos(Math.PI / 4);
  cam.position.set(0, e.dVista * c, e.cz + e.dVista * s);
  cam.lookAt(0, 0, e.cz);
  cam.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  const up = new THREE.Vector3(0, s, -c);
  function rango(pts) {
    let minX = 1, maxX = -1, minY = 1, maxY = -1;
    for (const [x, z] of pts) { v.set(x, 0, z).project(cam); if (v.x < minX) minX = v.x; if (v.x > maxX) maxX = v.x; if (v.y < minY) minY = v.y; if (v.y > maxY) maxY = v.y; }
    return { minX: +minX.toFixed(3), maxX: +maxX.toFixed(3), minY: +minY.toFixed(3), maxY: +maxY.toFixed(3) };
  }
  const cuartos = [], planos = [], textos = [], zonas = [];
  window.ZONAS.forEach((z) => { [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { cuartos.push([z.x + sx * z.w / 2, z.z + sz * z.d / 2]); zonas.push([z.x + sx * z.w / 2, z.z + sz * z.d / 2]); }); });
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 88;
  const g = cv.getContext('2d');
  const areasTxt = [];
  window.AREAS_POS.forEach((a) => {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => cuartos.push([a.x + sx * a.w / 2, a.z + sz * a.d / 2]));
    const labW = Math.min(13, a.w - 2), lz = a.z - a.d / 2 + 1.5;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => planos.push([a.x + sx * labW / 2, lz + sz * 0.9]));
    const tam = a.area.nombre.length > 10 ? 34 : 44;
    g.font = '800 ' + tam + 'px Archivo, sans-serif';
    const textW = (g.measureText(a.area.nombre.toUpperCase()).width / 512) * labW;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => textos.push([a.x + sx * textW / 2, lz + sz * 0.9]));
    v.set(a.x, 0, lz).project(cam);
    areasTxt.push({ id: a.area.id, nombre: a.area.nombre, ndcX: +v.x.toFixed(3), px: Math.round((v.x * 0.5 + 0.5) * wrap.clientWidth) });
  });
  const desks = [];
  window.ZONAS.forEach((z) => z.desks.forEach((d) => desks.push({ x: d.x, z: d.z })));
  let pxMinX = 1e9, pxMaxX = -1e9, pxMinY = 1e9, pxMaxY = -1e9;
  for (const d of desks) {
    v.set(d.x, 2.4, d.z).project(cam);
    const px = (v.x * 0.5 + 0.5) * wrap.clientWidth, py = (-v.y * 0.5 + 0.5) * wrap.clientHeight;
    if (px < pxMinX) pxMinX = px; if (px > pxMaxX) pxMaxX = px; if (py < pxMinY) pxMinY = py; if (py > pxMaxY) pxMaxY = py;
  }
  function placaPx(d) {
    const c0 = new THREE.Vector3(d.x, 2.55, d.z + 0.68);
    const p1 = c0.clone().addScaledVector(up, 0.65).project(cam);
    const p2 = c0.clone().addScaledVector(up, -0.65).project(cam);
    const y1 = (-p1.y * 0.5 + 0.5) * wrap.clientHeight, y2 = (-p2.y * 0.5 + 0.5) * wrap.clientHeight;
    const x1 = (p1.x * 0.5 + 0.5) * wrap.clientWidth, x2 = (p2.x * 0.5 + 0.5) * wrap.clientWidth;
    return Math.hypot(x1 - x2, y1 - y2);
  }
  const placas = desks.map(placaPx).sort((a, b) => a - b);
  let best = desks[0], bestD = 1e9;
  for (const d of desks) { const dd = Math.hypot(d.x, d.z); if (dd < bestD) { bestD = dd; best = d; } }
  return {
    wrap: { w: wrap.clientWidth, h: wrap.clientHeight }, encuadre: e,
    cuartos: rango(cuartos), planos: rango(planos), textos: rango(textos), zonas: rango(zonas),
    areasTxt,
    pisoPx: { w: Math.round(pxMaxX - pxMinX), h: Math.round(pxMaxY - pxMinY) },
    placaCentro: +placaPx(best).toFixed(1), placaMed: +placas[Math.floor(placas.length / 2)].toFixed(1),
    placaMin: +placas[0].toFixed(1), placaMax: +placas[placas.length - 1].toFixed(1),
  };
};
const KEYFRAMES_FN = () => {
  const out = {};
  for (const sh of document.styleSheets) {
    let rules; try { rules = sh.cssRules; } catch { continue; }
    for (const r of rules) {
      if (r && r.name) {
        let txt = '';
        try { txt = r.cssText || ''; } catch {}
        out[r.name] = txt;
      }
    }
  }
  return out;
};


async function safeShot(page, p) { try { await page.screenshot({ path: p, timeout: 60000 }); } catch (e) { console.log('  (screenshot omitido: ' + String(e.message).slice(0, 100) + ')'); } }

async function fasePiso(vp, tag) {
  console.log(`\n=== PISO ${vp.width} ===`);
  const { ctx, page, st } = await newPage(vp);
  await page.goto(BASE + '/' + PAGINA, { waitUntil: 'domcontentloaded', timeout: 60000 });
  try { await page.waitForFunction(() => window.__tiktokVivo && window.__tiktokVivo.estado !== 'pendiente', { timeout: 30000 }); } catch { check(tag + ' vivo resuelve', false); }
  await sleep(2000);
  const info = await page.evaluate(() => ({
    vivo: window.__tiktokVivo,
    modo: window.__modoEscena ? window.__modoEscena() : null,
    escritorios: window.__conteoEscritorios ? window.__conteoEscritorios() : null,
    sello: (document.getElementById('sello-vivo') || {}).textContent || null,
    nowCounts: (document.getElementById('now-counts') || {}).textContent || null,
    top5: window.__tiktok3d ? window.__tiktok3d.top5() : null,
    lifeFX: window.__lifeFX ? window.__lifeFX.efectos : null,
    backHref: (() => { const a = document.querySelector('.vistanav a[href*="tiktok-portada"]'); return a ? a.getAttribute('href') : null; })(),
  }));
  console.log(tag + ' info:', JSON.stringify(info));
  check(tag + ' JSON vivo sello 00:54:18', info.vivo && info.vivo.actualizadoISO === '2026-12-02T00:54:18-06:00', JSON.stringify(info.vivo));
  check(tag + ' modo 3d, 22 escritorios', info.modo === '3d' && info.escritorios === 22, info.modo + '/' + info.escritorios);
  check(tag + ' sello DESACTUALIZADO · 00:54', info.sello === 'DESACTUALIZADO · actualizado 00:54', info.sello);
  check(tag + ' semáforo 0/7/12/3', (info.nowCounts || '').includes('0 verde · 7 ámbar · 12 rojo · 3 sin datos'), info.nowCounts);
  check(tag + ' Top5 Aragón 3, Quiroz 3, Rosas 2, Ruiz 2, Roberto 2',
    JSON.stringify((info.top5 || []).map((x) => [x.nombre, x.puntos])) === JSON.stringify([['Laura Andrea Aragón Novelo', 3], ['Andrea Quiroz Valenzuela', 3], ['Fátima Berenice Rosas Ordaz', 2], ['Montserrat Ruiz Guillen', 2], ['Roberto Huerta Hernández', 2]]),
    JSON.stringify(info.top5));
  check(tag + ' __lifeFX efectos reales [escalonado,resorte-barra,anillo-progreso]', JSON.stringify(info.lifeFX) === JSON.stringify(['escalonado', 'resorte-barra', 'anillo-progreso']), JSON.stringify(info.lifeFX));
  check(tag + ' m3 regreso href exacto', info.backHref === PORTADA_URL + '?tab=portada', info.backHref);
  const kf = await page.evaluate(KEYFRAMES_FN);
  check(tag + ' M3 keyframes lifefx presentes', ['lifefx-escalonado', 'lifefx-resorte-barra', 'lifefx-anillo-progreso'].every((k) => kf[k]), JSON.stringify(Object.keys(kf).filter((k) => k.includes('lifefx'))));
  const kfRules = kf;
  check(tag + ' M3 keyframe escalonado 0→--fxw', (kfRules['lifefx-escalonado'] || '').includes('width: 0') && (kfRules['lifefx-escalonado'] || '').includes('var(--fxw'), (kfRules['lifefx-escalonado'] || '').slice(0, 200));
  check(tag + ' M3 keyframe resorte con sobreimpulso --fxo', (kfRules['lifefx-resorte-barra'] || '').includes('60%') && (kfRules['lifefx-resorte-barra'] || '').includes('var(--fxo'), (kfRules['lifefx-resorte-barra'] || '').slice(0, 200));
  check(tag + ' M3 keyframe anillo --fxc→--fxoff', (kfRules['lifefx-anillo-progreso'] || '').includes('var(--fxc') && (kfRules['lifefx-anillo-progreso'] || '').includes('var(--fxoff'), (kfRules['lifefx-anillo-progreso'] || '').slice(0, 200));
  const ov = await page.evaluate(OVERFLOW_FN);
  check(tag + ' sin overflow horizontal', ov.scrollW <= ov.vw + 1 && ov.offenders.length === 0, 'scrollW=' + ov.scrollW + ' ' + JSON.stringify(ov.offenders));
  // --- o1 encuadre + densidad ---
  const proj = await page.evaluate(PROJ_FN);
  const dens = await page.evaluate(DENSIDAD_FN);
  console.log(tag + ' encuadre:', JSON.stringify(proj.encuadre), 'maxX(mundo):', proj.maxX, 'alto contenido:', proj.alto, 'densidad:', JSON.stringify(dens));
  const med = await page.evaluate(MEDIR_FN);
  console.log(tag + ' MEDIR encuadre:', JSON.stringify(med.encuadre), 'cuartos:', JSON.stringify(med.cuartos), 'planos:', JSON.stringify(med.planos), 'textos:', JSON.stringify(med.textos), 'zonas:', JSON.stringify(med.zonas));
  console.log(tag + ' MEDIR pisoPx:', JSON.stringify(med.pisoPx), 'placa centro/med/min/max:', med.placaCentro + '/' + med.placaMed + '/' + med.placaMin + '/' + med.placaMax);
  console.log(tag + ' MEDIR rótulos:', JSON.stringify(med.areasTxt));
  if (vp.width >= 1000) {
    check(tag + ' o1 criterio NUEVO: cuartos extremos fuera por diseño (solo borde exterior), contenido dentro en vertical', med.cuartos.minX < -0.98 && med.cuartos.maxX > 0.98 && med.cuartos.minY >= -0.98 && med.cuartos.maxY <= 0.98, JSON.stringify(med.cuartos));
    check(tag + ' o1 zoom entre 0.45 y 1.0', proj.encuadre.zoom >= 0.45 && proj.encuadre.zoom <= 1.0, 'zoom=' + proj.encuadre.zoom);
    check(tag + ' o1 REPARO zoom 0,82 (mínimo que completa rótulos)', med.encuadre.zoom === 0.82, 'zoom=' + med.encuadre.zoom);
    check(tag + ' o1 REPARO los 6 rótulos completos (|x|<=0.98)', med.planos.minX >= -0.98 && med.planos.maxX <= 0.98, 'planosX=[' + med.planos.minX + ',' + med.planos.maxX + ']');
    check(tag + ' o1 REPARO los 6 nombres completos (|x|<=0.98)', med.textos.minX >= -0.98 && med.textos.maxX <= 0.98, 'textosX=[' + med.textos.minX + ',' + med.textos.maxX + ']');
    check(tag + ' o1 REPARO piso más grande que stage malo (206x157)', med.pisoPx.w > 206 && med.pisoPx.h > 157, 'piso=' + med.pisoPx.w + 'x' + med.pisoPx.h);
    check(tag + ' o1 REPARO plaquita más grande que stage malo (centro 10,1 / med 8,9)', med.placaCentro > 10.1 && med.placaMed > 8.9, 'placa=' + med.placaCentro + '/' + med.placaMed);
  } else {
    check(tag + ' o1 móvil zoom retrato 0.30', proj.encuadre.zoom === 0.3, 'zoom=' + proj.encuadre.zoom);
    check(tag + ' o1 móvil contenido llena altura (alto>=0.9)', proj.alto >= 0.9, 'alto=' + proj.alto);
  }
  await page.screenshot({ path: OUT + `/piso-${vp.width}-inicial.png` });
  // --- o2 sello móvil ---
  const selloMovil = await page.evaluate(() => {
    const m = document.getElementById('sello-movil'), s = document.getElementById('sello-vivo');
    const vis = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).display !== 'none'; };
    return { movilText: m ? m.textContent : null, movilVisible: vis(m), movilStale: m ? m.classList.contains('stale') : null, movilDisplay: m ? getComputedStyle(m).display : null, vivoVisible: vis(s) };
  });
  if (vp.width <= 640) {
    check(tag + ' o2 sello compacto visible en móvil', selloMovil.movilVisible, JSON.stringify(selloMovil));
    check(tag + ' o2 sello compacto "DESACTUALIZADO · 00:54" en rojo', selloMovil.movilText === 'DESACTUALIZADO · 00:54' && selloMovil.movilStale === true, selloMovil.movilText);
    check(tag + ' o2 sello escritorio oculto en móvil', selloMovil.vivoVisible === false, 'vivoVisible=' + selloMovil.vivoVisible);
  } else {
    check(tag + ' o2 sello móvil oculto en escritorio', selloMovil.movilDisplay === 'none', selloMovil.movilDisplay);
    check(tag + ' o2 sello escritorio visible', selloMovil.vivoVisible === true, 'vivoVisible=' + selloMovil.vivoVisible);
  }
  // --- B1 + M3: panel Misiones (muestreo combinado 8 s) ---
  // Muestreo COMBINADO justo al abrir: el clic y el muestreo van en la
  // MISMA tarea JS (el click() + primer sample sin round-trip; si no, bajo
  // carga la animación de ~1 s ya va al 30-70 % cuando llega la 1ª muestra).
  const muestrasPanel = await page.evaluate(async () => {
    document.getElementById('btn-misiones').click();
    const bars = [...document.querySelectorAll('.mision-bar i')];
    const out = [];
    for (let i = 0; i < 16; i++) {
      const prog = document.querySelector('.fx-anillo-progreso .prog');
      const num = document.querySelector('.misiones-anillo-txt b.mono');
      out.push({
        barras: bars.map((b) => Math.round(b.getBoundingClientRect().width * 10) / 10),
        off: prog ? parseFloat(getComputedStyle(prog).strokeDashoffset) : null,
        num: num ? num.textContent : null,
      });
      await new Promise((r) => setTimeout(r, 500));
    }
    return out;
  });
  const panel = await page.evaluate(() => ({
    body: (document.getElementById('misiones-body') || {}).textContent || '',
    total: (document.getElementById('misiones-total') || {}).textContent || '',
    barras: document.querySelectorAll('.mision-bar i').length,
    anillo: !!document.querySelector('.fx-anillo-progreso .prog'),
  }));
  check(tag + ' B1 panel misión llamadas 13 de 13', panel.body.includes('Meta de llamadas ≥ 20 % (800/día)') && panel.body.includes('13 de 13'), panel.body.slice(0, 200));
  check(tag + ' B1 panel total 23 de 65', panel.total.includes('Total: 23 de 65'), panel.total);
  check(tag + ' B1 panel Top5 en orden Aragón/Quiroz/Rosas/Ruiz/Roberto',
    panel.body.indexOf('Laura Andrea Aragón Novelo') < panel.body.indexOf('Andrea Quiroz Valenzuela') &&
    panel.body.indexOf('Andrea Quiroz Valenzuela') < panel.body.indexOf('Fátima Berenice Rosas Ordaz') &&
    panel.body.indexOf('Fátima Berenice Rosas Ordaz') < panel.body.indexOf('Montserrat Ruiz Guillen') &&
    panel.body.indexOf('Montserrat Ruiz Guillen') < panel.body.indexOf('Roberto Huerta Hernández'), '');
  check(tag + ' B1 panel texto "13 elegibles, menor 55,4 %"', panel.body.includes('la cumplen los 13 elegibles') && panel.body.includes('55,4 %'), panel.body.slice(0, 300));
  check(tag + ' M3 panel 10 barras + anillo', panel.barras === 10 && panel.anillo === true, 'barras=' + panel.barras);
  const primera = muestrasPanel.map((m) => m.barras[0]);
  const contBar0 = await page.evaluate(() => { const b = document.querySelector('.mision-bar i'); return b ? b.parentElement.getBoundingClientRect().width : 0; });
  const finalBar0 = primera[primera.length - 1];
  const finalBar1 = muestrasPanel[muestrasPanel.length - 1].barras[1];
  check(tag + ' M3 barra misión 1 anima 0→~100%', primera[0] < contBar0 * 0.5 && finalBar0 > contBar0 * 0.9, 'serie=' + JSON.stringify(primera) + ' cont=' + contBar0);
  check(tag + ' M3 barra misión 2 (1/13) termina ~8%', finalBar1 > 0 && finalBar1 < contBar0 * 0.2, 'final=' + finalBar1);
  check(tag + ' M3 barras con ≥2 valores distintos', new Set(primera).size >= 2, 'distintos=' + new Set(primera).size);
  const offs = muestrasPanel.map((m) => m.off).filter((x) => x !== null && !Number.isNaN(x));
  check(tag + ' M3 anillo barre ~100→~64.9', offs.length && offs[0] >= 90 && offs[0] > offs[offs.length - 1] && Math.abs(offs[offs.length - 1] - 64.9) < 1.5, 'offs=' + JSON.stringify(offs));
  check(tag + ' M3 anillo varía (≥2 valores)', new Set(offs).size >= 2, 'distintos=' + new Set(offs).size);
  check(tag + ' M3 conteo total 0→23 de 65', muestrasPanel[0].num !== '23 de 65' && muestrasPanel[muestrasPanel.length - 1].num === '23 de 65', 'serie=' + JSON.stringify(muestrasPanel.map((m) => m.num)));
  await page.screenshot({ path: OUT + `/piso-${vp.width}-misiones.png` });
  await page.click('#misiones-close');
  await sleep(300);
  // --- fichas JA (Bronce) y Aragón (Oro) con medición de barra/medallón ---
  async function muestraFicha(login) {
    await page.evaluate((l) => window.__tiktok3d.abrirFichaPorLogin(l), login);
    const s = await page.evaluate(async () => {
      const bar = document.querySelector('.insignia-prog i');
      const med = document.querySelector('.insignia-row .medallon, .medallon');
      const out = [];
      for (let i = 0; i < 16; i++) { out.push({ w: bar ? Math.round(bar.getBoundingClientRect().width * 10) / 10 : null, med: med ? med.textContent : null }); await new Promise((r) => setTimeout(r, 500)); }
      return out;
    });
    const txt = await page.evaluate(() => (document.getElementById('ficha-body') || {}).textContent || '');
    return { muestras: s, txt };
  }
  const fichaJA = await muestraFicha('byjesusperez.ddwl');
  const wJA = fichaJA.muestras.map((m) => m.w);
  const medJA = fichaJA.muestras.map((m) => m.med);
  check(tag + ' B1 ficha José Arturo "1 de 5 · 1 punto" + misión ≥20 % ✓', fichaJA.txt.includes('1 de 5 · 1 punto') && fichaJA.txt.includes('Meta de llamadas ≥ 20 % (800/día)'), fichaJA.txt.slice(0, 300));
  check(tag + ' B1 ficha José Arturo Bronce', fichaJA.txt.includes('Bronce'), fichaJA.txt.slice(0, 200));
  const contFicha = await page.evaluate(() => { const b = document.querySelector('.insignia-prog i'); return b ? b.parentElement.getBoundingClientRect().width : 0; });
  const espFicha = contFicha / 2;
  check(tag + ' M3 ficha barra insignia anima 0→50%', wJA[0] < espFicha * 0.5 && Math.abs(wJA[wJA.length - 1] - espFicha) < 8, 'w=' + JSON.stringify(wJA) + ' esperado=' + espFicha);
  check(tag + ' M3 ficha barra con sobreimpulso o crecimiento (máx ≥ final)', Math.max(...wJA) >= wJA[wJA.length - 1] && new Set(wJA).size >= 2, 'w=' + JSON.stringify(wJA));
  check(tag + ' M3 ficha medallón cuenta 0→1', medJA[0] === '0' && medJA[medJA.length - 1] === '1', 'med=' + JSON.stringify(medJA));
  await page.screenshot({ path: OUT + `/piso-${vp.width}-ficha.png` });
  await page.keyboard.press('Escape');
  await sleep(300);
  const fichaAr = await muestraFicha('aragon.rhrw');
  check(tag + ' B1 ficha Aragón "3 de 5 · 3 puntos" + Oro', fichaAr.txt.includes('3 de 5 · 3 puntos') && fichaAr.txt.includes('Oro'), fichaAr.txt.slice(0, 300));
  await page.keyboard.press('Escape');
  await sleep(300);
  // --- clic real a escritorios ---
  const asesores = await page.evaluate(() => window.__tiktok3d.asesores());
  const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  let clicsOk = 0; const clicsFail = [];
  const maxClics = vp.width >= 1000 ? asesores.length : 3;
  const targets = vp.width >= 1000 ? asesores : [asesores.find((a) => a.login === 'byjesusperez.ddwl'), asesores.find((a) => a.login === 'quiroz.uthk'), asesores.find((a) => a.login === 'oscar.hernandezg')];
  for (const a of targets) {
    const pos = await page.evaluate((id) => {
      const p = window.__posPantalla(id);
      const r = document.getElementById('scene-wrap').getBoundingClientRect();
      return p ? { x: Math.round(r.left + p.x), y: Math.round(r.top + p.y) } : null;
    }, a.id);
    if (!pos) { clicsFail.push(a.login + ': sin posición'); continue; }
    await page.mouse.click(pos.x, pos.y);
    await sleep(350);
    const ft = await page.evaluate(() => (document.getElementById('ficha-body') || {}).textContent || '');
    const nombre = a.nombre || a.login;
    const okClick = ft.includes(nombre.split(' ')[0]) && (a.llamadas === 0 || ft.includes(fmt(a.llamadas)));
    if (okClick) clicsOk++; else clicsFail.push(a.login + ': ficha=' + JSON.stringify(ft.slice(0, 120)));
    await page.keyboard.press('Escape');
    await sleep(200);
  }
  check(tag + ` clic real a escritorios ${clicsOk}/${targets.length}`, clicsOk === targets.length, JSON.stringify(clicsFail.slice(0, 5)));
  // --- TV ---
  if (vp.width >= 1000) {
    await page.click('#btn-proyeccion');
    await sleep(400);
    const tv = await page.evaluate(async () => {
      const orden = window.__ordenProyeccion().map((a) => a.nombre || a.login);
      const slides = [];
      for (let i = 0; i <= 22; i++) {
        window.__proyeccionIrA(i);
        await new Promise((r) => setTimeout(r, 60));
        slides.push({ i, avance: (document.getElementById('proy-avance') || {}).textContent || '', txt: (document.getElementById('proy-ficha') || {}).textContent || '' });
      }
      return { orden, slides };
    });
    let tvOk = true; const tvFail = [];
    tv.slides.forEach((s, i) => {
      if (i < 22) { if (!s.txt.includes(tv.orden[i].split(' ')[0]) || !s.avance.startsWith((i + 1) + ' / 22')) { tvOk = false; tvFail.push('slide ' + i + ': ' + s.avance); } }
      else { if (!s.txt.includes('Top 5 por puntos') || !s.txt.includes('Aragón') || !s.txt.includes('Quiroz') || !s.txt.includes('Fátima') || !s.avance.startsWith('Top 5')) { tvOk = false; tvFail.push('top5: ' + s.avance); } }
    });
    check(tag + ' TV ciclo completo 22 + Top 5', tvOk, JSON.stringify(tvFail));
    await page.click('#proy-salir');
    await sleep(300);
    const tvOff = await page.evaluate(() => document.getElementById('proyeccion').hidden);
    check(tag + ' TV se detiene con Salir', tvOff === true, 'hidden=' + tvOff);
  } else {
    await page.click('#btn-proyeccion');
    await sleep(400);
    const tv390 = await page.evaluate(async () => {
      window.__proyeccionIrA(22);
      await new Promise((r) => setTimeout(r, 100));
      return { txt: (document.getElementById('proy-ficha') || {}).textContent || '', ov: document.documentElement.scrollWidth <= window.innerWidth + 1 };
    });
    check(tag + ' TV 390 Top 5 sin overflow', tv390.txt.includes('Top 5 por puntos') && tv390.ov === true, tv390.txt.slice(0, 100));
    await page.click('#proy-salir');
    await sleep(300);
  }
  // --- m3 regreso (último: la navegación se aborta en ruta y se registra) ---
  await page.click('.vistanav a[href*="tiktok-portada"]');
  await sleep(800);
  check(tag + ' m3 clic ← Portada intenta navegar a la Portada (?tab=portada)', st.navAttempts.some((u) => u === PORTADA_URL + '?tab=portada'), JSON.stringify(st.navAttempts));
  check(tag + ' 0 errores de consola', st.consoleErrs.length === 0, JSON.stringify(st.consoleErrs.slice(0, 5)));
  check(tag + ' 0 pageerrors', st.pageErrs.length === 0, JSON.stringify(st.pageErrs.slice(0, 5)));
  const failsReales = st.failedReqs.filter((u) => !u.includes('tableau.com') && !u.includes('vuneit450'));
  check(tag + ' 0 fallos de red reales', failsReales.length === 0, JSON.stringify(failsReales.slice(0, 5)));
  await ctx.close();
  return { proj, dens };
}

if (FASE === '1440' || FASE === 'todo') {
  const r1440 = await fasePiso({ width: 1440, height: 900 }, '1440');
  console.log('RESUMEN DENSIDAD 1440 stage:', JSON.stringify(r1440.dens));
}
if (FASE === '390' || FASE === 'todo') {
  const r390 = await fasePiso({ width: 390, height: 844 }, '390');
  console.log('RESUMEN DENSIDAD 390 stage:', JSON.stringify(r390.dens));
}

// --- comparativa o1: canónico (baseline) a 1440, mismo método ---
if (CANON && (FASE === 'todo' || FASE === 'baseline')) {
  console.log('\n=== BASELINE CANÓNICO 1440 (para veredicto o1) ===');
  const { ctx, page } = await newPage({ width: 1440, height: 900 });
  await page.goto('http://127.0.0.1:' + PORT_CANON + '/piso.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
  try { await page.waitForFunction(() => window.__tiktokVivo && window.__tiktokVivo.estado !== 'pendiente', { timeout: 30000 }); } catch {}
  await sleep(2000);
  const projB = await page.evaluate(PROJ_FN);
  const densB = await page.evaluate(DENSIDAD_FN);
  console.log('BASELINE encuadre:', JSON.stringify(projB.encuadre), 'maxX:', projB.maxX, 'alto:', projB.alto, 'densidad:', JSON.stringify(densB));
  const medB = await page.evaluate(MEDIR_FN);
  console.log('BASELINE MEDIR:', JSON.stringify(medB.encuadre), 'pisoPx:', JSON.stringify(medB.pisoPx), 'placa centro/med/min/max:', medB.placaCentro + '/' + medB.placaMed + '/' + medB.placaMin + '/' + medB.placaMax, 'planos:', JSON.stringify(medB.planos), 'textos:', JSON.stringify(medB.textos));
  await safeShot(page, OUT + '/piso-1440-baseline-mio.png');
  await ctx.close();
}

console.log('\n=== RESUMEN PISO: ' + pass + ' PASS, ' + fail + ' FAIL ===');
if (fails.length) console.log('FAILs:\n- ' + fails.join('\n- '));
await browser.close();
srv.close(); if (srvCanon) srvCanon.close();
process.exit(fail ? 1 : 0);
