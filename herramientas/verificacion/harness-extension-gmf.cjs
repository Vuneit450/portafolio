// Verificación estática del parche A2 (extensión GMF) — sin Tableau, sin navegador.
// Carga el anim.js parcheado en una VM con un DOM mínimo, ejecuta LifeFX.clasificar
// sobre SVG sintéticos que replican la geometría real de cada render de app.js y
// comprueba que los efectos resueltos incluyen los 3 nuevos. Además ejercita los
// 3 módulos (aplicar + tick) con contextos falsos.
// Uso: node verificacion/harness.cjs  (exit 0 = todo pasa)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'com.tableau.mcp.cobranza-gmf', 'content', 'src');
const ORIG = process.env.VERIF_ORIG || ''; // copia prístina del twbx para el baseline; sin ella se omite la sección 1

let pass = 0, fail = 0;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail || '' });
  if (ok) { pass++; console.log('  PASS ' + name + (detail ? ' — ' + detail : '')); }
  else { fail++; console.log('  FAIL ' + name + (detail ? ' — ' + detail : '')); }
}
function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

// ---------- DOM mínimo ----------
function matchSimple(el, part) {
  if (part.indexOf(':scope') === 0) return false;
  const m = /^([a-zA-Z][\w-]*)?/.exec(part);
  const tag = m && m[1] ? m[1].toLowerCase() : null;
  if (tag && el.tagName !== tag) return false;
  const cls = part.match(/\.([\w-]+)/g) || [];
  for (const c of cls) if (!el.classList.contains(c.slice(1))) return false;
  const re = /\[([^\]=\s]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/g;
  let am;
  while ((am = re.exec(part))) {
    const v = el.getAttribute(am[1]);
    if (v === null) return false;
    const want = am[2] !== undefined ? am[2] : (am[3] !== undefined ? am[3] : am[4]);
    if (want !== undefined && v !== want) return false;
  }
  return true;
}
class El {
  constructor(tag, attrs, bbox) {
    this.tagName = String(tag).toLowerCase();
    this.attributes = {};
    for (const k of Object.keys(attrs || {})) this.attributes[k] = String(attrs[k]);
    this.children = [];
    this.parentNode = null;
    this._bbox = bbox || { x: 0, y: 0, width: 10, height: 10 };
    this.style = { setProperty(k, v) { this[k] = v; } };
    this.textContent = '';
    this.isConnected = true;
    const self = this;
    this.classList = {
      _list() { return (self.attributes['class'] || '').split(/\s+/).filter(Boolean); },
      contains(c) { return this._list().indexOf(c) >= 0; },
      add(c) { const l = this._list(); if (l.indexOf(c) < 0) { l.push(c); self.attributes['class'] = l.join(' '); } },
      remove(c) { self.attributes['class'] = this._list().filter(x => x !== c).join(' '); }
    };
  }
  getAttribute(k) { const v = this.attributes[k]; return v === undefined ? null : v; }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  hasAttribute(k) { return this.attributes[k] !== undefined; }
  appendChild(ch) { ch.parentNode = this; this.children.push(ch); return ch; }
  addEventListener() {}
  getBBox() { return this._bbox; }
  getTotalLength() { return 100; }
  getClientRects() { return [{ width: 10, height: 10 }]; }
  querySelectorAll(sel) {
    const out = [];
    const parts = sel.split(',').map(s => s.trim()).filter(Boolean);
    const walk = (el) => {
      for (const ch of el.children) {
        if (parts.some(p => matchSimple(ch, p))) out.push(ch);
        walk(ch);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { const r = this.querySelectorAll(sel); return r[0] || null; }
  closest(sel) { let n = this; while (n) { if (matchSimple(n, sel)) return n; n = n.parentNode; } return null; }
}
function mkDocument() {
  const head = new El('head');
  const body = new El('body');
  return {
    readyState: 'loading', // no dispara DOMContentLoaded: arrancar() no corre
    hidden: false,
    head, body,
    createElement(tag) { return new El(tag); },
    createElementNS(ns, tag) { return new El(tag); },
    querySelectorAll() { return []; },
    addEventListener() {}
  };
}
function mkWindow(doc) {
  const sandbox = {
    document: doc,
    console,
    setTimeout, clearTimeout,
    addEventListener() {}, removeEventListener() {},
    setInterval() { return 0; },
    requestAnimationFrame() { return 0; },
    matchMedia() { return { matches: false, addEventListener() {}, addListener() {} }; }
  };
  sandbox.window = sandbox;
  return sandbox;
}
function loadAnim(file) {
  const doc = mkDocument();
  const sandbox = mkWindow(doc);
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: path.basename(file) });
  return { LifeFX: sandbox.LifeFX, sandbox };
}
// Resolución de efectos = decorar() de anim.js, verbatim (override + mapa).
function resolveEffects(svg, LifeFX) {
  const host = svg.closest('[data-fx]');
  let ov = null;
  if (host) {
    const v = host.getAttribute('data-fx').trim();
    if (v === 'no') ov = { todo: 'no' };
    else if (v.indexOf(':') < 0) ov = { todo: v };
    else { ov = {}; v.split(';').forEach(p => { const kv = p.split(':'); if (kv.length === 2) ov[kv[0].trim()] = kv[1].trim(); }); }
  }
  const out = {};
  LifeFX.clasificar(svg).forEach(gr => {
    const n = ov ? (ov.todo || ov[gr.tipo] || LifeFX.mapa[gr.tipo]) : LifeFX.mapa[gr.tipo];
    [].concat(n).forEach(name => { if (name && name !== 'no') out[name] = (out[name] || []).concat(gr.tipo); });
  });
  return out;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  console.log('== 1. Baseline: el bundle original NO trae los 3 efectos ==');
  if (!ORIG || !fs.existsSync(path.join(ORIG, 'anim.js'))) { console.log('  (sin VERIF_ORIG: baseline original omitido)'); }
  else {
  const origAnim = fs.readFileSync(path.join(ORIG, 'anim.js'), 'utf8');
  for (const n of ['escalonado', 'anillo-progreso', 'acumulado-periodo'])
    check('original sin ' + n, !origAnim.includes("LifeFX.efecto('" + n + "'"));
  }

  console.log('== 2. Bundle parcheado: registros y mapa ==');
  const { LifeFX } = loadAnim(path.join(SRC, 'anim.js'));
  const names = Object.keys(LifeFX.efectos);
  check('64 efectos registrados (61 + 3)', names.length === 64, names.length + ' efectos');
  for (const n of ['escalonado', 'anillo-progreso', 'acumulado-periodo'])
    check('registrado ' + n, !!LifeFX.efectos[n]);
  check('mapa barras-v incluye escalonado', (LifeFX.mapa['barras-v'] || []).includes('escalonado'), JSON.stringify(LifeFX.mapa['barras-v']));
  check('mapa barras-h incluye escalonado', (LifeFX.mapa['barras-h'] || []).includes('escalonado'), JSON.stringify(LifeFX.mapa['barras-h']));
  check('mapa treemap incluye escalonado', (LifeFX.mapa['treemap'] || []).includes('escalonado'), JSON.stringify(LifeFX.mapa['treemap']));
  check('mapa dispersion incluye escalonado', (LifeFX.mapa['dispersion'] || []).includes('escalonado'), JSON.stringify(LifeFX.mapa['dispersion']));
  check('mapa arcos incluye anillo-progreso', (LifeFX.mapa['arcos'] || []).includes('anillo-progreso'), JSON.stringify(LifeFX.mapa['arcos']));
  check('mapa radial incluye anillo-progreso', (LifeFX.mapa['radial'] || []).includes('anillo-progreso'), JSON.stringify(LifeFX.mapa['radial']));
  check('acumulado-periodo NO está en el mapa (solo por host)', !Object.values(LifeFX.mapa).flat().includes('acumulado-periodo'));
  check('mapa barras-v conserva liquido+meta-pulso', LifeFX.mapa['barras-v'].includes('liquido') && LifeFX.mapa['barras-v'].includes('meta-pulso'));

  console.log('== 3. Clasificación + resolución por panel (SVG sintéticos, geometría real) ==');
  // --- Pareto: 26 barras, mismo ancho, alturas distintas, misma base, hueco 2px ---
  {
    const art = new El('article', { 'data-fx': 'barras-v:acumulado-periodo; barras-h:acumulado-periodo; histograma:acumulado-periodo' });
    const body = new El('div', { class: 'body' }); art.appendChild(body);
    const svg = new El('svg', { width: '800', height: '300', 'data-base': '260' }); body.appendChild(svg);
    const bw = 28, T = 8, H = 252;
    const shares = [0.42, 0.21, 0.11, 0.07, 0.05, 0.03, 0.02, 0.015, 0.012, 0.01, 0.008, 0.007, 0.006, 0.005, 0.004, 0.003, 0.002, 0.0018, 0.0015, 0.0012, 0.001, 0.0008, 0.0006, 0.0005, 0.0004, 0.0003];
    let cum = 0;
    shares.forEach((s, i) => {
      cum += s;
      const h = Math.max(1, s / 0.42 * H);
      svg.appendChild(new El('rect', { x: 40 + i * bw + 1, y: T + H - h, width: bw - 2, height: h, fill: '#2a78d6', class: 'hit', 'data-barra': 'b', 'data-i': i, 'data-hper': h.toFixed(1), 'data-hacum': Math.max(1, cum / 0.42 * H).toFixed(1) }, { x: 40 + i * bw, y: T + H - h, width: bw - 2, height: h }));
    });
    svg.appendChild(new El('path', { d: 'M40,10 L760,200', fill: 'none', stroke: '#16203a', 'stroke-width': 2 }));
    svg.appendChild(new El('text', { 'data-modo': 't' }));
    const groups = LifeFX.clasificar(svg).map(g => g.tipo);
    check('Pareto clasifica histograma (26 barras, base común)', groups.includes('histograma'), groups.join(','));
    const res = resolveEffects(svg, LifeFX);
    check('Pareto resuelve acumulado-periodo (host)', !!res['acumulado-periodo'], JSON.stringify(res));
    check('Pareto NO resuelve liquido/escalonado (host manda)', !res['liquido'] && !res['escalonado']);
    check('Pareto línea acumulada sigue a cometa', (res['cometa'] || []).includes('lineas'));
  }
  // --- Pareto con 2 gestores -> barras-h (barras bajas y anchas) ---
  {
    const art = new El('article', { 'data-fx': 'barras-v:acumulado-periodo; barras-h:acumulado-periodo; histograma:acumulado-periodo' });
    const body = new El('div', { class: 'body' }); art.appendChild(body);
    const svg = new El('svg', { width: '800', height: '300' }); body.appendChild(svg);
    [[60, 200], [30, 100]].forEach(([h, y], i) => svg.appendChild(new El('rect', { x: 40 + i * 60, y, width: 40, height: h, fill: '#2a78d6', class: 'hit' }, { x: 40 + i * 60, y, width: 40, height: h })));
    const groups = LifeFX.clasificar(svg).map(g => g.tipo);
    check('Pareto 2 gestores clasifica barras-h (barras bajas y anchas)', groups.includes('barras-h'), groups.join(','));
    check('Pareto 2 gestores resuelve acumulado-periodo (3ª clave del host)', !!resolveEffects(svg, LifeFX)['acumulado-periodo']);
  }
  // --- Reloj (pMes): 48 gajos arco + círculo central + anillo + tabla lateral ---
  {
    const art = new El('article', {});
    const body = new El('div', { class: 'body' }); art.appendChild(body);
    const svg = new El('svg', { width: '900', height: '300' }); body.appendChild(svg);
    for (let i = 0; i < 48; i++)
      svg.appendChild(new El('path', { d: 'M100,100 A50,50 0 0 1 120,120', fill: '#1baf7a' }, { x: 50, y: 50, width: 40, height: 40 }));
    svg.appendChild(new El('circle', { cx: 200, cy: 150, r: 30, fill: '#f6fbf8', stroke: '#1baf7a' }));
    svg.appendChild(new El('circle', { cx: 200, cy: 150, r: 27, fill: 'none', stroke: '#1baf7a', 'stroke-dasharray': '169.6', 'stroke-dashoffset': '169.6', 'data-anillo': 'valor', 'data-frac': '0.695', 'data-circ': '169.6' }));
    for (let i = 0; i < 24; i++)
      svg.appendChild(new El('rect', { x: 500, y: 10 + i * 12, width: 40 + (i % 5) * 20, height: 9, fill: '#1baf7a', 'data-fx-mark': '' }, { x: 500, y: 10 + i * 12, width: 40 + (i % 5) * 20, height: 9 }));
    const groups = LifeFX.clasificar(svg).map(g => g.tipo);
    check('Reloj clasifica radial (48 gajos) + barras-h (tabla)', groups.includes('radial') && groups.includes('barras-h'), groups.join(','));
    const res = resolveEffects(svg, LifeFX);
    check('Reloj resuelve anillo-progreso (mapa radial)', (res['anillo-progreso'] || []).includes('radial'), JSON.stringify(res));
    check('Reloj conserva reflector+radar en los gajos', !!res['reflector'] && !!res['radar']);
    check('Reloj tabla lateral resuelve escalonado', (res['escalonado'] || []).includes('barras-h'));
  }
  // --- Reloj con pocos gajos -> arcos ---
  {
    const svg = new El('svg', { width: '900', height: '300' });
    for (let i = 0; i < 4; i++)
      svg.appendChild(new El('path', { d: 'M100,100 A50,50 0 0 1 120,120', fill: '#1baf7a' }, { x: 50, y: 50, width: 40, height: 40 }));
    svg.appendChild(new El('circle', { cx: 200, cy: 150, r: 27, fill: 'none', stroke: '#1baf7a', 'data-anillo': 'valor', 'data-frac': '0.5', 'data-circ': '169.6' }));
    const groups = LifeFX.clasificar(svg).map(g => g.tipo);
    check('Reloj 4 gajos clasifica arcos', groups.includes('arcos'), groups.join(','));
    check('Reloj 4 gajos resuelve anillo-progreso', (resolveEffects(svg, LifeFX)['anillo-progreso'] || []).includes('arcos'));
  }
  // --- GTrend: barras apiladas + rejilla + línea punteada ---
  {
    const svg = new El('svg', { width: '800', height: '300' });
    for (let j = 0; j < 12; j++) {
      let y = 260;
      [40, 30, 20, 10].forEach(h => { svg.appendChild(new El('rect', { x: 40 + j * 60, y: y - h, width: 26, height: h, fill: '#1baf7a', 'data-fx-mark': '' }, { x: 40 + j * 60, y: y - h, width: 26, height: h })); y -= h; });
    }
    for (let i = 0; i < 4; i++) svg.appendChild(new El('line', { x1: 40, x2: 760, y1: 60 + i * 60, y2: 60 + i * 60, stroke: '#eef1f6' }));
    svg.appendChild(new El('path', { d: 'M40,100 L760,80', fill: 'none', stroke: '#a3acbf', 'stroke-dasharray': '5 4' }));
    svg.appendChild(new El('path', { d: 'M40,120 L760,90', fill: 'none', stroke: '#16203a' }));
    const groups = LifeFX.clasificar(svg).map(g => g.tipo);
    check('GTrend clasifica cascada + lineas', groups.includes('cascada') && groups.includes('lineas'), groups.join(','));
    const res = resolveEffects(svg, LifeFX);
    check('GTrend resuelve gota-cascada (nueva cobertura por data-fx-mark)', (res['gota-cascada'] || []).includes('cascada'), JSON.stringify(res));
  }
  // --- Cartera: bloques treemap ---
  {
    const svg = new El('svg', { width: '800', height: '300' });
    const blocks = [[0, 0, 200, 120], [200, 0, 150, 120], [350, 0, 120, 90], [0, 120, 180, 100], [180, 120, 160, 100], [470, 0, 130, 150], [340, 90, 130, 130], [600, 0, 150, 220]];
    blocks.forEach(([x, y, w, h]) => svg.appendChild(new El('rect', { x, y, width: w, height: h, fill: '#2a78d6', 'data-fx-mark': '' }, { x, y, width: w, height: h })));
    const groups = LifeFX.clasificar(svg).map(g => g.tipo);
    const res = resolveEffects(svg, LifeFX);
    check('Cartera clasifica treemap/barras y resuelve escalonado', groups.some(t => ['treemap', 'barras-v', 'barras-h'].includes(t)) && !!res['escalonado'], groups.join(',') + ' -> ' + JSON.stringify(res));
  }
  // --- Días (pDias): 4 anillos arco + barras horizontales de reparto ---
  {
    const svg = new El('svg', { width: '800', height: '300' });
    for (let i = 0; i < 4; i++)
      svg.appendChild(new El('path', { d: 'M100,100 A50,50 0 0 1 120,120', fill: '#1baf7a', class: 'hit' }, { x: 50, y: 50, width: 40, height: 40 }));
    [200, 120, 60, 30].forEach((w, i) => svg.appendChild(new El('rect', { x: 400, y: 20 + i * 30, width: w, height: 9, fill: '#1baf7a', 'data-fx-mark': '' }, { x: 400, y: 20 + i * 30, width: w, height: 9 })));
    const groups = LifeFX.clasificar(svg).map(g => g.tipo);
    check('Días clasifica arcos + barras-h', groups.includes('arcos') && groups.includes('barras-h'), groups.join(','));
    const res = resolveEffects(svg, LifeFX);
    check('Días resuelve reflector+anillo-progreso (arcos) y escalonado (barras-h)', !!res['reflector'] && !!res['anillo-progreso'] && (res['escalonado'] || []).includes('barras-h'), JSON.stringify(res));
  }
  // --- SPC: 12 puntos pequeños con relleno de color -> dispersion ---
  // (Nota: los puntos reales del SPC son blancos (fill #fff) y el clasificador
  // los excluye; este caso prueba el mecanismo con marcas visibles. Ver informe.)
  {
    const svg = new El('svg', { width: '800', height: '300' });
    for (let i = 0; i < 12; i++)
      svg.appendChild(new El('circle', { cx: 40 + i * 60, cy: 100 + (i % 3) * 20, r: 5, fill: '#2a78d6', stroke: '#16203a', class: 'hit' }, { x: 40 + i * 60, y: 100, width: 10, height: 10 }));
    svg.appendChild(new El('path', { d: 'M40,100 L760,90', fill: 'none', stroke: '#16203a' }));
    const groups = LifeFX.clasificar(svg).map(g => g.tipo);
    check('SPC clasifica dispersion + lineas', groups.includes('dispersion') && groups.includes('lineas'), groups.join(','));
    const res = resolveEffects(svg, LifeFX);
    check('SPC resuelve escalonado (dispersion)', (res['escalonado'] || []).includes('dispersion'), JSON.stringify(res));
  }
  // --- pGEstado: el host preexistente sigue mandando ---
  {
    const art = new El('article', { 'data-fx': 'arcos:rebanada-dona' });
    const body = new El('div', { class: 'body' }); art.appendChild(body);
    const svg = new El('svg', { width: '600', height: '300' }); body.appendChild(svg);
    for (let i = 0; i < 7; i++)
      svg.appendChild(new El('path', { d: 'M100,100 A50,50 0 0 1 120,120', fill: '#1baf7a', class: 'hit' }, { x: 50, y: 50, width: 40, height: 40 }));
    const res = resolveEffects(svg, LifeFX);
    check('pGEstado: host arcos:rebanada-dona sigue vigente', (res['rebanada-dona'] || []).includes('arcos') && !res['anillo-progreso'], JSON.stringify(res));
  }

  console.log('== 4. Módulos ejercitados (bundle parcheado) ==');
  // --- escalonado: cascada + limpieza ---
  {
    const mk = (tag, w, h) => { const e = new El(tag, { width: w, height: h }); return e; };
    const r1 = mk('rect', 40, 100), r2 = mk('rect', 100, 20), c1 = mk('circle', 0, 0);
    LifeFX.efectos['escalonado'].aplicar({ svg: new El('svg'), marks: [r1, r2, c1], ws: [1, 1, 1], shares: [0.33, 0.33, 0.33], u: LifeFX.u, FX: LifeFX });
    check('escalonado barra vertical usa fxEscY 0.00s', /fxEscY.*0\.00s/.test(r1.style.animation || ''), r1.style.animation);
    check('escalonado barra horizontal usa fxEscX 0.06s', /fxEscX.*0\.06s/.test(r2.style.animation || ''), r2.style.animation);
    check('escalonado círculo usa fxEscPop 0.12s', /fxEscPop.*0\.12s/.test(c1.style.animation || ''), c1.style.animation);
    await sleep(1400);
    check('escalonado limpia animation al terminar (adaptación A2)', r1.style.animation === '' && r2.style.animation === '' && c1.style.animation === '');
  }
  // --- anillo-progreso: aplicar fija dashoffset ---
  {
    const svg = new El('svg', { width: '300', height: '300' });
    const ring = new El('circle', { r: 50, 'data-anillo': 'valor', 'data-frac': '0.695' });
    svg.appendChild(ring);
    LifeFX.efectos['anillo-progreso'].aplicar({ svg, marks: [], ws: [], shares: [], u: LifeFX.u, FX: LifeFX });
    const circ = 2 * Math.PI * 50;
    check('anillo-progreso fija dashoffset=circ al aplicar', Math.abs(parseFloat(ring.getAttribute('stroke-dashoffset')) - circ) < 0.2, ring.getAttribute('stroke-dashoffset'));
    check('anillo-progreso segunda llamada no duplica (guardia __fxAnillo)', (() => { LifeFX.efectos['anillo-progreso'].aplicar({ svg, marks: [], ws: [], shares: [], u: LifeFX.u, FX: LifeFX }); return ring.getAttribute('stroke-dashoffset') === circ.toFixed(1); })());
  }
  // --- acumulado-periodo: morfado con data-base del bundle ---
  {
    const svg = new El('svg', { width: '600', height: '300', 'data-base': '200' });
    const bars = [];
    [[40, 100], [60, 160], [50, 180]].forEach(([hp, ha], i) => {
      const b = new El('rect', { 'data-barra': 'b', 'data-i': i, 'data-hper': hp, 'data-hacum': ha, x: 10 + i * 60, y: 200 - hp, width: 40, height: hp });
      svg.appendChild(b); bars.push(b);
    });
    const modo = new El('text', { 'data-modo': 't' }); svg.appendChild(modo);
    const before = LifeFX.tickers.length;
    LifeFX.efectos['acumulado-periodo'].aplicar({ svg, marks: [], ws: [], shares: [], u: LifeFX.u, FX: LifeFX });
    const tick = LifeFX.tickers[before];
    check('acumulado-periodo registra un tick', typeof tick === 'function');
    tick(0.5); // m ~ 0.73 -> fase Acumulado
    check('acumulado-periodo morfa alturas entre periodo y acumulado', bars.every(b => { const h = parseFloat(b.getAttribute('height')); return h > 40 && h < 180; }), bars.map(b => b.getAttribute('height')).join(','));
    check('acumulado-periodo respeta data-base=200 (y+height=200)', bars.every(b => Math.abs(parseFloat(b.getAttribute('y')) + parseFloat(b.getAttribute('height')) - 200) < 0.2), bars.map(b => b.getAttribute('y')).join(','));
    check('acumulado-periodo pone modo=Acumulado', modo.textContent === 'Acumulado', modo.textContent);
    tick(2.3); // t=2.8 -> m ~ 0.125 -> vuelve a Periodo
    check('acumulado-periodo vuelve a Periodo al cerrar el ciclo', modo.textContent === 'Periodo', modo.textContent);
  }
  // --- acumulado-periodo sin data-base: 160 (comportamiento galería) ---
  {
    const svg = new El('svg', { width: '600', height: '300' });
    const b = new El('rect', { 'data-barra': 'b', 'data-i': 0, 'data-hper': 40, 'data-hacum': 100, x: 10, y: 120, width: 40, height: 40 });
    svg.appendChild(b);
    const before = LifeFX.tickers.length;
    LifeFX.efectos['acumulado-periodo'].aplicar({ svg, marks: [], ws: [], shares: [], u: LifeFX.u, FX: LifeFX });
    LifeFX.tickers[before](0.5);
    check('acumulado-periodo sin data-base usa 160', Math.abs(parseFloat(b.getAttribute('y')) + parseFloat(b.getAttribute('height')) - 160) < 0.2, 'y+h=' + (parseFloat(b.getAttribute('y')) + parseFloat(b.getAttribute('height'))));
  }

  console.log('== 5. Módulos standalone de la galería (origen, con tick real) ==');
  function loadModuleStandalone(file) {
    const ticks = [];
    const reg = {};
    const doc = mkDocument();
    const sandbox = {
      document: doc, console, setTimeout, clearTimeout,
      LifeFX: { efecto(n, d) { reg[n] = d; }, tick(fn) { ticks.push(fn); }, reducido: false }
    };
    sandbox.window = sandbox;
    sandbox.window.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
    vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: path.basename(file) });
    return { reg, ticks };
  }
  // anillo standalone: barrido completo por tick
  {
    const { reg, ticks } = loadModuleStandalone(path.join(ROOT, 'origen-galeria', 'anillo-progreso.js'));
    const svg = new El('svg', { width: '300', height: '300' });
    const ring = new El('circle', { r: 50, 'data-anillo': 'valor', 'data-frac': '0.695' });
    svg.appendChild(ring);
    reg['anillo-progreso'].aplicar({ svg, marks: [], ws: [], shares: [], u: LifeFX.u, FX: LifeFX });
    const circ = 2 * Math.PI * 50;
    let off = parseFloat(ring.getAttribute('stroke-dashoffset'));
    check('anillo standalone empieza en circ', Math.abs(off - circ) < 0.2, String(off));
    for (let i = 0; i < 12; i++) ticks.forEach(t => t(0.2));
    off = parseFloat(ring.getAttribute('stroke-dashoffset'));
    check('anillo standalone barre hasta circ*(1-frac)', Math.abs(off - circ * (1 - 0.695)) < 1, String(off));
    check('anillo standalone da pulso al llegar', (ring.style.animation || '').includes('lifeAnilloPulso'), ring.style.animation);
  }
  // acumulado standalone (galería pura): base 160
  {
    const { reg, ticks } = loadModuleStandalone(path.join(ROOT, 'origen-galeria', 'acumulado-periodo.js'));
    const svg = new El('svg', { width: '600', height: '300' });
    const b = new El('rect', { 'data-barra': 'b', 'data-i': 0, 'data-hper': 40, 'data-hacum': 100, x: 10, y: 120, width: 40, height: 40 });
    svg.appendChild(b);
    reg['acumulado-periodo'].aplicar({ svg, marks: [], ws: [], shares: [], u: LifeFX.u, FX: LifeFX });
    ticks.forEach(t => t(0.5));
    check('acumulado galería pura usa base 160', Math.abs(parseFloat(b.getAttribute('y')) + parseFloat(b.getAttribute('height')) - 160) < 0.2, 'y+h=' + (parseFloat(b.getAttribute('y')) + parseFloat(b.getAttribute('height'))));
  }

  console.log('== 6. Cableado estático en app.js ==');
  const app = fs.readFileSync(path.join(SRC, 'app.js'), 'utf8');
  const anim = fs.readFileSync(path.join(SRC, 'anim.js'), 'utf8');
  check('app.js: host Pareto con las tres claves', app.includes("setAttribute('data-fx', 'barras-v:acumulado-periodo; barras-h:acumulado-periodo; histograma:acumulado-periodo')"));
  check('app.js: anillo en Reloj (data-anillo + data-frac pcT)', app.includes("'data-anillo': 'valor'") && app.includes("'data-frac': pcT.toFixed(3)"));
  check('app.js: barras Pareto con data-barra/data-hper/data-hacum', app.includes("'data-barra': 'b'") && app.includes("'data-hacum'") && app.includes("'data-hper'"));
  check('app.js: svg Pareto con data-base', app.includes("'data-base': (T + H).toFixed(1)"));
  check('app.js: etiqueta data-modo en Pareto', app.includes("'data-modo': 't'"));
  const marks = (app.match(/'data-fx-mark': ''/g) || []).length;
  check('app.js: 4 gráficos marcados con data-fx-mark (Mes, GTrend, Cartera, Días)', marks === 4, marks + ' marcas');
  const semCalls = (app.match(/LifeFX\.semaforo/g) || []).length;
  const otherFxCalls = (app.match(/LifeFX\.(?!semaforo)[a-zA-Z]+/g) || []).length;
  check('app.js: semaforo sigue siendo la única llamada LifeFX (2 menciones: guarda + llamada)', semCalls === 2 && otherFxCalls === 0, semCalls + ' semaforo, ' + otherFxCalls + ' otras');
  check('anim.js: sin resto de "160 - h" (base parametrizada)', !anim.includes('(160 - h)'));
  check('anim.js: 64 registros LifeFX.efecto', (anim.match(/LifeFX\.efecto\('/g) || []).length === 64);

  console.log('\n== RESULTADO ==');
  console.log(`PASS ${pass} / FAIL ${fail}`);
  const out = { fecha: new Date().toISOString(), pass, fail, checks: results };
  fs.writeFileSync(path.join(__dirname, 'resultados.json'), JSON.stringify(out, null, 2));
  if (fail) process.exit(1);
})().catch(e => { console.error('HARNESS ERROR', e); process.exit(2); });
