/* MAPA DE CALOR — piso 3D de Inter (A11, 2026-12-03) — v1.0.0.
   Módulo aparte (ruta de repo: piso-3d/herramientas/mapa-calor.js).
   Capa APAGADA por defecto, botón 🔥 junto a «Vista general» (decisión de
   Jonathan 2026-12-03 19:52). Solo presentación: no toca cifras, misiones,
   guardas, TV, fichas ni el bucle de render.
   Técnica (la misma que el piso ya usa): un plano transparente a y≈0,04
   sobre las alfombras, PlaneGeometry(ROOM.w, ROOM.d) + MeshBasicMaterial
   con CanvasTexture (helper lienzo() del piso no es global: aquí se crea
   el canvas a mano) + AdditiveBlending; el pulso se anima solo con
   material.opacity en un callback ANIM (sin re-subir la textura); la
   textura se redibuja solo al cambiar el dato o el modo.
   Modos: 'ns' (color = NS, brillo/tamaño = atendidas), 'vol' (solo
   volumen, azul), 'dem' (solo demoras >20 s, rojo). Umbrales del HUD:
   verde NS ≥95, ámbar 90–94, rojo <90. Sin dato (NS null): sin halo.
   Orientación del canvas: con flipY (default de CanvasTexture) la fila
   superior del canvas es v=1 = mundo -z, así que py=(z+D/2)/D*H, igual
   que la demo (aviso-mapa-calor-inter/demo-mapa-calor.html).
   Uso desde el piso: MAPA_CALOR.crear({THREE,mundo,ROOM,ANIM,agentes})
   tras construir(); MAPA_CALOR.encender()/apagar()/setModo(m) desde el
   botón; MAPA_CALOR.redibujar() tras refresco horario o cambio de
   periodo. encender() antes de crear() solo guarda el estado. */
