/* ==========================================================================
   TEMA NAVIDAD — Portadas ×3 (TikTok / GMF / Total Play)
   Módulo portable de presentación. NO toca datos, cifras, misiones,
   guardas, semáforo, KPIs, desbloqueables, exámenes ni el codec AV2-.
   Sin música ni sonido. Sin tocar el repo, Tableau ni Inter.

   Contrato compartido (proyecto de temas):
     - Llave localStorage: "piso.tema.v1"
       ("general" | "navidad" | "ano-nuevo" | "dia-de-muertos")
     - Expone window.TEMA_NAVIDAD { aplicar(), quitar(), activo() }
     - Interruptor visible que no tapa nada (abajo a la izquierda;
       Bino vive abajo a la derecha).

   Dinámica de Navidad:
     - Nieve cayendo (canvas fijo, pointer-events:none, ~110 copos con
       vaivén; se pausa con la pestaña oculta; sin animación si el
       usuario prefiere reducir movimiento — se dibuja una nevada fija).
     - Guirnalda superior + guirnalda del hero con bombillas que
       parpadean en secuencia (rojo / dorado / verde / blanco).
     - Gorros de Santa (SVG procedural, sin assets copiados) en el
       comité de bienvenida, en los actores del comité que actúa
       (vía MutationObserver) y mini-gorro en la burbuja de Bino.
   ========================================================================== */
