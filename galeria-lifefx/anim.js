// LifeFX v1.1 · build 2026-12-01 06:19 · generado por construir.py — no editar a mano; editar nucleo-lifefx.js y efectos/*.js
// ===== LifeFX · biblioteca de animaciones para data apps (BINATSA) =====
// Núcleo: utilidades, motor de partículas, registro de efectos, clasificación de gráficas y ciclo de animación.
// Cada efecto vive en efectos/*.js y se registra con LifeFX.efecto(nombre, { para, descripcion, costo, aplicar(ctx) }).
// Reglas: respeta prefers-reduced-motion, se pausa con la pestaña oculta, se apaga al redimensionar (body.noanim)
// y reparte el movimiento según el peso de cada parte del dato.
(function () {
  'use strict';
  var MQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var RM = MQ ? MQ.matches : false;
  var NS = 'http://www.w3.org/2000/svg';
  var FX = window.LifeFX = {
    version: '1.1',
    reducido: RM,
    efectos: {},
    globales: {},
    // Tipo de gráfica → efecto(s). Se puede cambiar con LifeFX.config({ mapa: {...} }) o por panel con data-fx.
    mapa: {
      flujo: 'particulas-flujo', 'barras-v': ['liquido', 'meta-pulso'], 'barras-h': 'franjas', cascada: 'gota-cascada', embudo: 'goteo-embudo',
      burbujas: 'ondas', dispersion: 'nube-dispersion', histograma: 'conteo-histograma', arcos: 'reflector', radial: ['reflector', 'radar'], treemap: 'reflector', calor: 'calor-onda', lineas: 'cometa', radar: 'telarana', medidor: 'aguja-medidor',
      cifras: 'contador', tarjetas: 'texto-curvo'
    },
    selector: '.panel .body > svg',
    vivo: { maxMinutos: 60, intervaloMs: 60000 },
    // Defaults de texto-curvo (título de tarjeta en bucle): velocidad base en px/s
    // (negativo = hacia la izquierda, como la tarjeta de ejemplo), profundidad del
    // arco en px, tope de velocidad al arrastrar y tasa de vuelta a la base (1/s).
    // Se cambian con LifeFX.config({ textoCurvo: {...} }); los data-* por título mandan.
    textoCurvo: { velocidad: -28, curva: 18, maxArrastre: 420, decaimiento: 2.5 },
    // Umbrales OFICIALES del semáforo (valores de ejemplo de la galería). Son los DEFAULTS:
    // LifeFX.config({ umbrales: {...} }) los cambia por KPI y los data-* por
    // tarjeta mandan sobre la config (ver efectos/semaforo.js). `valor` y `meta`
    // son los valores de referencia de ejemplo; `vigilar`/`actuar`/
    // `direccion`/`formato` son los umbrales oficiales. Revisión de dirección
    // (2026-11-24, sin correcciones): NS y NPS son 'mayor' (lo malo es BAJAR:
    // por debajo de vigilar → Vigilar, por debajo de actuar → Actuar; en ambos
    // vigilar > actuar) y abandono y TMO son 'menor' (lo malo es SUBIR: por
    // encima de vigilar → Vigilar, por encima de actuar → Actuar; en ambos
    // vigilar < actuar). TMO va en segundos: actual 540 s = 9:00, vigilar
    // 550 s = 9:10, actuar 580 s = 9:40, meta 540 s = 9:00.
    umbrales: {
      ns:       { valor: 90,   meta: 90,  vigilar: 89.8, actuar: 88,  direccion: 'mayor', formato: 'pct',  nombre: 'NS' },
      abandono: { valor: 4.5,  meta: 5,   vigilar: 5.2,  actuar: 6,   direccion: 'menor', formato: 'pct',  nombre: 'Abandono' },
      tmo:      { valor: 540,  meta: 540, vigilar: 550,  actuar: 580, direccion: 'menor', formato: 'mmss', nombre: 'TMO' },
      nps:      { valor: 30,   meta: 30,  vigilar: 25,  actuar: 10,  direccion: 'mayor', formato: 'num',  nombre: 'NPS' }
    },
    tickers: [],
    efecto: function (nombre, def) { def.nombre = nombre; FX.efectos[nombre] = def; },
    global: function (nombre, def) { def.nombre = nombre; FX.globales[nombre] = def; },
    config: function (o) { if (o && o.mapa) for (var k in o.mapa) FX.mapa[k] = o.mapa[k]; if (o && o.selector) FX.selector = o.selector; if (o && o.vivo) for (var v in o.vivo) FX.vivo[v] = o.vivo[v]; if (o && o.textoCurvo) for (var t in o.textoCurvo) FX.textoCurvo[t] = o.textoCurvo[t]; if (o && o.umbrales) for (var k in o.umbrales) FX.umbrales[k] = Object.assign({}, FX.umbrales[k] || {}, o.umbrales[k]); },
    tick: function (fn) { FX.tickers.push(fn); }
  };

  // prefers-reduced-motion EN VIVO (no solo al cargar): el MediaQuery avisa a mitad de sesión.
  // Al activarse: FX.reducido se actualiza (valor vivo, no cacheado) y se pone body.noanim — el
  // loop ya salta tickers con noanim y el CSS oculta .lifeL y neutraliza animaciones.
  // Al desactivarse: se quita noanim y, si el motor nunca arrancó por cargar con
  // reduced-motion, se arranca entonces (FX.arrancar).
  if (MQ) {
    var onRM = function () {
      FX.reducido = MQ.matches;
      if (!document.body) return;
      if (MQ.matches) document.body.classList.add('noanim');
      else { document.body.classList.remove('noanim'); if (!FX.__on) FX.arrancar(); }
    };
    if (MQ.addEventListener) MQ.addEventListener('change', onRM); else if (MQ.addListener) MQ.addListener(onRM);
    if (RM && document.body) document.body.classList.add('noanim');
  }

  // ---------- Utilidades ----------
  var u = FX.u = {
    NS: NS,
    vis: function (el) { return el && el.isConnected && el.getClientRects().length && !el.closest('[hidden]'); },
    mk: function (tag, at) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); return e; },
    layer: function (svg) { var g = svg.querySelector(':scope > g.lifeL'); if (!g) { g = u.mk('g', { class: 'lifeL', 'pointer-events': 'none', 'aria-hidden': 'true' }); svg.appendChild(g); } return g; },
    defs: function (svg) { var d = svg.querySelector(':scope > defs.lifeD'); if (!d) { d = u.mk('defs', { class: 'lifeD' }); svg.insertBefore(d, svg.firstChild); } return d; },
    num: function (e, a) { return +e.getAttribute(a) || 0; },
    id: function (p) { return (p || 'fx') + Math.random().toString(36).slice(2, 8); },
    rgb: function (c) { var m = /^#([0-9a-f]{6})$/i.exec(c || ''); if (!m) return null; var n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; },
    luz: function (c) { var r = u.rgb(c); return r ? (0.299 * r[0] + 0.587 * r[1] + 0.114 * r[2]) / 255 : 1; },
    pcol: function (fill) { var c = u.rgb(fill); if (!c) return '#ffffff'; return u.luz(fill) < 0.78 ? '#ffffff' : 'rgb(' + c.map(function (v) { return Math.round(v * 0.45); }).join(',') + ')'; },
    bez: function (a, b, c, d, t) { var v = 1 - t; return v * v * v * a + 3 * v * v * t * b + 3 * v * t * t * c + t * t * t * d; },
    // Selección ponderada: índice con probabilidad proporcional al peso.
    wpick: function (ws) { var s = 0, i; for (i = 0; i < ws.length; i++) s += ws[i]; var r = Math.random() * s; for (i = 0; i < ws.length; i++) { r -= ws[i]; if (r <= 0) return i; } return ws.length - 1; },
    areaOf: function (e) { try { var b = e.getBBox(); return Math.max(0.0001, b.width * b.height); } catch (x) { return 0.0001; } },
    shares: function (ws) { var s = ws.reduce(function (a, b) { return a + b; }, 0) || 1; return ws.map(function (w) { return w / s; }); },
    // Matriz forma→svg solo con atributos transform (ignora animaciones CSS, que pueden tener escala 0).
    toLocal: function (e, svg) {
      try { var m = svg.createSVGMatrix(); for (var n = e; n && n !== svg; n = n.parentNode) { var tl = n.transform && n.transform.baseVal; if (tl && tl.numberOfItems) m = tl.consolidate().matrix.multiply(m); } return m; } catch (x) { return null; }
    },
    center: function (els, svg) {
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      els.forEach(function (e) { var m = u.toLocal(e, svg), b = e.getBBox(); if (!m) return; [[b.x, b.y], [b.x + b.width, b.y + b.height]].forEach(function (p) { var q = new DOMPoint(p[0], p[1]).matrixTransform(m); x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }); });
      return [(x0 + x1) / 2, (y0 + y1) / 2, Math.max(x1 - x0, y1 - y0) / 2];
    },
    lines: function (svg) {
      return [].filter.call(svg.querySelectorAll('path'), function (p) { var L = 0; if (p.getAttribute('fill') !== 'none' || !p.getAttribute('stroke') || p.getAttribute('stroke-dasharray') || p.hasAttribute('data-flow') || p.closest('.lifeL')) return false; try { L = p.getTotalLength(); } catch (e) { return false; } return L > 60; });
    }
  };

  // ---------- Motor de partículas compartido ----------
  var parts = [], emit = [], MAXP = 360, acc = new WeakMap();
  FX.particulas = parts;
  function inside(em, x, y) {
    var p = new DOMPoint(x, y).matrixTransform(em.inv);
    try { return em.e.isPointInFill(p); } catch (e) { return p.x >= em.bb.x && p.x <= em.bb.x + em.bb.width && p.y >= em.bb.y && p.y <= em.bb.y + em.bb.height; }
  }
  // Emisor sobre una forma: modo 'rise' (suben), 'flowX' (corren a la derecha), 'orbit'/'swirl' (giran), 'spark' (chispas).
  u.emisor = function (svg, e, mode, opts) {
    opts = opts || {};
    var bb; try { bb = e.getBBox(); } catch (x) { return null; } if (bb.width < 3 || bb.height < 3) return null;
    var m = u.toLocal(e, svg); if (!m) return null; var inv; try { inv = m.inverse(); } catch (x) { return null; }
    var em = { svg: svg, e: e, mode: mode, bb: bb, m: m, inv: inv, rate: opts.rate || Math.max(0.4, Math.min(5, bb.width * bb.height / 1600)), a: Math.random(), col: opts.col || u.pcol(e.getAttribute('fill')), ctr: opts.ctr, n: 0, max: opts.max || 40 };
    emit.push(em); return em;
  };
  // Partículas que siguen una banda tipo sankey: data-flow="xa,ya,xb,yb,h" en el path.
  function spawnFlows(dt) {
    [].forEach.call(document.querySelectorAll('path[data-flow]'), function (p) {
      var svg = p.ownerSVGElement; if (!svg || svg.__fxFlow !== 1 || !u.vis(svg) || parts.length >= MAXP) return;
      var f = p.getAttribute('data-flow').split(',').map(Number), h = f[4]; if (!(h > 0.5)) return;
      var a = (acc.get(p) || 0) + Math.min(9, 0.5 + h / 7) * dt;
      while (a >= 1 && parts.length < MAXP) {
        a -= 1;
        var c = u.mk('circle', { r: (1.6 + Math.random() * 1.6).toFixed(1), fill: p.getAttribute('fill') || '#2a78d6', opacity: 0 });
        u.layer(svg).appendChild(c); parts.push({ k: 'flow', c: c, f: f, o: h * (0.12 + Math.random() * 0.76), t: 0, d: 1.6 + Math.random() * 1.2 });
      }
      acc.set(p, a);
    });
  }
  function spawnEmit(dt) {
    for (var i = emit.length - 1; i >= 0; i--) {
      var em = emit[i]; if (!em.e.isConnected) { emit.splice(i, 1); continue; }
      if (!u.vis(em.svg) || parts.length >= MAXP || em.n > em.max) continue;
      em.a += em.rate * dt;
      while (em.a >= 1 && parts.length < MAXP) {
        em.a -= 1;
        var b = em.bb, pt = null;
        for (var k = 0; k < 12 && !pt; k++) {
          var lx = em.mode === 'flowX' ? b.x + Math.random() * 4 : b.x + Math.random() * b.width;
          var ly = em.mode === 'rise' ? b.y + b.height - 1 - Math.random() * Math.min(6, b.height * 0.3) : b.y + Math.random() * b.height;
          var q = new DOMPoint(lx, ly).matrixTransform(em.m); if (inside(em, q.x, q.y)) pt = q;
        }
        if (!pt) continue;
        var c = u.mk('circle', { cx: pt.x, cy: pt.y, r: (1.3 + Math.random() * 1.5).toFixed(1), fill: em.col, opacity: 0 }); u.layer(em.svg).appendChild(c);
        parts.push({ k: em.mode, c: c, em: em, x: pt.x, y: pt.y, t: 0, life: em.mode === 'spark' ? 1.2 + Math.random() : 2.2 + Math.random() * 1.6, sp: 18 + Math.random() * 26, w: (0.5 + Math.random()) * (Math.random() < 0.5 ? -1 : 1), ph: Math.random() * 6.28, f: 0 });
        em.n++;
      }
    }
  }
  function kill(q, i) { if (q.c.parentNode) q.c.parentNode.removeChild(q.c); if (q.em) q.em.n--; parts.splice(i, 1); }
  function stepParts(dt) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var q = parts[i];
      if (q.k === 'flow') {
        q.t += dt / q.d;
        if (q.t >= 1 || !q.c.isConnected) { kill(q, i); continue; }
        var f = q.f, mx = (f[0] + f[2]) / 2, t = q.t;
        q.c.setAttribute('cx', u.bez(f[0], mx, mx, f[2], t).toFixed(1)); q.c.setAttribute('cy', u.bez(f[1] + q.o, f[1] + q.o, f[3] + q.o, f[3] + q.o, t).toFixed(1));
        q.c.setAttribute('opacity', (Math.min(1, t * 6, (1 - t) * 6) * 0.9).toFixed(2)); continue;
      }
      q.t += dt; var em = q.em;
      if (q.t > q.life || !q.c.isConnected || !em.e.isConnected) { kill(q, i); continue; }
      if (q.k === 'rise') { q.y -= q.sp * dt; q.x += Math.sin(q.t * 4 + q.ph) * 6 * dt; }
      else if (q.k === 'flowX') { q.x += q.sp * 1.6 * dt; q.y += Math.sin(q.t * 5 + q.ph) * 3 * dt; }
      else if (q.k === 'orbit' || q.k === 'swirl') { var cx = em.ctr[0], cy = em.ctr[1], dx = q.x - cx, dy = q.y - cy, R = Math.sqrt(dx * dx + dy * dy) || 1, ang = Math.atan2(dy, dx) + q.w * (q.k === 'swirl' ? 1.6 : 0.9) * dt; q.x = cx + R * Math.cos(ang); q.y = cy + R * Math.sin(ang); }
      else if (q.k === 'spark') { q.y -= 6 * dt; }
      q.f++; if (q.k !== 'spark' && q.f % 4 === 0 && !inside(em, q.x, q.y)) { kill(q, i); continue; }
      var o = q.k === 'spark' ? Math.sin(Math.PI * q.t / q.life) : Math.min(1, q.t * 4, (q.life - q.t) * 3);
      q.c.setAttribute('cx', q.x.toFixed(1)); q.c.setAttribute('cy', q.y.toFixed(1)); q.c.setAttribute('opacity', (o * 0.9).toFixed(2));
    }
  }

  // ---------- Clasificación de gráficas ----------
  // Devuelve una lista de grupos { tipo, marks, ws } a partir de lo que la gráfica dibujó.
  FX.clasificar = function (svg) {
    var g = [], num = u.num, medidorPaths = [];
    if (svg.querySelector('path[data-flow]')) { g.push({ tipo: 'flujo', marks: [].slice.call(svg.querySelectorAll('path[data-flow]')), ws: [] }); return g; }
    var marks = [].slice.call(svg.querySelectorAll('rect.hit, rect[role=button], path.hit, path[role=button], circle.hit, circle[role=button], polygon.hit, polygon[role=button], [data-fx-mark]')).filter(function (e) { var f = e.getAttribute('fill') || 'none'; return !e.closest('.lifeL') && f !== 'none' && f !== 'transparent' && f !== '#fff' && f !== '#ffffff'; });
    var arcs = [].filter.call(svg.querySelectorAll('path'), function (e) { var f = e.getAttribute('fill') || 'none'; return !e.closest('.lifeL') && /A[\d.]/.test(e.getAttribute('d') || '') && f !== 'none' && f !== 'transparent' && f.indexOf('url(') < 0; });
    var rects = marks.filter(function (e) { return e.tagName === 'rect'; }), circs = marks.filter(function (e) { return e.tagName === 'circle' && num(e, 'r') >= 7; });
    var pequenos = marks.filter(function (e) { return e.tagName === 'circle' && num(e, 'r') > 0 && num(e, 'r') < 7; });
    var ls = u.lines(svg);
    var aguja = svg.querySelector('polygon[data-fx-aguja], line[data-fx-aguja], path[data-fx-aguja]');
    var valorArcs = arcs.filter(function (e) { return e.classList.contains('hit') || e.hasAttribute('data-fx-mark'); });
    if (aguja && valorArcs.length) {
      medidorPaths = arcs.slice(); medidorPaths.push(aguja);
      g.push({ tipo: 'medidor', marks: valorArcs.concat([aguja]), ws: valorArcs.map(u.areaOf) });
      arcs = []; ls = ls.filter(function (p) { return medidorPaths.indexOf(p) < 0; });
    }
    if (arcs.length) g.push({ tipo: arcs.length >= 8 ? 'radial' : 'arcos', marks: arcs, ws: arcs.map(u.areaOf) });
    if (rects.length) {
      var dist = function (f) { return new Set(rects.map(function (r) { return Math.round(f(r)); })).size; };
      var ws = dist(function (r) { return num(r, 'width'); }), hs = dist(function (r) { return num(r, 'height'); });
      var bottoms = dist(function (r) { return num(r, 'y') + num(r, 'height'); }), lefts = dist(function (r) { return num(r, 'x'); });
      var conns = [].filter.call(svg.querySelectorAll('line, path'), function (e) { if (e.closest('.lifeL')) return false; var st = e.getAttribute('stroke'); if (!st || st === 'none') return false; return e.tagName === 'line' || !!e.getAttribute('stroke-dasharray'); }).length;
      var ordenados = rects.slice().sort(function (a, b) { return num(a, 'x') - num(b, 'x'); });
      var huecoMax = 0; for (var i = 0; i + 1 < ordenados.length; i++) huecoMax = Math.max(huecoMax, num(ordenados[i + 1], 'x') - (num(ordenados[i], 'x') + num(ordenados[i], 'width')));
      var esHistograma = rects.length >= 4 && ws <= 2 && bottoms <= 2 && hs > 2 && huecoMax <= 2;
      var tipo;
      if (esHistograma) tipo = 'histograma';
      else if (rects.length >= 20 && ws <= 2 && hs <= 2) tipo = 'calor';
      else if (rects.length >= 4 && ws <= 2 && hs > 2 && bottoms > 2 && conns >= 2) tipo = 'cascada';
      else if (!ls.length && rects.length >= 3 && bottoms > 2 && lefts > 1 && hs > 2 && rects.filter(function (r) { return num(r, 'height') > 28 && num(r, 'width') > 28; }).length >= rects.length * 0.4) tipo = 'treemap';
      else if (hs <= 2 && rects.filter(function (r) { return num(r, 'width') > num(r, 'height'); }).length >= rects.length / 2) tipo = 'barras-h';
      else tipo = 'barras-v';
      var w = tipo === 'calor' ? rects.map(function (r) { var o = parseFloat(r.getAttribute('fill-opacity')); return isFinite(o) ? o * o : 0.3; })
        : tipo === 'barras-h' ? rects.map(function (r) { return num(r, 'width'); }) : (tipo === 'barras-v' || tipo === 'cascada' || tipo === 'histograma') ? rects.map(function (r) { return num(r, 'height'); }) : rects.map(u.areaOf);
      g.push({ tipo: tipo, marks: rects, ws: w });
    }
    if (circs.length) g.push({ tipo: 'burbujas', marks: circs, ws: circs.map(function (c) { var r = num(c, 'r'); return r * r; }) });
    var polys = marks.filter(function (e) { return e.tagName === 'polygon' && medidorPaths.indexOf(e) < 0; });
    if (polys.length) g.push({ tipo: 'radar', marks: polys, ws: polys.map(u.areaOf) });
    if (pequenos.length >= 10) g.push({ tipo: 'dispersion', marks: pequenos, ws: pequenos.map(function (c) { var r = num(c, 'r'); return r * r; }) });
    // Embudo: trapecios (path o polygon) apilados, centrados, de ancho estrictamente decreciente.
    var funnel = marks.filter(function (e) { return e.tagName === 'path' && arcs.indexOf(e) < 0; }).concat([].filter.call(svg.querySelectorAll('polygon.hit, polygon[data-fx-mark]'), function (e) { var f = e.getAttribute('fill') || 'none'; return !e.closest('.lifeL') && f !== 'none' && f !== 'transparent' && f !== '#fff' && f !== '#ffffff'; }));
    funnel.sort(function (a, b) { try { return a.getBBox().y - b.getBBox().y; } catch (x) { return 0; } });
    var esEmbudo = funnel.length >= 3;
    if (esEmbudo) {
      var fb = funnel.map(function (e) { try { return e.getBBox(); } catch (x) { return { x: 0, y: 0, width: 0, height: 0 }; } });
      var cxm = fb.reduce(function (a, b) { return a + b.x + b.width / 2; }, 0) / fb.length, wmax = Math.max.apply(null, fb.map(function (b) { return b.width; }));
      for (var fi = 0; fi < fb.length; fi++) {
        if (fb[fi].width < 8 || fb[fi].height < 6) { esEmbudo = false; break; }
        if (Math.abs(fb[fi].x + fb[fi].width / 2 - cxm) > wmax * 0.1) { esEmbudo = false; break; }
        if (fi && (fb[fi].width > fb[fi - 1].width * 0.97 || fb[fi].y - (fb[fi - 1].y + fb[fi - 1].height) < -2 || fb[fi].y - (fb[fi - 1].y + fb[fi - 1].height) > 14)) { esEmbudo = false; break; }
      }
      // Decisión 3 (2026-11-24): el embudo temporal puro (recibidas → atendidas → a tiempo)
      // termina en 74,4 %, no en un resto pequeño. Lo que define un embudo es el
      // estrechamiento monótono y centrado (ya exigido arriba: cada etapa ≥3 % más
      // angosta que la anterior), no un resto final pequeño: basta con que la última
      // etapa sea ≤85 % de la primera (antes ≤60 %, regla pensada para embudos
      // anidados que terminan en un subconjunto pequeño). Los datos no se tocaron:
      // 12.500/15.000 = 83,3 % y 11.000/15.000 = 73,3 %. Un apilado casi plano
      // (p. ej. 100 → 98 → 97) sigue sin clasificar.
      if (esEmbudo && fb[fb.length - 1].width > fb[0].width * 0.85) esEmbudo = false;
    }
    if (esEmbudo) g.push({ tipo: 'embudo', marks: funnel, ws: funnel.map(function (e) { try { return e.getBBox().width; } catch (x) { return 1; } }) });
    if (ls.length) g.push({ tipo: 'lineas', marks: ls.slice(0, 3), ws: [] });
    return g;
  };

  // data-fx en el panel o en el svg: "liquido" (todo el panel), "barras-v:franjas; lineas:no" (por tipo) o "no".
  function override(svg) {
    var host = svg.closest('[data-fx]'); if (!host) return null;
    var v = host.getAttribute('data-fx').trim(); if (v === 'no') return { todo: 'no' };
    if (v.indexOf(':') < 0) return { todo: v };
    var o = {}; v.split(';').forEach(function (p) { var kv = p.split(':'); if (kv.length === 2) o[kv[0].trim()] = kv[1].trim(); }); return o;
  }
  function aplicar(nombre, grupo, svg) {
    [].concat(nombre).forEach(function (n) {
      if (!n || n === 'no') return; var ef = FX.efectos[n]; if (!ef) return;
      try { ef.aplicar({ svg: svg, tipo: grupo.tipo, marks: grupo.marks, ws: grupo.ws, shares: u.shares(grupo.ws.length ? grupo.ws : grupo.marks.map(function () { return 1; })), u: u, FX: FX }); }
      catch (e) { if (window.console) console.warn('LifeFX ' + n + ': ' + e.message); }
    });
  }
  FX.decorar = function (svg) {
    if (svg.__fx || !u.vis(svg) || u.num(svg, 'width') < 120) return; svg.__fx = 1;
    var ov = override(svg); if (ov && ov.todo === 'no') return;
    FX.clasificar(svg).forEach(function (gr) {
      var n = ov ? (ov.todo || ov[gr.tipo] || FX.mapa[gr.tipo]) : FX.mapa[gr.tipo];
      if (gr.tipo === 'flujo') svg.__fxFlow = n === 'particulas-flujo' ? 1 : 0;
      aplicar(n, gr, svg);
    });
  };
  FX.motor = { emisores: emit, particulas: parts };

  // ---------- Estilos compartidos ----------
  var css = document.createElement('style');
  css.textContent =
    '.lifePulse{transform-box:fill-box;transform-origin:center;animation:lifePulse 1.8s ease-out infinite}@keyframes lifePulse{0%{opacity:.9;transform:scale(1)}100%{opacity:0;transform:scale(3.6)}}' +
    '.lifeSpot{animation:lifeSpot .9s ease-out}@keyframes lifeSpot{0%{filter:none}30%{filter:brightness(1.35) saturate(1.3) drop-shadow(0 0 8px rgba(255,255,255,.95))}100%{filter:none}}' +
    '.lifeRipple{transform-box:fill-box;transform-origin:center;animation:lifeRipple 1.5s ease-out forwards}@keyframes lifeRipple{0%{opacity:.85;transform:scale(1)}100%{opacity:0;transform:scale(1.9)}}' +
    '.lifeComet{filter:drop-shadow(0 0 5px rgba(42,120,214,1))}' +
    '.panel svg path[stroke-dasharray]:not([data-flow]){animation:lifeAnts 1.2s linear infinite}@keyframes lifeAnts{to{stroke-dashoffset:-18}}' +
    '@keyframes lifeFloat{0%,100%{transform:translate(0,0)}33%{transform:translate(3px,-4px)}66%{transform:translate(-3px,2.5px)}}' +
    '@keyframes lifeBand{0%,100%{opacity:1}50%{opacity:.45}}' +
    'body.noanim .lifeL{display:none}' +
    // Sin movimiento: se detiene TODA animación CSS (life* y an* de entrada). animation:none
    // resuelve las entradas con fill both a su estado final (el dato queda visible, no desaparece).
    'body.noanim *{animation:none!important}' +
    // anDraw deja stroke-dashoffset=len en línea: sin esto la línea quedaría invisible.
    'body.noanim *{stroke-dashoffset:0!important}' +
    // El odómetro rueda con transition: sin esto seguiría rodando; así salta a su valor final.
    'body.noanim .odoS{transition:none!important}';
  document.head.appendChild(css);

  // ---------- Ciclo ----------
  var last = 0;
  function loop(ts) {
    var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
    if (!document.hidden && !document.body.classList.contains('noanim')) { spawnFlows(dt); spawnEmit(dt); stepParts(dt); FX.tickers.forEach(function (f) { try { f(dt); } catch (e) { /* un efecto no detiene a los demás */ } }); }
    requestAnimationFrame(loop);
  }
  FX.arrancar = function () {
    if (FX.reducido || FX.__on) return; FX.__on = 1;
    Object.keys(FX.globales).forEach(function (k) { try { FX.globales[k].iniciar(FX); } catch (e) { /* global opcional */ } });
    setInterval(function () { [].forEach.call(document.querySelectorAll(FX.selector), FX.decorar); }, 1200);
    requestAnimationFrame(loop);
  };
})();

// ---- efectos/acordes-pulso.js ----
// NUEVO · Acordes con pulso: las cintas entran en abanico de la más gruesa a
// la más fina y la cinta más gruesa late.
// Tipo 'acordes': mismo tipo que 'acordes' del tema circulares — el DRAW lo
// aporta esa integración (este tema NO añade DRAW['acordes']). El clasificador
// NO detecta este tipo, así que solo se activa con data-fx explícito:
// data-fx="acordes:acordes-pulso". Contrato con el DRAW: cada cinta marcada con
// data-acorde="cinta" y class 'hit' (la demo de circulares usa class 'cinta';
// se acepta como respaldo). El pulso viajero por la cinta queda solo en la
// página demo; aquí la cinta más gruesa late en opacidad.
LifeFX.efecto('acordes-pulso', { titulo: 'Acordes con pulso', para: ['acordes'], costo: 'medio', descripcion: 'Las cintas entran en abanico de la más gruesa a la más fina; la más gruesa late.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxAcordes) return; svg.__fxAcordes = 1;
  var cintas = [].slice.call(svg.querySelectorAll('[data-acorde="cinta"]'));
  if (!cintas.length) cintas = [].slice.call(svg.querySelectorAll('path.cinta'));
  if (!cintas.length) cintas = [].slice.call(svg.querySelectorAll('path.hit')).filter(function (p) { return (p.getAttribute('fill') || 'none') !== 'none'; });
  if (!cintas.length) return;
  var conArea = cintas.map(function (p, i) { var a = 1; try { var b = p.getBBox(); a = Math.max(1, b.width * b.height); } catch (e) { a = 1; } return { p: p, a: a, i: i }; });
  conArea.sort(function (x, y) { return y.a - x.a; });
  conArea.forEach(function (o, rango) {
    o.p.style.animation = (rango === 0 ? 'lifeAcordeEntra .6s ease-out both, lifeAcordeLate 2.2s ease-in-out 1s infinite' : 'lifeAcordeEntra .6s ease-out both');
    o.p.style.animationDelay = (rango * 0.05).toFixed(2) + 's, 1s';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeAcordeEntra{from{opacity:0}to{opacity:1}}@keyframes lifeAcordeLate{0%,100%{opacity:.45}50%{opacity:.85}}'; document.head.appendChild(s); })();

// ---- efectos/acordes.js ----
// Diagrama de acordes: las cintas aparecen por grosor, de la más gruesa
// a la más fina, y laten con el flujo; las gruesas laten más despacio.
// Es el mismo tipo de diagrama que el 'chord' del tema dispersión, con
// otro slug ('acordes'); el merge resuelve cuál queda.
(function () {
  function easeOutCubic(p) { return 1 - Math.pow(1 - p, 3); }
  var vivos = [];
  LifeFX.efecto('acordes', { titulo: 'Diagrama de acordes', para: ['acordes'], costo: 'bajo', descripcion: 'Las cintas aparecen por grosor, de la más gruesa a la más fina, y laten con el flujo; las gruesas laten más despacio.', aplicar: function (c) {
    var svg = c.svg;
    if (svg.__fxAcordes) return; svg.__fxAcordes = 1;
    if (c.FX.reducido) return;
    var cintas = [];
    [].forEach.call(svg.querySelectorAll('path[data-acorde="cinta"]'), function (el) {
      cintas.push({ el: el, v: +el.getAttribute('data-vol') || 0, fase: Math.random() * 6 });
      el.setAttribute('opacity', 0);
    });
    if (!cintas.length) return;
    cintas.sort(function (a, b) { return b.v - a.v; });
    cintas.forEach(function (x, k) { x.delay = k * 0.09; x.dur = 0.5; });
    vivos.push({ svg: svg, u: c.u, cintas: cintas, t: 0, tPulso: 0, entrada: true });
  } });
  function final(a) { a.cintas.forEach(function (x) { x.el.setAttribute('opacity', 0.55); }); }
  LifeFX.tick(function (dt) {
    for (var i = vivos.length - 1; i >= 0; i--) {
      var a = vivos[i];
      if (!a.svg.isConnected) { vivos.splice(i, 1); continue; }
      if (!a.u.vis(a.svg)) continue;
      a.t += dt;
      if (a.entrada) {
        var todo = false;
        a.cintas.forEach(function (x) {
          var q = Math.max(0, Math.min(1, (a.t - x.delay) / x.dur));
          x.el.setAttribute('opacity', (0.55 * easeOutCubic(q)).toFixed(2));
          if (q < 1) todo = true;
        });
        if (!todo) a.entrada = false;
      } else {
        a.tPulso += dt;
        a.cintas.forEach(function (x) {
          var vel = 1.6 - x.v / 100;
          x.el.setAttribute('opacity', (0.5 + 0.12 * Math.sin(a.tPulso * vel * 2 + x.fase)).toFixed(2));
        });
      }
    }
  });
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    var alReducir = function () { if (!mq.matches) return; vivos.forEach(function (a) { final(a); }); vivos.length = 0; };
    if (mq.addEventListener) mq.addEventListener('change', alReducir); else if (mq.addListener) mq.addListener(alReducir);
  }
})();

// ---- efectos/agrupadas.js ----
// Barras agrupadas: entrada escalonada en oleada; al pasar el cursor sobre un
// grupo, el resto se atenúa (como el demo: hover ilumina el grupo).
LifeFX.efecto('agrupadas', { titulo: 'Entrada en oleada', para: ['barras-agrupadas'], costo: 'bajo', descripcion: 'Las barras entran en oleada, grupo a grupo; al pasar el cursor, el resto se atenúa.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxAgrupadas) return; svg.__fxAgrupadas = 1;
  [].forEach.call(svg.querySelectorAll('[data-agrupada="barra"]'), function (r) {
    var i = +r.getAttribute('data-cat') || 0, j = +r.getAttribute('data-ser') || 0;
    r.style.transformBox = 'fill-box'; r.style.transformOrigin = 'center bottom';
    r.style.animation = 'lifeAgrupada .7s cubic-bezier(.2,.9,.3,1.2) ' + (i * 0.12 + j * 0.08).toFixed(2) + 's both';
  });
  [].forEach.call(svg.querySelectorAll('[data-grupo]'), function (g) {
    g.addEventListener('mouseenter', function () { [].forEach.call(svg.querySelectorAll('[data-grupo]'), function (o) { o.style.opacity = o === g ? '1' : '.25'; }); });
    g.addEventListener('mouseleave', function () { [].forEach.call(svg.querySelectorAll('[data-grupo]'), function (o) { o.style.opacity = '1'; }); });
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeAgrupada{from{transform:scaleY(0)}to{transform:scaleY(1)}}[data-grupo]{transition:opacity .25s}'; document.head.appendChild(s); })();

// ---- efectos/aguja-medidor.js ----
// Aguja del medidor: barre desde 0 hasta el valor con sobreimpulso y el arco de valor se ilumina.
// El sobreimpulso (≈10% del recorrido, easeOutBack) es ∝ al valor: a más valor, más rebasa la
// aguja antes de asentarse. El valor se lee de data-valor en el arco (si no hay, del ángulo dibujado).
(function () {
  var medidores = [];
  function easeOutBack(p) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); }
  LifeFX.efecto('aguja-medidor', { titulo: 'Aguja del medidor', para: ['medidor'], costo: 'bajo', descripcion: 'La aguja barre hasta el valor con un pequeño sobreimpulso y el arco se ilumina; el sobreimpulso crece con el valor.', aplicar: function (c) {
    var u = c.u, aguja = null, arco = null;
    c.marks.forEach(function (m) { if (m.hasAttribute('data-fx-aguja')) aguja = m; else if (m.tagName === 'path' && /A/.test(m.getAttribute('d') || '')) arco = m; });
    if (!aguja || !arco) return;
    var pts = [], piv = null, tip = null, b;
    if (aguja.tagName === 'polygon') { (aguja.getAttribute('points') || '').trim().split(/\s+/).forEach(function (s) { var q = s.split(','); if (q.length === 2) pts.push([+q[0], +q[1]]); }); if (pts.length >= 3) { piv = pts[0]; tip = [(pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2]; } }
    else if (aguja.tagName === 'line') { tip = [+aguja.getAttribute('x1'), +aguja.getAttribute('y1')]; piv = [+aguja.getAttribute('x2'), +aguja.getAttribute('y2')]; }
    if (!piv || !tip) { b = aguja.getBBox(); piv = [b.x + b.width / 2, b.y + b.height]; tip = [b.x + b.width / 2, b.y]; }
    var f = parseFloat(arco.getAttribute('data-valor'));
    var aT = isFinite(f) ? Math.PI * (1 - Math.max(0, Math.min(1, f))) : Math.atan2(-(tip[1] - piv[1]), tip[0] - piv[0]);
    var aD = Math.atan2(-(tip[1] - piv[1]), tip[0] - piv[0]);
    var val = isFinite(f) ? Math.max(0, Math.min(1, f)) : Math.max(0, Math.min(1, (Math.PI - aT) / Math.PI));
    var glow = u.mk('path', { d: arco.getAttribute('d'), fill: arco.getAttribute('fill'), opacity: 0, 'pointer-events': 'none' });
    u.layer(c.svg).appendChild(glow);
    medidores.push({ aguja: aguja, glow: glow, cx: piv[0], cy: piv[1], a0: Math.PI, aT: aT, aD: aD, val: val, t: Math.random() * 3.4 });
  } });
  LifeFX.tick(function (dt) {
    for (var i = medidores.length - 1; i >= 0; i--) {
      var m = medidores[i];
      if (!m.aguja.isConnected || !m.glow.isConnected) { if (m.glow.parentNode) m.glow.parentNode.removeChild(m.glow); medidores.splice(i, 1); continue; }
      m.t += dt; var T = 3.4, t = m.t % T, a, A = 0.12 * Math.abs(m.aT - m.a0);
      if (t < 1.3) { var p = t / 1.3; a = m.a0 + (m.aT - m.a0) * easeOutBack(p); }
      else if (t < 2.0) { var q = t - 1.3; a = m.aT + A * 0.35 * Math.sin(q * 9) * Math.exp(-q * 2.5); }
      else if (t < 2.9) { var r = (t - 2.0) / 0.9, e = r * r * (3 - 2 * r); a = m.aT + (m.a0 - m.aT) * e; }
      else a = m.a0;
      m.aguja.setAttribute('transform', 'rotate(' + ((m.aD - a) * 180 / Math.PI).toFixed(2) + ' ' + m.cx.toFixed(1) + ' ' + m.cy.toFixed(1) + ')');
      m.glow.setAttribute('opacity', (0.08 + 0.30 * m.val * (0.5 + 0.5 * Math.sin(m.t * 2.5)) * (t < 1.3 ? 1 : 0.4) + (t < 1.3 ? 0.12 : 0)).toFixed(3));
    }
  });
})();

// ---- efectos/alarma-numero.js ----
// NUEVO · Alarma de número: la cifra en rojo late con un resplandor pulsante (glow que crece y se apaga).
// La intensidad del pulso es proporcional al valor del número: a mayor valor, glow más grande y pulso más rápido.
// Activar con LifeFX.config({ mapa: { cifras: 'alarma-numero' } }) o por elemento con data-fx-num="alarma-numero".
LifeFX.esRojoCifra = LifeFX.esRojoCifra || function (el) {
  if (!el) return false;
  if (el.getAttribute && el.getAttribute('data-rojo') === '1') return true;
  var cls = (el.getAttribute && el.getAttribute('class')) || '';
  if (/(rojo|neg|mal|danger)/i.test(cls)) return true;
  try { var c = window.getComputedStyle(el).color.match(/\d+(\.\d+)?/g); if (c && +c[0] > 150 && +c[1] < 110 && +c[2] < 110) return true; } catch (e) { /* sin color computable */ }
  return false;
};
// Formato español de cifras (decisión 5): miles con punto, decimal con coma.
// parseES entiende "12.345" (= 12345) y "87,5" (= 87.5) y, por compatibilidad, el
// anglosajón heredado "87.5" / "12,345.6" (último separador = decimal; con un solo punto,
// 3 dígitos tras él = miles, 1-2 = decimal; la coma sola siempre es decimal).
function parseES(raw) {
  if (raw == null) return null;
  var s = String(raw).trim(), mm = s.match(/-?[\d.,]*\d/);
  if (!mm) return null; s = mm[0];
  var neg = s.charAt(0) === '-'; if (neg || s.charAt(0) === '+') s = s.slice(1);
  var ld = s.lastIndexOf('.'), lc = s.lastIndexOf(','), decSep = null, ent;
  if (ld >= 0 && lc >= 0) decSep = ld > lc ? '.' : ',';
  else if (lc >= 0) decSep = ',';
  else if (ld >= 0) { var tras = s.length - ld - 1; if (!(s.split('.').length > 2 || (tras === 3 && s.slice(0, ld) !== '0'))) decSep = '.'; }
  if (decSep) { var pp = s.split(decSep); ent = pp[0].replace(/[.,]/g, '') + '.' + (pp[1] || ''); }
  else ent = s.replace(/[.,]/g, '');
  var val = parseFloat((neg ? '-' : '') + ent);
  return isFinite(val) ? { val: val } : null;
}
LifeFX.alarma = function (el) {
  if (!el || el.__fxAlarma || (window.LifeFX && LifeFX.reducido)) return;
  if (!LifeFX.esRojoCifra(el)) return;
  var m = (el.textContent || '').match(/-?\d(?:[\d.,]*\d)?/);
  var p = m ? parseES(m[0]) : null;
  var v = p ? Math.abs(p.val) : 0;
  var inten = Math.max(0.15, Math.min(1, Math.log10(v + 1) / 5)); // intensidad ∝ valor (escala logarítmica: 8,1 → 0,19; 15.534 → 0,84)
  el.__fxAlarma = 1;
  el.style.setProperty('--la0', (2 + 4 * inten).toFixed(1) + 'px');
  el.style.setProperty('--la1', (8 + 18 * inten).toFixed(1) + 'px');
  el.style.setProperty('--la2', (14 + 30 * inten).toFixed(1) + 'px');
  el.style.animationDuration = (1.9 - inten).toFixed(2) + 's';
  el.classList.add('lifeAlarma');
};
LifeFX.efecto('alarma-numero', { titulo: 'Alarma de número', para: ['cifras'], costo: 'muy bajo', descripcion: 'La cifra en rojo late con un resplandor pulsante; cuanto mayor es el valor, más intenso y rápido es el pulso.', aplicar: function (c) {
  var root = (c && c.svg && c.svg.closest) ? (c.svg.closest('.panel') || document) : document;
  [].forEach.call(root.querySelectorAll('.kpi .v, .scv, .gv .v, .big, .kv'), function (el) { LifeFX.alarma(el); });
} });
(function () { var s = document.createElement('style'); s.textContent = '.lifeAlarma{animation:lifeAlarma 1.6s ease-in-out infinite}@keyframes lifeAlarma{0%,100%{text-shadow:0 0 var(--la0,2px) rgba(227,73,72,.3)}50%{text-shadow:0 0 var(--la1,14px) rgba(227,73,72,.85),0 0 var(--la2,26px) rgba(227,73,72,.45)}}'; document.head.appendChild(s); })();

// ---- efectos/anillo-progreso.js ----
// Anillos de progreso: los anillos se llenan por turnos, más rápido el
// de mayor valor, y dan un pulso al llegar.
// El pulso es de OPACIDAD, nunca de escala: los anillos llevan el
// atributo SVG transform="rotate(-90 cx cy)" y cualquier
// transform-origin/transform-box CSS los desplaza fuera de la vista
// (lección de anillo-progreso en la NOTA del tema).
(function () {
  function easeOutCubic(p) { return 1 - Math.pow(1 - p, 3); }
  var anims = [];
  (function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeAnilloPulso{0%,100%{opacity:1}50%{opacity:.55}}'; document.head.appendChild(s); })();
  LifeFX.efecto('anillo-progreso', { titulo: 'Anillos de progreso', para: ['anillo'], costo: 'bajo', descripcion: 'Los anillos se llenan por turnos, más rápido el de mayor valor, y dan un pulso al llegar.', aplicar: function (c) {
    var svg = c.svg;
    if (svg.__fxAnillo) return; svg.__fxAnillo = 1;
    if (c.FX.reducido) return;
    var anillos = [];
    [].forEach.call(svg.querySelectorAll('circle[data-anillo="valor"]'), function (el) {
      var circ = parseFloat(el.getAttribute('data-circ') || '0') || 2 * Math.PI * (+el.getAttribute('r') || 0);
      var frac = parseFloat(el.getAttribute('data-frac') || '0');
      anillos.push({ el: el, circ: circ, frac: frac, delay: anillos.length * 0.18, dur: 1.25 - 0.45 * frac, hecho: false });
      el.setAttribute('stroke-dashoffset', circ.toFixed(1));
    });
    if (!anillos.length) return;
    anims.push({ svg: svg, u: c.u, anillos: anillos, t: 0 });
  } });
  function final(a) { a.anillos.forEach(function (r) { r.el.setAttribute('stroke-dashoffset', (r.circ * (1 - r.frac)).toFixed(1)); r.el.style.animation = ''; }); }
  LifeFX.tick(function (dt) {
    for (var i = anims.length - 1; i >= 0; i--) {
      var a = anims[i];
      if (!a.svg.isConnected) { anims.splice(i, 1); continue; }
      if (!a.u.vis(a.svg)) continue;
      a.t += dt;
      var todo = false;
      a.anillos.forEach(function (r) {
        var q = Math.max(0, Math.min(1, (a.t - r.delay) / r.dur));
        r.el.setAttribute('stroke-dashoffset', (r.circ * (1 - easeOutCubic(q) * r.frac)).toFixed(1));
        if (q >= 1 && !r.hecho) { r.hecho = true; r.el.style.animation = 'lifeAnilloPulso .6s ease'; }
        if (q < 1) todo = true;
      });
      if (!todo) anims.splice(i, 1);
    }
  });
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    var alReducir = function () { if (!mq.matches) return; anims.forEach(function (a) { final(a); }); anims.length = 0; };
    if (mq.addEventListener) mq.addEventListener('change', alReducir); else if (mq.addListener) mq.addListener(alReducir);
  }
})();

// ---- efectos/apiladas-agrupadas.js ----
// Apiladas ↔ agrupadas: el mismo dato se desliza entre los dos layouts, en
// ciclos; la transición misma explica que es el mismo dato (como el demo).
(function () {
  var morphs = [];
  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  LifeFX.efecto('apiladas-agrupadas', { titulo: 'Apilado ↔ agrupado', para: ['barras-apiladas'], costo: 'bajo', descripcion: 'El mismo dato se desliza entre apilado y agrupado, en ciclos; cada segmento llega a su sitio sin desaparecer.', aplicar: function (c) {
    var svg = c.svg, u = c.u;
    if (svg.__fxApilAgrup) return; svg.__fxApilAgrup = 1;
    var segs = [].slice.call(svg.querySelectorAll('[data-apilada="seg"]'));
    if (!segs.length) return;
    var labs = {}, tots = {};
    [].forEach.call(svg.querySelectorAll('[data-apilada="lab"]'), function (t) { labs[t.getAttribute('data-cat') + ':' + t.getAttribute('data-ser')] = t; });
    [].forEach.call(svg.querySelectorAll('[data-apilada="tot"]'), function (t) { tots[t.getAttribute('data-cat')] = t; });
    var cats = {};
    segs.forEach(function (r) {
      var ci = r.getAttribute('data-cat');
      (cats[ci] = cats[ci] || []).push(r);
    });
    var maxSeg = 0, H = 0;
    Object.keys(cats).forEach(function (ci) {
      var tot = 0;
      cats[ci].forEach(function (r) { var h = u.num(r, 'height'); maxSeg = Math.max(maxSeg, h); tot += h; });
      H = Math.max(H, tot);
    });
    function geom(modo) {
      var out = {};
      Object.keys(cats).forEach(function (ci) {
        var list = cats[ci].slice().sort(function (a, b) { return +a.getAttribute('data-ser') - +b.getAttribute('data-ser'); });
        var base = Math.max.apply(null, list.map(function (r) { return u.num(r, 'y') + u.num(r, 'height'); }));
        var x0 = u.num(list[0], 'x'), w0 = u.num(list[0], 'width');
        if (modo === 'apilado') {
          list.forEach(function (r) { out[ci + ':' + r.getAttribute('data-ser')] = { x: u.num(r, 'x'), y: u.num(r, 'y'), w: u.num(r, 'width'), h: u.num(r, 'height') }; });
        } else {
          var gap = 3, bw = (w0 - 2 * gap) / 3, ox = x0 + (w0 - (3 * bw + 2 * gap)) / 2;
          list.forEach(function (r, j) {
            var h = u.num(r, 'height') / maxSeg * H;
            out[ci + ':' + r.getAttribute('data-ser')] = { x: ox + j * (bw + gap), y: base - h, w: bw, h: h };
          });
        }
      });
      return out;
    }
    var A = geom('apilado'), B = geom('agrupado');
    morphs.push({ svg: svg, u: u, segs: segs, labs: labs, tots: tots, A: A, B: B, modo: 'apilado', t: 0, mt: 0, morphing: false, from: null, to: null });
  } });
  LifeFX.tick(function (dt) {
    for (var i = morphs.length - 1; i >= 0; i--) {
      var q = morphs[i]; if (!q.segs[0].isConnected) { morphs.splice(i, 1); continue; } if (!q.u.vis(q.svg)) continue;
      q.t += dt;
      if (!q.morphing && q.t >= 2.8) {
        q.morphing = true; q.mt = 0; q.t = 0;
        q.from = q.modo === 'apilado' ? q.A : q.B; q.to = q.modo === 'apilado' ? q.B : q.A;
        q.modo = q.modo === 'apilado' ? 'agrupado' : 'apilado';
      }
      if (q.morphing) {
        q.mt += dt; var k = Math.min(1, q.mt / 0.7), e = ease(k);
        q.segs.forEach(function (r) {
          var key = r.getAttribute('data-cat') + ':' + r.getAttribute('data-ser'), a = q.from[key], b = q.to[key];
          var x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * e, w = a.w + (b.w - a.w) * e, h = a.h + (b.h - a.h) * e;
          r.setAttribute('x', x.toFixed(1)); r.setAttribute('y', y.toFixed(1)); r.setAttribute('width', w.toFixed(1)); r.setAttribute('height', Math.max(0, h).toFixed(1));
          var lab = q.labs[key];
          if (lab) { lab.setAttribute('x', (x + w / 2).toFixed(1)); lab.setAttribute('y', (y + h / 2 + 4).toFixed(1)); lab.setAttribute('opacity', q.modo === 'apilado' ? e : 1 - e); }
        });
        Object.keys(q.tots).forEach(function (ci) { q.tots[ci].setAttribute('opacity', q.modo === 'apilado' ? e : 1 - e); });
        if (k >= 1) q.morphing = false;
      }
    }
  });
})();

// ---- efectos/apiladas-animadas.js ----
// Barras apiladas: los segmentos crecen en orden desde la base, en ciclos;
// el segmento con más peso crece más (participación ∝ altura).
LifeFX.efecto('apiladas-animadas', { titulo: 'Segmentos en orden', para: ['barras-apiladas'], costo: 'bajo', descripcion: 'Los segmentos crecen en orden desde la base, en ciclos; el más grande crece más.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxApiladas) return; svg.__fxApiladas = 1;
  [].forEach.call(svg.querySelectorAll('[data-apilada="seg"]'), function (r, k) {
    var i = +r.getAttribute('data-cat') || 0, j = +r.getAttribute('data-ser') || 0;
    r.style.transformBox = 'fill-box'; r.style.transformOrigin = 'center bottom';
    r.style.animation = 'lifeApilada 5s ease-in-out ' + (-(i * 3 + j) * 0.35).toFixed(2) + 's infinite';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeApilada{0%{transform:scaleY(0)}14%{transform:scaleY(1)}100%{transform:scaleY(1)}}'; document.head.appendChild(s); })();

// ---- efectos/aplastamiento.js ----
// Efecto aplastamiento — extraído verbatim de build-movimiento/aplastamiento.html
// (tema EFECTOS DE MOVIMIENTO, ronda 1, galería LifeFX). El bloque siguiente
// es el código entre los marcadores EFECTO / FIN EFECTO, sin cambios.
// Squash & stretch: al aterrizar (o al cambiar de valor) la marca se aplasta
// —se ensancha y se acorta— y luego se estira de vuelta conservando su área.
// La deformación es temporal: el valor dibujado al final es siempre el exacto.
LifeFX.efecto('aplastamiento', { titulo: 'Squash & stretch', para: ['barras-v', 'burbujas'], costo: 'bajo', descripcion: 'Al aterrizar o al cambiar de valor, la barra se aplasta (se ensancha y se acorta) y luego se estira de vuelta conservando su área, como un muelle de goma.', aplicar: function (c) {
  c.marks.forEach(function (m, i) {
    m.style.transformBox = 'fill-box'; m.style.transformOrigin = 'center bottom';
    m.style.animation = 'fxAplast .45s ease-out ' + (i * 0.05).toFixed(2) + 's both';
  });
} });

// CSS del efecto (keyframes / clases que usa aplicar), inyectado en el head
// con el mismo patrón de efectos/area-apilada.js.
(function () { var s = document.createElement('style'); s.textContent = '@keyframes fxAplast{0%{transform:scale(1.18,.72)}38%{transform:scale(.93,1.12)}62%{transform:scale(1.04,.96)}82%{transform:scale(.99,1.01)}100%{transform:scale(1,1)}}'; document.head.appendChild(s); })();

// ---- efectos/arbol-plegable.js ----
// NEGOCIO · Árbol plegable: ramas que se despliegan desde el padre; clic para
// plegar/desplegar (el clic vive solo en la página demo); el peor late en rojo, el mejor
// destella en verde.
// Tipo 'arbol': el clasificador de nucleo-lifefx.js NO lo detecta (lo vería como red),
// así que solo se activa con data-fx explícito: data-fx="arbol:arbol-plegable".
// El DRAW de la galería marca cada nodo con data-arbol="nodo" y data-prof="0..n"
// (profundidad), cada enlace con data-arbol="enlace"; el peor lleva data-destaca="peor"
// y el mejor data-destaca="mejor".
LifeFX.efecto('arbol-plegable', { titulo: 'Árbol plegable', para: ['arbol'], costo: 'bajo', descripcion: 'Ramas que se despliegan desde el padre; clic para plegar/desplegar; el peor late en rojo, el mejor destella en verde.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxArbol) return; svg.__fxArbol = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var nodos = svg.querySelectorAll('[data-arbol="nodo"]');
  if (!nodos.length) nodos = svg.querySelectorAll('circle.hit');
  [].forEach.call(nodos, function (n) {
    var prof = +n.getAttribute('data-prof') || 0;
    n.style.transformBox = 'fill-box'; n.style.transformOrigin = 'center';
    n.style.animation = 'lifeArbolPop .5s cubic-bezier(.34,1.56,.64,1) ' + (prof * 0.25).toFixed(2) + 's both';
  });
  [].forEach.call(svg.querySelectorAll('[data-arbol="enlace"]'), function (e) {
    var prof = +e.getAttribute('data-prof') || 0;
    e.style.animation = 'lifeArbolEnlace .5s ease-out ' + (prof * 0.25).toFixed(2) + 's both';
  });
  var peor = svg.querySelector('[data-destaca="peor"]');
  if (peor) peor.style.animation = 'lifeArbolPop .5s cubic-bezier(.34,1.56,.64,1) both, lifeArbolLate 1.6s ease-in-out .6s infinite';
  var mejor = svg.querySelector('[data-destaca="mejor"]');
  if (mejor) mejor.style.animation = 'lifeArbolPop .5s cubic-bezier(.34,1.56,.64,1) both, lifeArbolDestella 1.6s ease-in-out .6s infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeArbolPop{from{transform:scale(0)}to{transform:scale(1)}}@keyframes lifeArbolEnlace{from{opacity:0}to{opacity:1}}@keyframes lifeArbolLate{0%,100%{opacity:1}50%{opacity:.4}}@keyframes lifeArbolDestella{0%,100%{opacity:1}50%{opacity:.35}}'; document.head.appendChild(s); })();

// ---- efectos/area-100.js ----
// Área apilada 100 %: se ve la mezcla, no el volumen — el total queda plano en 100 %
// mientras las fronteras entre capas se mueven. Las capas entran en cascada y la de
// mayor participación respira. Difiere de ola-area (volúmenes absolutos, no
// participaciones). El DRAW marca cada capa con data-capa100="capa" y la de mayor
// participación media con data-capa100="mayor".
LifeFX.efecto('area-100', { titulo: 'Área apilada 100 %', para: ['area-100'], costo: 'bajo', descripcion: 'Las capas entran en cascada y la de mayor participación respira; el total queda plano en 100 %.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxArea100) return; svg.__fxArea100 = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var capas = svg.querySelectorAll('[data-capa100="capa"]');
  if (!capas.length) capas = c.marks;
  [].forEach.call(capas, function (p, i) {
    p.style.opacity = '0';
    p.style.animation = 'lifeArea100Entra .6s ease-out ' + (i * 0.1).toFixed(2) + 's forwards';
  });
  var mayor = svg.querySelector('[data-capa100="mayor"]');
  if (mayor) mayor.style.animation = 'lifeArea100Entra .6s ease-out forwards, lifeArea100Respira 3.4s ease-in-out 1s infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeArea100Entra{from{opacity:0}to{opacity:1}}@keyframes lifeArea100Respira{0%,100%{opacity:.85}50%{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/area-apilada.js ----
// NUEVO · Área apilada: el borde superior de cada área ondula leve; la capa superior respira.
// Tipo 'area-apilada': el clasificador de nucleo-lifefx.js NO detecta este tipo (las áreas con
// relleno no son líneas ni rectángulos), así que solo se activa con data-fx explícito:
// data-fx="area-apilada:ola-area". El DRAW de la galería dibuja cada borde superior como path
// con trazo (data-area="borde") para que el clasificador encuentre al menos el grupo 'lineas',
// y marca las capas con data-area="capa" (data-capa="2" es la superior).
LifeFX.efecto('ola-area', { titulo: 'Ola de área', para: ['area-apilada'], costo: 'bajo', descripcion: 'El borde superior de cada área ondula leve; la capa superior respira.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxOlaArea) return; svg.__fxOlaArea = 1;
  [].forEach.call(svg.querySelectorAll('[data-area="borde"]'), function (p, i) {
    p.style.animation = 'lifeOlaBorde 3.2s ease-in-out ' + (i * 0.5).toFixed(2) + 's infinite';
  });
  var top = svg.querySelector('[data-area="capa"][data-capa="2"]');
  if (top) top.style.animation = 'lifeOlaRespira 3.6s ease-in-out infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeOlaBorde{0%,100%{transform:translateY(0)}50%{transform:translateY(-2.5px)}}@keyframes lifeOlaRespira{0%,100%{opacity:.85}50%{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/area-gradiente.js ----
// Área con gradiente: la línea se dibuja primero y después baja el área, tramo a
// tramo; el gradiente respira en el último dato y la línea de meta pulsa. El DRAW
// marca las áreas con data-grad="area", las líneas con data-grad="trazo", la meta
// con data-grad="meta" y el halo del último dato con data-grad="halo".
LifeFX.efecto('area-gradiente', { titulo: 'Área con gradiente', para: ['area-gradiente'], costo: 'bajo', descripcion: 'La línea se dibuja primero y después baja el área, tramo a tramo; el gradiente respira en el último dato.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxAreaGrad) return; svg.__fxAreaGrad = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  [].forEach.call(svg.querySelectorAll('[data-grad="trazo"]'), function (p) {
    var len = 100;
    try { len = p.getTotalLength(); } catch (e) { len = 100; }
    p.style.strokeDasharray = String(len); p.style.strokeDashoffset = String(len);
    p.style.animation = 'lifeGradTrazo 1.4s ease-out forwards';
  });
  [].forEach.call(svg.querySelectorAll('[data-grad="area"]'), function (p, i) {
    p.style.opacity = '0'; p.style.transform = 'translateY(10px)';
    p.style.animation = 'lifeGradSube .7s ease-out ' + (1.35 + i * 0.06).toFixed(2) + 's forwards';
  });
  [].forEach.call(svg.querySelectorAll('[data-grad="marca"]'), function (p, i) {
    p.style.opacity = '0';
    p.style.animation = 'lifeGradMarca .4s ease-out ' + (1.3 + i * 0.045).toFixed(2) + 's forwards';
  });
  var halo = svg.querySelector('[data-grad="halo"]');
  if (halo) { halo.style.transformBox = 'fill-box'; halo.style.transformOrigin = 'center'; halo.style.animation = 'lifeGradRespira 2.2s ease-in-out 2.2s infinite'; }
  var meta = svg.querySelector('[data-grad="meta"]');
  if (meta) meta.style.animation = 'lifeGradMeta 1.6s ease-out 2s 3';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeGradTrazo{to{stroke-dashoffset:0}}@keyframes lifeGradSube{to{opacity:1;transform:translateY(0)}}@keyframes lifeGradMarca{to{opacity:1}}@keyframes lifeGradRespira{0%,100%{opacity:.35;transform:scale(1)}50%{opacity:.9;transform:scale(1.9)}}@keyframes lifeGradMeta{0%,100%{opacity:.55}50%{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/area-umbral.js ----
// Área de umbral: el área verde crece donde se cumple la meta y la roja donde no; la
// línea de meta parpadea cuando la serie la cruza y el tramo actual late si está
// debajo. El DRAW marca las áreas con data-umbral="encima" / "debajo", los cruces
// con data-umbral="cruce", la meta con data-umbral="meta" y el último punto con
// data-umbral="actual".
LifeFX.efecto('area-umbral', { titulo: 'Área de umbral', para: ['area-umbral'], costo: 'bajo', descripcion: 'El área verde crece donde se cumple la meta y la roja donde no; los cruces con la meta destellan.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxUmbral) return; svg.__fxUmbral = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var areas = svg.querySelectorAll('[data-umbral="encima"], [data-umbral="debajo"]');
  if (!areas.length) areas = c.marks;
  [].forEach.call(areas, function (p) {
    p.style.clipPath = 'inset(0 100% 0 0)';
    p.style.transition = 'clip-path 1.8s cubic-bezier(.4,0,.2,1)';
    requestAnimationFrame(function () { requestAnimationFrame(function () { p.style.clipPath = 'inset(0 0 0 0)'; }); });
  });
  [].forEach.call(svg.querySelectorAll('[data-umbral="cruce"]'), function (p) {
    p.style.animation = 'lifeUmbralCruce 1.6s ease-in-out infinite';
  });
  var meta = svg.querySelector('[data-umbral="meta"]');
  if (meta) meta.style.animation = 'lifeUmbralMeta .6s ease-in-out 3';
  var actual = svg.querySelector('[data-umbral="actual"]');
  if (actual) actual.style.animation = 'lifeUmbralActual 1.2s ease-in-out infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeUmbralCruce{0%,100%{opacity:.95}50%{opacity:.25}}@keyframes lifeUmbralMeta{0%,100%{opacity:1}50%{opacity:.25}}@keyframes lifeUmbralActual{0%,100%{opacity:1}50%{opacity:.3}}'; document.head.appendChild(s); })();

// ---- efectos/banda-confianza.js ----
// Banda de confianza: la banda y la línea se despliegan de izquierda a derecha; en
// la parte de pronóstico la línea pasa a punteada y la banda se abre como abanico.
// El DRAW marca la banda observada con data-banda="banda", la de pronóstico con
// data-banda="abanico", la línea con data-banda="linea" y el pronóstico con
// data-banda="pronostico".
LifeFX.efecto('banda-confianza', { titulo: 'Banda de confianza', para: ['banda-confianza'], costo: 'bajo', descripcion: 'La banda y la línea se despliegan de izquierda a derecha; el pronóstico se abre como abanico.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxBanda) return; svg.__fxBanda = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var reveal = svg.querySelectorAll('[data-banda="banda"], [data-banda="linea"]');
  if (!reveal.length) reveal = c.marks;
  [].forEach.call(reveal, function (p) {
    p.style.clipPath = 'inset(0 100% 0 0)';
    p.style.transition = 'clip-path 1.4s cubic-bezier(.4,0,.2,1)';
    requestAnimationFrame(function () { requestAnimationFrame(function () { p.style.clipPath = 'inset(0 0 0 0)'; }); });
  });
  [].forEach.call(svg.querySelectorAll('[data-banda="abanico"], [data-banda="pronostico"]'), function (p) {
    p.style.opacity = '0'; p.style.transition = 'opacity .9s ease .9s';
    requestAnimationFrame(function () { requestAnimationFrame(function () { p.style.opacity = '1'; }); });
  });
  [].forEach.call(svg.querySelectorAll('[data-banda="punto"]'), function (p) {
    p.style.opacity = '0'; p.style.transition = 'opacity .8s ease 1.2s';
    requestAnimationFrame(function () { requestAnimationFrame(function () { p.style.opacity = '1'; }); });
  });
} });

// ---- efectos/barras-3d.js ----
// Barras 3D: las cajas crecen con sobreimpulso al entrar, en oleada, y la
// escena se balancea despacio como el giro automático del demo.
LifeFX.efecto('barras-3d', { titulo: 'Cajas que crecen', para: ['barras-3d'], costo: 'bajo', descripcion: 'Las cajas crecen con sobreimpulso al entrar y la escena se balancea despacio.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxBarras3d) return; svg.__fxBarras3d = 1;
  [].forEach.call(svg.querySelectorAll('[data-3d="caja"]'), function (g) {
    var i = +g.getAttribute('data-i') || 0, j = +g.getAttribute('data-j') || 0;
    g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center bottom';
    g.style.animation = 'lifeCaja3d .9s cubic-bezier(.3,.7,.3,1) ' + ((i + j) * 0.07).toFixed(2) + 's both';
  });
  var esc = svg.querySelector('[data-3d="escena"]');
  if (esc) { esc.style.transformBox = 'fill-box'; esc.style.transformOrigin = 'center'; esc.style.animation = 'lifeSway3d 9s ease-in-out infinite'; }
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeCaja3d{0%{transform:scaleY(0)}60%{transform:scaleY(1.08)}100%{transform:scaleY(1)}}@keyframes lifeSway3d{0%,100%{transform:rotate(-1.2deg)}50%{transform:rotate(1.2deg)}}'; document.head.appendChild(s); })();

// ---- efectos/barras-radiales.js ----
// Barras radiales: los arcos crecen por turnos, de mayor a menor, y el
// más largo deja una estela.
// La muestra es el DRAW 'radial' de la galería (12 sectores cuyo radio
// es el valor): aquí el crecimiento es radial — el sector crece desde
// su radio interior hasta el final —, no en longitud de arco como en
// la demo, donde cada mes es un arco concéntrico cuya longitud es el
// valor. El orden mayor→menor y la estela del mayor se conservan.
(function () {
  function easeOutCubic(p) { return 1 - Math.pow(1 - p, 3); }
  function sector(cx, cy, r0, r1, a0, a1) {
    if (a1 - a0 <= 0.001 || r1 <= 0) return '';
    var la = (a1 - a0) > Math.PI ? 1 : 0;
    function p(r, a) { return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1); }
    if (r0 <= 0.5) return 'M' + cx + ',' + cy + ' L' + p(r1, a0) + ' A' + r1 + ',' + r1 + ' 0 ' + la + ' 1 ' + p(r1, a1) + ' Z';
    return 'M' + p(r1, a0) + ' A' + r1 + ',' + r1 + ' 0 ' + la + ' 1 ' + p(r1, a1) + ' L' + p(r0, a1) + ' A' + r0 + ',' + r0 + ' 0 ' + la + ' 0 ' + p(r0, a0) + ' Z';
  }
  function parseSector(d) {
    var m = /M([\d.e-]+),([\d.e-]+) A([\d.e-]+),[\d.e-]+ 0 \d 1 ([\d.e-]+),([\d.e-]+) L([\d.e-]+),([\d.e-]+) A([\d.e-]+),/.exec(d || '');
    if (!m) return null;
    return { x0: +m[1], y0: +m[2], r1: +m[3], x1: +m[4], y1: +m[5], r0: +m[8] };
  }
  var anims = [];
  LifeFX.efecto('barras-radiales', { titulo: 'Barras radiales', para: ['radial'], costo: 'bajo', descripcion: 'Los arcos crecen por turnos, de mayor a menor, y el más largo deja una estela.', aplicar: function (c) {
    var u = c.u, svg = c.svg;
    if (svg.__fxBarrasRadiales) return; svg.__fxBarrasRadiales = 1;
    if (c.FX.reducido) return;
    var ctr = u.center(c.marks, svg), cx = ctr[0], cy = ctr[1], arcos = [];
    c.marks.forEach(function (m) {
      var p = parseSector(m.getAttribute('d')); if (!p) return;
      var a0 = Math.atan2(p.y0 - cy, p.x0 - cx), a1 = Math.atan2(p.y1 - cy, p.x1 - cx);
      if (a1 <= a0) a1 += Math.PI * 2;
      arcos.push({ m: m, d0: m.getAttribute('d'), cx: cx, cy: cy, r0: p.r0, r1: p.r1, a0: a0, a1: a1, tam: p.r1 - p.r0 });
      m.setAttribute('d', '');
    });
    if (!arcos.length) return;
    arcos.sort(function (a, b) { return b.tam - a.tam; });
    arcos.forEach(function (a, i) { a.delay = i * 0.07; a.dur = 0.8; });
    var mayor = arcos[0], estela = null;
    if (mayor && mayor.m.parentNode) {
      estela = u.mk('path', { d: mayor.d0, fill: mayor.m.getAttribute('fill') || '#0f7f86', opacity: 0.18 });
      mayor.m.parentNode.insertBefore(estela, mayor.m);
    }
    anims.push({ svg: svg, u: u, arcos: arcos, t: 0 });
  } });
  function final(a) { a.arcos.forEach(function (g) { g.m.setAttribute('d', g.d0); }); }
  LifeFX.tick(function (dt) {
    for (var i = anims.length - 1; i >= 0; i--) {
      var a = anims[i];
      if (!a.svg.isConnected) { anims.splice(i, 1); continue; }
      if (!a.u.vis(a.svg)) continue;
      a.t += dt;
      var todo = false;
      a.arcos.forEach(function (g) {
        var q = Math.max(0, Math.min(1, (a.t - g.delay) / g.dur));
        var r1 = g.r0 + (g.r1 - g.r0) * easeOutCubic(q);
        g.m.setAttribute('d', sector(g.cx, g.cy, g.r0, r1, g.a0, g.a1));
        if (q < 1) todo = true;
      });
      if (!todo) { final(a); anims.splice(i, 1); }
    }
  });
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    var alReducir = function () { if (!mq.matches) return; anims.forEach(function (a) { final(a); }); anims.length = 0; };
    if (mq.addEventListener) mq.addEventListener('change', alReducir); else if (mq.addListener) mq.addListener(alReducir);
  }
})();

// ---- efectos/beeswarm.js ----
// NUEVO · Beeswarm (enjambre): los puntos caen y se acomodan en el enjambre
// en oleada; los peores llevan un anillo rojo que late.
// Tipo 'beeswarm' (NUEVO): el clasificador NO lo detecta, así que solo se activa
// con data-fx explícito: data-fx="beeswarm:beeswarm". El DRAW de la galería dibuja
// cada punto como <g transform="translate(x,y)" data-bee="punto"> con un <g>
// interior para la caída (la animación CSS no debe tocar el <g> posicionado,
// porque taparía su transform) y marca los peores con data-bee="peor".
// Alias en distribución: 'enjambre' (mismo tipo, otro nombre; el merge unifica).
LifeFX.efecto('beeswarm', { titulo: 'Beeswarm (enjambre)', para: ['beeswarm'], costo: 'medio', descripcion: 'Los puntos caen y se acomodan en el enjambre; los peores llevan anillo rojo que late.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxBeeswarm) return; svg.__fxBeeswarm = 1;
  var puntos = [].slice.call(svg.querySelectorAll('[data-bee="punto"]'));
  if (!puntos.length) return;
  puntos.sort(function (a, b) { var ma = /translate\(([\d.]+)/.exec(a.getAttribute('transform') || ''); var mb = /translate\(([\d.]+)/.exec(b.getAttribute('transform') || ''); return (+(ma && ma[1]) || 0) - (+(mb && mb[1]) || 0); });
  puntos.forEach(function (g, i) {
    var dentro = g.firstChild;
    if (dentro) {
      dentro.style.transformBox = 'fill-box'; dentro.style.transformOrigin = 'center';
      dentro.style.animation = 'lifeBeeCae .6s cubic-bezier(.2,.7,.3,1) ' + (i * 0.02).toFixed(2) + 's both';
    }
  });
  [].forEach.call(svg.querySelectorAll('[data-bee="peor"]'), function (r) {
    r.style.transformBox = 'fill-box'; r.style.transformOrigin = 'center';
    r.style.animation = 'lifeBeePeor 1.6s ease-in-out infinite';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeBeeCae{from{opacity:0;transform:translateY(-60px)}to{opacity:1;transform:translateY(0)}}@keyframes lifeBeePeor{0%,100%{opacity:1}50%{opacity:.35}}'; document.head.appendChild(s); })();

// ---- efectos/boxplot.js ----
// NUEVO · Caja y bigotes: la línea de la mediana late suave; los valores atípicos parpadean.
// Tipo 'boxplot': el clasificador de nucleo-lifefx.js NO detecta este tipo (lo vería como treemap),
// así que solo se activa con data-fx explícito: data-fx="boxplot:caja-pulso".
// El DRAW de la galería marca la mediana con data-box="mediana" y los atípicos con
// data-box="atipico"; una caja real debe marcarlos igual para que el efecto los encuentre.
LifeFX.efecto('caja-pulso', { titulo: 'Mediana que late', para: ['boxplot'], costo: 'muy bajo', descripcion: 'La línea de la mediana late suave; los valores atípicos parpadean.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxCaja) return; svg.__fxCaja = 1;
  [].forEach.call(svg.querySelectorAll('[data-box="mediana"]'), function (l, i) {
    l.style.transformBox = 'fill-box'; l.style.transformOrigin = 'center';
    l.style.animation = 'lifeCajaMediana 2s ease-in-out ' + (i * 0.25).toFixed(2) + 's infinite';
  });
  [].forEach.call(svg.querySelectorAll('[data-box="atipico"]'), function (p, i) {
    p.style.animation = 'lifeCajaAtipico 1.8s ease-in-out ' + (i * 0.4).toFixed(2) + 's infinite';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeCajaMediana{0%,100%{opacity:1;transform:scaleX(1)}50%{opacity:.45;transform:scaleX(1.12)}}@keyframes lifeCajaAtipico{0%,70%,100%{opacity:1}80%{opacity:.15}90%{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/brillo-barrido.js ----
// Destello diagonal que barre toda la gráfica cada 8 segundos: la banda de
// luz cruza en diagonal (~25°) en vez de lado a lado.
LifeFX.efecto('brillo-barrido', { titulo: 'Barrido de brillo', para: ['barras-h', 'barras-v', 'treemap'], costo: 'muy bajo', descripcion: 'Un brillo cruza la gráfica en diagonal cada 8 segundos.', aplicar: function (c) {
  var u = c.u, w = u.num(c.svg, 'width'), h = u.num(c.svg, 'height'), id = u.id('sh'), g = u.mk('linearGradient', { id: id, x1: 0, x2: 1, y1: 0, y2: 0 });
  [['0', 0], ['0.5', 0.6], ['1', 0]].forEach(function (s) { g.appendChild(u.mk('stop', { offset: s[0], 'stop-color': '#fff', 'stop-opacity': s[1] })); }); u.defs(c.svg).appendChild(g);
  var cp = u.id('cp'), clip = u.mk('clipPath', { id: cp }); c.marks.forEach(function (m) { clip.appendChild(m.cloneNode(false)); }); u.defs(c.svg).appendChild(clip);
  var grp = u.mk('g', { 'clip-path': 'url(#' + cp + ')' }), r = u.mk('rect', { x: -w * 0.3, y: -h * 0.3, width: w * 0.22, height: h * 1.6, fill: 'url(#' + id + ')', transform: 'rotate(25 ' + (w / 2) + ' ' + (h / 2) + ')' });
  r.appendChild(u.mk('animate', { attributeName: 'x', values: [-w * 0.3, -w * 0.3, w * 1.05].join(';'), keyTimes: '0;0.7;1', dur: '8s', repeatCount: 'indefinite' }));
  grp.appendChild(r); u.layer(c.svg).appendChild(grp);
} });

// ---- efectos/brillo-numero.js ----
// NUEVO · Brillo de número: un baño de luz radial aparece y se desvanece sobre
// la cifra, en su sitio (sin viajar por el número); en los números en rojo es más frecuente.
// El resplandor es un pseudo-elemento radial sobre el número, sin tocar su texto ni su layout.
// Activar con LifeFX.config({ mapa: { cifras: 'brillo-numero' } }) o por elemento con data-fx-num="brillo-numero".
LifeFX.esRojoCifra = LifeFX.esRojoCifra || function (el) {
  if (!el) return false;
  if (el.getAttribute && el.getAttribute('data-rojo') === '1') return true;
  var cls = (el.getAttribute && el.getAttribute('class')) || '';
  if (/(rojo|neg|mal|danger)/i.test(cls)) return true;
  try { var c = window.getComputedStyle(el).color.match(/\d+(\.\d+)?/g); if (c && +c[0] > 150 && +c[1] < 110 && +c[2] < 110) return true; } catch (e) { /* sin color computable */ }
  return false;
};
LifeFX.brilloNum = function (el) {
  if (!el || el.__fxBrilloNum || (window.LifeFX && LifeFX.reducido)) return;
  if (!/\d/.test(el.textContent || '')) return;
  el.__fxBrilloNum = 1;
  if (window.getComputedStyle(el).display === 'inline') el.style.display = 'inline-block'; // el ::after necesita caja; a bloque no se le toca el layout
  el.style.position = 'relative';
  el.style.overflow = 'hidden';
  el.style.setProperty('--lbDur', LifeFX.esRojoCifra(el) ? '1.6s' : '4.5s'); // en rojo el baño de luz es más frecuente
  el.classList.add('lifeBrilloNum');
};
LifeFX.efecto('brillo-numero', { titulo: 'Brillo de número', para: ['cifras'], costo: 'muy bajo', descripcion: 'Un baño de luz radial aparece y se desvanece sobre la cifra, en su sitio; en los números en rojo es más frecuente.', aplicar: function (c) {
  var root = (c && c.svg && c.svg.closest) ? (c.svg.closest('.panel') || document) : document;
  [].forEach.call(root.querySelectorAll('.kpi .v, .scv, .gv .v, .big, .kv'), function (el) { LifeFX.brilloNum(el); });
} });
(function () { var s = document.createElement('style'); s.textContent = '.lifeBrilloNum::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(255,255,255,.95),rgba(255,255,255,0) 70%);opacity:0;animation:lifeBrilloNum var(--lbDur,4.5s) ease-in-out infinite;pointer-events:none}@keyframes lifeBrilloNum{0%,100%{opacity:0}50%{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/bullet.js ----
// NUEVO · Bala (KPI vs. meta): la barra se llena hasta el valor; la marca de meta destella en verde si se cruza, en rojo si no.
// Tipo 'bullet': el clasificador de nucleo-lifefx.js NO detecta este tipo (lo vería como barras-h),
// así que solo se activa con data-fx explícito: data-fx="bullet:bala-meta".
// El DRAW de la galería marca las formas con data-bullet="banda|valor|meta" y pone el valor y la
// meta en el svg (data-valor / data-meta); una bala real debe marcarlas igual.
LifeFX.efecto('bala-meta', { titulo: 'Bala contra la meta', para: ['bullet'], costo: 'muy bajo', descripcion: 'La barra se llena hasta el valor; la marca de meta destella en verde si se cruza, en rojo si no.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxBala) return; svg.__fxBala = 1;
  var valor = svg.querySelector('[data-bullet="valor"]');
  if (valor) { valor.style.transformBox = 'fill-box'; valor.style.transformOrigin = 'left center'; valor.style.animation = 'lifeBalaLlena 3s ease-out infinite'; }
  var meta = svg.querySelector('[data-bullet="meta"]');
  if (meta) {
    var v = parseFloat(svg.getAttribute('data-valor')), m = parseFloat(svg.getAttribute('data-meta'));
    var cruza = isFinite(v) && isFinite(m) && v >= m;
    meta.setAttribute('stroke', cruza ? '#1baf7a' : '#e34948'); // verde si se cruza, rojo si no
    meta.style.animation = 'lifeBalaMeta 1.6s ease-in-out infinite';
  }
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeBalaLlena{0%{transform:scaleX(0)}45%,100%{transform:scaleX(1)}}@keyframes lifeBalaMeta{0%,100%{opacity:1}50%{opacity:.3}}'; document.head.appendChild(s); })();

// ---- efectos/bump-chart.js ----
// NEGOCIO · Bump chart de ranking: las líneas se dibujan de izquierda a derecha; al pasar
// el cursor sobre una serie se aíslan las demás.
// Tipo 'bump': el clasificador de nucleo-lifefx.js NO lo detecta (lo vería como lineas),
// así que solo se activa con data-fx explícito: data-fx="bump:bump-chart".
// OJO: el slug NO es 'bump-ranking': ese es el efecto del tema líneas; este es 'bump-chart'.
// El DRAW de la galería marca cada línea con data-bump="linea" y cada punto con
// data-bump="punto", ambos con data-serie="0..n".
LifeFX.efecto('bump-chart', { titulo: 'Bump chart de ranking', para: ['bump'], costo: 'bajo', descripcion: 'Las líneas se dibujan de izquierda a derecha; al pasar el cursor sobre una serie se aíslan las demás.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxBump) return; svg.__fxBump = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var lineas = svg.querySelectorAll('[data-bump="linea"]');
  if (!lineas.length) lineas = svg.querySelectorAll('path.hit');
  [].forEach.call(lineas, function (p, i) {
    var L = 0; try { L = p.getTotalLength(); } catch (e) { L = 0; }
    if (L > 0) {
      p.style.setProperty('--fxlen', L.toFixed(1));
      p.style.strokeDasharray = L.toFixed(1);
      p.style.animation = 'lifeBumpDibuja 1.6s ease-out ' + (i * 0.15).toFixed(2) + 's forwards';
    }
  });
  [].forEach.call(svg.querySelectorAll('[data-bump="punto"]'), function (pt, i) {
    pt.style.animation = 'lifeBumpPunto .4s ease-out ' + (0.4 + i * 0.06).toFixed(2) + 's both';
  });
  svg.addEventListener('mouseover', function (e) {
    var s = e.target.getAttribute && e.target.getAttribute('data-serie');
    if (s == null) return;
    [].forEach.call(svg.querySelectorAll('[data-serie]'), function (el) { el.style.opacity = el.getAttribute('data-serie') === s ? '1' : '0.15'; });
  });
  svg.addEventListener('mouseout', function () {
    [].forEach.call(svg.querySelectorAll('[data-serie]'), function (el) { el.style.opacity = ''; });
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeBumpDibuja{to{stroke-dashoffset:0}}@keyframes lifeBumpPunto{from{opacity:0}to{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/bump-ranking-lineas.js ----
// Bump chart de ranking. SLUG CON SUFIJO: 'bump-ranking' ya lo usa el tema negocio
// (build-negocio/bump-chart.html, tipo 'bump'); este efecto es el de líneas y áreas.
// Las líneas se dibujan periodo a periodo; la del líder queda gruesa y cada
// adelantamiento destella. El DRAW marca las líneas con data-bump="linea", los
// puntos con data-bump="punto" y los cruces con data-bump="cruce".
LifeFX.efecto('bump-ranking-lineas', { titulo: 'Bump chart de ranking', para: ['bump-ranking'], costo: 'bajo', descripcion: 'Las líneas se dibujan periodo a periodo; la del líder queda gruesa y cada adelantamiento destella.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxBumpRanking) return; svg.__fxBumpRanking = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var lineas = svg.querySelectorAll('[data-bump="linea"]');
  if (!lineas.length) lineas = c.marks;
  [].forEach.call(lineas, function (p, i) {
    p.setAttribute('pathLength', '100');
    p.style.strokeDasharray = '100'; p.style.strokeDashoffset = '100';
    p.style.animation = 'lifeBumpTrazo 1s ease-out ' + (i * 0.12).toFixed(2) + 's forwards';
  });
  [].forEach.call(svg.querySelectorAll('[data-bump="punto"]'), function (p, i) {
    p.style.opacity = '0';
    p.style.animation = 'lifeBumpPunto .35s ease-out ' + (0.5 + i * 0.08).toFixed(2) + 's forwards';
  });
  [].forEach.call(svg.querySelectorAll('[data-bump="cruce"]'), function (p, i) {
    p.style.animation = 'lifeBumpDestello 1s ease-out ' + (0.9 + i * 0.15).toFixed(2) + 's both';
  });
  var lider = svg.querySelector('[data-bump="lider"]');
  if (lider) lider.style.animation = 'lifeBumpTrazo 1s ease-out forwards, lifeBumpLider 2.4s ease-in-out 1.2s infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeBumpTrazo{to{stroke-dashoffset:0}}@keyframes lifeBumpPunto{to{opacity:1}}@keyframes lifeBumpDestello{0%{opacity:0;transform:scale(.4)}35%{opacity:1;transform:scale(1.25)}100%{opacity:0;transform:scale(1.6)}}@keyframes lifeBumpLider{0%,100%{opacity:1}50%{opacity:.75}}'; document.head.appendChild(s); })();

// ---- efectos/burbujas-barra.js ----
// Burbujas que suben dentro de cada barra vertical (efervescencia). Tasa ∝ altura de la barra.
LifeFX.efecto('burbujas-barra', { titulo: 'Efervescencia', para: ['barras-v'], costo: 'medio', descripcion: 'Burbujas suben dentro de cada barra; las altas burbujean más.', aplicar: function (c) {
  c.marks.forEach(function (m, i) { var em = c.u.emisor(c.svg, m, 'rise', { col: '#ffffff' }); if (em) em.rate = 0.4 + 9 * c.shares[i]; });
} });

// ---- efectos/burbujas-mundial.js ----
// NUEVO · Mapa de burbujas mundial: las burbujas crecen desde cero, las
// grandes primero; las de nivel bajo parpadean (como en la demo). El DRAW
// marca cada burbuja con data-mapa="burbuja", data-v y data-nivel.
LifeFX.efecto('burbujas-mundial', { titulo: 'Burbujas mundiales', para: ['burbujas-mundial'], costo: 'bajo', descripcion: 'Las burbujas crecen en orden, las grandes primero; las de nivel bajo parpadean.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxBurbujasMundial) return; svg.__fxBurbujasMundial = 1;
  var burbujas = [].slice.call(svg.querySelectorAll('[data-mapa="burbuja"]'));
  if (!burbujas.length) return;
  burbujas.sort(function (a, b) { return (+b.getAttribute('data-v') || 0) - (+a.getAttribute('data-v') || 0); });
  burbujas.forEach(function (b, i) {
    b.style.transformBox = 'fill-box'; b.style.transformOrigin = 'center';
    var anim = 'lifeBurbujasMundialIn .7s cubic-bezier(.34,1.56,.64,1) ' + (i * 0.1).toFixed(2) + 's both';
    if (b.getAttribute('data-nivel') === 'bajo') anim += ', lifeBurbujasMundialParpadeo 2.4s ease-in-out 1s infinite';
    b.style.animation = anim;
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeBurbujasMundialIn{from{transform:scale(0)}to{transform:scale(1)}}@keyframes lifeBurbujasMundialParpadeo{0%,100%{opacity:.85}50%{opacity:.35}}'; document.head.appendChild(s); })();

// ---- efectos/burbujas-tiempo.js ----
// NUEVO · Burbujas en el tiempo (Gapminder): cada burbuja desliza en una órbita
// lenta y su radio respira (el tamaño es las atendidas, que cambian mes a mes).
// Tipo 'burbujas': el DRAW de la galería marca cada burbuja con class 'hit'.
// Se diferencia de 'nube-dispersion' (deriva de puntos) y de 'flota-burbuja'
// (flotación vertical): aquí la burbuja recorre el plano y cambia de tamaño.
// Como nube-dispersion, sustituye la animación de entrada ('anPop ... both'
// dejaría un scale(1) final que taparía el translate) y el tick mueve la burbuja.
(function () {
  var enjambres = [];
  LifeFX.efecto('burbujas-tiempo', { titulo: 'Burbujas en el tiempo', para: ['burbujas'], costo: 'medio', descripcion: 'Cada burbuja desliza por el plano y su radio respira, como mes a mes en el tiempo.', aplicar: function (c) {
    var u = c.u, svg = c.svg;
    if (svg.__fxBurbujasTiempo) return; svg.__fxBurbujasTiempo = 1;
    var burbujas = [];
    c.marks.forEach(function (m) {
      var r = u.num(m, 'r') || 10;
      m.style.animation = 'none';
      burbujas.push({ m: m, r: r, cx: u.num(m, 'cx'), cy: u.num(m, 'cy'), amp: 2 + r * 0.45, wx: 0.25 + Math.random() * 0.35, wy: 0.2 + Math.random() * 0.3, px: Math.random() * 6.28, py: Math.random() * 6.28, wr: 0.3 + Math.random() * 0.4, pr: Math.random() * 6.28 });
    });
    if (burbujas.length) enjambres.push({ svg: svg, burbujas: burbujas, t: Math.random() * 10, u: u });
  } });
  LifeFX.tick(function (dt) {
    for (var i = enjambres.length - 1; i >= 0; i--) {
      var q = enjambres[i]; if (!q.burbujas[0].m.isConnected) { enjambres.splice(i, 1); continue; } if (!q.u.vis(q.svg)) continue;
      q.t += dt;
      q.burbujas.forEach(function (b) {
        b.m.style.transform = 'translate(' + (b.amp * Math.sin(q.t * b.wx + b.px)).toFixed(2) + 'px,' + (b.amp * Math.cos(q.t * b.wy + b.py)).toFixed(2) + 'px)';
        b.m.setAttribute('r', (b.r * (1 + 0.12 * Math.sin(q.t * b.wr + b.pr))).toFixed(1));
      });
    }
  });
})();

// ---- efectos/caida-gravedad.js ----
// Efecto caida-gravedad — extraído verbatim de build-movimiento/caida-gravedad.html
// (tema EFECTOS DE MOVIMIENTO, ronda 1, galería LifeFX). El bloque siguiente
// es el código entre los marcadores EFECTO / FIN EFECTO, sin cambios.
// Caída con gravedad: cada marca cae desde arriba con aceleración y aterriza
// con 2–3 rebotes cada vez más bajos. El rebote es mayor cuanto mayor es el
// peso (share) de la marca. Equivalente a `bounce.out`.
LifeFX.efecto('caida-gravedad', { titulo: 'Caída con gravedad', para: ['barras-v', 'cifras', 'tarjetas'], costo: 'bajo', descripcion: 'Los elementos caen desde arriba con aceleración y aterrizan con 2–3 rebotes cada vez más bajos, como una pelota; la barra pesada rebota más fuerte.', aplicar: function (c) {
  c.marks.forEach(function (m, i) {
    var peso = (c.shares[i] || 0) * 1.6; // 0–~1.6: el rebote crece con el peso
    var rebote = Math.round(22 + peso * 22);
    m.style.transformBox = 'fill-box'; m.style.transformOrigin = 'center bottom';
    m.style.setProperty('--fxReb', rebote + 'px');
    m.style.animation = 'fxCaida .9s cubic-bezier(.3,.7,.4,1) ' + (i * 0.09).toFixed(2) + 's both';
  });
} });

// CSS del efecto (keyframes / clases que usa aplicar), inyectado en el head
// con el mismo patrón de efectos/area-apilada.js.
(function () { var s = document.createElement('style'); s.textContent = '@keyframes fxCaida{0%{transform:translateY(-250px)}52%{transform:translateY(0)}66%{transform:translateY(calc(var(--fxReb,30px)*-1))}78%{transform:translateY(0)}87%{transform:translateY(calc(var(--fxReb,30px)*-.4))}94%{transform:translateY(0)}97%{transform:translateY(calc(var(--fxReb,30px)*-.15))}100%{transform:translateY(0)}}'; document.head.appendChild(s); })();

// ---- efectos/caja-muesca.js ----
// Caja con muesca: las cajas crecen desde la mediana y la banda de la muesca late; los atípicos aparecen al final.
// Tipo 'boxplot' (EXISTE: reutiliza el DRAW de la galería, sin DRAW nuevo). El clasificador
// NO detecta este tipo (lo vería como 'cascada'), así que solo se activa con data-fx
// explícito: data-fx="boxplot:caja-muesca". El DRAW marca las cajas con data-box="caja",
// las medianas con data-box="mediana" y los atípicos con data-box="atipico". La banda
// que late representa el intervalo de confianza de la muesca (mediana ± 1,58·IQR/√n);
// en la muestra de la galería la caja es un rectángulo sin muesca dibujada, así que la
// banda se dibuja como rectángulo centrado en la mediana. Distinto de 'caja-pulso',
// que solo late la mediana y parpadea los atípicos.
LifeFX.efecto('caja-muesca', { titulo: 'Caja con muesca', para: ['boxplot'], costo: 'bajo', descripcion: 'Las cajas crecen desde la mediana y la banda de la muesca late; los atípicos aparecen al final.', aplicar: function (c) {
  var svg = c.svg, u = c.u;
  if (svg.__fxCajaMuesca) return; svg.__fxCajaMuesca = 1;
  var cajas = [].slice.call(svg.querySelectorAll('[data-box="caja"]'));
  var meds = [].slice.call(svg.querySelectorAll('[data-box="mediana"]'));
  cajas.forEach(function (r, i) {
    var med = meds[i], my = null, cx = u.num(r, 'x') + u.num(r, 'width') / 2;
    if (med) my = u.num(med, 'y1');
    if (my == null || !my) { try { var b = r.getBBox(); my = b.y + b.height / 2; } catch (e) { my = 0; } }
    r.style.transformBox = 'view-box'; r.style.transformOrigin = cx.toFixed(1) + 'px ' + my.toFixed(1) + 'px';
    r.style.animation = 'lifeMuescaCaja 1s cubic-bezier(.22,1,.36,1) ' + (i * 0.12).toFixed(2) + 's both';
    var band = u.mk('rect', { x: u.num(r, 'x'), y: my - 6, width: u.num(r, 'width'), height: 12, fill: r.getAttribute('fill') || '#2a78d6', 'fill-opacity': 0.35, rx: 2, 'pointer-events': 'none' });
    band.style.animation = 'lifeMuescaBanda 2.2s ease-in-out ' + (1.1 + i * 0.25).toFixed(2) + 's infinite';
    svg.appendChild(band);
  });
  meds.forEach(function (m, i) {
    m.style.animation = 'lifeMuescaMediana .5s ease-out ' + (0.9 + i * 0.12).toFixed(2) + 's both, lifeMuescaMedianaPulso 2s ease-in-out 1.6s infinite';
  });
  [].forEach.call(svg.querySelectorAll('[data-box="atipico"]'), function (p, i) {
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
    p.style.animation = 'lifeMuescaAtipico .5s ease-out ' + (1.4 + i * 0.2).toFixed(2) + 's both';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeMuescaCaja{from{opacity:0;transform:scaleY(.02)}to{opacity:1;transform:scaleY(1)}}@keyframes lifeMuescaBanda{0%,100%{opacity:.55}50%{opacity:1}}@keyframes lifeMuescaMediana{from{opacity:0}to{opacity:1}}@keyframes lifeMuescaMedianaPulso{0%,100%{opacity:1}50%{opacity:.45}}@keyframes lifeMuescaAtipico{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:scale(1)}}'; document.head.appendChild(s); })();

// ---- efectos/calendario-cascada.js ----
// NUEVO · Calendario heatmap: las celdas se encienden en cascada, semana a semana, de enero a diciembre; la celda de hoy late.
// Tipo 'calendario': el clasificador de nucleo-lifefx.js NO detecta este tipo (lo vería como calor),
// así que solo se activa con data-fx explícito: data-fx="calendario:calendario-cascada".
// El DRAW de la galería marca cada celda con data-dia="celda|hoy|peor"; un calendario real
// debe marcarlas igual para que el efecto las encuentre. Reutiliza el DRAW 'calendario' existente.
LifeFX.efecto('calendario-cascada', { titulo: 'Cascada de calendario', para: ['calendario'], costo: 'bajo', descripcion: 'Las celdas se encienden en cascada semana a semana; la celda de hoy late.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxCalCascada) return; svg.__fxCalCascada = 1;
  var celdas = [].slice.call(svg.querySelectorAll('[data-dia]'));
  celdas.sort(function (a, b) { var dx = (+a.getAttribute('x')) - (+b.getAttribute('x')); return dx || ((+a.getAttribute('y')) - (+b.getAttribute('y'))); });
  celdas.forEach(function (r, i) {
    r.style.animation = 'lifeCalEntra .45s ease ' + (i * 0.018).toFixed(3) + 's both';
  });
  var hoy = svg.querySelector('[data-dia="hoy"]');
  if (hoy) {
    hoy.style.transformBox = 'fill-box'; hoy.style.transformOrigin = 'center';
    hoy.style.animation = 'lifeCalEntra .45s ease both, lifeCalHoy 2s ease-in-out .6s infinite';
  }
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeCalEntra{from{opacity:0}to{opacity:1}}@keyframes lifeCalHoy{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}'; document.head.appendChild(s); })();

// ---- efectos/calendario.js ----
// NUEVO · Calendario de calor: la celda de hoy late; el peor día destella en ámbar.
// Tipo 'calendario': el clasificador de nucleo-lifefx.js NO detecta este tipo (lo vería como calor),
// así que solo se activa con data-fx explícito: data-fx="calendario:dia-pulso".
// El DRAW de la galería marca la celda de hoy con data-dia="hoy" y la peor con data-dia="peor";
// un calendario real debe marcarlas igual para que el efecto las encuentre.
LifeFX.efecto('dia-pulso', { titulo: 'Día que late', para: ['calendario'], costo: 'muy bajo', descripcion: 'La celda de hoy late; el peor día destella en ámbar.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxDia) return; svg.__fxDia = 1;
  var hoy = svg.querySelector('[data-dia="hoy"]');
  if (hoy) { hoy.style.transformBox = 'fill-box'; hoy.style.transformOrigin = 'center'; hoy.style.animation = 'lifeDiaHoy 2s ease-in-out infinite'; }
  var peor = svg.querySelector('[data-dia="peor"]');
  if (peor) peor.style.animation = 'lifeDiaPeor 2.4s ease-in-out infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeDiaHoy{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}@keyframes lifeDiaPeor{0%,100%{filter:brightness(1)}50%{filter:brightness(1.6) saturate(1.2)}}'; document.head.appendChild(s); })();

// ---- efectos/calor-mundial.js ----
// NUEVO · Mapa de calor mundial: las manchas respiran (opacidad) y la zona
// más caliente lleva anillo de pulso. El DRAW marca cada mancha con
// data-mapa="mancha" y data-calor (0..1); la demo completa usa KDE en canvas.
LifeFX.efecto('calor-mundial', { titulo: 'Calor mundial', para: ['calor-mundial'], costo: 'bajo', descripcion: 'Las manchas de calor respiran y las zonas calientes pulsan.', aplicar: function (c) {
  var svg = c.svg, u = c.u;
  if (svg.__fxCalorMundial) return; svg.__fxCalorMundial = 1;
  var manchas = [].slice.call(svg.querySelectorAll('[data-mapa="mancha"]'));
  if (!manchas.length) return;
  manchas.forEach(function (m, i) {
    var t = parseFloat(m.getAttribute('data-calor') || '0.5') || 0.5;
    m.style.animation = 'lifeCalorMundial ' + (2.6 + 1.4 * (1 - t)).toFixed(2) + 's ease-in-out ' + (i * 0.3).toFixed(2) + 's infinite';
  });
  var top = manchas.slice().sort(function (a, b) { return parseFloat(b.getAttribute('data-calor') || 0) - parseFloat(a.getAttribute('data-calor') || 0); })[0];
  if (top) {
    var cx = u.num(top, 'cx'), cy = u.num(top, 'cy');
    u.layer(svg).appendChild(u.mk('circle', { cx: cx, cy: cy, r: 12, fill: 'none', stroke: '#dc2f24', 'stroke-width': 2, class: 'lifePulse' }));
  }
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeCalorMundial{0%,100%{opacity:.55}50%{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/calor-onda.js ----
// NUEVO · Mapa de calor: una onda diagonal recorre las celdas; brillan más las celdas de mayor intensidad.
LifeFX.efecto('calor-onda', { titulo: 'Onda de calor', para: ['calor'], costo: 'muy bajo', descripcion: 'Onda diagonal de brillo; las celdas más intensas brillan más.', aplicar: function (c) {
  var u = c.u, mx = 0, wmax = Math.max.apply(null, c.ws.concat([1e-6]));
  c.marks.forEach(function (r) { mx = Math.max(mx, u.num(r, 'x') + u.num(r, 'y')); });
  c.marks.forEach(function (r, i) {
    r.style.setProperty('--fxg', (1.08 + 0.5 * c.ws[i] / wmax).toFixed(2));
    r.style.animation = 'lifeHeat 5s ease-in-out ' + (((u.num(r, 'x') + u.num(r, 'y')) / (mx || 1)) * 1.8).toFixed(2) + 's infinite';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeHeat{0%,78%,100%{filter:none}88%{filter:brightness(var(--fxg,1.2)) saturate(1.25)}}'; document.head.appendChild(s); })();

// ---- efectos/carrera-barras.js ----
// Efecto carrera-barras — extraído verbatim de build-movimiento/carrera-barras.html
// (tema EFECTOS DE MOVIMIENTO, ronda 1, galería LifeFX). El bloque siguiente
// es el código entre los marcadores EFECTO / FIN EFECTO, sin cambios.
// Carrera de barras: entre dos periodos, cada barra interpola su valor y su
// puesto; el reordenamiento se ve como un deslizamiento en el momento del
// adelantamiento. Método Bostock: keyframes interpolados entre periodos.
LifeFX.efecto('carrera-barras', { titulo: 'Carrera de barras', para: ['barras-h'], costo: 'medio', descripcion: 'Las barras corren: cada periodo crecen, se adelantan y se reordenan con un deslizamiento corto en el momento del adelantamiento; el valor va al final de cada barra y el periodo avanza como un reloj.', aplicar: function (c) {
  var D = 800, u = c.u;
  // c.carrera: { periodos: [[{nombre, valor, color}]...], fila: fn(nombre)->{g, rect, txt}, altoFila, anchoMax, onPeriodo(i) }
  var k = c.carrera, per = k.periodos, idx = 0, t0 = null, jugando = false, raf = null;
  function dibuja(vals) {
    var orden = vals.slice().sort(function (a, b) { return b.valor - a.valor; });
    var max = Math.max.apply(null, vals.map(function (v) { return v.valor; })) || 1;
    orden.forEach(function (v, r) {
      var f = k.fila(v.nombre);
      f.g.setAttribute('transform', 'translate(0,' + (r * k.altoFila) + ')');
      f.rect.setAttribute('width', Math.max(2, v.valor / max * k.anchoMax));
      f.txt.setAttribute('x', Math.max(2, v.valor / max * k.anchoMax) + 8);
      f.txt.textContent = v.nombre + ' · ' + Math.round(v.valor);
    });
  }
  function paso(a, b, t) {
    var mezcla = a.map(function (v, i) {
      return { nombre: v.nombre, valor: v.valor + (b[i].valor - v.valor) * t, color: v.color };
    });
    dibuja(mezcla);
  }
  function tick(now) {
    if (!jugando) return;
    if (t0 == null) t0 = now;
    var p = Math.min(1, (now - t0) / D), e = p; // lineal: la carrera no frena
    paso(per[idx], per[Math.min(idx + 1, per.length - 1)], e);
    if (p >= 1) {
      idx++;
      if (idx >= per.length - 1) { jugando = false; if (k.onFin) k.onFin(); return; }
      t0 = null;
      if (k.onPeriodo) k.onPeriodo(idx + 1);
    }
    raf = requestAnimationFrame(tick);
  }
  dibuja(per[0]);
  return {
    play: function () { if (jugando || idx >= per.length - 1) return; jugando = true; t0 = null; raf = requestAnimationFrame(tick); },
    pausa: function () { jugando = false; if (raf) cancelAnimationFrame(raf); },
    reinicia: function () { jugando = false; if (raf) cancelAnimationFrame(raf); idx = 0; dibuja(per[0]); if (k.onPeriodo) k.onPeriodo(1); }
  };
} });

// ---- efectos/carrera-ranking.js ----
// Carrera de ranking: las barras horizontales intercambian sus valores periodo
// a periodo y se reordenan (como el demo: crecen, se adelantan y cambian de
// lugar; la escala se reajusta al líder). Los valores se leen de las etiquetas
// de la muestra; el ticker marca el periodo (Mes 1–3, en ciclos).
// Slug 'carrera-ranking': 'carrera-barras' ya lo usa el tema movimiento.
(function () {
  var carreras = [];
  function smooth(x) { return x * x * (3 - 2 * x); }
  function fmt(v) { return v.toFixed(1).replace('.', ',') + ' %'; }
  LifeFX.efecto('carrera-ranking', { titulo: 'Carrera de ranking', para: ['barras-h'], costo: 'medio', descripcion: 'Las barras intercambian sus valores periodo a periodo y se reordenan; la escala se reajusta al líder.', aplicar: function (c) {
    var svg = c.svg, u = c.u;
    if (svg.__fxCarreraRanking) return; svg.__fxCarreraRanking = 1;
    var marks = c.marks.slice().sort(function (a, b) { return u.num(a, 'y') - u.num(b, 'y'); });
    if (marks.length < 2) return;
    var texts = [].slice.call(svg.querySelectorAll('text'));
    var rows = marks.map(function (r) {
      var x = u.num(r, 'x'), y = u.num(r, 'y'), w = u.num(r, 'width'), h = u.num(r, 'height'), cy = y + h / 2, lab = null, val = null, v = w;
      texts.forEach(function (t) {
        var tx = u.num(t, 'x'), ty = u.num(t, 'y');
        if (Math.abs(ty - cy) > h / 2 + 1) return;
        if (tx < x && t.getAttribute('text-anchor') === 'end') lab = t;
        else if (tx > x) { val = t; var n = parseFloat((t.textContent || '').replace(',', '.')); if (isFinite(n)) v = n; }
      });
      return { r: r, lab: lab, val: val, x: x, y: y, w: w, h: h, v: v, pct: !!val, cur: v, curY: y,
        labY: lab ? u.num(lab, 'y') : 0, valY: val ? u.num(val, 'y') : 0 };
    });
    var W = rows.reduce(function (a, o) { return a + o.w / Math.max(1, o.v) * 100; }, 0) / rows.length;
    var y0 = rows[0].y, slotH = (rows[rows.length - 1].y - y0) / (rows.length - 1);
    var tick = u.mk('text', { x: (u.num(svg, 'width') || 300) - 8, y: 16, 'text-anchor': 'end', 'font-size': 13, 'font-weight': 700, fill: '#12355b' });
    tick.textContent = 'Mes 1'; u.layer(svg).appendChild(tick);
    carreras.push({ svg: svg, u: u, rows: rows, W: W, y0: y0, slotH: slotH, orig: rows.map(function (o) { return o.v; }), phase: 0, t: 0, mt: 0, morphing: false, from: null, to: null, fromY: null, toY: null, ticker: tick });
  } });
  LifeFX.tick(function (dt) {
    for (var i = carreras.length - 1; i >= 0; i--) {
      var q = carreras[i]; if (!q.rows[0].r.isConnected) { carreras.splice(i, 1); continue; } if (!q.u.vis(q.svg)) continue;
      q.t += dt;
      if (!q.morphing && q.t >= 2.6) {
        var n = q.rows.length, p = q.phase, np = (p + 1) % 3;
        q.from = q.rows.map(function (o) { return o.cur; });
        q.to = q.rows.map(function (o, k) { return q.orig[(k + np) % n]; });
        q.fromY = q.rows.map(function (o) { return o.curY; });
        var order = q.rows.map(function (o, k) { return k; }).sort(function (a, b) { return q.to[b] - q.to[a]; });
        q.toY = q.rows.map(function () { return 0; });
        order.forEach(function (k, rank) { q.toY[k] = q.y0 + rank * q.slotH; });
        q.morphing = true; q.mt = 0; q.t = 0; q.phase = np;
        q.ticker.textContent = 'Mes ' + (np + 1);
      }
      if (q.morphing) {
        q.mt += dt; var k = Math.min(1, q.mt / 2.0), e = smooth(k);
        q.rows.forEach(function (o, idx) {
          o.cur = q.from[idx] + (q.to[idx] - q.from[idx]) * e;
          o.curY = q.fromY[idx] + (q.toY[idx] - q.fromY[idx]) * e;
          var w = Math.max(2, o.cur / 100 * q.W), dy = o.curY - o.y;
          // Posición por atributo y (no por transform): la entrada global deja
          // una animación anGrowX con fill both en las barras y su transform
          // CSS taparía el translateY del atributo.
          o.r.setAttribute('width', w.toFixed(1));
          o.r.setAttribute('y', o.curY.toFixed(1));
          if (o.lab) o.lab.setAttribute('y', (o.labY + dy).toFixed(1));
          if (o.val) { o.val.setAttribute('y', (o.valY + dy).toFixed(1)); o.val.setAttribute('x', (o.x + w + 6).toFixed(1)); o.val.textContent = o.pct ? fmt(o.cur) : String(Math.round(o.cur)); }
        });
        if (k >= 1) q.morphing = false;
      }
    }
  });
})();

// ---- efectos/carta-control.js ----
// Carta de control: el trazo avanza punto a punto como un feed en vivo; el punto fuera de límite parpadea y la racha se subraya.
// Tipo 'carta-control': el clasificador NO detecta este tipo (lo vería como 'lineas'),
// así que solo se activa con data-fx explícito: data-fx="carta-control". El DRAW marca el
// trazo con data-control="trazo", los puntos con data-control="punto", la racha con
// data-control="racha" (subrayado data-control="racha-sub"), la alarma con
// data-control="alarma", la central con data-control="central" y los límites con
// data-control="limite". No confundir con el 'control-shewhart' de negocio (tipo 'control').
LifeFX.efecto('carta-control', { titulo: 'Carta en vivo', para: ['carta-control'], costo: 'bajo', descripcion: 'El trazo avanza punto a punto como un feed en vivo; el punto fuera de límite parpadea en rojo y la racha se subraya en ámbar.', aplicar: function (c) {
  var svg = c.svg, u = c.u;
  if (svg.__fxCarta) return; svg.__fxCarta = 1;
  [].forEach.call(svg.querySelectorAll('[data-control="central"], [data-control="limite"]'), function (l, i) {
    try {
      var len = l.getTotalLength(), orig = l.getAttribute('stroke-dasharray') || '';
      l.style.strokeDasharray = len.toFixed(1); l.style.strokeDashoffset = len.toFixed(1);
      l.style.animation = 'lifeCartaLinea .8s ease-out ' + (i * 0.1).toFixed(2) + 's both';
      setTimeout(function () { l.style.animation = 'none'; l.style.strokeDasharray = orig; l.style.strokeDashoffset = '0'; }, i * 100 + 900);
    } catch (e) { /* sin geometría, queda fija */ }
  });
  var trazo = svg.querySelector('[data-control="trazo"]');
  if (trazo) {
    try {
      var len = trazo.getTotalLength();
      trazo.style.strokeDasharray = len.toFixed(1); trazo.style.strokeDashoffset = len.toFixed(1);
      trazo.style.animation = 'lifeCartaTrazo 2.2s linear .9s both';
    } catch (e) { /* sin geometría, queda fijo */ }
  }
  var pts = svg.querySelectorAll('[data-control="punto"], [data-control="racha"], [data-control="alarma"]');
  [].forEach.call(pts, function (p, i) {
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
    p.style.animation = 'lifeCartaPunto .35s ease-out ' + (0.9 + i * 0.11).toFixed(2) + 's both';
  });
  var alarma = svg.querySelector('[data-control="alarma"]');
  if (alarma) {
    var ring = u.mk('circle', { cx: alarma.getAttribute('cx'), cy: alarma.getAttribute('cy'), r: 11, fill: 'none', stroke: '#e34948', 'stroke-width': 2, 'pointer-events': 'none' });
    ring.style.transformBox = 'fill-box'; ring.style.transformOrigin = 'center';
    ring.style.animation = 'lifeCartaAlarma 1s ease-in-out 3.4s infinite, lifeCartaPunto .35s ease-out 3.2s both';
    svg.appendChild(ring);
  }
  var sub = svg.querySelector('[data-control="racha-sub"]');
  if (sub) sub.style.animation = 'lifeCartaSub .6s ease-out 3.4s both';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeCartaLinea{to{stroke-dashoffset:0}}@keyframes lifeCartaTrazo{to{stroke-dashoffset:0}}@keyframes lifeCartaPunto{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:scale(1)}}@keyframes lifeCartaAlarma{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.25;transform:scale(1.15)}}@keyframes lifeCartaSub{from{opacity:0}to{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/cartograma-continuo.js ----
// NUEVO · Cartograma continuo: cada país respira entre su tamaño real y su
// tamaño deformado (data-k = escala según su valor, como la demo). El DRAW
// marca cada país con data-mapa="pais" y data-k.
LifeFX.efecto('cartograma-continuo', { titulo: 'Morph cartograma', para: ['cartograma-continuo'], costo: 'medio', descripcion: 'Cada país se infla o encoge según su valor, respirando alrededor de su tamaño real.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxCartoContinuo) return; svg.__fxCartoContinuo = 1;
  var paises = [].slice.call(svg.querySelectorAll('[data-mapa="pais"]'));
  if (!paises.length) return;
  paises.forEach(function (p, i) {
    var k = parseFloat(p.getAttribute('data-k') || '1') || 1;
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
    p.style.setProperty('--fxk', k.toFixed(2));
    p.style.animation = 'lifeCartoContinuo 4.5s ease-in-out ' + (i * 0.35).toFixed(2) + 's infinite';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeCartoContinuo{0%,100%{transform:scale(1)}50%{transform:scale(var(--fxk,1.2))}}'; document.head.appendChild(s); })();

// ---- efectos/celebracion.js ----
// NUEVO global · Tarjetas en verde (en meta) sueltan destellos de celebración de vez en cuando.
LifeFX.global('celebracion', { descripcion: 'Las tarjetas que cumplen la meta (clase ok) sueltan destellos cada pocos segundos.', iniciar: function () {
  var s = document.createElement('style'); s.textContent = '.fxConf{position:absolute;width:6px;height:6px;border-radius:2px;pointer-events:none;animation:fxConf 1.1s ease-out forwards}@keyframes fxConf{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(260deg)}}.scc.ok,.kpi.ok{position:relative;overflow:visible}'; document.head.appendChild(s);
  var cols = ['#1baf7a', '#2a78d6', '#eda100', '#5fcca0'];
  setInterval(function () {
    if (document.hidden || document.body.classList.contains('noanim')) return;
    var ok = [].filter.call(document.querySelectorAll('.scc.ok, .kpi.ok'), function (e) { return e.getClientRects().length && !e.closest('[hidden]'); }); if (!ok.length) return;
    var card = ok[Math.floor(Math.random() * ok.length)];
    for (var i = 0; i < 12; i++) { var d = document.createElement('span'); d.className = 'fxConf'; d.style.left = (20 + Math.random() * 60) + '%'; d.style.top = '30%'; d.style.background = cols[i % 4]; d.style.setProperty('--dx', (Math.random() * 80 - 40) + 'px'); d.style.setProperty('--dy', (-30 - Math.random() * 40) + 'px'); card.appendChild(d); setTimeout(function (x) { return function () { x.remove(); }; }(d), 1200); }
  }, 4500);
} });

// ---- efectos/chispas.js ----
// Chispas que aparecen y se desvanecen dentro de cada bloque; cantidad ∝ área o intensidad.
LifeFX.efecto('chispas', { titulo: 'Chispas', para: ['treemap', 'calor'], costo: 'medio', descripcion: 'Destellos diminutos dentro de cada bloque; más donde hay más peso.', aplicar: function (c) {
  c.marks.forEach(function (m, i) { var em = c.u.emisor(c.svg, m, 'spark', { col: '#ffffff' }); if (em) em.rate = 0.3 + 10 * c.shares[i]; });
} });

// ---- efectos/coche-barras.js ----
// Un coche recorre cada barra horizontal hasta su extremo, espera un instante y vuelve al inicio; la barra más larga va más rápido (duración ∝ 1/participación).
(function () {
  var coches = [];
  LifeFX.efecto('coche-barras', { titulo: 'Coche a la meta', para: ['barras-h'], costo: 'bajo', descripcion: 'Un coche avanza por cada barra hasta su valor; la barra más larga va más rápido.', aplicar: function (c) {
    var u = c.u;
    c.marks.forEach(function (r, i) {
      var x = u.num(r, 'x'), y = u.num(r, 'y'), w = u.num(r, 'width'), h = u.num(r, 'height');
      if (w < 30 || h < 8) return;
      var share = c.shares[i], ch = Math.min(11, h * 0.62), cw = ch * 1.9, wr = Math.max(1.6, ch * 0.17);
      var cy = y + h / 2, g = u.mk('g', { 'pointer-events': 'none' });
      var body = u.mk('rect', { x: 1, y: -ch * 0.62, width: cw - 2, height: ch * 0.55, rx: 2.5, fill: '#ffffff', stroke: '#22303c', 'stroke-width': 1 });
      var cab = u.mk('rect', { x: cw * 0.30, y: -ch, width: cw * 0.42, height: ch * 0.46, rx: 2, fill: '#ffffff', stroke: '#22303c', 'stroke-width': 1 });
      var win = u.mk('rect', { x: cw * 0.34, y: -ch * 0.92, width: cw * 0.34, height: ch * 0.3, rx: 1, fill: '#7fb2e0' });
      g.appendChild(body); g.appendChild(cab); g.appendChild(win);
      var ruedas = [];
      [cw * 0.24, cw * 0.76].forEach(function (wx) {
        var wg = u.mk('g', {});
        wg.appendChild(u.mk('circle', { cx: wx, cy: -ch * 0.02, r: wr, fill: '#22303c' }));
        wg.appendChild(u.mk('line', { x1: wx, y1: -ch * 0.02 - wr * 0.7, x2: wx, y2: -ch * 0.02 + wr * 0.7, stroke: '#ffffff', 'stroke-width': 0.8 }));
        g.appendChild(wg); ruedas.push({ g: wg, cx: wx, cy: -ch * 0.02 });
      });
      u.layer(c.svg).appendChild(g);
      var d = Math.max(0.8, Math.min(3, 0.35 / Math.max(0.05, share)));
      var T = d + 0.45 + d * 0.9 + 0.2;
      coches.push({ svg: c.svg, g: g, ruedas: ruedas, wr: wr, x0: x, y: cy, w: w, cw: cw, d: d, T: T, p: Math.random() * T, ang: 0, u: u });
    });
  } });
  LifeFX.tick(function (dt) {
    for (var i = coches.length - 1; i >= 0; i--) {
      var q = coches[i]; if (!q.g.isConnected) { coches.splice(i, 1); continue; } if (!q.u.vis(q.svg)) continue;
      q.p += dt; if (q.p >= q.T) q.p -= q.T;
      var px = q.x0, dir = 1, vel = 0, rec = q.w - q.cw;
      if (q.p < q.d) { var k = q.p / q.d; px = q.x0 + rec * k; dir = 1; vel = rec / q.d; }
      else if (q.p < q.d + 0.45) { px = q.x0 + rec; dir = 1; vel = 0; }
      else if (q.p < q.d + 0.45 + q.d * 0.9) { var k2 = (q.p - q.d - 0.45) / (q.d * 0.9); px = q.x0 + rec * (1 - k2); dir = -1; vel = -rec / (q.d * 0.9); }
      else { px = q.x0; dir = -1; vel = 0; }
      q.ang += vel * dt / q.wr;
      var bob = vel !== 0 ? Math.sin(q.p * 22) * 0.4 : 0;
      if (dir === 1) q.g.setAttribute('transform', 'translate(' + px.toFixed(1) + ' ' + (q.y + bob).toFixed(1) + ')');
      else q.g.setAttribute('transform', 'translate(' + (px + q.cw).toFixed(1) + ' ' + (q.y + bob).toFixed(1) + ') scale(-1 1)');
      q.ruedas.forEach(function (ru) { ru.g.setAttribute('transform', 'rotate(' + (q.ang * 57.3).toFixed(1) + ' ' + ru.cx.toFixed(1) + ' ' + ru.cy.toFixed(1) + ')'); });
    }
  });
})();

// ---- efectos/cometa.js ----
// Cometa con estela que recorre cada línea + pulso en el último punto.
(function () {
  var comets = [];
  LifeFX.efecto('cometa', { titulo: 'Cometa', para: ['lineas'], costo: 'bajo', descripcion: 'Punto de luz con estela que recorre la serie; el último dato late.', aplicar: function (c) {
    var u = c.u;
    c.marks.forEach(function (p, k) {
      var L = p.getTotalLength(), e = p.getPointAtLength(L), col = p.getAttribute('stroke'), tail = [];
      u.layer(c.svg).appendChild(u.mk('circle', { cx: e.x, cy: e.y, r: 5, fill: 'none', stroke: col, 'stroke-width': 2.5, class: 'lifePulse' }));
      for (var j = 0; j < 7; j++) { var t = u.mk('circle', { r: (4.2 - j * 0.45).toFixed(1), fill: j ? col : '#fff', stroke: col, 'stroke-width': j ? 0 : 2.5, opacity: 0 }); u.layer(c.svg).appendChild(t); tail.push(t); }
      tail[0].setAttribute('class', 'lifeComet');
      comets.push({ p: p, tail: tail, L: L, t: -k * 0.45, d: 2.2 + Math.random() * 0.6 });
    });
  } });
  LifeFX.tick(function (dt) {
    for (var i = comets.length - 1; i >= 0; i--) {
      var q = comets[i]; if (!q.p.isConnected || !q.tail[0].isConnected) { comets.splice(i, 1); continue; }
      q.t += dt / q.d; if (q.t > 1.15) q.t = -0.15;
      q.tail.forEach(function (c, j) {
        var s = q.t - j * 0.018; if (s < 0 || s > 1) { c.setAttribute('opacity', 0); return; }
        var pt = q.p.getPointAtLength(q.L * s); c.setAttribute('cx', pt.x.toFixed(1)); c.setAttribute('cy', pt.y.toFixed(1));
        c.setAttribute('opacity', ((1 - j / 7) * Math.min(1, s * 10, (1 - s) * 10)).toFixed(2));
      });
    }
  });
})();

// ---- efectos/conteo-histograma.js ----
// Histograma: un resaltado barre los bins de izquierda a derecha; el brillo de cada bin dura ∝ su conteo.
(function () {
  var histos = [], CICLO = 4.4, BARRIDO = 3.2;
  LifeFX.efecto('conteo-histograma', { titulo: 'Barrido de conteo', para: ['histograma'], costo: 'bajo', descripcion: 'Un resaltado barre los bins; los de más llamadas brillan más tiempo.', aplicar: function (c) {
    var u = c.u, L = u.layer(c.svg);
    var bins = c.marks.map(function (m, i) { return { m: m, w: c.ws[i] || 0 }; }).sort(function (a, b) { return u.num(a.m, 'x') - u.num(b.m, 'x'); });
    if (!bins.length) return;
    var wmax = Math.max.apply(null, bins.map(function (b) { return b.w; }).concat([1e-6]));
    var x0 = u.num(bins[0].m, 'x'), x1 = u.num(bins[bins.length - 1].m, 'x') + u.num(bins[bins.length - 1].m, 'width');
    var y0 = Math.min.apply(null, bins.map(function (b) { return u.num(b.m, 'y'); })), y1 = u.num(bins[0].m, 'y') + u.num(bins[0].m, 'height');
    var items = bins.map(function (b) {
      var ov = u.mk('rect', { x: u.num(b.m, 'x'), y: u.num(b.m, 'y'), width: u.num(b.m, 'width'), height: u.num(b.m, 'height'), fill: '#ffffff', opacity: 0, 'pointer-events': 'none' });
      L.appendChild(ov);
      return { cx: u.num(b.m, 'x') + u.num(b.m, 'width') / 2, ov: ov, dur: 2.2 * b.w / wmax, on: -1 };
    });
    var linea = u.mk('line', { x1: x0, y1: y0, x2: x0, y2: y1, stroke: '#0f7f86', 'stroke-width': 2, opacity: 0, 'pointer-events': 'none' });
    L.appendChild(linea);
    histos.push({ svg: c.svg, items: items, linea: linea, x0: x0, x1: x1, t: 0, prev: 0, u: u });
  } });
  LifeFX.tick(function (dt) {
    for (var i = histos.length - 1; i >= 0; i--) {
      var q = histos[i]; if (!q.items[0].ov.isConnected) { histos.splice(i, 1); continue; } if (!q.u.vis(q.svg)) continue;
      q.t += dt; var tc = q.t % CICLO;
      if (tc < q.prev) q.items.forEach(function (it) { it.on = -1; });
      q.prev = tc;
      var barriendo = tc < BARRIDO, sx = barriendo ? q.x0 + (q.x1 - q.x0) * (tc / BARRIDO) : q.x1;
      q.linea.setAttribute('x1', sx.toFixed(1)); q.linea.setAttribute('x2', sx.toFixed(1)); q.linea.setAttribute('opacity', barriendo ? 0.9 : 0);
      q.items.forEach(function (it) {
        if (it.on < 0 && sx >= it.cx) it.on = tc;
        var op = 0;
        if (it.on >= 0) { var el = tc - it.on; if (el >= 0 && el < it.dur) op = 0.5 * Math.min(1, el / 0.1) * (1 - el / it.dur); }
        it.ov.setAttribute('opacity', op.toFixed(2));
      });
    }
  });
})();

// ---- efectos/contorno-vivo.js ----
// Un trazo de luz corre por el contorno de cada parte; velocidad ∝ participación.
LifeFX.efecto('contorno-vivo', { titulo: 'Contorno vivo', para: ['arcos', 'radial', 'treemap', 'burbujas'], costo: 'bajo', descripcion: 'Un hilo de luz recorre el borde de cada parte; las grandes corren más rápido.', aplicar: function (c) {
  var u = c.u; c.marks.forEach(function (m, i) {
    var o = m.cloneNode(false); ['class', 'role', 'tabindex', 'aria-label', 'style'].forEach(function (a) { o.removeAttribute(a); });
    o.setAttribute('fill', 'none'); o.setAttribute('stroke', '#fff'); o.setAttribute('stroke-width', 2); o.setAttribute('stroke-opacity', 0.9);
    o.setAttribute('pathLength', 100); o.setAttribute('stroke-dasharray', '12 88'); o.setAttribute('class', 'fxEdge'); o.style.animationDuration = Math.max(0.9, 4 - c.shares[i] * 9).toFixed(2) + 's';
    var m0 = u.toLocal(m, c.svg); if (m0 && (m0.a !== 1 || m0.e || m0.f)) o.setAttribute('transform', 'matrix(' + [m0.a, m0.b, m0.c, m0.d, m0.e, m0.f].join(',') + ')');
    u.layer(c.svg).appendChild(o);
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '.fxEdge{animation:fxEdge 2s linear infinite}@keyframes fxEdge{to{stroke-dashoffset:-100}}'; document.head.appendChild(s); })();

// ---- efectos/control-shewhart.js ----
// NEGOCIO · Gráfico de control Shewhart: la línea se dibuja punto a punto; fuera de límite
// con anillo rojo parpadeante; racha larga subrayada en ámbar.
// Tipo 'control': el clasificador de nucleo-lifefx.js NO lo detecta (lo vería como lineas),
// así que solo se activa con data-fx explícito: data-fx="control:control-shewhart".
// OJO: no confundir con 'carta-control' del tema distribución: este es 'control-shewhart'.
// El DRAW de la galería marca la serie con data-control="linea", cada punto con
// data-control="punto", el fuera de límite con data-control="fuera" y la racha con
// data-control="racha".
LifeFX.efecto('control-shewhart', { titulo: 'Gráfico de control Shewhart', para: ['control'], costo: 'bajo', descripcion: 'La línea se dibuja punto a punto; fuera de límite con anillo rojo parpadeante; racha larga subrayada en ámbar.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxControl) return; svg.__fxControl = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var linea = svg.querySelector('[data-control="linea"]');
  if (linea) {
    var L = 0; try { L = linea.getTotalLength(); } catch (e) { L = 0; }
    if (L > 0) {
      linea.style.setProperty('--fxlen', L.toFixed(1));
      linea.style.strokeDasharray = L.toFixed(1);
      linea.style.animation = 'lifeControlDibuja 2s ease-out forwards';
    }
  }
  [].forEach.call(svg.querySelectorAll('[data-control="punto"]'), function (p, i) {
    p.style.animation = 'lifeControlPunto .4s ease-out ' + (i * 0.06).toFixed(2) + 's both';
  });
  [].forEach.call(svg.querySelectorAll('[data-control="fuera"]'), function (p) {
    p.style.animation = 'lifeControlParpadea 1.2s ease-in-out infinite';
  });
  var racha = svg.querySelector('[data-control="racha"]');
  if (racha) racha.style.animation = 'lifeControlAviso 2s ease-in-out infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeControlDibuja{to{stroke-dashoffset:0}}@keyframes lifeControlPunto{from{opacity:0}to{opacity:1}}@keyframes lifeControlParpadea{0%,100%{opacity:1}50%{opacity:.25}}@keyframes lifeControlAviso{0%,100%{opacity:.9}50%{opacity:.3}}'; document.head.appendChild(s); })();

// ---- efectos/coordenadas-paralelas.js ----
// NUEVO · Coordenadas paralelas: las líneas se dibujan de izquierda a derecha
// al cargar; la del peor agente queda en rojo fijo.
// Tipo 'coordenadas-paralelas' (NUEVO): el clasificador NO lo detecta (lo vería
// como líneas), así que solo se activa con data-fx explícito:
// data-fx="coordenadas-paralelas:coordenadas-paralelas". El DRAW de la galería
// marca cada línea con data-pc="linea" (y la del peor con data-pc="peor"); una
// gráfica real debe marcarlas igual. El brush por eje queda solo en la demo.
LifeFX.efecto('coordenadas-paralelas', { titulo: 'Coordenadas paralelas', para: ['coordenadas-paralelas'], costo: 'medio', descripcion: 'Las líneas se dibujan de izquierda a derecha; la del peor agente queda en rojo fijo.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxCoordPar) return; svg.__fxCoordPar = 1;
  var lineas = [].slice.call(svg.querySelectorAll('[data-pc="linea"], [data-pc="peor"]'));
  if (!lineas.length) lineas = [].slice.call(svg.querySelectorAll('path.hit')).filter(function (p) { return (p.getAttribute('fill') || 'none') === 'none' && p.getAttribute('stroke'); });
  if (!lineas.length) return;
  lineas.forEach(function (p, i) {
    var L = 0; try { L = p.getTotalLength(); } catch (e) { L = 0; }
    if (L <= 0) return;
    p.style.setProperty('--fxlen', L.toFixed(1));
    p.style.setProperty('stroke-dasharray', L.toFixed(1));
    p.style.animation = 'lifePcDibuja 1.1s ease-out ' + (i * 0.05).toFixed(2) + 's both';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifePcDibuja{from{stroke-dashoffset:var(--fxlen,400)}to{stroke-dashoffset:0}}'; document.head.appendChild(s); })();

// ---- efectos/coropletico-mundial.js ----
// NUEVO · Coroplético mundial: los países se encienden en oleada de oeste a
// este (los de más valor, antes); el país con más valor lleva anillo de pulso.
// El DRAW marca los países con data-mapa="pais" y el máximo con data-mapa="pulso".
LifeFX.efecto('coropletico-mundial', { titulo: 'Oleada coroplética', para: ['coropletico-mundial'], costo: 'bajo', descripcion: 'Los países se encienden en oleada de oeste a este; los de más valor, antes y más fuerte.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxCoroMundial) return; svg.__fxCoroMundial = 1;
  var paises = [].slice.call(svg.querySelectorAll('[data-mapa="pais"]'));
  if (!paises.length) return;
  var x0 = 1e9, x1 = -1e9;
  paises.forEach(function (p) { var b; try { b = p.getBBox(); } catch (e) { return; } x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x + b.width); });
  paises.forEach(function (p) {
    var b; try { b = p.getBBox(); } catch (e) { return; }
    var d = x1 > x0 ? (b.x + b.width / 2 - x0) / (x1 - x0) : 0;
    p.style.animation = 'lifeCoroMundial 4s ease-in-out ' + (d * 1.6).toFixed(2) + 's infinite';
  });
  var pulso = svg.querySelector('[data-mapa="pulso"]');
  if (pulso) pulso.setAttribute('class', 'lifePulse');
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeCoroMundial{0%,100%{filter:none}12%{filter:brightness(1.45) saturate(1.35)}}'; document.head.appendChild(s); })();

// ---- efectos/crece-bloque.js ----
// Crece-bloque: los bloques crecen desde su centro hasta su tamaño real en
// oleadas ordenadas por tamaño (el más grande primero). La velocidad de
// crecimiento es proporcional a la participación: el bloque más grande parte
// de una escala menor y recorre más distancia en la misma ventana, así que
// crece más rápido; los chicos parten casi de su tamaño y apenas se mueven.
// Mecanismo: animación CSS de transform scale (transform-box fill-box,
// transform-origin center) con retardo negativo por rango de tamaño, de modo
// que la oleada ordenada se repite cada ciclo sin desfasarse. La escala nunca
// supera 1, así que ningún bloque tapa a sus vecinos ni al texto.
LifeFX.efecto('crece-bloque', { titulo: 'Crece por tamaño', para: ['treemap'], costo: 'bajo', descripcion: 'Los bloques crecen desde su centro en oleadas, el más grande primero y más rápido.', aplicar: function (c) {
  var u = c.u, T = 6, paso = 0.5;
  var orden = c.marks.map(function (r, i) { return i; }).sort(function (a, b) { return c.ws[b] - c.ws[a]; });
  var wm = Math.max.apply(null, c.ws.concat([1e-6]));
  orden.forEach(function (i, rango) {
    var r = c.marks[i], k = c.ws[i] / wm;
    r.style.setProperty('--fxs', (1 - 0.6 * k).toFixed(2));
    r.style.transformBox = 'fill-box'; r.style.transformOrigin = 'center';
    r.style.animation = 'lifeCreceBloque ' + T + 's cubic-bezier(.22,.9,.3,1) ' + (rango * paso - T).toFixed(2) + 's infinite';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeCreceBloque{0%{transform:scale(var(--fxs,.5))}16%{transform:scale(1)}100%{transform:scale(1)}}'; document.head.appendChild(s); })();

// ---- efectos/crestas-ridgeline.js ----
// Ridgeline / crestas: las crestas aparecen en cascada de arriba a abajo y el pico
// (moda) de cada cresta late suave. El DRAW marca cada cresta con data-ridge="cresta"
// y su punto de pico con data-ridge="pico".
LifeFX.efecto('crestas-ridgeline', { titulo: 'Crestas (ridgeline)', para: ['crestas-ridgeline'], costo: 'bajo', descripcion: 'Las crestas aparecen en cascada de arriba a abajo y el pico de cada cresta late suave.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxRidge) return; svg.__fxRidge = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var crestas = svg.querySelectorAll('[data-ridge="cresta"]');
  if (!crestas.length) crestas = c.marks;
  [].forEach.call(crestas, function (g, i) {
    g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center bottom';
    g.style.animation = 'lifeRidgeEntra .7s cubic-bezier(.22,.8,.3,1) ' + (i * 0.16).toFixed(2) + 's both';
  });
  [].forEach.call(svg.querySelectorAll('[data-ridge="pico"]'), function (p, i) {
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
    p.style.animation = 'lifeRidgePico 2.6s ease-in-out ' + (i * 0.3).toFixed(2) + 's infinite';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeRidgeEntra{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}@keyframes lifeRidgePico{0%,100%{transform:scale(1);opacity:.95}50%{transform:scale(1.55);opacity:.55}}'; document.head.appendChild(s); })();

// ---- efectos/crestas.js ----
// Crestas: se levantan una por una de abajo arriba; la más alta brilla.
// Tipo 'crestas': el clasificador NO detecta este tipo (las áreas con relleno no son
// líneas ni rectángulos), así que solo se activa con data-fx explícito: data-fx="crestas".
// El DRAW marca cada cresta con data-cresta="cresta" (la más alta lleva data-alta="1"),
// el borde con trazo con data-cresta="borde" (da al clasificador el grupo 'lineas') y
// el pico con data-cresta="pico".
LifeFX.efecto('crestas', { titulo: 'Crestas que se levantan', para: ['crestas'], costo: 'bajo', descripcion: 'Las crestas se levantan una por una de abajo arriba; la más alta brilla.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxCrestas) return; svg.__fxCrestas = 1;
  [].forEach.call(svg.querySelectorAll('[data-cresta="cresta"]'), function (p, i) {
    var d = (0.15 + i * 0.18).toFixed(2);
    p.style.animation = 'lifeCrestaIn .7s cubic-bezier(.34,1.4,.64,1) ' + d + 's both' + (p.hasAttribute('data-alta') ? ', lifeCrestaGlow 2.4s ease-in-out 1.6s infinite' : '');
  });
  [].forEach.call(svg.querySelectorAll('[data-cresta="borde"]'), function (p, i) {
    p.style.animation = 'lifeCrestaIn .7s cubic-bezier(.34,1.4,.64,1) ' + (0.15 + i * 0.18).toFixed(2) + 's both';
  });
  [].forEach.call(svg.querySelectorAll('[data-cresta="pico"]'), function (p, i) {
    p.style.animation = 'lifeCrestaPico .5s ease-out ' + (0.8 + i * 0.18).toFixed(2) + 's both';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeCrestaIn{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:translateY(0)}}@keyframes lifeCrestaPico{from{opacity:0}to{opacity:1}}@keyframes lifeCrestaGlow{0%,100%{filter:drop-shadow(0 0 3px rgba(42,120,214,.35))}50%{filter:drop-shadow(0 0 9px rgba(42,120,214,.8))}}'; document.head.appendChild(s); })();

// ---- efectos/cursor-luz.js ----
// NUEVO global · Luz que sigue al cursor sobre cada panel (efecto linterna), sin tapar el dato.
LifeFX.global('cursor-luz', { descripcion: 'Halo de luz que sigue al cursor dentro de cada panel.', iniciar: function () {
  var s = document.createElement('style'); s.textContent = '.panel{position:relative}.panel::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;background:radial-gradient(240px circle at var(--mx,-999px) var(--my,-999px),rgba(42,120,214,.10),transparent 60%);transition:opacity .3s}'; document.head.appendChild(s);
  document.addEventListener('mousemove', function (e) { var p = e.target.closest && e.target.closest('.panel'); if (!p) return; var r = p.getBoundingClientRect(); p.style.setProperty('--mx', (e.clientX - r.left) + 'px'); p.style.setProperty('--my', (e.clientY - r.top) + 'px'); }, { passive: true });
} });

// ---- efectos/datos-vivo.js ----
// Global · Datos en vivo con hora y aviso de dato viejo (pieza 2 del TOP 3).
// MECANISMO, no valores fijos: lee un JSON con el contrato documentado en el
// README (actualizadoISO, fuente, cadenciaMinutos, kpis[]), pinta los valores
// en el DOM y calcula la antigüedad. Soporta JSON incrustado (galería estática
// y paquetes Tableau sin red) y fetch de una URL (producción), con la misma
// función de render. NO duplica 'en-vivo': ese global es solo el punto
// decorativo "consultado HH:MM" del encabezado; este es por panel, con datos
// reales, sello de hora y aviso de desactualizado.
// Uso en producción:
//   <article class="panel" data-vivo-src="/api/inter-atc.json" data-vivo-max="60">
//     <div class="vivo-sello" data-vivo-sello></div>
//     <div class="kpis vivo-kpis" data-vivo-kpis></div>
//     <div class="vivo-fuente" data-vivo-fuente></div>
//   </article>
//   o JSON incrustado: <script type="application/json" data-vivo-json>{...}</script>
//   dentro del panel. O directo: LifeFX.vivo.render(panel, datos);
//   LifeFX.vivo.cargar('/api/inter-atc.json', panel);
//   Config: LifeFX.config({ vivo: { maxMinutos: 60, intervaloMs: 60000 } }).
LifeFX.global('datos-vivo', { descripcion: 'Sello "Actualizado HH:MM · hace X min" por panel y aviso ámbar DESACTUALIZADO cuando el dato supera el máximo configurable.', iniciar: function (FX) {
  'use strict';
  // No se cachea FX.reducido: se consulta en cada render/tick y el CSS se
  // apaga con body.noanim, así un cambio a mitad de sesión también vale.
  function cfg() { return (FX.vivo && typeof FX.vivo === 'object') ? FX.vivo : { maxMinutos: 60, intervaloMs: 60000 }; }
  function maxMinutos(datos, panel) {
    if (datos && isFinite(+datos.maxMinutos) && +datos.maxMinutos > 0) return +datos.maxMinutos;
    if (panel && panel.getAttribute) { var m = parseFloat(panel.getAttribute('data-vivo-max')); if (isFinite(m) && m > 0) return m; }
    var c = cfg().maxMinutos; return (isFinite(+c) && +c > 0) ? +c : 60;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hhmm(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  // Antigüedad en minutos enteros; null si el timestamp no es válido.
  function antiguedadMin(iso, ahora) {
    if (!iso) return null;
    var t = new Date(iso).getTime(); if (!isFinite(t)) return null;
    return Math.max(0, Math.floor(((ahora || new Date()).getTime() - t) / 60000));
  }
  function haceTxt(min) {
    if (min == null) return 'sin hora registrada';
    if (min < 1) return 'hace menos de 1 min';
    if (min < 60) return 'hace ' + min + ' min';
    return 'hace ' + Math.floor(min / 60) + ' h ' + (min % 60) + ' min';
  }
  // Formato español de cifras (decisión 5): miles con punto, decimal con coma.
  // (Intl 'es-MX' formatea anglosajón — "12,345.6" — así que no se usa.)
  function fmtES(n, dec) {
    var neg = n < 0, a = Math.abs(n), f = a.toFixed(dec == null ? 1 : dec), p = f.split('.');
    var ent = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '-' : '') + ent + (p[1] ? ',' + p[1] : '');
  }
  function fmtES01(n) { var r = Math.round(n * 10) / 10; return fmtES(r, (r % 1 === 0) ? 0 : 1); } // 0-1 decimales: 90 → "90", 87,5 → "87,5", 99,96 → "100" (como el Intl anterior)
  function formatear(kpi) {
    var v = kpi.valor;
    if (kpi.formato === 'texto') return String(v == null ? '' : v);
    if (kpi.formato === 'tiempo-mmss') {
      if (typeof v === 'string') return v;
      var s = Math.round(+v || 0); return Math.floor(s / 60) + ':' + pad(s % 60);
    }
    if (kpi.formato === 'porcentaje1') return fmtES01(+v) + ' %';
    if (kpi.formato === 'porcentaje0') return fmtES(+v, 0) + ' %';
    if (kpi.formato === 'decimal1') return fmtES01(+v);
    return fmtES(+v, 0); // 'entero' (por defecto)
  }
  function metaCumplida(kpi) {
    if (kpi.meta == null || !isFinite(+kpi.valor) || !isFinite(+kpi.meta)) return false;
    return +kpi.valor >= +kpi.meta;
  }
  function selloTexto(datos, ahora) {
    if (!datos || !datos.actualizadoISO) return 'Actualizado — · sin hora registrada';
    var d = new Date(datos.actualizadoISO);
    if (!isFinite(d.getTime())) return 'Actualizado — · sin hora registrada';
    return 'Actualizado ' + hhmm(d) + ' · ' + haceTxt(antiguedadMin(datos.actualizadoISO, ahora));
  }
  function actualizarSello(panel) {
    var datos = panel.__vivoDatos; if (!datos) return;
    var ahora = new Date(), min = antiguedadMin(datos.actualizadoISO, ahora);
    var viejo = min == null || min > maxMinutos(datos, panel);
    var sello = panel.querySelector('[data-vivo-sello]');
    if (sello) { sello.textContent = selloTexto(datos, ahora); sello.classList.toggle('vivo-viejo-txt', viejo); }
    var badge = panel.querySelector('[data-vivo-badge]');
    if (badge) badge.hidden = !viejo;
    panel.classList.toggle('vivo-viejo', viejo);
    panel.classList.toggle('vivo-fresco', !viejo);
    panel.setAttribute('aria-live', 'off');
  }
  function render(panel, datos) {
    if (!panel || !datos) return;
    panel.__vivoDatos = datos;
    var kpis = panel.querySelector('[data-vivo-kpis]');
    if (kpis) {
      kpis.textContent = '';
      (datos.kpis || []).forEach(function (kpi) {
        var card = document.createElement('div');
        card.className = 'kpi' + (metaCumplida(kpi) ? ' ok' : '');
        var l = document.createElement('div'); l.className = 'l'; l.textContent = kpi.titulo || kpi.id || '';
        var v = document.createElement('div'); v.className = 'v vivo-valor'; v.textContent = formatear(kpi);
        card.appendChild(l); card.appendChild(v);
        if (kpi.meta != null) { var m = document.createElement('div'); m.className = 'vivo-meta'; m.textContent = 'meta ' + formatear({ valor: kpi.meta, formato: kpi.formato }); card.appendChild(m); }
        kpis.appendChild(card);
      });
    }
    var fu = panel.querySelector('[data-vivo-fuente]');
    if (fu) fu.textContent = (datos.fuente ? 'Fuente: ' + datos.fuente : '') + (datos.cadenciaMinutos ? ' · refresco cada ' + datos.cadenciaMinutos + ' min' : '');
    actualizarSello(panel);
    if (panel.__vivoTimer == null) {
      var iv = cfg().intervaloMs; iv = (isFinite(+iv) && +iv >= 10000) ? +iv : 60000;
      panel.__vivoTimer = setInterval(function () { if (!panel.isConnected) { clearInterval(panel.__vivoTimer); panel.__vivoTimer = null; return; } actualizarSello(panel); }, iv);
    }
  }
  function cargar(url, panel) {
    if (!panel) return;
    return fetch(url).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (datos) { panel.classList.remove('vivo-error'); render(panel, datos); return datos; })
      .catch(function () {
        panel.classList.add('vivo-error');
        var sello = panel.querySelector('[data-vivo-sello]');
        if (sello) sello.textContent = panel.__vivoDatos ? 'No se pudo actualizar · ' + selloTexto(panel.__vivoDatos, new Date()) : 'No se pudo cargar el dato';
        if (panel.__vivoDatos) actualizarSello(panel);
      });
  }
  // API pública: el mismo render para JSON incrustado y para fetch.
  // Se asigna sobre el objeto existente (no se reemplaza): un LifeFX.config({ vivo: {...} })
  // llamado antes de iniciar no debe perderse.
  var _vivoPrev = (FX.vivo && typeof FX.vivo === 'object') ? FX.vivo : {};
  FX.vivo = { render: render, cargar: cargar, refrescar: actualizarSello, antiguedadMin: antiguedadMin, formatear: formatear, selloTexto: selloTexto, haceTxt: haceTxt,
    esViejo: function (datos, panel, ahora) { var min = antiguedadMin(datos && datos.actualizadoISO, ahora); return min == null || min > maxMinutos(datos, panel); } };
  if (isFinite(+_vivoPrev.maxMinutos)) FX.vivo.maxMinutos = +_vivoPrev.maxMinutos;
  if (isFinite(+_vivoPrev.intervaloMs)) FX.vivo.intervaloMs = +_vivoPrev.intervaloMs;
  function scan(node) {
    if (!node || node.nodeType !== 1) return;
    var panels = [];
    if (node.matches && node.matches('[data-vivo-src], [data-vivo-json]')) panels.push(node);
    if (node.querySelectorAll) panels = panels.concat([].slice.call(node.querySelectorAll('[data-vivo-src], [data-vivo-json]')));
    panels.forEach(function (el) {
      var panel = el.closest ? (el.closest('.panel') || el) : el;
      if (panel.__vivoInit) return; panel.__vivoInit = 1;
      if (panel.getAttribute && panel.getAttribute('data-vivo-src')) { cargar(panel.getAttribute('data-vivo-src'), panel); return; }
      var js = panel.querySelector ? panel.querySelector('script[data-vivo-json]') : (el.tagName === 'SCRIPT' ? el : null);
      if (!js && el.tagName === 'SCRIPT') js = el;
      if (!js) return;
      try { render(panel, JSON.parse(js.textContent)); }
      catch (e) { panel.classList.add('vivo-error'); var s = panel.querySelector('[data-vivo-sello]'); if (s) s.textContent = 'Dato en vivo: JSON inválido'; }
    });
  }
  var css = document.createElement('style'); css.textContent =
    '.vivo-sello{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#0f8a5f;white-space:nowrap}' +
    '.vivo-sello::before{content:"";width:8px;height:8px;border-radius:50%;background:#1baf7a;animation:lifeVivoDot 1.6s ease-in-out infinite}' +
    '@keyframes lifeVivoDot{0%,100%{box-shadow:0 0 0 0 rgba(27,175,122,.6)}50%{box-shadow:0 0 0 6px rgba(27,175,122,0)}}' +
    '.vivo-badge{font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#92400e;background:#fef3c7;border:1px solid #f59e0b;border-radius:999px;padding:2px 8px}' +
    '.vivo-panel.vivo-viejo{border-color:#d97706;box-shadow:0 0 0 1px #d97706 inset}' +
    '.vivo-panel.vivo-viejo .vivo-sello{color:#92400e}' +
    '.vivo-panel.vivo-viejo .vivo-sello::before{background:#d97706;animation:none;box-shadow:none}' +
    '.vivo-panel.vivo-viejo .vivo-valor{animation:none}' +
    '.vivo-panel.vivo-fresco .vivo-valor{animation:lifeVivoLatido 2.4s ease-in-out infinite}' +
    '@keyframes lifeVivoLatido{0%,100%{transform:scale(1)}50%{transform:scale(1.02)}}' +
    '.vivo-meta{font-size:11px;color:#586579}' +
    '.vivo-fuente{font-size:11px;color:#586579;padding:0 14px 12px}' +
    '.vivo-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 14px 0}' +
    '.vivo-panel.vivo-error{border-color:#e34948}' +
    'body.noanim .vivo-sello::before,body.noanim .vivo-valor{animation:none!important}' +
    '@media (prefers-reduced-motion: reduce){.vivo-sello::before,.vivo-valor{animation:none!important}}';
  document.head.appendChild(css);
  scan(document.body);
  new MutationObserver(function (list) { list.forEach(function (mu) { [].forEach.call(mu.addedNodes, scan); }); })
    .observe(document.body, { childList: true, subtree: true });
} });

// ---- efectos/dendrograma.js ----
// NUEVO · Dendrograma: las ramas crecen desde la raíz hacia las hojas en oleada
// y las hojas con NS bajo parpadean en rojo.
// Tipo 'dendrograma' (NUEVO): el clasificador NO lo detecta, así que solo se
// activa con data-fx explícito: data-fx="dendrograma:dendrograma". El DRAW de la
// galería marca cada rama con data-dendro="rama" y data-prof="0|1", cada hoja
// con data-dendro="hoja" y las de NS bajo con data-dendro="hoja-baja"; una
// gráfica real debe marcarlas igual. Colapsar/expandir ramas queda en la demo.
LifeFX.efecto('dendrograma', { titulo: 'Dendrograma', para: ['dendrograma'], costo: 'bajo', descripcion: 'Las ramas crecen desde la raíz en oleada; las hojas con NS bajo parpadean en rojo.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxDendro) return; svg.__fxDendro = 1;
  var ramas = [].slice.call(svg.querySelectorAll('[data-dendro="rama"]'));
  ramas.forEach(function (r, i) {
    var prof = +(r.getAttribute('data-prof') || 0);
    r.style.animation = 'lifeDendroCrece .5s ease-out ' + (prof * 0.4 + i * 0.03).toFixed(2) + 's both';
  });
  [].forEach.call(svg.querySelectorAll('[data-dendro="hoja-baja"]'), function (h) {
    h.style.animation = 'lifeDendroParpadea 1.6s ease-in-out infinite';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeDendroCrece{from{opacity:0}to{opacity:1}}@keyframes lifeDendroParpadea{0%,100%{opacity:1}50%{opacity:.25}}'; document.head.appendChild(s); })();

// ---- efectos/densidad-kde.js ----
// Densidad KDE: las curvas se dibujan de izquierda a derecha y el área respira.
// Tipo 'densidad-kde': el clasificador NO detecta este tipo (lo vería como 'lineas'),
// así que solo se activa con data-fx explícito: data-fx="densidad-kde". El DRAW marca
// las curvas con data-kde="linea", las áreas con data-kde="area" y la zona sobre la
// meta con data-kde="meta".
LifeFX.efecto('densidad-kde', { titulo: 'Densidad que se dibuja', para: ['densidad-kde'], costo: 'bajo', descripcion: 'Las curvas se dibujan de izquierda a derecha y el área respira; la zona sobre la meta queda marcada.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxDensidadKde) return; svg.__fxDensidadKde = 1;
  [].forEach.call(svg.querySelectorAll('[data-kde="linea"]'), function (p, i) {
    try {
      var len = p.getTotalLength();
      p.style.strokeDasharray = len.toFixed(1); p.style.strokeDashoffset = len.toFixed(1);
      p.style.animation = 'lifeKdeTrazo 1.4s ease-out ' + (i * 0.2).toFixed(2) + 's both';
    } catch (e) { /* sin geometría, queda fija */ }
  });
  [].forEach.call(svg.querySelectorAll('[data-kde="area"]'), function (p, i) {
    p.style.animation = 'lifeKdeArea 1s ease-out ' + (0.9 + i * 0.2).toFixed(2) + 's both, lifeKdeRespira 3s ease-in-out 2s infinite alternate';
  });
  var meta = svg.querySelector('[data-kde="meta"]');
  if (meta) meta.style.animation = 'lifeKdeMeta 1s ease-out 1.2s both';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeKdeTrazo{to{stroke-dashoffset:0}}@keyframes lifeKdeArea{from{opacity:0}to{opacity:1}}@keyframes lifeKdeRespira{from{opacity:1}to{opacity:.55}}@keyframes lifeKdeMeta{from{opacity:0}to{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/deslizamiento-periodo.js ----
// Efecto deslizamiento-periodo — extraído verbatim de build-movimiento/deslizamiento-periodo.html
// (tema EFECTOS DE MOVIMIENTO, ronda 1, galería LifeFX). El bloque siguiente
// es el código entre los marcadores EFECTO / FIN EFECTO, sin cambios.
// Cambio de periodo: la capa vieja se desliza y sale, la nueva entra desde el
// lado contrario, como pasar una página; el eje y el título se quedan quietos.
// Ir hacia atrás invierte el sentido. c.ir(i, dir) cambia a la capa i.
LifeFX.efecto('deslizamiento-periodo', { titulo: 'Cambio de periodo', para: ['barras-v', 'barras-h', 'lineas', 'cifras'], costo: 'bajo', descripcion: 'Al cambiar de periodo, la gráfica vieja se desliza hacia la izquierda y sale, y la nueva entra desde la derecha, como pasar una página; el eje y el título se quedan quietos.', aplicar: function (c) {
  var capas = c.capas, actual = 0, ancho = 70;
  function muestra(i) { capas.forEach(function (g, j) { g.style.transform = 'translateX(0)'; g.style.opacity = j === i ? 1 : 0; g.style.pointerEvents = j === i ? '' : 'none'; }); }
  function ir(i, dir) {
    if (i === actual || i < 0 || i >= capas.length) return;
    var viejo = capas[actual], nuevo = capas[i], haciaAdelante = dir !== 'atras';
    nuevo.style.transition = 'none';
    nuevo.style.transform = 'translateX(' + (haciaAdelante ? ancho : -ancho) + 'px)';
    nuevo.style.opacity = 0; nuevo.style.pointerEvents = '';
    void nuevo.getBoundingClientRect(); // reinicia la transición
    nuevo.style.transition = ''; viejo.style.transition = '';
    nuevo.style.transform = 'translateX(0)'; nuevo.style.opacity = 1;
    viejo.style.transform = 'translateX(' + (haciaAdelante ? -ancho : ancho) + 'px)';
    viejo.style.opacity = 0; viejo.style.pointerEvents = 'none';
    actual = i;
    if (c.onPeriodo) c.onPeriodo(i);
  }
  muestra(0);
  return { ir: ir, actual: function () { return actual; } };
} });

// ---- efectos/dia-hora-oleada.js ----
// NUEVO · Mapa de calor día × hora: una ola de brillo barre las columnas de izquierda a derecha, como un día que avanza; la hora actual parpadea.
// Tipo 'dia-hora': el clasificador de nucleo-lifefx.js NO detecta este tipo (lo vería como calor),
// así que solo se activa con data-fx explícito: data-fx="dia-hora:dia-hora-oleada".
// El DRAW de la galería marca cada celda con data-dia-hora="celda" (data-col = columna de 2 h,
// data-fila = día) y la hora actual con data-dia-hora="ahora"; un mapa real debe marcarlas igual.
LifeFX.efecto('dia-hora-oleada', { titulo: 'Oleada día × hora', para: ['dia-hora'], costo: 'bajo', descripcion: 'Una ola de brillo barre las columnas como un día que avanza; la hora actual parpadea.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxDiaHora) return; svg.__fxDiaHora = 1;
  [].forEach.call(svg.querySelectorAll('[data-dia-hora="celda"]'), function (r) {
    var col = +r.getAttribute('data-col') || 0;
    r.style.animation = 'lifeDiaHoraOla 10s ease-in-out ' + (-(col * 0.7)).toFixed(2) + 's infinite';
  });
  var ahora = svg.querySelector('[data-dia-hora="ahora"]');
  if (ahora) ahora.style.animation = 'lifeDiaHoraOla 10s ease-in-out ' + (-((+ahora.getAttribute('data-col') || 0) * 0.7)).toFixed(2) + 's infinite, lifeDiaHoraAhora 1.4s ease-in-out infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeDiaHoraOla{0%,100%{filter:brightness(1)}10%{filter:brightness(1.55) saturate(1.15)}}@keyframes lifeDiaHoraAhora{0%,100%{opacity:1}50%{opacity:.35}}'; document.head.appendChild(s); })();

// ---- efectos/diagrama-arco.js ----
// NUEVO · Diagrama de arco: los arcos se dibujan en abanico del más grueso al
// más fino y un pulso viaja por el arco más grueso.
// Tipo 'diagrama-arco' (NUEVO): el clasificador NO lo detecta (lo vería como
// líneas), así que solo se activa con data-fx explícito:
// data-fx="diagrama-arco:diagrama-arco". El DRAW de la galería marca cada arco
// con data-arco="arco" y data-v="volumen" (el más grueso, data-arco="mayor") y
// cada nodo con data-arco="nodo"; una gráfica real debe marcarlos igual.
(function () {
  var pulsos = [];
  LifeFX.efecto('diagrama-arco', { titulo: 'Diagrama de arco', para: ['diagrama-arco'], costo: 'medio', descripcion: 'Los arcos se dibujan en abanico del más grueso al más fino; un pulso viaja por el más grueso.', aplicar: function (c) {
    var u = c.u, svg = c.svg;
    if (svg.__fxArco) return; svg.__fxArco = 1;
    var arcos = [].slice.call(svg.querySelectorAll('[data-arco="arco"], [data-arco="mayor"]'));
    if (!arcos.length) return;
    arcos.sort(function (a, b) { return (+b.getAttribute('data-v') || 0) - (+a.getAttribute('data-v') || 0); });
    arcos.forEach(function (p, i) {
      p.style.animation = 'lifeArcoEntra .5s ease-out ' + (i * 0.06).toFixed(2) + 's both';
    });
    var mayor = arcos[0];
    var len = 0; try { len = mayor.getTotalLength(); } catch (e) { len = 0; }
    if (len > 0) {
      var bola = u.mk('circle', { r: 4, fill: '#fff', stroke: mayor.getAttribute('stroke') || '#0f7f86', 'stroke-width': 2 });
      u.layer(svg).appendChild(bola);
      pulsos.push({ svg: svg, guia: mayor, len: len, bola: bola, t: Math.random(), u: u });
    }
  } });
  LifeFX.tick(function (dt) {
    for (var i = pulsos.length - 1; i >= 0; i--) {
      var q = pulsos[i]; if (!q.guia.isConnected) { pulsos.splice(i, 1); continue; } if (!q.u.vis(q.svg)) continue;
      q.t = (q.t + dt * 0.22) % 1;
      var pt = q.guia.getPointAtLength(q.t * q.len);
      q.bola.setAttribute('cx', pt.x.toFixed(1)); q.bola.setAttribute('cy', pt.y.toFixed(1));
    }
  });
})();
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeArcoEntra{from{opacity:0}to{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/direccion.js ----
// NUEVO · Paquete para Dirección (pieza 3 del TOP 3): delta y meta bajo la cifra, ranking por
// contribución al problema y narrativa automática determinista. NUNCA un modelo de lenguaje calcula
// cifras: todo número sale de las funciones de abajo (aritmética explícita) y la narrativa solo
// inserta esos números en plantillas. Uso en la app: LifeFX.direccion.renderizar(host, datos).
// En la galería cada subpieza tiene su tarjeta: direccion-delta, direccion-ranking, direccion-narrativa.
// DATOS OBLIGATORIOS: los nombres de campañas/carteras y todas las cifras llegan en `datos`
//   (ver CONTRATO). Sin datos no se renderiza nada: el efecto nunca inventa nombres ni cifras
//   ni usa ejemplos. Si falta el periodo anterior, se muestra «sin periodo anterior».
//
// FÓRMULAS (documentadas):
//   NS global = atendidas a tiempo / ofrecidas * 100. Demoradas = ofrecidas − atendidas a tiempo.
//   Delta en puntos = NS actual − NS anterior (puntos porcentuales, no % relativo).
//   Faltan N para la meta M: N = ceil(M/100 * ofrecidas − atendidas a tiempo); si N ≤ 0, "meta alcanzada".
//   Aporte de la cartera i (puntos del NS global) = demoradas_i / ofrecidas_global * 100.
//     ⇒ la suma de los aportes de TODAS las carteras = demoradas_global / ofrecidas_global * 100
//        = 100 − NS global (exacto; con redondeo a 2 decimales la suma puede diferir ≤ 0,02 pts).
//   Peso de la cartera i en el problema = demoradas_i / demoradas_global * 100.
//   Ranking: se ordena por APORTE (volumen × brecha), NO por el NS peor. Una cartera pequeña con
//     NS muy bajo aporta poco; una grande con NS mediocre aporta mucho.
//   Causa identificada solo si alguna cartera concentra ≥ 50 % de las demoradas; si no, la
//     narrativa dice literalmente "causa no identificada".
//
// CONTRATO DE DATOS (la fuente debe entregar): titulo (texto libre, p. ej. «Dirección · ejemplo»),
//   meta, mesAnterior (opcional), limiteAbandono, dos periodos (actual + anterior) por KPI
//   (NS, abandono, NPS, recibidas, atendidas) y datos por cartera con nombre, ofrecidas y atendidas
//   a tiempo (las demoradas se derivan). Historia de NS de los últimos 6 periodos para el sparkline
//   (meses opcional, con las etiquetas de esos periodos).
//   OJO: las cifras titulares de recibidas y atendidas pueden ser OTRO corte y NO derivan el NS:
//   el NS se calcula solo con ofrecidas/atendidas a tiempo de la base NS.
(function () {
  'use strict';

  // ---------- Formato español determinista (miles con punto, decimales con coma) ----------
  function fmt(n, dec) {
    var neg = n < 0, a = Math.abs(n), f = a.toFixed(dec == null ? 1 : dec), p = f.split('.');
    var ent = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '-' : '') + ent + (p[1] ? ',' + p[1] : '');
  }
  function fmtPts(d) { return (d > 0 ? '+' : d < 0 ? '-' : '') + fmt(Math.abs(d), 1); } // "+0,6" / "-0,4" / "0,0"
  function fmtPct(n, dec) { return fmt(n, dec) + ' %'; }
  function fmtCorto(n) { return fmt(n, 1).replace(/,0$/, ''); } // 5,0 → 5; 4,7 → 4,7

  // ---------- Cálculo determinista ----------
  function calcular(d) {
    var meta = d.meta, act = d.actual, ant = d.anterior || {};
    var O = act.ofrecidas, A = act.aTiempo, D = O - A;
    var ns = A / O * 100; // exacto, sin redondear
    var nsAnt = ant.ns;
    var faltan = Math.ceil(meta / 100 * O - A);
    var carteras = (d.carteras || []).map(function (c) {
      var dem = c.ofrecidas - c.aTiempo;
      return { nombre: c.nombre, ofrecidas: c.ofrecidas, aTiempo: c.aTiempo, demoradas: dem,
        // NS de la cartera a 1 decimal con redondeo decimal exacto: con toFixed directo el
        // float puede dar un décimo menos. (El NS global sí va sin redondear.)
        ns: Math.round(c.aTiempo * 1000 / c.ofrecidas) / 10, peso: D ? dem / D * 100 : 0, aporte: dem / O * 100 };
    });
    var ranking = carteras.slice().sort(function (a, b) { return b.aporte - a.aporte; });
    var sumaAportes = carteras.reduce(function (s, c) { return s + c.aporte; }, 0); // = 100 − ns exacto
    var avisos = [];
    var sO = carteras.reduce(function (s, c) { return s + c.ofrecidas; }, 0);
    var sA = carteras.reduce(function (s, c) { return s + c.aTiempo; }, 0);
    if (carteras.length && (sO !== O || sA !== A)) avisos.push('Las carteras no suman el global (ofrecidas ' + sO + ' vs ' + O + '; a tiempo ' + sA + ' vs ' + A + ').');
    if (Math.abs(ns - act.ns) > 0.05) avisos.push('El NS titular (' + fmt(act.ns, 1) + ' %) no coincide con aTiempo/ofrecidas (' + fmt(ns, 1) + ' %).');
    return { meta: meta, ofrecidas: O, aTiempo: A, demoradas: D, ns: ns, nsTitular: act.ns,
      deltaNs: nsAnt == null ? null : ns - nsAnt, nsAnterior: nsAnt, faltan: faltan,
      abandono: act.abandono, abandonoAnterior: ant.abandono, limiteAbandono: d.limiteAbandono,
      nps: act.nps, npsAnterior: ant.nps, historiaNs: d.historiaNs || [],
      carteras: carteras, ranking: ranking, sumaAportes: sumaAportes,
      brechaGlobal: 100 - ns, // = sumaAportes exacto
      top: ranking[0] || null, avisos: avisos };
  }

  // ---------- Narrativa determinista: 3 frases, plantillas + números ya calculados ----------
  var UMBRAL_CONCENTRACION = 50; // % de las demoradas: solo por encima hay causa identificada
  function narrativa(r, d) {
    var f1, f2, f3, delta = r.deltaNs, mesAnt = d.mesAnterior || 'el periodo anterior';
    var dir = delta == null ? '' : (delta > 0.005 ? 'subió ' + fmtPts(delta) + ' pts contra ' + mesAnt + ', a ' :
      delta < -0.005 ? 'bajó ' + fmtPts(delta) + ' pts contra ' + mesAnt + ', a ' : 'se mantuvo en ');
    var metaTxt = r.ns >= r.meta ? 'sobre la meta del ' + fmt(r.meta, 0) + ' %.' : 'aún bajo la meta del ' + fmt(r.meta, 0) + ' %.';
    f1 = delta == null ? 'El NS está en ' + fmtPct(r.ns, 1) + ', ' + metaTxt
      : 'El NS ' + dir + fmtPct(r.ns, 1) + ', ' + metaTxt;
    if (!r.carteras.length) {
      f2 = 'Causa no identificada: no hay datos por cartera para localizar la causa.';
    } else if (r.top.peso < UMBRAL_CONCENTRACION) {
      f2 = 'Causa no identificada: ninguna cartera concentra la mitad o más de las demoradas (la mayor, ' + r.top.nombre + ', concentra ' + fmt(r.top.peso, 1) + ' %).';
    } else {
      f2 = r.top.nombre + ' concentra ' + fmt(r.top.demoradas, 0) + ' de ' + fmt(r.demoradas, 0) + ' demoradas (' + fmt(r.top.peso, 1) + ' %).';
    }
    if (r.abandono >= r.limiteAbandono) {
      f3 = 'El abandono >5 s está en ' + fmtPct(r.abandono, 1) + ', sobre el límite del ' + fmtCorto(r.limiteAbandono) + ' %.';
    } else if (r.abandono >= r.limiteAbandono - 0.5) {
      f3 = 'El abandono >5 s está en ' + fmtPct(r.abandono, 1) + ', cerca del límite del ' + fmtCorto(r.limiteAbandono) + ' %.';
    } else if (r.faltan > 0) {
      f3 = 'Faltan ' + fmt(r.faltan, 0) + ' llamadas atendidas a tiempo para llegar a la meta del ' + fmt(r.meta, 0) + ' %.';
    } else {
      f3 = 'Meta del ' + fmt(r.meta, 0) + ' % alcanzada; el abandono >5 s está en ' + fmtPct(r.abandono, 1) + ', dentro del límite.';
    }
    return [f1, f2, f3];
  }

  // ---------- Sparkline SVG (patrón de dibujo de líneas del proyecto, sin librerías) ----------
  function sparkline(valores, meta, w, h) {
    w = w || 120; h = h || 36;
    var min = Math.min.apply(null, valores.concat([meta])), max = Math.max.apply(null, valores.concat([meta]));
    if (max - min < 0.5) { max = min + 0.5; }
    function X(i) { return (4 + i * (w - 8) / (valores.length - 1)).toFixed(1); }
    function Y(v) { return (h - 4 - (v - min) / (max - min) * (h - 8)).toFixed(1); }
    var pts = valores.map(function (v, i) { return X(i) + ',' + Y(v); }).join(' ');
    var yMeta = Y(meta), ultimo = valores[valores.length - 1];
    return '<svg class="lifeDirSpark" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Tendencia del NS: ' +
      valores.map(function (v) { return fmt(v, 1); }).join(', ') + '">' +
      '<line x1="0" y1="' + yMeta + '" x2="' + w + '" y2="' + yMeta + '" stroke="#eda100" stroke-width="1" stroke-dasharray="3 3"/>' +
      '<polyline points="' + pts + '" fill="none" stroke="#2a78d6" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<circle cx="' + X(valores.length - 1) + '" cy="' + Y(ultimo) + '" r="3" fill="#2a78d6"/></svg>';
  }

  // ---------- Render (DOM; consulta LifeFX.reducido en cada render, nunca lo cachea) ----------
  function reducido() {
    try { if (typeof LifeFX !== 'undefined' && LifeFX.reducido) return true; } catch (e) { /* sin LifeFX */ }
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function tit(d, suf) { return (d.titulo ? d.titulo + ' · ' : '') + suf; }
  function sinDatos(host) {
    host.appendChild(el('div', 'lifeDirAviso', 'Sin datos: LifeFX.direccion necesita { actual, anterior, carteras }.'));
  }
  function filaDelta(host, etiqueta, valorTxt, deltaTxt, sube, bueno, anteriorTxt) {
    var f = el('div', 'lifeDirFila'); f.appendChild(el('span', 'lifeDirEtiq', etiqueta));
    var v = el('span', 'lifeDirV', valorTxt); f.appendChild(v);
    var d = el('span', 'lifeDirDelta ' + (bueno == null ? '' : bueno ? 'lifeDirBien' : 'lifeDirMal'), (sube == null ? '' : sube ? '↑ ' : '↓ ') + deltaTxt);
    f.appendChild(d); f.appendChild(el('span', 'lifeDirAnt', anteriorTxt)); host.appendChild(f);
  }
  function mostrarDelta(host, d) {
    var r = calcular(d);
    host.appendChild(el('div', 'lifeDirTit', tit(d, 'NS y meta')));
    var kpi = el('div', 'lifeDirKpi');
    kpi.appendChild(el('div', 'lifeDirL', 'Nivel de servicio'));
    var big = el('div', 'lifeDirBig', fmtPct(r.ns, 1)); kpi.appendChild(big);
    var sub = el('div', 'lifeDirSub');
    if (r.deltaNs == null) {
      sub.appendChild(el('span', 'lifeDirAnt', 'sin periodo anterior'));
    } else {
      var flecha = r.deltaNs > 0.005 ? '↑' : r.deltaNs < -0.005 ? '↓' : '→';
      var cls = r.deltaNs > 0.005 ? 'lifeDirBien' : r.deltaNs < -0.005 ? 'lifeDirMal' : '';
      sub.appendChild(el('span', 'lifeDirDelta ' + cls, flecha + ' ' + fmtPts(r.deltaNs) + ' pts'));
      sub.appendChild(el('span', 'lifeDirAnt', ' anterior: ' + fmtPct(r.nsAnterior, 1) + (d.mesAnterior ? ' (' + d.mesAnterior + ')' : '')));
    }
    kpi.appendChild(sub);
    if (r.historiaNs.length >= 2) {
      var sp = document.createElement('div'); sp.className = 'lifeDirSparkWrap'; sp.innerHTML = sparkline(r.historiaNs, r.meta, 220, 40); kpi.appendChild(sp);
      var mesesTxt = 'línea punteada: meta ' + fmt(r.meta, 0) + ' %';
      if (d.meses && d.meses.length) mesesTxt = d.meses.join('  ') + ' · ' + mesesTxt;
      kpi.appendChild(el('div', 'lifeDirMeses', mesesTxt));
    }
    var cierre = el('div', 'lifeDirCierre' + (reducido() ? '' : ' lifeDirPulso'),
      r.faltan > 0 ? 'Faltan ' + fmt(r.faltan, 0) + ' llamadas atendidas a tiempo para llegar al ' + fmt(r.meta, 0) + ' %.' : 'Meta del ' + fmt(r.meta, 0) + ' % alcanzada.');
    kpi.appendChild(cierre);
    host.appendChild(kpi);
    var mini = el('div', 'lifeDirMini');
    var abAnt = r.abandonoAnterior, npsAnt = r.npsAnterior;
    filaDelta(mini, 'Abandono >5 s', fmtPct(r.abandono, 1),
      abAnt == null ? 'sin periodo anterior' : fmtPts(r.abandono - abAnt) + ' pts',
      abAnt == null ? null : r.abandono > abAnt, abAnt == null ? null : r.abandono < abAnt,
      abAnt == null ? '' : ' anterior: ' + fmtPct(abAnt, 1));
    filaDelta(mini, 'NPS', '+' + fmt(r.nps, 1),
      npsAnt == null ? 'sin periodo anterior' : fmtPts(r.nps - npsAnt) + ' pts',
      npsAnt == null ? null : r.nps > npsAnt, npsAnt == null ? null : r.nps > npsAnt,
      npsAnt == null ? '' : ' anterior: +' + fmt(npsAnt, 1));
    host.appendChild(mini);
    if (r.avisos.length) host.appendChild(el('div', 'lifeDirAviso', r.avisos.join(' ')));
  }
  function mostrarRanking(host, d) {
    var r = calcular(d);
    host.appendChild(el('div', 'lifeDirTit', tit(d, 'top 3 por contribución')));
    var t = el('table', 'lifeDirTabla');
    t.innerHTML = '<thead><tr><th>#</th><th>Cartera</th><th>NS</th><th>Demoradas (peso)</th><th>Aporte</th></tr></thead>';
    var tb = document.createElement('tbody');
    r.ranking.slice(0, 3).forEach(function (c, i) {
      var tr = document.createElement('tr');
      [[String(i + 1)], [c.nombre], [fmtPct(c.ns, 1)], [fmt(c.demoradas, 0) + ' (' + fmt(c.peso, 1) + ' %)'], [fmt(c.aporte, 2) + ' pts']].forEach(function (cell, j) {
        var td = document.createElement(j === 1 ? 'th' : 'td'); td.textContent = cell[0]; tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
    t.appendChild(tb); host.appendChild(t);
    // Nota con los nombres reales de los datos: la cartera con peor NS fuera del top 3, si la hay.
    var fueraTop3 = r.ranking.slice(3), peor = null;
    fueraTop3.forEach(function (c) { if (!peor || c.ns < peor.ns) peor = c; });
    var nota = 'Aporte i = demoradas_i / ofrecidas_global × 100. Suma de las ' + r.carteras.length + ' carteras: ' + fmt(r.sumaAportes, 2) + ' pts = 100 − ' + fmt(r.ns, 2) + ' (redondeo a 2 decimales: ±0,02 pts). Ordenado por aporte, no por NS.';
    if (peor) nota += ' ' + peor.nombre + ' tiene el peor NS (' + fmt(peor.ns, 1) + ' %) pero solo ' + fmt(peor.ofrecidas, 0) + ' ofrecidas y aporte ' + fmt(peor.aporte, 2) + ', así que queda fuera del top 3.';
    host.appendChild(el('div', 'lifeDirNota', nota));
  }
  function mostrarNarrativa(host, d, segundo) {
    var r = calcular(d), frases = narrativa(r, d);
    host.appendChild(el('div', 'lifeDirTit', tit(d, 'narrativa automática')));
    var ol = el('ol', 'lifeDirFrases');
    frases.forEach(function (f) { var li = document.createElement('li'); li.textContent = f; ol.appendChild(li); });
    host.appendChild(ol);
    if (segundo) {
      var r2 = calcular(segundo), f2 = narrativa(r2, segundo);
      host.appendChild(el('div', 'lifeDirTit', tit(segundo, 'rama sin concentración')));
      var ol2 = el('ol', 'lifeDirFrases');
      f2.forEach(function (f) { var li = document.createElement('li'); li.textContent = f; ol2.appendChild(li); });
      host.appendChild(ol2);
    }
  }
  function mostrar(host, cual, d, segundo) {
    if (!host || typeof document === 'undefined') return;
    host.textContent = '';
    if (!d || !d.actual) { sinDatos(host); return; }
    if (cual === 'direccion-ranking') mostrarRanking(host, d);
    else if (cual === 'direccion-narrativa') mostrarNarrativa(host, d, segundo);
    else mostrarDelta(host, d);
  }
  // Paquete completo en un host (uso en la app real): delta + ranking + narrativa.
  function renderizar(host, d) {
    if (!host || typeof document === 'undefined') return;
    host.textContent = '';
    if (!d || !d.actual) { sinDatos(host); return; }
    ['direccion-delta', 'direccion-ranking', 'direccion-narrativa'].forEach(function (cual) {
      var sec = document.createElement('section'); sec.className = 'lifeDirSec'; mostrar(sec, cual, d); host.appendChild(sec);
    });
  }

  var API = { calcular: calcular, narrativa: narrativa, ranking: function (d) { return calcular(d).ranking; },
    sparkline: sparkline, mostrar: mostrar, renderizar: renderizar, fmt: fmt,
    UMBRAL_CONCENTRACION: UMBRAL_CONCENTRACION };
  if (typeof LifeFX !== 'undefined') LifeFX.direccion = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

  // Registro en el catálogo (titulo/para/costo/descripcion en la misma línea del registro).
  if (typeof LifeFX !== 'undefined' && LifeFX.efecto) {
    LifeFX.efecto('direccion-delta', { titulo: 'Dirección: delta y meta bajo la cifra', para: ['direccion'], costo: 'muy bajo', descripcion: 'Flecha y cambio en puntos contra el periodo anterior, valor anterior, mini-tendencia y cuántas llamadas faltan para la meta.', aplicar: function (c) {
      var root = (c && c.svg && c.svg.closest) ? (c.svg.closest('.panel') || document) : document;
      [].forEach.call(root.querySelectorAll('[data-direccion]'), function (host) {
        try { var d = JSON.parse(host.getAttribute('data-direccion') || 'null'); if (!d) return; mostrar(host, 'direccion-delta', d); } catch (e) { /* sin datos válidos: no se renderiza */ }
      });
    } });
    LifeFX.efecto('direccion-ranking', { titulo: 'Dirección: ranking por contribución', para: ['direccion'], costo: 'muy bajo', descripcion: 'Top 3 de carteras por aporte en puntos al NS global (volumen × brecha), no por el NS peor; los aportes suman 100 − NS.', aplicar: function (c) {
      var root = (c && c.svg && c.svg.closest) ? (c.svg.closest('.panel') || document) : document;
      [].forEach.call(root.querySelectorAll('[data-direccion]'), function (host) {
        try { var d = JSON.parse(host.getAttribute('data-direccion') || 'null'); if (!d) return; mostrar(host, 'direccion-ranking', d); } catch (e) { /* sin datos válidos: no se renderiza */ }
      });
    } });
    LifeFX.efecto('direccion-narrativa', { titulo: 'Dirección: narrativa automática', para: ['direccion'], costo: 'muy bajo', descripcion: 'Tres frases deterministas con plantillas y números ya calculados; si ninguna cartera concentra la mitad de las demoradas dice causa no identificada.', aplicar: function (c) {
      var root = (c && c.svg && c.svg.closest) ? (c.svg.closest('.panel') || document) : document;
      [].forEach.call(root.querySelectorAll('[data-direccion]'), function (host) {
        try { var d = JSON.parse(host.getAttribute('data-direccion') || 'null'); if (!d) return; mostrar(host, 'direccion-narrativa', d); } catch (e) { /* sin datos válidos: no se renderiza */ }
      });
    } });
  }
  if (typeof document !== 'undefined') {
    var s = document.createElement('style');
    s.textContent =
      '.lifeDirTit{font:600 12px Inter,system-ui,sans-serif;color:#586579;text-transform:uppercase;letter-spacing:.05em;margin:2px 0 8px}' +
      '.lifeDirKpi{border:1px solid #dde3ea;border-radius:10px;padding:10px 12px}' +
      '.lifeDirL{font-size:11px;letter-spacing:.05em;text-transform:uppercase;color:#586579}' +
      '.lifeDirBig{font-family:"Space Grotesk",system-ui,sans-serif;font-size:30px;font-weight:700;font-variant-numeric:tabular-nums}' +
      '.lifeDirSub{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}' +
      '.lifeDirDelta{font-weight:600}.lifeDirBien{color:#0f8a5f}.lifeDirMal{color:#e34948}' +
      '.lifeDirAnt{font-size:12px;color:#586579}.lifeDirSparkWrap{margin-top:6px}.lifeDirSpark{max-width:100%}' +
      '.lifeDirMeses{font-size:10.5px;color:#586579;margin-top:2px}' +
      '.lifeDirCierre{margin-top:8px;font-weight:600;font-size:13px}' +
      '.lifeDirPulso{animation:lifeDirPulso 2.4s ease-in-out infinite}@keyframes lifeDirPulso{0%,100%{opacity:1}50%{opacity:.55}}' +
      '.lifeDirMini{margin-top:10px;display:flex;flex-direction:column;gap:6px}' +
      '.lifeDirFila{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;font-size:13px}' +
      '.lifeDirEtiq{color:#586579}.lifeDirV{font-weight:700;font-variant-numeric:tabular-nums}' +
      '.lifeDirTabla{width:100%;border-collapse:collapse;font-size:12.5px}.lifeDirTabla th,.lifeDirTabla td{padding:5px 6px;text-align:left;border-bottom:1px solid #dde3ea;font-variant-numeric:tabular-nums;white-space:nowrap}.lifeDirTabla th:nth-child(2),.lifeDirTabla td:nth-child(2){white-space:normal}.lifeDirTabla thead th{color:#586579;font-size:11px;text-transform:uppercase;letter-spacing:.04em}' +
      '.lifeDirNota{margin-top:8px;font-size:12px;color:#586579}' +
      '.lifeDirFrases{margin:0;padding-left:20px;font-size:13.5px;display:flex;flex-direction:column;gap:6px}' +
      '.lifeDirAviso{margin-top:8px;font-size:12px;color:#a35b00}' +
      '.lifeDirSec{margin-bottom:14px}' +
      'body.noanim .lifeDirPulso,body.noanim .lifeDirSpark{animation:none!important}';
    document.head.appendChild(s);
  }
})();

// ---- efectos/divergentes.js ----
// Barras divergentes: cada lado crece desde la línea central hacia fuera, en
// oleada de arriba abajo (como el demo).
LifeFX.efecto('divergentes', { titulo: 'Desde el centro', para: ['barras-divergentes'], costo: 'bajo', descripcion: 'Cada lado crece desde la línea central hacia fuera; el balance se lee de un vistazo.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxDivergentes) return; svg.__fxDivergentes = 1;
  [].forEach.call(svg.querySelectorAll('[data-divergente]'), function (r) {
    var i = +r.getAttribute('data-i') || 0, izq = r.getAttribute('data-divergente') === 'izq';
    r.style.transformBox = 'fill-box'; r.style.transformOrigin = izq ? 'right center' : 'left center';
    r.style.animation = 'lifeDivergente .8s cubic-bezier(.3,.7,.3,1) ' + (i * 0.1).toFixed(2) + 's both';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeDivergente{from{transform:scaleX(0)}to{transform:scaleX(1)}}'; document.head.appendChild(s); })();

// ---- efectos/dona-barrido.js ----
// Dona con barrido: las rebanadas se dibujan en barrido escalonado y el
// número del centro cuenta hasta su valor.
// La muestra es el DRAW 'arcos' de la galería (dona de 4 rebanadas); la
// geometría de cada rebanada se lee de su 'd' (formato de arc()).
(function () {
  function easeOutCubic(p) { return 1 - Math.pow(1 - p, 3); }
  function sector(cx, cy, r0, r1, a0, a1) {
    if (a1 - a0 <= 0.001 || r1 <= 0) return '';
    var la = (a1 - a0) > Math.PI ? 1 : 0;
    function p(r, a) { return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1); }
    if (r0 <= 0.5) return 'M' + cx + ',' + cy + ' L' + p(r1, a0) + ' A' + r1 + ',' + r1 + ' 0 ' + la + ' 1 ' + p(r1, a1) + ' Z';
    return 'M' + p(r1, a0) + ' A' + r1 + ',' + r1 + ' 0 ' + la + ' 1 ' + p(r1, a1) + ' L' + p(r0, a1) + ' A' + r0 + ',' + r0 + ' 0 ' + la + ' 0 ' + p(r0, a0) + ' Z';
  }
  function parseSector(d) {
    var m = /M([\d.e-]+),([\d.e-]+) A([\d.e-]+),[\d.e-]+ 0 \d 1 ([\d.e-]+),([\d.e-]+) L([\d.e-]+),([\d.e-]+) A([\d.e-]+),/.exec(d || '');
    if (!m) return null;
    return { x0: +m[1], y0: +m[2], r1: +m[3], x1: +m[4], y1: +m[5], r0: +m[8] };
  }
  var anims = [];
  LifeFX.efecto('dona-barrido', { titulo: 'Barrido de dona', para: ['arcos'], costo: 'bajo', descripcion: 'Las rebanadas se dibujan en barrido escalonado y el número del centro cuenta hasta su valor.', aplicar: function (c) {
    var u = c.u, svg = c.svg;
    if (svg.__fxDonaBarrido) return; svg.__fxDonaBarrido = 1;
    if (c.FX.reducido) return;
    var ctr = u.center(c.marks, svg), cx = ctr[0], cy = ctr[1], gajos = [];
    c.marks.forEach(function (m, i) {
      var p = parseSector(m.getAttribute('d')); if (!p) return;
      var a0 = Math.atan2(p.y0 - cy, p.x0 - cx), a1 = Math.atan2(p.y1 - cy, p.x1 - cx);
      if (a1 <= a0) a1 += Math.PI * 2;
      gajos.push({ m: m, d0: m.getAttribute('d'), cx: cx, cy: cy, r0: p.r0, r1: p.r1, a0: a0, a1: a1, delay: i * 0.12, dur: 0.9 });
      m.setAttribute('d', '');
    });
    if (!gajos.length) return;
    var num = null, total = 0;
    [].forEach.call(svg.querySelectorAll('text'), function (t) {
      var fs = parseFloat(t.getAttribute('font-size') || '0'), m2 = /^(\d+(?:[.,]\d+)?)\s*%?$/.exec((t.textContent || '').trim());
      if (fs >= 18 && m2 && !num) { num = t; total = parseFloat(m2[1].replace(',', '.')); }
    });
    if (num) num.textContent = '0 %';
    anims.push({ svg: svg, u: u, gajos: gajos, num: num, total: total, t: 0 });
  } });
  function final(a) {
    a.gajos.forEach(function (g) { g.m.setAttribute('d', g.d0); });
    if (a.num) a.num.textContent = (a.total % 1 ? a.total.toFixed(1).replace('.', ',') : String(a.total)) + ' %';
  }
  LifeFX.tick(function (dt) {
    for (var i = anims.length - 1; i >= 0; i--) {
      var a = anims[i];
      if (!a.svg.isConnected) { anims.splice(i, 1); continue; }
      if (!a.u.vis(a.svg)) continue;
      a.t += dt;
      var todo = false;
      a.gajos.forEach(function (g) {
        var q = Math.max(0, Math.min(1, (a.t - g.delay) / g.dur));
        g.m.setAttribute('d', sector(g.cx, g.cy, g.r0, g.r1, g.a0, g.a0 + (g.a1 - g.a0) * easeOutCubic(q)));
        if (q < 1) todo = true;
      });
      if (a.num) a.num.textContent = (a.total * easeOutCubic(Math.min(1, a.t / 1.3))).toFixed(a.total % 1 ? 1 : 0).replace('.', ',') + ' %';
      if (!todo) { final(a); anims.splice(i, 1); }
    }
  });
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    var alReducir = function () { if (!mq.matches) return; anims.forEach(function (a) { final(a); }); anims.length = 0; };
    if (mq.addEventListener) mq.addEventListener('change', alReducir); else if (mq.addListener) mq.addListener(alReducir);
  }
})();

// ---- efectos/dorling-mundial.js ----
// NUEVO · Cartograma de Dorling: los círculos crecen desde cero, los grandes
// primero, y el mayor respira. El DRAW marca cada círculo con
// data-mapa="nodo" y data-v; el anillo del mayor lleva data-mapa="pulso".
LifeFX.efecto('dorling-mundial', { titulo: 'Dorling creciente', para: ['dorling-mundial'], costo: 'bajo', descripcion: 'Los círculos crecen desde cero, los grandes primero; el mayor respira.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxDorlingMundial) return; svg.__fxDorlingMundial = 1;
  var nodos = [].slice.call(svg.querySelectorAll('[data-mapa="nodo"]'));
  if (!nodos.length) return;
  nodos.sort(function (a, b) { return (+b.getAttribute('data-v') || 0) - (+a.getAttribute('data-v') || 0); });
  nodos.forEach(function (n, i) {
    n.style.transformBox = 'fill-box'; n.style.transformOrigin = 'center';
    n.style.animation = 'lifeDorlingMundialIn .7s cubic-bezier(.34,1.56,.64,1) ' + (i * 0.12).toFixed(2) + 's both';
  });
  var mayor = nodos[0];
  if (mayor) mayor.style.animation += ', lifeDorlingMundialRespira 3.2s ease-in-out 1s infinite';
  var pulso = svg.querySelector('[data-mapa="pulso"]');
  if (pulso) pulso.setAttribute('class', 'lifePulse');
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeDorlingMundialIn{from{transform:scale(0)}to{transform:scale(1)}}@keyframes lifeDorlingMundialRespira{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}'; document.head.appendChild(s); })();

// ---- efectos/dumbbell.js ----
// Dumbbell: la línea se dibuja de antes a ahora y los dos puntos aparecen en
// orden; las filas con más cambio se dibujan primero (como el demo).
LifeFX.efecto('dumbbell', { titulo: 'Línea que se estira', para: ['dumbbell'], costo: 'bajo', descripcion: 'La línea se dibuja de antes a ahora y los puntos aparecen en orden; más cambio, antes.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxDumbbell) return; svg.__fxDumbbell = 1;
  [].forEach.call(svg.querySelectorAll('[data-dumbbell="linea"]'), function (l) {
    var i = +l.getAttribute('data-i') || 0;
    l.style.strokeDasharray = '100'; l.style.strokeDashoffset = '100';
    l.style.animation = 'lifeDumbLinea 1s ease-out ' + (i * 0.12).toFixed(2) + 's both';
  });
  [].forEach.call(svg.querySelectorAll('[data-dumbbell="antes"]'), function (p) {
    var i = +p.getAttribute('data-i') || 0;
    p.style.opacity = '0'; p.style.animation = 'lifeDumbPunto .4s ease-out ' + (0.15 + i * 0.12).toFixed(2) + 's both';
  });
  [].forEach.call(svg.querySelectorAll('[data-dumbbell="ahora"]'), function (p) {
    var i = +p.getAttribute('data-i') || 0;
    p.style.opacity = '0'; p.style.animation = 'lifeDumbPunto .4s ease-out ' + (0.45 + i * 0.12).toFixed(2) + 's both';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeDumbLinea{to{stroke-dashoffset:0}}@keyframes lifeDumbPunto{from{opacity:0}to{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/eco-linea.js ----
// Ecos fantasma de la línea: copias tenues de un tramo de la serie aparecen y se
// apagan en secuencia, derivando levemente hacia arriba. Las zonas de mayor valor
// generan ecos con más frecuencia, más largos y que duran más. La línea se muestrea
// una sola vez al aplicar (nunca getPointAtLength por cuadro) para no lastrar fps.
(function () {
  var ecos = [];
  LifeFX.efecto('eco-linea', { titulo: 'Eco de la línea', para: ['lineas'], costo: 'bajo', descripcion: 'Copias fantasma de tramos de la línea aparecen y se desvanecen; las zonas de mayor valor generan ecos más a menudo y más largos.', aplicar: function (c) {
    var u = c.u;
    c.marks.forEach(function (p) {
      var L = 0; try { L = p.getTotalLength(); } catch (e) { return; }
      if (L < 60) return;
      var N = 120, xs = [], ys = [], i, pt, yMin = 1e9, yMax = -1e9;
      for (i = 0; i <= N; i++) { pt = p.getPointAtLength(L * i / N); xs.push(pt.x); ys.push(pt.y); if (pt.y < yMin) yMin = pt.y; if (pt.y > yMax) yMax = pt.y; }
      var span = Math.max(1, yMax - yMin);
      var M = 28, ws = [];
      for (i = 0; i < M; i++) { var q = ys[Math.round(i / (M - 1) * N)]; ws.push(0.15 + (yMax - q) / span); }
      ecos.push({ svg: c.svg, p: p, L: L, N: N, xs: xs, ys: ys, ws: ws, yMax: yMax, span: span, col: p.getAttribute('stroke') || '#2a78d6', w: (+p.getAttribute('stroke-width') || 2) + 0.6, acc: Math.random() * 0.5, list: [], layer: u.layer(c.svg) });
    });
  } });
  LifeFX.tick(function (dt) {
    for (var i = ecos.length - 1; i >= 0; i--) {
      var q = ecos[i];
      if (!q.p.isConnected) { ecos.splice(i, 1); continue; }
      if (!LifeFX.u.vis(q.svg)) continue;
      q.acc += dt;
      if (q.acc >= 0.85 && q.list.length < 6) {
        q.acc = 0;
        var k = LifeFX.u.wpick(q.ws);
        var fi = Math.round(k / 27 * q.N), v = Math.max(0, Math.min(1, (q.yMax - q.ys[fi]) / q.span));
        var half = Math.round(q.N * (0.05 + 0.10 * v));
        var a = Math.max(0, fi - half), b = Math.min(q.N, fi + half);
        var d = '', j;
        for (j = a; j <= b; j += 2) { d += (j === a ? 'M' : ' L') + q.xs[j].toFixed(1) + ' ' + q.ys[j].toFixed(1); }
        var el = LifeFX.u.mk('path', { d: d, fill: 'none', stroke: q.col, 'stroke-width': q.w, 'stroke-linecap': 'round', opacity: 0.45 });
        q.layer.appendChild(el);
        q.list.push({ el: el, t: 0, life: 0.9 + 0.7 * v });
      }
      for (var m = q.list.length - 1; m >= 0; m--) {
        var e = q.list[m]; e.t += dt;
        if (e.t >= e.life) { if (e.el.parentNode) e.el.parentNode.removeChild(e.el); q.list.splice(m, 1); continue; }
        var f = e.t / e.life;
        e.el.setAttribute('opacity', (0.45 * (1 - f)).toFixed(2));
        e.el.setAttribute('transform', 'translate(0 ' + (-e.t * 9).toFixed(1) + ')');
        e.el.setAttribute('stroke-width', (q.w + f * 1.6).toFixed(1));
      }
    }
  });
})();

// ---- efectos/embudo-perdida.js ----
// NEGOCIO · Embudo con pérdida: las etapas caen en cascada; la etiqueta de pérdida se
// despliega entre etapas; dos embudos lado a lado (actual vs anterior).
// Tipo 'embudo': YA EXISTE en TIPOS y el clasificador sí detecta el embudo, así que este
// efecto se activa con data-fx="embudo:embudo-perdida" o por el tipo. NO necesita DRAW
// nuevo: reutiliza DRAW['embudo'] de la galería.
// Las etapas llegan en c.marks (paths del embudo); si la gráfica marca las etiquetas de
// pérdida con data-embudo="perdida" (como la demo), estas se despliegan con retraso.
LifeFX.efecto('embudo-perdida', { titulo: 'Embudo con pérdida', para: ['embudo'], costo: 'bajo', descripcion: 'Las etapas caen en cascada; la etiqueta de pérdida se despliega entre etapas; dos embudos lado a lado (actual vs anterior).', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxEmbudoPerdida) return; svg.__fxEmbudoPerdida = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var etapas = svg.querySelectorAll('[data-embudo="etapa"]');
  if (!etapas.length) etapas = c.marks;
  [].forEach.call(etapas, function (p, i) {
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
    p.style.animation = 'lifeEmbudoCae .6s cubic-bezier(.2,.8,.2,1) ' + (i * 0.25).toFixed(2) + 's both';
  });
  [].forEach.call(svg.querySelectorAll('[data-embudo="perdida"]'), function (t) {
    t.style.animation = 'lifeEmbudoPerdida .5s ease-out 1.9s both';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeEmbudoCae{from{transform:translateY(-24px);opacity:0}to{transform:translateY(0);opacity:1}}@keyframes lifeEmbudoPerdida{from{opacity:0}to{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/en-vivo.js ----
// Indicador "EN VIVO · consultado HH:MM (hace N min)" junto al subtítulo (#sub). Los datos no se refrescan solos.
LifeFX.global('en-vivo', { descripcion: 'Punto verde que late con la hora de la consulta.', iniciar: function () {
  var t0 = new Date();
  function tick() { var b = document.getElementById('liveB'); if (!b) return; var m = Math.floor((new Date() - t0) / 60000), hh = t0.getHours(), mm = t0.getMinutes(); b.textContent = 'EN VIVO · consultado ' + (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm + (m ? ' (hace ' + m + ' min)' : ''); }
  var sub = document.getElementById('sub'); if (!sub || document.getElementById('liveB')) return;
  var b = document.createElement('span'); b.id = 'liveB'; b.className = 'liveB'; b.setAttribute('aria-hidden', 'true'); sub.parentNode.insertBefore(b, sub.nextSibling); tick(); setInterval(tick, 30000);
  var s = document.createElement('style'); s.textContent =
    '.liveB{display:inline-flex;align-items:center;gap:6px;margin-left:10px;font-size:11px;font-weight:700;color:#0f8a5f;letter-spacing:.02em;white-space:nowrap}' +
    '.liveB::before{content:"";width:8px;height:8px;border-radius:50%;background:#1baf7a;animation:lifeDot 1.6s ease-in-out infinite}@keyframes lifeDot{0%,100%{box-shadow:0 0 0 0 rgba(27,175,122,.6)}50%{box-shadow:0 0 0 6px rgba(27,175,122,0)}}' +
    '.kpi .spark circle,.scc .scsp circle{transform-box:fill-box;transform-origin:center;animation:lifeBeat 1.6s ease-in-out infinite}@keyframes lifeBeat{0%,100%{transform:scale(1)}50%{transform:scale(1.8)}}';
  document.head.appendChild(s);
} });

// ---- efectos/enjambre.js ----
// Enjambre: los puntos entran en oleada, extremos primero; la zona densa respira y la meta late.
// Tipo 'enjambre': el clasificador NO detecta este tipo (lo vería como 'dispersion'),
// así que solo se activa con data-fx explícito: data-fx="enjambre". El DRAW marca los
// puntos con data-enjambre="punto" (data-valor), la zona densa con data-enjambre="densa"
// y la meta con data-enjambre="meta".
LifeFX.efecto('enjambre', { titulo: 'Enjambre en oleada', para: ['enjambre'], costo: 'bajo', descripcion: 'Los puntos entran en oleada, extremos primero; la zona densa respira y la meta late.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxEnjambre) return; svg.__fxEnjambre = 1;
  var pts = [].slice.call(svg.querySelectorAll('[data-enjambre="punto"]'));
  var maxDev = 1;
  pts.forEach(function (p) { var d = Math.abs((+p.getAttribute('data-valor') || 88) - 88); if (d > maxDev) maxDev = d; });
  pts.forEach(function (p) {
    var dev = Math.abs((+p.getAttribute('data-valor') || 88) - 88);
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
    p.style.animation = 'lifeEnjambreIn .55s cubic-bezier(.34,1.56,.64,1) ' + ((1 - dev / maxDev) * 0.7).toFixed(2) + 's both';
  });
  var densa = svg.querySelector('[data-enjambre="densa"]');
  if (densa) densa.style.animation = 'lifeEnjambreRespira 4s ease-in-out 1s infinite';
  var meta = svg.querySelector('[data-enjambre="meta"]');
  if (meta) meta.style.animation = 'lifeEnjambreMeta 3s ease-in-out 1s infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeEnjambreIn{from{opacity:0;transform:scale(.3)}to{opacity:1;transform:scale(1)}}@keyframes lifeEnjambreRespira{0%,100%{opacity:.55}50%{opacity:.95}}@keyframes lifeEnjambreMeta{0%,100%{opacity:.5}50%{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/entrada.js ----
// Animaciones de entrada para todas las gráficas SVG y cifras del data app.
// Módulo independiente: observa lo que la app dibuja y lo anima; no cambia datos ni lógica.
// Entrada: al cargar y al filtrar, barras crecen desde su eje, líneas se dibujan, puntos rebotan, gajos giran y cifras cuentan.
// Contador: el conteo de cifras vive aquí (countUp, dentro del global 'entrada') y se expone
// como LifeFX.contador cuando el global arranca. El registro existe para que el catálogo sea
// veraz: FX.decorar nunca lo invoca (solo corre sobre SVG); en vivo el conteo corre por el
// scan de este mismo archivo y el hook de cifras de la galería.
LifeFX.efecto('contador', { titulo: 'Contador', para: ['cifras'], costo: 'muy bajo', descripcion: 'Anima la parte numérica de una cifra conservando su formato.', aplicar: function (c) {
  var root = (c && c.svg && c.svg.closest) ? (c.svg.closest('.panel') || document) : document;
  [].forEach.call(root.querySelectorAll('.kpi .v, .scv, .gv .v, .big, .kv'), function (el) { if (LifeFX.contador) LifeFX.contador(el); });
} });
LifeFX.global('entrada', { descripcion: 'Animación de entrada de cada gráfica y conteo de cifras.', iniciar: function (FX) {
  'use strict';
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg', first = true, MAXD = 0.7;
  setTimeout(function () { first = false; }, 3500);
  function quiet() { return document.body.classList.contains('noanim') || document.getElementById('gOverlay'); }
  function dur(a, b) { return first ? a : b; }

  function animSvg(svg) {
    if (svg.__an || !svg.closest || !svg.closest('.panel') || svg.closest('.tip')) return;
    svg.__an = 1;
    var marks = svg.querySelectorAll('rect,path,circle,line,polyline,polygon,text');
    var n = 0, bars = 0, k = Math.max(1, marks.length);
    var step = Math.min(0.035, MAXD / k);
    [].forEach.call(marks, function (m) {
      var tag = m.tagName.toLowerCase(), st = m.style, d = (n++ * step).toFixed(3) + 's';
      if (m.getAttribute('stroke') === '#e8ecf2' || m.classList.contains('noan')) return; // cuadrícula: fija
      if (tag === 'rect') {
        var w = +m.getAttribute('width') || 0, h = +m.getAttribute('height') || 0;
        if (w <= 0 || h <= 0) return;
        bars++;
        var horiz = w > h * 1.6 && h < 40;
        st.transformBox = 'fill-box'; st.transformOrigin = horiz ? 'left center' : 'center bottom';
        st.animation = (horiz ? 'anGrowX ' : 'anGrowY ') + dur(0.7, 0.4) + 's cubic-bezier(.2,.9,.25,1.15) ' + d + ' both';
      } else if (tag === 'circle') {
        st.transformBox = 'fill-box'; st.transformOrigin = 'center';
        st.animation = 'anPop ' + dur(0.55, 0.35) + 's cubic-bezier(.3,1.6,.5,1) ' + d + ' both';
      } else if (tag === 'path' || tag === 'polyline' || tag === 'line') {
        var fill = m.getAttribute('fill'), stroke = m.getAttribute('stroke');
        if ((fill === 'none' || tag === 'line') && stroke && stroke !== 'none' && !m.getAttribute('stroke-dasharray')) {
          var len = 0; try { len = m.getTotalLength ? m.getTotalLength() : 0; } catch (e) { len = 0; }
          if (len > 4) { st.strokeDasharray = len; st.strokeDashoffset = len; st.animation = 'anDraw ' + dur(1.1, 0.6) + 's ease-out ' + d + ' forwards'; return; }
        }
        if (/A[\d.]/.test(m.getAttribute('d') || '')) { // gajos de dona / radial
          st.transformBox = 'view-box'; var c = center(m.ownerSVGElement);
          st.transformOrigin = c; st.animation = 'anSpin ' + dur(0.8, 0.45) + 's cubic-bezier(.2,.8,.2,1) ' + d + ' both';
        } else st.animation = 'anFade ' + dur(0.7, 0.35) + 's ease-out ' + d + ' both';
      } else if (tag === 'text') {
        st.animation = 'anFade ' + dur(0.5, 0.3) + 's ease-out ' + (parseFloat(d) + 0.25).toFixed(2) + 's both';
      } else st.animation = 'anFade .5s ease-out ' + d + ' both';
    });
  }
  function center(svg) { var w = +svg.getAttribute('width') || 200, h = +svg.getAttribute('height') || 200; return (w / 2) + 'px ' + (h / 2) + 'px'; }

  // Formato español de cifras (decisión 5): miles con punto, decimal con coma.
  // parseES entiende "12.345" (= 12345) y "87,5" (= 87.5) y, por compatibilidad con
  // textos heredados, el anglosajón "12,345" / "87.5": con los dos separadores el último
  // es el decimal; con uno solo, 3 dígitos tras punto = miles ("12.345"), 1-2 = decimal
  // ("87.5"); la coma sola siempre es decimal ("87,5"). Devuelve { val, dec, miles } o null.
  function parseES(raw) {
    if (raw == null) return null;
    var s = String(raw).trim(), mm = s.match(/-?[\d.,]*\d/);
    if (!mm) return null; s = mm[0];
    var neg = s.charAt(0) === '-'; if (neg || s.charAt(0) === '+') s = s.slice(1);
    var ld = s.lastIndexOf('.'), lc = s.lastIndexOf(','), decSep = null, miles = false, dec = 0, ent;
    if (ld >= 0 && lc >= 0) { decSep = ld > lc ? '.' : ','; miles = true; }
    else if (lc >= 0) { decSep = ','; }
    else if (ld >= 0) {
      var tras = s.length - ld - 1;
      if (s.split('.').length > 2 || (tras === 3 && s.slice(0, ld) !== '0')) miles = true; // miles: "12.345", "1.234.567"
      else decSep = '.'; // decimal heredado: "87.5", "1.25"
    }
    if (decSep) { var pp = s.split(decSep); dec = (pp[1] || '').length; ent = pp[0].replace(/[.,]/g, '') + '.' + (pp[1] || ''); }
    else ent = s.replace(/[.,]/g, '');
    var val = parseFloat((neg ? '-' : '') + ent);
    if (!isFinite(val)) return null;
    return { val: val, dec: dec, miles: miles };
  }
  // fmtES: número → texto español con `dec` decimales; `group` pone punto de miles.
  function fmtES(n, dec, group) {
    var neg = n < 0, a = Math.abs(n), f = a.toFixed(dec == null ? 1 : dec), p = f.split('.');
    var ent = group ? p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') : p[0];
    return (neg ? '-' : '') + ent + (p[1] ? ',' + p[1] : '');
  }

  // Contador: anima la parte numérica de una cifra conservando su formato ("$42 K", "87,5 %", "12.345").
  function countUp(elm) {
    if (FX.mapa.cifras === 'odometro' || (elm.getAttribute && elm.getAttribute('data-fx-num') === 'odometro')) { if (FX.odometro) FX.odometro(elm); return; }
    if (FX.mapa.cifras === 'numero-tiembla' || (elm.getAttribute && elm.getAttribute('data-fx-num') === 'numero-tiembla')) { if (FX.tiembla) FX.tiembla(elm); return; }
    if (FX.mapa.cifras === 'alarma-numero' || (elm.getAttribute && elm.getAttribute('data-fx-num') === 'alarma-numero')) { if (FX.alarma) FX.alarma(elm); return; }
    if (FX.mapa.cifras === 'brillo-numero' || (elm.getAttribute && elm.getAttribute('data-fx-num') === 'brillo-numero')) { if (FX.brilloNum) FX.brilloNum(elm); return; }
    if (FX.mapa.cifras === 'semaforo' || (elm.getAttribute && elm.getAttribute('data-fx-num') === 'semaforo')) { if (FX.semaforo) FX.semaforo(elm.closest('[data-semaforo]') || elm.closest('.kpis') || elm.parentNode); return; }
    if (FX.mapa.cifras === 'no') return;
    if (elm.__cu) return; var txt = elm.textContent;
    if (/\d+:\d{2}/.test(txt)) return; // tiempo ("7:30"): no se cuenta, se queda como tiempo
    var m = txt.match(/-?\d(?:[\d.,]*\d)?/);
    if (!m) return; elm.__cu = 1;
    var raw = m[0], par = parseES(raw);
    if (!par || !isFinite(par.val) || par.val === 0) return;
    var val = par.val, dec = par.dec, group = par.miles || Math.abs(val) >= 10000;
    var pre = txt.slice(0, m.index), post = txt.slice(m.index + raw.length), t0 = null, D = dur(900, 450);
    function f(now) {
      if (!elm.isConnected || elm.textContent.indexOf(pre) !== 0) return; // la app ya lo redibujó
      if (document.body.classList.contains('noanim')) { elm.textContent = txt; return; } // reducir movimiento (también en vivo): salta al valor final
      if (t0 == null) t0 = now; var p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3);
      elm.textContent = pre + fmtES(val * e, dec, group) + post;
      if (p < 1) requestAnimationFrame(f); else elm.textContent = txt;
    }
    requestAnimationFrame(f);
  }
  FX.contador = countUp; // expone el conteo como LifeFX.contador (lo usa el efecto 'contador')

  var CNT = '.kpi .v,.scv,.gv .v,.big,.kv';
  function scan(node) {
    if (node.nodeType !== 1) return;
    // Títulos con texto curvo: se activan aunque haya reduced-motion (el efecto
    // nace estático en offset 0 y el motor retoma solo al quitarse; si el scan
    // los saltara por quiet(), un título ya dibujado nunca arrancaría).
    if (FX.textoCurvo) {
      if (node.matches && node.matches('[data-texto-curvo]')) FX.textoCurvo(node);
      if (node.querySelectorAll) [].forEach.call(node.querySelectorAll('[data-texto-curvo]'), function (h) { FX.textoCurvo(h); });
    }
    if (quiet()) return;
    if (node.namespaceURI === NS && node.tagName.toLowerCase() === 'svg') animSvg(node);
    if (node.querySelectorAll) {
      [].forEach.call(node.querySelectorAll('svg'), animSvg);
      if (node.matches && node.matches(CNT)) countUp(node);
      [].forEach.call(node.querySelectorAll(CNT), countUp);
    }
  }
  var css = document.createElement('style');
  css.textContent =
    '@keyframes anGrowY{from{transform:scaleY(0)}to{transform:scaleY(1)}}' +
    '@keyframes anGrowX{from{transform:scaleX(0)}to{transform:scaleX(1)}}' +
    '@keyframes anPop{0%{transform:scale(0);opacity:0}60%{opacity:1}100%{transform:scale(1)}}' +
    '@keyframes anDraw{to{stroke-dashoffset:0}}' +
    '@keyframes anFade{from{opacity:0}to{opacity:1}}' +
    '@keyframes anSpin{from{transform:rotate(-40deg) scale(.6);opacity:0}to{transform:none;opacity:1}}' +
    '.panel .body>svg rect:not(.hit),.panel .body>svg circle,.panel .body>svg path,.panel .body>svg{animation:none}' +
    '.sc .scc,.np,.kpi{animation:anRise .5s cubic-bezier(.2,.8,.2,1) both}' +
    '.sc .scc:nth-child(2),.np:nth-child(2){animation-delay:.06s}.sc .scc:nth-child(3),.np:nth-child(3){animation-delay:.12s}.sc .scc:nth-child(4),.np:nth-child(4){animation-delay:.18s}' +
    '@keyframes anRise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}' +
    '.panel{transition:box-shadow .2s,transform .2s}.panel:hover{box-shadow:0 6px 18px rgba(22,32,58,.10)}' +
    'svg .hit,svg .kb{transition:filter .15s,opacity .2s}svg .hit:hover,svg .kb:hover{filter:brightness(1.08) drop-shadow(0 2px 3px rgba(0,0,0,.18))}' +
    'body.noanim *{animation:none!important}';
  document.head.appendChild(css);

  function start() {
    var root = document.getElementById('app') || document.body;
    new MutationObserver(function (list) { list.forEach(function (mu) { [].forEach.call(mu.addedNodes, scan); }); })
      .observe(root, { childList: true, subtree: true });
    scan(root);
  }
  start();
} });

// ---- efectos/escalon-acumulado.js ----
// Escalón acumulado: la escalera se construye escalón a escalón y el marcador recorre los percentiles.
// Tipo 'escalon-acumulado': el clasificador NO detecta este tipo (lo vería como 'lineas'),
// así que solo se activa con data-fx explícito: data-fx="escalon-acumulado". El DRAW marca
// la escalera con data-ecdf="escalera", las guías p50/p90 con data-ecdf="guia" y el
// marcador con data-ecdf="marcador".
LifeFX.efecto('escalon-acumulado', { titulo: 'Escalera acumulada', para: ['escalon-acumulado'], costo: 'bajo', descripcion: 'La escalera se construye escalón a escalón y el marcador recorre los percentiles p50 y p90.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxEcdf) return; svg.__fxEcdf = 1;
  var esc = svg.querySelector('[data-ecdf="escalera"]');
  if (esc) {
    try {
      var len = esc.getTotalLength();
      esc.style.strokeDasharray = len.toFixed(1); esc.style.strokeDashoffset = len.toFixed(1);
      esc.style.animation = 'lifeEcdfTrazo 1.6s linear both';
    } catch (e) { /* sin geometría, queda fija */ }
  }
  [].forEach.call(svg.querySelectorAll('[data-ecdf="guia"]'), function (g, i) {
    g.style.animation = 'lifeEcdfGuia .6s ease-out ' + (1.2 + i * 0.15).toFixed(2) + 's both';
  });
  var mk = svg.querySelector('[data-ecdf="marcador"]');
  if (mk) {
    mk.style.transformBox = 'fill-box'; mk.style.transformOrigin = 'center';
    mk.style.animation = 'lifeEcdfMarcador .5s cubic-bezier(.34,1.56,.64,1) 1.6s both, lifeEcdfPulso 1.6s ease-in-out 2.2s infinite';
  }
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeEcdfTrazo{to{stroke-dashoffset:0}}@keyframes lifeEcdfGuia{from{opacity:0}to{opacity:1}}@keyframes lifeEcdfMarcador{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:scale(1)}}@keyframes lifeEcdfPulso{0%,100%{transform:scale(1)}50%{transform:scale(1.25)}}'; document.head.appendChild(s); })();

// ---- efectos/escalonado.js ----
// Efecto escalonado — extraído verbatim de build-movimiento/escalonado.html
// (tema EFECTOS DE MOVIMIENTO, ronda 1, galería LifeFX). El bloque siguiente
// es el código entre los marcadores EFECTO / FIN EFECTO, sin cambios.
// Entrada en cascada: cada marca entra con el mismo movimiento, una tras otra
// con retardo fijo en orden de lectura; la cascada completa no pasa de ~500 ms.
LifeFX.efecto('escalonado', { titulo: 'Entrada en cascada', para: ['barras-v', 'barras-h', 'treemap', 'calor', 'dispersion'], costo: 'muy bajo', descripcion: 'Cada elemento entra con el mismo movimiento, uno tras otro con retardo fijo en orden de lectura; la cascada completa no pasa de ~500 ms.', aplicar: function (c) {
  var gap = 0.06, tope = 0.5;
  c.marks.forEach(function (m, i) {
    var tag = m.tagName.toLowerCase(), d = Math.min(i * gap, tope).toFixed(2) + 's';
    m.style.transformBox = 'fill-box'; m.style.transformOrigin = 'center';
    if (tag === 'rect') {
      var horiz = c.u.num(m, 'width') > c.u.num(m, 'height') * 1.6;
      m.style.transformOrigin = horiz ? 'left center' : 'center bottom';
      m.style.animation = (horiz ? 'fxEscX' : 'fxEscY') + ' .55s cubic-bezier(.2,.9,.25,1.15) ' + d + ' both';
    } else if (tag === 'circle') {
      m.style.animation = 'fxEscPop .5s cubic-bezier(.3,1.6,.5,1) ' + d + ' both';
    } else {
      m.style.animation = 'fxEscFade .5s ease-out ' + d + ' both';
    }
  });
} });

// CSS del efecto (keyframes / clases que usa aplicar), inyectado en el head
// con el mismo patrón de efectos/area-apilada.js.
(function () { var s = document.createElement('style'); s.textContent = '@keyframes fxEscY{from{transform:scaleY(0)}to{transform:scaleY(1)}}@keyframes fxEscX{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes fxEscPop{0%{transform:scale(0);opacity:0}60%{opacity:1}100%{transform:scale(1)}}@keyframes fxEscFade{from{opacity:0}to{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/escaner.js ----
// Línea de escaneo que barre la gráfica e ilumina la barra que toca.
// En barras-v es una línea horizontal que baja de arriba abajo e ilumina la
// punta de cada barra al pasar; en barras-h conserva la barra vertical
// que cruza de izquierda a derecha.
(function () {
  var sc = [];
  LifeFX.efecto('escaner', { titulo: 'Escáner', para: ['barras-v', 'barras-h'], costo: 'bajo', descripcion: 'Una línea de luz recorre la gráfica e ilumina cada barra al pasar: horizontal en barras verticales, vertical en barras horizontales.', aplicar: function (c) {
    var u = c.u, w = u.num(c.svg, 'width'), h = u.num(c.svg, 'height'), id = u.id('sc'), horizontal = c.tipo === 'barras-v';
    var g = u.mk('linearGradient', { id: id });
    if (horizontal) { g.setAttribute('x1', 0); g.setAttribute('y1', 0); g.setAttribute('x2', 0); g.setAttribute('y2', 1); }
    [['0', 0], ['0.5', 0.5], ['1', 0]].forEach(function (s) { g.appendChild(u.mk('stop', { offset: s[0], 'stop-color': '#2a78d6', 'stop-opacity': s[1] })); }); u.defs(c.svg).appendChild(g);
    var bar = horizontal
      ? u.mk('rect', { x: 0, y: -30, width: w, height: 12, fill: 'url(#' + id + ')' })
      : u.mk('rect', { x: -30, y: 0, width: 30, height: h, fill: 'url(#' + id + ')' });
    u.layer(c.svg).appendChild(bar);
    sc.push({ svg: c.svg, bar: bar, marks: c.marks, w: w, h: h, x: -30, y: -30, horizontal: horizontal, u: u });
  } });
  LifeFX.tick(function (dt) {
    for (var i = sc.length - 1; i >= 0; i--) {
      var s = sc[i]; if (!s.bar.isConnected) { sc.splice(i, 1); continue; } if (!s.u.vis(s.svg)) continue;
      if (s.horizontal) {
        s.y += dt * s.h / 3.2; if (s.y > s.h + 40) s.y = -60; s.bar.setAttribute('y', s.y.toFixed(1));
        s.marks.forEach(function (m) { var y = s.u.num(m, 'y'), hh = s.u.num(m, 'height'); var on = s.y + 6 >= y && s.y + 6 <= y + hh; if (on !== !!m.__sc) { m.__sc = on; m.style.filter = on ? 'brightness(1.3) drop-shadow(0 0 6px rgba(42,120,214,.8))' : ''; } });
      } else {
        s.x += dt * s.w / 3.2; if (s.x > s.w + 40) s.x = -60; s.bar.setAttribute('x', s.x.toFixed(1));
        s.marks.forEach(function (m) { var x = s.u.num(m, 'x'), w = s.u.num(m, 'width'); var on = s.x + 15 >= x && s.x + 15 <= x + w; if (on !== !!m.__sc) { m.__sc = on; m.style.filter = on ? 'brightness(1.3) drop-shadow(0 0 6px rgba(42,120,214,.8))' : ''; } });
      }
    }
  });
})();

// ---- efectos/espiral-dibuja.js ----
// NUEVO · Espiral de tiempo: la espiral se dibuja de dentro hacia fuera, mes a mes; los días de valor alto palpitan.
// Tipo 'espiral-tiempo': el clasificador de nucleo-lifefx.js NO detecta este tipo (lo vería como radial),
// así que solo se activa con data-fx explícito: data-fx="espiral-tiempo:espiral-dibuja".
// El DRAW de la galería marca cada segmento con data-espiral="seg" y los de valor alto con
// data-pico="1"; una espiral real debe marcarlos igual para que el efecto los encuentre.
LifeFX.efecto('espiral-dibuja', { titulo: 'Espiral que se dibuja', para: ['espiral-tiempo'], costo: 'medio', descripcion: 'La espiral se dibuja de dentro hacia fuera, mes a mes; los días de valor alto palpitan.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxEspiral) return; svg.__fxEspiral = 1;
  [].forEach.call(svg.querySelectorAll('[data-espiral="seg"]'), function (p, i) {
    p.style.animation = 'lifeEspEntra .25s ease ' + (i * 0.004).toFixed(3) + 's both';
    if (p.getAttribute('data-pico') === '1') p.style.animation += ', lifeEspPico 2.2s ease-in-out .8s infinite';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeEspEntra{from{opacity:0}to{opacity:1}}@keyframes lifeEspPico{0%,100%{filter:brightness(1)}50%{filter:brightness(1.6) saturate(1.2)}}'; document.head.appendChild(s); })();

// ---- efectos/estalla-burbuja.js ----
// Las burbujas destellan por turnos: una estrella blanca de 4 puntas aparece
// dentro de la burbuja y se apaga (no un círculo que crece, para no repetir
// el anillo de ondas).
// Mecanismo: cada cierto tiempo se elige una burbuja con probabilidad ∝ su peso
// (c.u.wpick sobre c.ws) y se dispara un destello: una estrella de 4 puntas
// blanca dentro de la burbuja que crece (animación CSS lifeBurst) y se desvanece
// sin salir de ella.
(function () {
  var grupos = [];
  var st = document.createElement('style');
  st.textContent = '@keyframes lifeBurst{0%{opacity:0;transform:scale(.12)}30%{opacity:.55;transform:scale(.62)}100%{opacity:0;transform:scale(1)}}';
  document.head.appendChild(st);
  LifeFX.efecto('estalla-burbuja', { titulo: 'Estalla burbuja', para: ['burbujas'], costo: 'bajo', descripcion: 'Una estrella de 4 puntas destella por turnos dentro de las burbujas; las grandes destellan más seguido.', aplicar: function (c) {
    grupos.push({ svg: c.svg, cs: c.marks, ws: c.ws, t: 0.2, u: c.u, vivos: 0 });
  } });
  function estrella(cx, cy, R) {
    var ri = R * 0.28, pts = [];
    for (var k = 0; k < 8; k++) { var ang = -Math.PI / 2 + k * Math.PI / 4, rad = k % 2 ? ri : R; pts.push((cx + rad * Math.cos(ang)).toFixed(1) + ',' + (cy + rad * Math.sin(ang)).toFixed(1)); }
    return 'M' + pts.join(' L') + ' Z';
  }
  LifeFX.tick(function (dt) {
    for (var i = grupos.length - 1; i >= 0; i--) {
      var q = grupos[i], u = q.u; if (!q.cs[0].isConnected) { grupos.splice(i, 1); continue; } if (!u.vis(q.svg)) continue;
      q.t -= dt; if (q.t > 0 || q.vivos >= 3) continue; q.t = 0.55 + Math.random() * 0.5;
      var c = q.cs[u.wpick(q.ws)], m = u.toLocal(c, q.svg) || q.svg.createSVGMatrix(), p = new DOMPoint(u.num(c, 'cx'), u.num(c, 'cy')).matrixTransform(m);
      var g = u.mk('path', { d: estrella(p.x, p.y, u.num(c, 'r') * 0.95), fill: '#fff', opacity: 0 });
      g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center'; g.style.animation = 'lifeBurst 0.9s ease-out forwards';
      u.layer(q.svg).appendChild(g); q.vivos++;
      setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); q.vivos--; }, 950);
    }
  });
})();

// ---- efectos/explosion-entrada.js ----
// Efecto explosion-entrada — extraído verbatim de build-movimiento/explosion-entrada.html
// (tema EFECTOS DE MOVIMIENTO, ronda 1, galería LifeFX). El bloque siguiente
// es el código entre los marcadores EFECTO / FIN EFECTO, sin cambios.
// Entrada por explosión: cada marca parte dispersa, rotada y en posición
// aleatoria, y vuela hasta su sitio con un pequeño rebote al aterrizar.
// c.salir() dispersa de vuelta. Las etiquetas viajan con su marca.
LifeFX.efecto('explosion-entrada', { titulo: 'Entrada por explosión', para: ['dispersion', 'burbujas', 'treemap', 'red'], costo: 'medio', descripcion: 'Todos los elementos aparecen dispersos, rotados y en posiciones aleatorias, y vuelan hasta su sitio con un pequeño rebote al aterrizar; al salir, se dispersan de vuelta.', aplicar: function (c) {
  function dispersa(m) {
    var ang = Math.random() * Math.PI * 2, dist = 60 + Math.random() * 90;
    m.style.setProperty('--fxDx', Math.round(Math.cos(ang) * dist) + 'px');
    m.style.setProperty('--fxDy', Math.round(Math.sin(ang) * dist) + 'px');
    m.style.setProperty('--fxRot', Math.round(Math.random() * 240 - 120) + 'deg');
    m.style.transformBox = 'fill-box'; m.style.transformOrigin = 'center';
  }
  function entrar() {
    c.marks.forEach(function (m, i) {
      dispersa(m);
      m.style.animation = 'none';
      void m.getBoundingClientRect();
      m.style.animation = 'fxExplosion .8s cubic-bezier(.2,.9,.3,1.3) ' + (i * 0.04).toFixed(2) + 's both';
    });
  }
  function salir() {
    c.marks.forEach(function (m, i) {
      dispersa(m);
      m.style.animation = 'none';
      void m.getBoundingClientRect();
      m.style.animation = 'fxExplosionOut .45s ease-in ' + (i * 0.02).toFixed(2) + 's both';
    });
  }
  entrar();
  return { entrar: entrar, salir: salir };
} });

// CSS del efecto (keyframes / clases que usa aplicar), inyectado en el head
// con el mismo patrón de efectos/area-apilada.js.
(function () { var s = document.createElement('style'); s.textContent = '@keyframes fxExplosion{0%{transform:translate(var(--fxDx,0px),var(--fxDy,0px)) rotate(var(--fxRot,0deg)) scale(.35);opacity:0}55%{opacity:1}78%{transform:translate(0,0) rotate(0deg) scale(1.06)}100%{transform:translate(0,0) rotate(0deg) scale(1);opacity:1}}@keyframes fxExplosionOut{0%{transform:translate(0,0) rotate(0deg) scale(1);opacity:1}100%{transform:translate(var(--fxDx,0px),var(--fxDy,0px)) rotate(var(--fxRot,0deg)) scale(.35);opacity:0}}'; document.head.appendChild(s); })();

// ---- efectos/fiebre-calor.js ----
// Fiebre de calor: un velo luminoso pulsa sobre cada celda; las más calientes laten más fuerte y más rápido.
// Mecanismo distinto a los demás de calor: no toca el filtro ni la opacidad de la celda de datos; dibuja
// un rectángulo gemelo en la capa g.lifeL y anima solo SU opacidad (brillo por velo, no por filtro).
LifeFX.efecto('fiebre-calor', { titulo: 'Fiebre de calor', para: ['calor'], costo: 'bajo', descripcion: 'Las celdas calientes laten con un velo luminoso; más peso, latido más fuerte y rápido.', aplicar: function (c) {
  var u = c.u, layer = u.layer(c.svg), wm = Math.max.apply(null, c.ws.concat([1e-6]));
  c.marks.forEach(function (r, i) {
    var k = c.ws[i] / wm;
    var velo = u.mk('rect', { x: u.num(r, 'x'), y: u.num(r, 'y'), width: u.num(r, 'width'), height: u.num(r, 'height'), rx: r.getAttribute('rx') || 0, fill: '#ffffff', opacity: 0 });
    velo.style.setProperty('--fxa', (0.06 + 0.38 * k).toFixed(2));
    velo.style.animation = 'lifeFiebre ' + (2.6 - 1.7 * k).toFixed(2) + 's ease-in-out ' + (-Math.random() * 2.6).toFixed(2) + 's infinite';
    layer.appendChild(velo);
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeFiebre{0%,100%{opacity:0}50%{opacity:var(--fxa,.2)}}'; document.head.appendChild(s); })();

// ---- efectos/flip-clock.js ----
// NUEVO · Flip clock: cada segundo, la mitad superior del dígito de segundos se pliega y aparece el nuevo valor; los demás dígitos cambian en silencio al rodar.
// Tipo 'flip-clock': no es un SVG (son paneles split-flap) y el clasificador no lo detecta,
// así que solo se activa con data-fx explícito: data-fx="flip-clock:flip-clock".
// El DRAW de la galería dibuja 4 unidades en SVG y marca cada una con data-flip="unidad"
// (data-unidad = dias|horas|min|seg, data-valor = valor inicial), la solapa superior de
// segundos con data-flip="flap" y el texto de cada unidad con data-flip="texto".
// La cuenta atrás llega al 1º del mes siguiente en hora LOCAL: no es un fallo.
(function () {
  var relojes = [];
  LifeFX.efecto('flip-clock', { titulo: 'Flip clock', para: ['flip-clock'], costo: 'bajo', descripcion: 'Cada segundo, la mitad superior del dígito de segundos se pliega y aparece el nuevo valor.', aplicar: function (c) {
    var svg = c.svg;
    if (svg.__fxFlip) return; svg.__fxFlip = 1;
    var unidades = {};
    [].forEach.call(svg.querySelectorAll('[data-flip="unidad"]'), function (g) {
      var u = g.getAttribute('data-unidad');
      unidades[u] = { g: g, txt: g.querySelector('[data-flip="texto"]'), val: g.getAttribute('data-valor') };
    });
    var flap = svg.querySelector('[data-flip="flap"]');
    if (flap) { flap.style.transformBox = 'fill-box'; flap.style.transformOrigin = 'bottom'; flap.style.backfaceVisibility = 'hidden'; }
    if (Object.keys(unidades).length) relojes.push({ svg: svg, u: unidades, flap: flap, flapTxt: svg.querySelector('[data-flip="flap-texto"]'), acc: 0, ultimo: null });
  } });
  function pad(n) { return String(n).padStart(2, '0'); }
  LifeFX.tick(function (dt) {
    for (var i = relojes.length - 1; i >= 0; i--) {
      var q = relojes[i]; if (!q.svg.isConnected) { relojes.splice(i, 1); continue; }
      q.acc += dt; if (q.acc < 1) continue; q.acc = 0;
      var ahora = new Date(), fin = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 1, 0, 0, 0), ms = fin - ahora;
      var vals = { dias: pad(Math.floor(ms / 864e5)), horas: pad(Math.floor(ms % 864e5 / 36e5)), min: pad(Math.floor(ms % 36e5 / 6e4)), seg: pad(Math.floor(ms % 6e4 / 1e3)) };
      if (q.ultimo === vals.seg) continue;
      var cambioSeg = q.ultimo !== null;
      if (cambioSeg && q.flapTxt) q.flapTxt.textContent = q.ultimo; // la solapa guarda el dígito viejo
      q.ultimo = vals.seg;
      Object.keys(vals).forEach(function (k) { if (q.u[k] && q.u[k].txt && q.u[k].val !== vals[k]) { q.u[k].txt.textContent = vals[k]; q.u[k].val = vals[k]; } });
      if (cambioSeg && q.flap) {
        q.flap.classList.remove('lifeFlipCambia');
        void q.flap.getBoundingClientRect(); // reinicia la animación
        q.flap.classList.add('lifeFlipCambia');
      }
    }
  });
  var s = document.createElement('style'); s.textContent = '.lifeFlipCambia{animation:lifeFlipPliega .28s ease-in forwards}@keyframes lifeFlipPliega{from{transform:rotateX(0)}to{transform:rotateX(-90deg)}}'; document.head.appendChild(s);
})();

// ---- efectos/flota-burbuja.js ----
// Cada burbuja flota: sube y baja con deriva lateral suave; la amplitud ∝ su tamaño (r²).
// Mecanismo: LifeFX.tick mueve cx/cy (y la etiqueta que lleva dentro) con senos desfasados
// por burbuja; no toca el radio ni usa CSS sobre la marca, así que el dato no cambia de tamaño.
(function () {
  var grupos = [];
  LifeFX.efecto('flota-burbuja', { titulo: 'Flota burbuja', para: ['burbujas'], costo: 'bajo', descripcion: 'Las burbujas flotan arriba y abajo con deriva lateral; las grandes flotan más.', aplicar: function (c) {
    var u = c.u, W = u.num(c.svg, 'width') || 0, H = u.num(c.svg, 'height') || 0;
    var bs = c.marks.map(function (m, i) {
      var r = u.num(m, 'r'), sh = c.shares[i] || 0;
      var mtx = u.toLocal(m, c.svg), p0 = mtx ? new DOMPoint(u.num(m, 'cx'), u.num(m, 'cy')).matrixTransform(mtx) : { x: u.num(m, 'cx'), y: u.num(m, 'cy') };
      var sx = mtx ? Math.hypot(mtx.a, mtx.b) || 1 : 1, sy = mtx ? Math.hypot(mtx.c, mtx.d) || 1 : 1;
      var ampY = 2 + sh * 16, ampX = ampY * 0.55;
      if (W > 0 && H > 0) {
        ampX = Math.min(ampX, Math.max(0, Math.min(p0.x - r - 1, W - r - 1 - p0.x)) / sx);
        ampY = Math.min(ampY, Math.max(0, Math.min(p0.y - r - 1, H - r - 1 - p0.y)) / sy);
      }
      // Etiqueta dentro de la burbuja: se mueve con ella para no quedar fuera ni tapada.
      var labels = [].filter.call(c.svg.querySelectorAll('text'), function (t) {
        var dx = u.num(t, 'x') - p0.x, dy = u.num(t, 'y') - p0.y;
        return dx * dx + dy * dy < r * r * 0.64;
      }).map(function (t) { return { el: t, x0: u.num(t, 'x'), y0: u.num(t, 'y') }; });
      return { m: m, cx0: u.num(m, 'cx'), cy0: u.num(m, 'cy'), ampX: ampX, ampY: ampY, wX: 6.283 / (3.4 + sh * 1.4), wY: 6.283 / (2.6 + sh * 1.2), phX: i * 2.1 + 0.7, phY: i * 1.3, labels: labels };
    });
    grupos.push({ svg: c.svg, bs: bs, t: Math.random() * 6, u: u });
  } });
  LifeFX.tick(function (dt) {
    for (var i = grupos.length - 1; i >= 0; i--) {
      var q = grupos[i]; if (!q.bs.length || !q.bs[0].m.isConnected) { grupos.splice(i, 1); continue; } if (!q.u.vis(q.svg)) continue;
      q.t += dt;
      q.bs.forEach(function (b) {
        var dx = b.ampX * Math.sin(q.t * b.wX + b.phX), dy = b.ampY * Math.sin(q.t * b.wY + b.phY);
        b.m.setAttribute('cx', (b.cx0 + dx).toFixed(1)); b.m.setAttribute('cy', (b.cy0 + dy).toFixed(1));
        b.labels.forEach(function (L) { L.el.setAttribute('x', (L.x0 + dx).toFixed(1)); L.el.setAttribute('y', (L.y0 + dy).toFixed(1)); });
      });
    }
  });
})();

// ---- efectos/flujo-mundial.js ----
// NUEVO · Mapa de flujo mundial: las bandas entran en orden (más volumen
// primero) y las partículas viajan de origen a destino; más volumen, más
// partículas. El DRAW marca cada banda con data-flow="xa,ya,xb,yb,h" (como el
// sankey de la galería) y data-v con el volumen.
(function () {
  var bandas = [];
  LifeFX.efecto('flujo-mundial', { titulo: 'Flujo mundial', para: ['flujo-mundial'], costo: 'medio', descripcion: 'Las bandas entran en orden y las partículas viajan de origen a destino; más volumen, más partículas.', aplicar: function (c) {
    var svg = c.svg, u = c.u;
    if (svg.__fxFlujoMundial) return; svg.__fxFlujoMundial = 1;
    var paths = [].slice.call(svg.querySelectorAll('path[data-flow]'));
    if (!paths.length) return;
    paths.sort(function (a, b) { return (+b.getAttribute('data-v') || 0) - (+a.getAttribute('data-v') || 0); });
    paths.forEach(function (p, i) {
      p.style.animation = 'lifeFlujoMundialIn .8s ease ' + (i * 0.25).toFixed(2) + 's both';
      var f = p.getAttribute('data-flow').split(',').map(Number);
      var vol = +p.getAttribute('data-v') || 50;
      var n = Math.max(1, Math.round(vol / 60));
      for (var k = 0; k < n; k++) {
        var el = u.mk('circle', { r: 2.6, fill: '#14b8d4', opacity: 0 });
        u.layer(svg).appendChild(el);
        bandas.push({ svg: svg, el: el, xa: f[0], ya: f[1], xb: f[2], yb: f[3], h: f[4], vol: vol, t: Math.random(), vel: 0.14 + 0.10 * (vol / 120) });
      }
    });
  } });
  LifeFX.tick(function (dt) {
    for (var i = bandas.length - 1; i >= 0; i--) {
      var b = bandas[i];
      if (!b.el.isConnected) { bandas.splice(i, 1); continue; }
      b.t += b.vel * dt; if (b.t > 1) b.t -= 1;
      var mx = (b.xa + b.xb) / 2, ya = b.ya + b.h / 2, yb = b.yb + b.h / 2;
      // Curva cúbica como la del DRAW: (xa,ya) -> (xb,yb) con controles en mx.
      var t = b.t, u2 = 1 - t;
      var x = u2 * u2 * u2 * b.xa + 3 * u2 * u2 * t * mx + 3 * u2 * t * t * mx + t * t * t * b.xb;
      var y = u2 * u2 * u2 * ya + 3 * u2 * u2 * t * ya + 3 * u2 * t * t * yb + t * t * t * yb;
      b.el.setAttribute('cx', x.toFixed(1));
      b.el.setAttribute('cy', y.toFixed(1));
      b.el.setAttribute('opacity', (Math.min(1, t * 8, (1 - t) * 8) * 0.95).toFixed(2));
    }
  });
  var s = document.createElement('style'); s.textContent = '@keyframes lifeFlujoMundialIn{from{opacity:0}to{opacity:1}}'; document.head.appendChild(s);
})();

// ---- efectos/franjas-tiempo.js ----
// NUEVO · Franjas de calentamiento: las franjas aparecen una a una, de izquierda a derecha, y al final se revela la línea de tendencia.
// Tipo 'franjas-tiempo': el clasificador de nucleo-lifefx.js NO detecta este tipo (lo vería como barras-v),
// así que solo se activa con data-fx explícito: data-fx="franjas-tiempo:franjas-tiempo".
// El DRAW de la galería marca cada franja con data-franja="dia" y la tendencia con
// data-franja="tendencia"; unas franjas reales deben marcarlas igual para que el efecto las encuentre.
// Slug distinto del efecto 'franjas' (barras-h): no hay colisión en el catálogo.
LifeFX.efecto('franjas-tiempo', { titulo: 'Franjas de calentamiento', para: ['franjas-tiempo'], costo: 'muy bajo', descripcion: 'Las franjas aparecen una a una y al final se revela la línea de tendencia.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxFranjasT) return; svg.__fxFranjasT = 1;
  [].forEach.call(svg.querySelectorAll('[data-franja="dia"]'), function (r, i) {
    r.style.animation = 'lifeFrEntra .3s ease ' + (i * 0.045).toFixed(3) + 's both';
  });
  var tend = svg.querySelector('[data-franja="tendencia"]');
  if (tend) {
    var L = 0; try { L = tend.getTotalLength(); } catch (e) { L = 0; }
    if (L > 0) {
      tend.style.setProperty('--fxlen', L.toFixed(1));
      tend.style.setProperty('stroke-dasharray', L.toFixed(1)); // en estilo, no en atributo: así no la toma lifeAnts
      tend.style.animation = 'lifeFrTrazo 1.4s ease .9s forwards';
    }
  }
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeFrEntra{from{opacity:0}to{opacity:1}}@keyframes lifeFrTrazo{from{stroke-dashoffset:var(--fxlen,400)}to{stroke-dashoffset:0}}'; document.head.appendChild(s); })();

// ---- efectos/franjas.js ----
// Franjas diagonales teñidas con el color de cada barra, que avanzan dentro
// de cada barra horizontal (barra de progreso). Se leen como textura de la
// barra, no como luz: cada franja es el relleno de la barra mezclado con
// blanco al 25 %. Velocidad ∝ participación.
LifeFX.efecto('franjas', { titulo: 'Franjas', para: ['barras-h'], costo: 'bajo', descripcion: 'Franjas teñidas con el color de cada barra, en movimiento; la barra más larga avanza más rápido.', aplicar: function (c) {
  var u = c.u, defs = u.defs(c.svg);
  c.marks.forEach(function (r, i) {
    var share = c.shares[i], id = u.id('st');
    var rgb = u.rgb(r.getAttribute('fill'));
    var tinte = rgb ? 'rgb(' + rgb.map(function (v) { return Math.round(v * 0.75 + 255 * 0.25); }).join(',') + ')' : '#fff';
    var pat = u.mk('pattern', { id: id, width: 14, height: 14, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
    pat.appendChild(u.mk('rect', { width: 6, height: 14, fill: tinte, 'fill-opacity': 0.38 }));
    pat.appendChild(u.mk('animateTransform', { attributeName: 'patternTransform', type: 'translate', additive: 'sum', from: '0 0', to: '14 0', dur: Math.max(0.35, 1.8 - share * 4).toFixed(2) + 's', repeatCount: 'indefinite' }));
    defs.appendChild(pat);
    u.layer(c.svg).appendChild(u.mk('rect', { x: r.getAttribute('x'), y: r.getAttribute('y'), width: r.getAttribute('width'), height: r.getAttribute('height'), rx: r.getAttribute('rx') || 0, fill: 'url(#' + id + ')' }));
  });
} });

// ---- efectos/gantt-crece.js ----
// NUEVO · Gantt: las barras crecen desde su inicio hasta su fin, una tras otra; la línea de hoy fluye.
// Tipo 'gantt': el clasificador de nucleo-lifefx.js NO detecta este tipo (lo vería como barras-h),
// así que solo se activa con data-fx explícito: data-fx="gantt:gantt-crece".
// El DRAW de la galería marca cada barra con data-gantt="barra", su avance con data-gantt="avance"
// y la línea de hoy con data-gantt="hoy"; un Gantt real debe marcarlas igual.
// La línea «hoy» solo existe cuando hoy cae dentro de la vista: no es un fallo del efecto.
LifeFX.efecto('gantt-crece', { titulo: 'Barras que crecen', para: ['gantt'], costo: 'medio', descripcion: 'Las barras crecen desde su inicio hasta su fin, una tras otra; la línea de hoy fluye.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxGantt) return; svg.__fxGantt = 1;
  [].forEach.call(svg.querySelectorAll('[data-gantt="barra"]'), function (r, i) {
    r.style.transformBox = 'fill-box'; r.style.transformOrigin = 'left center';
    r.style.animation = 'lifeGanttCrece .7s cubic-bezier(.2,.7,.3,1) ' + (i * 0.12).toFixed(2) + 's both';
  });
  [].forEach.call(svg.querySelectorAll('[data-gantt="avance"]'), function (r, i) {
    r.style.animation = 'lifeGanttAvance .5s ease ' + (i * 0.12 + 0.55).toFixed(2) + 's both';
  });
  var hoy = svg.querySelector('[data-gantt="hoy"]');
  if (hoy) hoy.style.animation = 'lifeGanttHoy 1.6s linear infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeGanttCrece{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes lifeGanttAvance{from{opacity:0}to{opacity:1}}@keyframes lifeGanttHoy{to{stroke-dashoffset:-18}}'; document.head.appendChild(s); })();

// ---- efectos/gantt-turnos.js ----
// NEGOCIO · Gantt de turnos: las barras se extienden según su duración; la línea «ahora»
// recorre el día; el turno en curso late.
// Tipo 'gantt': el clasificador de nucleo-lifefx.js NO lo detecta (lo vería como barras-h),
// así que solo se activa con data-fx explícito: data-fx="gantt:gantt-turnos".
// OJO: el slug NO es 'gantt': el tema tiempo ya trae un gantt; este es 'gantt-turnos'.
// El DRAW de la galería marca cada tramo con data-gantt="barra" (el tramo en curso lleva
// data-en-curso="1") y la línea de ahora con data-gantt="ahora".
LifeFX.efecto('gantt-turnos', { titulo: 'Gantt de turnos', para: ['gantt'], costo: 'bajo', descripcion: 'Las barras se extienden según su duración; la línea «ahora» recorre el día; el turno en curso late.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxGanttTurnos) return; svg.__fxGanttTurnos = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var barras = svg.querySelectorAll('[data-gantt="barra"]');
  if (!barras.length) barras = c.marks;
  [].forEach.call(barras, function (r, i) {
    r.style.transformBox = 'fill-box'; r.style.transformOrigin = 'left center';
    r.style.animation = 'lifeGanttExtiende .9s cubic-bezier(.2,.8,.2,1) ' + (i * 0.08).toFixed(2) + 's both';
  });
  var curso = svg.querySelector('[data-gantt="barra"][data-en-curso="1"]');
  if (curso) curso.style.animation = 'lifeGanttExtiende .9s cubic-bezier(.2,.8,.2,1) both, lifeGanttLate 2.4s ease-in-out 1s infinite';
  var ahora = svg.querySelector('[data-gantt="ahora"]');
  if (ahora) ahora.style.animation = 'lifeGanttRecorre 60s linear infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeGanttExtiende{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes lifeGanttLate{0%,100%{opacity:1}50%{opacity:.55}}@keyframes lifeGanttRecorre{from{transform:translateX(0)}to{transform:translateX(20px)}}'; document.head.appendChild(s); })();

// ---- efectos/gauge-arcos.js ----
// Gauge de arcos apilados: los arcos se dibujan de dentro hacia fuera,
// uno tras otro; el KPI más bajo parpadea para pedir atención.
// La muestra es el DRAW 'gauge-apilado' (4 arcos de 270°). El parpadeo
// es de opacidad, nunca de escala.
(function () {
  function easeOutCubic(p) { return 1 - Math.pow(1 - p, 3); }
  function arcoStroke(cx, cy, r, frac) {
    if (frac <= 0.001) return '';
    var a0 = 135, a1 = 135 + 270 * frac;
    function pt(a) { var rad = a * Math.PI / 180; return (cx + r * Math.cos(rad)).toFixed(1) + ' ' + (cy + r * Math.sin(rad)).toFixed(1); }
    return 'M' + pt(a0) + ' A' + r + ' ' + r + ' 0 ' + ((a1 - a0) > 180 ? 1 : 0) + ' 1 ' + pt(a1);
  }
  var anims = [];
  (function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeGaugeAtencion{0%,100%{opacity:1}50%{opacity:.55}}'; document.head.appendChild(s); })();
  LifeFX.efecto('gauge-arcos', { titulo: 'Gauge de arcos apilados', para: ['gauge-apilado'], costo: 'bajo', descripcion: 'Los arcos se dibujan de dentro hacia fuera, uno tras otro; el KPI más bajo parpadea para pedir atención.', aplicar: function (c) {
    var svg = c.svg;
    if (svg.__fxGaugeArcos) return; svg.__fxGaugeArcos = 1;
    if (c.FX.reducido) return;
    var arcos = [];
    [].forEach.call(svg.querySelectorAll('path[data-gauge="arco"]'), function (el) {
      var frac = parseFloat(el.getAttribute('data-frac') || '0');
      arcos.push({ el: el, frac: frac, cx: +el.getAttribute('data-cx'), cy: +el.getAttribute('data-cy'), r: +el.getAttribute('data-r'), delay: arcos.length * 0.22, dur: 0.9, dFinal: el.getAttribute('d') });
      el.setAttribute('d', '');
    });
    if (!arcos.length) return;
    var min = arcos.reduce(function (m, a) { return a.frac < m.frac ? a : m; }, arcos[0]);
    anims.push({ svg: svg, u: c.u, arcos: arcos, min: min, t: 0 });
  } });
  function final(a) {
    a.arcos.forEach(function (r) { r.el.setAttribute('d', r.dFinal); });
    a.min.el.style.animation = 'lifeGaugeAtencion 1.6s ease-in-out infinite';
  }
  LifeFX.tick(function (dt) {
    for (var i = anims.length - 1; i >= 0; i--) {
      var a = anims[i];
      if (!a.svg.isConnected) { anims.splice(i, 1); continue; }
      if (!a.u.vis(a.svg)) continue;
      a.t += dt;
      var todo = false;
      a.arcos.forEach(function (r) {
        var q = Math.max(0, Math.min(1, (a.t - r.delay) / r.dur));
        r.el.setAttribute('d', arcoStroke(r.cx, r.cy, r.r, easeOutCubic(q) * r.frac));
        if (q < 1) todo = true;
      });
      if (!todo) { final(a); anims.splice(i, 1); }
    }
  });
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    var alReducir = function () { if (!mq.matches) return; anims.forEach(function (a) { final(a); }); anims.length = 0; };
    if (mq.addEventListener) mq.addEventListener('change', alReducir); else if (mq.addListener) mq.addListener(alReducir);
  }
})();

// ---- efectos/gauge-liquido.js ----
// Gauge líquido: el círculo se llena de líquido hasta el valor con dos
// olas; la ola es más rápida cuanto mayor es el valor y el texto cambia
// de color al cruzar el agua. La ola no se recorta con clipPath con id:
// la geometría ya es la intersección de la ola con el círculo.
// Distinto de 'liquido' (olas en la punta de barras verticales).
(function () {
  function easeOutCubic(p) { return 1 - Math.pow(1 - p, 3); }
  function olaD(cx, cy, r, nivel, fase, amp, wl, cresta) {
    function yTop(x) { var dx = x - cx, dentro = Math.sqrt(Math.max(0, r * r - dx * dx)); return Math.max(nivel + Math.sin(fase + x / wl * Math.PI * 2) * amp, cy - dentro); }
    var x0 = cx - r, x1 = cx + r, d = 'M ' + x0.toFixed(1) + ' ' + yTop(x0).toFixed(1), x;
    for (x = x0 + 8; x <= x1; x += 8) d += ' L ' + x.toFixed(1) + ' ' + yTop(x).toFixed(1);
    if (cresta) return d;
    return d + ' A' + r + ' ' + r + ' 0 0 1 ' + cx.toFixed(1) + ' ' + (cy + r).toFixed(1) + ' A' + r + ' ' + r + ' 0 0 1 ' + x0.toFixed(1) + ' ' + cy.toFixed(1) + ' Z';
  }
  var vivos = [];
  LifeFX.efecto('gauge-liquido', { titulo: 'Gauge líquido', para: ['gauge-liquido'], costo: 'bajo', descripcion: 'El círculo se llena de líquido hasta el valor con dos olas; la ola es más rápida cuanto mayor es el valor y el texto cambia de color al cruzar el agua.', aplicar: function (c) {
    var svg = c.svg;
    if (svg.__fxGaugeLiquido) return; svg.__fxGaugeLiquido = 1;
    if (c.FX.reducido) return;
    var ola = svg.querySelector('path[data-liquido="ola"]');
    if (!ola) return;
    var cx = +ola.getAttribute('data-cx'), cy = +ola.getAttribute('data-cy'), r = +ola.getAttribute('data-r'), frac = parseFloat(ola.getAttribute('data-frac') || '0.7');
    vivos.push({ svg: svg, u: c.u, ola: ola, atras: svg.querySelector('path[data-liquido="ola-atras"]'), cresta: svg.querySelector('path[data-liquido="cresta"]'), texto: svg.querySelector('text[data-liquido="texto"]'), cx: cx, cy: cy, r: r, frac: frac, nivelFinal: cy + r - frac * 2 * r, velocidad: 0.6 + frac * 1.4, t: 0, fase: 0 });
  } });
  function final(a) {
    var n = a.nivelFinal;
    if (a.atras) a.atras.setAttribute('d', olaD(a.cx, a.cy, a.r, n + 6, 1.5, 6, 140, false));
    a.ola.setAttribute('d', olaD(a.cx, a.cy, a.r, n, 0, 8, 110, false));
    if (a.cresta) a.cresta.setAttribute('d', olaD(a.cx, a.cy, a.r, n, 0, 8, 110, true));
    if (a.texto) a.texto.setAttribute('fill', '#ffffff');
  }
  LifeFX.tick(function (dt) {
    for (var i = vivos.length - 1; i >= 0; i--) {
      var a = vivos[i];
      if (!a.svg.isConnected) { vivos.splice(i, 1); continue; }
      if (!a.u.vis(a.svg)) continue;
      a.t += dt; a.fase += dt * a.velocidad;
      var p = Math.min(1, a.t / 1.3), nivel = a.cy + a.r - easeOutCubic(p) * a.frac * 2 * a.r;
      if (a.atras) a.atras.setAttribute('d', olaD(a.cx, a.cy, a.r, nivel + 6, a.fase * 0.7 + 1.5, 6, 140, false));
      a.ola.setAttribute('d', olaD(a.cx, a.cy, a.r, nivel, a.fase, 8, 110, false));
      if (a.cresta) a.cresta.setAttribute('d', olaD(a.cx, a.cy, a.r, nivel, a.fase, 8, 110, true));
      if (a.texto) a.texto.setAttribute('fill', nivel < a.cy ? '#ffffff' : '#142033');
    }
  });
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    var alReducir = function () { if (!mq.matches) return; vivos.forEach(function (a) { final(a); }); vivos.length = 0; };
    if (mq.addEventListener) mq.addEventListener('change', alReducir); else if (mq.addListener) mq.addListener(alReducir);
  }
})();

// ---- efectos/giro-dona.js ----
// La dona gira lentamente en vaivén y cada rebanada se inclina levemente al pasar por arriba; la ondulación es mayor en la rebanada más grande.
// Mecanismo: rotación global de vaivén (±6°, nunca da la vuelta: el dato no se oculta) con el atributo transform,
// más una inclinación propia de cada rebanada (rotación sobre su propio centro) cuya amplitud ∝ participación
// y que solo actúa cuando la rebanada está cerca de la parte superior.
// Distinto de respirar (escala), rebanada-dona (traslación radial), orbita (partículas) y ondas-radiales (anillos).
(function () {
  var spins = [];
  LifeFX.efecto('giro-dona', { titulo: 'Giro en vaivén', para: ['arcos'], costo: 'bajo', descripcion: 'La dona gira unos grados y vuelve; cada rebanada se inclina al pasar por arriba, más la grande.', aplicar: function (c) {
    var u = c.u, ctr = u.center(c.marks, c.svg), cx = ctr[0], cy = ctr[1];
    var slices = c.marks.map(function (m, i) {
      var ml = u.toLocal(m, c.svg), b = m.getBBox(), bx = b.x + b.width / 2, by = b.y + b.height / 2;
      var q = ml ? new DOMPoint(bx, by).matrixTransform(ml) : { x: bx, y: by };
      // La entrada global (anSpin … both) deja una animación CSS sobre el gajo que anula el atributo
      // transform; se quita (su estado final es el natural) y se fija el origen en 0 para que los
      // rotate(cx, cy) no se desplacen por el transform-origin heredado.
      m.style.animation = 'none'; m.style.transformOrigin = '0 0';
      return { m: m, bx: q.x, by: q.y, ang: Math.atan2(q.y - cy, q.x - cx), share: c.shares[i] || 0, orig: m.getAttribute('transform') || '' };
    });
    if (slices.length) spins.push({ svg: c.svg, slices: slices, cx: cx, cy: cy, t: Math.random() * 6, u: u });
  } });
  LifeFX.tick(function (dt) {
    for (var i = spins.length - 1; i >= 0; i--) {
      var p = spins[i]; if (!p.slices[0].m.isConnected) { spins.splice(i, 1); continue; } if (!p.u.vis(p.svg)) continue;
      p.t += dt;
      var g = 6 * Math.sin(p.t * 0.55); // vaivén global ±6°
      p.slices.forEach(function (s) {
        if (s.m.style.animation !== 'none') { s.m.style.animation = 'none'; s.m.style.transformOrigin = '0 0'; } // por si la entrada re-aplicó anSpin
        var a = s.ang + g * Math.PI / 180;
        var prox = Math.max(0, Math.cos(a + Math.PI / 2)); // 1 en la parte superior, 0 abajo
        var wob = (0.6 + s.share * 4.5) * prox * Math.sin(p.t * 2.2 + s.ang * 2); // inclinación ∝ participación
        s.m.setAttribute('transform', 'rotate(' + g.toFixed(2) + ' ' + p.cx.toFixed(1) + ' ' + p.cy.toFixed(1) + ') rotate(' + wob.toFixed(2) + ' ' + s.bx.toFixed(1) + ' ' + s.by.toFixed(1) + ')' + (s.orig ? ' ' + s.orig : ''));
      });
    }
  });
})();

// ---- efectos/globo-3d.js ----
// NUEVO · Globo giratorio 3D: reproyección ortográfica en cada cuadro (sin
// WebGL): el globo gira solo y las ciudades aparecen al entrar al lado
// visible. El DRAW guarda los [lon, lat] en data-pts (países) y
// data-lon/data-lat (ciudades); sin movimiento reducido el giro se detiene y
// queda el estado estático del DRAW.
(function () {
  var globos = [];
  function rad(d) { return d * Math.PI / 180; }
  function ortho(lon, lat, rotLon, rotLat, cx, cy, R) {
    var la = rad(lat), lo = rad(lon - rotLon), la0 = rad(rotLat);
    var cosC = Math.sin(la0) * Math.sin(la) + Math.cos(la0) * Math.cos(la) * Math.cos(lo);
    return { x: cx + R * Math.cos(la) * Math.sin(lo), y: cy - R * (Math.cos(la0) * Math.sin(la) - Math.sin(la0) * Math.cos(la) * Math.cos(lo)), vis: cosC > 0, cos: cosC };
  }
  function alLimbo(p, cx, cy, R) { var dx = p.x - cx, dy = p.y - cy, d = Math.sqrt(dx * dx + dy * dy) || 1; return { x: cx + dx / d * R, y: cy + dy / d * R }; }
  LifeFX.efecto('globo-3d', { titulo: 'Globo giratorio', para: ['globo-3d'], costo: 'medio', descripcion: 'El globo gira solo y las ciudades aparecen al entrar al lado visible; la mayor late.', aplicar: function (c) {
    var svg = c.svg, u = c.u;
    if (svg.__fxGlobo3d) return; svg.__fxGlobo3d = 1;
    var paises = [].slice.call(svg.querySelectorAll('[data-mapa="pais"]')).map(function (p) {
      var pts = []; try { pts = JSON.parse(p.getAttribute('data-pts') || '[]'); } catch (e) { pts = []; }
      return { el: p, pts: pts };
    }).filter(function (o) { return o.pts.length > 2; });
    var ciudades = [].slice.call(svg.querySelectorAll('[data-mapa="ciudad"]')).map(function (el) {
      return { el: el, lon: +el.getAttribute('data-lon'), lat: +el.getAttribute('data-lat') };
    });
    if (!paises.length) return;
    var w = u.num(svg, 'width') || 320, h = u.num(svg, 'height') || 190;
    globos.push({ svg: svg, u: u, paises: paises, ciudades: ciudades, rotLon: -100, rotLat: 18, cx: w / 2, cy: h / 2, R: Math.min(w, h) / 2 - 8, frame: 0 });
  } });
  LifeFX.tick(function (dt) {
    for (var i = globos.length - 1; i >= 0; i--) {
      var g = globos[i];
      if (!g.paises[0].el.isConnected) { globos.splice(i, 1); continue; }
      if (!g.u.vis(g.svg)) continue;
      g.rotLon += dt * 7; // ~7°/s, como la demo
      if (++g.frame % 2) continue; // 30 fps bastan para el giro
      g.paises.forEach(function (o) {
        var d = '';
        o.pts.forEach(function (q) {
          var p = ortho(q[0], q[1], g.rotLon, g.rotLat, g.cx, g.cy, g.R);
          if (!p.vis) p = alLimbo(p, g.cx, g.cy, g.R);
          d += (d ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
        });
        o.el.setAttribute('d', d + 'Z');
      });
      g.ciudades.forEach(function (o) {
        var p = ortho(o.lon, o.lat, g.rotLon, g.rotLat, g.cx, g.cy, g.R);
        o.el.setAttribute('cx', p.x.toFixed(1));
        o.el.setAttribute('cy', p.y.toFixed(1));
        o.el.setAttribute('opacity', p.vis ? (0.35 + 0.65 * p.cos).toFixed(2) : 0);
      });
    }
  });
})();

// ---- efectos/gota-cascada.js ----
// Gotas que caen desde cada escalón de la cascada y salpican en el siguiente; la frecuencia es ∝ al tamaño del escalón.
(function () {
  var barras = [], gotas = [];
  LifeFX.efecto('gota-cascada', { titulo: 'Gotas de cascada', para: ['cascada'], costo: 'bajo', descripcion: 'Gotas caen de cada escalón y salpican en el siguiente; el escalón más grande gotea más.', aplicar: function (c) {
    var u = c.u, layer = u.layer(c.svg);
    c.marks.forEach(function (r, i) {
      var x = u.num(r, 'x'), y = u.num(r, 'y'), w = u.num(r, 'width'), h = u.num(r, 'height');
      if (w < 3 || h < 2) return;
      barras.push({ svg: c.svg, el: r, layer: layer, x: x, y: y, w: w, h: h, share: c.shares[i] || 0, acc: Math.random() * 0.8 });
    });
  } });
  function salpicar(b, x, y) {
    for (var k = 0; k < 3; k++) {
      var m = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      m.setAttribute('cx', x.toFixed(1)); m.setAttribute('cy', y.toFixed(1)); m.setAttribute('r', (1 + Math.random() * 0.8).toFixed(1));
      m.setAttribute('fill', '#eaf6ff'); m.setAttribute('opacity', 0.9);
      b.layer.appendChild(m);
      gotas.push({ c: m, svg: b.svg, mini: true, x: x, y: y, vx: (Math.random() < 0.5 ? -1 : 1) * (12 + Math.random() * 30), vy: -(18 + Math.random() * 42), t: 0, vida: 0.32 + Math.random() * 0.12 });
    }
  }
  LifeFX.tick(function (dt) {
    var i, b, q;
    for (i = barras.length - 1; i >= 0; i--) {
      b = barras[i];
      if (!b.el.isConnected || !b.svg.isConnected) { barras.splice(i, 1); continue; }
      b.acc += (0.25 + 7 * b.share) * dt;
      while (b.acc >= 1 && gotas.length < 48) {
        b.acc -= 1;
        var d = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        var x = b.x + b.w * (0.2 + Math.random() * 0.6);
        d.setAttribute('cx', x.toFixed(1)); d.setAttribute('cy', (b.y + 1).toFixed(1));
        d.setAttribute('r', (1.8 + Math.random() * 0.9).toFixed(1)); d.setAttribute('fill', '#eaf6ff'); d.setAttribute('opacity', 0.9);
        b.layer.appendChild(d);
        gotas.push({ c: d, svg: b.svg, bar: b, mini: false, x: x, y: b.y + 1, vy: 30 + Math.random() * 25, t: 0 });
      }
    }
    for (i = gotas.length - 1; i >= 0; i--) {
      q = gotas[i];
      if (!q.c.isConnected || !q.svg.isConnected) { gotas.splice(i, 1); continue; }
      q.t += dt;
      if (q.mini) {
        if (q.t > q.vida) { if (q.c.parentNode) q.c.parentNode.removeChild(q.c); gotas.splice(i, 1); continue; }
        q.vy += 220 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
        q.c.setAttribute('cx', q.x.toFixed(1)); q.c.setAttribute('cy', q.y.toFixed(1));
        q.c.setAttribute('opacity', (0.9 * (1 - q.t / q.vida)).toFixed(2));
        continue;
      }
      if (!q.bar.el.isConnected) { if (q.c.parentNode) q.c.parentNode.removeChild(q.c); gotas.splice(i, 1); continue; }
      q.vy += 300 * dt; q.y += q.vy * dt;
      var fondo = q.bar.y + q.bar.h - 1;
      if (q.y >= fondo) { salpicar(q.bar, q.x, fondo); if (q.c.parentNode) q.c.parentNode.removeChild(q.c); gotas.splice(i, 1); continue; }
      q.c.setAttribute('cy', q.y.toFixed(1));
    }
  });
})();

// ---- efectos/gota-flujo.js ----
// Gotas grandes que viajan por cada banda del flujo y crecen al avanzar, como si acumularan caudal.
// Proporción: la gota de la banda más ancha nace más grande, crece más y aparece con más frecuencia (todo ∝ h de data-flow).
// Mecanismo distinto a particulas-flujo (muchas bolitas pequeñas de tamaño fijo) y a pulso-banda (degradado):
// aquí son pocas gotas grandes (máx. 2 por banda) con radio que crece con el avance, estela de 3 puntos
// menguantes y un anillo de salpicadura al llegar al bloque destino.
(function () {
  var bandas = [], cssOk = false;
  LifeFX.efecto('gota-flujo', { titulo: 'Gota de flujo', para: ['flujo'], costo: 'bajo', descripcion: 'Gotas grandes que recorren cada banda con estela y salpican al llegar; las anchas, más grandes y más frecuentes.', aplicar: function (c) {
    var u = c.u;
    if (!cssOk) { cssOk = true; var st = document.createElement('style'); st.textContent = '@keyframes lifeGota{0%,100%{opacity:.9}50%{opacity:.45}} .lifeGota{animation:lifeGota 1.6s ease-in-out infinite}@keyframes lifeSplash{0%{opacity:.8;transform:scale(.3)}100%{opacity:0;transform:scale(1.6)}} .lifeSplash{transform-box:fill-box;transform-origin:center;animation:lifeSplash .8s ease-out forwards}'; document.head.appendChild(st); }
    var tot = 0; c.marks.forEach(function (p) { tot += +(p.getAttribute('data-flow') || '0,0,0,0,0').split(',')[4] || 0; });
    if (!(tot > 0)) return;
    c.marks.forEach(function (p, bi) {
      var f = (p.getAttribute('data-flow') || '').split(',').map(Number), h = f[4]; if (!(h > 2)) return;
      var share = h / tot;
      var bd = { svg: c.svg, f: f, h: h, share: share, col: p.getAttribute('fill') || '#2a78d6', u: u,
        timer: -Math.random() * 1.5, intervalo: 2.6 - share * 1.6, dur: 2.6 - share * 1.2,
        max: 2, r0: Math.max(2.5, h * 0.06), rMax: Math.min(h * 0.3, 16), gotas: [] };
      bandas.push(bd);
      // Una gota ya en camino desde el inicio (escalonada por banda) para que el panel no arranque vacío.
      soltar(bd); bd.gotas[0].t = bi * 0.3;
    });
  } });
  function soltar(b) {
    var u = b.u, g = u.mk('g', { 'pointer-events': 'none' });
    var cuerpo = u.mk('circle', { fill: b.col, stroke: '#fff', 'stroke-width': 1.2, opacity: 0 });
    var brillo = u.mk('circle', { fill: '#fff', class: 'lifeGota', opacity: 0.9 });
    g.appendChild(cuerpo); g.appendChild(brillo);
    // Estela: 3 puntos menguantes del color de la banda, detrás de la gota.
    var estela = [];
    for (var k = 0; k < 3; k++) { var e = u.mk('circle', { fill: b.col, opacity: 0 }); g.appendChild(e); estela.push(e); }
    u.layer(b.svg).appendChild(g);
    var margen = Math.max(0, (b.h - 2 * b.rMax) / 2);
    b.gotas.push({ g: g, cuerpo: cuerpo, brillo: brillo, estela: estela, t: 0, o: (Math.random() * 2 - 1) * margen });
  }
  function puntoEn(b, g, t) {
    var mx = (b.f[0] + b.f[2]) / 2;
    return [b.u.bez(b.f[0], mx, mx, b.f[2], t), b.u.bez(b.f[1] + b.h / 2 + g.o, b.f[1] + b.h / 2 + g.o, b.f[3] + b.h / 2 + g.o, b.f[3] + b.h / 2 + g.o, t)];
  }
  function salpicar(b) {
    // Anillo de salpicadura en el bloque destino al llegar la gota.
    var anillo = b.u.mk('circle', { cx: b.f[2], cy: b.f[3] + b.h / 2, r: Math.max(3, b.rMax), fill: 'none', stroke: '#fff', 'stroke-width': 2, class: 'lifeSplash' });
    b.u.layer(b.svg).appendChild(anillo);
    setTimeout(function () { if (anillo.parentNode) anillo.parentNode.removeChild(anillo); }, 850);
  }
  LifeFX.tick(function (dt) {
    for (var i = bandas.length - 1; i >= 0; i--) {
      var b = bandas[i];
      if (!b.svg.isConnected) { bandas.splice(i, 1); continue; }
      if (!b.u.vis(b.svg)) continue;
      b.timer += dt;
      if (b.timer >= b.intervalo && b.gotas.length < b.max) { b.timer = 0; soltar(b); }
      for (var j = b.gotas.length - 1; j >= 0; j--) {
        var g = b.gotas[j]; g.t += dt / b.dur;
        if (g.t >= 1 || !g.g.isConnected) { if (g.t >= 1 && g.g.isConnected) salpicar(b); if (g.g.parentNode) g.g.parentNode.removeChild(g.g); b.gotas.splice(j, 1); continue; }
        var t = g.t, r = b.r0 + (b.rMax - b.r0) * t, pt = puntoEn(b, g, t);
        var x = pt[0], y = pt[1];
        g.cuerpo.setAttribute('cx', x.toFixed(1)); g.cuerpo.setAttribute('cy', y.toFixed(1));
        g.cuerpo.setAttribute('r', r.toFixed(1));
        g.cuerpo.setAttribute('opacity', (Math.min(1, t * 8, (1 - t) * 5) * 0.85).toFixed(2));
        g.brillo.setAttribute('cx', (x - r * 0.35).toFixed(1)); g.brillo.setAttribute('cy', (y - r * 0.35).toFixed(1));
        g.brillo.setAttribute('r', Math.max(0.8, r * 0.28).toFixed(1));
        g.estela.forEach(function (e, k) {
          var tt = t - (k + 1) * 0.045;
          if (tt <= 0) { e.setAttribute('opacity', 0); return; }
          var p2 = puntoEn(b, g, tt), rr = Math.max(0.6, r * (0.55 - k * 0.14));
          e.setAttribute('cx', p2[0].toFixed(1)); e.setAttribute('cy', p2[1].toFixed(1));
          e.setAttribute('r', rr.toFixed(1));
          e.setAttribute('opacity', (0.55 - k * 0.16).toFixed(2));
        });
      }
    }
  });
})();

// ---- efectos/goteo-embudo.js ----
// Un flujo gotea por las etapas del embudo estrechándose; la velocidad es ∝ al ancho de cada etapa.
(function () {
  var embudos = [], gotas = [];
  LifeFX.efecto('goteo-embudo', { titulo: 'Goteo de embudo', para: ['embudo'], costo: 'bajo', descripcion: 'Un flujo gotea por las etapas estrechándose; en la etapa más ancha cae más rápido.', aplicar: function (c) {
    var list = [];
    c.marks.forEach(function (m, i) {
      var b; try { b = m.getBBox(); } catch (e) { return; }
      if (b.width < 8 || b.height < 6) return;
      list.push({ el: m, x: b.x, y: b.y, w: b.width, h: b.height, cx: b.x + b.width / 2, share: c.shares[i] || 0 });
    });
    list.sort(function (a, b) { return a.y - b.y; });
    if (list.length < 2) return;
    embudos.push({ svg: c.svg, layer: c.u.layer(c.svg), list: list, acc: Math.random() * 0.5 });
  } });
  function salpicar(f, x, y) {
    for (var k = 0; k < 3; k++) {
      var m = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      m.setAttribute('cx', x.toFixed(1)); m.setAttribute('cy', y.toFixed(1)); m.setAttribute('r', (1 + Math.random() * 0.8).toFixed(1));
      m.setAttribute('fill', '#ffffff'); m.setAttribute('opacity', 0.9);
      f.layer.appendChild(m);
      gotas.push({ c: m, svg: f.svg, mini: true, x: x, y: y, vx: (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 26), vy: -(15 + Math.random() * 35), t: 0, vida: 0.3 + Math.random() * 0.12 });
    }
  }
  LifeFX.tick(function (dt) {
    var i, f, q;
    for (i = embudos.length - 1; i >= 0; i--) {
      f = embudos[i];
      if (!f.svg.isConnected || !f.list.every(function (s) { return s.el.isConnected; })) { embudos.splice(i, 1); continue; }
      f.acc += (1 + 3 * f.list[0].share) * dt;
      while (f.acc >= 1 && gotas.length < 48) {
        f.acc -= 1;
        var s0 = f.list[0];
        var d = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        d.setAttribute('cx', s0.cx.toFixed(1)); d.setAttribute('cy', (s0.y + 1).toFixed(1));
        d.setAttribute('r', (2 + 2.5 * s0.share).toFixed(1)); d.setAttribute('fill', '#ffffff'); d.setAttribute('opacity', 0.9);
        f.layer.appendChild(d);
        gotas.push({ c: d, svg: f.svg, fun: f, mini: false, etapa: 0, x: s0.cx, y: s0.y + 1, t: 0, ph: Math.random() * 6.28 });
      }
    }
    for (i = gotas.length - 1; i >= 0; i--) {
      q = gotas[i];
      if (!q.c.isConnected || !q.svg.isConnected) { gotas.splice(i, 1); continue; }
      q.t += dt;
      if (q.mini) {
        if (q.t > q.vida) { if (q.c.parentNode) q.c.parentNode.removeChild(q.c); gotas.splice(i, 1); continue; }
        q.vy += 200 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
        q.c.setAttribute('cx', q.x.toFixed(1)); q.c.setAttribute('cy', q.y.toFixed(1));
        q.c.setAttribute('opacity', (0.9 * (1 - q.t / q.vida)).toFixed(2));
        continue;
      }
      if (!q.fun.list.every(function (s) { return s.el.isConnected; })) { if (q.c.parentNode) q.c.parentNode.removeChild(q.c); gotas.splice(i, 1); continue; }
      var s = q.fun.list[q.etapa], vy = 26 + 170 * s.share;
      q.y += vy * dt;
      q.x = s.cx + Math.sin(q.t * 3 + q.ph) * Math.min(4, s.w * 0.06);
      if (q.y >= s.y + s.h - 1) {
        q.etapa++;
        if (q.etapa >= q.fun.list.length) { salpicar(q.fun, q.x, s.y + s.h - 1); if (q.c.parentNode) q.c.parentNode.removeChild(q.c); gotas.splice(i, 1); continue; }
        var sn = q.fun.list[q.etapa];
        q.y = sn.y + 1; q.x = sn.cx;
        q.c.setAttribute('r', (2 + 2.5 * sn.share).toFixed(1));
      }
      q.c.setAttribute('cx', q.x.toFixed(1)); q.c.setAttribute('cy', q.y.toFixed(1));
    }
  });
})();

// ---- efectos/gradiente-flujo.js ----
// Columnas con gradiente que fluye: cada columna toma un degradado según su
// valor (frío abajo, cálido arriba) y una banda clara sube por ella en bucle;
// más valor, flujo más rápido (como el demo).
LifeFX.efecto('gradiente-flujo', { titulo: 'Gradiente que fluye', para: ['barras-v'], costo: 'bajo', descripcion: 'El degradado cambia con el valor y una banda clara sube por cada columna; más valor, flujo más rápido.', aplicar: function (c) {
  var svg = c.svg, u = c.u;
  if (svg.__fxGradFlujo) return; svg.__fxGradFlujo = 1;
  function gradColor(v) {
    if (v < 55) return ['#0e7490', '#14B8D4'];
    if (v < 75) return ['#0f7f86', '#3fc1c7'];
    if (v < 88) return ['#b45309', '#f59e0b'];
    return ['#b91c1c', '#f97316'];
  }
  var defs = u.defs(svg), L = u.layer(svg);
  var wmax = Math.max.apply(null, c.marks.map(function (r) { return u.num(r, 'height'); }).concat([1]));
  c.marks.forEach(function (r) {
    var x = u.num(r, 'x'), y = u.num(r, 'y'), w = u.num(r, 'width'), h = u.num(r, 'height');
    if (w < 3 || h < 4) return;
    var cols = gradColor(h / wmax * 100), id = u.id('gf');
    var g = u.mk('linearGradient', { id: id, x1: 0, y1: 1, x2: 0, y2: 0 });
    g.appendChild(u.mk('stop', { offset: '0', 'stop-color': cols[0] }));
    g.appendChild(u.mk('stop', { offset: '1', 'stop-color': cols[1] }));
    defs.appendChild(g);
    r.setAttribute('fill', 'url(#' + id + ')');
    var cp = u.id('cg'), clip = u.mk('clipPath', { id: cp });
    clip.appendChild(u.mk('rect', { x: x, y: y, width: w, height: h, rx: 3 }));
    defs.appendChild(clip);
    var bh = Math.max(18, h * 0.28), dur = (3.2 - 1.9 * h / wmax).toFixed(2) + 's';
    var grp = u.mk('g', { 'clip-path': 'url(#' + cp + ')' });
    var band = u.mk('rect', { x: x, y: y + h, width: w, height: bh, fill: '#ffffff', opacity: 0.38 });
    band.appendChild(u.mk('animate', { attributeName: 'y', from: y + h, to: y - bh, dur: dur, repeatCount: 'indefinite' }));
    grp.appendChild(band); L.appendChild(grp);
  });
} });

// ---- efectos/grafo-fuerza.js ----
// NUEVO · Grafo dirigido por fuerza: los nodos parten del centro y se acomodan
// en su sitio como si la simulación de fuerzas acabara de asentarse; luego
// derivan suave en su sitio y las aristas los siguen.
// Tipo 'red': el DRAW de la galería marca los nodos con data-red="nodo" y las
// aristas con data-red="arista" (path 'M x1,y1 L x2,y2'). Las etiquetas de cada
// nodo (letra y volumen, con x = cx del nodo) viajan con él. El arrastre y el
// clic quedan solo en la página demo.
(function () {
  var grafos = [];
  LifeFX.efecto('grafo-fuerza', { titulo: 'Grafo dirigido por fuerza', para: ['red'], costo: 'medio', descripcion: 'Los nodos se asientan desde el centro como en una simulación de fuerzas y luego derivan suave.', aplicar: function (c) {
    var u = c.u, svg = c.svg;
    if (svg.__fxGrafo) return; svg.__fxGrafo = 1;
    var nodos = [].slice.call(svg.querySelectorAll('[data-red="nodo"]'));
    if (!nodos.length) return;
    var W = +svg.getAttribute('width') || 300, H = +svg.getAttribute('height') || 190, CX = W / 2, CY = H / 2;
    var textos = [].slice.call(svg.querySelectorAll('text'));
    var lista = nodos.map(function (m, i) {
      var r = u.num(m, 'r') || 10, x1 = u.num(m, 'cx'), y1 = u.num(m, 'cy');
      var mios = textos.filter(function (t) { return Math.abs(u.num(t, 'x') - x1) < 1 && u.num(t, 'y') >= y1 - 8 && u.num(t, 'y') <= y1 + r + 16; }).map(function (t) { return { t: t, x: u.num(t, 'x'), y: u.num(t, 'y') }; });
      return { m: m, textos: mios, x0: CX, y0: CY, x1: x1, y1: y1, r: r, amp: 1 + r * 0.08, wx: 0.3 + Math.random() * 0.3, wy: 0.25 + Math.random() * 0.3, px: Math.random() * 6.28, py: Math.random() * 6.28, retardo: i * 0.12 };
    });
    var aristas = [].slice.call(svg.querySelectorAll('[data-red="arista"]')).map(function (p) {
      var d = p.getAttribute('d') || '';
      var m = /M\s*([\d.]+)[, ]\s*([\d.]+)\s*L\s*([\d.]+)[, ]\s*([\d.]+)/.exec(d);
      if (!m) return null;
      function cerca(x, y) { var mejor = null, bd = 1e9; lista.forEach(function (nd, i) { var dd = (nd.x1 - x) * (nd.x1 - x) + (nd.y1 - y) * (nd.y1 - y); if (dd < bd) { bd = dd; mejor = i; } }); return mejor; }
      return { p: p, a: cerca(+m[1], +m[2]), b: cerca(+m[3], +m[4]) };
    }).filter(function (a) { return a && a.a !== null && a.b !== null; });
    grafos.push({ svg: svg, lista: lista, aristas: aristas, t: 0, u: u });
  } });
  LifeFX.tick(function (dt) {
    for (var i = grafos.length - 1; i >= 0; i--) {
      var q = grafos[i]; if (!q.lista[0].m.isConnected) { grafos.splice(i, 1); continue; } if (!q.u.vis(q.svg)) continue;
      q.t += dt;
      q.lista.forEach(function (nd) {
        var k = Math.max(0, Math.min(1, (q.t - nd.retardo) / 1.1));
        var e = 1 - Math.pow(1 - k, 3);
        var dx = nd.amp * Math.sin(q.t * nd.wx + nd.px), dy = nd.amp * Math.cos(q.t * nd.wy + nd.py);
        nd.x = nd.x0 + (nd.x1 - nd.x0) * e + dx * e; nd.y = nd.y0 + (nd.y1 - nd.y0) * e + dy * e;
        nd.m.setAttribute('cx', nd.x.toFixed(1)); nd.m.setAttribute('cy', nd.y.toFixed(1));
        nd.textos.forEach(function (o) {
          o.t.setAttribute('x', (o.x + nd.x - nd.x1).toFixed(1));
          o.t.setAttribute('y', (o.y + nd.y - nd.y1).toFixed(1));
        });
      });
      q.aristas.forEach(function (ar) {
        var a = q.lista[ar.a], b = q.lista[ar.b];
        ar.p.setAttribute('d', 'M' + a.x.toFixed(1) + ',' + a.y.toFixed(1) + ' L' + b.x.toFixed(1) + ',' + b.y.toFixed(1));
      });
    }
  });
})();

// ---- efectos/hexbin-densidad-2d.js ----
// Hexbin de densidad 2D: las celdas aparecen en oleada, las más densas primero; la más densa late.
// Tipo 'hexbin-2d': el clasificador NO detecta este tipo (lo vería como 'radar'),
// así que solo se activa con data-fx explícito: data-fx="hexbin-2d". El DRAW marca las
// celdas con data-hex="celda" (data-n = conteo) y la más densa con data-densa="1".
// Slug con sufijo '-2d': 'hexbin-densidad' ya lo usa mapas-mundo y 'hexbin' el tema
// de dispersión (el merge resuelve duplicados).
LifeFX.efecto('hexbin-densidad-2d', { titulo: 'Hexbin en oleada', para: ['hexbin-2d'], costo: 'bajo', descripcion: 'Las celdas aparecen en oleada, las más densas primero; la más densa late.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxHexbin2d) return; svg.__fxHexbin2d = 1;
  var cells = [].slice.call(svg.querySelectorAll('[data-hex="celda"]'));
  cells.sort(function (a, b) { return (+b.getAttribute('data-n') || 0) - (+a.getAttribute('data-n') || 0); });
  cells.forEach(function (p, i) {
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
    p.style.animation = 'lifeHexIn .45s ease-out ' + Math.min(i * 0.028, 1.4).toFixed(2) + 's both' + (p.hasAttribute('data-densa') ? ', lifeHexPulso 1.6s ease-in-out 2s infinite' : '');
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeHexIn{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:scale(1)}}@keyframes lifeHexPulso{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}'; document.head.appendChild(s); })();

// ---- efectos/hexbin-densidad-mundial.js ----
// NUEVO · Hexbin de densidad mundial: las celdas respiran según su densidad;
// las más densas laten más fuerte. El DRAW marca cada celda con
// data-mapa="hex" y data-n (puntos en la celda).
// Slug con sufijo '-mundial': 'hexbin-densidad' ya existe en el tema de
// distribución (ronda 1) y 'hexbin' en el de dispersión.
LifeFX.efecto('hexbin-densidad-mundial', { titulo: 'Hexbin mundial', para: ['hexbin-densidad-mundial'], costo: 'bajo', descripcion: 'Las celdas respiran según su densidad; las más densas laten más fuerte.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxHexbinMundial) return; svg.__fxHexbinMundial = 1;
  var hexes = [].slice.call(svg.querySelectorAll('[data-mapa="hex"]'));
  if (!hexes.length) return;
  var nmax = 0;
  hexes.forEach(function (h) { nmax = Math.max(nmax, parseFloat(h.getAttribute('data-n') || '0') || 0); });
  hexes.forEach(function (h) {
    var n = parseFloat(h.getAttribute('data-n') || '0') || 0, t = nmax ? n / nmax : 0;
    h.style.setProperty('--fxg', (1.1 + 0.6 * t).toFixed(2));
    h.style.animation = 'lifeHexbinMundial ' + (3 + 2 * (1 - t)).toFixed(2) + 's ease-in-out ' + ((1 - t) * 1.2).toFixed(2) + 's infinite';
  });
  var pulso = svg.querySelector('[data-mapa="pulso"]');
  if (pulso) pulso.setAttribute('class', 'lifePulse');
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeHexbinMundial{0%,100%{filter:none}50%{filter:brightness(var(--fxg,1.3)) saturate(1.25)}}'; document.head.appendChild(s); })();

// ---- efectos/hexbin-oleada.js ----
// NUEVO · Hexbin en oleada: los hexágonos aparecen en oleada desde el centro
// (los del centro primero) y los 3 más densos laten suave.
// Tipo 'hexbin' (NUEVO): el clasificador NO lo detecta, así que solo se activa
// con data-fx explícito: data-fx="hexbin:hexbin-oleada". El DRAW de la galería
// marca cada hexágono con data-hex="celda" y data-n="llamadas"; una gráfica real
// debe marcarlos igual. Slug con sufijo '-oleada' para no chocar con el
// 'hexbin-densidad' de distribución y mapas-mundo (el merge resuelve el tipo).
LifeFX.efecto('hexbin-oleada', { titulo: 'Hexbin en oleada', para: ['hexbin'], costo: 'medio', descripcion: 'Los hexágonos aparecen en oleada desde el centro; los más densos laten suave.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxHexbin) return; svg.__fxHexbin = 1;
  var celdas = [].slice.call(svg.querySelectorAll('[data-hex="celda"]'));
  if (!celdas.length) return;
  var cx0 = 0, cy0 = 0;
  celdas.forEach(function (h) { try { var b = h.getBBox(); cx0 += b.x + b.width / 2; cy0 += b.y + b.height / 2; } catch (e) { /* sin caja */ } });
  cx0 /= celdas.length; cy0 /= celdas.length;
  var top = celdas.slice().sort(function (a, b) { return (+b.getAttribute('data-n') || 0) - (+a.getAttribute('data-n') || 0); }).slice(0, 3);
  celdas.forEach(function (h) {
    var d = 0;
    try { var b2 = h.getBBox(); d = Math.hypot(b2.x + b2.width / 2 - cx0, b2.y + b2.height / 2 - cy0) / 380; } catch (e) { d = 0; }
    h.style.transformBox = 'fill-box'; h.style.transformOrigin = 'center';
    h.style.animation = (top.indexOf(h) >= 0 ? 'lifeHexEntra .5s cubic-bezier(.2,.7,.3,1) both, lifeHexLate 2.4s ease-in-out 1s infinite' : 'lifeHexEntra .5s cubic-bezier(.2,.7,.3,1) both');
    h.style.animationDelay = (d * 0.6).toFixed(2) + 's, 1s';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeHexEntra{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:scale(1)}}@keyframes lifeHexLate{0%,100%{opacity:.85}50%{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/hexmap-mundial.js ----
// NUEVO · Hexmap mundial: los hexágonos se encienden en oleada de oeste a
// este; las zonas de más valor brillan más. El DRAW marca cada celda con
// data-mapa="hex" y data-x (posición) y el máximo con data-mapa="pulso".
LifeFX.efecto('hexmap-mundial', { titulo: 'Oleada hexagonal', para: ['hexmap-mundial'], costo: 'bajo', descripcion: 'Los hexágonos se encienden en oleada de oeste a este; las zonas de más valor brillan más.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxHexmapMundial) return; svg.__fxHexmapMundial = 1;
  var hexes = [].slice.call(svg.querySelectorAll('[data-mapa="hex"]'));
  if (!hexes.length) return;
  var x0 = 1e9, x1 = -1e9;
  hexes.forEach(function (h) { var x = +h.getAttribute('data-x') || 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); });
  hexes.forEach(function (h) {
    var x = +h.getAttribute('data-x') || 0, d = x1 > x0 ? (x - x0) / (x1 - x0) : 0;
    h.style.animation = 'lifeHexmapMundial 4s ease-in-out ' + (d * 1.6).toFixed(2) + 's infinite';
  });
  var pulso = svg.querySelector('[data-mapa="pulso"]');
  if (pulso) pulso.setAttribute('class', 'lifePulse');
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeHexmapMundial{0%,100%{filter:none}12%{filter:brightness(1.45) saturate(1.35)}}'; document.head.appendChild(s); })();

// ---- efectos/histograma-morph.js ----
// Histograma que cambia: los bins morphosean entre periodos (la distribución
// se desplaza) y el bin que más cambia destella (como el demo, sin botones:
// los periodos rotan solos).
(function () {
  var histos = [];
  function smooth(x) { return x * x * (3 - 2 * x); }
  LifeFX.efecto('histograma-morph', { titulo: 'Distribución que cambia', para: ['histograma'], costo: 'bajo', descripcion: 'Los bins morphosean entre periodos y el bin que más cambia destella.', aplicar: function (c) {
    var svg = c.svg, u = c.u;
    if (svg.__fxHistMorph) return; svg.__fxHistMorph = 1;
    var bins = c.marks.slice().sort(function (a, b) { return u.num(a, 'x') - u.num(b, 'x'); });
    if (bins.length < 3) return;
    var h0 = bins.map(function (r) { return u.num(r, 'height'); });
    var base = bins.map(function (r) { return u.num(r, 'y') + u.num(r, 'height'); });
    function rot(a, k) { return a.map(function (v, i) { return a[(i + k) % a.length]; }); }
    histos.push({ svg: svg, u: u, bins: bins, h0: h0, base: base, periodos: [h0, rot(h0, 2), rot(h0, 5)], phase: 0, t: 0, mt: 0, morphing: false, from: null, to: null, cur: h0.slice() });
  } });
  LifeFX.tick(function (dt) {
    for (var i = histos.length - 1; i >= 0; i--) {
      var q = histos[i]; if (!q.bins[0].isConnected) { histos.splice(i, 1); continue; } if (!q.u.vis(q.svg)) continue;
      q.t += dt;
      if (!q.morphing && q.t >= 3.2) {
        var np = (q.phase + 1) % q.periodos.length;
        q.from = q.cur.slice(); q.to = q.periodos[np];
        var maxD = 0, maxI = -1;
        q.to.forEach(function (v, k) { var d = Math.abs(v - q.from[k]); if (d > maxD) { maxD = d; maxI = k; } });
        if (maxI >= 0 && maxD > 0) { var b = q.bins[maxI]; b.classList.remove('lifeHistDestello'); void b.getBoundingClientRect(); b.classList.add('lifeHistDestello'); }
        q.morphing = true; q.mt = 0; q.t = 0; q.phase = np;
      }
      if (q.morphing) {
        q.mt += dt; var k = Math.min(1, q.mt / 0.7), e = smooth(k);
        q.bins.forEach(function (r, idx) {
          var h = q.from[idx] + (q.to[idx] - q.from[idx]) * e;
          q.cur[idx] = h;
          r.setAttribute('y', (q.base[idx] - h).toFixed(1));
          r.setAttribute('height', Math.max(0, h).toFixed(1));
        });
        if (k >= 1) q.morphing = false;
      }
    }
  });
  var s = document.createElement('style'); s.textContent = '@keyframes lifeHistDestello{0%,100%{filter:brightness(1)}50%{filter:brightness(1.7) drop-shadow(0 0 6px #f59e0b)}}.lifeHistDestello{animation:lifeHistDestello 1s ease-out 2}'; document.head.appendChild(s);
})();

// ---- efectos/hitos-pop.js ----
// NUEVO · Línea de tiempo de hitos: el eje se traza y los hitos aparecen en orden cronológico.
// Tipo 'linea-tiempo': el clasificador de nucleo-lifefx.js NO detecta este tipo (lo vería como líneas),
// así que solo se activa con data-fx explícito: data-fx="linea-tiempo:hitos-pop".
// El DRAW de la galería marca el eje con data-linea="eje" y cada hito con data-linea="hito";
// una línea de tiempo real debe marcarlos igual para que el efecto los encuentre.
LifeFX.efecto('hitos-pop', { titulo: 'Hitos que aparecen', para: ['linea-tiempo'], costo: 'medio', descripcion: 'El eje se traza y los hitos aparecen en orden cronológico.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxHitos) return; svg.__fxHitos = 1;
  var eje = svg.querySelector('[data-linea="eje"]');
  if (eje) {
    var L = 0; try { L = eje.getTotalLength(); } catch (e) { L = 0; }
    if (L > 0) {
      eje.style.setProperty('--fxlen', L.toFixed(1));
      eje.style.setProperty('stroke-dasharray', L.toFixed(1)); // en estilo, no en atributo: así no la toma lifeAnts
      eje.style.animation = 'lifeHitoTrazo 1.2s ease forwards';
    }
  }
  [].forEach.call(svg.querySelectorAll('[data-linea="hito"]'), function (g, i) {
    g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center';
    g.style.animation = 'lifeHitoPop .45s cubic-bezier(.2,1.4,.4,1) ' + (0.5 + i * 0.35).toFixed(2) + 's both';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeHitoTrazo{from{stroke-dashoffset:var(--fxlen,400)}to{stroke-dashoffset:0}}@keyframes lifeHitoPop{from{transform:scale(0);opacity:0}to{transform:scale(1);opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/horizonte-despliega.js ----
// NUEVO · Horizonte: las bandas de cada serie se despliegan de arriba a abajo, una serie tras otra.
// Tipo 'horizonte': el clasificador de nucleo-lifefx.js NO detecta este tipo (lo vería como área),
// así que solo se activa con data-fx explícito: data-fx="horizonte:horizonte-despliega".
// El DRAW de la galería marca cada banda con data-horizonte="banda" (data-serie y data-banda);
// un gráfico de horizonte real debe marcarlas igual para que el efecto las encuentre.
LifeFX.efecto('horizonte-despliega', { titulo: 'Bandas que se despliegan', para: ['horizonte'], costo: 'medio', descripcion: 'Las bandas de cada serie se despliegan de arriba a abajo, una serie tras otra.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxHorizonte) return; svg.__fxHorizonte = 1;
  [].forEach.call(svg.querySelectorAll('[data-horizonte="banda"]'), function (p) {
    var si = +p.getAttribute('data-serie') || 0, k = +p.getAttribute('data-banda') || 0;
    p.style.animation = 'lifeHorizDespliega .6s ease ' + (si * 0.09 + k * 0.04).toFixed(2) + 's both';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeHorizDespliega{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}'; document.head.appendChild(s); })();

// ---- efectos/horizonte-plegado.js ----
// Horizon chart / línea plegada: las bandas se despliegan al entrar, fila por fila;
// la marca del peor día destella en rojo. El DRAW marca cada banda con
// data-horizonte="banda" y la marca del peor día con data-horizonte="peor".
LifeFX.efecto('horizonte-plegado', { titulo: 'Horizonte plegado', para: ['horizonte-plegado'], costo: 'medio', descripcion: 'Las bandas se despliegan al entrar, fila por fila, y el peor día destella en rojo.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxHorizonte) return; svg.__fxHorizonte = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var bandas = svg.querySelectorAll('[data-horizonte="banda"]');
  if (!bandas.length) bandas = c.marks;
  [].forEach.call(bandas, function (p, i) {
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = '50% 100%';
    p.style.animation = 'lifeHorizonteDespliega .55s cubic-bezier(.2,.7,.3,1) ' + (i * 0.06).toFixed(2) + 's backwards';
  });
  [].forEach.call(svg.querySelectorAll('[data-horizonte="peor"]'), function (p) {
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
    p.style.animation = 'lifeHorizonteDestello 1.6s ease-out infinite';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeHorizonteDespliega{from{transform:scaleY(0)}to{transform:scaleY(1)}}@keyframes lifeHorizonteDestello{0%{opacity:.9;transform:scale(.6)}70%{opacity:0;transform:scale(2.4)}100%{opacity:0;transform:scale(2.4)}}'; document.head.appendChild(s); })();

// ---- efectos/latido.js ----
// Latido doble tipo corazón, en ráfagas: dos latidos y una pausa de quietud
// (el corazón late por pulsos, no sin parar). Frecuencia ∝ tamaño de la burbuja.
LifeFX.efecto('latido', { titulo: 'Latido', para: ['burbujas'], costo: 'muy bajo', descripcion: 'Laten en ráfagas: dos latidos y una pausa; las más grandes laten más seguido.', aplicar: function (c) {
  c.marks.forEach(function (m, i) { m.style.transformBox = 'fill-box'; m.style.transformOrigin = 'center'; var base = Math.max(0.7, 2.6 - c.shares[i] * 6); m.style.animation = 'fxLatido ' + (base + 1.2).toFixed(2) + 's ease-in-out infinite'; });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes fxLatido{0%,32%,100%{transform:scale(1)}8%{transform:scale(1.08)}16%{transform:scale(.98)}24%{transform:scale(1.05)}}'; document.head.appendChild(s); })();

// ---- efectos/linea-dibuja.js ----
// Línea que se dibuja (draw-in): el trazo se revela de izquierda a derecha como si
// lo dibujara una pluma y cada punto aparece justo cuando llega el trazo; el máximo
// y el mínimo quedan marcados. El DRAW de 'lineas' ya existe en la galería: la línea
// lleva data-linea="trazo" y los puntos data-linea="punto" (máximo/mínimo con
// data-linea="max" / "min"). El clasificador encuentra la línea como grupo 'lineas'.
LifeFX.efecto('linea-dibuja', { titulo: 'Línea que se dibuja', para: ['lineas'], costo: 'muy bajo', descripcion: 'El trazo se revela de izquierda a derecha como si lo dibujara una pluma; cada punto aparece justo cuando llega el trazo.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxLineaDibuja) return; svg.__fxLineaDibuja = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var trazo = svg.querySelector('[data-linea="trazo"]') || c.marks[0];
  if (trazo) {
    var len = 100;
    try { len = trazo.getTotalLength(); } catch (e) { len = 100; }
    trazo.style.strokeDasharray = String(len); trazo.style.strokeDashoffset = String(len);
    trazo.style.animation = 'lifeDibujaTrazo 2.2s ease-in-out forwards';
  }
  var puntos = svg.querySelectorAll('[data-linea="punto"]');
  var n = puntos.length || 1;
  [].forEach.call(puntos, function (p, i) {
    p.style.opacity = '0';
    p.style.animation = 'lifeDibujaPunto .3s ease-out ' + (2.2 * (i + 1) / n).toFixed(2) + 's forwards';
  });
  [].forEach.call(svg.querySelectorAll('[data-linea="max"], [data-linea="min"]'), function (p) {
    p.style.opacity = '0';
    p.style.animation = 'lifeDibujaPunto .4s ease-out 2.3s forwards';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeDibujaTrazo{to{stroke-dashoffset:0}}@keyframes lifeDibujaPunto{to{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/linea-escalon.js ----
// Línea escalonada: los escalones aparecen uno por uno; cada salto vertical destella
// al aparecer (verde si sube, rojo si baja) y el escalón actual queda resaltado con
// su punto latiendo. El DRAW marca los tramos horizontales con data-escalon="h",
// los saltos con data-escalon="v" y los puntos con data-escalon="punto".
LifeFX.efecto('linea-escalon', { titulo: 'Línea escalonada', para: ['linea-escalon'], costo: 'bajo', descripcion: 'Los escalones aparecen uno por uno; cada salto destella al aparecer y el escalón actual queda resaltado.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxEscalon) return; svg.__fxEscalon = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var hs = svg.querySelectorAll('[data-escalon="h"]');
  if (!hs.length) hs = c.marks;
  [].forEach.call(hs, function (p, i) {
    p.style.opacity = '0'; p.style.transition = 'opacity .35s ease';
    setTimeout(function () { p.style.opacity = '1'; }, i * 420);
  });
  [].forEach.call(svg.querySelectorAll('[data-escalon="v"]'), function (p, i) {
    p.style.opacity = '0';
    setTimeout(function () { p.style.opacity = '1'; p.style.animation = 'lifeEscalonFlash .7s ease-out'; }, i * 420 + 300);
  });
  [].forEach.call(svg.querySelectorAll('[data-escalon="punto"]'), function (p, i) {
    p.style.opacity = '0';
    setTimeout(function () { p.style.opacity = '1'; }, i * 420);
  });
  var actual = svg.querySelector('[data-escalon="actual"]');
  if (actual) setTimeout(function () { actual.style.animation = 'lifeEscalonPulso 1.4s ease-in-out infinite'; }, hs.length * 420);
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeEscalonFlash{0%{stroke-width:7;opacity:1}100%{stroke-width:2.5;opacity:1}}@keyframes lifeEscalonPulso{0%,100%{opacity:1}50%{opacity:.35}}'; document.head.appendChild(s); })();

// ---- efectos/linea-meta.js ----
// NUEVO · Línea de meta: dibuja la meta como línea de referencia con la zona de pico sombreada y marca máximo/mínimo.
// La meta viene de la MISMA configuración que el semáforo (nunca fija en el código):
//   en el SVG/panel: data-meta="90" data-min="88" data-max="100" data-direccion="mayor" data-kpi="ns"
//   o en JS: LifeFX.config({ umbrales: { ns: { meta: 90, direccion: 'mayor' } } }) y data-kpi="ns" en el panel.
//   o directa en píxeles: data-meta-y="62" (y en el SVG). Sin escala ni data-meta-y, reutiliza la línea ámbar
//   punteada existente (patrón de meta-pulso) como meta. Solo dibuja en la capa g.lifeL: nunca mueve ni tapa el dato
//   (a salvo de la lección de entrada: no toca transform de las marcas).
// Formato español de cifras (decisión 5): miles con punto, decimal con coma.
// (toLocaleString('es-MX') formatea anglosajón — "98.6" — así que no se usa.)
function fmtES01(n) {
  var r = Math.round(n * 10) / 10, neg = r < 0, a = Math.abs(r), dec = (r % 1 === 0) ? 0 : 1, f = a.toFixed(dec), p = f.split('.');
  return (neg ? '-' : '') + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (p[1] ? ',' + p[1] : '');
} // 0-1 decimales: 90 → "90", 98,6 → "98,6", 99,96 → "100" (como el toLocaleString anterior)
LifeFX.efecto('linea-meta', { titulo: 'Línea de meta', para: ['lineas', 'barras-v', 'barras-h'], costo: 'muy bajo', descripcion: 'Dibuja la línea de meta con la zona de pico sombreada y marca el máximo y el mínimo.', aplicar: function (c) {
  var u = c.u, svg = c.svg;
  if (svg.querySelector(':scope > g.lifeL [data-life-meta]')) return; // ya dibujada
  var host = svg.closest('[data-meta], [data-meta-y], [data-kpi]') || svg;
  function attr(k) { return svg.getAttribute('data-' + k) || (host !== svg && host.getAttribute ? host.getAttribute('data-' + k) : null); }
  var kpi = attr('kpi'), cfg = (kpi && LifeFX.umbrales && LifeFX.umbrales[kpi]) || {};
  var meta = attr('meta') != null ? +attr('meta') : (cfg.meta != null ? +cfg.meta : NaN);
  var min = attr('min') != null ? +attr('min') : NaN, max = attr('max') != null ? +attr('max') : NaN;
  var mayor = (attr('direccion') || cfg.direccion || 'mayor') !== 'menor';
  var W = u.num(svg, 'width') || svg.viewBox.baseVal.width || 300, H = u.num(svg, 'height') || svg.viewBox.baseVal.height || 190;
  // Caja del área de dibujo: unión de las marcas (sin la capa lifeL).
  var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  c.marks.forEach(function (m) { try { var b = m.getBBox(), mm = u.toLocal(m, svg); if (!mm) return; [[b.x, b.y], [b.x + b.width, b.y + b.height]].forEach(function (p) { var q = new DOMPoint(p[0], p[1]).matrixTransform(mm); x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }); } catch (e) { /* marca sin caja */ } });
  if (x0 > x1) { x0 = 8; x1 = W - 8; y0 = 8; y1 = H - 8; }
  var horizontal = c.tipo === 'barras-h';
  var pos = null; // coordenada de la meta (y en vertical, x en horizontal)
  if (attr('meta-y') != null) pos = +attr('meta-y');
  else if (attr('meta-x') != null) pos = +attr('meta-x');
  else if (isFinite(meta) && isFinite(min) && isFinite(max) && max > min) pos = horizontal ? x0 + (meta - min) / (max - min) * (x1 - x0) : y1 - (meta - min) / (max - min) * (y1 - y0);
  else { // sin escala: reutiliza la línea ámbar punteada existente como meta (patrón meta-pulso)
    [].forEach.call(svg.querySelectorAll('[data-meta], line[stroke-dasharray]'), function (l) {
      if (pos != null) return;
      if (l.hasAttribute('data-meta')) { pos = horizontal ? u.num(l, 'x1') : u.num(l, 'y1'); return; }
      if ((l.getAttribute('stroke') || '').toLowerCase() === '#eda100' && Math.abs(u.num(l, 'y1') - u.num(l, 'y2')) < 0.5) pos = u.num(l, 'y1');
    });
  }
  if (pos == null || !isFinite(pos)) return;
  var L = u.layer(svg);
  var shade, line, label;
  if (horizontal) {
    shade = u.mk('rect', { x: mayor ? pos : x0, y: y0, width: mayor ? Math.max(0, x1 - pos) : Math.max(0, pos - x0), height: y1 - y0, fill: '#1baf7a', 'fill-opacity': 0.08, 'data-life-meta': 'zona' });
    line = u.mk('line', { x1: pos, y1: y0, x2: pos, y2: y1, stroke: '#eda100', 'stroke-width': 1.5, 'stroke-dasharray': '5 4', 'data-life-meta': 'linea' });
    label = u.mk('text', { x: Math.min(pos + 4, x1 - 4), y: y0 + 12, 'font-size': 10.5, fill: '#a35b00', 'data-life-meta': 'etiqueta' });
  } else {
    shade = u.mk('rect', { x: x0, y: mayor ? y0 : pos, width: x1 - x0, height: mayor ? Math.max(0, pos - y0) : Math.max(0, y1 - pos), fill: '#1baf7a', 'fill-opacity': 0.08, 'data-life-meta': 'zona' });
    line = u.mk('line', { x1: x0, y1: pos, x2: x1, y2: pos, stroke: '#eda100', 'stroke-width': 1.5, 'stroke-dasharray': '5 4', 'data-life-meta': 'linea' });
    label = u.mk('text', { x: x1, y: Math.max(11, pos - 5), 'text-anchor': 'end', 'font-size': 10.5, fill: '#a35b00', 'data-life-meta': 'etiqueta' });
  }
  label.textContent = 'Meta ' + (isFinite(meta) ? fmtES01(meta) + (attr('unidad') || (attr('formato') === 'pct' || cfg.formato === 'pct' ? ' %' : '')) : '');
  L.appendChild(shade); L.appendChild(line); L.appendChild(label);
  // La línea de meta respira suave (patrón meta-pulso) para que el ojo la encuentre sin tapar el dato;
  // la zona y las marcas quedan fijas. body.noanim (reducir movimiento) apaga la animación por CSS.
  line.style.animation = 'lifeMetaPulso 2.4s ease-in-out infinite';
  line.classList.add('lifeMetaPulso');
  // Máximo y mínimo: en líneas se muestrean los puntos del trazo; en barras, la más alta y la más baja.
  function marca(px, py, txt, color) {
    var d = u.mk('circle', { cx: px.toFixed(1), cy: py.toFixed(1), r: 4, fill: color, stroke: '#fff', 'stroke-width': 1.5, 'data-life-meta': 'extremo' });
    L.appendChild(d);
    if (txt) { var t = u.mk('text', { x: (px + 7).toFixed(1), y: (py - 6).toFixed(1), 'font-size': 10, fill: color, 'data-life-meta': 'extremo' }); t.textContent = txt; L.appendChild(t); }
  }
  function valAt(y) { return isFinite(min) && isFinite(max) && max > min ? min + (y1 - y) / (y1 - y0) * (max - min) : null; }
  if (c.tipo === 'lineas') {
    var paths = c.marks.filter(function (m) { return m.tagName === 'path' || m.tagName === 'polyline'; });
    var pMax = null, pMin = null;
    paths.forEach(function (p) {
      var len = 0; try { len = p.getTotalLength(); } catch (e) { return; }
      for (var d = 0; d <= len; d += Math.max(2, len / 80)) { var pt; try { pt = p.getPointAtLength(d); } catch (e) { continue; } if (!pMax || pt.y < pMax.y) pMax = pt; if (!pMin || pt.y > pMin.y) pMin = pt; }
    });
    if (pMax) { var v = valAt(pMax.y); marca(pMax.x, pMax.y, v != null ? 'máx ' + fmtES01(v) + ' %' : 'máx', '#1baf7a'); }
    if (pMin && (!pMax || Math.abs(pMin.x - pMax.x) > 12 || Math.abs(pMin.y - pMax.y) > 12)) { var v2 = valAt(pMin.y); marca(pMin.x, pMin.y, v2 != null ? 'mín ' + fmtES01(v2) + ' %' : 'mín', '#e34948'); }
  } else if (c.tipo === 'barras-v' || c.tipo === 'barras-h') {
    var best = null, worst = null;
    c.marks.forEach(function (r) {
      var s = horizontal ? u.num(r, 'width') : u.num(r, 'height');
      if (!best || s > best.s) best = { s: s, r: r }; if (!worst || s < worst.s) worst = { s: s, r: r };
    });
    if (best) { var cx = u.num(best.r, 'x') + u.num(best.r, 'width') / 2; marca(cx, horizontal ? u.num(best.r, 'y') + u.num(best.r, 'height') / 2 : u.num(best.r, 'y'), 'máx', '#1baf7a'); }
    if (worst && worst !== best) { var cx2 = u.num(worst.r, 'x') + u.num(worst.r, 'width') / 2; marca(cx2, horizontal ? u.num(worst.r, 'y') + u.num(worst.r, 'height') / 2 : u.num(worst.r, 'y'), 'mín', '#e34948'); }
  }
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeMetaPulso{0%,100%{opacity:1}50%{opacity:.55}}'; document.head.appendChild(s); })();

// ---- efectos/liquido.js ----
// Superficie de líquido ondulando en la punta de cada barra vertical. Amplitud y velocidad ∝ participación.
LifeFX.efecto('liquido', { titulo: 'Líquido', para: ['barras-v'], costo: 'bajo', descripcion: 'Ola en la punta de cada barra; la barra con más peso ondula más.', aplicar: function (c) {
  var u = c.u, defs = u.defs(c.svg);
  c.marks.forEach(function (r, i) {
    var x = u.num(r, 'x'), y = u.num(r, 'y'), w = u.num(r, 'width'), h = u.num(r, 'height'); if (w < 4 || h < 6) return;
    var share = c.shares[i], amp = Math.min(h * 0.25, 1.5 + share * 22), id = u.id('cl');
    var cp = u.mk('clipPath', { id: id }); cp.appendChild(u.mk('rect', { x: x, y: y, width: w, height: h })); defs.appendChild(cp);
    var g = u.mk('g', { 'clip-path': 'url(#' + id + ')' }), L = w * 2, d = 'M' + (x - L) + ',' + (y + amp * 2.2);
    for (var k = 0; k <= 8; k++) d += ' Q' + (x - L + (k + 0.25) * L / 4) + ',' + (y + (k % 2 ? amp * 3.4 : amp)) + ' ' + (x - L + (k + 0.5) * L / 4) + ',' + (y + amp * 2.2);
    d += ' L' + (x + L * 2) + ',' + (y - 2) + ' L' + (x - L) + ',' + (y - 2) + ' Z';
    var wave = u.mk('path', { d: d, fill: '#fff', 'fill-opacity': 0.55 });
    wave.appendChild(u.mk('animateTransform', { attributeName: 'transform', type: 'translate', from: '0 0', to: (L / 2) + ' 0', dur: Math.max(0.6, 2.6 - share * 8).toFixed(2) + 's', repeatCount: 'indefinite' }));
    g.appendChild(wave); u.layer(c.svg).appendChild(g);
  });
} });

// ---- efectos/llenado.js ----
// Las barras se vuelven a llenar desde la base cada cierto tiempo; la más alta se llena más rápido.
LifeFX.efecto('llenado', { titulo: 'Llenado', para: ['barras-v'], costo: 'bajo', descripcion: 'Cada barra se rellena desde la base en ciclos; más peso, ciclo más rápido.', aplicar: function (c) {
  var u = c.u, defs = u.defs(c.svg);
  c.marks.forEach(function (r, i) {
    var x = u.num(r, 'x'), y = u.num(r, 'y'), w = u.num(r, 'width'), h = u.num(r, 'height'); if (w < 3 || h < 4) return;
    var id = u.id('fl'), g = u.mk('linearGradient', { id: id, x1: 0, y1: 1, x2: 0, y2: 0 });
    g.appendChild(u.mk('stop', { offset: '0', 'stop-color': '#fff', 'stop-opacity': 0 })); g.appendChild(u.mk('stop', { offset: '0.85', 'stop-color': '#fff', 'stop-opacity': 0.5 })); g.appendChild(u.mk('stop', { offset: '1', 'stop-color': '#fff', 'stop-opacity': 0 })); defs.appendChild(g);
    var o = u.mk('rect', { x: x, y: y + h, width: w, height: 0, fill: 'url(#' + id + ')' }), dur = Math.max(1.2, 4 - c.shares[i] * 14).toFixed(2) + 's';
    o.appendChild(u.mk('animate', { attributeName: 'height', values: '0;' + h + ';' + h, keyTimes: '0;0.7;1', dur: dur, repeatCount: 'indefinite' }));
    o.appendChild(u.mk('animate', { attributeName: 'y', values: (y + h) + ';' + y + ';' + y, keyTimes: '0;0.7;1', dur: dur, repeatCount: 'indefinite' }));
    u.layer(c.svg).appendChild(o);
  });
} });

// ---- efectos/lluvia-linea.js ----
// Lluvia ligera que cae sobre la línea y salpica más donde el valor es más alto.
// Gotas finas caen verticalmente desde arriba del SVG hasta la línea; al tocarla
// estalla una salpicadura (anillo que se expande y se desvanece). La frecuencia de
// gotas en cada punto es proporcional al valor de la línea ahí (punto más alto =
// valor mayor = más salpicaduras y salpicaduras más grandes).
(function () {
  var lluvias = [];
  LifeFX.efecto('lluvia-linea', { titulo: 'Lluvia sobre la línea', para: ['lineas'], costo: 'bajo', descripcion: 'Gotas caen sobre la línea y salpican; donde el valor es mayor caen más gotas y las salpicaduras son más grandes.', aplicar: function (c) {
    var u = c.u;
    c.marks.forEach(function (p) {
      var L = 0; try { L = p.getTotalLength(); } catch (e) { return; }
      if (L < 60) return;
      var N = 28, pts = [], ys = [], i, pt;
      for (i = 0; i < N; i++) { pt = p.getPointAtLength(L * i / (N - 1)); pts.push(pt); ys.push(pt.y); }
      var yMax = Math.max.apply(null, ys), yMin = Math.min.apply(null, ys), span = Math.max(1, yMax - yMin);
      var ws = pts.map(function (q) { return 0.15 + (yMax - q.y) / span; });
      var col = p.getAttribute('stroke') || '#2a78d6';
      lluvias.push({ svg: c.svg, p: p, L: L, pts: pts, ws: ws, yMax: yMax, span: span, col: col, acc: Math.random(), drops: [], spl: [], layer: u.layer(c.svg) });
    });
  } });
  LifeFX.tick(function (dt) {
    for (var i = lluvias.length - 1; i >= 0; i--) {
      var q = lluvias[i];
      if (!q.p.isConnected) { lluvias.splice(i, 1); continue; }
      if (!LifeFX.u.vis(q.svg)) continue;
      // Generar gotas: frecuencia ∝ valor medio de la línea (más alta = más lluvia).
      q.acc += dt * 7;
      while (q.acc >= 1 && q.drops.length < 28) {
        q.acc -= 1;
        var k = LifeFX.u.wpick(q.ws), pt = q.pts[k], v = (q.yMax - pt.y) / q.span;
        var y0 = Math.max(2, pt.y - 110 - Math.random() * 60);
        var g = LifeFX.u.mk('line', { x1: pt.x.toFixed(1), x2: pt.x.toFixed(1), y1: y0.toFixed(1), y2: (y0 + 7).toFixed(1), stroke: '#8fb8e8', 'stroke-width': 1.2, opacity: 0.75 });
        q.layer.appendChild(g);
        q.drops.push({ el: g, x: pt.x, y: y0, ty: pt.y, vy: 200 + Math.random() * 90, v: v });
      }
      for (var j = q.drops.length - 1; j >= 0; j--) {
        var d = q.drops[j];
        d.y += d.vy * dt;
        if (d.y >= d.ty) {
          if (d.el.parentNode) d.el.parentNode.removeChild(d.el);
          q.drops.splice(j, 1);
          if (q.spl.length < 14) {
            var r0 = LifeFX.u.mk('circle', { cx: d.x.toFixed(1), cy: d.ty.toFixed(1), r: 1, fill: 'none', stroke: q.col, 'stroke-width': 1.4, opacity: 0.8 });
            q.layer.appendChild(r0);
            q.spl.push({ el: r0, t: 0, life: 0.45, maxR: 3 + 6 * d.v });
          }
          continue;
        }
        d.el.setAttribute('y1', d.y.toFixed(1)); d.el.setAttribute('y2', (d.y + 7).toFixed(1));
      }
      for (var m = q.spl.length - 1; m >= 0; m--) {
        var s = q.spl[m]; s.t += dt;
        if (s.t >= s.life) { if (s.el.parentNode) s.el.parentNode.removeChild(s.el); q.spl.splice(m, 1); continue; }
        var f = s.t / s.life;
        s.el.setAttribute('r', (1 + f * s.maxR).toFixed(1));
        s.el.setAttribute('opacity', (0.8 * (1 - f)).toFixed(2));
      }
    }
  });
})();

// ---- efectos/lollipop.js ----
// Lollipop: el palo crece desde la base y el punto brota con un pequeño
// sobreimpulso, en oleada de arriba abajo (como el demo).
LifeFX.efecto('lollipop', { titulo: 'Palo y brote', para: ['lollipop'], costo: 'bajo', descripcion: 'El palo crece desde la base y el punto brota con sobreimpulso, en oleada.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxLollipop) return; svg.__fxLollipop = 1;
  [].forEach.call(svg.querySelectorAll('[data-lollipop="palo"]'), function (l) {
    var i = +l.getAttribute('data-i') || 0;
    l.style.transformBox = 'fill-box'; l.style.transformOrigin = 'left center';
    l.style.animation = 'lifeLolliPalo .8s cubic-bezier(.3,.7,.3,1) ' + (i * 0.09).toFixed(2) + 's both';
  });
  [].forEach.call(svg.querySelectorAll('[data-lollipop="punto"]'), function (p) {
    var i = +p.getAttribute('data-i') || 0;
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
    p.style.animation = 'lifeLolliPunto .55s cubic-bezier(.2,1.6,.4,1) ' + (0.35 + i * 0.09).toFixed(2) + 's both';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeLolliPalo{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes lifeLolliPunto{0%{transform:scale(0)}60%{transform:scale(1.35)}100%{transform:scale(1)}}'; document.head.appendChild(s); })();

// ---- efectos/mancuerna-antes-despues.js ----
// NEGOCIO · Mancuerna antes / después: el conector crece de izquierda a derecha; los
// puntos aparecen con pop; verde si mejoró, rojo si empeoró; delta al pasar el cursor.
// Tipo 'dumbbell': el clasificador de nucleo-lifefx.js NO lo detecta, así que solo se
// activa con data-fx explícito: data-fx="dumbbell:mancuerna-antes-despues".
// El DRAW de la galería marca cada conector con data-mancuerna="conector" y cada punto
// con data-mancuerna="punto"; el color (verde/rojo) ya viene en el trazo de la gráfica.
LifeFX.efecto('mancuerna-antes-despues', { titulo: 'Mancuerna antes / después', para: ['dumbbell'], costo: 'bajo', descripcion: 'El conector crece de izquierda a derecha; los puntos aparecen con pop; verde si mejoró, rojo si empeoró; delta al pasar el cursor.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxMancuerna) return; svg.__fxMancuerna = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  [].forEach.call(svg.querySelectorAll('[data-mancuerna="conector"]'), function (ln, i) {
    ln.style.transformBox = 'fill-box'; ln.style.transformOrigin = 'left center';
    ln.style.animation = 'lifeMancuernaCrece .9s cubic-bezier(.2,.8,.2,1) ' + (i * 0.15).toFixed(2) + 's both';
  });
  var puntos = svg.querySelectorAll('[data-mancuerna="punto"]');
  if (!puntos.length) puntos = svg.querySelectorAll('circle.hit');
  [].forEach.call(puntos, function (p, i) {
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
    p.style.animation = 'lifeMancuernaPop .45s cubic-bezier(.34,1.56,.64,1) ' + (0.3 + i * 0.1).toFixed(2) + 's both';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeMancuernaCrece{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes lifeMancuernaPop{from{transform:scale(0)}to{transform:scale(1)}}'; document.head.appendChild(s); })();

// ---- efectos/mapa-3d.js ----
// Prismas que crecen: cada prisma se levanta desde el suelo al cargar, el más
// alto primero y más rápido; el giro con arrastre queda solo en la página demo.
// Tipo nuevo 'mapa-3d': solo se activa con data-fx explícito.
LifeFX.efecto('mapa-3d', { titulo: 'Prismas que crecen', para: ['mapa-3d'], costo: 'medio', descripcion: 'Los prismas crecen desde el suelo, los altos más rápido; el giro queda en la demo.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxMapa3d || (c.FX && c.FX.reducido)) return; svg.__fxMapa3d = 1;
  var pris = [].slice.call(svg.querySelectorAll('[data-mapa="prisma"]'));
  if (!pris.length) pris = c.marks.filter(function (m) { return m.tagName === 'path'; });
  pris.sort(function (a, b) { return (+b.getAttribute('data-h') || 0) - (+a.getAttribute('data-h') || 0); });
  pris.forEach(function (g, i) {
    var h = +g.getAttribute('data-h') || 10;
    g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center bottom';
    g.style.transform = 'translateY(10px) scaleY(.6)'; g.style.opacity = 0;
    g.style.transition = 'transform .6s cubic-bezier(.2,.9,.3,1), opacity .5s ease';
    setTimeout(function () { g.style.transform = 'translateY(0px) scaleY(1)'; g.style.opacity = 1; }, i * 28 + 650 - Math.min(500, h * 8));
  });
} });

// ---- efectos/mapa-burbujas.js ----
// Latido de burbujas: las burbujas crecen con rebote elástico al cargar, la más
// grande primero, y después laten con doble latido: las grandes laten más seguido.
// Reutiliza el tipo 'burbujas' y su DRAW: no se crea DRAW nuevo.
LifeFX.efecto('mapa-burbujas', { titulo: 'Latido de burbujas', para: ['burbujas'], costo: 'bajo', descripcion: 'Las burbujas crecen con rebote al cargar y laten: las grandes, más seguido.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxMapaBurbujas || (c.FX && c.FX.reducido)) return; svg.__fxMapaBurbujas = 1;
  var bubs = [].slice.call(svg.querySelectorAll('[data-mapa="burbuja"]'));
  if (!bubs.length) bubs = c.marks.filter(function (m) { return m.tagName === 'circle'; });
  var maxR = 1; bubs.forEach(function (b) { maxR = Math.max(maxR, +b.getAttribute('r') || 0); });
  bubs.sort(function (a, b) { return (+b.getAttribute('r') || 0) - (+a.getAttribute('r') || 0); });
  bubs.forEach(function (b, i) {
    var r = +b.getAttribute('r') || 0, share = maxR ? (r * r) / (maxR * maxR) : 0;
    b.style.transformBox = 'fill-box'; b.style.transformOrigin = 'center';
    b.style.transform = 'scale(0)'; b.style.transition = 'transform .55s cubic-bezier(.34,1.56,.64,1)';
    setTimeout(function () {
      b.style.transform = 'scale(1)';
      b.style.animation = 'lifeMXBurbuja ' + (1.7 + (1 - share) * 1.6).toFixed(2) + 's ease-in-out infinite';
    }, i * 40 + 560);
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeMXBurbuja{0%,32%,100%{transform:scale(1)}8%{transform:scale(1.1)}16%{transform:scale(.97)}24%{transform:scale(1.06)}}'; document.head.appendChild(s); })();

// ---- efectos/mapa-calor.js ----
// Respiración de calor: las manchas (o celdas) de calor respiran con el peso:
// a más peso, respiración más rápida y profunda. Al cambiar el dato, el calor
// se redistribuye (eso vive en la página demo). Reutiliza el tipo 'calor' y su
// DRAW (rejilla día × hora): no se crea DRAW nuevo.
LifeFX.efecto('mapa-calor', { titulo: 'Respiración de calor', para: ['calor'], costo: 'bajo', descripcion: 'Las manchas de calor respiran con el peso; el calor se redistribuye al cambiar el dato.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxMapaCalor) return; svg.__fxMapaCalor = 1;
  var celdas = [].slice.call(svg.querySelectorAll('[data-mapa="calor"]'));
  if (!celdas.length) celdas = c.marks.filter(function (m) { return m.tagName === 'rect'; });
  celdas.forEach(function (r, i) {
    var peso = +r.getAttribute('data-peso');
    if (!isFinite(peso)) { var o = parseFloat(r.getAttribute('fill-opacity')); peso = isFinite(o) ? o : 0.5; }
    var dur = (3.4 - peso * 1.8).toFixed(2);
    r.style.animation = 'lifeMXCalor ' + dur + 's ease-in-out ' + ((i % 7) * 0.22).toFixed(2) + 's infinite';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeMXCalor{0%,100%{opacity:.72}50%{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/mapa-cartograma.js ----
// Morph real ↔ cartograma: cada estado se deforma en bucle entre su forma real y
// el cartograma, donde su área es proporcional al volumen (escala radial
// simplificada alrededor de su centroide). El botón que cambia de vista vive
// solo en la página demo. Tipo nuevo 'mapa-cartograma': solo data-fx explícito.
LifeFX.efecto('mapa-cartograma', { titulo: 'Morph real ↔ cartograma', para: ['mapa-cartograma'], costo: 'medio', descripcion: 'El mapa se deforma entre su forma real y el cartograma, donde el área es proporcional al volumen.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxMapaCarto) return; svg.__fxMapaCarto = 1;
  var est = [].slice.call(svg.querySelectorAll('[data-mapa="estado"]'));
  if (!est.length) est = c.marks.filter(function (m) { return m.tagName === 'path'; });
  est.forEach(function (p) {
    var fc = +p.getAttribute('data-fc') || 1;
    p.style.setProperty('--fxs', fc.toFixed(3));
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
    p.style.animation = 'lifeMXCarto 6s ease-in-out infinite';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeMXCarto{0%,42%{transform:scale(1)}58%,100%{transform:scale(var(--fxs,1))}}'; document.head.appendChild(s); })();

// ---- efectos/mapa-coropletico.js ----
// Encendido por NS: los estados se encienden del peor al mejor NS (la entrada es
// escalonada por valor, no por posición) y después el color respira según el peso:
// a más NS, respiración más lenta y profunda. Tipo nuevo 'mapa-coropletico':
// el clasificador no lo detecta, solo se activa con data-fx explícito.
LifeFX.efecto('mapa-coropletico', { titulo: 'Encendido por NS', para: ['mapa-coropletico'], costo: 'bajo', descripcion: 'Los estados se encienden del peor al mejor NS y el color respira según el peso.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxMapaCoro || (c.FX && c.FX.reducido)) return; svg.__fxMapaCoro = 1;
  var est = [].slice.call(svg.querySelectorAll('[data-mapa="estado"]'));
  if (!est.length) est = c.marks.filter(function (m) { return m.tagName === 'path'; });
  est.sort(function (a, b) { return (+a.getAttribute('data-ns') || 90) - (+b.getAttribute('data-ns') || 90); });
  est.forEach(function (p, i) {
    var ns = +p.getAttribute('data-ns') || 90;
    p.style.opacity = 0; p.style.transition = 'opacity .5s ease';
    setTimeout(function () { p.style.opacity = 1; }, 120 + i * 45);
    p.style.animation = 'lifeMXCoro ' + (2.4 + (ns - 80) / 18 * 2).toFixed(2) + 's ease-in-out infinite';
    p.style.animationDelay = (150 + i * 45) + 'ms';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeMXCoro{0%,100%{opacity:1}50%{opacity:.8}}'; document.head.appendChild(s); })();

// ---- efectos/mapa-dorling.js ----
// Acomodo Dorling: cada círculo se desplaza desde el centroide de su estado hasta
// su sitio sin solaparse, con easing de salida; al cambiar el dato, los círculos
// crecen o encogen hasta su nuevo sitio (eso vive en la página demo).
// Tipo nuevo 'mapa-dorling': solo se activa con data-fx explícito.
LifeFX.efecto('mapa-dorling', { titulo: 'Acomodo Dorling', para: ['mapa-dorling'], costo: 'medio', descripcion: 'Los círculos se desplazan desde su estado hasta su sitio sin solaparse.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxMapaDorling || (c.FX && c.FX.reducido)) return; svg.__fxMapaDorling = 1;
  var circ = [].slice.call(svg.querySelectorAll('[data-mapa="dorling"]'));
  if (!circ.length) circ = c.marks.filter(function (m) { return m.tagName === 'circle'; });
  circ.forEach(function (b, i) {
    var ax = +b.getAttribute('data-ax'), ay = +b.getAttribute('data-ay'), fx = +b.getAttribute('data-fx'), fy = +b.getAttribute('data-fy');
    if (!isFinite(ax) || !isFinite(fx)) return;
    b.style.transform = 'translate(' + (ax - fx).toFixed(1) + 'px,' + (ay - fy).toFixed(1) + 'px)';
    b.style.transition = 'transform .95s cubic-bezier(.2,.9,.3,1)';
    setTimeout(function () { b.style.transform = 'translate(0px,0px)'; }, 40 + i * 30);
  });
} });

// ---- efectos/mapa-flujo.js ----
// Pulsos de flujo: los pulsos de luz viajan por cada arco (el motor de partículas
// del núcleo los mueve sobre los paths con data-flow) y el trazo avanza con la
// marcha de guiones; a más volumen, arco más grueso y pulso más rápido.
// Reutiliza el tipo 'flujo' y su DRAW (sankey): no se crea DRAW nuevo.
LifeFX.efecto('mapa-flujo', { titulo: 'Pulsos de flujo', para: ['flujo'], costo: 'medio', descripcion: 'Pulsos de luz viajan por cada arco; el grosor es el volumen y el trazo avanza.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxMapaFlujo) return; svg.__fxMapaFlujo = 1;
  svg.__fxFlow = 1;
  var arcos = [].slice.call(svg.querySelectorAll('[data-mapa="arco"]'));
  if (!arcos.length) arcos = c.marks.filter(function (m) { return m.hasAttribute('data-flow'); });
  arcos.forEach(function (p) {
    var v = +p.getAttribute('data-v') || 50;
    if (p.getAttribute('stroke') && p.getAttribute('stroke') !== 'none') {
      p.setAttribute('stroke-dasharray', '12 8');
      p.style.animation = 'lifeMXFlujoDash ' + (2.6 - v / 70).toFixed(2) + 's linear infinite';
    }
    var pulso = c.u.mk('path', { d: p.getAttribute('d'), fill: 'none', stroke: p.getAttribute('stroke') || p.getAttribute('fill') || '#14B8D4', 'stroke-width': '1', opacity: 0, 'pointer-events': 'none' });
    pulso.style.setProperty('--fxo', (0.55 + Math.min(0.35, v / 300)).toFixed(2));
    pulso.style.animation = 'lifeMXFlujoPulso 3s ease-in-out infinite';
    if (p.parentNode) p.parentNode.insertBefore(pulso, p.nextSibling);
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeMXFlujoDash{to{stroke-dashoffset:-40}}@keyframes lifeMXFlujoPulso{0%,100%{opacity:0}50%{opacity:var(--fxo,.7)}}'; document.head.appendChild(s); })();

// ---- efectos/mapa-hex.js ----
// Ola norte-sur: los hexágonos se encienden en ola de norte a sur (por fila de la
// rejilla) y los de NS mayor o igual a 93 % quedan pulsando. Tipo nuevo 'mapa-hex':
// solo se activa con data-fx explícito.
LifeFX.efecto('mapa-hex', { titulo: 'Ola norte-sur', para: ['mapa-hex'], costo: 'bajo', descripcion: 'Los hexágonos se encienden en ola de norte a sur; los de NS mayor o igual a 93 % pulsan.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxMapaHex || (c.FX && c.FX.reducido)) return; svg.__fxMapaHex = 1;
  var hex = [].slice.call(svg.querySelectorAll('[data-mapa="hex"]'));
  if (!hex.length) hex = c.marks.filter(function (m) { return m.tagName === 'path'; });
  hex.sort(function (a, b) { return (+a.getAttribute('data-fila') || 0) - (+b.getAttribute('data-fila') || 0) || (+a.getAttribute('data-col') || 0) - (+b.getAttribute('data-col') || 0); });
  hex.forEach(function (p, i) {
    var ns = +p.getAttribute('data-ns') || 90, fila = +p.getAttribute('data-fila') || 0, col = +p.getAttribute('data-col') || 0;
    p.style.opacity = 0; p.style.transition = 'opacity .5s ease';
    setTimeout(function () { p.style.opacity = 1; }, 120 + fila * 160 + col * 12);
    if (ns >= 93) { p.style.animation = 'lifeMXHex 1.8s ease-in-out infinite'; p.style.animationDelay = (120 + fila * 160 + col * 12) + 'ms'; }
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeMXHex{0%,100%{opacity:1}50%{opacity:.8}}'; document.head.appendChild(s); })();

// ---- efectos/mapa-minigraficas.js ----
// Trazo de minidonas: el arco de cada mini dona se dibuja con trazo animado al
// cargar y después gira despacio según su valor (a más NS, giro más lento).
// Sobre arcos de dona rellenos (DRAW 'arcos') hace una entrada en oleada con pulso.
// Reutiliza el tipo 'arcos' y su DRAW (dona): no se crea DRAW nuevo.
// Nota: no mezclar el atributo SVG transform="rotate(...)" con CSS
// transform-box/transform-origin en el mismo círculo (lo desplaza fuera de la
// vista); el giro usa transform-box: view-box con origen en el centroide.
LifeFX.efecto('mapa-minigraficas', { titulo: 'Trazo de minidonas', para: ['arcos'], costo: 'bajo', descripcion: 'El arco de cada mini dona se dibuja al cargar y gira según su valor.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxMapaMini || (c.FX && c.FX.reducido)) return; svg.__fxMapaMini = 1;
  var donas = [].slice.call(svg.querySelectorAll('[data-mapa="dona"]'));
  var C, i;
  if (donas.length) {
    C = 2 * Math.PI * 11;
    donas.forEach(function (a, j) {
      var ns = +a.getAttribute('data-ns') || 90;
      var cx = +a.getAttribute('cx') || 0, cy = +a.getAttribute('cy') || 0;
      a.setAttribute('stroke-dasharray', '0 ' + C.toFixed(1));
      a.setAttribute('stroke-dashoffset', (C / 4).toFixed(1));
      a.style.transformBox = 'view-box'; a.style.transformOrigin = cx.toFixed(1) + 'px ' + cy.toFixed(1) + 'px';
      a.style.transition = 'stroke-dasharray 1s ease';
      setTimeout(function () {
        a.setAttribute('stroke-dasharray', (C * ns / 100).toFixed(1) + ' ' + C.toFixed(1));
        a.style.animation = 'lifeMXMiniGiro ' + (9 + (100 - ns) * 0.22).toFixed(1) + 's linear infinite';
      }, 150 + j * 35);
    });
  } else {
    var gajos = c.marks.filter(function (m) { return m.tagName === 'path'; });
    gajos.forEach(function (p, j) {
      p.style.opacity = 0; p.style.transition = 'opacity .5s ease';
      setTimeout(function () {
        p.style.opacity = 1;
        p.style.animation = 'lifeMXMiniPulso 3s ease-in-out ' + (j * 0.4).toFixed(2) + 's infinite';
      }, 150 + j * 120);
    });
  }
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeMXMiniGiro{to{transform:rotate(360deg)}}@keyframes lifeMXMiniPulso{0%,100%{opacity:1}50%{opacity:.75}}'; document.head.appendChild(s); })();

// ---- efectos/mapa-mosaico.js ----
// Pop de fichas: cada ficha del mosaico aparece con un pop elástico escalonado,
// la de mayor NS primero; el pop es más grande cuanto mayor es el valor.
// Tipo nuevo 'mapa-mosaico': solo se activa con data-fx explícito.
LifeFX.efecto('mapa-mosaico', { titulo: 'Pop de fichas', para: ['mapa-mosaico'], costo: 'bajo', descripcion: 'Las fichas aparecen en pop escalonado, la de mayor valor primero.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxMapaMosaico || (c.FX && c.FX.reducido)) return; svg.__fxMapaMosaico = 1;
  var fichas = [].slice.call(svg.querySelectorAll('[data-mapa="ficha"]'));
  if (!fichas.length) fichas = c.marks.filter(function (m) { return m.tagName === 'rect'; });
  fichas.sort(function (a, b) { return (+b.getAttribute('data-ns') || 90) - (+a.getAttribute('data-ns') || 90); });
  fichas.forEach(function (g, i) {
    g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center';
    g.style.transform = 'scale(0)'; g.style.transition = 'transform .45s cubic-bezier(.34,1.56,.64,1)';
    setTimeout(function () { g.style.transform = 'scale(1)'; }, 120 + i * 45);
  });
} });

// ---- efectos/mapa-municipios.js ----
// Zoom en cascada: el estado hace un leve zoom de entrada y sus municipios se
// colorean en cascada radial desde la capital (por distancia a ella). La demo
// completa con el zoom animado y los 3 estados vive en la página demo.
// Tipo nuevo 'mapa-municipios': solo se activa con data-fx explícito.
LifeFX.efecto('mapa-municipios', { titulo: 'Zoom en cascada', para: ['mapa-municipios'], costo: 'medio', descripcion: 'El estado hace zoom y sus municipios se colorean en cascada desde la capital.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxMapaMun || (c.FX && c.FX.reducido)) return; svg.__fxMapaMun = 1;
  var est = svg.querySelector('[data-mapa="estado"]');
  if (est) {
    est.style.transformBox = 'fill-box'; est.style.transformOrigin = 'center';
    est.style.transform = 'scale(.94)'; est.style.transition = 'transform .8s ease';
    setTimeout(function () { est.style.transform = 'scale(1)'; }, 30);
  }
  var mun = [].slice.call(svg.querySelectorAll('[data-mapa="municipio"]'));
  if (!mun.length) mun = c.marks.filter(function (m) { return m.tagName === 'path'; });
  var dmax = 1; mun.forEach(function (p) { dmax = Math.max(dmax, +p.getAttribute('data-d') || 0); });
  mun.sort(function (a, b) { return (+a.getAttribute('data-d') || 0) - (+b.getAttribute('data-d') || 0); });
  mun.forEach(function (p) {
    var d = +p.getAttribute('data-d') || 0;
    p.style.opacity = 0; p.style.transition = 'opacity .5s ease';
    setTimeout(function () { p.style.opacity = 1; }, d / dmax * 700);
  });
} });

// ---- efectos/mapa-puntos.js ----
// Lluvia de puntos: los puntos llueven y se asientan sobre el mapa, y después
// parpadean por oleadas de oeste a este. Un punto es 500 llamadas de ejemplo.
// Reutiliza el tipo 'dispersion' y su DRAW (nube de puntos): no se crea DRAW nuevo.
LifeFX.efecto('mapa-puntos', { titulo: 'Lluvia de puntos', para: ['dispersion'], costo: 'bajo', descripcion: 'Los puntos llueven y se asientan, y parpadean por oleadas de oeste a este.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxMapaPuntos || (c.FX && c.FX.reducido)) return; svg.__fxMapaPuntos = 1;
  var pts = [].slice.call(svg.querySelectorAll('[data-mapa="punto"]'));
  if (!pts.length) pts = c.marks.filter(function (m) { return m.tagName === 'circle'; });
  pts.forEach(function (p, i) {
    var x = +p.getAttribute('cx') || 0;
    p.style.transform = 'translateY(-14px)'; p.style.opacity = 0;
    p.style.transition = 'transform .6s cubic-bezier(.2,.9,.3,1.2), opacity .5s ease';
    setTimeout(function () {
      p.style.transform = 'translateY(0px)'; p.style.opacity = 0.75;
      p.style.animation = 'lifeMXPuntos 2.6s ease-in-out infinite';
      p.style.animationDelay = (x * 0.004).toFixed(2) + 's';
    }, 60 + i * 2.2);
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeMXPuntos{0%,100%{opacity:.35}50%{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/marea-dona.js ----
// Una marea luminosa barre el anillo; su velocidad y su grosor son ∝ al % de la rebanada por la que pasa.
// Mecanismo: un arco brillante (path en la capa lifeL) recorre el anillo; al cruzar cada rebanada cambia su
// velocidad angular y su stroke-width según la participación de esa rebanada.
// Distinto de contorno-vivo (dash por el borde de cada parte), orbita (partículas), ondas-radiales (anillos que se expanden)
// y reflector (iluminar una parte fija).
(function () {
  var tides = [];
  LifeFX.efecto('marea-dona', { titulo: 'Marea luminosa', para: ['arcos'], costo: 'bajo', descripcion: 'Un arco brillante barre el anillo; sobre la rebanada grande corre más rápido y más grueso.', aplicar: function (c) {
    var u = c.u, ctr = u.center(c.marks, c.svg), cx = ctr[0], cy = ctr[1], R = ctr[2], mid = R * 0.8;
    var halo = u.mk('path', { fill: 'none', stroke: '#ffffff', 'stroke-width': 14, 'stroke-linecap': 'round', class: 'lifeMareaHalo' });
    var arc = u.mk('path', { fill: 'none', stroke: '#ffffff', 'stroke-width': 6, 'stroke-linecap': 'round', class: 'lifeMarea' });
    u.layer(c.svg).appendChild(halo); u.layer(c.svg).appendChild(arc);
    var spans = [], a = -Math.PI / 2; // rangos angulares acumulados por participación, desde arriba
    c.shares.forEach(function (s) { spans.push([a, a + s * Math.PI * 2]); a += s * Math.PI * 2; });
    tides.push({ svg: c.svg, arc: arc, halo: halo, cx: cx, cy: cy, mid: mid, R: R, spans: spans, shares: c.shares.slice(), th: -Math.PI / 2, u: u });
  } });
  function arcD(cx, cy, r, a0, a1) {
    return 'M' + (cx + r * Math.cos(a0)).toFixed(1) + ' ' + (cy + r * Math.sin(a0)).toFixed(1) +
      ' A' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 0 1 ' + (cx + r * Math.cos(a1)).toFixed(1) + ' ' + (cy + r * Math.sin(a1)).toFixed(1);
  }
  LifeFX.tick(function (dt) {
    for (var i = tides.length - 1; i >= 0; i--) {
      var t = tides[i]; if (!t.arc.isConnected) { tides.splice(i, 1); continue; } if (!t.u.vis(t.svg)) continue;
      var th = ((t.th % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), sh = 0.1, j;
      for (j = 0; j < t.spans.length; j++) {
        var s0 = ((t.spans[j][0] % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), s1 = s0 + (t.spans[j][1] - t.spans[j][0]);
        var tt = th < s0 ? th + Math.PI * 2 : th;
        if (tt >= s0 && tt < s1) { sh = t.shares[j]; break; }
      }
      t.th += dt * (0.35 + sh * 2.2); // velocidad ∝ participación de la rebanada que cruza
      var w = t.R * (0.10 + sh * 0.38), d = arcD(t.cx, t.cy, t.mid, t.th, t.th + 0.55); // grosor ∝ participación
      t.arc.setAttribute('d', d); t.arc.setAttribute('stroke-width', w.toFixed(1));
      t.halo.setAttribute('d', d); t.halo.setAttribute('stroke-width', (w * 2.2).toFixed(1));
    }
  });
})();
(function () { var s = document.createElement('style'); s.textContent = '.lifeMarea{animation:lifeMarea 1.6s ease-in-out infinite}@keyframes lifeMarea{0%,100%{opacity:.55}50%{opacity:.95}}.lifeMareaHalo{animation:lifeMareaHalo 1.6s ease-in-out infinite}@keyframes lifeMareaHalo{0%,100%{opacity:.12}50%{opacity:.3}}'; document.head.appendChild(s); })();

// ---- efectos/marimekko-morph.js ----
// Marimekko: las columnas morphosean entre periodos — anchos y segmentos se
// reescalan con transición (como el demo, sin botones: los periodos rotan
// solos). Slug 'marimekko-morph': el tema negocio también trae marimekko.
(function () {
  var mks = [];
  LifeFX.efecto('marimekko-morph', { titulo: 'Mosaico que cambia', para: ['marimekko'], costo: 'bajo', descripcion: 'Las columnas morphosean entre periodos: anchos y segmentos se reescalan con transición.', aplicar: function (c) {
    var svg = c.svg, u = c.u;
    if (svg.__fxMarimekko) return; svg.__fxMarimekko = 1;
    var segs = [].slice.call(svg.querySelectorAll('[data-mk="seg"]'));
    if (!segs.length) return;
    var labs = {}, tots = {}, cats = {};
    [].forEach.call(svg.querySelectorAll('[data-mk="lab"]'), function (t) { labs[t.getAttribute('data-cat') + ':' + t.getAttribute('data-ser')] = t; });
    [].forEach.call(svg.querySelectorAll('[data-mk="tot"]'), function (t) { tots[t.getAttribute('data-cat')] = t; });
    [].forEach.call(svg.querySelectorAll('[data-mk="cat"]'), function (t) { cats[t.getAttribute('data-cat')] = t; });
    var cols = {};
    segs.forEach(function (r) { var ci = r.getAttribute('data-cat'); (cols[ci] = cols[ci] || []).push(r); });
    var GAP = 6, X0 = Math.min.apply(null, segs.map(function (r) { return u.num(r, 'x'); }));
    function geom(factors, rotar) {
      var out = {}, x = X0, totW = 0;
      var ws = Object.keys(cols).sort().map(function (ci) { return u.num(cols[ci][0], 'width') * (factors ? factors[+ci] : 1); });
      var sum = ws.reduce(function (a, b) { return a + b; }, 0);
      var span = Object.keys(cols).sort().reduce(function (a, ci) { return a + u.num(cols[ci][0], 'width'); }, 0);
      Object.keys(cols).sort().forEach(function (ci, k) {
        var list = cols[ci].slice().sort(function (a, b) { return +a.getAttribute('data-ser') - +b.getAttribute('data-ser'); });
        var w = ws[k] / sum * span, base = Math.max.apply(null, list.map(function (r) { return u.num(r, 'y') + u.num(r, 'height'); }));
        var hs = list.map(function (r) { return u.num(r, 'height'); });
        if (rotar) hs = [hs[1], hs[2], hs[0]];
        var H = hs.reduce(function (a, b) { return a + b; }, 0), y = base;
        list.forEach(function (r, j) {
          out[ci + ':' + r.getAttribute('data-ser')] = { x: x, y: y - hs[j], w: w, h: hs[j], pct: Math.round(hs[j] / H * 100) };
          y -= hs[j];
        });
        out[ci + ':cx'] = x + w / 2;
        x += w + GAP;
      });
      return out;
    }
    var A = geom(null, false), B = geom([1.08, 0.92, 1.14, 1.18], true);
    mks.push({ svg: svg, u: u, segs: segs, labs: labs, tots: tots, cats: cats, A: A, B: B, periodo: 'A', t: 0 });
  } });
  LifeFX.tick(function (dt) {
    for (var i = mks.length - 1; i >= 0; i--) {
      var q = mks[i]; if (!q.segs[0].isConnected) { mks.splice(i, 1); continue; } if (!q.u.vis(q.svg)) continue;
      q.t += dt; if (q.t < 3.5) continue; q.t = 0;
      var g = q.periodo === 'A' ? q.B : q.A; q.periodo = q.periodo === 'A' ? 'B' : 'A';
      q.segs.forEach(function (r) {
        var key = r.getAttribute('data-cat') + ':' + r.getAttribute('data-ser'), o = g[key];
        r.setAttribute('x', o.x.toFixed(1)); r.setAttribute('y', o.y.toFixed(1));
        r.setAttribute('width', o.w.toFixed(1)); r.setAttribute('height', o.h.toFixed(1));
        var lab = q.labs[key];
        if (lab) { lab.setAttribute('x', (o.x + o.w / 2).toFixed(1)); lab.setAttribute('y', (o.y + o.h / 2 + 4).toFixed(1)); lab.textContent = o.h > 16 ? o.pct + '%' : ''; }
      });
      Object.keys(q.tots).forEach(function (ci) { q.tots[ci].setAttribute('x', g[ci + ':cx'].toFixed(1)); });
      Object.keys(q.cats).forEach(function (ci) { q.cats[ci].setAttribute('x', g[ci + ':cx'].toFixed(1)); });
    }
  });
  var s = document.createElement('style'); s.textContent = '[data-mk="seg"]{transition:x .7s ease,y .7s ease,width .7s ease,height .7s ease}[data-mk="lab"],[data-mk="tot"],[data-mk="cat"]{transition:x .7s ease,y .7s ease}'; document.head.appendChild(s);
})();

// ---- efectos/marimekko-peso.js ----
// NEGOCIO · Marimekko de peso: ancho = volumen, alto = rendimiento; el botón cambia de
// periodo y las columnas se reordenan con transición (la transición vive solo en la demo).
// Tipo 'marimekko': el clasificador de nucleo-lifefx.js NO lo detecta (lo vería como
// barras-v), así que solo se activa con data-fx explícito: data-fx="marimekko:marimekko-peso".
// OJO: el slug NO es 'marimekko': el tema barras ya trae un marimekko; este es 'marimekko-peso'.
// El DRAW de la galería marca el segmento de rendimiento con data-marimekko="col" y el
// resto con data-marimekko="resto".
LifeFX.efecto('marimekko-peso', { titulo: 'Marimekko de peso', para: ['marimekko'], costo: 'bajo', descripcion: 'Ancho = volumen, alto = rendimiento; el botón cambia de periodo y las columnas se reordenan con transición.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxMarimekko) return; svg.__fxMarimekko = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var cols = svg.querySelectorAll('[data-marimekko="col"]');
  if (!cols.length) cols = c.marks;
  [].forEach.call(cols, function (r, i) {
    r.style.transformBox = 'fill-box'; r.style.transformOrigin = 'center bottom';
    r.style.animation = 'lifeMarimekkoCrece .9s cubic-bezier(.2,.8,.2,1) ' + (i * 0.12).toFixed(2) + 's both';
  });
  [].forEach.call(svg.querySelectorAll('[data-marimekko="resto"]'), function (r, i) {
    r.style.transformBox = 'fill-box'; r.style.transformOrigin = 'center bottom';
    r.style.animation = 'lifeMarimekkoCrece .9s cubic-bezier(.2,.8,.2,1) ' + (i * 0.12 + 0.1).toFixed(2) + 's both';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeMarimekkoCrece{from{transform:scaleY(0)}to{transform:scaleY(1)}}'; document.head.appendChild(s); })();

// ---- efectos/matriz-bcg.js ----
// NEGOCIO · Matriz BCG: 8 burbujas caen a su cuadrante con rebote; el botón cambia de
// periodo y migran entre cuadrantes (la migración vive solo en la página demo).
// Tipo 'bcg': el clasificador de nucleo-lifefx.js NO lo detecta (lo vería como burbujas),
// así que solo se activa con data-fx explícito: data-fx="bcg:matriz-bcg".
// El DRAW de la galería marca cada burbuja con data-bcg="burbuja". Rótulos corregidos:
// Estrellas arriba-derecha, Interrogantes arriba-izquierda, Vacas abajo-derecha,
// Perros abajo-izquierda (no volver a cruzarlos).
LifeFX.efecto('matriz-bcg', { titulo: 'Matriz BCG', para: ['bcg'], costo: 'bajo', descripcion: '8 burbujas caen a su cuadrante con rebote; el botón cambia de periodo y migran entre cuadrantes.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxBcg) return; svg.__fxBcg = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var b = svg.querySelectorAll('[data-bcg="burbuja"]');
  if (!b.length) b = c.marks;
  [].forEach.call(b, function (o, i) {
    o.style.transformBox = 'fill-box'; o.style.transformOrigin = 'center';
    o.style.animation = 'lifeBcgCae 1s cubic-bezier(.34,1.56,.64,1) ' + (i * 0.12).toFixed(2) + 's both';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeBcgCae{from{transform:translateY(-140px);opacity:0}to{transform:translateY(0);opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/matriz-correlacion.js ----
// NUEVO · Matriz de correlación: las celdas aparecen en oleada diagonal y la
// celda más fuerte de cada fila late suave.
// Tipo 'matriz-correlacion' (NUEVO): el clasificador NO lo detecta (lo vería
// como calor), así que solo se activa con data-fx explícito:
// data-fx="matriz-correlacion:matriz-correlacion". El DRAW de la galería marca
// cada celda con data-matriz="celda", data-fila="i", data-r="valor"; una gráfica
// real debe marcarlas igual.
LifeFX.efecto('matriz-correlacion', { titulo: 'Matriz de correlación', para: ['matriz-correlacion'], costo: 'bajo', descripcion: 'Las celdas aparecen en oleada diagonal; la más fuerte de cada fila late suave.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxMatriz) return; svg.__fxMatriz = 1;
  var celdas = [].slice.call(svg.querySelectorAll('[data-matriz="celda"]'));
  if (!celdas.length) return;
  var porFila = {};
  celdas.forEach(function (cel) {
    var f = cel.getAttribute('data-fila') || '0';
    if (!porFila[f]) porFila[f] = [];
    porFila[f].push(cel);
  });
  var fuertes = {};
  Object.keys(porFila).forEach(function (f) {
    var mejor = null, mv = -1;
    porFila[f].forEach(function (cel) { var v = Math.abs(parseFloat(cel.getAttribute('data-r')) || 0); if (v > mv) { mv = v; mejor = cel; } });
    if (mejor) fuertes[f] = mejor;
  });
  celdas.forEach(function (cel) {
    var i = +(cel.getAttribute('data-fila') || 0), j = +(cel.getAttribute('data-col') || 0);
    var esFuerte = fuertes[String(i)] === cel;
    cel.style.transformBox = 'fill-box'; cel.style.transformOrigin = 'center';
    cel.style.animation = esFuerte ? 'lifeMatEntra .45s cubic-bezier(.2,.7,.3,1) both, lifeMatLate 2.2s ease-in-out 1.2s infinite' : 'lifeMatEntra .45s cubic-bezier(.2,.7,.3,1) both';
    cel.style.animationDelay = ((i + j) * 0.07).toFixed(2) + 's, 1.2s';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeMatEntra{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:scale(1)}}@keyframes lifeMatLate{0%,100%{opacity:1}50%{opacity:.55}}'; document.head.appendChild(s); })();

// ---- efectos/meta-pulso.js ----
// NUEVO · Barras contra la meta: las que quedan debajo de la línea de meta laten en rojo; las que la superan destellan en verde.
// La meta se detecta como una línea horizontal punteada ámbar (#eda100) o un elemento con data-meta.
LifeFX.efecto('meta-pulso', { titulo: 'Barras contra la meta', para: ['barras-v'], costo: 'muy bajo', descripcion: 'Debajo de la meta laten en rojo; arriba destellan en verde.', aplicar: function (c) {
  var u = c.u, gy = null;
  [].forEach.call(c.svg.querySelectorAll('[data-meta], line[stroke-dasharray]'), function (l) {
    if (gy != null) return;
    if (l.hasAttribute('data-meta')) { gy = +l.getAttribute('data-meta') || u.num(l, 'y1'); return; }
    if ((l.getAttribute('stroke') || '').toLowerCase() === '#eda100' && Math.abs(u.num(l, 'y1') - u.num(l, 'y2')) < 0.5) gy = u.num(l, 'y1');
  });
  if (gy == null) return;
  c.marks.forEach(function (r, i) {
    var top = u.num(r, 'y'), d = ((i * 0.13) % 1.2).toFixed(2) + 's';
    r.classList.add(top > gy + 1 ? 'lifeBajo' : 'lifeArriba'); r.style.animationDelay = d;
  });
} });
(function () { var s = document.createElement('style'); s.textContent =
  '.lifeBajo{animation:lifeBajo 1.8s ease-in-out infinite}@keyframes lifeBajo{0%,100%{filter:none}50%{filter:drop-shadow(0 0 6px rgba(227,73,72,.95)) saturate(1.3)}}' +
  '.lifeArriba{animation:lifeArriba 4s ease-in-out infinite}@keyframes lifeArriba{0%,85%,100%{filter:none}92%{filter:brightness(1.25) drop-shadow(0 0 6px rgba(27,175,122,.95))}}';
  document.head.appendChild(s); })();

// ---- efectos/minigraficos-trazo.js ----
// NUEVO · Minigráficos múltiples: las 6 líneas se trazan a la vez; el punto final del peor panel late.
// Tipo 'minigraficos-tiempo': el clasificador de nucleo-lifefx.js NO detecta este tipo (lo vería como líneas),
// así que solo se activa con data-fx explícito: data-fx="minigraficos-tiempo:minigraficos-trazo".
// El DRAW de la galería marca cada línea con data-mini="linea" y el punto final del peor panel
// con data-mini="peor"; unos minigráficos reales deben marcarlos igual para que el efecto los encuentre.
LifeFX.efecto('minigraficos-trazo', { titulo: 'Minigráficos que se trazan', para: ['minigraficos-tiempo'], costo: 'bajo', descripcion: 'Las 6 líneas se trazan a la vez; el punto final del peor panel late.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxMini) return; svg.__fxMini = 1;
  [].forEach.call(svg.querySelectorAll('[data-mini="linea"]'), function (p, i) {
    var L = 0; try { L = p.getTotalLength(); } catch (e) { L = 0; }
    if (L > 0) {
      p.style.setProperty('--fxlen', L.toFixed(1));
      p.style.setProperty('stroke-dasharray', L.toFixed(1)); // en estilo, no en atributo: así no la toma lifeAnts
      p.style.animation = 'lifeMiniTrazo 1s ease ' + (i * 0.12).toFixed(2) + 's both';
    }
  });
  var peor = svg.querySelector('[data-mini="peor"]');
  if (peor) {
    peor.style.transformBox = 'fill-box'; peor.style.transformOrigin = 'center';
    peor.style.animation = 'lifeMiniPeor 1.8s ease-in-out 1.2s infinite';
  }
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeMiniTrazo{from{stroke-dashoffset:var(--fxlen,300)}to{stroke-dashoffset:0}}@keyframes lifeMiniPeor{0%,100%{transform:scale(1)}50%{transform:scale(1.6)}}'; document.head.appendChild(s); })();

// ---- efectos/minilineas-spark.js ----
// Minilíneas / sparklines: cada minilínea se dibuja en cascada bajando por la tabla;
// la del peor cambio late en rojo. El DRAW dibuja una minilínea por fila dentro del
// mismo SVG: línea con data-spark="linea", área con data-spark="area", punto final
// con data-spark="punto" y la fila peor con data-spark="peor".
LifeFX.efecto('minilineas-spark', { titulo: 'Minilíneas (sparklines)', para: ['minilineas-spark'], costo: 'bajo', descripcion: 'Cada minilínea se dibuja en cascada bajando por la tabla; la del peor cambio late en rojo.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxSpark) return; svg.__fxSpark = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var lineas = svg.querySelectorAll('[data-spark="linea"]');
  if (!lineas.length) lineas = c.marks;
  [].forEach.call(lineas, function (p, i) {
    var len = 100;
    try { len = p.getTotalLength(); } catch (e) { len = 100; }
    p.style.strokeDasharray = String(len); p.style.strokeDashoffset = String(len);
    p.style.animation = 'lifeSparkTrazo .7s ease-out ' + (i * 0.09).toFixed(2) + 's forwards';
  });
  [].forEach.call(svg.querySelectorAll('[data-spark="punto"]'), function (p, i) {
    p.style.opacity = '0';
    p.style.animation = 'lifeSparkPunto .3s ease-out ' + (0.6 + i * 0.09).toFixed(2) + 's forwards';
  });
  var peor = svg.querySelector('[data-spark="peor"]');
  if (peor) peor.style.animation = 'lifeSparkLate 1.6s ease-in-out 1.6s infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeSparkTrazo{to{stroke-dashoffset:0}}@keyframes lifeSparkPunto{to{opacity:1}}@keyframes lifeSparkLate{0%,100%{filter:drop-shadow(0 0 0 rgba(227,73,72,0))}50%{filter:drop-shadow(0 0 6px rgba(227,73,72,.75))}}'; document.head.appendChild(s); })();

// ---- efectos/morph-forma.js ----
// Efecto morph-forma — extraído verbatim de build-movimiento/morph-forma.html
// (tema EFECTOS DE MOVIMIENTO, ronda 1, galería LifeFX). El bloque siguiente
// es el código entre los marcadores EFECTO / FIN EFECTO, sin cambios.
// Morph entre formas: interpola el contorno de una forma hasta otra muestreando
// los dos paths con el mismo número de puntos (getPointAtLength) y mezclando
// punto a punto. Sirve para dona ↔ barras, coropleta ↔ burbujas, tarta ↔ barras.
LifeFX.efecto('morph-forma', { titulo: 'Morph entre formas', para: ['arcos', 'barras-v', 'mapas'], costo: 'medio', descripcion: 'Una forma se convierte en otra sin corte: una dona se estira y se vuelve barras, un mapa se funde en burbujas. La interpolación es suave aunque las formas no tengan el mismo número de puntos.', aplicar: function (c) {
  var N = 48, D = 700, u = c.u;
  function muestra(d) {
    var tmp = u.mk('path', { d: d, fill: 'none' });
    var holder = document.getElementById('fxMorphTmp');
    if (!holder) { holder = document.createElementNS(u.NS, 'svg'); holder.setAttribute('id', 'fxMorphTmp'); holder.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden'); document.body.appendChild(holder); }
    holder.appendChild(tmp);
    var L = 0; try { L = tmp.getTotalLength(); } catch (e) { L = 0; }
    var pts = [];
    for (var i = 0; i < N; i++) { var p = tmp.getPointAtLength(L * i / N); pts.push([p.x, p.y]); }
    holder.removeChild(tmp);
    return pts;
  }
  function interp(a, b, t) {
    var d = 'M' + a.map(function (p, i) { return (p[0] + (b[i][0] - p[0]) * t).toFixed(1) + ' ' + (p[1] + (b[i][1] - p[1]) * t).toFixed(1); }).join(' L') + ' Z';
    return d;
  }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  // c.morph: [{ el, de, a }] — cada marca con su forma origen y destino (paths `d`).
  (c.morph || []).forEach(function (m) {
    var a = muestra(m.de), b = muestra(m.a), t0 = null;
    function f(now) {
      if (!m.el.isConnected) return;
      if (t0 == null) t0 = now;
      var p = Math.min(1, (now - t0) / D);
      m.el.setAttribute('d', interp(a, b, ease(p)));
      if (p < 1) requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  });
} });

// ---- efectos/morph-globo-plano.js ----
// NUEVO · Morph globo → plano: interpola la proyección ortográfica con la
// equirectangular en cada cuadro; las ciudades y el disco del globo siguen el
// morph. El DRAW dibuja el estado plano y guarda los [lon, lat] en data-pts
// (países) y data-lon/data-lat (ciudades). Con movimiento reducido queda el
// estado plano estático del DRAW.
(function () {
  var morphs = [];
  function rad(d) { return d * Math.PI / 180; }
  function ortho(lon, lat, rotLon, rotLat, cx, cy, R) {
    var la = rad(lat), lo = rad(lon - rotLon), la0 = rad(rotLat);
    var cosC = Math.sin(la0) * Math.sin(la) + Math.cos(la0) * Math.cos(la) * Math.cos(lo);
    return { x: cx + R * Math.cos(la) * Math.sin(lo), y: cy - R * (Math.cos(la0) * Math.sin(la) - Math.sin(la0) * Math.cos(la) * Math.cos(lo)), vis: cosC > 0, cos: cosC };
  }
  function alLimbo(p, cx, cy, R) { var dx = p.x - cx, dy = p.y - cy, d = Math.sqrt(dx * dx + dy * dy) || 1; return { x: cx + dx / d * R, y: cy + dy / d * R }; }
  LifeFX.efecto('morph-globo-plano', { titulo: 'Morph globo → plano', para: ['morph-globo-plano'], costo: 'medio', descripcion: 'El mapa se aplana de globo a plano y vuelve, con las ciudades y rutas encima.', aplicar: function (c) {
    var svg = c.svg, u = c.u;
    if (svg.__fxMorphGlobo) return; svg.__fxMorphGlobo = 1;
    if (c.FX.reducido) return; // queda el plano estático del DRAW
    var paises = [].slice.call(svg.querySelectorAll('[data-mapa="pais"]')).map(function (p) {
      var pts = []; try { pts = JSON.parse(p.getAttribute('data-pts') || '[]'); } catch (e) { pts = []; }
      return { el: p, pts: pts };
    }).filter(function (o) { return o.pts.length > 2; });
    var ciudades = [].slice.call(svg.querySelectorAll('[data-mapa="ciudad"]')).map(function (el) {
      return { el: el, lon: +el.getAttribute('data-lon'), lat: +el.getAttribute('data-lat') };
    });
    var disco = svg.querySelector('[data-mapa="disco"]');
    if (!paises.length) return;
    var w = u.num(svg, 'width') || 320, h = u.num(svg, 'height') || 190;
    morphs.push({ svg: svg, u: u, paises: paises, ciudades: ciudades, disco: disco, rotLon: -100, rotLat: 18, cx: w / 2, cy: h / 2, R: Math.min(w, h) / 2 - 8, w: w, h: h, t0: performance.now(), frame: 0 });
  } });
  LifeFX.tick(function () {
    for (var i = morphs.length - 1; i >= 0; i--) {
      var g = morphs[i];
      if (!g.paises[0].el.isConnected) { morphs.splice(i, 1); continue; }
      if (!g.u.vis(g.svg)) continue;
      if (++g.frame % 2) continue; // 30 fps bastan
      // Ciclo globo 3 s -> morph -> plano 3 s -> morph -> globo...
      var ciclo = ((performance.now() - g.t0) / 1000) % 12;
      var tDest = ciclo < 3 ? 0 : ciclo < 6 ? 1 : ciclo < 9 ? 1 : 0;
      var t = g.t === undefined ? 0 : g.t;
      t += (tDest - t) * 0.06; if (Math.abs(tDest - t) < 0.002) t = tDest;
      g.t = t;
      if (t < 0.3) g.rotLon += 0.12; // el globo gira solo mientras está en globo
      var te = t * t * (3 - 2 * t); // suavizado
      function mezclar(lon, lat) {
        var o = ortho(lon, lat, g.rotLon, g.rotLat, g.cx, g.cy, g.R);
        var ex = 6 + (lon + 180) / 360 * (g.w - 12), ey = 6 + (84 - lat) / 142 * (g.h - 12);
        return { x: o.x + (ex - o.x) * te, y: o.y + (ey - o.y) * te, vis: te > 0.6 ? true : o.vis };
      }
      if (g.disco) g.disco.setAttribute('opacity', (1 - te).toFixed(2));
      g.paises.forEach(function (o) {
        var d = '';
        o.pts.forEach(function (q) {
          var p = mezclar(q[0], q[1]);
          if (!p.vis) p = alLimbo(p, g.cx, g.cy, g.R);
          d += (d ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
        });
        o.el.setAttribute('d', d + 'Z');
      });
      g.ciudades.forEach(function (o) {
        var p = mezclar(o.lon, o.lat);
        o.el.setAttribute('cx', p.x.toFixed(1));
        o.el.setAttribute('cy', p.y.toFixed(1));
        o.el.setAttribute('opacity', p.vis ? 1 : 0);
      });
    }
  });
})();

// ---- efectos/mosaico-ola.js ----
// Ola ámbar que recorre los bloques de arriba abajo (barrido vertical por y);
// velo cálido #eda100 sobre cada celda en vez de brillo blanco. Difiere de
// calor-onda (brillo blanco en diagonal): dirección + color distintos.
// La opacidad pico del velo es ∝ área del bloque.
LifeFX.efecto('mosaico-ola', { titulo: 'Ola de mosaico', para: ['treemap', 'calor'], costo: 'muy bajo', descripcion: 'Una ola ámbar recorre los bloques de arriba abajo; los grandes brillan más.', aplicar: function (c) {
  var u = c.u, my = 0, wm = Math.max.apply(null, c.ws.concat([1e-6]));
  c.marks.forEach(function (r) { my = Math.max(my, u.num(r, 'y')); });
  c.marks.forEach(function (r, i) {
    if (r.__fxVelo) return; r.__fxVelo = 1;
    var velo = u.mk('rect', { x: r.getAttribute('x'), y: r.getAttribute('y'), width: r.getAttribute('width'), height: r.getAttribute('height'), fill: '#eda100', opacity: 0, 'pointer-events': 'none' });
    velo.style.setProperty('--fxo', (0.18 + 0.25 * c.ws[i] / wm).toFixed(2));
    velo.style.animation = 'lifeVeloAmbar 4.5s ease-in-out ' + ((u.num(r, 'y') / (my || 1)) * 1.5).toFixed(2) + 's infinite';
    if (r.parentNode) r.parentNode.insertBefore(velo, r.nextSibling); else u.layer(c.svg).appendChild(velo);
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeVeloAmbar{0%,78%,100%{opacity:0}88%{opacity:var(--fxo,.3)}}'; document.head.appendChild(s); })();

// ---- efectos/nube-dispersion.js ----
// Nube de dispersión: los puntos derivan suavemente; la deriva es ∝ al radio del punto.
// OJO: la entrada global deja 'anPop ... both' en cada círculo y su fotograma final
// (transform:scale(1)) taparía cualquier translate; por eso aplicar pone animation:'none'
// (igual que ondas/latido sustituyen la animación de entrada) y el tick mueve el punto.
(function () {
  var nubes = [];
  LifeFX.efecto('nube-dispersion', { titulo: 'Nube a la deriva', para: ['dispersion'], costo: 'bajo', descripcion: 'Los puntos derivan suavemente; los más grandes derivan más.', aplicar: function (c) {
    var u = c.u, pts = [];
    c.marks.forEach(function (m) { var r = u.num(m, 'r') || 3; m.style.animation = 'none'; pts.push({ m: m, amp: 0.55 * r, wx: 0.5 + Math.random() * 0.5, wy: 0.45 + Math.random() * 0.5, px: Math.random() * 6.28, py: Math.random() * 6.28 }); });
    if (pts.length) nubes.push({ svg: c.svg, pts: pts, t: Math.random() * 10, u: u });
  } });
  LifeFX.tick(function (dt) {
    for (var i = nubes.length - 1; i >= 0; i--) {
      var q = nubes[i]; if (!q.pts[0].m.isConnected) { nubes.splice(i, 1); continue; } if (!q.u.vis(q.svg)) continue;
      q.t += dt;
      q.pts.forEach(function (p) { p.m.style.transform = 'translate(' + (p.amp * Math.sin(q.t * p.wx + p.px)).toFixed(2) + 'px,' + (p.amp * Math.cos(q.t * p.wy + p.py)).toFixed(2) + 'px)'; });
    }
  });
})();

// ---- efectos/nube-lluvia.js ----
// Nube de lluvia: la nube se revela, la caja se abre desde la mediana y los puntos caen como lluvia.
// Tipo 'nube-lluvia': el clasificador NO detecta este tipo (lo vería como 'dispersion'),
// así que solo se activa con data-fx explícito: data-fx="nube-lluvia". El DRAW marca la nube
// con data-lluvia="nube", la caja con data-lluvia="caja", la mediana con data-lluvia="mediana"
// y las gotas con data-lluvia="gota" (data-dens 0..1: más densa, cae antes y más rápido).
LifeFX.efecto('nube-lluvia', { titulo: 'Lluvia de densidad', para: ['nube-lluvia'], costo: 'bajo', descripcion: 'La nube se revela, la caja se abre desde la mediana y los puntos caen como lluvia, los de la zona densa antes.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxNubeLluvia) return; svg.__fxNubeLluvia = 1;
  [].forEach.call(svg.querySelectorAll('[data-lluvia="nube"]'), function (p, i) {
    p.style.animation = 'lifeLluviaNube 1s ease-out ' + (i * 0.15).toFixed(2) + 's both';
  });
  [].forEach.call(svg.querySelectorAll('[data-lluvia="caja"]'), function (r, i) {
    var med = svg.querySelectorAll('[data-lluvia="mediana"]')[i];
    var mx = med ? +med.getAttribute('x1') : (+r.getAttribute('x') + +r.getAttribute('width') / 2);
    var my = +r.getAttribute('y') + +r.getAttribute('height') / 2;
    r.style.transformBox = 'view-box'; r.style.transformOrigin = mx.toFixed(1) + 'px ' + my.toFixed(1) + 'px';
    r.style.animation = 'lifeLluviaCaja .8s cubic-bezier(.22,.8,.3,1) ' + (0.3 + i * 0.15).toFixed(2) + 's both';
  });
  [].forEach.call(svg.querySelectorAll('[data-lluvia="mediana"]'), function (l, i) {
    l.style.animation = 'lifeLluviaMediana .6s ease-out ' + (0.9 + i * 0.15).toFixed(2) + 's both';
  });
  [].forEach.call(svg.querySelectorAll('[data-lluvia="gota"]'), function (p) {
    var dn = parseFloat(p.getAttribute('data-dens')) || 0;
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
    p.style.animation = 'lifeLluviaGota .6s cubic-bezier(.22,.9,.3,1) ' + (0.5 + (1 - dn) * 0.6).toFixed(2) + 's both';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeLluviaNube{from{opacity:0;transform:translateX(-12px)}to{opacity:1;transform:translateX(0)}}@keyframes lifeLluviaCaja{from{opacity:0;transform:scaleX(0)}to{opacity:1;transform:scaleX(1)}}@keyframes lifeLluviaMediana{from{opacity:0}to{opacity:1}}@keyframes lifeLluviaGota{from{opacity:0;transform:translateY(-24px)}to{opacity:1;transform:translateY(0)}}'; document.head.appendChild(s); })();

// ---- efectos/numero-tiembla.js ----
// NUEVO · Número tiembla: la cifra en rojo tiembla en ráfagas — 3 sacudidas
// y 3 s de quietud — en vez de temblar sin parar (temblor de 1-2 px, sin cambiar el layout).
// Solo actúa sobre números en rojo; los demás quedan quietos. Respeta "reducir movimiento".
// Activar con LifeFX.config({ mapa: { cifras: 'numero-tiembla' } }) o por elemento con data-fx-num="numero-tiembla".
LifeFX.esRojoCifra = LifeFX.esRojoCifra || function (el) {
  if (!el) return false;
  if (el.getAttribute && el.getAttribute('data-rojo') === '1') return true;
  var cls = (el.getAttribute && el.getAttribute('class')) || '';
  if (/(rojo|neg|mal|danger)/i.test(cls)) return true;
  try { var c = window.getComputedStyle(el).color.match(/\d+(\.\d+)?/g); if (c && +c[0] > 150 && +c[1] < 110 && +c[2] < 110) return true; } catch (e) { /* sin color computable */ }
  return false;
};
LifeFX.tiembla = function (el) {
  if (!el || el.__fxTiembla || (window.LifeFX && LifeFX.reducido)) return;
  if (!LifeFX.esRojoCifra(el)) return;
  el.__fxTiembla = 1;
  if (window.getComputedStyle(el).display === 'inline') el.style.display = 'inline-block'; // el transform no aplica a inline; a bloque no se le toca el layout
  el.classList.add('lifeTiembla');
};
LifeFX.efecto('numero-tiembla', { titulo: 'Número tiembla', para: ['cifras'], costo: 'muy bajo', descripcion: 'La cifra en rojo tiembla en ráfagas: tres sacudidas y una pausa; si no está en rojo, no se mueve.', aplicar: function (c) {
  var root = (c && c.svg && c.svg.closest) ? (c.svg.closest('.panel') || document) : document;
  [].forEach.call(root.querySelectorAll('.kpi .v, .scv, .gv .v, .big, .kv'), function (el, i) { el.style.animationDelay = (i * 0.13).toFixed(2) + 's'; LifeFX.tiembla(el); });
} });
(function () { var s = document.createElement('style'); s.textContent = '.lifeTiembla{animation:lifeTiembla 3.54s linear infinite}@keyframes lifeTiembla{0%{transform:translate(0,0)}3%{transform:translate(-1.5px,.5px)}6%{transform:translate(1.5px,-1px)}9%{transform:translate(-1px,-.5px)}12%{transform:translate(1px,1px)}15%,100%{transform:translate(0,0)}}'; document.head.appendChild(s); })();

// ---- efectos/odometro.js ----
// NUEVO · Odómetro: los dígitos de una cifra ruedan hasta su valor (alternativa al contador).
// Efecto de actualización: al cambiar el dato solo ruedan los dígitos que cambiaron
// (como un marcador mecánico) y el dígito cambiado lleva un subrayado breve.
// No aplicar contador y odómetro al mismo número: compiten por el mismo elemento.
// Activar con LifeFX.config({ mapa: { cifras: 'odometro' } })
// o por elemento con data-fx-num="odometro". Conserva el texto final exacto para lectores de pantalla.
// La actualización llega cuando la app reescribe el texto del elemento (lo que borra
// las tiras) y vuelve a llamar a LifeFX.odometro: el valor anterior guardado en
// __odoValor se compara dígito a dígito con el nuevo.
LifeFX.odometro = function (el) {
  if (!el) return; var txt = el.textContent; if (!/\d/.test(txt)) return;
  var previo = el.__odoValor || null;
  var esActualizacion = !!el.__odo && !el.querySelector('.odo') && !!previo && previo !== txt;
  if (el.__odo && !esActualizacion) return;
  el.__odo = 1;
  el.setAttribute('aria-label', txt); el.__odoValor = txt; el.textContent = '';
  var wrap = document.createElement('span'); wrap.className = 'odo'; wrap.setAttribute('aria-hidden', 'true');
  var reducido = window.LifeFX && LifeFX.reducido;
  txt.split('').forEach(function (ch, i) {
    if (!/\d/.test(ch)) { var s = document.createElement('span'); s.textContent = ch; wrap.appendChild(s); return; }
    var col = document.createElement('span'); col.className = 'odoC'; var strip = document.createElement('span'); strip.className = 'odoS';
    for (var d = 0; d <= 9; d++) { var x = document.createElement('span'); x.textContent = d; strip.appendChild(x); }
    col.appendChild(strip); wrap.appendChild(col);
    var digitoPrevio = previo ? previo.split('')[i] : null;
    // Si cambia la longitud, todos los dígitos se consideran cambiados y ruedan desde su valor previo (o desde 0).
    var cambio = esActualizacion && (!previo || previo.length !== txt.length || digitoPrevio !== ch);
    var desde = (digitoPrevio && /\d/.test(digitoPrevio)) ? +digitoPrevio : 0;
    if (esActualizacion && !cambio) { strip.style.transform = 'translateY(-' + (+ch) + '0%)'; return; } // dígito sin cambio: fijo, no rueda
    if (cambio) { strip.style.transform = 'translateY(-' + desde + '0%)'; col.classList.add('odoCambio'); setTimeout(function () { col.classList.remove('odoCambio'); }, 1200); }
    else strip.style.transform = 'translateY(0)';
    if (reducido) { strip.style.transition = 'none'; strip.style.transform = 'translateY(-' + (+ch) + '0%)'; return; }
    setTimeout(function () { strip.style.transition = 'transform ' + (0.9 + i * 0.07).toFixed(2) + 's cubic-bezier(.2,.9,.25,1.05)'; strip.style.transform = 'translateY(-' + (+ch) + '0%)'; }, 30);
  });
  el.appendChild(wrap);
};
LifeFX.efecto('odometro', { titulo: 'Odómetro', para: ['cifras'], costo: 'muy bajo', descripcion: 'Al cargar, los dígitos ruedan hasta su valor; al cambiar el dato solo ruedan los dígitos que cambiaron, con un subrayado breve en el cambiado. No aplicar contador y odómetro al mismo número. Se activa con data-fx-num="odometro" o mapa.cifras.', aplicar: function (c) {
  // Nota: FX.decorar solo corre sobre SVG, así que este aplicar casi nunca se invoca por decorar;
  // el registro existe para que el catálogo sea veraz. En vivo el odómetro corre por el scan de
  // entrada.js (countUp → LifeFX.odometro) y el hook de cifras de la galería.
  var root = (c && c.svg && c.svg.closest) ? (c.svg.closest('.panel') || document) : document;
  [].forEach.call(root.querySelectorAll('.kpi .v, .scv, .gv .v, .big, .kv'), function (el) { LifeFX.odometro(el); });
} });
(function () { var s = document.createElement('style'); s.textContent = '.odo{display:inline-flex}.odoC{display:inline-block;height:1.15em;overflow:hidden;line-height:1.15em}.odoS{display:flex;flex-direction:column}.odoS span{height:1.15em}.odoCambio{box-shadow:0 2px 0 0 currentColor}'; document.head.appendChild(s); })();

// ---- efectos/ola-bloque.js ----
// Ola-bloque: una ola de brillo recorre los bloques en orden de tamaño (del
// más grande al más chico) y cada bloque se ilumina al paso de la ola. El
// pico de brillo es proporcional a la participación: los bloques grandes
// brillan más. Mecanismo: LifeFX.tick mueve un frente gaussiano por el rango
// de tamaño y escribe style.filter (brightness + saturate) en cada cuadro;
// distinto de mosaico-ola (animación CSS ordenada por posición x) y de
// reflector (un solo bloque al azar). El filtro actúa solo sobre el rect del
// bloque, nunca sobre su texto, y se retira cuando la ola ya pasó.
(function () {
  var olas = [];
  LifeFX.efecto('ola-bloque', { titulo: 'Ola de bloque', para: ['treemap'], costo: 'bajo', descripcion: 'Una ola de brillo recorre los bloques del más grande al más chico; los grandes brillan más.', aplicar: function (c) {
    var wm = Math.max.apply(null, c.ws.concat([1e-6]));
    var orden = c.marks.map(function (r, i) { return i; }).sort(function (a, b) { return c.ws[b] - c.ws[a]; });
    olas.push({ svg: c.svg, marks: orden.map(function (i) { return c.marks[i]; }), k: orden.map(function (i) { return c.ws[i] / wm; }), t: Math.random() * 2, u: c.u });
  } });
  LifeFX.tick(function (dt) {
    for (var i = olas.length - 1; i >= 0; i--) {
      var o = olas[i]; if (!o.marks[0].isConnected) { olas.splice(i, 1); continue; } if (!o.u.vis(o.svg)) continue;
      o.t += dt; var n = o.marks.length, pos = ((o.t % 5) / 5) * (n + 1) - 0.5;
      o.marks.forEach(function (r, rango) {
        var d = pos - rango, g = Math.exp(-(d * d) / (2 * 0.55 * 0.55));
        if (g < 0.02) { if (r.style.filter) r.style.filter = ''; return; }
        var pico = 0.55 * (0.55 + 0.45 * o.k[rango]);
        r.style.filter = 'brightness(' + (1 + pico * g).toFixed(3) + ') saturate(' + (1 + 0.25 * g).toFixed(3) + ')';
      });
    }
  });
})();

// ---- efectos/ola-estadio.js ----
// Efecto ola-estadio — extraído verbatim de build-movimiento/ola-estadio.html
// (tema EFECTOS DE MOVIMIENTO, ronda 1, galería LifeFX). El bloque siguiente
// es el código entre los marcadores EFECTO / FIN EFECTO, sin cambios.
// Ola de estadio: una ola recorre las marcas de izquierda a derecha en bucle;
// cada una sube y baja en secuencia y la mayor sube más alto. La ola no
// cambia el dato: es una deformación temporal de la altura dibujada.
LifeFX.efecto('ola-estadio', { titulo: 'Ola de estadio', para: ['barras-v', 'barras-h', 'calendario'], costo: 'muy bajo', descripcion: 'Una ola recorre las barras de izquierda a derecha en bucle: cada barra sube y baja en secuencia, como la ola de un estadio; el pico viaja y la barra mayor sube más alto.', aplicar: function (c) {
  var n = c.marks.length, ciclo = 1.6, gap = 0.11;
  c.marks.forEach(function (m, i) {
    var pico = (1.08 + (c.shares[i] || 0) * 1.2).toFixed(2); // mayor peso → pico mayor
    m.style.transformBox = 'fill-box'; m.style.transformOrigin = 'center bottom';
    m.style.setProperty('--fxPico', pico);
    m.style.animation = 'fxOlaEstadio ' + ciclo + 's ease-in-out ' + (i * gap).toFixed(2) + 's infinite';
  });
} });

// CSS del efecto (keyframes / clases que usa aplicar), inyectado en el head
// con el mismo patrón de efectos/area-apilada.js.
(function () { var s = document.createElement('style'); s.textContent = '@keyframes fxOlaEstadio{0%,100%{transform:scaleY(1)}50%{transform:scaleY(var(--fxPico,1.18))}}'; document.head.appendChild(s); })();

// ---- efectos/onda-choque.js ----
// Efecto onda-choque — extraído verbatim de build-movimiento/onda-choque.html
// (tema EFECTOS DE MOVIMIENTO, ronda 1, galería LifeFX). El bloque siguiente
// es el código entre los marcadores EFECTO / FIN EFECTO, sin cambios.
// Ping al actualizar: cuando una marca cambia (o cruza un umbral), un anillo
// se expande desde su centro y se desvanece. El cambio mayor emite el anillo
// más ancho. c.ping(marca, magnitud, umbral) dispara el anillo a mano.
LifeFX.efecto('onda-choque', { titulo: 'Ping al actualizar', para: ['cifras', 'barras-v', 'calor', 'burbujas'], costo: 'muy bajo', descripcion: 'Cuando un valor cruza un umbral o se actualiza, un anillo se expande desde ese elemento y se desvanece. El cambio mayor emite el anillo más ancho.', aplicar: function (c) {
  var u = c.u, layer = u.layer(c.svg);
  function ping(marca, magnitud, umbral) {
    var k = u.center([marca], c.svg);
    var r = Math.max(10, k[2] * (0.5 + Math.min(1, Math.abs(magnitud || 0) / 40)));
    var ring = u.mk('circle', { cx: k[0], cy: k[1], r: r, fill: 'none', stroke: umbral ? '#d97706' : '#2a78d6', 'stroke-width': umbral ? 3 : 2, class: 'fxPing' });
    layer.appendChild(ring);
    setTimeout(function () { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 950);
  }
  c.ping = ping; // la app lo llama cuando actualiza un dato
  if (c.disparar) c.marks.forEach(function (m, i) { ping(m, (c.ws[i] || 0) * 0.1, false); });
} });

// CSS del efecto (keyframes / clases que usa aplicar), inyectado en el head
// con el mismo patrón de efectos/area-apilada.js.
(function () { var s = document.createElement('style'); s.textContent = '.fxPing{transform-box:fill-box;transform-origin:center;animation:fxPing .9s ease-out forwards}@keyframes fxPing{0%{opacity:.75;transform:scale(1)}100%{opacity:0;transform:scale(3.4)}}'; document.head.appendChild(s); })();

// ---- efectos/ondas-radiales.js ----
// Anillos concéntricos que salen del centro de una gráfica radial, como sonar.
(function () {
  var rs = [];
  LifeFX.efecto('ondas-radiales', { titulo: 'Sonar', para: ['radial', 'arcos'], costo: 'muy bajo', descripcion: 'Anillos que salen del centro como un sonar.', aplicar: function (c) { var k = c.u.center(c.marks, c.svg); rs.push({ svg: c.svg, c: k, t: 0, u: c.u, m: c.marks[0] }); } });
  LifeFX.tick(function (dt) {
    for (var i = rs.length - 1; i >= 0; i--) {
      var s = rs[i]; if (!s.m.isConnected) { rs.splice(i, 1); continue; } if (!s.u.vis(s.svg)) continue; s.t -= dt; if (s.t > 0) continue; s.t = 1.1;
      var ring = s.u.mk('circle', { cx: s.c[0], cy: s.c[1], r: s.c[2] * 0.25, fill: 'none', stroke: '#2a78d6', 'stroke-width': 2, class: 'fxSonar' }); s.u.layer(s.svg).appendChild(ring); setTimeout(function () { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 2200);
    }
  });
})();
(function () { var s = document.createElement('style'); s.textContent = '.fxSonar{transform-box:fill-box;transform-origin:center;animation:fxSonar 2.1s ease-out forwards}@keyframes fxSonar{0%{opacity:.7;transform:scale(1)}100%{opacity:0;transform:scale(4.2)}}'; document.head.appendChild(s); })();

// ---- efectos/ondas.js ----
// Ondas que salen de las burbujas, como gotas en agua; la frecuencia de cada burbuja ∝ su área.
// Solo anillos: la deriva (flotación) queda solo en flota-burbuja.
(function () {
  var grupos = [];
  LifeFX.efecto('ondas', { titulo: 'Ondas', para: ['burbujas'], costo: 'bajo', descripcion: 'Ondas desde las burbujas; las grandes emiten más.', aplicar: function (c) {
    grupos.push({ svg: c.svg, cs: c.marks, ws: c.ws, t: 0, u: c.u });
  } });
  LifeFX.tick(function (dt) {
    for (var i = grupos.length - 1; i >= 0; i--) {
      var q = grupos[i], u = q.u; if (!q.cs[0].isConnected) { grupos.splice(i, 1); continue; } if (!u.vis(q.svg)) continue;
      q.t -= dt; if (q.t > 0) continue; q.t = 0.35;
      var c = q.cs[u.wpick(q.ws)], m = u.toLocal(c, q.svg) || q.svg.createSVGMatrix(), p = new DOMPoint(u.num(c, 'cx'), u.num(c, 'cy')).matrixTransform(m);
      var ring = u.mk('circle', { cx: p.x, cy: p.y, r: u.num(c, 'r'), fill: 'none', stroke: c.getAttribute('fill') || '#2a78d6', 'stroke-width': 2.5, class: 'lifeRipple' });
      u.layer(q.svg).appendChild(ring); setTimeout(function () { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 1600);
    }
  });
})();

// ---- efectos/orbita.js ----
// Partículas que orbitan por cada gajo/anillo; cantidad ∝ participación.
LifeFX.efecto('orbita', { titulo: 'Órbita', para: ['arcos', 'radial'], costo: 'medio', descripcion: 'Partículas giran dentro de cada gajo; el gajo grande lleva más.', aplicar: function (c) {
  var ctr = c.u.center(c.marks, c.svg); c.marks.forEach(function (m, i) { var em = c.u.emisor(c.svg, m, 'orbit', { ctr: ctr }); if (em) em.rate = 0.3 + 8 * c.shares[i]; });
} });

// ---- efectos/pareto.js ----
// NUEVO · Pareto: la línea acumulada se dibuja al entrar y el 80 % parpadea suave; las barras crecen en orden.
// Tipo 'pareto': el clasificador de nucleo-lifefx.js NO detecta este tipo (lo vería como barras-v),
// así que solo se activa con data-fx explícito: data-fx="pareto:pareto-acumulada".
// El DRAW de la galería marca las formas con data-pareto="barra|acumulada|ochenta"; una gráfica
// real de Pareto debe marcarlas igual para que el efecto las encuentre.
LifeFX.efecto('pareto-acumulada', { titulo: 'Pareto acumulada', para: ['pareto'], costo: 'bajo', descripcion: 'La línea acumulada se dibuja al entrar y el 80 % parpadea suave; las barras crecen en orden.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxPareto) return; svg.__fxPareto = 1; // el clasificador devuelve 2 grupos (barras-v + lineas): aplicar una sola vez
  [].forEach.call(svg.querySelectorAll('[data-pareto="barra"]'), function (r, i) {
    r.style.transformBox = 'fill-box'; r.style.transformOrigin = 'center bottom';
    r.style.animation = 'lifeParetoCrece 4s ease-in-out ' + (i * 0.3).toFixed(2) + 's infinite';
  });
  var linea = svg.querySelector('[data-pareto="acumulada"]');
  if (linea) {
    var L = 0; try { L = linea.getTotalLength(); } catch (e) { L = 0; }
    if (L > 0) {
      linea.style.setProperty('--fxlen', L.toFixed(1));
      linea.style.setProperty('stroke-dasharray', L.toFixed(1)); // en estilo, no en atributo: así no la toma lifeAnts
      linea.style.animation = 'lifeParetoTrazo 4s linear infinite';
    }
  }
  var ochenta = svg.querySelector('[data-pareto="ochenta"]');
  if (ochenta) ochenta.style.animation = 'lifeParetoOchenta 2s ease-in-out infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeParetoCrece{0%{transform:scaleY(0)}30%,100%{transform:scaleY(1)}}@keyframes lifeParetoTrazo{0%{stroke-dashoffset:var(--fxlen,400)}35%,100%{stroke-dashoffset:0}}@keyframes lifeParetoOchenta{0%,100%{opacity:1}50%{opacity:.35}}'; document.head.appendChild(s); })();

// ---- efectos/parpadeo.js ----
// Una estrellita blanca de 4 puntas aparece en el centro de cada celda:
// aparece, crece y se desvanece. La celda en sí no se ilumina (eso queda
// solo en reflector); aquí el gesto es un glifo, no un filtro.
// Cuanto más intensa la celda, más seguido aparece su estrella.
LifeFX.efecto('parpadeo', { titulo: 'Titileo', para: ['calor', 'treemap'], costo: 'muy bajo', descripcion: 'Una estrellita blanca de 4 puntas aparece en el centro de cada celda; las intensas, más seguido.', aplicar: function (c) {
  var u = c.u, wm = Math.max.apply(null, c.ws.concat([1e-6]));
  c.marks.forEach(function (r, i) {
    if (r.__fxEstrella) return; r.__fxEstrella = 1;
    var k = c.ws[i] / wm, x = u.num(r, 'x') + u.num(r, 'width') / 2, y = u.num(r, 'y') + u.num(r, 'height') / 2, R = Math.max(2, Math.min(u.num(r, 'width'), u.num(r, 'height')) * 0.36), ri = R * 0.28, pts = [];
    for (var p = 0; p < 8; p++) { var ang = -Math.PI / 2 + p * Math.PI / 4, rad = p % 2 ? ri : R; pts.push((x + rad * Math.cos(ang)).toFixed(1) + ',' + (y + rad * Math.sin(ang)).toFixed(1)); }
    var estrella = u.mk('path', { d: 'M' + pts.join(' L') + ' Z', fill: '#fff', 'pointer-events': 'none', class: 'fxEstrella' });
    estrella.style.animation = 'fxEstrella ' + (1.6 + (1 - k) * 5).toFixed(2) + 's ease-in-out ' + (-Math.random() * 5).toFixed(2) + 's infinite';
    u.layer(c.svg).appendChild(estrella);
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '.fxEstrella{transform-box:fill-box;transform-origin:center}@keyframes fxEstrella{0%,70%,100%{opacity:0;transform:scale(.4)}80%{opacity:.95;transform:scale(1)}}'; document.head.appendChild(s); })();

// ---- efectos/particulas-flujo.js ----
// Partículas por cada banda de un flujo (sankey). La gráfica marca cada banda con data-flow="xa,ya,xb,yb,h".
// Proporción: la tasa de partículas crece con el grosor (volumen) de la banda.
LifeFX.efecto('particulas-flujo', { titulo: 'Partículas de flujo', para: ['flujo'], costo: 'medio', descripcion: 'Bolitas que recorren cada banda; más volumen, más bolitas.', aplicar: function () { /* el motor del núcleo las genera */ } });

// ---- efectos/pendiente-slope.js ----
// Slope chart: las líneas se dibujan de izquierda a derecha, en cascada; la de mayor
// cambio se dibuja última y queda resaltada. El DRAW marca las líneas con
// data-slope="linea" (la de mayor cambio lleva data-slope="mayor") y los puntos
// con data-slope="punto".
LifeFX.efecto('pendiente-slope', { titulo: 'Pendientes antes / después', para: ['pendiente-slope'], costo: 'bajo', descripcion: 'Las líneas se dibujan de izquierda a derecha, en cascada; la de mayor cambio se dibuja última y queda resaltada.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxSlope) return; svg.__fxSlope = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var lineas = svg.querySelectorAll('[data-slope="linea"]');
  if (!lineas.length) lineas = c.marks;
  [].forEach.call(lineas, function (p, i) {
    var len = 100;
    try { len = p.getTotalLength(); } catch (e) { len = 100; }
    p.style.strokeDasharray = String(len); p.style.strokeDashoffset = String(len);
    p.style.animation = 'lifeSlopeTrazo 1s ease-out ' + (0.15 + i * 0.12).toFixed(2) + 's forwards';
  });
  [].forEach.call(svg.querySelectorAll('[data-slope="punto"]'), function (p, i) {
    p.style.opacity = '0';
    p.style.animation = 'lifeSlopePunto .4s ease-out ' + (0.9 + i * 0.06).toFixed(2) + 's forwards';
  });
  var mayor = svg.querySelector('[data-slope="mayor"]');
  if (mayor) mayor.style.animation = 'lifeSlopeTrazo 1s ease-out 1.1s forwards, lifeSlopeMayor 2.2s ease-in-out 2.2s infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeSlopeTrazo{to{stroke-dashoffset:0}}@keyframes lifeSlopePunto{to{opacity:1}}@keyframes lifeSlopeMayor{0%,100%{opacity:1}50%{opacity:.7}}'; document.head.appendChild(s); })();

// ---- efectos/piramide-bandas.js ----
// NEGOCIO · Pirámide de bandas: dos series enfrentadas por banda; crecen desde el eje
// central; la banda mayor respira.
// Tipo 'piramide': el clasificador de nucleo-lifefx.js NO lo detecta (lo vería como
// barras-h), así que solo se activa con data-fx explícito: data-fx="piramide:piramide-bandas".
// El DRAW de la galería marca cada barra con data-piramide="banda" y data-lado="izq|der";
// la banda mayor lleva data-mayor="1". Una pirámide real debe marcarlas igual.
LifeFX.efecto('piramide-bandas', { titulo: 'Pirámide de bandas', para: ['piramide'], costo: 'bajo', descripcion: 'Dos series enfrentadas por banda; crecen desde el eje central; la banda mayor respira; hover con cifra.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxPiramide) return; svg.__fxPiramide = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var bandas = svg.querySelectorAll('[data-piramide="banda"]');
  if (!bandas.length) bandas = c.marks;
  [].forEach.call(bandas, function (r, i) {
    r.style.transformBox = 'fill-box';
    r.style.transformOrigin = r.getAttribute('data-lado') === 'izq' ? 'right center' : 'left center';
    r.style.animation = 'lifePiramideCrece .7s cubic-bezier(.2,.8,.2,1) ' + (i * 0.09).toFixed(2) + 's both';
  });
  var mayor = svg.querySelector('[data-mayor="1"]');
  if (mayor) mayor.style.animation = 'lifePiramideCrece .7s cubic-bezier(.2,.8,.2,1) both, lifePiramideRespira 3.2s ease-in-out 1s infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifePiramideCrece{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes lifePiramideRespira{0%,100%{opacity:1}50%{opacity:.55}}'; document.head.appendChild(s); })();

// ---- efectos/pulso-banda.js ----
// Las bandas del flujo laten con un degradado corto e intenso que viaja de
// origen a destino; al llegar, el bloque destino destella 0,4 s.
// Alternativa sin partículas.
LifeFX.efecto('pulso-banda', { titulo: 'Pulso de banda', para: ['flujo'], costo: 'bajo', descripcion: 'Un pulso corto e intenso viaja por cada banda y al llegar ilumina el bloque destino; las gruesas, más intenso.', aplicar: function (c) {
  var u = c.u, w = u.num(c.svg, 'width'), tot = 0; c.marks.forEach(function (p) { tot += +(p.getAttribute('data-flow') || '0,0,0,0,0').split(',')[4]; });
  c.marks.forEach(function (p) {
    var f = (p.getAttribute('data-flow') || '').split(',').map(Number), id = u.id('pb'), g = u.mk('linearGradient', { id: id, gradientUnits: 'userSpaceOnUse', x1: f[0] - 60, x2: f[0], y1: 0, y2: 0 }), op = (0.45 + 0.55 * f[4] / (tot || 1)).toFixed(2);
    [['0', 0], ['0.5', op], ['1', 0]].forEach(function (s) { g.appendChild(u.mk('stop', { offset: s[0], 'stop-color': '#fff', 'stop-opacity': s[1] })); });
    g.appendChild(u.mk('animateTransform', { attributeName: 'gradientTransform', type: 'translate', from: '0 0', to: (f[2] - f[0] + 60) + ' 0', dur: '2.4s', repeatCount: 'indefinite' }));
    u.defs(c.svg).appendChild(g); u.layer(c.svg).appendChild(u.mk('path', { d: p.getAttribute('d'), fill: 'url(#' + id + ')' }));
    // Destello del bloque destino, sincronizado con el pulso (mismo ciclo de 2,4 s):
    // se enciende al llegar el pulso y dura ~0,4 s.
    var destello = u.mk('rect', { x: f[2], y: f[3], width: 12, height: f[4], fill: '#fff', opacity: 0 });
    destello.appendChild(u.mk('animate', { attributeName: 'opacity', values: '0;0;0.85;0', keyTimes: '0;0.82;0.92;1', dur: '2.4s', repeatCount: 'indefinite' }));
    u.layer(c.svg).appendChild(destello);
  });
} });

// ---- efectos/pulso-cola.js ----
// Un punto de luz con estela recorre cada barra horizontal hasta su extremo
// y al llegar dibuja un anillo; velocidad ∝ participación.
(function () {
  var ps = [];
  LifeFX.efecto('pulso-cola', { titulo: 'Pulso a la meta', para: ['barras-h'], costo: 'bajo', descripcion: 'Un destello con estela corre por la barra y al llegar dibuja un anillo; las largas corren más rápido.', aplicar: function (c) {
    var u = c.u; c.marks.forEach(function (r, i) {
      var x = u.num(r, 'x'), y = u.num(r, 'y') + u.num(r, 'height') / 2, w = u.num(r, 'width'); if (w < 10) return;
      var dot = u.mk('circle', { cx: x, cy: y, r: Math.min(5, u.num(r, 'height') / 2.5), fill: '#fff', opacity: 0, class: 'lifeComet' }); u.layer(c.svg).appendChild(dot);
      // Estela: 3 puntos menguantes detrás del destello.
      var estela = [];
      for (var k = 0; k < 3; k++) { var e = u.mk('circle', { cx: x, cy: y, r: (3 - k * 0.8).toFixed(1), fill: '#fff', opacity: 0 }); u.layer(c.svg).appendChild(e); estela.push(e); }
      // Anillo de llegada (stroke que se expande) en el extremo de la barra.
      var anillo = u.mk('circle', { cx: x + w, cy: y, r: 4, fill: 'none', stroke: '#fff', 'stroke-width': 2, opacity: 0 }); u.layer(c.svg).appendChild(anillo);
      ps.push({ svg: c.svg, dot: dot, estela: estela, anillo: anillo, x: x, y: y, w: w, t: -Math.random(), d: Math.max(0.6, 2.4 - c.shares[i] * 6), u: u });
    });
  } });
  LifeFX.tick(function (dt) {
    for (var i = ps.length - 1; i >= 0; i--) {
      var p = ps[i]; if (!p.dot.isConnected) { ps.splice(i, 1); continue; } if (!p.u.vis(p.svg)) continue;
      p.t += dt / p.d; if (p.t > 1.4) p.t = -0.3;
      var k = Math.max(0, Math.min(1, p.t)); p.dot.setAttribute('cx', (p.x + p.w * k).toFixed(1));
      p.dot.setAttribute('opacity', p.t < 0 ? 0 : (p.t <= 1 ? 0.95 : Math.max(0, 1 - (p.t - 1) * 3)).toFixed(2));
      p.estela.forEach(function (e, j) {
        var kk = k - (j + 1) * 0.06;
        if (p.t < 0 || kk <= 0 || p.t > 1) { e.setAttribute('opacity', 0); return; }
        e.setAttribute('cx', (p.x + p.w * kk).toFixed(1));
        e.setAttribute('opacity', (0.6 - j * 0.18).toFixed(2));
      });
      if (p.t > 1 && p.t <= 1.4) { var q = (p.t - 1) / 0.4; p.anillo.setAttribute('r', (4 + q * 16).toFixed(1)); p.anillo.setAttribute('opacity', (0.9 * (1 - q)).toFixed(2)); }
      else p.anillo.setAttribute('opacity', 0);
    }
  });
})();

// ---- efectos/puntos-cleveland.js ----
// Puntos de Cleveland: los puntos se deslizan desde la izquierda en cascada; la meta late y el más bajo parpadea.
// Tipo 'puntos-cleveland': el clasificador NO detecta este tipo (lo vería como 'burbujas'),
// así que solo se activa con data-fx explícito: data-fx="puntos-cleveland". El DRAW marca
// los puntos con data-cleveland="punto" (el más bajo lleva data-bajo="1") y la meta
// con data-cleveland="meta".
LifeFX.efecto('puntos-cleveland', { titulo: 'Puntos que se deslizan', para: ['puntos-cleveland'], costo: 'muy bajo', descripcion: 'Los puntos se deslizan desde la izquierda en cascada; la meta late y el más bajo parpadea.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxCleveland) return; svg.__fxCleveland = 1;
  [].forEach.call(svg.querySelectorAll('[data-cleveland="punto"]'), function (p, i) {
    p.style.animation = 'lifeClevelandIn .45s cubic-bezier(.22,.8,.3,1) ' + (0.12 + i * 0.11).toFixed(2) + 's backwards' + (p.hasAttribute('data-bajo') ? ', lifeClevelandBajo 1.2s ease-in-out 1.4s infinite' : '');
  });
  var meta = svg.querySelector('[data-cleveland="meta"]');
  if (meta) meta.style.animation = 'lifeClevelandMeta 2.4s ease-in-out 1s infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeClevelandIn{from{opacity:0;transform:translateX(-30px)}to{opacity:1;transform:translateX(0)}}@keyframes lifeClevelandBajo{0%,100%{opacity:1}50%{opacity:.35}}@keyframes lifeClevelandMeta{0%,100%{stroke-opacity:1}50%{stroke-opacity:.35}}'; document.head.appendChild(s); })();

// ---- efectos/puntos-salto.js ----
// Los puntos de la serie saltan uno tras otro como una ola (útil en líneas con marcadores).
LifeFX.efecto('puntos-salto', { titulo: 'Ola de puntos', para: ['lineas'], costo: 'muy bajo', descripcion: 'Los marcadores de la serie saltan en secuencia, de izquierda a derecha.', aplicar: function (c) {
  var pts = [].slice.call(c.svg.querySelectorAll('circle')).filter(function (k) { return !k.closest('.lifeL') && +k.getAttribute('r') <= 7; }).sort(function (a, b) { return a.getAttribute('cx') - b.getAttribute('cx'); });
  pts.forEach(function (k, i) { k.style.transformBox = 'fill-box'; k.style.transformOrigin = 'center'; k.style.animation = 'fxSalto 3s ease-in-out ' + (i * 0.12).toFixed(2) + 's infinite'; });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes fxSalto{0%,30%,100%{transform:translateY(0) scale(1)}12%{transform:translateY(-7px) scale(1.25)}}'; document.head.appendChild(s); })();

// ---- efectos/qq-normal.js ----
// QQ normal: la diagonal se dibuja primero y los puntos aparecen en orden; la cola desviada parpadea.
// Tipo 'qq-normal': el clasificador NO detecta este tipo (lo vería como 'dispersion'),
// así que solo se activa con data-fx explícito: data-fx="qq-normal". El DRAW marca la
// diagonal con data-qq="diagonal", los puntos con data-qq="punto" y la cola desviada
// con data-qq="cola".
LifeFX.efecto('qq-normal', { titulo: 'QQ que se revela', para: ['qq-normal'], costo: 'bajo', descripcion: 'La diagonal se dibuja primero y los puntos aparecen en orden; la cola desviada parpadea en ámbar.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxQq) return; svg.__fxQq = 1;
  var diag = svg.querySelector('[data-qq="diagonal"]');
  if (diag) {
    try {
      var len = diag.getTotalLength(), orig = diag.getAttribute('stroke-dasharray') || '';
      diag.style.strokeDasharray = len.toFixed(1); diag.style.strokeDashoffset = len.toFixed(1);
      diag.style.animation = 'lifeQqDiag .6s ease-out both';
      setTimeout(function () { diag.style.animation = 'none'; diag.style.strokeDasharray = orig; diag.style.strokeDashoffset = '0'; }, 700);
    } catch (e) { /* sin geometría, queda fija */ }
  }
  var n = svg.querySelectorAll('[data-qq="punto"], [data-qq="cola"]').length || 1;
  [].forEach.call(svg.querySelectorAll('[data-qq="punto"]'), function (p, i) {
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
    p.style.animation = 'lifeQqPunto .4s ease-out ' + (0.6 + i * 0.05).toFixed(2) + 's both';
  });
  [].forEach.call(svg.querySelectorAll('[data-qq="cola"]'), function (p, i) {
    var idx = n - 4 + i;
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
    p.style.animation = 'lifeQqPunto .4s ease-out ' + (0.6 + idx * 0.05).toFixed(2) + 's both, lifeQqCola 1s ease-in-out 2s infinite alternate';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeQqDiag{to{stroke-dashoffset:0}}@keyframes lifeQqPunto{from{opacity:0;transform:scale(.5)}to{opacity:1;transform:scale(1)}}@keyframes lifeQqCola{from{opacity:1}to{opacity:.35}}'; document.head.appendChild(s); })();

// ---- efectos/radar.js ----
// Barrido tipo radar que gira sobre gráficas radiales (reloj, anillos).
LifeFX.efecto('radar', { titulo: 'Radar', para: ['radial'], costo: 'muy bajo', descripcion: 'Haz de luz que gira sobre el centro de la gráfica radial.', aplicar: function (c) {
  var u = c.u, ctr = u.center(c.marks, c.svg), cx = ctr[0], cy = ctr[1], R = ctr[2], id = u.id('rd');
  var g = u.mk('radialGradient', { id: id }); g.appendChild(u.mk('stop', { offset: '0', 'stop-color': '#2a78d6', 'stop-opacity': 0 })); g.appendChild(u.mk('stop', { offset: '1', 'stop-color': '#2a78d6', 'stop-opacity': 0.35 })); u.defs(c.svg).appendChild(g);
  var a = 0.6, wedge = u.mk('path', { d: 'M' + cx + ',' + cy + ' L' + (cx + R) + ',' + cy + ' A' + R + ',' + R + ' 0 0 1 ' + (cx + R * Math.cos(a)) + ',' + (cy + R * Math.sin(a)) + ' Z', fill: 'url(#' + id + ')' });
  wedge.appendChild(u.mk('animateTransform', { attributeName: 'transform', type: 'rotate', from: '0 ' + cx + ' ' + cy, to: '360 ' + cx + ' ' + cy, dur: '5s', repeatCount: 'indefinite' }));
  u.layer(c.svg).appendChild(wedge);
} });

// ---- efectos/radiales.js ----
// Barras radiales: una oleada de brillo recorre el círculo, segmento a
// segmento; los segmentos con más peso brillan más (como el demo, donde la
// oleada gira alrededor del círculo).
LifeFX.efecto('radiales', { titulo: 'Oleada radial', para: ['radial'], costo: 'bajo', descripcion: 'Una oleada de brillo recorre el círculo; los segmentos con más peso brillan más.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxRadiales) return; svg.__fxRadiales = 1;
  c.marks.forEach(function (m, i) {
    m.style.animation = 'lifeRadialOnda 3s ease-in-out ' + (-i * 0.25).toFixed(2) + 's infinite';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeRadialOnda{0%,100%{opacity:.55}12%{opacity:1;filter:brightness(1.35)}30%{opacity:.55}}'; document.head.appendChild(s); })();

// ---- efectos/rebanada-dona.js ----
// La rebanada más grande se separa del centro un momento, como si la jalaran, en turnos según su %.
// Mecanismo: animación CSS propia por rebanada (style.animation, keyframes lifeRebanada) con la dirección
// y la distancia de cada tirón en custom properties --fxdx/--fxdy; frecuencia y distancia ∝ participación.
// Se usa CSS y no el atributo transform porque la entrada global (anSpin … both) deja una animación sobre
// el gajo que pisa para siempre cualquier transform movido por tick; al poner nuestra propia animación
// la reemplazamos. Distinto de respirar (escala), reflector (iluminar), orbita (partículas),
// contorno-vivo (dash) y ondas-radiales (anillos).
(function () {
  LifeFX.efecto('rebanada-dona', { titulo: 'Rebanada que se separa', para: ['arcos'], costo: 'bajo', descripcion: 'Cada rebanada se separa del centro por turnos; la más grande sale más seguido y más lejos.', aplicar: function (c) {
    var u = c.u, ctr = u.center(c.marks, c.svg), cx = ctr[0], cy = ctr[1];
    c.marks.forEach(function (m, i) {
      var ml = u.toLocal(m, c.svg), b = m.getBBox(), bx = b.x + b.width / 2, by = b.y + b.height / 2;
      var q = ml ? new DOMPoint(bx, by).matrixTransform(ml) : { x: bx, y: by };
      var dx = q.x - cx, dy = q.y - cy, L = Math.sqrt(dx * dx + dy * dy) || 1, sh = c.shares[i] || 0;
      var d = 4 + sh * 22; // distancia del tirón ∝ participación (máx. ~20 px, mín. ~5 px)
      m.style.setProperty('--fxdx', (dx / L * d).toFixed(2) + 'px');
      m.style.setProperty('--fxdy', (dy / L * d).toFixed(2) + 'px');
      m.style.transformOrigin = '0 0';
      m.style.animation = 'lifeRebanada ' + (6.5 - sh * 5).toFixed(2) + 's ease-in-out ' + (i * 1.1).toFixed(2) + 's infinite'; // duración ∝ 1/participación: la grande sale más seguido
    });
  } });
})();
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeRebanada{0%{transform:translate(0,0)}22%{transform:translate(var(--fxdx,0px),var(--fxdy,0px))}44%{transform:translate(0,0)}100%{transform:translate(0,0)}}'; document.head.appendChild(s); })();

// ---- efectos/rebote.js ----
// Alias de resorte-barra (fusión G5): el gesto de rebote se fusionó en
// resorte-barra. Este registro se conserva para no romper data-fx externos
// y delega en resorte-barra en cada llamada (no en el registro, porque
// resorte-barra.js se concatena después alfabéticamente y aún no existe
// al registrarse este alias).
LifeFX.efecto('rebote', { titulo: 'Rebote', para: ['barras-v'], costo: 'muy bajo', alias: 'resorte-barra', descripcion: 'Alias de resorte-barra: cada barra crece desde su eje con sobreimpulso de resorte; la más pesada rebota más.', aplicar: function (c) { LifeFX.efectos['resorte-barra'].aplicar(c); } });

// ---- efectos/red.js ----
// NUEVO · Red / grafo: pulsos de luz viajan por cada arista; más volumen, más pulsos.
// Tipo 'red': el clasificador de nucleo-lifefx.js NO detecta este tipo (lo vería como burbujas),
// así que solo se activa con data-fx explícito: data-fx="red:flujo-red".
// El DRAW de la galería dibuja cada arista como path con data-red="arista" y su peso en
// data-peso; una red real debe marcarlas igual. Los pulsos usan LifeFX.tick: el ciclo del
// núcleo ya los pausa con la pestaña oculta y con prefers-reduced-motion.
(function () {
  var viajes = [];
  LifeFX.efecto('flujo-red', { titulo: 'Flujo por la red', para: ['red'], costo: 'bajo', descripcion: 'Pulsos de luz viajan por cada arista; más volumen, más pulsos.', aplicar: function (c) {
    var svg = c.svg, u = c.u;
    if (svg.__fxRed) return; svg.__fxRed = 1; // el clasificador devuelve 2 grupos (burbujas + lineas): aplicar una sola vez
    var L = u.layer(svg);
    [].forEach.call(svg.querySelectorAll('[data-red="arista"]'), function (e, i) {
      var len = 0; try { len = e.getTotalLength(); } catch (x) { return; }
      if (!(len > 20)) return;
      var peso = parseFloat(e.getAttribute('data-peso')) || 0;
      var n = Math.max(1, Math.min(3, 1 + Math.round(peso / 100))); // 20 → 1 pulso, 200 → 3
      var col = e.getAttribute('stroke') || '#9fb3c8';
      for (var k = 0; k < n; k++) {
        var pt = u.mk('circle', { r: 3, fill: '#fff', stroke: col, 'stroke-width': 1.5, opacity: 0 });
        L.appendChild(pt);
        viajes.push({ e: e, c: pt, L: len, t: -k * (0.9 / n) - i * 0.12, d: 1.8 + Math.random() * 0.8 });
      }
    });
  } });
  LifeFX.tick(function (dt) {
    for (var i = viajes.length - 1; i >= 0; i--) {
      var q = viajes[i];
      if (!q.e.isConnected || !q.c.isConnected) { viajes.splice(i, 1); continue; }
      q.t += dt / q.d; if (q.t > 1.1) q.t = -0.1;
      if (q.t < 0 || q.t > 1) { q.c.setAttribute('opacity', 0); continue; }
      var pt = q.e.getPointAtLength(q.L * q.t);
      q.c.setAttribute('cx', pt.x.toFixed(1)); q.c.setAttribute('cy', pt.y.toFixed(1));
      q.c.setAttribute('opacity', (Math.min(1, q.t * 8, (1 - q.t) * 8) * 0.95).toFixed(2));
    }
  });
})();

// ---- efectos/reflector.js ----
// Reflector: ilumina una parte a la vez. La probabilidad de cada parte es su participación (área o intensidad).
(function () {
  var spots = [];
  LifeFX.efecto('reflector', { titulo: 'Reflector', para: ['arcos', 'radial', 'treemap', 'calor'], costo: 'muy bajo', descripcion: 'Ilumina una parte a la vez; un 70% se ilumina el 70% de las veces.', aplicar: function (c) { spots.push({ svg: c.svg, marks: c.marks, ws: c.ws, t: Math.random(), u: c.u }); } });
  LifeFX.tick(function (dt) {
    for (var i = spots.length - 1; i >= 0; i--) {
      var s = spots[i]; if (!s.marks[0].isConnected) { spots.splice(i, 1); continue; } if (!s.u.vis(s.svg)) continue;
      s.t -= dt; if (s.t > 0) continue; s.t = 0.9;
      var m = s.marks[s.u.wpick(s.ws)]; m.classList.remove('lifeSpot'); void m.getBBox(); m.classList.add('lifeSpot');
    }
  });
})();

// ---- efectos/reloj-pico.js ----
// NUEVO · Reloj radial 24 h: las horas crecen en orden alrededor del anillo; la hora pico brilla y la manecilla de «ahora» gira en tiempo real.
// Tipo 'reloj-24h': el clasificador de nucleo-lifefx.js NO detecta este tipo (lo vería como radial),
// así que solo se activa con data-fx explícito: data-fx="reloj-24h:reloj-pico".
// El DRAW de la galería marca cada hora con data-reloj="hora", la pico con data-reloj="pico",
// la manecilla con data-reloj="mano" y la hora central con data-reloj="ahora-txt"; un reloj real
// debe marcarlos igual para que el efecto los encuentre.
(function () {
  var relojes = [];
  LifeFX.efecto('reloj-pico', { titulo: 'Reloj con hora pico', para: ['reloj-24h'], costo: 'medio', descripcion: 'Las horas crecen en orden alrededor del anillo; la hora pico brilla y la manecilla de «ahora» gira en tiempo real.', aplicar: function (c) {
    var svg = c.svg;
    if (svg.__fxReloj) return; svg.__fxReloj = 1;
    [].forEach.call(svg.querySelectorAll('[data-reloj="hora"], [data-reloj="pico"]'), function (p, i) {
      p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
      p.style.animation = 'lifeRelojCrece .5s cubic-bezier(.2,.7,.3,1) ' + (i * 0.045).toFixed(3) + 's both';
      if (p.getAttribute('data-reloj') === 'pico') p.style.animation += ', lifeRelojPico 2s ease-in-out 1.2s infinite';
    });
    var mano = svg.querySelector('[data-reloj="mano"]'), txt = svg.querySelector('[data-reloj="ahora-txt"]');
    if (mano || txt) relojes.push({ svg: svg, mano: mano, txt: txt, cx: mano ? +mano.getAttribute('data-cx') || 0 : 0, cy: mano ? +mano.getAttribute('data-cy') || 0 : 0 });
  } });
  LifeFX.tick(function (dt) {
    for (var i = relojes.length - 1; i >= 0; i--) {
      var q = relojes[i]; if (!q.svg.isConnected) { relojes.splice(i, 1); continue; }
      var n = new Date(), h = n.getHours() + n.getMinutes() / 60 + n.getSeconds() / 3600;
      if (q.mano) q.mano.setAttribute('transform', 'rotate(' + (h / 24 * 360).toFixed(2) + ' ' + q.cx + ' ' + q.cy + ')');
      if (q.txt) q.txt.textContent = String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0');
    }
  });
  var s = document.createElement('style'); s.textContent = '@keyframes lifeRelojCrece{from{transform:scale(.2);opacity:0}to{transform:scale(1);opacity:1}}@keyframes lifeRelojPico{0%,100%{filter:brightness(1)}50%{filter:brightness(1.5) saturate(1.2)}}'; document.head.appendChild(s);
})();

// ---- efectos/reloj-polar.js ----
// Reloj polar: cinco anillos en tiempo real — segundos, minutos, horas,
// día y mes — que se llenan con el paso del tiempo; el anillo de la
// hora late en opacidad. Con reduced-motion la muestra queda en sus
// fracciones de ejemplo y el reloj no avanza.
(function () {
  var vivos = [];
  (function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeRelojLate{0%,100%{opacity:1}50%{opacity:.55}}'; document.head.appendChild(s); })();
  LifeFX.efecto('reloj-polar', { titulo: 'Reloj polar', para: ['reloj-polar'], costo: 'bajo', descripcion: 'Cinco anillos en tiempo real, segundos, minutos, horas, día y mes, que se llenan con el paso del tiempo; el de la hora late.', aplicar: function (c) {
    var svg = c.svg;
    if (svg.__fxRelojPolar) return; svg.__fxRelojPolar = 1;
    if (c.FX.reducido) return;
    var anillos = [];
    [].forEach.call(svg.querySelectorAll('circle[data-reloj="anillo"]'), function (el) {
      anillos.push({ el: el, circ: parseFloat(el.getAttribute('data-circ') || '0') || 2 * Math.PI * (+el.getAttribute('r') || 0) });
    });
    if (anillos.length !== 5) return;
    var valores = [];
    [].forEach.call(svg.querySelectorAll('[data-reloj="valor"]'), function (el) { valores[+el.getAttribute('data-unidad')] = el; });
    anillos[2].el.style.animation = 'lifeRelojLate 1.8s ease-in-out infinite';
    var a = { svg: svg, u: c.u, anillos: anillos, hora: svg.querySelector('[data-reloj="hora"]'), fecha: svg.querySelector('[data-reloj="fecha"]'), valores: valores };
    vivos.push(a);
    actualizar(a);
  } });
  var diasMes = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function actualizar(a) {
    var ahora = new Date();
    var s = ahora.getSeconds() + ahora.getMilliseconds() / 1000;
    var m = ahora.getMinutes() + s / 60;
    var h = ahora.getHours() + m / 60;
    var dias = diasMes[ahora.getMonth()];
    if (ahora.getMonth() === 1 && ((ahora.getFullYear() % 4 === 0 && ahora.getFullYear() % 100 !== 0) || ahora.getFullYear() % 400 === 0)) dias = 29;
    var d = (ahora.getDate() - 1) + h / 24;
    var mes = ahora.getMonth() + d / dias;
    var fracs = [s / 60, m / 60, h / 24, d / dias, mes / 12];
    a.anillos.forEach(function (r, i) { r.el.setAttribute('stroke-dashoffset', (r.circ * (1 - fracs[i])).toFixed(1)); });
    if (a.hora) a.hora.textContent = dos(ahora.getHours()) + ':' + dos(ahora.getMinutes()) + ':' + dos(ahora.getSeconds());
    if (a.fecha) a.fecha.textContent = ahora.getDate() + ' ' + meses[ahora.getMonth()] + ' ' + ahora.getFullYear();
    if (a.valores[0]) a.valores[0].textContent = Math.floor(s) + ' s';
    if (a.valores[1]) a.valores[1].textContent = Math.floor(m) + ' min';
    if (a.valores[2]) a.valores[2].textContent = Math.floor(h) + ' h';
    if (a.valores[3]) a.valores[3].textContent = 'día ' + ahora.getDate() + ' / ' + dias;
    if (a.valores[4]) a.valores[4].textContent = meses[ahora.getMonth()];
  }
  LifeFX.tick(function (dt) {
    for (var i = vivos.length - 1; i >= 0; i--) {
      var a = vivos[i];
      if (!a.svg.isConnected) { vivos.splice(i, 1); continue; }
      if (!a.u.vis(a.svg)) continue;
      actualizar(a);
    }
  });
})();

// ---- efectos/resorte-barra.js ----
// Cada barra vertical vuelve a crecer desde su eje con un resorte: sobreimpulso y asentamiento en ciclos; el sobreimpulso ∝ participación.
LifeFX.efecto('resorte-barra', { titulo: 'Resorte', para: ['barras-v'], costo: 'bajo', descripcion: 'Cada barra crece desde su eje con sobreimpulso de resorte; la más pesada rebota más.', aplicar: function (c) {
  c.marks.forEach(function (r, i) {
    var h = c.u.num(r, 'height'); if (h < 6) return;
    r.style.transformBox = 'fill-box'; r.style.transformOrigin = 'center bottom';
    r.style.setProperty('--fxo', (0.12 + c.shares[i] * 1.4).toFixed(3));
    r.style.animation = 'lifeResorte 3.6s ease-in-out ' + (-i * 0.3).toFixed(2) + 's infinite';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeResorte{0%{transform:scaleY(0)}16%{transform:scaleY(calc(1 + var(--fxo,.25)))}32%{transform:scaleY(calc(1 - var(--fxo,.25)*.45))}48%{transform:scaleY(calc(1 + var(--fxo,.25)*.18))}64%,100%{transform:scaleY(1)}}'; document.head.appendChild(s); })();

// ---- efectos/respira-calor.js ----
// Alias de respirar (fusión F1): el gesto de respiración de calor se fusionó
// en respirar (con para ampliado a calor). Este registro se conserva para no
// romper data-fx externos y delega en respirar en cada llamada (no en el
// registro, porque respirar.js se concatena después alfabéticamente y aún no
// existe al registrarse este alias).
LifeFX.efecto('respira-calor', { titulo: 'Respiración de calor', para: ['calor'], costo: 'bajo', alias: 'respirar', descripcion: 'Alias de respirar: las partes se expanden y contraen y su opacidad respira con ellas; las de más peso respiran más.', aplicar: function (c) { LifeFX.efectos['respirar'].aplicar(c); } });

// ---- efectos/respirar.js ----
// Cada gajo "respira" (se expande y contrae); amplitud ∝ participación.
// La opacidad respira con la escala (1 → 0,85): seno continuo con desvanecido.
LifeFX.efecto('respirar', { titulo: 'Respiración', para: ['arcos', 'radial', 'burbujas', 'calor'], costo: 'muy bajo', descripcion: 'Las partes se expanden y contraen y su opacidad respira con ellas; las de más peso respiran más.', aplicar: function (c) {
  var u = c.u, ctr = u.center(c.marks, c.svg);
  c.marks.forEach(function (m, i) {
    if (m.tagName === 'circle') { m.style.transformBox = 'fill-box'; m.style.transformOrigin = 'center'; }
    else { m.style.transformBox = 'view-box'; m.style.transformOrigin = ctr[0] + 'px ' + ctr[1] + 'px'; }
    m.style.setProperty('--fxb', (1.01 + c.shares[i] * 0.07).toFixed(3)); m.style.animation = 'fxResp 3.2s ease-in-out ' + (i * 0.2).toFixed(2) + 's infinite';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes fxResp{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(var(--fxb,1.03));opacity:.85}}'; document.head.appendChild(s); })();

// ---- efectos/rio-flujo.js ----
// Ondas que corren por cada banda del flujo como un río: líneas onduladas que avanzan por la banda.
// Proporción: la banda más ancha lleva más líneas de onda, más ondas por línea y mayor velocidad (todo ∝ h de data-flow).
// Mecanismo distinto a particulas-flujo (bolitas) y a pulso-banda (degradado que viaja): aquí la forma de onda
// (sinusoide sobre la curva de Bézier de la banda) se redibuja cada cuadro con su fase avanzando.
(function () {
  var rios = [], cssOk = false;
  LifeFX.efecto('rio-flujo', { titulo: 'Río de flujo', para: ['flujo'], costo: 'bajo', descripcion: 'Ondas que corren por cada banda como un río; las anchas llevan más ondas y más rápidas.', aplicar: function (c) {
    var u = c.u;
    if (!cssOk) { cssOk = true; var st = document.createElement('style'); st.textContent = '@keyframes lifeRio{0%,100%{opacity:.55}50%{opacity:.28}} .lifeRio{animation:lifeRio 2.2s ease-in-out infinite}'; document.head.appendChild(st); }
    var tot = 0; c.marks.forEach(function (p) { tot += +(p.getAttribute('data-flow') || '0,0,0,0,0').split(',')[4] || 0; });
    if (!(tot > 0)) return;
    c.marks.forEach(function (p) {
      var f = (p.getAttribute('data-flow') || '').split(',').map(Number), h = f[4]; if (!(h > 2)) return;
      var share = h / tot, mx = (f[0] + f[2]) / 2;
      var y0 = f[1] + h / 2, y1 = f[3] + h / 2;
      var nWaves = 1 + Math.round(share * 3); // 62% -> 3 lineas, 23% -> 2, 15% -> 1
      var freq = Math.max(1, Math.round(share * 5)); // ondas por linea: 3, 1, 1
      var amp = Math.min(h * 0.22, 7), wdt = (1.2 + share * 1.6).toFixed(1);
      for (var k = 0; k < nWaves; k++) {
        var path = u.mk('path', { fill: 'none', stroke: '#fff', 'stroke-width': wdt, 'stroke-linecap': 'round', opacity: 0.55, class: 'lifeRio' });
        u.layer(c.svg).appendChild(path);
        rios.push({ svg: c.svg, path: path, f: f, mx: mx, y0: y0, y1: y1, h: h, share: share, freq: freq, amp: amp, phase: (k / nWaves) * 2 * Math.PI + Math.random() * 0.6, speed: 0.35 + share * 1.1, u: u });
      }
    });
  } });
  function punto(q, t) {
    var u = q.u, v = 1 - t;
    var x = u.bez(q.f[0], q.mx, q.mx, q.f[2], t), y = u.bez(q.y0, q.y0, q.y1, q.y1, t);
    // Tangente de la cúbica (P0,P1,P2,P3) para la normal perpendicular.
    var dx = 3 * v * v * (q.mx - q.f[0]) + 6 * v * t * (q.mx - q.mx) + 3 * t * t * (q.f[2] - q.mx);
    var dy = 3 * v * v * (q.y0 - q.y0) + 6 * v * t * (q.y1 - q.y0) + 3 * t * t * (q.y1 - q.y1);
    var L = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / L, ny = dx / L;
    var off = q.amp * Math.sin(2 * Math.PI * q.freq * t - q.phase);
    return [x + nx * off, y + ny * off];
  }
  LifeFX.tick(function (dt) {
    for (var i = rios.length - 1; i >= 0; i--) {
      var q = rios[i];
      if (!q.path.isConnected) { rios.splice(i, 1); continue; }
      if (!q.u.vis(q.svg)) continue;
      q.phase += dt * q.speed * 2 * Math.PI;
      var N = 36, d = '';
      for (var j = 0; j <= N; j++) { var pt = punto(q, j / N); d += (j ? ' L' : 'M') + pt[0].toFixed(1) + ',' + pt[1].toFixed(1); }
      q.path.setAttribute('d', d);
    }
  });
})();

// ---- efectos/rio-stream.js ----
// Río / streamgraph: las capas crecen desde el eje central al entrar, en cascada;
// la capa de mayor peso respira suave. El DRAW marca cada capa con data-rio="capa"
// y la de mayor peso con data-rio="mayor". La interactividad (aislar capa al pasar
// el cursor, cambio de periodo) queda solo en la página demo.
LifeFX.efecto('rio-stream', { titulo: 'Río (streamgraph)', para: ['rio-stream'], costo: 'medio', descripcion: 'Las capas crecen desde el eje central al entrar, en cascada; la de mayor peso respira suave.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxRioStream) return; svg.__fxRioStream = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var capas = svg.querySelectorAll('[data-rio="capa"]');
  if (!capas.length) capas = c.marks;
  [].forEach.call(capas, function (p, i) {
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
    p.style.animation = 'lifeRioCrece .8s cubic-bezier(.2,.8,.2,1) ' + (i * 0.09).toFixed(2) + 's both';
  });
  var mayor = svg.querySelector('[data-rio="mayor"]');
  if (mayor) mayor.style.animation = 'lifeRioCrece .8s cubic-bezier(.2,.8,.2,1) both, lifeRioRespira 3.4s ease-in-out 1s infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeRioCrece{from{transform:scaleY(0)}to{transform:scaleY(1)}}@keyframes lifeRioRespira{0%,100%{opacity:.85}50%{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/rosa-nightingale.js ----
// Rosa de Nightingale: los pétalos se abren en orden del ciclo y el
// pétalo máximo queda con un halo. El halo late en opacidad, nunca
// con escala.
(function () {
  function easeOutCubic(p) { return 1 - Math.pow(1 - p, 3); }
  function petalo(cx, cy, a0, a1, r) {
    if (r <= 1) return '';
    function pt(a) { var rad = a * Math.PI / 180; return (cx + r * Math.cos(rad)).toFixed(1) + ' ' + (cy + r * Math.sin(rad)).toFixed(1); }
    return 'M' + cx + ' ' + cy + ' L' + pt(a0) + ' A' + r + ' ' + r + ' 0 0 1 ' + pt(a1) + ' Z';
  }
  var anims = [];
  (function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeRosaHalo{0%,100%{opacity:.25}50%{opacity:.6}}'; document.head.appendChild(s); })();
  LifeFX.efecto('rosa-nightingale', { titulo: 'Rosa de Nightingale', para: ['rosa'], costo: 'bajo', descripcion: 'Los pétalos se abren en orden del ciclo y el pétalo máximo queda con un halo.', aplicar: function (c) {
    var svg = c.svg;
    if (svg.__fxRosa) return; svg.__fxRosa = 1;
    if (c.FX.reducido) return;
    var ctr = c.u.center(c.marks, svg), cx = ctr[0], cy = ctr[1], petalos = [];
    [].forEach.call(svg.querySelectorAll('path[data-rosa="petalo"]'), function (el, i) {
      var a0 = +el.getAttribute('data-a0'), a1 = +el.getAttribute('data-a1'), r = +el.getAttribute('data-r');
      petalos.push({ el: el, a0: a0, a1: a1, r: r, delay: i * 0.06, dur: 0.5, dFinal: el.getAttribute('d') });
      el.setAttribute('d', '');
    });
    if (!petalos.length) return;
    anims.push({ svg: svg, u: c.u, petalos: petalos, halo: svg.querySelector('[data-rosa="halo"]'), cx: cx, cy: cy, t: 0 });
  } });
  function final(a) {
    a.petalos.forEach(function (p) { p.el.setAttribute('d', p.dFinal); });
    if (a.halo) { a.halo.setAttribute('opacity', 1); a.halo.style.animation = 'lifeRosaHalo 2s ease-in-out infinite'; }
  }
  LifeFX.tick(function (dt) {
    for (var i = anims.length - 1; i >= 0; i--) {
      var a = anims[i];
      if (!a.svg.isConnected) { anims.splice(i, 1); continue; }
      if (!a.u.vis(a.svg)) continue;
      a.t += dt;
      var todo = false;
      a.petalos.forEach(function (p) {
        var q = Math.max(0, Math.min(1, (a.t - p.delay) / p.dur));
        p.el.setAttribute('d', petalo(a.cx, a.cy, p.a0, p.a1, p.r * easeOutCubic(q)));
        if (q < 1) todo = true;
      });
      if (!todo) { final(a); anims.splice(i, 1); }
    }
  });
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    var alReducir = function () { if (!mq.matches) return; anims.forEach(function (a) { final(a); }); anims.length = 0; };
    if (mq.addEventListener) mq.addEventListener('change', alReducir); else if (mq.addListener) mq.addListener(alReducir);
  }
})();

// ---- efectos/rosa-vientos.js ----
// Rosa de los vientos: los pétalos se abren desde el norte en sentido
// horario, capa por capa, y la dirección dominante lleva un marcador
// que late en opacidad.
(function () {
  function easeOutCubic(p) { return 1 - Math.pow(1 - p, 3); }
  function sector(cx, cy, r0, r1, a0, a1) {
    if (a1 - a0 <= 0.001 || r1 - r0 <= 0.5) return '';
    var la = (a1 - a0) > Math.PI ? 1 : 0;
    function p(r, a) { return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1); }
    return 'M' + p(r1, a0) + ' A' + r1 + ',' + r1 + ' 0 ' + la + ' 1 ' + p(r1, a1) + ' L' + p(r0, a1) + ' A' + r0 + ',' + r0 + ' 0 ' + la + ' 0 ' + p(r0, a0) + ' Z';
  }
  var anims = [];
  (function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeRosaMarcador{0%,100%{opacity:.55}50%{opacity:1}}'; document.head.appendChild(s); })();
  LifeFX.efecto('rosa-vientos', { titulo: 'Rosa de los vientos', para: ['rosa-vientos'], costo: 'bajo', descripcion: 'Los pétalos se abren desde el norte en sentido horario, capa por capa, y la dirección dominante lleva un marcador que late.', aplicar: function (c) {
    var svg = c.svg;
    if (svg.__fxRosaVientos) return; svg.__fxRosaVientos = 1;
    if (c.FX.reducido) return;
    var ctr = c.u.center(c.marks, svg), cx = ctr[0], cy = ctr[1], segs = [];
    [].forEach.call(svg.querySelectorAll('path[data-rosa="segmento"]'), function (el) {
      var a0 = +el.getAttribute('data-a0') * Math.PI / 180, a1 = +el.getAttribute('data-a1') * Math.PI / 180;
      segs.push({ el: el, cx: cx, cy: cy, r0: +el.getAttribute('data-r0'), r1: +el.getAttribute('data-r1'), a0: a0, a1: a1, delay: (+el.getAttribute('data-dir')) * 0.05 + (+el.getAttribute('data-capa')) * 0.18, dur: 0.45, dFinal: el.getAttribute('d') });
      el.setAttribute('d', '');
      el.setAttribute('opacity', 0);
    });
    if (!segs.length) return;
    anims.push({ svg: svg, u: c.u, segs: segs, marcador: svg.querySelector('[data-rosa="marcador"]'), t: 0 });
  } });
  function final(a) {
    a.segs.forEach(function (s) { s.el.setAttribute('d', s.dFinal); s.el.setAttribute('opacity', 1); });
    if (a.marcador) a.marcador.style.animation = 'lifeRosaMarcador 1.8s ease-in-out infinite';
  }
  LifeFX.tick(function (dt) {
    for (var i = anims.length - 1; i >= 0; i--) {
      var a = anims[i];
      if (!a.svg.isConnected) { anims.splice(i, 1); continue; }
      if (!a.u.vis(a.svg)) continue;
      a.t += dt;
      var todo = false;
      a.segs.forEach(function (s) {
        var q = Math.max(0, Math.min(1, (a.t - s.delay) / s.dur));
        var r1 = s.r0 + (s.r1 - s.r0) * easeOutCubic(q);
        s.el.setAttribute('d', sector(s.cx, s.cy, s.r0, r1, s.a0, s.a1));
        s.el.setAttribute('opacity', q > 0 ? 1 : 0);
        if (q < 1) todo = true;
      });
      if (!todo) { final(a); anims.splice(i, 1); }
    }
  });
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    var alReducir = function () { if (!mq.matches) return; anims.forEach(function (a) { final(a); }); anims.length = 0; };
    if (mq.addEventListener) mq.addEventListener('change', alReducir); else if (mq.addListener) mq.addListener(alReducir);
  }
})();

// ---- efectos/ruta-mundial.js ----
// NUEVO · Mapa de rutas mundial: la ruta se dibuja punto por punto con un
// viajero y su estela; cada parada se ilumina al llegar. El DRAW marca la
// ruta con data-mapa="ruta" y cada parada con data-mapa="parada" (data-i).
// Con movimiento reducido queda el estado final (ruta completa, paradas
// visibles, viajero al final).
(function () {
  var rutas = [];
  LifeFX.efecto('ruta-mundial', { titulo: 'Ruta viajera', para: ['ruta-mundial'], costo: 'medio', descripcion: 'La ruta se dibuja punto por punto con un viajero y su estela; cada parada se ilumina al llegar.', aplicar: function (c) {
    var svg = c.svg, u = c.u;
    if (svg.__fxRutaMundial) return; svg.__fxRutaMundial = 1;
    var ruta = svg.querySelector('[data-mapa="ruta"]');
    if (!ruta) return;
    var paradas = [].slice.call(svg.querySelectorAll('[data-mapa="parada"]'));
    var LEN = 2000;
    try { LEN = ruta.getTotalLength(); } catch (e) { LEN = 2000; }
    var capa = u.layer(svg);
    var viajero = u.mk('circle', { r: 6, fill: '#14b8d4', stroke: '#fff', 'stroke-width': 2, opacity: 0 });
    capa.appendChild(viajero);
    var estela = [];
    for (var k = 0; k < 4; k++) { var e = u.mk('circle', { r: 5 - k * 0.8, fill: '#14b8d4', opacity: 0 }); capa.appendChild(e); estela.push(e); }
    if (c.FX.reducido) {
      ruta.style.strokeDasharray = 'none';
      paradas.forEach(function (g) { g.style.opacity = 1; });
      var fin;
      try { fin = ruta.getPointAtLength(LEN); } catch (e2) { fin = { x: 0, y: 0 }; }
      viajero.setAttribute('cx', fin.x); viajero.setAttribute('cy', fin.y); viajero.setAttribute('opacity', 1);
      return;
    }
    ruta.style.strokeDasharray = LEN;
    ruta.style.strokeDashoffset = LEN;
    rutas.push({ svg: svg, ruta: ruta, paradas: paradas, viajero: viajero, estela: estela, LEN: LEN, t: 0 });
  } });
  LifeFX.tick(function (dt) {
    for (var i = rutas.length - 1; i >= 0; i--) {
      var r = rutas[i];
      if (!r.ruta.isConnected) { rutas.splice(i, 1); continue; }
      r.t += dt / 5.2;
      if (r.t > 1.25) r.t = 0; // pausa breve al final y repite
      var t = Math.min(1, r.t);
      r.ruta.style.strokeDashoffset = r.LEN * (1 - t);
      var pt;
      try { pt = r.ruta.getPointAtLength(t * r.LEN); } catch (e) { pt = { x: 0, y: 0 }; }
      r.viajero.setAttribute('cx', pt.x.toFixed(1));
      r.viajero.setAttribute('cy', pt.y.toFixed(1));
      r.viajero.setAttribute('opacity', t > 0 ? 1 : 0);
      r.estela.forEach(function (el, k) {
        var tt = Math.max(0, t - (k + 1) * 0.012), p2;
        try { p2 = r.ruta.getPointAtLength(tt * r.LEN); } catch (e2) { p2 = pt; }
        el.setAttribute('cx', p2.x.toFixed(1));
        el.setAttribute('cy', p2.y.toFixed(1));
        el.setAttribute('opacity', (0.5 * (1 - (k + 1) / 5) * (tt > 0 ? 1 : 0)).toFixed(2));
      });
      r.paradas.forEach(function (g, k) {
        g.style.opacity = t >= (k + 1) / (r.paradas.length + 1) * 1.15 - 0.12 ? 1 : 0.35;
      });
    }
  });
})();

// ---- efectos/satelites.js ----
// Pequeños satélites orbitan alrededor de cada burbuja; número ∝ tamaño.
// Cada satélite deja una estela corta de 2 puntos menguantes.
(function () {
  var sats = [];
  LifeFX.efecto('satelites', { titulo: 'Satélites', para: ['burbujas'], costo: 'bajo', descripcion: 'Puntos que orbitan alrededor de cada burbuja con una estela corta; las grandes tienen más.', aplicar: function (c) {
    var u = c.u; c.marks.forEach(function (m, i) {
      var n = Math.max(1, Math.round(c.shares[i] * 12)), cx = u.num(m, 'cx'), cy = u.num(m, 'cy'), r = u.num(m, 'r'), M = u.toLocal(m, c.svg); var p = M ? new DOMPoint(cx, cy).matrixTransform(M) : { x: cx, y: cy };
      for (var k = 0; k < n; k++) { var d = u.mk('circle', { r: 2.2, fill: m.getAttribute('fill') || '#2a78d6' }); u.layer(c.svg).appendChild(d); var estela = []; for (var j = 0; j < 2; j++) { var e = u.mk('circle', { r: (1.4 - j * 0.4).toFixed(1), fill: m.getAttribute('fill') || '#2a78d6', opacity: 0 }); u.layer(c.svg).appendChild(e); estela.push(e); } sats.push({ svg: c.svg, m: m, d: d, estela: estela, x: p.x, y: p.y, R: r + 6, a: k / n * 6.283, w: 1.2 + Math.random(), u: u }); }
    });
  } });
  LifeFX.tick(function (dt) {
    for (var i = sats.length - 1; i >= 0; i--) { var s = sats[i]; if (!s.d.isConnected || !s.m.isConnected) { sats.splice(i, 1); continue; } s.a += s.w * dt; s.d.setAttribute('cx', (s.x + s.R * Math.cos(s.a)).toFixed(1)); s.d.setAttribute('cy', (s.y + s.R * 0.85 * Math.sin(s.a)).toFixed(1)); s.estela.forEach(function (e, j) { var a2 = s.a - (j + 1) * 0.12; e.setAttribute('cx', (s.x + s.R * Math.cos(a2)).toFixed(1)); e.setAttribute('cy', (s.y + s.R * 0.85 * Math.sin(a2)).toFixed(1)); e.setAttribute('opacity', (0.5 - j * 0.2).toFixed(2)); }); }
  });
})();

// ---- efectos/scatter-regresion.js ----
// NUEVO · Scatter con regresión: los puntos caen con rebote en oleada (de
// izquierda a derecha) y la línea de regresión se dibuja sola encima.
// Tipo 'dispersion': el DRAW de la galería marca los puntos con class 'hit'.
// La regresión es mínimos cuadrados sobre los puntos dibujados (sus cx/cy),
// así que la línea sale de lo que se ve, no de datos nuevos; se dibuja en la
// capa lifeL del núcleo para no tocar la gráfica.
LifeFX.efecto('scatter-regresion', { titulo: 'Scatter con regresión', para: ['dispersion'], costo: 'bajo', descripcion: 'Los puntos caen con rebote y la línea de regresión se dibuja de izquierda a derecha.', aplicar: function (c) {
  var u = c.u, svg = c.svg;
  if (svg.__fxScatterReg) return; svg.__fxScatterReg = 1;
  var pts = [].slice.call(svg.querySelectorAll('circle.hit'));
  if (pts.length < 3) return;
  pts.sort(function (a, b) { return u.num(a, 'cx') - u.num(b, 'cx'); });
  pts.forEach(function (p, i) {
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
    p.style.animation = 'lifeScatterCae .7s cubic-bezier(.2,.7,.3,1) ' + (i * 0.04).toFixed(2) + 's both';
  });
  var n = pts.length, mx = 0, my = 0;
  pts.forEach(function (p) { mx += u.num(p, 'cx'); my += u.num(p, 'cy'); });
  mx /= n; my /= n;
  var sxy = 0, sxx = 0;
  pts.forEach(function (p) { var dx = u.num(p, 'cx') - mx, dy = u.num(p, 'cy') - my; sxy += dx * dy; sxx += dx * dx; });
  if (!sxx) return;
  var b = sxy / sxx, a0 = my - b * mx;
  var x1 = Math.min.apply(null, pts.map(function (p) { return u.num(p, 'cx'); }));
  var x2 = Math.max.apply(null, pts.map(function (p) { return u.num(p, 'cx'); }));
  var L = Math.hypot(x2 - x1, (a0 + b * x2) - (a0 + b * x1));
  if (!(L > 0)) return;
  var linea = u.mk('line', { x1: x1.toFixed(1), y1: (a0 + b * x1).toFixed(1), x2: x2.toFixed(1), y2: (a0 + b * x2).toFixed(1), stroke: '#12355b', 'stroke-width': 2.5 });
  linea.style.setProperty('--fxlen', L.toFixed(1));
  linea.style.setProperty('stroke-dasharray', L.toFixed(1));
  linea.style.animation = 'lifeScatterTrazo 1.4s ease-out .9s both';
  u.layer(svg).appendChild(linea);
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeScatterCae{0%{transform:translateY(-40px);opacity:0}70%{transform:translateY(3px);opacity:1}85%{transform:translateY(-2px)}100%{transform:translateY(0);opacity:1}}@keyframes lifeScatterTrazo{from{stroke-dashoffset:var(--fxlen,300)}to{stroke-dashoffset:0}}'; document.head.appendChild(s); })();

// ---- efectos/semaforo.js ----
// NUEVO · Semáforo de umbrales: una banda única "En meta / Vigilar / Actuar" que resume el tablero.
// Umbrales OFICIALES (valores de ejemplo): viven como DEFAULTS en
// nucleo-lifefx.js (LifeFX.umbrales); LifeFX.config({ umbrales: {...} }) los cambia por
// KPI (fusión por campo: un parcial conserva el resto del default) y los data-*
// por tarjeta mandan sobre la config. Contrato de configuración:
//   LifeFX.config({ umbrales: { ns: { valor: 90, meta: 90, vigilar: 89.8, actuar: 88, direccion: 'mayor', formato: 'pct', nombre: 'NS' } } })
//   o por KPI en el HTML: <div class="kpi" data-kpi="ns" data-valor="90" data-meta="90" data-vigilar="89.8" data-actuar="88" data-direccion="mayor" data-formato="pct" data-nombre="NS">
// Valores oficiales: NS vigilar 89.8 / actuar 88 (mayor, meta 90); abandono vigilar 5.2 / actuar 6
// (menor, meta 5); TMO vigilar 550 s = 9:10 / actuar 580 s = 9:40 (menor, meta 540 s = 9:00);
// NPS vigilar 25 / actuar 10 (mayor, meta 30). Revisión de dirección 2026-11-24: ninguna
// corrección — en NS/NPS lo malo es bajar (vigilar > actuar) y en abandono/TMO lo malo es
// subir (vigilar < actuar); TMO 550/580 s está por encima del actual 540 s = 9:00, con sentido.
// Reglas de estado (vigilar = frontera verde/ámbar, actuar = frontera ámbar/rojo; meta = objetivo, solo para el texto de distancia):
//   direccion 'mayor': valor >= vigilar → En meta; valor >= actuar → Vigilar; si no → Actuar.
//   direccion 'menor': valor <= vigilar → En meta; valor <= actuar → Vigilar; si no → Actuar.
//   (Para NS: meta 90, vigilar 89.8, actuar 88 → 90 es En meta. Para abandono: meta 5, vigilar 5.2, actuar 6 → 4.5 es En meta. Para TMO: meta 540 s, vigilar 550, actuar 580 → 540 s es En meta. Para NPS: meta 30, vigilar 25, actuar 10 → 30 es En meta.)
// La banda muestra SOLO el peor estado y el KPI culpable con su distancia a la meta. Solo el número culpable va en rojo
// y late (reutiliza LifeFX.alarma de alarma-numero); nada más pulsa. No cachea reduced-motion: lo consulta en cada evaluación.
LifeFX.umbrales = LifeFX.umbrales || {};
(function () {
  // Fusión por campo (igual que nucleo-lifefx.js): un config parcial conserva el resto
  // del default oficial. Sin esto, reemplazar el objeto entero perdería los
  // campos no mencionados (p. ej. config({ umbrales: { ns: { valor: 91 } } })
  // borraría vigilar/actuar/direccion del default).
  var _cfg = LifeFX.config;
  LifeFX.config = function (o) {
    if (o && o.umbrales) { for (var k in o.umbrales) LifeFX.umbrales[k] = Object.assign({}, LifeFX.umbrales[k] || {}, o.umbrales[k]); }
    return _cfg(o);
  };
})();
LifeFX.reducidoAhora = function () {
  return !!((window.LifeFX && LifeFX.reducido) || document.body.classList.contains('noanim') ||
    (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches));
};
// Formato español de cifras (decisión 5): miles con punto, decimal con coma.
// (toLocaleString('es-MX') formatea anglosajón — "87.5", "12,345" — así que no se usa.)
function fmtES(n, dec) {
  var neg = n < 0, a = Math.abs(n), f = a.toFixed(dec == null ? 1 : dec), p = f.split('.');
  var ent = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg ? '-' : '') + ent + (p[1] ? ',' + p[1] : '');
}
function fmtES01(n) { var r = Math.round(n * 10) / 10; return fmtES(r, (r % 1 === 0) ? 0 : 1); } // 0-1 decimales: 90 → "90", 87,5 → "87,5", 99,96 → "100" (como el toLocaleString anterior)
// parseES: entiende "87,5" (= 87.5) y "12.345" (= 12345) y, por compatibilidad, el
// anglosajón heredado "87.5" / "12,345.6" (último separador = decimal; con un solo punto,
// 3 dígitos tras él = miles, 1-2 = decimal; la coma sola siempre es decimal).
function parseES(raw) {
  if (raw == null) return null;
  var s = String(raw).trim(), mm = s.match(/-?[\d.,]*\d/);
  if (!mm) return null; s = mm[0];
  var neg = s.charAt(0) === '-'; if (neg || s.charAt(0) === '+') s = s.slice(1);
  var ld = s.lastIndexOf('.'), lc = s.lastIndexOf(','), decSep = null, dec = 0, ent;
  if (ld >= 0 && lc >= 0) decSep = ld > lc ? '.' : ',';
  else if (lc >= 0) decSep = ',';
  else if (ld >= 0) { var tras = s.length - ld - 1; if (!(s.split('.').length > 2 || (tras === 3 && s.slice(0, ld) !== '0'))) decSep = '.'; }
  if (decSep) { var pp = s.split(decSep); dec = (pp[1] || '').length; ent = pp[0].replace(/[.,]/g, '') + '.' + (pp[1] || ''); }
  else ent = s.replace(/[.,]/g, '');
  var val = parseFloat((neg ? '-' : '') + ent);
  if (!isFinite(val)) return null;
  return { val: val, dec: dec };
}
// numES: número tal cual; texto ("87,5", "12.345", "87.5") parseado en español.
function numES(x) { if (typeof x === 'number') return x; if (x == null) return NaN; var p = parseES(x); return p ? p.val : NaN; }
function semFmt(v, formato) {
  if (formato === 'mmss') { var s = Math.round(v); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  if (formato === 'pct') return fmtES01(v) + ' %';
  return fmtES01(v);
}
function semDist(v, formato) {
  if (formato === 'mmss') return Math.round(v) + ' s';
  if (formato === 'pct') return fmtES(v, 1) + ' pts';
  return fmtES01(v);
}
LifeFX.evaluarKpi = function (cfg) {
  var v = numES(cfg.valor), meta = numES(cfg.meta), vig = numES(cfg.vigilar), act = numES(cfg.actuar);
  if (!isFinite(v) || !isFinite(meta) || !isFinite(vig) || !isFinite(act)) return null;
  var mayor = (cfg.direccion || 'mayor') !== 'menor';
  var estado = mayor ? (v >= vig ? 'meta' : (v >= act ? 'vigilar' : 'actuar')) : (v <= vig ? 'meta' : (v <= act ? 'vigilar' : 'actuar'));
  var dist = mayor ? meta - v : v - meta;
  return { estado: estado, distancia: dist, nombre: cfg.nombre || cfg.kpi || 'KPI', valor: v, meta: meta, formato: cfg.formato || 'pct' };
};
LifeFX.leerKpi = function (el) {
  var d = el.dataset || {}, cfg = LifeFX.umbrales[d.kpi] || {};
  function pick(k) { return d[k] != null && d[k] !== '' ? d[k] : cfg[k]; }
  var valor = pick('valor');
  if (valor == null) { var m = (el.textContent || '').match(/-?\d(?:[\d.,]*\d)?/); valor = m ? (parseES(m[0]) || {}).val : null; }
  return { kpi: d.kpi || '', nombre: pick('nombre') || d.kpi || '', valor: valor, meta: pick('meta'), vigilar: pick('vigilar'), actuar: pick('actuar'), direccion: pick('direccion') || 'mayor', formato: pick('formato') || 'pct' };
};
LifeFX.semaforo = function (root) {
  if (!root) return null;
  var cont = root.hasAttribute && root.hasAttribute('data-semaforo') ? root : (root.querySelector ? root.querySelector('[data-semaforo]') : null);
  if (!cont) return null;
  var kpis = [].slice.call(cont.querySelectorAll('.kpi[data-valor], .kpi[data-kpi]'));
  if (!kpis.length) kpis = [].slice.call(cont.querySelectorAll('.kpi'));
  var sev = { meta: 0, vigilar: 1, actuar: 2 }, peor = null, peorEl = null;
  var res = kpis.map(function (el) { var r = LifeFX.evaluarKpi(LifeFX.leerKpi(el)); return r ? { r: r, el: el } : null; }).filter(Boolean);
  res.forEach(function (x) { if (!peor || sev[x.r.estado] > sev[peor.r.estado] || (sev[x.r.estado] === sev[peor.r.estado] && Math.abs(x.r.distancia) > Math.abs(peor.r.distancia))) { peor = x; peorEl = x.el; } });
  // Limpia el culpable anterior: solo UN número late a la vez.
  if (cont.__fxCulpable && cont.__fxCulpable !== peorEl) {
    var prev = cont.__fxCulpable.querySelector('.v') || cont.__fxCulpable;
    prev.classList.remove('lifeAlarma', 'lifeSemaforoRojo'); prev.removeAttribute('data-rojo'); delete prev.__fxAlarma;
  }
  var banda = cont.querySelector(':scope > .lifeBanda');
  if (!banda) { banda = document.createElement('div'); banda.className = 'lifeBanda'; banda.setAttribute('role', 'status'); cont.insertBefore(banda, cont.firstChild); }
  var estado = peor ? peor.r.estado : 'meta';
  // En meta, "el más justo" es el KPI con MENOR distancia a su meta (el más ajustado),
  // no el de mayor distancia: ese es el más seguro, no el más justo.
  var justo = peor;
  if (estado === 'meta') { res.forEach(function (x) { if (Math.abs(x.r.distancia) < Math.abs(justo.r.distancia)) justo = x; }); }
  banda.className = 'lifeBanda lifeBanda--' + estado;
  var etiqueta = estado === 'meta' ? 'En meta' : estado === 'vigilar' ? 'Vigilar' : 'Actuar';
  banda.innerHTML = '';
  var dot = document.createElement('span'); dot.className = 'lifeBandaDot'; dot.setAttribute('aria-hidden', 'true'); banda.appendChild(dot);
  var txt = document.createElement('span');
  if (peor && estado !== 'meta') txt.textContent = etiqueta + ' — ' + peor.r.nombre + ' ' + semFmt(peor.r.valor, peor.r.formato) + ', a ' + semDist(Math.abs(peor.r.distancia), peor.r.formato) + ' de la meta ' + semFmt(peor.r.meta, peor.r.formato);
  else if (justo) txt.textContent = 'En meta — ' + res.length + (res.length === 1 ? ' KPI en meta' : ' KPI en meta') + ' · el más justo: ' + justo.r.nombre + ' ' + semFmt(justo.r.valor, justo.r.formato);
  else txt.textContent = 'En meta';
  banda.appendChild(txt);
  // Solo el número culpable en rojo y latiendo (reutiliza alarma-numero).
  if (peorEl && estado !== 'meta') {
    var num = peorEl.querySelector('.v') || peorEl;
    num.classList.add('lifeSemaforoRojo'); num.setAttribute('data-rojo', '1');
    cont.__fxCulpable = peorEl;
    if (!LifeFX.reducidoAhora() && LifeFX.alarma) { delete num.__fxAlarma; LifeFX.alarma(num); }
  } else cont.__fxCulpable = null;
  return estado;
};
LifeFX.efecto('semaforo', { titulo: 'Semáforo de umbrales', para: ['cifras'], costo: 'muy bajo', descripcion: 'Banda única En meta / Vigilar / Actuar con el KPI culpable y su distancia a la meta; solo el número culpable late en rojo.', aplicar: function (c) {
  var root = (c && c.svg && c.svg.closest) ? (c.svg.closest('.panel') || document) : document;
  [].forEach.call(root.querySelectorAll('[data-semaforo]'), function (el) { LifeFX.semaforo(el); });
} });
(function () { var s = document.createElement('style'); s.textContent =
  '.lifeBanda{display:flex;gap:8px;align-items:center;border-radius:10px;padding:10px 12px;font-weight:600;font-size:13px;border:1px solid;margin-bottom:10px}' +
  '.lifeBandaDot{flex:none;width:10px;height:10px;border-radius:50%;background:currentColor}' +
  '.lifeBanda--meta{background:#e7f6ee;border-color:#1baf7a;color:#0f6b4a}' +
  '.lifeBanda--vigilar{background:#fff4d6;border-color:#eda100;color:#7a5200}' +
  '.lifeBanda--actuar{background:#fdecea;border-color:#e34948;color:#a02c2c}' +
  '.lifeSemaforoRojo{color:#e34948!important}' +
  'body.noanim .lifeBanda,body.noanim .lifeAlarma{animation:none!important}';
  document.head.appendChild(s); })();

// ---- efectos/semicirculo-bandas.js ----
// Semicírculo con bandas: la aguja barre hasta el valor y el arco se
// dibuja con ella; si el valor cae en banda roja, el arco parpadea suave.
// La muestra es el DRAW 'medidor' de la galería (velocímetro de 180°
// con aguja). Distinto de aguja-medidor: aquí no hay sobreimpulso ni
// bucle, es una entrada única con parpadeo condicional en rojo.
(function () {
  function easeOutCubic(p) { return 1 - Math.pow(1 - p, 3); }
  function sector(cx, cy, r0, r1, a0, a1) {
    if (a1 - a0 <= 0.001 || r1 <= 0) return '';
    var la = (a1 - a0) > Math.PI ? 1 : 0;
    function p(r, a) { return (cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1); }
    if (r0 <= 0.5) return 'M' + cx + ',' + cy + ' L' + p(r1, a0) + ' A' + r1 + ',' + r1 + ' 0 ' + la + ' 1 ' + p(r1, a1) + ' Z';
    return 'M' + p(r1, a0) + ' A' + r1 + ',' + r1 + ' 0 ' + la + ' 1 ' + p(r1, a1) + ' L' + p(r0, a1) + ' A' + r0 + ',' + r0 + ' 0 ' + la + ' 0 ' + p(r0, a0) + ' Z';
  }
  function parseSector(d) {
    var m = /M([\d.e-]+),([\d.e-]+) A([\d.e-]+),[\d.e-]+ 0 \d 1 ([\d.e-]+),([\d.e-]+) L([\d.e-]+),([\d.e-]+) A([\d.e-]+),/.exec(d || '');
    if (!m) return null;
    return { x0: +m[1], y0: +m[2], r1: +m[3], x1: +m[4], y1: +m[5], r0: +m[8] };
  }
  var anims = [];
  (function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeBandaAlerta{0%,100%{opacity:1}50%{opacity:.45}}'; document.head.appendChild(s); })();
  LifeFX.efecto('semicirculo-bandas', { titulo: 'Semicírculo con bandas', para: ['medidor'], costo: 'bajo', descripcion: 'La aguja barre hasta el valor y el arco se dibuja con ella; si el valor cae en banda roja, el arco parpadea suave.', aplicar: function (c) {
    var u = c.u, svg = c.svg;
    if (svg.__fxSemicirculo) return; svg.__fxSemicirculo = 1;
    if (c.FX.reducido) return;
    var aguja = null, arco = null;
    c.marks.forEach(function (m) { if (m.hasAttribute('data-fx-aguja')) aguja = m; else if (m.tagName === 'path' && /A/.test(m.getAttribute('d') || '')) arco = m; });
    if (!aguja || !arco) return;
    var pts = [], piv = null, tip = null;
    // El polígono del DRAW 'medidor' lista primero el vértice del centro
    // (la aguja es un triángulo con el ápice en el pivote) y luego las dos
    // esquinas de la base lejana: la punta es el punto medio de la base.
    if (aguja.tagName === 'polygon') {
      (aguja.getAttribute('points') || '').trim().split(/\s+/).forEach(function (s) { var q = s.split(','); if (q.length === 2) pts.push([+q[0], +q[1]]); });
      if (pts.length >= 3) { piv = pts[0]; tip = [(pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2]; }
    } else if (aguja.tagName === 'line') { piv = [+aguja.getAttribute('x1'), +aguja.getAttribute('y1')]; tip = [+aguja.getAttribute('x2'), +aguja.getAttribute('y2')]; }
    if (!piv || !tip) return;
    var p = parseSector(arco.getAttribute('d')); if (!p) return;
    var cx = piv[0], cy = piv[1];
    var a0 = Math.atan2(p.y0 - cy, p.x0 - cx), a1 = Math.atan2(p.y1 - cy, p.x1 - cx);
    if (a1 <= a0) a1 += Math.PI * 2;
    var frac = Math.max(0, Math.min(1, (a1 - a0) / Math.PI));
    var aD = Math.atan2(-(tip[1] - piv[1]), tip[0] - piv[0]);
    var aT = Math.PI * (1 - frac);
    var dFinal = arco.getAttribute('d');
    arco.setAttribute('d', '');
    aguja.setAttribute('transform', 'rotate(' + ((aD - Math.PI) * 180 / Math.PI).toFixed(2) + ' ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ')');
    var num = null, total = 0;
    [].forEach.call(svg.querySelectorAll('text'), function (t) {
      var fs = parseFloat(t.getAttribute('font-size') || '0'), m2 = /^(\d+(?:[.,]\d+)?)\s*%?$/.exec((t.textContent || '').trim());
      if (fs >= 18 && m2 && !num) { num = t; total = parseFloat(m2[1].replace(',', '.')); }
    });
    if (num) num.textContent = '0 %';
    anims.push({ svg: svg, u: u, aguja: aguja, arco: arco, cx: cx, cy: cy, r0: p.r0, r1: p.r1, a0: a0, a1: a1, aD: aD, aT: aT, frac: frac, dFinal: dFinal, num: num, total: total, alerta: frac < 0.6, t: 0 });
  } });
  function final(a) {
    a.arco.setAttribute('d', a.dFinal);
    a.aguja.setAttribute('transform', 'rotate(' + ((a.aD - a.aT) * 180 / Math.PI).toFixed(2) + ' ' + a.cx.toFixed(1) + ' ' + a.cy.toFixed(1) + ')');
    if (a.num) a.num.textContent = (a.total % 1 ? a.total.toFixed(1).replace('.', ',') : String(a.total)) + ' %';
    if (a.alerta) a.arco.style.animation = 'lifeBandaAlerta 1.2s ease-in-out infinite';
  }
  LifeFX.tick(function (dt) {
    for (var i = anims.length - 1; i >= 0; i--) {
      var a = anims[i];
      if (!a.svg.isConnected) { anims.splice(i, 1); continue; }
      if (!a.u.vis(a.svg)) continue;
      a.t += dt;
      var q = Math.min(1, a.t / 1.1), e = easeOutCubic(q);
      var ang = Math.PI + (a.aT - Math.PI) * e;
      a.aguja.setAttribute('transform', 'rotate(' + ((a.aD - ang) * 180 / Math.PI).toFixed(2) + ' ' + a.cx.toFixed(1) + ' ' + a.cy.toFixed(1) + ')');
      a.arco.setAttribute('d', sector(a.cx, a.cy, a.r0, a.r1, a.a0, a.a0 + (a.a1 - a.a0) * e));
      if (a.num) a.num.textContent = Math.round(a.total * e) + ' %';
      if (q >= 1) { final(a); anims.splice(i, 1); }
    }
  });
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    var alReducir = function () { if (!mq.matches) return; anims.forEach(function (a) { final(a); }); anims.length = 0; };
    if (mq.addEventListener) mq.addEventListener('change', alReducir); else if (mq.addListener) mq.addListener(alReducir);
  }
})();

// ---- efectos/serpiente-linea.js ----
// Serpiente que ondula por la línea: un segmento resaltado viaja por la serie
// deformado por una onda sinusoidal perpendicular a la línea. La amplitud de la
// ondulación es proporcional al valor local (donde el valor es mayor, la serpiente
// se retuerce más; donde es menor, casi sigue la línea recta). La línea se muestrea
// una sola vez al aplicar (nunca getPointAtLength por cuadro) para no lastrar fps.
(function () {
  var snakes = [];
  LifeFX.efecto('serpiente-linea', { titulo: 'Serpiente de la línea', para: ['lineas'], costo: 'bajo', descripcion: 'Una onda serpenteante recorre la línea; su ondulación es mayor donde el valor es más alto.', aplicar: function (c) {
    var u = c.u;
    c.marks.forEach(function (p) {
      var L = 0; try { L = p.getTotalLength(); } catch (e) { return; }
      if (L < 60) return;
      var col = p.getAttribute('stroke') || '#2a78d6';
      var w = (+p.getAttribute('stroke-width') || 2) + 1.4;
      var path = u.mk('path', { d: '', fill: 'none', stroke: '#ffffff', 'stroke-width': w, 'stroke-linecap': 'round', opacity: 0.9 });
      u.layer(c.svg).appendChild(path);
      var head = u.mk('circle', { r: 3.4, fill: '#ffffff', stroke: col, 'stroke-width': 1.5, opacity: 0.95 });
      u.layer(c.svg).appendChild(head);
      var N = 120, xs = [], ys = [], nxs = [], nys = [], vs = [], yMin = 1e9, yMax = -1e9, i, pt;
      for (i = 0; i <= N; i++) { pt = p.getPointAtLength(L * i / N); xs.push(pt.x); ys.push(pt.y); if (pt.y < yMin) yMin = pt.y; if (pt.y > yMax) yMax = pt.y; }
      var span = Math.max(1, yMax - yMin);
      for (i = 0; i <= N; i++) {
        var a = p.getPointAtLength(L * i / N), b = p.getPointAtLength(Math.min(L, L * i / N + 1.5));
        var dx = b.x - a.x, dy = b.y - a.y, nl = Math.sqrt(dx * dx + dy * dy) || 1;
        nxs.push(-dy / nl); nys.push(dx / nl); vs.push(Math.max(0, Math.min(1, (yMax - ys[i]) / span)));
      }
      snakes.push({ svg: c.svg, p: p, L: L, N: N, xs: xs, ys: ys, nxs: nxs, nys: nys, vs: vs, path: path, head: head, t: -Math.random() * 0.5, d: 3.4 });
    });
  } });
  LifeFX.tick(function (dt) {
    for (var i = snakes.length - 1; i >= 0; i--) {
      var q = snakes[i];
      if (!q.p.isConnected || !q.path.isConnected) { snakes.splice(i, 1); continue; }
      if (!LifeFX.u.vis(q.svg)) continue;
      q.t += dt / q.d; if (q.t > 1.35) q.t = -0.35;
      var win = q.L * 0.30, c0 = q.t * q.L - win / 2, s0 = Math.max(0, c0), s1 = Math.min(q.L, c0 + win);
      if (s1 - s0 < 8) { q.path.setAttribute('d', ''); q.head.setAttribute('opacity', 0); continue; }
      var i0 = Math.max(0, Math.floor(s0 / q.L * q.N)), i1 = Math.min(q.N, Math.ceil(s1 / q.L * q.N));
      var step = Math.max(1, Math.floor((i1 - i0) / 30)), d = '', j, k = 0, n = Math.ceil((i1 - i0) / step);
      for (j = i0; j <= i1; j += step, k++) {
        var env = Math.sin(Math.PI * k / n);
        var amp = (1.5 + 8 * q.vs[j]) * env;
        var off = amp * Math.sin((q.L * j / q.N) * 0.11 - q.t * 22);
        var x = q.xs[j] + q.nxs[j] * off, y = q.ys[j] + q.nys[j] * off;
        d += (k ? ' L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
        if (j + step > i1) { q.head.setAttribute('cx', x.toFixed(1)); q.head.setAttribute('cy', y.toFixed(1)); q.head.setAttribute('opacity', 0.95); }
      }
      q.path.setAttribute('d', d);
    }
  });
})();

// ---- efectos/sinaplot.js ----
// Sinaplot: los puntos caen como lluvia y se acomodan dentro del sobre de densidad, que respira.
// Tipo 'sinaplot': el clasificador NO detecta este tipo (lo vería como 'dispersion'),
// así que solo se activa con data-fx explícito: data-fx="sinaplot". El DRAW marca el
// sobre con data-sina="sobre", los puntos con data-sina="punto" y la media con
// data-sina="media".
LifeFX.efecto('sinaplot', { titulo: 'Lluvia en el sobre', para: ['sinaplot'], costo: 'bajo', descripcion: 'Los puntos caen como lluvia y se acomodan dentro del sobre de densidad, que respira; la media aparece al final.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxSina) return; svg.__fxSina = 1;
  [].forEach.call(svg.querySelectorAll('[data-sina="sobre"]'), function (p, i) {
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
    p.style.animation = 'lifeSinaSobre .8s ease-out ' + (i * 0.12).toFixed(2) + 's both, lifeSinaRespira 2.6s ease-in-out 1.2s infinite alternate';
  });
  [].forEach.call(svg.querySelectorAll('[data-sina="punto"]'), function (p, i) {
    p.style.animation = 'lifeSinaPunto 1.1s cubic-bezier(.22,.9,.3,1) ' + Math.min(i * 0.026, 0.65).toFixed(2) + 's both';
  });
  [].forEach.call(svg.querySelectorAll('[data-sina="media"]'), function (p, i) {
    p.style.animation = 'lifeSinaMedia .8s ease-out ' + (0.9 + i * 0.12).toFixed(2) + 's both';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeSinaSobre{from{opacity:0}to{opacity:1}}@keyframes lifeSinaRespira{from{transform:scaleX(1)}to{transform:scaleX(1.045)}}@keyframes lifeSinaPunto{from{opacity:0;transform:translateY(-30px)}to{opacity:1;transform:translateY(0)}}@keyframes lifeSinaMedia{from{opacity:0}to{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/stream-fluye.js ----
// NUEVO · Streamgraph: el río se dibuja de izquierda a derecha, banda a banda, y luego fluye suave.
// Tipo 'streamgraph': el clasificador de nucleo-lifefx.js NO detecta este tipo (lo vería como área apilada),
// así que solo se activa con data-fx explícito: data-fx="streamgraph:stream-fluye".
// El DRAW de la galería marca cada banda con data-stream="banda" y el grupo con data-stream="rio";
// un streamgraph real debe marcarlos igual para que el efecto los encuentre.
LifeFX.efecto('stream-fluye', { titulo: 'Río que fluye', para: ['streamgraph'], costo: 'medio', descripcion: 'El río se dibuja de izquierda a derecha, banda a banda, y luego fluye suave.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxStream) return; svg.__fxStream = 1;
  [].forEach.call(svg.querySelectorAll('[data-stream="banda"]'), function (p, i) {
    p.style.animation = 'lifeStreamFluye 1.4s ease ' + (i * 0.12).toFixed(2) + 's both';
  });
  var rio = svg.querySelector('[data-stream="rio"]');
  if (rio) rio.style.animation = 'lifeStreamSway 6s ease-in-out 1.6s infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeStreamFluye{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:none}}@keyframes lifeStreamSway{0%,100%{transform:translateX(0)}50%{transform:translateX(3px)}}'; document.head.appendChild(s); })();

// ---- efectos/subseries-trazo.js ----
// NUEVO · Subseries estacionales: cada subserie (un mes, 4 años) se traza en secuencia y sus puntos aparecen tras la línea.
// Tipo 'subseries-estacionales': el clasificador de nucleo-lifefx.js NO detecta este tipo (lo vería como líneas),
// así que solo se activa con data-fx explícito: data-fx="subseries-estacionales:subseries-trazo".
// El DRAW de la galería marca cada subserie con data-sub="linea" (data-mes) y cada punto con
// data-sub="punto" (data-mes, data-anio); unas subseries reales deben marcarlas igual.
LifeFX.efecto('subseries-trazo', { titulo: 'Subseries que se trazan', para: ['subseries-estacionales'], costo: 'medio', descripcion: 'Cada subserie (un mes, 4 años) se traza en secuencia y sus puntos aparecen tras la línea.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxSub) return; svg.__fxSub = 1;
  [].forEach.call(svg.querySelectorAll('[data-sub="linea"]'), function (p) {
    var m = +p.getAttribute('data-mes') || 0, L = 0;
    try { L = p.getTotalLength(); } catch (e) { L = 0; }
    if (L > 0) {
      p.style.setProperty('--fxlen', L.toFixed(1));
      p.style.setProperty('stroke-dasharray', L.toFixed(1)); // en estilo, no en atributo: así no la toma lifeAnts
      p.style.animation = 'lifeSubTrazo .8s ease ' + (m * 0.13).toFixed(2) + 's both';
    }
  });
  [].forEach.call(svg.querySelectorAll('[data-sub="punto"]'), function (pt) {
    var m = +pt.getAttribute('data-mes') || 0, a = +pt.getAttribute('data-anio') || 0;
    pt.style.animation = 'lifeSubEntra .3s ease ' + (m * 0.13 + a * 0.06 + 0.3).toFixed(2) + 's both';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeSubTrazo{from{stroke-dashoffset:var(--fxlen,300)}to{stroke-dashoffset:0}}@keyframes lifeSubEntra{from{opacity:0}to{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/sunburst.js ----
// NUEVO · Sunburst: cada anillo gira unos grados y vuelve; el segmento mayor se ilumina al pasar por arriba.
// Tipo 'sunburst': el clasificador de nucleo-lifefx.js NO detecta este tipo (lo vería como radial),
// así que solo se activa con data-fx explícito: data-fx="sunburst:giro-sunburst".
// El DRAW de la galería agrupa cada anillo en un <g data-sun="anillo1|anillo2"> (el giro usa el
// centro del anillo como eje) y marca el segmento mayor con data-sun="mayor". El destello del
// segmento mayor va sincronizado con el giro (brilla al llegar al máximo giro, aproximación
// de "al pasar por arriba": el anillo gira pocos grados y vuelve, no da la vuelta completa).
LifeFX.efecto('giro-sunburst', { titulo: 'Giro de sunburst', para: ['sunburst'], costo: 'bajo', descripcion: 'Cada anillo gira unos grados y vuelve; el segmento mayor se ilumina al pasar por arriba.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxSun) return; svg.__fxSun = 1;
  [['anillo1', 'lifeSunGiro1'], ['anillo2', 'lifeSunGiro2']].forEach(function (cfg) {
    var g = svg.querySelector('[data-sun="' + cfg[0] + '"]');
    if (!g) return;
    g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center';
    g.style.animation = cfg[1] + ' 6s ease-in-out infinite';
  });
  var mayor = svg.querySelector('[data-sun="mayor"]');
  if (mayor) mayor.style.animation = 'lifeSunMayor 6s ease-in-out infinite';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeSunGiro1{0%,100%{transform:rotate(0deg)}50%{transform:rotate(5deg)}}@keyframes lifeSunGiro2{0%,100%{transform:rotate(0deg)}50%{transform:rotate(-4deg)}}@keyframes lifeSunMayor{0%,35%,100%{filter:brightness(1)}50%{filter:brightness(1.45) saturate(1.2)}}'; document.head.appendChild(s); })();

// ---- efectos/tarjeta-kpi-sparkline.js ----
// NEGOCIO · Tarjeta KPI con sparkline: el número cuenta hasta su valor; la minigráfica se
// dibuja sola; delta con flecha, en verde o rojo según si la subida es buena (en abandono,
// bajar es bueno).
// Tipo 'kpi-sparkline': el clasificador de nucleo-lifefx.js NO lo detecta, así que solo se
// activa con data-fx explícito: data-fx="kpi-sparkline:tarjeta-kpi-sparkline".
// El DRAW de la galería dibuja la tarjeta en SVG: el valor lleva data-kpi="valor" con
// data-valor (y data-formato="pct1" para un decimal con %; por defecto entero), el delta
// data-kpi="delta" y la minigráfica data-kpi="spark". La página demo muestra la versión
// en tarjetas HTML con los mismos atributos.
LifeFX.efecto('tarjeta-kpi-sparkline', { titulo: 'Tarjeta KPI con sparkline', para: ['kpi-sparkline'], costo: 'bajo', descripcion: 'El número cuenta hasta su valor; la minigráfica se dibuja sola; delta con flecha, en verde o rojo según si la subida es buena (en abandono, bajar es bueno).', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxKpiSpark) return; svg.__fxKpiSpark = 1;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var valor = svg.querySelector('[data-kpi="valor"]');
  if (valor) {
    var v = parseFloat(valor.getAttribute('data-valor')) || 0, fmt = valor.getAttribute('data-formato') || '';
    var texto = function (x) {
      var s = fmt === 'pct1' ? (Math.round(x * 10) / 10).toString().replace('.', ',') + ' %' : String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      return s;
    };
    if (reduce) { valor.textContent = texto(v); }
    else {
      var t0 = null;
      (function paso(ts) {
        if (!t0) t0 = ts;
        var k = Math.min(1, (ts - t0) / 1200), e = 1 - Math.pow(1 - k, 3);
        valor.textContent = texto(v * e);
        if (k < 1) requestAnimationFrame(paso);
      })(performance.now());
    }
  }
  if (reduce) return;
  var spark = svg.querySelector('[data-kpi="spark"]');
  if (spark) {
    var L = 0; try { L = spark.getTotalLength(); } catch (e) { L = 0; }
    if (L > 0) {
      spark.style.setProperty('--fxlen', L.toFixed(1));
      spark.style.strokeDasharray = L.toFixed(1);
      spark.style.animation = 'lifeKpiDibuja 1.4s ease-out forwards';
    }
  }
  var delta = svg.querySelector('[data-kpi="delta"]');
  if (delta) delta.style.animation = 'lifeKpiDelta .5s ease-out .8s both';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeKpiDibuja{to{stroke-dashoffset:0}}@keyframes lifeKpiDelta{from{opacity:0}to{opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/telarana.js ----
// Telaraña: pulsos que salen del centro y recorren los vértices del polígono de datos.
// La velocidad y el número de pulsos son ∝ a la participación del polígono (c.shares);
// el tamaño y el brillo de cada pulso son ∝ al valor del vértice (su distancia al centro).
(function () {
  var redes = [];
  function puntos(m, svg, u) {
    var raw = (m.getAttribute('points') || '').trim().split(/\s+/), pts = [], i, q;
    for (i = 0; i < raw.length; i++) { q = raw[i].split(','); if (q.length === 2) pts.push([+q[0], +q[1]]); }
    var mx = u.toLocal(m, svg);
    if (mx) pts = pts.map(function (p) { var d = new DOMPoint(p[0], p[1]).matrixTransform(mx); return [d.x, d.y]; });
    return pts;
  }
  LifeFX.efecto('telarana', { titulo: 'Telaraña', para: ['radar'], costo: 'bajo', descripcion: 'Pulsos salen del centro y recorren los vértices; el vértice con más valor brilla más y el polígono grande lleva más pulsos.', aplicar: function (c) {
    var u = c.u, layer = u.layer(c.svg);
    c.marks.forEach(function (m, i) {
      var pts = puntos(m, c.svg, u); if (pts.length < 3) return;
      var cx = 0, cy = 0; pts.forEach(function (p) { cx += p[0]; cy += p[1]; }); cx /= pts.length; cy /= pts.length;
      var R = 0; pts.forEach(function (p) { R = Math.max(R, Math.hypot(p[0] - cx, p[1] - cy)); }); if (!R) return;
      var col = m.getAttribute('fill') || '#2a78d6';
      var g = u.mk('g', { opacity: 0.9 }); layer.appendChild(g);
      pts.forEach(function (p) { g.appendChild(u.mk('line', { x1: cx.toFixed(1), y1: cy.toFixed(1), x2: p[0].toFixed(1), y2: p[1].toFixed(1), stroke: col, 'stroke-width': 1, opacity: 0.22 })); });
      // Ruta del pulso: centro → vértices en orden → centro. Valor en cada punto = distancia al centro / R.
      var ruta = [[cx, cy]].concat(pts).concat([[cx, cy]]), segs = [], total = 0, k;
      for (k = 0; k < ruta.length - 1; k++) { var a = ruta[k], b = ruta[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push({ x0: a[0], y0: a[1], x1: b[0], y1: b[1], len: L, f0: Math.hypot(a[0] - cx, a[1] - cy) / R, f1: Math.hypot(b[0] - cx, b[1] - cy) / R, acc: total }); total += L; }
      if (!total) return;
      var n = Math.max(1, Math.round(1 + 2 * c.shares[i])), pulsos = [];
      for (k = 0; k < n; k++) { var d = u.mk('circle', { r: 3, fill: col, stroke: '#fff', 'stroke-width': 1, opacity: 0 }); g.appendChild(d); pulsos.push({ d: d, s: -k * 90 }); }
      redes.push({ m: m, g: g, segs: segs, total: total, pulsos: pulsos, vel: 130 + 260 * c.shares[i] });
    });
  } });
  LifeFX.tick(function (dt) {
    for (var i = redes.length - 1; i >= 0; i--) {
      var r = redes[i];
      if (!r.m.isConnected) { if (r.g.parentNode) r.g.parentNode.removeChild(r.g); redes.splice(i, 1); continue; }
      r.pulsos.forEach(function (p) {
        p.s += dt * r.vel;
        if (p.s < 0) { p.d.setAttribute('opacity', 0); return; }
        var s = p.s % r.total, sg = r.segs[0], j;
        for (j = 0; j < r.segs.length; j++) { if (s >= r.segs[j].acc) sg = r.segs[j]; }
        var t = sg.len ? (s - sg.acc) / sg.len : 0, f = sg.f0 + (sg.f1 - sg.f0) * t;
        p.d.setAttribute('cx', (sg.x0 + (sg.x1 - sg.x0) * t).toFixed(1));
        p.d.setAttribute('cy', (sg.y0 + (sg.y1 - sg.y0) * t).toFixed(1));
        p.d.setAttribute('r', (2 + 4.5 * f).toFixed(1));
        p.d.setAttribute('opacity', (0.35 + 0.6 * f).toFixed(2));
      });
    }
  });
})();

// ---- efectos/termometro-meta.js ----
// NEGOCIO · Termómetro de meta: el mercurio sube con easing; los hitos 25/50/75/100 se
// encienden; al llegar a la meta el bulbo hierve y la cifra destella en verde.
// Tipo 'termometro': el clasificador de nucleo-lifefx.js NO lo detecta, así que solo se
// activa con data-fx explícito: data-fx="termometro:termometro-meta".
// El DRAW de la galería marca el mercurio con data-termometro="mercurio", el bulbo con
// data-termometro="bulbo", cada hito con data-termometro="hito" y la cifra con
// data-termometro="cifra"; el svg lleva data-valor y data-meta (ejemplo: 92 de 100).
LifeFX.efecto('termometro-meta', { titulo: 'Termómetro de meta', para: ['termometro'], costo: 'bajo', descripcion: 'El mercurio sube con easing; hitos 25/50/75/100 se encienden; al llegar a la meta el bulbo hierve y la cifra destella en verde.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxTermometro) return; svg.__fxTermometro = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var merc = svg.querySelector('[data-termometro="mercurio"]');
  if (merc) { merc.style.transformBox = 'fill-box'; merc.style.transformOrigin = 'center bottom'; merc.style.animation = 'lifeTermoSube 1.6s cubic-bezier(.2,.8,.2,1) both'; }
  [].forEach.call(svg.querySelectorAll('[data-termometro="hito"]'), function (h, i) {
    h.style.animation = 'lifeTermoHito 1s ease-in-out ' + (0.4 + i * 0.3).toFixed(2) + 's 2';
  });
  var valor = +svg.getAttribute('data-valor') || 0, meta = +svg.getAttribute('data-meta') || 0;
  if (meta && valor >= meta) {
    var bulbo = svg.querySelector('[data-termometro="bulbo"]');
    if (bulbo) bulbo.style.animation = 'lifeTermoHierve 1.6s ease-in-out 1.4s infinite';
    var cifra = svg.querySelector('[data-termometro="cifra"]');
    if (cifra) cifra.style.animation = 'lifeTermoDestella 1s ease-in-out 1.4s infinite';
  }
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeTermoSube{from{transform:scaleY(0)}to{transform:scaleY(1)}}@keyframes lifeTermoHito{0%,100%{opacity:.35}50%{opacity:1}}@keyframes lifeTermoHierve{0%,100%{opacity:1}50%{opacity:.55}}@keyframes lifeTermoDestella{0%,100%{opacity:1}50%{opacity:.35}}'; document.head.appendChild(s); })();

// ---- efectos/texto-curvo.js ----
// Texto curvo en bucle — el título de una tarjeta de KPI corre en bucle sobre
// un arco SVG (el de la tarjeta de ejemplo). El texto NUNCA se hardcodea: sale
// del propio elemento (su textContent o data-fx-texto); si el elemento viene
// vacío, usa el segmento genérico "TÍTULO • ". El separador " • " forma parte
// del segmento repetido. Sin librerías externas.
//
// Uso en la app: <h2 data-texto-curvo data-velocidad="-28" data-curva="18">
//   NIVEL DE SERVICIO • META 90 % • EJEMPLO</h2>
// El scan de entrada.js lo activa solo (como a las cifras); también vale
// LifeFX.textoCurvo(host) directo. Config: data-velocidad (px/s, default −28,
// negativo = hacia la izquierda), data-curva (profundidad del arco en px,
// default 18, como la tarjeta), o LifeFX.config({ textoCurvo: {...} }).
// Arrastre por puntero: la velocidad sigue a la mano (máx. 420 px/s, suavizado
// 0.55/0.45) y al soltar decae suave a la base (2.5/s). Con prefers-reduced-motion
// queda curvo pero ESTÁTICO (offset 0), también si se activa a mitad de sesión.
// El título sigue siendo texto legible (SVG <text>): no tapa ni cambia el dato;
// el contenedor no crece ni desborda (overflow hidden).
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var DEF_SEGMENTO = 'T\u00cdTULO \u2022 '; // genérico, solo si el elemento viene vacío
  var instances = [], uid = 0;

  function cfgGlobal() {
    var b = (typeof LifeFX !== 'undefined' && LifeFX.textoCurvo) || {};
    return { velocidad: b.velocidad != null ? b.velocidad : -28, curva: b.curva != null ? b.curva : 18,
      maxArrastre: b.maxArrastre != null ? b.maxArrastre : 420, decaimiento: b.decaimiento != null ? b.decaimiento : 2.5 };
  }
  function numAttr(el, name, fb) { var v = parseFloat(el.getAttribute(name)); return isFinite(v) ? v : fb; }
  function reducido() {
    try { if (typeof LifeFX !== 'undefined' && LifeFX.reducido) return true; } catch (e) { /* sin LifeFX */ }
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  // Texto del elemento → segmento repetido (con " • " al final, sin duplicarlo).
  function segmentoDe(host) {
    var t = host.getAttribute('data-fx-texto');
    if (t == null || !String(t).trim()) t = host.textContent;
    t = String(t || '').replace(/\s+/g, ' ').trim().replace(/[\u2022\s]+$/, '');
    return t ? t + ' \u2022 ' : DEF_SEGMENTO;
  }
  function wrap(v, segLen) { var r = v % segLen; if (r > 0) r -= segLen; return r; }

  function layout(inst, force) {
    var host = inst.host, W = host.clientWidth || inst.W || 324;
    if (W < 120) W = 324; // host aún sin ancho (oculto): no se mide en vacío
    if (!force && W === inst.W && inst.segLen) return;
    inst.W = W;
    inst.svg.setAttribute('width', W); inst.svg.setAttribute('height', 30);
    inst.svg.setAttribute('viewBox', '0 0 ' + W + ' 30');
    inst.path.setAttribute('d', 'M 0 22 Q ' + (W / 2) + ' ' + (22 - inst.curva) + ' ' + W + ' 22');
    var probe = document.createElementNS(NS, 'text');
    probe.textContent = inst.segmento;
    inst.svg.appendChild(probe);
    var len = 0; try { len = probe.getComputedTextLength(); } catch (e) { len = 0; }
    probe.remove();
    inst.segLen = (len && len > 0) ? len : 400;
    var repeats = Math.ceil((W + 30 + inst.segLen) / inst.segLen) + 1, full = '';
    for (var i = 0; i < repeats; i++) full += inst.segmento;
    inst.textPath.textContent = full;
    inst.offset = wrap(inst.offset, inst.segLen);
    render(inst);
  }
  function render(inst) { inst.textPath.setAttribute('startOffset', inst.offset.toFixed(2)); }

  function init(host) {
    if (!host || host.nodeType !== 1) return null;
    if (host.__fxCurvo) return host.__fxCurvo;
    if (host.querySelector('*')) return null; // el título es solo texto; un contenedor con hijos no es un título
    var g = cfgGlobal();
    var inst = { host: host, segmento: segmentoDe(host), base: numAttr(host, 'data-velocidad', g.velocidad),
      curva: numAttr(host, 'data-curva', g.curva), maxArrastre: g.maxArrastre, decaimiento: g.decaimiento,
      offset: 0, velocity: numAttr(host, 'data-velocidad', g.velocidad), dragging: false, W: 0, segLen: 0 };
    host.setAttribute('aria-label', inst.segmento.replace(/[\u2022\s]+$/, ''));
    host.classList.add('fx-texto-curvo');
    host.textContent = '';
    var id = 'fx-curva-' + (++uid);
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    var defs = document.createElementNS(NS, 'defs');
    var path = document.createElementNS(NS, 'path');
    path.setAttribute('id', id); path.setAttribute('fill', 'none');
    defs.appendChild(path); svg.appendChild(defs);
    var text = document.createElementNS(NS, 'text');
    text.setAttribute('fill', 'currentColor');
    var tp = document.createElementNS(NS, 'textPath');
    tp.setAttribute('href', '#' + id);
    tp.setAttribute('startOffset', '0');
    text.appendChild(tp); svg.appendChild(text);
    host.appendChild(svg);
    inst.svg = svg; inst.path = path; inst.textPath = tp;
    layout(inst);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(inst, true); });
    var lastX = 0, lastT = 0;
    host.addEventListener('pointerdown', function (e) {
      if (reducido()) return;
      inst.dragging = true; host.classList.add('fx-arrastrando');
      lastX = e.clientX; lastT = performance.now(); inst.velocity = 0;
      try { host.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
      e.preventDefault();
    });
    host.addEventListener('pointermove', function (e) {
      if (!inst.dragging) return;
      var now = performance.now(), dt = (now - lastT) / 1000;
      if (dt > 0) {
        var v = (e.clientX - lastX) / dt;
        if (v > inst.maxArrastre) v = inst.maxArrastre;
        if (v < -inst.maxArrastre) v = -inst.maxArrastre;
        inst.velocity = inst.velocity * 0.55 + v * 0.45; // suavizado: sigue a la mano sin saltos
      }
      lastX = e.clientX; lastT = now;
    });
    function endDrag() { if (!inst.dragging) return; inst.dragging = false; host.classList.remove('fx-arrastrando'); }
    host.addEventListener('pointerup', endDrag);
    host.addEventListener('pointercancel', endDrag);
    instances.push(inst);
    var dbg = { get offset() { return inst.offset; }, get velocity() { return inst.velocity; },
      get base() { return inst.base; }, get segLen() { return inst.segLen; },
      get dragging() { return inst.dragging; }, get running() { return !reducido(); },
      get texto() { return inst.textPath.textContent; }, host: host };
    host.__fxCurvo = dbg;
    if (typeof window !== 'undefined') { window.__fxTextoCurvo = window.__fxTextoCurvo || []; window.__fxTextoCurvo.push(dbg); }
    return dbg;
  }

  // Movimiento por cuadro (corre dentro del loop del núcleo: se pausa con la
  // pestaña oculta y con body.noanim; la velocidad decae a la base al soltar).
  LifeFX.tick(function (dt) {
    for (var i = instances.length - 1; i >= 0; i--) {
      var inst = instances[i];
      if (!inst.host.isConnected) { instances.splice(i, 1); continue; }
      if (!inst.host.getClientRects().length) continue;
      if (!inst.dragging) {
        inst.velocity += (inst.base - inst.velocity) * (1 - Math.exp(-inst.decaimiento * dt));
        if (Math.abs(inst.velocity - inst.base) < 0.5) inst.velocity = inst.base;
      }
      inst.offset = wrap(inst.offset + inst.velocity * dt, inst.segLen);
      render(inst);
    }
  });
  // prefers-reduced-motion a mitad de sesión: estático (offset 0). Al quitarse,
  // el loop del núcleo retoma solo (nucleo-lifefx.js arranca el motor si nunca arrancó).
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    var onRM = function () { if (!mq.matches) return; instances.forEach(function (inst) { inst.offset = 0; inst.velocity = inst.base; inst.dragging = false; render(inst); }); };
    if (mq.addEventListener) mq.addEventListener('change', onRM); else if (mq.addListener) mq.addListener(onRM);
  }
  if (typeof window !== 'undefined') window.addEventListener('resize', function () { instances.forEach(function (inst) { layout(inst); }); });

  LifeFX.textoCurvo = init;
  LifeFX.textoCurvoInstancias = instances;
  // Registro en el catálogo (titulo/para/costo/descripcion en la misma línea del registro).
  LifeFX.efecto('texto-curvo', { titulo: 'Texto curvo en bucle', para: ['tarjetas'], costo: 'bajo', descripcion: 'El título de la tarjeta corre en bucle sobre un arco SVG; el texto sale del propio elemento y el arrastre cambia la velocidad.', aplicar: function (c) {
    var root = (c && c.svg && c.svg.closest) ? (c.svg.closest('.panel') || document) : document;
    [].forEach.call(root.querySelectorAll('[data-texto-curvo], [data-fx="texto-curvo"]'), function (host) { init(host); });
  } });
  if (typeof document !== 'undefined') {
    var s = document.createElement('style');
    s.textContent =
      '.fx-texto-curvo{overflow:hidden;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}' +
      '.fx-texto-curvo.fx-arrastrando{cursor:grabbing}' +
      '.fx-texto-curvo svg{display:block}' +
      'body.noanim .fx-texto-curvo{cursor:default}';
    document.head.appendChild(s);
  }
})();

// ---- efectos/tilegrid-mundial.js ----
// NUEVO · Tile grid mundial: los cuadros laten en cascada por filas; el de
// más valor lleva anillo de pulso. El DRAW marca cada cuadro con
// data-mapa="cuadro" y data-fila, y el máximo con data-mapa="pulso".
LifeFX.efecto('tilegrid-mundial', { titulo: 'Cascada de cuadros', para: ['tilegrid-mundial'], costo: 'bajo', descripcion: 'Los cuadros laten en cascada por filas; el de más valor late más fuerte.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxTileMundial) return; svg.__fxTileMundial = 1;
  var cuadros = [].slice.call(svg.querySelectorAll('[data-mapa="cuadro"]'));
  if (!cuadros.length) return;
  cuadros.forEach(function (g) {
    var fila = +g.getAttribute('data-fila') || 0;
    g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center';
    g.style.animation = 'lifeTileMundial 3.6s ease-in-out ' + (fila * 0.45).toFixed(2) + 's infinite';
  });
  var pulso = svg.querySelector('[data-mapa="pulso"]');
  if (pulso) pulso.setAttribute('class', 'lifePulse');
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeTileMundial{0%,100%{transform:scale(1)}25%{transform:scale(1.07)}}'; document.head.appendChild(s); })();

// ---- efectos/transicion-dato.js ----
// Efecto transicion-dato — extraído verbatim de build-movimiento/transicion-dato.html
// (tema EFECTOS DE MOVIMIENTO, ronda 1, galería LifeFX). El bloque siguiente
// es el código entre los marcadores EFECTO / FIN EFECTO, sin cambios.
// El dato cambia en su sitio: patrón enter/update/exit. Cada marca con clave
// se interpola hasta su valor nuevo (200–300 ms, ease-out); las que entran
// aparecen con escala y fundido; las que salen se encogen y se van.
// c.actualizar(nuevos) recibe [{clave, valor, color}].
LifeFX.efecto('transicion-dato', { titulo: 'El dato cambia en su sitio', para: ['barras-v', 'barras-h', 'lineas', 'dispersion', 'cifras'], costo: 'bajo', descripcion: 'Cuando llega el dato nuevo, cada elemento se desliza hasta su valor nuevo con easing en 200–300 ms; los que entran aparecen con escala y fundido, los que salen se encogen y se van. Nada desaparece de golpe.', aplicar: function (c) {
  var D = 280, u = c.u, base = c.base || 260, esc = c.escala || 2.4, paso = c.pasoX || 100, x0 = c.x0 || 52;
  var g = c.grupo, actual = {};
  function geo(i, v) { return { x: x0 + i * paso, y: base - Math.round(v * esc), h: Math.round(v * esc) }; }
  function dibuja(datos) {
    datos.forEach(function (d, i) {
      var g0 = geo(i, d.valor), r = u.mk('rect', { x: g0.x, y: g0.y, width: 56, height: g0.h, rx: 4, fill: d.color });
      var t = u.mk('text', { x: g0.x + 28, y: 280, 'text-anchor': 'middle', fill: '#4a5a75', 'font-size': 12 });
      t.textContent = d.clave;
      var wrap = u.mk('g', {}); wrap.appendChild(r); wrap.appendChild(t);
      g.appendChild(wrap);
      actual[d.clave] = { wrap: wrap, rect: r, valor: d.valor, i: i };
    });
  }
  function ease(p) { return 1 - Math.pow(1 - p, 3); }
  function actualizar(nuevos) {
    var t0 = null, salen = [], entran = [];
    Object.keys(actual).forEach(function (k) {
      if (!nuevos.some(function (d) { return d.clave === k; })) salen.push(actual[k]);
    });
    var viejos = {};
    Object.keys(actual).forEach(function (k) { viejos[k] = actual[k].valor; });
    nuevos.forEach(function (d, i) {
      if (!actual[d.clave]) {
        var g0 = geo(i, d.valor);
        var r = u.mk('rect', { x: g0.x, y: base, width: 56, height: 0, rx: 4, fill: d.color, opacity: 0 });
        var t = u.mk('text', { x: g0.x + 28, y: 280, 'text-anchor': 'middle', fill: '#4a5a75', 'font-size': 12, opacity: 0 });
        t.textContent = d.clave;
        var wrap = u.mk('g', {}); wrap.appendChild(r); wrap.appendChild(t);
        g.appendChild(wrap);
        actual[d.clave] = { wrap: wrap, rect: r, valor: 0, i: i, texto: t, nuevo: true };
        entran.push(actual[d.clave]);
      } else actual[d.clave].i = i;
    });
    function f(now) {
      if (t0 == null) t0 = now;
      var p = Math.min(1, (now - t0) / D), e = ease(p);
      nuevos.forEach(function (d) {
        var a = actual[d.clave], g0 = geo(a.i, (viejos[d.clave] || 0) + (d.valor - (viejos[d.clave] || 0)) * e);
        a.rect.setAttribute('x', g0.x); a.rect.setAttribute('y', g0.y); a.rect.setAttribute('height', g0.h);
        a.rect.setAttribute('opacity', a.nuevo ? e : 1);
        if (a.texto) { a.texto.setAttribute('x', g0.x + 28); a.texto.setAttribute('opacity', e); }
      });
      salen.forEach(function (a) {
        a.rect.setAttribute('opacity', 1 - e);
        a.rect.setAttribute('height', Math.max(0, Math.round(a.valor * esc * (1 - e))));
        a.rect.setAttribute('y', base - Math.max(0, Math.round(a.valor * esc * (1 - e))));
      });
      if (p < 1) requestAnimationFrame(f);
      else {
        salen.forEach(function (a) { if (a.wrap.parentNode) a.wrap.parentNode.removeChild(a.wrap); delete actual[Object.keys(actual).find(function (k) { return actual[k] === a; })]; });
        nuevos.forEach(function (d) { actual[d.clave].valor = d.valor; actual[d.clave].nuevo = false; });
        if (c.onCambio) c.onCambio(nuevos);
      }
    }
    requestAnimationFrame(f);
  }
  dibuja(c.datos);
  return { actualizar: actualizar };
} });

// ---- efectos/transicion-vista.js ----
// NUEVO · Transición entre vistas: al cambiar de pestaña, los paneles entran en cascada (de abajo hacia arriba con desvanecido).
LifeFX.global('transicion-vista', { descripcion: 'Paneles que entran en cascada al cambiar de vista.', iniciar: function () {
  var s = document.createElement('style'); s.textContent = '.lifeIn{animation:lifeIn .55s cubic-bezier(.2,.8,.2,1) both}@keyframes lifeIn{from{opacity:0;transform:translateY(14px) scale(.985)}to{opacity:1;transform:none}}'; document.head.appendChild(s);
  new MutationObserver(function (list) {
    list.forEach(function (mu) {
      var v = mu.target; if (mu.attributeName !== 'hidden' || v.hidden || !v.classList.contains('view')) return;
      [].forEach.call(v.querySelectorAll('.panel'), function (p, i) { p.classList.remove('lifeIn'); void p.offsetWidth; p.style.animationDelay = (i * 0.06).toFixed(2) + 's'; p.classList.add('lifeIn'); });
    });
  }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['hidden'] });
} });

// ---- efectos/trazo-dibujo.js ----
// Efecto trazo-dibujo — extraído verbatim de build-movimiento/trazo-dibujo.html
// (tema EFECTOS DE MOVIMIENTO, ronda 1, galería LifeFX). El bloque siguiente
// es el código entre los marcadores EFECTO / FIN EFECTO, sin cambios.
// Línea que se dibuja: la serie aparece progresivamente de izquierda a
// derecha como trazada por una pluma; cada punto brota con un pop justo
// cuando la pluma lo alcanza. Al terminar, la línea queda completa y quieta.
LifeFX.efecto('trazo-dibujo', { titulo: 'Línea que se dibuja', para: ['lineas', 'area'], costo: 'muy bajo', descripcion: 'La línea de la serie se dibuja sola de izquierda a derecha como si la trazara una pluma; cada punto brota con un pequeño pop justo cuando la pluma lo alcanza.', aplicar: function (c) {
  var D = 1.4;
  c.marks.forEach(function (p, s) {
    var len = 0; try { len = p.getTotalLength ? p.getTotalLength() : 0; } catch (e) { len = 0; }
    if (len <= 4) return;
    p.style.strokeDasharray = len;
    p.style.strokeDashoffset = len;
    p.style.animation = 'fxTrazo ' + D + 's ease-out ' + (s * 0.25).toFixed(2) + 's forwards';
    // Puntos de la serie (c.puntos[s] = [circle...]): pop al ser alcanzados.
    var pts = (c.puntos && c.puntos[s]) || [];
    var w = c.svg.viewBox && c.svg.viewBox.baseVal ? c.svg.viewBox.baseVal.width : 640;
    pts.forEach(function (pt) {
      var x = +pt.getAttribute('cx') || 0, d = (x / w * D + s * 0.25).toFixed(2) + 's';
      pt.style.transformBox = 'fill-box'; pt.style.transformOrigin = 'center';
      pt.style.animation = 'fxPunto .35s cubic-bezier(.3,1.6,.5,1) ' + d + ' both';
    });
  });
} });

// CSS del efecto (keyframes / clases que usa aplicar), inyectado en el head
// con el mismo patrón de efectos/area-apilada.js.
(function () { var s = document.createElement('style'); s.textContent = '@keyframes fxTrazo{to{stroke-dashoffset:0}}@keyframes fxPunto{0%{transform:scale(0);opacity:0}60%{opacity:1}100%{transform:scale(1);opacity:1}}'; document.head.appendChild(s); })();

// ---- efectos/trazo-vivo.js ----
// La línea parece fluir a contracorriente: guiones del color de la propia línea,
// más gruesos y con brillo suave, que avanzan de derecha a izquierda (al revés
// que el cometa, que viaja de izquierda a derecha con luz blanca).
LifeFX.efecto('trazo-vivo', { titulo: 'Trazo vivo', para: ['lineas'], costo: 'muy bajo', descripcion: 'Guiones del color de la línea, más gruesos y con brillo suave, que fluyen de derecha a izquierda, a contracorriente.', aplicar: function (c) {
  var u = c.u; c.marks.forEach(function (p) {
    var col = p.getAttribute('stroke') || '#2a78d6';
    var o = u.mk('path', { d: p.getAttribute('d'), fill: 'none', stroke: col, 'stroke-width': Math.max(2.5, (+p.getAttribute('stroke-width') || 2) + 0.6), 'stroke-linecap': 'round', pathLength: 100, 'stroke-dasharray': '6 14', class: 'fxFlujoL' });
    u.layer(c.svg).appendChild(o);
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '.fxFlujoL{animation:fxFlujoL 1.6s linear infinite;opacity:.9;filter:drop-shadow(0 0 3px rgba(255,255,255,.55))}@keyframes fxFlujoL{to{stroke-dashoffset:20}}'; document.head.appendChild(s); })();

// ---- efectos/treemap-zoom.js ----
// NUEVO · Treemap con zoom: al entrar a un nivel, los bloques crecen desde el
// centro en oleada, del más grande al más chico (como el zoom de la demo al
// abrir un área); la entrada se repite en ciclo lento.
// Tipo 'treemap': el DRAW de la galería marca los bloques con class 'hit'.
// Se diferencia de 'crece-bloque' (crece cada bloque desde su propio centro en
// oleada continua): aquí todo el nivel entra a la vez con zoom desde el centro
// del conjunto, como al hacer drill-down. El drill-down con clic queda solo
// en la página demo.
LifeFX.efecto('treemap-zoom', { titulo: 'Treemap con zoom', para: ['treemap'], costo: 'medio', descripcion: 'Los bloques entran con zoom desde el centro, del más grande al más chico, como al abrir un nivel.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxTreeZoom) return; svg.__fxTreeZoom = 1;
  var bloques = c.marks.filter(function (m) { return m.tagName === 'rect'; });
  if (!bloques.length) bloques = [].slice.call(svg.querySelectorAll('rect.hit'));
  if (!bloques.length) return;
  var conArea = bloques.map(function (r) { var a = 1; try { var b = r.getBBox(); a = Math.max(1, b.width * b.height); } catch (e) { a = 1; } return { r: r, a: a }; });
  conArea.sort(function (x, y) { return y.a - x.a; });
  conArea.forEach(function (o, rango) {
    o.r.style.transformBox = 'fill-box'; o.r.style.transformOrigin = 'center';
    o.r.style.animation = 'lifeTreeZoom 7s ease-out ' + (rango * 0.35).toFixed(2) + 's infinite';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeTreeZoom{0%{opacity:0;transform:scale(.55)}12%,100%{opacity:1;transform:scale(1)}}'; document.head.appendChild(s); })();

// ---- efectos/vibra-barra.js ----
// Cada barra horizontal vibra lateralmente 1-2 px; la amplitud (y un poco la frecuencia) ∝ participación.
LifeFX.efecto('vibra-barra', { titulo: 'Vibración', para: ['barras-h'], costo: 'bajo', descripcion: 'Cada barra vibra de lado a lado; la más larga vibra más.', aplicar: function (c) {
  c.marks.forEach(function (r, i) {
    var w = c.u.num(r, 'width'); if (w < 10) return;
    r.style.setProperty('--fxa', Math.min(2, 0.5 + c.shares[i] * 7).toFixed(2) + 'px');
    r.style.animation = 'lifeVibra ' + (1 / (6 + c.shares[i] * 8)).toFixed(3) + 's linear ' + (-Math.random() * 0.13).toFixed(3) + 's infinite';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeVibra{0%,100%{transform:translateX(0)}25%{transform:translateX(var(--fxa,1px))}75%{transform:translateX(calc(-1 * var(--fxa,1px)))}}'; document.head.appendChild(s); })();

// ---- efectos/violin-dividido.js ----
// Violín dividido: cada violín se despliega desde su eje central, mitad a mitad; la mediana mayor se ilumina.
// Tipo 'violin' (EXISTE: reutiliza el DRAW de la galería, sin DRAW nuevo). El clasificador
// NO detecta este tipo (lo vería como 'dispersion' por los puntos), así que solo se activa
// con data-fx explícito: data-fx="violin:violin-dividido". El DRAW marca las siluetas con
// data-violin="silueta" y las medianas con data-violin="mediana"; la silueta cuya mediana
// es mayor (línea de mediana más alta) recibe el brillo. Distinto de 'violin-respira',
// que hace respirar la silueta completa.
LifeFX.efecto('violin-dividido', { titulo: 'Violín dividido', para: ['violin'], costo: 'bajo', descripcion: 'Cada violín se despliega desde su eje central, mitad a mitad; la mediana mayor se ilumina.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxViolinDiv) return; svg.__fxViolinDiv = 1;
  var sils = [].slice.call(svg.querySelectorAll('[data-violin="silueta"]'));
  var meds = [].slice.call(svg.querySelectorAll('[data-violin="mediana"]'));
  var best = -1, bestY = Infinity;
  meds.forEach(function (m, i) { var y = +m.getAttribute('y1'); if (y < bestY) { bestY = y; best = i; } });
  sils.forEach(function (p, i) {
    var med = meds[i], cx = null;
    if (med) cx = (+med.getAttribute('x1') + +med.getAttribute('x2')) / 2;
    else { try { var b = p.getBBox(); cx = b.x + b.width / 2; } catch (e) { cx = 0; } }
    p.style.transformBox = 'view-box'; p.style.transformOrigin = cx.toFixed(1) + 'px 0px';
    p.style.animation = 'lifeViolinDiv .9s cubic-bezier(.22,.8,.3,1) ' + (i * 0.15).toFixed(2) + 's both' + (i === best ? ', lifeViolinWin 2.4s ease-in-out 1.4s infinite' : '');
  });
  meds.forEach(function (m, i) {
    m.style.animation = 'lifeViolinDivMed .6s ease-out ' + (0.7 + i * 0.15).toFixed(2) + 's both';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeViolinDiv{from{opacity:0;transform:scaleX(0)}to{opacity:1;transform:scaleX(1)}}@keyframes lifeViolinDivMed{from{opacity:0}to{opacity:1}}@keyframes lifeViolinWin{0%,100%{filter:drop-shadow(0 0 2px rgba(42,120,214,.3))}50%{filter:drop-shadow(0 0 8px rgba(42,120,214,.7))}}'; document.head.appendChild(s); })();

// ---- efectos/violin.js ----
// NUEVO · Violín: la silueta respira desde su eje; la zona más ancha (moda) palpita.
// Tipo 'violin': el clasificador de nucleo-lifefx.js NO detecta este tipo (las siluetas con
// relleno no son líneas ni rectángulos), así que solo se activa con data-fx explícito:
// data-fx="violin:violin-respira". El DRAW de la galería dibuja los puntos de muestra
// (data-violin="punto") para que el clasificador encuentre al menos el grupo 'dispersion',
// y marca las siluetas con data-violin="silueta" y la moda con data-violin="moda".
LifeFX.efecto('violin-respira', { titulo: 'Violín que respira', para: ['violin'], costo: 'bajo', descripcion: 'La silueta respira desde su eje; la zona más ancha palpita.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxViolin) return; svg.__fxViolin = 1;
  [].forEach.call(svg.querySelectorAll('[data-violin="silueta"]'), function (p, i) {
    p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
    p.style.animation = 'lifeViolin 3.4s ease-in-out ' + (i * 0.45).toFixed(2) + 's infinite';
  });
  [].forEach.call(svg.querySelectorAll('[data-violin="moda"]'), function (m, i) {
    m.style.transformBox = 'fill-box'; m.style.transformOrigin = 'center';
    m.style.animation = 'lifeViolinModa 2s ease-in-out ' + (i * 0.45).toFixed(2) + 's infinite';
  });
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeViolin{0%,100%{transform:scaleX(1)}50%{transform:scaleX(1.05)}}@keyframes lifeViolinModa{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.5;transform:scale(1.5)}}'; document.head.appendChild(s); })();

// ---- efectos/volteo.js ----
// Efecto volteo — extraído verbatim de build-movimiento/volteo.html
// (tema EFECTOS DE MOVIMIENTO, ronda 1, galería LifeFX). El bloque siguiente
// es el código entre los marcadores EFECTO / FIN EFECTO, sin cambios.
// Volteo 3D entre dos métricas: la tarjeta gira 180° sobre su eje vertical y
// muestra la otra cara. El dorso lleva otro color para que el giro se lea.
// c.voltear() alterna; la tarjeta también responde al clic.
LifeFX.efecto('volteo', { titulo: 'Volteo 3D entre dos métricas', para: ['tarjetas', 'cifras', 'direccion'], costo: 'bajo', descripcion: 'La tarjeta gira 180° sobre su eje vertical (como pasar una carta) y muestra la otra cara: la métrica alternativa. El dorso puede tener otro color para que el giro se lea.', aplicar: function (c) {
  var tarjeta = c.tarjeta;
  function voltear() { tarjeta.classList.toggle('volteada'); }
  tarjeta.addEventListener('click', voltear);
  tarjeta.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); voltear(); } });
  return { voltear: voltear };
} });

// CSS del efecto (keyframes / clases que usa aplicar), inyectado en el head
// con el mismo patrón de efectos/area-apilada.js.
(function () { var s = document.createElement('style'); s.textContent = '.flip{perspective:900px;width:340px;height:190px;margin:8px auto;cursor:pointer}.flip-inner{position:relative;width:100%;height:100%;transition:transform .65s cubic-bezier(.3,.7,.3,1);transform-style:preserve-3d}.flip.volteada .flip-inner{transform:rotateY(180deg)}.cara{position:absolute;inset:0;border-radius:12px;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:16px;box-shadow:0 4px 16px rgba(13,35,64,.12)}.cara.frente{background:#0d2340;color:#fff}.cara.dorso{background:#14b8d4;color:#0d2340;transform:rotateY(180deg)}.cara .etiqueta{font-size:13px;letter-spacing:.12em;text-transform:uppercase;opacity:.75}.cara .valor{font-size:52px;font-weight:700;line-height:1.05}.cara .sub{font-size:13px;opacity:.8;margin-top:4px}'; document.head.appendChild(s); })();

// ---- efectos/waffle-cascada.js ----
// Waffle en cascada: las celdas se encienden en cascada, más rápido
// cuanto mayor es el porcentaje; al completarse, el total parpadea
// una vez. Cada celda es 1 % y se puede contar.
// Slug 'waffle-cascada' (merge ronda 1): renombrado porque negocio
// ya usa el otro nombre para su waffle; este es el del tema circulares.
(function () {
  var anims = [];
  (function () { var s = document.createElement('style'); s.textContent = '.lifeWaffleCelda{transform-box:fill-box;transform-origin:center}.lifeWafflePop{animation:lifeWafflePop .25s ease}@keyframes lifeWafflePop{0%{transform:scale(.4)}100%{transform:scale(1)}}@keyframes lifeWaffleParpadeo{0%,100%{opacity:1}50%{opacity:.3}}'; document.head.appendChild(s); })();
  LifeFX.efecto('waffle-cascada', { titulo: 'Waffle en cascada', para: ['waffle'], costo: 'bajo', descripcion: 'Las celdas se encienden en cascada, más rápido cuanto mayor es el porcentaje; al completarse, el total parpadea una vez.', aplicar: function (c) {
    var svg = c.svg;
    if (svg.__fxWaffle) return; svg.__fxWaffle = 1;
    if (c.FX.reducido) return;
    var celdas = [], vacio = '#e8eef6', valor = 0;
    [].forEach.call(svg.querySelectorAll('rect[data-waffle="celda"]'), function (el) {
      var llena = el.getAttribute('data-llena') === '1';
      if (llena) valor++;
      else vacio = el.getAttribute('fill') || vacio;
      celdas.push({ el: el, llena: llena, color: el.getAttribute('fill') });
      el.classList.add('lifeWaffleCelda');
      if (llena) el.setAttribute('fill', vacio);
    });
    if (!celdas.length || !valor) return;
    var total = svg.querySelector('text[data-waffle="total"]');
    if (total) total.textContent = '0 %';
    anims.push({ svg: svg, u: c.u, celdas: celdas, total: total, valor: valor, intervalo: 1.1 / valor, t: 0, llenas: -1, hecho: false });
  } });
  function final(a) {
    a.celdas.forEach(function (cl) { if (cl.llena) { cl.el.setAttribute('fill', cl.color); cl.el.classList.remove('lifeWafflePop'); } });
    if (a.total) a.total.textContent = a.valor + ' %';
  }
  LifeFX.tick(function (dt) {
    for (var i = anims.length - 1; i >= 0; i--) {
      var a = anims[i];
      if (!a.svg.isConnected) { anims.splice(i, 1); continue; }
      if (!a.u.vis(a.svg)) continue;
      a.t += dt;
      var p = Math.min(a.valor, Math.floor(a.t / a.intervalo));
      for (var k = a.llenas + 1; k <= p && k < a.valor; k++) {
        var celda = a.celdas[k];
        if (!celda || !celda.llena) continue;
        celda.el.setAttribute('fill', celda.color);
        celda.el.classList.add('lifeWafflePop');
      }
      a.llenas = Math.max(a.llenas, p);
      if (a.total) a.total.textContent = Math.min(a.valor, p + 1) + ' %';
      if (p >= a.valor - 1 && !a.hecho) {
        a.hecho = true;
        if (a.total) { a.total.textContent = a.valor + ' %'; a.total.style.animation = 'lifeWaffleParpadeo .8s ease 1'; }
        anims.splice(i, 1);
      }
    }
  });
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    var alReducir = function () { if (!mq.matches) return; anims.forEach(function (a) { final(a); }); anims.length = 0; };
    if (mq.addEventListener) mq.addEventListener('change', alReducir); else if (mq.addListener) mq.addListener(alReducir);
  }
})();

// ---- efectos/waffle-oleada.js ----
// NEGOCIO · Waffle en oleada: 100 cuadros se encienden en oleada por categoría; el cuadro
// que completa el 100 % salta.
// Tipo 'waffle': el clasificador de nucleo-lifefx.js NO lo detecta (lo vería como calor),
// así que solo se activa con data-fx explícito: data-fx="waffle:waffle-oleada".
// OJO: el slug NO es 'waffle': el tema circulares trae 'waffle-cascada'; este es 'waffle-oleada'.
// El DRAW de la galería marca cada cuadro con data-waffle="celda" y el último con
// data-ultima="1". Una gráfica real de waffle debe marcarlas igual.
LifeFX.efecto('waffle-oleada', { titulo: 'Waffle en oleada', para: ['waffle'], costo: 'muy bajo', descripcion: '100 cuadros se encienden en oleada por categoría; el cuadro que completa el 100 % salta.', aplicar: function (c) {
  var svg = c.svg;
  if (svg.__fxWaffleOleada) return; svg.__fxWaffleOleada = 1;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var celdas = svg.querySelectorAll('[data-waffle="celda"]');
  if (!celdas.length) celdas = c.marks;
  [].forEach.call(celdas, function (r, i) {
    r.style.transformBox = 'fill-box'; r.style.transformOrigin = 'center';
    r.style.animation = 'lifeWaffleEnciende .35s ease-out ' + (i * 0.02).toFixed(2) + 's both';
  });
  var ult = svg.querySelector('[data-ultima="1"]') || celdas[celdas.length - 1];
  if (ult) ult.style.animation = 'lifeWaffleEnciende .35s ease-out ' + ((celdas.length - 1) * 0.02).toFixed(2) + 's both, lifeWaffleSalto .5s cubic-bezier(.34,1.56,.64,1) 2.6s both';
} });
(function () { var s = document.createElement('style'); s.textContent = '@keyframes lifeWaffleEnciende{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:scale(1)}}@keyframes lifeWaffleSalto{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}'; document.head.appendChild(s); })();

(function () { function go() { LifeFX.arrancar(); } if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go(); })();
