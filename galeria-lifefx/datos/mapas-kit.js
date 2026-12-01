// ===== Mapas LifeFX · kit compartido (mapas del mundo) =====
// Geometria en mundo.js (window.MUNDO). Todo plano, sin librerias externas.
// Proyecciones: equirectangular (plano) y ortografica (globo).
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var W = 960, H = 500;
  var RM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;

  function rad(d) { return d * Math.PI / 180; }
  function deg(r) { return r * 180 / Math.PI; }

  // Equirectangular: lon -180..180 -> 0..960 ; lat 84..-58 -> 0..500
  function eq(lon, lat) {
    return [(lon + 180) / 360 * W, (84 - lat) / 142 * H];
  }
  // Ortografica con rotacion (rotLon, rotLat en grados). Devuelve {x, y, vis}.
  function ortho(lon, lat, rotLon, rotLat) {
    var cx = W / 2, cy = H / 2, R = 225;
    var la = rad(lat), lo = rad(lon - rotLon), la0 = rad(rotLat || 0);
    var cosC = Math.sin(la0) * Math.sin(la) + Math.cos(la0) * Math.cos(la) * Math.cos(lo);
    var x = R * Math.cos(la) * Math.sin(lo);
    var y = R * (Math.cos(la0) * Math.sin(la) - Math.sin(la0) * Math.cos(la) * Math.cos(lo));
    return { x: cx + x, y: cy - y, vis: cosC > 0, cos: cosC };
  }
  // Punto detras del horizonte: se sujeta al limbo (borde del disco).
  function alLimbo(p) {
    var dx = p.x - W / 2, dy = p.y - H / 2, d = Math.sqrt(dx * dx + dy * dy) || 1;
    return { x: W / 2 + dx / d * 225, y: H / 2 + dy / d * 225 };
  }

  function el(tag, at, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in at) e.setAttribute(k, at[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // Path de un pais con una proyeccion (lon,lat)->{x,y,vis} o [x,y].
  function paisPath(pais, proj) {
    var d = '';
    var anillos = pais.m ? pais.m : [pais.p];
    anillos.forEach(function (anillo) {
      var s = '';
      anillos && anillo.forEach(function (pt) {
        var q = proj(pt[0], pt[1]);
        var x = q.x !== undefined ? q.x : q[0], y = q.y !== undefined ? q.y : q[1];
        if (q.vis === false) { var l = alLimbo({ x: x, y: y }); x = l.x; y = l.y; }
        s += (s ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
      });
      if (s) d += s + 'Z';
    });
    return d;
  }

  // Escala secuencial azul (5 pasos) para valores 0..100. Sin dato -> gris claro.
  var ESC = ['#dcebf5', '#a9cbe4', '#6ba3d2', '#2f7ab8', '#0d4a7a'];
  function esc(v) {
    if (v === null || v === undefined || isNaN(v)) return '#e7ebef';
    return ESC[Math.max(0, Math.min(4, Math.floor(v / 20)))];
  }
  // Rampa tipo Turbo (0..1) para calor/densidad.
  var TURBO = [[48, 18, 59], [66, 77, 220], [30, 160, 210], [40, 200, 130], [150, 220, 60], [250, 210, 30], [250, 130, 20], [220, 40, 20]];
  function turbo(t) {
    t = Math.max(0, Math.min(1, t));
    var f = t * (TURBO.length - 1), i = Math.floor(f), u = f - i;
    var a = TURBO[i], b = TURBO[Math.min(TURBO.length - 1, i + 1)];
    return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * u) + ',' + Math.round(a[1] + (b[1] - a[1]) * u) + ',' + Math.round(a[2] + (b[2] - a[2]) * u) + ')';
  }

  function puntoEnPoligono(lon, lat, anillo) {
    var dentro = false;
    for (var i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
      var xi = anillo[i][0], yi = anillo[i][1], xj = anillo[j][0], yj = anillo[j][1];
      if (((yi > lat) !== (yj > lat)) && (lon < (xj - xi) * (lat - yi) / (yj - yi) + xi)) dentro = !dentro;
    }
    return dentro;
  }
  function paisEn(lon, lat, pais) {
    var anillos = pais.m ? pais.m : [pais.p];
    for (var i = 0; i < anillos.length; i++) if (puntoEnPoligono(lon, lat, anillos[i])) return true;
    return false;
  }
  // Caja envolvente de un pais (para descartar rapido en puntoEnPoligono).
  function bbox(pais) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    (pais.m ? pais.m : [pais.p]).forEach(function (anillo) {
      anillo.forEach(function (pt) { x0 = Math.min(x0, pt[0]); x1 = Math.max(x1, pt[0]); y0 = Math.min(y0, pt[1]); y1 = Math.max(y1, pt[1]); });
    });
    return [x0, y0, x1, y1];
  }
  function centroide(pais) {
    var b = bbox(pais);
    return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
  }
  function valorPais(pais) {
    var v = window.MUNDO.valores[pais.id];
    return (v === undefined) ? null : v;
  }

  // RNG determinista (mulberry32) para que los demos no cambien en cada carga.
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Gran circulo entre dos puntos (lat/lon) -> n muestras [lon, lat].
  function granCirculo(a, b, n) {
    var la1 = rad(a.lat), lo1 = rad(a.lon), la2 = rad(b.lat), lo2 = rad(b.lon);
    var p1 = [Math.cos(la1) * Math.cos(lo1), Math.cos(la1) * Math.sin(lo1), Math.sin(la1)];
    var p2 = [Math.cos(la2) * Math.cos(lo2), Math.cos(la2) * Math.sin(lo2), Math.sin(la2)];
    var dot = Math.max(-1, Math.min(1, p1[0] * p2[0] + p1[1] * p2[1] + p1[2] * p2[2]));
    var om = Math.acos(dot), so = Math.sin(om) || 1;
    var out = [];
    for (var i = 0; i <= n; i++) {
      var t = i / n, A = Math.sin((1 - t) * om) / so, B = Math.sin(t * om) / so;
      var x = A * p1[0] + B * p2[0], y = A * p1[1] + B * p2[1], z = A * p1[2] + B * p2[2];
      out.push([deg(Math.atan2(y, x)), deg(Math.asin(Math.max(-1, Math.min(1, z))))]);
    }
    return out;
  }

  // Rejilla hexagonal (pointy-top) que cubre el area: centros [x, y].
  function hexGrid(r) {
    var pts = [], w = r * Math.sqrt(3), h = r * 1.5, fila = 0;
    for (var y = r; y <= H - r; y += h, fila++) {
      for (var x = r + (fila % 2 ? w / 2 : 0); x <= W - r; x += w) pts.push([x, y]);
    }
    return pts;
  }
  function hexPath(cx, cy, r) {
    var d = '';
    for (var i = 0; i < 6; i++) {
      var a = Math.PI / 180 * (60 * i - 30);
      d += (i ? 'L' : 'M') + (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1);
    }
    return d + 'Z';
  }

  // Tooltip compartido.
  var tip = null;
  function mostrarTip(x, y, html) {
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; document.body.appendChild(tip); }
    tip.innerHTML = html; tip.style.display = 'block';
    var r = tip.getBoundingClientRect();
    tip.style.left = Math.max(8, Math.min(window.innerWidth - r.width - 8, x + 14)) + 'px';
    tip.style.top = Math.max(8, y - r.height - 10) + 'px';
  }
  function ocultarTip() { if (tip) tip.style.display = 'none'; }

  // SVG base con fondo de mapa tenue (para los tipos que lo usan de fondo).
  function mapaBase(svg, relleno, borde) {
    var g = el('g', { class: 'base' }, svg);
    window.MUNDO.paises.forEach(function (p) {
      el('path', { d: paisPath(p, eq), fill: relleno || '#eef2f6', stroke: borde || '#ffffff', 'stroke-width': 0.5 }, g);
    });
    return g;
  }
  function mapaBaseGlobo(svg, rotLon, rotLat) {
    var g = el('g', { class: 'base' }, svg);
    el('circle', { cx: W / 2, cy: H / 2, r: 225, fill: '#dcebf5', stroke: '#b9d2e4', 'stroke-width': 1 }, g);
    window.MUNDO.paises.forEach(function (p) {
      el('path', { d: paisPath(p, function (lo, la) { return ortho(lo, la, rotLon, rotLat); }), fill: '#f4f8fb', stroke: '#b9d2e4', 'stroke-width': 0.5 }, g);
    });
    return g;
  }

  window.MAPKIT = {
    W: W, H: H, NS: NS, reducido: RM, eq: eq, ortho: ortho, alLimbo: alLimbo,
    el: el, paisPath: paisPath, esc: esc, ESC: ESC, turbo: turbo,
    puntoEnPoligono: puntoEnPoligono, paisEn: paisEn, bbox: bbox,
    centroide: centroide, valorPais: valorPais, rng: rng,
    granCirculo: granCirculo, hexGrid: hexGrid, hexPath: hexPath,
    mostrarTip: mostrarTip, ocultarTip: ocultarTip,
    mapaBase: mapaBase, mapaBaseGlobo: mapaBaseGlobo
  };
})();