(function () {
'use strict';
var VERSION = '1.0.0';
var COL = { verde: '#3fb56b', ambar: '#f2b632', rojo: '#e5534b', vol: '#38bdf8' };
var st = {
  on: false, modo: 'ns', creado: false,
  THREE: null, mundo: null, ROOM: null, ANIM: null, agentes: null,
  canvas: null, ctx: null, tex: null, mat: null, mesh: null,
  rampaT0: null, animFn: null, maxAt: 1,
  conteo: { verde: 0, ambar: 0, rojo: 0, sinDato: 0 }
};
function colorNS(ns) { return ns >= 95 ? COL.verde : ns >= 90 ? COL.ambar : COL.rojo; }
function rgba(hex, a) {
  var n = parseInt(hex.slice(1), 16);
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
}
function dibujar() {
  if (!st.ctx || !st.agentes || !st.ROOM) return;
  var g = st.ctx, W = st.canvas.width, H = st.canvas.height;
  g.clearRect(0, 0, W, H);
  var c = { verde: 0, ambar: 0, rojo: 0, sinDato: 0 };
  var maxAt = 1;
  st.agentes.forEach(function (o) {
    var a = o.a;
    if (a && typeof a.atendidas === 'number') maxAt = Math.max(maxAt, a.atendidas);
  });
  st.maxAt = maxAt;
  var pxPorU = W / st.ROOM.w;
  st.agentes.forEach(function (o) {
    if (!o.g || !o.g.visible) return; /* halo solo donde se ve el escritorio */
    var a = o.a || {};
    var ns = (typeof a.ns === 'number') ? a.ns : null;
    var at = a.atendidas || 0, dem = a.demoradas || 0;
    if (ns == null) { c.sinDato++; return; }
    var col, al, r;
    if (st.modo === 'vol') { col = COL.vol; al = 0.15 + 0.6 * (at / maxAt); r = 1.45 + 2.7 * (at / maxAt); }
    else if (st.modo === 'dem') {
      if (!dem) return;
      col = COL.rojo; al = 0.35 + 0.15 * dem; r = 2.1 + 0.8 * dem;
    } else { col = colorNS(ns); al = 0.18 + 0.55 * (at / maxAt); r = 1.7 + 2.7 * (at / maxAt); }
    if (st.modo === 'ns') { if (ns >= 95) c.verde++; else if (ns >= 90) c.ambar++; else c.rojo++; }
    var px = (o.g.position.x + st.ROOM.w / 2) / st.ROOM.w * W;
    var py = (o.g.position.z + st.ROOM.d / 2) / st.ROOM.d * H;
    var rp = r * pxPorU;
    var gr = g.createRadialGradient(px, py, 1, px, py, rp);
    gr.addColorStop(0, rgba(col, al));
    gr.addColorStop(0.55, rgba(col, al * 0.45));
    gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr;
    g.beginPath(); g.arc(px, py, rp, 0, 7); g.fill();
  });
  st.conteo = c;
  if (st.tex) st.tex.needsUpdate = true;
}
function crear(ctx) {
  ctx = ctx || {};
  var THREE = ctx.THREE || (typeof window !== 'undefined' ? window.THREE : null);
  if (!THREE || !ctx.mundo || !ctx.ROOM || !ctx.agentes) return false;
  st.THREE = THREE; st.mundo = ctx.mundo; st.ROOM = ctx.ROOM;
  st.ANIM = ctx.ANIM || null; st.agentes = ctx.agentes;
  if (st.mesh) { dibujar(); return true; }
  st.canvas = document.createElement('canvas');
  st.canvas.width = 1024; st.canvas.height = 640;
  st.ctx = st.canvas.getContext('2d');
  st.tex = new THREE.CanvasTexture(st.canvas);
  st.tex.anisotropy = 4;
  st.mat = new THREE.MeshBasicMaterial({
    map: st.tex, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0
  });
  st.mesh = new THREE.Mesh(new THREE.PlaneGeometry(st.ROOM.w, st.ROOM.d), st.mat);
  st.mesh.rotation.x = -Math.PI / 2;
  st.mesh.position.set(0, 0.04, 0);
  st.mesh.renderOrder = 2;
  st.mesh.visible = st.on;
  st.mundo.add(st.mesh);
  dibujar();
  if (Array.isArray(st.ANIM) && !st.animFn) {
    st.animFn = function (t) {
      if (!st.mesh || !st.mat) return;
      if (!st.on) { st.mat.opacity = 0; return; }
      if (st.rampaT0 == null) st.rampaT0 = t;
      var rampa = Math.min(1, (t - st.rampaT0) / 1.2); /* encendido ~1,2 s, tipo «dispatch» */
      st.mat.opacity = rampa * (0.72 + 0.28 * Math.sin(t * 2.2));
    };
    st.ANIM.push(st.animFn);
  }
  st.creado = true;
  return true;
}
function encender() {
  st.on = true; st.rampaT0 = null;
  if (st.mesh) st.mesh.visible = true;
}
function apagar() {
  st.on = false;
  if (st.mesh) st.mesh.visible = false;
  if (st.mat) st.mat.opacity = 0;
}
function setModo(m) {
  st.modo = (m === 'vol' || m === 'dem') ? m : 'ns';
  dibujar();
}
var MAPA_CALOR = {
  version: VERSION,
  crear: crear,
  encender: encender,
  apagar: apagar,
  setModo: setModo,
  redibujar: dibujar,
  get encendido() { return st.on; },
  get modo() { return st.modo; },
  get creado() { return st.creado; },
  debug: function () {
    return {
      version: VERSION, on: st.on, modo: st.modo, creado: st.creado,
      halos: st.conteo, maxAtendidas: st.maxAt,
      agentes: st.agentes ? st.agentes.length : 0,
      room: st.ROOM ? { w: +st.ROOM.w.toFixed(1), d: +st.ROOM.d.toFixed(1) } : null
    };
  }
};
if (typeof window !== 'undefined') window.MAPA_CALOR = MAPA_CALOR;
if (typeof module !== 'undefined' && module.exports) module.exports = MAPA_CALOR;
})();
