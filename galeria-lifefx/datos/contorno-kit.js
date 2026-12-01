/* contorno-kit.js — motor compartido de los 12 gráficos de contorno y densidad 2D
 * Ronda 2, galería LifeFX. Sin dependencias externas.
 * Contenido: RNG con semilla, generador de nubes gaussianas, KDE 2D (núcleo
 * gaussiano), marching squares (isolíneas encadenadas + bandas rellenas por
 * celda), rampas de color, estadísticas (media, covarianza, elipses).
 * Regla de plantilla: los datos que genera son genéricos de ejemplo.
 */
(function (global) {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";

  /* ---------- RNG con semilla ---------- */
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function normal(rng) {
    var u1 = Math.max(rng(), 1e-9), u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }

  /* ---------- nubes de puntos (ejemplo, ejes: espera s vs duración min) ---------- */
  // Mezcla de gaussianas: cada componente {mx, my, sx, sy, rho, w, n}
  function mezcla(rng, comps) {
    var pts = [], i, j, c, u, z1, z2, x, y;
    for (i = 0; i < comps.length; i++) {
      c = comps[i];
      for (j = 0; j < c.n; j++) {
        u = rng();
        z1 = normal(rng); z2 = normal(rng);
        x = c.mx + c.sx * z1;
        y = c.my + c.sy * (c.rho * z1 + Math.sqrt(Math.max(0, 1 - c.rho * c.rho)) * z2);
        pts.push({ x: x, y: y, g: c.g || 0 });
      }
    }
    return pts;
  }

  /* ---------- KDE 2D ---------- */
  // pts: [{x,y}]; dominio x0..x1, y0..y1; nx, ny celdas; h ancho de banda.
  // Devuelve {grid: Float64Array(nx*ny) indexado [iy*nx+ix], nx, ny, x0,x1,y0,y1,h}
  function kde2d(pts, x0, x1, y0, y1, nx, ny, h) {
    var grid = new Float64Array(nx * ny);
    var n = pts.length, norm = 1 / (n * h * h * 2 * Math.PI);
    var dx = (x1 - x0) / nx, dy = (y1 - y0) / ny;
    var r = 3 * h; // radio de truncado del núcleo
    var ix, iy, i, cx, cy, gx, gy, ddx, ddy, d2;
    var ix0, ix1, iy0, iy1;
    for (i = 0; i < n; i++) {
      cx = (pts[i].x - x0) / dx; cy = (pts[i].y - y0) / dy;
      ix0 = Math.max(0, Math.floor(cx - r / dx)); ix1 = Math.min(nx - 1, Math.ceil(cx + r / dx));
      iy0 = Math.max(0, Math.floor(cy - r / dy)); iy1 = Math.min(ny - 1, Math.ceil(cy + r / dy));
      for (iy = iy0; iy <= iy1; iy++) {
        gy = y0 + (iy + 0.5) * dy;
        for (ix = ix0; ix <= ix1; ix++) {
          gx = x0 + (ix + 0.5) * dx;
          ddx = (gx - pts[i].x) / h; ddy = (gy - pts[i].y) / h;
          d2 = ddx * ddx + ddy * ddy;
          if (d2 <= 9) grid[iy * nx + ix] += Math.exp(-0.5 * d2);
        }
      }
    }
    for (i = 0; i < nx * ny; i++) grid[i] *= norm;
    return { grid: grid, nx: nx, ny: ny, x0: x0, x1: x1, y0: y0, y1: y1, h: h };
  }
  function kdeMax(k) {
    var m = 0, i;
    for (i = 0; i < k.grid.length; i++) if (k.grid[i] > m) m = k.grid[i];
    return m;
  }
  // Niveles por cuantiles de los valores de la rejilla (p. ej. [.1,.25,.5,.75,.9])
  function nivelesCuantil(k, qs) {
    var vals = Array.prototype.slice.call(k.grid).sort(function (a, b) { return a - b; });
    return qs.map(function (q) {
      var i = Math.min(vals.length - 1, Math.floor(q * vals.length));
      return vals[i];
    }).filter(function (v, i, a) { return v > 0 && a.indexOf(v) === i; });
  }
  function interpolar(a, b) {
    var g = a.grid, nx = a.nx, ny = a.ny, out = new Float64Array(nx * ny), i;
    for (i = 0; i < nx * ny; i++) out[i] = a.grid[i] + (b.grid[i] - a.grid[i]) * a.t;
    return { grid: out, nx: nx, ny: ny, x0: a.x0, x1: a.x1, y0: a.y0, y1: a.y1, h: a.h };
  }

  /* ---------- Marching squares: isolíneas encadenadas ---------- */
  // Devuelve polilíneas en coordenadas de datos: [{pts:[[x,y],...], cerrado:bool}]
  function isolineas(k, nivel) {
    var g = k.grid, nx = k.nx, ny = k.ny;
    var dx = (k.x1 - k.x0) / nx, dy = (k.y1 - k.y0) / ny;
    function val(ix, iy) { return g[iy * nx + ix]; }
    function interpX(ix, iy, t) { // punto sobre la arista horizontal entre (ix,iy)-(ix+1,iy)
      var v0 = val(ix, iy), v1 = val(ix + 1, iy);
      var f = v1 === v0 ? 0.5 : (nivel - v0) / (v1 - v0);
      return [k.x0 + (ix + f) * dx, k.y0 + (iy + 0.5) * dy];
    }
    function interpY(ix, iy, t) { // punto sobre la arista vertical entre (ix,iy)-(ix,iy+1)
      var v0 = val(ix, iy), v1 = val(ix, iy + 1);
      var f = v1 === v0 ? 0.5 : (nivel - v0) / (v1 - v0);
      return [k.x0 + (ix + 0.5) * dx, k.y0 + (iy + f) * dy];
    }
    var segs = []; // [p1, p2]
    var ix, iy, a, b, c, d, idx, p;
    for (iy = 0; iy < ny - 1; iy++) {
      for (ix = 0; ix < nx - 1; ix++) {
        a = val(ix, iy) >= nivel ? 1 : 0;       // abajo-izquierda
        b = val(ix + 1, iy) >= nivel ? 1 : 0;   // abajo-derecha
        c = val(ix + 1, iy + 1) >= nivel ? 1 : 0; // arriba-derecha
        d = val(ix, iy + 1) >= nivel ? 1 : 0;   // arriba-izquierda
        idx = a | (b << 1) | (c << 2) | (d << 3);
        if (idx === 0 || idx === 15) continue;
        // aristas: 0=abajo (a-b), 1=derecha (b-c), 2=arriba (d-c), 3=izquierda (a-d)
        var e0 = interpX(ix, iy), e1 = interpY(ix + 1, iy),
            e2 = interpX(ix, iy + 1), e3 = interpY(ix, iy);
        switch (idx) {
          case 1: case 14: segs.push([e3, e0]); break;
          case 2: case 13: segs.push([e0, e1]); break;
          case 3: case 12: segs.push([e3, e1]); break;
          case 4: case 11: segs.push([e1, e2]); break;
          case 5: segs.push([e3, e0]); segs.push([e1, e2]); break;
          case 6: case 9: segs.push([e0, e2]); break;
          case 7: case 8: segs.push([e3, e2]); break;
          case 10: segs.push([e0, e1]); segs.push([e3, e2]); break;
        }
      }
    }
    // Encadenar segmentos por extremos coincidentes (clave redondeada)
    function clave(pt) { return pt[0].toFixed(4) + "," + pt[1].toFixed(4); }
    var mapa = {}, i;
    for (i = 0; i < segs.length; i++) {
      var k1 = clave(segs[i][0]), k2 = clave(segs[i][1]);
      (mapa[k1] = mapa[k1] || []).push(i);
      (mapa[k2] = mapa[k2] || []).push(i);
    }
    var usado = new Array(segs.length).fill(false);
    var lineas = [];
    for (i = 0; i < segs.length; i++) {
      if (usado[i]) continue;
      usado[i] = true;
      var pts = [segs[i][0], segs[i][1]];
      var cerrado = false, j, ext, cand, s;
      // extender hacia adelante
      while (true) {
        ext = pts[pts.length - 1];
        if (clave(ext) === clave(pts[0]) && pts.length > 2) { cerrado = true; break; }
        cand = (mapa[clave(ext)] || []).filter(function (si) { return !usado[si]; });
        if (!cand.length) break;
        s = segs[cand[0]]; usado[cand[0]] = true;
        pts.push(clave(s[0]) === clave(ext) ? s[1] : s[0]);
      }
      // extender hacia atrás
      while (!cerrado) {
        ext = pts[0];
        cand = (mapa[clave(ext)] || []).filter(function (si) { return !usado[si]; });
        if (!cand.length) break;
        s = segs[cand[0]]; usado[cand[0]] = true;
        pts.unshift(clave(s[0]) === clave(ext) ? s[1] : s[0]);
        if (clave(pts[0]) === clave(pts[pts.length - 1]) && pts.length > 2) { cerrado = true; break; }
      }
      lineas.push({ pts: pts, cerrado: cerrado });
    }
    return lineas;
  }

  // Suavizado de Chaikin (recorte de esquinas): quita el diente de sierra
  // de la rejilla sin mover el dato. Dos pasadas para curvas cerradas.
  function suavizar(pts, cerrado) {
    var n = pts.length, i, a, b, out = [];
    var lim = cerrado ? n : n - 1;
    for (i = 0; i < lim; i++) {
      a = pts[i]; b = pts[(i + 1) % n];
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
      out.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    if (!cerrado) { out.unshift(pts[0]); out.push(pts[n - 1]); }
    return out;
  }

  // Path SVG de una polilínea en coordenadas de píxel
  function pathDe(linea, px, py, cerrar) {
    var pts = linea.pts;
    if (pts.length > 3) {
      pts = suavizar(pts, linea.cerrado);
      pts = suavizar(pts, linea.cerrado);
    }
    var d = "";
    pts.forEach(function (p, i) {
      d += (i === 0 ? "M" : "L") + px(p[0]).toFixed(1) + " " + py(p[1]).toFixed(1) + " ";
    });
    if (cerrar && linea.cerrado) d += "Z";
    return d;
  }

  /* ---------- Bandas rellenas: raster de la densidad en canvas ---------- */
  // Pinta la rejilla en un canvas (una celda = un rectángulo), con rampa de
  // color por nivel; el escalado con suavizado del navegador redondea los bordes.
  function pintarBandas(canvas, k, niveles, colores) {
    var ctx = canvas.getContext("2d");
    var nx = k.nx, ny = k.ny;
    canvas.width = nx; canvas.height = ny;
    var img = ctx.createImageData(nx, ny);
    var g = k.grid, i, v, b, col, rgba;
    for (i = 0; i < nx * ny; i++) {
      v = g[i];
      b = 0;
      while (b < niveles.length && v >= niveles[b]) b++;
      col = colores[Math.min(b, colores.length - 1)];
      rgba = hexARgb(col);
      // y invertida: la fila 0 de la rejilla es la de abajo
      var y = ny - 1 - Math.floor(i / nx), x = i % nx;
      var o = (y * nx + x) * 4;
      img.data[o] = rgba[0]; img.data[o + 1] = rgba[1]; img.data[o + 2] = rgba[2];
      img.data[o + 3] = b === 0 ? 0 : 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  function hexARgb(hex) {
    var h = hex.replace("#", "");
    if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  // Rampa azul claro -> azul intenso (para bandas de densidad)
  var RAMPA_AZUL = ["#eef4fc", "#d3e3f7", "#a9c6ee", "#7ba7e2", "#4a86d2", "#2a78d6", "#14466B"];
  var RAMPA_CALOR = ["#f7f3e8", "#f9e3a1", "#f5c65b", "#eda100", "#eb6834", "#c2410c", "#7c2d12"];

  /* ---------- Estadística bivariada ---------- */
  function mediaCov(pts) {
    var n = pts.length, mx = 0, my = 0, i;
    for (i = 0; i < n; i++) { mx += pts[i].x; my += pts[i].y; }
    mx /= n; my /= n;
    var sxx = 0, syy = 0, sxy = 0;
    for (i = 0; i < n; i++) {
      var dx = pts[i].x - mx, dy = pts[i].y - my;
      sxx += dx * dx; syy += dy * dy; sxy += dx * dy;
    }
    return { mx: mx, my: my, sxx: sxx / (n - 1), syy: syy / (n - 1), sxy: sxy / (n - 1), n: n };
  }
  // Parámetros de la elipse de confianza (chi2 con 2 gl): radio y ángulo
  function elipse(cov, chi2) {
    var tr = cov.sxx + cov.syy;
    var det = cov.sxx * cov.syy - cov.sxy * cov.sxy;
    var disc = Math.sqrt(Math.max(0, tr * tr / 4 - det));
    var l1 = tr / 2 + disc, l2 = Math.max(0.0001, tr / 2 - disc);
    var ang = 0.5 * Math.atan2(2 * cov.sxy, cov.sxx - cov.syy);
    return { mx: cov.mx, my: cov.my, rx: Math.sqrt(chi2 * l1), ry: Math.sqrt(chi2 * l2), ang: ang };
  }
  // Distancia de Mahalanobis al centro
  function mahal(pts, cov) {
    var det = cov.sxx * cov.syy - cov.sxy * cov.sxy;
    var ix = cov.syy / det, iy = cov.sxx / det, ixy = -cov.sxy / det;
    return pts.map(function (p) {
      var dx = p.x - cov.mx, dy = p.y - cov.my;
      return Math.sqrt(Math.max(0, ix * dx * dx + 2 * ixy * dx * dy + iy * dy * dy));
    });
  }
  // Convex hull (monotone chain), puntos {x,y} -> polígono
  function casco(pts) {
    var p = pts.slice().sort(function (a, b) { return a.x - b.x || a.y - b.y; });
    function cruz(o, a, b) { return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); }
    var inf = [], sup = [], i, t;
    for (i = 0; i < p.length; i++) {
      while (inf.length >= 2 && cruz(inf[inf.length - 2], inf[inf.length - 1], p[i]) <= 0) inf.pop();
      inf.push(p[i]);
    }
    for (i = p.length - 1; i >= 0; i--) {
      while (sup.length >= 2 && cruz(sup[sup.length - 2], sup[sup.length - 1], p[i]) <= 0) sup.pop();
      sup.push(p[i]);
    }
    inf.pop(); sup.pop();
    return inf.concat(sup);
  }
  // KDE 1D gaussiana (para marginales)
  function kde1d(vals, h, xs) {
    var n = vals.length, inv = 1 / (n * h * Math.sqrt(2 * Math.PI));
    return xs.map(function (x) {
      var s = 0;
      for (var i = 0; i < n; i++) { var u = (x - vals[i]) / h; s += Math.exp(-0.5 * u * u); }
      return s * inv;
    });
  }
  function silverman1d(vals) {
    var n = vals.length, m = vals.reduce(function (s, v) { return s + v; }, 0) / n;
    var sd = Math.sqrt(vals.reduce(function (s, v) { return s + (v - m) * (v - m); }, 0) / (n - 1));
    return 1.06 * sd * Math.pow(n, -0.2);
  }

  /* ---------- SVG helpers ---------- */
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function ejes(g, px, py, X0, X1, Y0, Y1, ticksX, ticksY, L, R, T, B) {
    ticksX.forEach(function (v) {
      el("line", { x1: px(v), y1: T, x2: px(v), y2: B, "class": "grid" }, g);
      var t = el("text", { x: px(v), y: B + 16, "text-anchor": "middle", "class": "axis" }, g);
      t.textContent = v;
    });
    ticksY.forEach(function (v) {
      el("line", { x1: L, y1: py(v), x2: R, y2: py(v), "class": "grid" }, g);
      var t = el("text", { x: L - 8, y: py(v) + 4, "text-anchor": "end", "class": "axis" }, g);
      t.textContent = v;
    });
    el("line", { x1: L, y1: B, x2: R, y2: B, stroke: "#dbe4ef" }, g);
    el("line", { x1: L, y1: T, x2: L, y2: B, stroke: "#dbe4ef" }, g);
  }
  function reducido() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  // Pausa/resume de un loop rAF cuando la pestaña se oculta
  function ciclo(fn) {
    var id = null, parado = false;
    function tick(ts) { if (!parado) { fn(ts); id = requestAnimationFrame(tick); } }
    function arrancar() { if (id === null && !document.hidden) id = requestAnimationFrame(tick); }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { parado = true; if (id) cancelAnimationFrame(id); id = null; }
      else { parado = false; arrancar(); }
    });
    arrancar();
    return { detener: function () { parado = true; if (id) cancelAnimationFrame(id); id = null; } };
  }

  global.ContornoKit = {
    mulberry32: mulberry32, normal: normal, mezcla: mezcla,
    kde2d: kde2d, kdeMax: kdeMax, nivelesCuantil: nivelesCuantil, interpolar: interpolar,
    isolineas: isolineas, pathDe: pathDe,
    pintarBandas: pintarBandas, RAMPA_AZUL: RAMPA_AZUL, RAMPA_CALOR: RAMPA_CALOR,
    mediaCov: mediaCov, elipse: elipse, mahal: mahal, casco: casco,
    kde1d: kde1d, silverman1d: silverman1d,
    el: el, ejes: ejes, reducido: reducido, ciclo: ciclo
  };
})(window);