(function(){
  "use strict";
  var CLAVE = "piso.tema.v1";
  var TEMA = "navidad";
  var REDUCED = false;
  try{ REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){}

  var COLORES_LUZ = ["#ff5a5a", "#ffd166", "#7bd389", "#ffffff"];

  var raf = 0, canvas = null, ctx = null, copos = [], W = 0, H = 0;
  var observador = null;

  function $(id){ return document.getElementById(id); }
  function temaGuardado(){
    try{ return localStorage.getItem(CLAVE) || "general"; }catch(e){ return "general"; }
  }
  function guardarTema(v){
    try{ localStorage.setItem(CLAVE, v); }catch(e){}
  }

  /* ------------------------------ Nieve -------------------------------- */
  function dimensionar(){
    if(!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.floor(W * dpr); canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function sembrarCopos(){
    copos = [];
    var n = Math.max(60, Math.min(140, Math.floor(W / 12)));
    for(var i = 0; i < n; i++){
      copos.push({
        x: Math.random() * W, y: Math.random() * H,
        r: 1 + Math.random() * 2.6,
        vy: 0.35 + Math.random() * 0.9,
        fase: Math.random() * Math.PI * 2,
        amp: 0.4 + Math.random() * 0.9,
        vel: 0.4 + Math.random() * 0.8,
        op: 0.55 + Math.random() * 0.45
      });
    }
  }
  function dibujarNieve(t){
    if(!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#ffffff";
    for(var i = 0; i < copos.length; i++){
      var c = copos[i];
      c.y += c.vy;
      c.x += Math.sin(t / 1000 * c.vel + c.fase) * c.amp * 0.6;
      if(c.y > H + 4){ c.y = -4; c.x = Math.random() * W; }
      if(c.x < -6) c.x = W + 4; if(c.x > W + 6) c.x = -4;
      ctx.globalAlpha = c.op;
      ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function bucleNieve(t){
    if(!canvas) return;
    if(!document.hidden) dibujarNieve(t || 0);
    raf = requestAnimationFrame(bucleNieve);
  }
  function montarNieve(){
    if(canvas) return;
    canvas = document.createElement("canvas");
    canvas.className = "tema-nieve";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    ctx = canvas.getContext("2d");
    dimensionar(); sembrarCopos();
    window.addEventListener("resize", dimensionar);
    if(REDUCED){ dibujarNieve(0); } /* nevada fija, sin animación */
    else raf = requestAnimationFrame(bucleNieve);
  }
  function desmontarNieve(){
    if(raf) cancelAnimationFrame(raf); raf = 0;
    window.removeEventListener("resize", dimensionar);
    if(canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    canvas = null; ctx = null; copos = [];
  }

  /* --------------------------- Guirnaldas ------------------------------ */
  function construirGuirnalda(clase){
    var g = document.createElement("div");
    g.className = clase;
    g.setAttribute("aria-hidden", "true");
    var cable = document.createElement("div");
    cable.className = "tema-cable";
    g.appendChild(cable);
    var ancho = window.innerWidth || 1200;
    var n = Math.max(24, Math.floor(ancho / 34));
    for(var i = 0; i < n; i++){
      var b = document.createElement("span");
      b.className = "tema-bombilla";
      b.style.left = ((i + 0.5) * (100 / n)) + "%";
      b.style.color = COLORES_LUZ[i % COLORES_LUZ.length];
      b.style.background = COLORES_LUZ[i % COLORES_LUZ.length];
      b.style.animationDelay = ((i % 4) * 0.3) + "s";
      g.appendChild(b);
    }
    return g;
  }
  function montarGuirnaldas(){
    if(document.querySelector(".tema-guirnalda-top")) return;
    document.body.appendChild(construirGuirnalda("tema-guirnalda-top"));
    var hero = document.querySelector(".hero");
    if(hero) hero.insertBefore(construirGuirnalda("tema-guirnalda-hero"), hero.firstChild);
  }
  function desmontarGuirnaldas(){
    var els = document.querySelectorAll(".tema-guirnalda-top, .tema-guirnalda-hero");
    for(var i = 0; i < els.length; i++) els[i].parentNode.removeChild(els[i]);
  }

  /* ------------------------------ Gorros -------------------------------- */
  function ponerGorro(el, mini){
    if(!el || el.querySelector(":scope > .gorro-santa")) return;
    var g = document.createElement("span");
    g.className = "gorro-santa" + (mini ? " mini" : "");
    g.setAttribute("aria-hidden", "true");
    el.appendChild(g);
  }
  function quitarGorros(){
    var els = document.querySelectorAll(".gorro-santa");
    for(var i = 0; i < els.length; i++) els[i].parentNode.removeChild(els[i]);
  }
  function montarGorros(){
    var figs = document.querySelectorAll(".hero-pj");
    for(var i = 0; i < figs.length; i++) ponerGorro(figs[i], false);
    var bino = $("bino-bubble");
    if(bino) ponerGorro(bino, true);
    var capa = $("comite-capa");
    if(capa){
      var actores = capa.querySelectorAll(".comite-actor");
      for(var j = 0; j < actores.length; j++) ponerGorro(actores[j], false);
      if(!observador && window.MutationObserver){
        observador = new MutationObserver(function(mutaciones){
          mutaciones.forEach(function(m){
            m.addedNodes.forEach(function(n){
              if(n.nodeType === 1 && n.classList && n.classList.contains("comite-actor")){
                ponerGorro(n, false);
              }
            });
          });
        });
        observador.observe(capa, { childList: true });
      }
    }
  }

  /* --------------------------- Interruptor ------------------------------ */
  function boton(){
    var b = $("tema-switch");
    if(b) return b;
    b = document.createElement("button");
    b.id = "tema-switch";
    b.className = "tema-switch";
    b.type = "button";
    b.title = "Cambiar tema: General / Navidad";
    b.addEventListener("click", function(){
      if(TEMA_NAVIDAD.activo()) TEMA_NAVIDAD.quitar();
      else TEMA_NAVIDAD.aplicar();
    });
    /* En la barra superior (tras el .spacer): visible y sin tapar nada.
       Sin .topbar, queda fijo abajo a la izquierda como respaldo. */
    var barra = document.querySelector(".topbar");
    var sp = barra && barra.querySelector(".spacer");
    if(barra && sp && sp.nextSibling) barra.insertBefore(b, sp.nextSibling);
    else if(barra) barra.appendChild(b);
    else document.body.appendChild(b);
    return b;
  }
  function pintarBoton(){
    var b = $("tema-switch");
    if(!b) return;
    var on = TEMA_NAVIDAD.activo();
    b.innerHTML = '<span class="tema-dot">' + (on ? "🎄" : "✦") + "</span>" +
      "<span>" + (on ? "Navidad ✓" : "Tema: General") + "</span>";
  }

  /* --------------------------- API pública ------------------------------ */
  var TEMA_NAVIDAD = {
    aplicar: function(){
      document.documentElement.classList.add("tema-navidad");
      guardarTema(TEMA);
      montarNieve(); montarGuirnaldas(); montarGorros();
      pintarBoton();
    },
    quitar: function(){
      document.documentElement.classList.remove("tema-navidad");
      guardarTema("general");
      desmontarNieve(); desmontarGuirnaldas(); quitarGorros();
      if(observador){ observador.disconnect(); observador = null; }
      pintarBoton();
    },
    activo: function(){
      return document.documentElement.classList.contains("tema-navidad");
    }
  };
  window.TEMA_NAVIDAD = TEMA_NAVIDAD;

  function iniciar(){
    boton();
    if(temaGuardado() === TEMA) TEMA_NAVIDAD.aplicar();
    else pintarBoton();
  }
  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", iniciar);
  } else iniciar();
})();
