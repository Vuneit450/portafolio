/* Tema Navidad para Bino + personajes (TikTok / GMF / Total Play).
 * Solo presentación: no toca datos, preguntas del examen, intentos, guardas,
 * KPIs ni el codec AV2-. No hay música ni sonido.
 *
 * Contrato compartido de temas:
 *   - Llave localStorage: 'piso.tema.v1' ('general' | 'navidad' | 'ano-nuevo'
 *     | 'dia-de-muertos'). El tema sigue al usuario entre Portada, Piso y Bino.
 *   - Expone window.TEMA_NAVIDAD con aplicar() y quitar().
 *   - Interruptor visible (píldora fija abajo a la izquierda, nunca tapa el
 *     botón de Bino que vive abajo a la derecha ni el panel).
 *
 * Qué viste de Navidad:
 *   - Chat (#bino-panel) y examen (#bino-examen / #ex-card): marco dorado,
 *     paleta rojo/verde, guirnalda de luces parpadeantes arriba y nieve sutil
 *     (canvas ligero, sin robar clics).
 *   - Personajes (.pj, los 4 del comité: Don Billetón, Don Pesos, Lina,
 *     Sofi): gorro de Santa + bufanda en SVG procedural (estilo plano del
 *     catálogo ampliado, nunca assets copiados). Van dentro de .pj, así que
 *     siguen el giro 3D del personaje y sobreviven al cambio de pose; si el
 *     anfitrión reconstruye el personaje, un MutationObserver los reinyecta.
 *   - El examen solo cambia de ropa: las preguntas, las cifras, los intentos
 *     y el flujo (nombre → confirmar → preguntas → resultado) no se tocan.
 *
 * Uso en la Portada real (las 3 son iguales en esto):
 *   <link rel="stylesheet" href=".../tema-navidad-bino.css">
 *   <script src=".../tema-navidad-bino.js" defer></script>
 *   El módulo se auto-inicia: si piso.tema.v1 es 'navidad', aplica solo.
 *   Ganchos que usa (ya existen en la Portada): #bino-panel, #bino-messages,
 *   #bino-examen, #ex-card, .pj (lo construye BinoPersonajes.init).
 */
(function (global) {
  'use strict';

  var LLAVE = 'piso.tema.v1';
  var TEMA = 'navidad';
  var GENERAL = 'general';

  var COLORES_LUCES = ['#E23B3B', '#E8A90C', '#2FA84F', '#FFFFFF'];
  var N_LUCES_PANEL = 16;
  var N_LUCES_EXAMEN = 14;

  /* Gorro de Santa (procedural, plano). viewBox 200x80. */
  var SVG_GORRO =
    '<svg class="tn-gorro" viewBox="0 0 200 80" aria-hidden="true">' +
    '<path d="M10,58 C26,18 70,6 118,10 C150,13 176,30 186,52 L186,58 L10,58 Z" fill="#C1272D"/>' +
    '<path d="M40,52 C52,28 84,16 112,16" fill="none" stroke="#8E1B20" stroke-width="4" stroke-linecap="round" opacity="0.45"/>' +
    '<path d="M70,54 C82,34 108,24 132,26" fill="none" stroke="#8E1B20" stroke-width="4" stroke-linecap="round" opacity="0.3"/>' +
    '<rect x="6" y="54" width="188" height="18" rx="9" fill="#FFF7E8" stroke="#D8C9A8" stroke-width="2"/>' +
    '<circle cx="100" cy="63" r="4" fill="#E8A90C"/>' +
    '<circle class="tn-pompon" cx="186" cy="30" r="11" fill="#FFF7E8" stroke="#D8C9A8" stroke-width="2"/>' +
    '</svg>';

  /* Bufanda (procedural, plana). viewBox 200x64. */
  var SVG_BUFANDA =
    '<svg class="tn-bufanda" viewBox="0 0 200 64" aria-hidden="true">' +
    '<rect x="2" y="6" width="196" height="22" rx="11" fill="#C1272D"/>' +
    '<rect x="30" y="6" width="6" height="22" fill="#E8A90C"/>' +
    '<rect x="164" y="6" width="6" height="22" fill="#E8A90C"/>' +
    '<rect x="88" y="24" width="14" height="34" rx="7" fill="#C1272D" transform="rotate(-6 95 40)"/>' +
    '<rect x="98" y="24" width="14" height="34" rx="7" fill="#C1272D" transform="rotate(6 105 40)"/>' +
    '<rect x="88" y="50" width="14" height="8" fill="#E8A90C" transform="rotate(-6 95 54)"/>' +
    '<rect x="98" y="50" width="14" height="8" fill="#E8A90C" transform="rotate(6 105 54)"/>' +
    '<circle cx="100" cy="17" r="12" fill="#8E1B20" stroke="#6E1418" stroke-width="2"/>' +
    '</svg>';

  var aplicado = false;
  var rafId = null;
  var framesNieve = 0;
  var nieves = []; /* {canvas, ctx, flakes, w, h} */
  var observador = null;
  var observadorProgramado = false;
  var interruptor = null;

  function $(s, r) { return (r || document).querySelector(s); }
  function $all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  function leerTema() {
    try { return global.localStorage.getItem(LLAVE) || GENERAL; } catch (e) { return GENERAL; }
  }
  function guardarTema(v) {
    try { global.localStorage.setItem(LLAVE, v); } catch (e) { /* opcional */ }
  }
  function movimientoReducido() {
    try {
      return global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) { return false; }
  }

  /* ---------- guirnalda de luces ---------- */
  function crearLuces(n) {
    var tira = document.createElement('div');
    tira.className = 'tn-luces';
    tira.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < n; i++) {
      var b = document.createElement('i');
      b.style.setProperty('--c', COLORES_LUCES[i % COLORES_LUCES.length]);
      b.style.setProperty('--d', (i * 0.13).toFixed(2) + 's');
      tira.appendChild(b);
    }
    return tira;
  }
  function inyectarLuces() {
    var panel = $('#bino-panel');
    if (panel && !panel.querySelector(':scope > .tn-luces')) {
      panel.insertBefore(crearLuces(N_LUCES_PANEL), panel.firstChild);
    }
    var card = $('#ex-card');
    if (card && !card.querySelector(':scope > .tn-luces')) {
      card.insertBefore(crearLuces(N_LUCES_EXAMEN), card.firstChild);
    }
  }

  /* ---------- nieve sutil ---------- */
  function dimensionarNieve(n) {
    var dpr = Math.min(global.devicePixelRatio || 1, 1.5);
    var w = n.canvas.clientWidth, h = n.canvas.clientHeight;
    if (!w || !h) return;
    n.canvas.width = Math.round(w * dpr);
    n.canvas.height = Math.round(h * dpr);
    n.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    n.w = w; n.h = h;
    var total = Math.max(12, Math.min(40, Math.round((w * h) / 9000)));
    n.flakes = [];
    for (var i = 0; i < total; i++) {
      n.flakes.push({
        x: Math.random() * w, y: Math.random() * h,
        r: 1 + Math.random() * 1.6,
        vy: 0.25 + Math.random() * 0.55,
        fase: Math.random() * Math.PI * 2,
        amp: 0.3 + Math.random() * 0.7
      });
    }
  }
  function inyectarNieve() {
    nieves = nieves.filter(function (n) { return n.canvas.isConnected; });
    [['#bino-panel'], ['#ex-card']].forEach(function (sel) {
      var cont = $(sel[0]);
      if (!cont) return;
      var cs = global.getComputedStyle(cont);
      if (cs.position === 'static') cont.style.position = 'relative';
      if (!cont.querySelector(':scope > canvas.tn-nieve')) {
        var c = document.createElement('canvas');
        c.className = 'tn-nieve';
        c.setAttribute('aria-hidden', 'true');
        cont.appendChild(c);
        var n = { canvas: c, ctx: c.getContext('2d'), flakes: [], w: 0, h: 0 };
        nieves.push(n);
        dimensionarNieve(n);
      }
    });
  }
  function tickNieve() {
    rafId = null;
    if (!aplicado) return;
    framesNieve++;
    var t = Date.now() / 1000;
    nieves.forEach(function (n) {
      if (!n.canvas.isConnected || !n.w) return;
      var ctx = n.ctx;
      ctx.clearRect(0, 0, n.w, n.h);
      n.flakes.forEach(function (f) {
        f.y += f.vy;
        f.x += Math.sin(t + f.fase) * f.amp * 0.4;
        if (f.y > n.h + 4) { f.y = -4; f.x = Math.random() * n.w; }
        if (f.x < -4) f.x = n.w + 4;
        if (f.x > n.w + 4) f.x = -4;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        /* Blanco azulado + sombra suave: se ve también sobre el crema
         * del panel, no solo sobre el encabezado oscuro. */
        ctx.fillStyle = 'rgba(226, 238, 250, 0.95)';
        ctx.shadowColor = 'rgba(20, 70, 107, 0.25)';
        ctx.shadowBlur = 3;
        ctx.fill();
        ctx.shadowBlur = 0;
      });
    });
    rafId = global.requestAnimationFrame(tickNieve);
  }
  function arrancarNieve() {
    if (movimientoReducido()) return;
    if (rafId != null) return;
    rafId = global.requestAnimationFrame(tickNieve);
  }
  function pararNieve() {
    if (rafId != null) { global.cancelAnimationFrame(rafId); rafId = null; }
  }

  /* ---------- gorro + bufanda en cada personaje ---------- */
  function vestirPersonaje(pj) {
    if (!pj.querySelector(':scope > .tn-gorro')) {
      var tmp = document.createElement('div');
      tmp.innerHTML = SVG_GORRO;
      pj.appendChild(tmp.firstChild);
    }
    if (!pj.querySelector(':scope > .tn-bufanda')) {
      var tmp2 = document.createElement('div');
      tmp2.innerHTML = SVG_BUFANDA;
      pj.appendChild(tmp2.firstChild);
    }
  }
  function inyectarPersonajes() {
    $all('.pj').forEach(vestirPersonaje);
  }

  /* ---------- re-inyección cuando el anfitrión reconstruye el DOM ---------- */
  function inyectarTodo() {
    inyectarLuces();
    inyectarNieve();
    inyectarPersonajes();
  }
  function observar() {
    if (observador || !global.MutationObserver || !document.body) return;
    observador = new global.MutationObserver(function () {
      if (observadorProgramado) return;
      observadorProgramado = true;
      setTimeout(function () { observadorProgramado = false; if (aplicado) inyectarTodo(); }, 60);
    });
    observador.observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- interruptor ---------- */
  function actualizarInterruptor() {
    if (!interruptor) return;
    interruptor.textContent = aplicado ? '\u2726 General' : '\uD83C\uDF84 Navidad';
    interruptor.setAttribute('aria-pressed', aplicado ? 'true' : 'false');
    interruptor.title = aplicado ? 'Quitar el tema de Navidad (volver a General)' : 'Poner el tema de Navidad';
  }
  function montarInterruptor() {
    if (interruptor || !document.body) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tn-interruptor';
    b.addEventListener('click', function () { alternar(); });
    document.body.appendChild(b);
    interruptor = b;
    actualizarInterruptor();
  }

  /* ---------- API pública ---------- */
  function aplicar() {
    if (aplicado) { inyectarTodo(); return; }
    aplicado = true;
    document.documentElement.classList.add('tema-navidad');
    inyectarTodo();
    observar();
    arrancarNieve();
    actualizarInterruptor();
    guardarTema(TEMA);
  }
  function quitar() {
    if (!aplicado) return;
    aplicado = false;
    pararNieve();
    document.documentElement.classList.remove('tema-navidad');
    $all('.tn-luces, canvas.tn-nieve, .tn-gorro, .tn-bufanda').forEach(function (el) {
      if (el.parentNode) el.parentNode.removeChild(el);
    });
    nieves = [];
    if (observador) { observador.disconnect(); observador = null; }
    actualizarInterruptor();
    guardarTema(GENERAL);
  }
  function alternar() { if (aplicado) quitar(); else aplicar(); }

  function init() {
    montarInterruptor();
    var tema = leerTema();
    var param = null;
    try { param = new global.URLSearchParams(global.location.search).get('tema'); } catch (e) { /* sin URL */ }
    if (tema === TEMA || param === TEMA) aplicar();
    global.addEventListener('resize', function () {
      if (!aplicado) return;
      nieves.forEach(dimensionarNieve);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  global.TEMA_NAVIDAD = {
    aplicar: aplicar,
    quitar: quitar,
    alternar: alternar,
    estaAplicado: function () { return aplicado; },
    refrescar: function () { if (aplicado) inyectarTodo(); },
    LLAVE: LLAVE,
    _debug: function () {
      return {
        aplicado: aplicado,
        gorros: $all('.tn-gorro').length,
        bufandas: $all('.tn-bufanda').length,
        luces: $all('.tn-luces i').length,
        nieves: nieves.length,
        framesNieve: framesNieve,
        temaGuardado: leerTema()
      };
    }
  };
})(window);
