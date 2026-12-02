#!/usr/bin/env node
/* Harness de verificación — Portada Total Play, arreglos estrés pase 1
 * (hallazgos 1, 3, 6, 7, 8 + coordinación examen v1.1.0).
 * Uso: node verificar-parte.cjs [ruta-a-index.html]
 * Sin ruta: usa VERIF_PORTADA o portafolio/totalplay-portada/index.html.
 * - Sirve la Portada + módulo REAL de examen v1.1.0 + anim.js REAL del
 *   repo (galeria-lifefx/, build 2026-12-01 19:51) + JSON local, con el
 *   layout de rutas del repo (portafolio/totalplay-portada/,
 *   portafolio/examen-totalplay/, galeria-lifefx/).
 * - Self-test (?selftest=1): 64/64 (62 base + 2 nuevos), 0 errores.
 * - Anillo héroe: barrido + contador muestreados desde DOMContentLoaded.
 * - Examen real en UI: ronda 1 4/5 → ronda 2 5/5 con «Ver gráfico» en
 *   cada pregunta; los 4 efectos de la ronda 2 se muestrean (anillo,
 *   escalonado, resorte-barra, meta-pulso). acumulado-periodo se mide
 *   directo con los ganchos (__binoGraficoPregunta/__binoAnimarGrafico)
 *   porque la pregunta serie no sale en la ronda 2 por peso.
 * - Comité: rondas manuales, gestos SVG con animationName != none.
 * - Bino local: «piso» responde «ya está en vivo».
 * - Pie CDMX: con TZ=UTC el pie del gráfico dice 01:45 (no 07:45).
 * - Layout 1440x900 (5 cols) y 390x844 (2 cols): sin desborde.
 * Intercepta /api/bino-examen (enlatado, no gasta intentos) y
 * /api/bino-chat ({} → respaldo local). Sin PAT, sin navegador real.
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const PORTADA = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.resolve(process.env.VERIF_PORTADA || "portafolio/totalplay-portada/index.html");
const EXAMEN = path.resolve(process.env.VERIF_EXAMEN || "portafolio/examen-totalplay/examen-totalplay.js");
const PISO_FUSIONADO = path.resolve(process.env.VERIF_PISO || "portafolio/piso-3d-totalplay/index.html");
const ANIM = process.env.VERIF_ANIM || "/tmp/anim-repo.js"; // bundle real del repo, descargado de main
const JSON_SRC = process.env.VERIF_DATOS || "/tmp/totalplay.json";
const MIRROR = process.env.VERIF_MIRROR || "/tmp/verif-final-mirror"; // assets del worker (bino.js/css/webp), descargados en vivo
const ROOT = process.env.VERIF_RAIZ || "/tmp/verif-tp-portada-final";
const PROFILE = process.env.VERIF_PERFIL || "/tmp/verif-tp-portada-final-profile";
const CHROME = process.env.CHROME_HEADLESS_SHELL || path.join(process.env.HOME, ".cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell");

let failures = [];
function fail(m) { failures.push(m); console.log("FAIL " + m); }
function ok(m) { console.log("ok   " + m); }
function check(n, c) { c ? ok(n) : fail(n); return !!c; }

function prepareRoot() {
  fs.rmSync(ROOT, { recursive: true, force: true });
  fs.mkdirSync(path.join(ROOT, "portafolio/totalplay-portada"), { recursive: true });
  fs.mkdirSync(path.join(ROOT, "portafolio/examen-totalplay"), { recursive: true });
  fs.mkdirSync(path.join(ROOT, "galeria-lifefx"), { recursive: true });
  fs.mkdirSync(path.join(ROOT, "api"), { recursive: true });
  fs.copyFileSync(PORTADA, path.join(ROOT, "portafolio/totalplay-portada/index.html"));
  fs.copyFileSync(EXAMEN, path.join(ROOT, "portafolio/examen-totalplay/examen-totalplay.js"));
  fs.copyFileSync(ANIM, path.join(ROOT, "galeria-lifefx/anim.js"));
  fs.copyFileSync(JSON_SRC, path.join(ROOT, "api/totalplay.json"));
  fs.cpSync(MIRROR, path.join(ROOT, "__mirror__"), { recursive: true });
}

const MIME = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".webp": "image/webp" };
function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
        res.writeHead(404); res.end("nf"); return;
      }
      res.writeHead(200, { "Content-Type": MIME[path.extname(p)] || "application/octet-stream" });
      fs.createReadStream(p).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve({ srv, port: srv.address().port }));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJson(url) {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(url); if (r.ok) return await r.json(); } catch (e) {}
    await sleep(200);
  }
  throw new Error("sin DevTools en " + url);
}

class CDP {
  constructor(wsUrl) { this.ws = new WebSocket(wsUrl); this.id = 0; this.pending = new Map(); this.handlers = {}; }
  connect() {
    return new Promise((res, rej) => {
      this.ws.onopen = () => res();
      this.ws.onerror = (e) => rej(e);
      this.ws.onmessage = (ev) => {
        const m = JSON.parse(ev.data);
        if (m.id && this.pending.has(m.id)) {
          const { resolve, reject } = this.pending.get(m.id);
          this.pending.delete(m.id);
          m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result);
        } else if (m.method && this.handlers[m.method]) this.handlers[m.method](m.params);
      };
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, fn) { this.handlers[method] = fn; }
  async eval(expr) {
    const r = await this.send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error("eval: " + JSON.stringify(r.exceptionDetails).slice(0, 600));
    return r.result.value;
  }
  async waitFor(expr, label, timeoutMs = 30000) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeoutMs) {
      try { if (await this.eval(expr)) return true; } catch (e) {}
      await sleep(250);
    }
    fail("timeout esperando: " + label);
    return false;
  }
}

const INJECT = `
window.__TOTALPLAY_VIVO_URL = "__VIVO__";
window.__heroMuestras = [];
document.addEventListener("DOMContentLoaded", function(){
  var t0 = Date.now();
  var iv = setInterval(function(){
    var p = document.getElementById("ring-prog");
    var v = document.getElementById("contacto-valor");
    if(p) window.__heroMuestras.push({t: Date.now()-t0, off: p.getAttribute("stroke-dashoffset"), txt: v ? v.textContent : null});
    if(Date.now()-t0 > 3000) clearInterval(iv);
  }, 40);
});
window.__muestrearGrafico = function(ms){
  return new Promise(function(res){
    var out = {ring: [], barras: [], filtros: [], animBarra: null, animFila: null};
    var t0 = Date.now();
    var panel = document.getElementById("ex-grafico");
    function scaleX(el){ var cs = getComputedStyle(el); var m = cs.transform; if(!m || m === "none") return 1; var mm = /matrix\\(([^)]+)\\)/.exec(m); return mm ? parseFloat(mm[1].split(",")[0]) : 1; }
    var iv = setInterval(function(){
      var dt = Date.now() - t0;
      var prog = panel.querySelector(".ring .prog");
      if(prog) out.ring.push({t: dt, off: prog.getAttribute("stroke-dashoffset")});
      var bars = panel.querySelectorAll(".ex-gbar i");
      if(bars.length && out.animBarra === null) out.animBarra = getComputedStyle(bars[0]).animationName;
      var row = panel.querySelector('.ex-gfila[data-riesgo="1"]');
      if(row){ if(out.animFila === null) out.animFila = getComputedStyle(row).animationName; out.filtros.push({t: dt, f: getComputedStyle(row).filter}); }
      var vals = [];
      bars.forEach(function(b){ vals.push(+scaleX(b).toFixed(3)); });
      if(vals.length) out.barras.push({t: dt, v: vals});
      if(dt >= ms){ clearInterval(iv); res(out); }
    }, 50);
  });
};
`;

function distinct(vals) { return Array.from(new Set(vals.map((v) => String(v)))); }

async function main() {
  // Pre-chequeos de archivo (no toques: ratio ~60× intacto, sin 218×, sin 6ª tarjeta)
  const html = fs.readFileSync(PORTADA, "utf8");
  check("archivo: ratio ~60× intacto", html.indexOf("~60× inflado") >= 0 && html.indexOf("$331.109,76 CONFIRMADO") >= 0);
  check("archivo: sin 218×", html.indexOf("218×") < 0);
  check("archivo: 6 tarjetas (5 vistas + piso 3D)", (html.match(/<a class="nav-card"/g) || []).length === 6);
  check("archivo: 6ª tarjeta href exacto al piso", html.indexOf('href="https://vuneit450.github.io/portafolio/portafolio/piso-3d-totalplay/"') >= 0);
  check("archivo: 6ª tarjeta título «Piso 3D»", html.indexOf("<h3>Piso 3D</h3>") >= 0);
  check("archivo: 6ª tarjeta descripción con 117 asesores", html.indexOf("El piso: los 117 asesores en su lugar.") >= 0);
  check("archivo: sin keyframes locales ex* (exEscX/exResorteX/exMetaBajo/exAnilloPulso)", !/exEscX|exResorteX|exMetaBajo|exAnilloPulso/.test(html));
  check("archivo: carga ../../galeria-lifefx/anim.js", html.indexOf('<script src="../../galeria-lifefx/anim.js"></script>') >= 0);
  check("archivo: sin 'se está construyendo'", html.indexOf("se está construyendo") < 0);
  check("archivo: Bino dice piso en vivo", html.indexOf("ya está en vivo: ábrelo desde la tarjeta") >= 0);

  prepareRoot();
  const { srv, port } = await serve();
  const base = `http://127.0.0.1:${port}`;
  console.log("sirviendo " + base + " staging=" + PORTADA);

  const chrome = spawn(CHROME, ["--no-sandbox", "--disable-gpu",
    "--remote-debugging-port=9343", "--user-data-dir=" + PROFILE, "about:blank"],
    { stdio: "ignore", env: Object.assign({}, process.env, { TZ: "UTC" }) });
  const cleanup = () => { try { chrome.kill(); } catch (e) {} srv.close(); };
  process.on("exit", cleanup);

  const targets = await getJson("http://127.0.0.1:9343/json/list");
  const page = targets.find((t) => t.type === "page");
  const cdp = new CDP(page.webSocketDebuggerUrl);
  await cdp.connect();

  const consoleErrs = [], pageErrs = [], netFails = [], badResponses = [];
  let animJsStatus = null;
  const reqUrl = new Map();
  cdp.on("Network.requestWillBeSent", (p) => { if (p.requestId && p.request) reqUrl.set(p.requestId, p.request.url); });
  cdp.on("Runtime.consoleAPICalled", (p) => {
    if (p.type === "error") consoleErrs.push(p.args.map((a) => a.value || a.description || "").join(" "));
  });
  cdp.on("Runtime.exceptionThrown", (p) => {
    pageErrs.push((p.exceptionDetails.exception && p.exceptionDetails.exception.description) || p.exceptionDetails.text || "exception");
  });
  cdp.on("Network.loadingFailed", (p) => { netFails.push((p.errorText || "") + " " + (reqUrl.get(p.requestId) || p.requestId || "")); });
  cdp.on("Network.responseReceived", (p) => {
    if (p.response.status >= 400) badResponses.push(p.response.status + " " + p.response.url);
    if (p.response.url.includes("galeria-lifefx/anim.js")) animJsStatus = p.response.status;
  });
  cdp.on("Fetch.requestPaused", async (p) => {
    const url = p.request.url;
    const body = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64");
    try {
      // Preflight CORS (los POST con application/json lo disparan): sin
      // Allow-Methods/Allow-Headers el navegador bloquea el POST.
      if (p.request.method === "OPTIONS") {
        await cdp.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 204,
          responseHeaders: [
            { name: "Access-Control-Allow-Origin", value: "*" },
            { name: "Access-Control-Allow-Methods", value: "GET, POST, OPTIONS" },
            { name: "Access-Control-Allow-Headers", value: "content-type" },
          ], body: "" });
        return;
      }
      if (url.includes("/api/bino-examen")) {
        if (p.request.method === "POST") {
          await cdp.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 200,
            responseHeaders: [{ name: "Content-Type", value: "application/json" },
              { name: "Access-Control-Allow-Origin", value: "*" }], body: body({ ok: true }) });
        } else {
          await cdp.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 200,
            responseHeaders: [{ name: "Content-Type", value: "application/json" },
              { name: "Access-Control-Allow-Origin", value: "*" }],
            body: body({ fecha: new Date().toISOString().slice(0, 10), proximo_intento: 1, bloqueado: false }) });
        }
        return;
      }
      if (url.includes("/api/bino-chat")) {
        // {} → sin respuesta de IA → respaldo local (responder)
        await cdp.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 200,
          responseHeaders: [{ name: "Content-Type", value: "application/json" },
            { name: "Access-Control-Allow-Origin", value: "*" }], body: body({}) });
        return;
      }
      if (url.includes("vuneit450.github.io/portafolio/portafolio/piso-3d-totalplay/")) {
        // La 6ª tarjeta navega al piso real: se sirve el piso fusionado
        // para confirmar que el clic aterriza en el documento del piso.
        await cdp.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 200,
          responseHeaders: [{ name: "Content-Type", value: "text/html" }],
          body: fs.readFileSync(PISO_FUSIONADO).toString("base64") });
        return;
      }
      if (url.includes("biblioteca.jesusjonathan171.workers.dev/")) {
        const rel = url.split("biblioteca.jesusjonathan171.workers.dev/")[1].split("?")[0];
        const local = path.join(ROOT, "__mirror__", rel);
        if (fs.existsSync(local)) {
          const ext = path.extname(local);
          const ct = ext === ".js" ? "text/javascript" : ext === ".css" ? "text/css" : ext === ".webp" ? "image/webp" : "application/octet-stream";
          await cdp.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 200,
            responseHeaders: [{ name: "Content-Type", value: ct }],
            body: fs.readFileSync(local).toString("base64") });
          return;
        }
      }
      await cdp.send("Fetch.continueRequest", { requestId: p.requestId });
    } catch (e) { try { await cdp.send("Fetch.continueRequest", { requestId: p.requestId }); } catch (e2) {} }
  });

  await cdp.send("Runtime.enable");
  await cdp.send("Page.enable");
  await cdp.send("Network.enable");
  await cdp.send("Fetch.enable", { patterns: [
    // Patrón "*" (todo): los patrones por ruta (*/api/...) no pausaron
    // los fetch al worker en este shell; el handler despacha por URL.
    { urlPattern: "*", requestStage: "Request" },
  ] });
  await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
    source: INJECT.replace("__VIVO__", base + "/api/totalplay.json"),
  });

  const portadaUrl = base + "/portafolio/totalplay-portada/index.html";

  // ---------- 1. Self-test (módulo real v1.1.0) ----------
  await cdp.send("Page.navigate", { url: portadaUrl + "?selftest=1" });
  await cdp.waitFor(`document.title.indexOf("SELFTEST") === 0`, "selftest en el título");
  await sleep(2000);
  const title = await cdp.eval("document.title");
  const selftest = await cdp.eval(`(document.getElementById("selftest")||{}).textContent || ""`);
  const m = /SELFTEST (\d+)\/(\d+)/.exec(title || "");
  console.log("--- SELFTEST " + title + " ---");
  if (m && m[1] !== m[2]) console.log(selftest.split("\n").filter((l) => l.indexOf("FAIL") === 0).join("\n"));
  check("self-test completo (" + title + ")", !!m && m[1] === m[2]);
  check("self-test total 64 (62 base + 2 nuevos)", !!m && Number(m[2]) === 64);
  check("0 errores de consola", consoleErrs.length === 0);
  if (consoleErrs.length) console.log("consoleErrs:", consoleErrs.slice(0, 5));
  check("0 pageerrors", pageErrs.length === 0);
  if (pageErrs.length) console.log("pageErrs:", pageErrs.slice(0, 5));
  check("0 fallos de red", netFails.length === 0);
  if (netFails.length) console.log("netFails:", netFails.slice(0, 5));
  check("0 respuestas HTTP >= 400", badResponses.length === 0);
  if (badResponses.length) console.log("badResponses:", badResponses.slice(0, 5));
  check("módulo examen TOTALPLAY_EXAMEN v1.1.0 cargado", await cdp.eval("!!window.TOTALPLAY_EXAMEN && window.TOTALPLAY_EXAMEN.VERSION === '1.1.0'"));
  check("pool 13 con vista + efecto en las 13", await cdp.eval(`(function(){ try{ var p = window.__binoPoolExamen(); return p.length === 13 && p.every(function(q){ return q.vista && q.grafico && q.grafico.efecto; }); }catch(e){ return false; } })()`));

  // ---------- 2. LifeFX cargado con los 5 efectos ----------
  const fx = await cdp.eval(`JSON.stringify({
    ver: window.LifeFX && window.LifeFX.version,
    efectos: ["anillo-progreso","escalonado","resorte-barra","meta-pulso","acumulado-periodo"].map(function(n){ return !!((window.LifeFX||{}).efectos||{})[n]; }),
    fxEscX: Array.prototype.some.call(document.querySelectorAll("style"), function(s){ return (s.textContent||"").indexOf("@keyframes fxEscX") >= 0; }),
    lifeBajo: Array.prototype.some.call(document.querySelectorAll("style"), function(s){ return (s.textContent||"").indexOf("lifeBajo") >= 0; })
  })`);
  const f = JSON.parse(fx);
  console.log("--- LIFX ---", JSON.stringify(f));
  check("LifeFX v1.1 cargado", f.ver === "1.1");
  check("anim.js resuelve 200 desde la Portada (../../galeria-lifefx/anim.js)", animJsStatus === 200);
  check("5 efectos registrados", f.efectos.every(Boolean));
  check("keyframes del catálogo inyectados (fxEscX, lifeBajo)", f.fxEscX && f.lifeBajo);

  // ---------- 3. Anillo héroe: barrido + contador ----------
  const hero = await cdp.eval("JSON.stringify(window.__heroMuestras || [])");
  const h = JSON.parse(hero);
  const offs = distinct(h.map((x) => x.off));
  const txts = distinct(h.map((x) => x.txt));
  console.log("--- HERO --- muestras=" + h.length + " offs distintos=" + offs.length + " [" + offs.slice(0, 5).join(",") + "…] txts=" + JSON.stringify(txts));
  check("anillo héroe barre (≥3 valores de dashoffset)", offs.length >= 3);
  check("anillo héroe empieza casi vacío (primera muestra > 470)", h.length > 0 && parseFloat(h[0].off) > 470);
  check("anillo héroe termina en 353,4", h.length > 0 && Math.abs(parseFloat(h[h.length - 1].off) - 353.4) < 0.6);
  check("anillo héroe cuenta (≥3 valores, termina 29,7 %)", txts.length >= 3 && h.length > 0 && (h[h.length - 1].txt || "").indexOf("29,7") >= 0);

  // ---------- 3b. Puerta de la 6ª tarjeta SIN 5/5: el clic abre el examen, no navega ----------
  await cdp.eval("try{ localStorage.clear(); sessionStorage.clear(); }catch(e){}");
  await cdp.send("Page.navigate", { url: portadaUrl });
  await sleep(2500);
  const card6 = await cdp.eval(`JSON.stringify((function(){
    var a = document.querySelectorAll(".nav-grid .nav-card")[5];
    if(!a) return null;
    return {href: a.getAttribute("href"), titulo: (a.querySelector("h3")||{}).textContent || "", desc: (a.querySelector("p")||{}).textContent || ""};
  })())`);
  const c6 = JSON.parse(card6);
  console.log("--- TARJETA 6 ---", JSON.stringify(c6));
  check("6ª tarjeta en DOM: href exacto al piso", !!c6 && c6.href === "https://vuneit450.github.io/portafolio/portafolio/piso-3d-totalplay/");
  check("6ª tarjeta en DOM: título «Piso 3D»", !!c6 && c6.titulo === "Piso 3D");
  check("6ª tarjeta en DOM: descripción con 117 asesores", !!c6 && c6.desc.indexOf("117 asesores") >= 0);
  const urlAntes = await cdp.eval("location.href");
  await cdp.eval(`document.querySelectorAll(".nav-grid .nav-card")[5].click()`);
  await cdp.waitFor(`!!document.getElementById("ex-nombre")`, "clic en Piso 3D sin 5/5 abre el examen");
  const urlDespues = await cdp.eval("location.href");
  check("puerta sin 5/5: clic en Piso 3D abre el examen (modal con identidad)", await cdp.eval("!!document.getElementById('ex-nombre')"));
  check("puerta sin 5/5: no navega (URL sigue en la Portada)", urlAntes === urlDespues && urlDespues.indexOf("totalplay-portada") >= 0);

  // ---------- 4. Examen en UI: ronda 1 4/5 → ronda 2 5/5 con gráficos ----------
  await cdp.eval("try{ localStorage.clear(); sessionStorage.clear(); }catch(e){}");
  await cdp.send("Page.navigate", { url: portadaUrl });
  await sleep(2500);
  const poolMap = await cdp.eval(`JSON.stringify((function(){
    var p = window.__binoPoolExamen();
    var mapa = {};
    p.forEach(function(q){ mapa[q.texto] = {opciones: q.opciones, correcta: q.correcta, correctas: q.correctas || null, efecto: q.grafico.efecto, vista: q.vista, clave: q.clave, tipo: q.tipo}; });
    return mapa;
  })())`);
  const pool = JSON.parse(poolMap);
  check("pool en página: 13 preguntas", Object.keys(pool).length === 13);

  async function preguntaActual() {
    return JSON.parse(await cdp.eval(`JSON.stringify((function(){
      var preg = document.querySelector("#bino-examen .ex-preg");
      var btn = document.getElementById("ex-ver-grafico");
      return {texto: preg ? preg.textContent : null, graficoBtn: !!btn,
        intento2: !!document.getElementById("ex-intento-2"), cerrar: !!document.getElementById("ex-cerrar")};
    })())`));
  }
  async function responderPregunta(forzarMal) {
    const p = await preguntaActual();
    const entry = pool[p.texto];
    if (!entry) throw new Error("pregunta sin pool: " + p.texto);
    // La opción correcta se busca POR TEXTO: el pool y la ronda barajan
    // las opciones por separado, así que el índice del pool no vale en la UI.
    const correctas = entry.correctas && entry.correctas.length ? entry.correctas : [entry.opciones[entry.correcta]];
    const m = JSON.parse(await cdp.eval(`JSON.stringify((function(){
      var btns = Array.prototype.map.call(document.querySelectorAll("#bino-examen .ex-op"), function(b){ return b.textContent; });
      var ok = ${JSON.stringify(correctas)};
      var bueno = -1, malo = -1;
      btns.forEach(function(t, i){ if(ok.indexOf(t) >= 0 && bueno < 0) bueno = i; else if(malo < 0) malo = i; });
      return {bueno: bueno, malo: malo, n: btns.length};
    })())`));
    if (m.bueno < 0) throw new Error("sin opción correcta en UI para: " + p.texto);
    const idx = forzarMal ? (m.malo >= 0 ? m.malo : (m.bueno + 1) % 4) : m.bueno;
    await cdp.eval(`document.querySelectorAll("#bino-examen .ex-op")[${idx}].click()`);
    await sleep(1300);
    return entry;
  }

  await cdp.eval(`document.querySelectorAll(".nav-grid .nav-card")[0].click()`);
  await cdp.waitFor(`!!document.getElementById("ex-nombre")`, "modal examen con identidad");
  await cdp.eval(`(function(){ var i=document.getElementById("ex-nombre"); i.value="Asesor 71"; document.getElementById("ex-empezar").click(); })()`);
  await cdp.waitFor(`!!document.getElementById("ex-si-soy")`, "confirmar identidad Asesor 71");
  await cdp.eval(`document.getElementById("ex-si-soy").click()`);
  await cdp.waitFor(`!!document.querySelector("#bino-examen .ex-op")`, "pregunta 1 ronda 1");
  const r1 = [];
  for (let i = 0; i < 5; i++) r1.push(await responderPregunta(i === 0));
  await cdp.waitFor(`!!document.getElementById("ex-intento-2")`, "resultado ronda 1 con intento 2");
  const puntaje1 = await cdp.eval(`(document.querySelector("#bino-examen .ex-puntaje")||{}).textContent || ""`);
  console.log("--- RONDA 1 --- puntaje=" + puntaje1 + " claves=" + r1.map((e) => e.clave).join(","));
  check("ronda 1: 4/5 (1 fallo a propósito)", (puntaje1 || "").trim() === "4 / 5");
  await cdp.eval(`document.getElementById("ex-intento-2").click()`);
  await cdp.waitFor(`!!document.querySelector("#bino-examen .ex-op")`, "pregunta 1 ronda 2");

  const vistos = {};
  let etiquetaConversion = null, pieGrafico = null;
  for (let i = 0; i < 5; i++) {
    const p = await preguntaActual();
    const entry = pool[p.texto];
    if (!entry) throw new Error("pregunta ronda 2 sin pool: " + p.texto);
    check("ronda 2 Q" + (i + 1) + ": botón Ver gráfico presente (" + entry.clave + ")", p.graficoBtn === true);
    await cdp.eval(`document.getElementById("ex-ver-grafico").click()`);
    await sleep(150);
    const mu = await cdp.eval("window.__muestrearGrafico(2500)");
    vistos[entry.efecto] = mu;
    console.log("--- GRAFICO " + entry.clave + " [" + entry.efecto + "] --- " + JSON.stringify({
      ring: distinct(mu.ring.map((x) => x.off)).length,
      barrasMuestras: mu.barras.length,
      animBarra: mu.animBarra, animFila: mu.animFila,
      filtros: distinct(mu.filtros.map((x) => x.f)).length,
    }));
    if (entry.clave === "conversion-promesa-pago") {
      etiquetaConversion = await cdp.eval(`(document.querySelector("#ex-grafico .ex-ring .center .l")||{}).textContent || ""`);
      pieGrafico = await cdp.eval(`(document.querySelector("#ex-grafico .ex-gfuente")||{}).textContent || ""`);
    }
    await responderPregunta(false);
  }
  await cdp.waitFor(`!!document.getElementById("ex-cerrar")`, "resultado ronda 2 con cierre");
  const puntaje2 = await cdp.eval(`(document.querySelector("#bino-examen .ex-puntaje")||{}).textContent || ""`);
  console.log("--- RONDA 2 --- puntaje=" + puntaje2);
  check("ronda 2: 5/5 (puerta abierta)", (puntaje2 || "").trim() === "5 / 5");
  check("puerta: bino-examen-hecho guardado", await cdp.eval(`(function(){ try{ return !!localStorage.getItem("bino-examen-hecho") || !!sessionStorage.getItem("bino-examen-hecho"); }catch(e){ return false; } })()`));
  // ---------- 4b. Puerta de la 6ª tarjeta CON 5/5: el clic navega al piso ----------
  await cdp.send("Page.navigate", { url: portadaUrl });
  await sleep(2500);
  check("puerta con 5/5: sesión sigue aprobada tras recargar", await cdp.eval(`(function(){ try{ return !!localStorage.getItem("bino-examen-hecho"); }catch(e){ return false; } })()`));
  await cdp.eval(`document.querySelectorAll(".nav-grid .nav-card")[5].click()`);
  let pisoOk = false;
  for (let i = 0; i < 40 && !pisoOk; i++) {
    await sleep(500);
    pisoOk = await cdp.eval(`!!document.querySelector("#scene-wrap") || (document.title||"").indexOf("Piso") >= 0`).catch(() => false);
  }
  const urlPiso = await cdp.eval("location.href");
  console.log("--- NAVEGACION PISO --- url=" + urlPiso + " pisoOk=" + pisoOk);
  check("puerta con 5/5: clic en Piso 3D navega al piso (documento del piso)", pisoOk === true);
  check("puerta con 5/5: URL en /portafolio/piso-3d-totalplay/", urlPiso.indexOf("piso-3d-totalplay") >= 0);
  // Volver a la Portada para el resto de la verificación, con el examen
  // abierto (?examen=ya): la sonda de la serie (sección 5) anima un div
  // dentro de #bino-examen y las animaciones CSS no corren bajo
  // display:none — sin reabrir el modal, las barras quedan en 1 desde
  // la primera muestra y la sonda da falso negativo.
  await cdp.send("Page.navigate", { url: portadaUrl + "?examen=ya" });
  await cdp.waitFor(`!!document.getElementById("ex-nombre")`, "examen reabierto tras volver del piso");
  await sleep(1000);
  check("hallazgo 9: etiqueta conversión completa (36 caracteres, sin corte)", etiquetaConversion === "CONVERSIÓN PROMESA → PAGO CONFIRMADO");
  if (etiquetaConversion !== null && etiquetaConversion !== "CONVERSIÓN PROMESA → PAGO CONFIRMADO") console.log("etiquetaConversion:", JSON.stringify(etiquetaConversion));
  check("hallazgo 10: pie del gráfico en CDMX con TZ=UTC (01:45)", (pieGrafico || "").indexOf("01:45") >= 0 && (pieGrafico || "").indexOf("07:45") < 0);
  if (pieGrafico !== null) console.log("pieGrafico:", JSON.stringify(pieGrafico));

  // Análisis por efecto (ronda 2)
  function analizaBarras(mu, nombre, minDistintos) {
    if (!mu || !mu.barras.length) return false;
    const b0 = distinct(mu.barras.map((x) => x.v[0]));
    const fin = mu.barras[mu.barras.length - 1].v;
    return b0.length >= minDistintos && fin.every((v) => Math.abs(v - 1) < 0.01);
  }
  const esc = vistos["escalonado"];
  check("escalonado anima (scaleX 0→1, ≥5 valores)", analizaBarras(esc, "escalonado", 5) && esc.animBarra === "fxEscX");
  const res = vistos["resorte-barra"];
  const maxRes = res ? Math.max.apply(null, res.barras.map((x) => Math.max.apply(null, x.v))) : 0;
  check("resorte-barra anima con sobreimpulso (máx scaleX > 1,05)", analizaBarras(res, "resorte-barra", 5) && res.animBarra === "fxResorteX" && maxRes > 1.05);
  console.log("resorte máx scaleX:", maxRes);
  const met = vistos["meta-pulso"];
  check("meta-pulso anima (fila en riesgo late: lifeBajo + filtros distintos)", !!met && met.animFila === "lifeBajo" && distinct(met.filtros.map((x) => x.f)).length >= 3);
  const ani = vistos["anillo-progreso"];
  check("anillo-progreso anima (barrido con ≥5 valores de dashoffset)", !!ani && distinct(ani.ring.map((x) => x.off)).length >= 5);

  // ---------- 5. acumulado-periodo directo (la serie no sale en ronda 2) ----------
  const serie = await cdp.eval(`JSON.stringify((function(){
    var pool = window.__binoPoolExamen();
    var q = null; pool.forEach(function(p){ if(p.clave === "serie-promesas-mes") q = p; });
    if(!q) return null;
    var div = document.createElement("div");
    div.id = "ex-test-serie";
    document.getElementById("bino-examen").appendChild(div);
    div.innerHTML = window.__binoGraficoPregunta(q);
    window.__binoAnimarGrafico(div, q.vista, q.grafico.efecto);
    return {titulo: q.grafico.titulo, efecto: q.grafico.efecto, vista: q.vista,
      filas: div.querySelectorAll(".ex-gbar i").length,
      tituloOk: div.textContent.indexOf("Promesas por mes (serie diaria)") >= 0,
      sinGlobal: div.textContent.indexOf("Datos globales") < 0};
  })())`);
  const s = JSON.parse(serie);
  console.log("--- SERIE ---", JSON.stringify(s));
  check("serie: pregunta encontrada con efecto acumulado-periodo", !!s && s.efecto === "acumulado-periodo" && s.vista === "serie");
  check("serie: 7 barras mensuales, título del spec, sin tabla global", !!s && s.filas === 7 && s.tituloOk && s.sinGlobal);
  const muSerie = await cdp.eval(`(function(){
    return new Promise(function(res){
      var out = [];
      var div = document.getElementById("ex-test-serie");
      function scaleX(el){ var cs = getComputedStyle(el); var m = cs.transform; if(!m || m === "none") return 1; var mm = /matrix\\(([^)]+)\\)/.exec(m); return mm ? parseFloat(mm[1].split(",")[0]) : 1; }
      var t0 = Date.now();
      var iv = setInterval(function(){
        var dt = Date.now() - t0;
        var vals = [];
        div.querySelectorAll(".ex-gbar i").forEach(function(b){ vals.push(+scaleX(b).toFixed(3)); });
        out.push({t: dt, v: vals, anim: getComputedStyle(div.querySelector(".ex-gbar i")).animationName});
        if(dt >= 2000){ clearInterval(iv); res(out); }
      }, 50);
    });
  })()`);
  const b0s = distinct(muSerie.map((x) => x.v[0]));
  const finS = muSerie[muSerie.length - 1].v;
  const cascada = muSerie.find((x) => x.t >= 280 && x.t <= 380);
  console.log("--- SERIE muestras --- b0 distintos=" + b0s.length + " anim=" + (muSerie[0] || {}).anim + " cascada@~330ms=" + JSON.stringify(cascada && cascada.v));
  check("acumulado-periodo anima (scaleX 0→1, ≥5 valores, fxEscX)", b0s.length >= 5 && muSerie.some((x) => x.anim === "fxEscX") && finS.every((v) => Math.abs(v - 1) < 0.01));
  check("acumulado-periodo en cascada (a ~330 ms la 1ª barra va por delante de la última)", !!cascada && cascada.v[0] > 0.3 && cascada.v[6] < 0.3);

  // ---------- 6. Comité: gestos SVG ----------
  await cdp.send("Page.navigate", { url: portadaUrl + "?comite=rapido" });
  await sleep(2500);
  let gestoSvg = null;
  for (let r = 0; r < 5 && !gestoSvg; r++) {
    await cdp.eval("window.__comite && window.__comite.ronda()");
    await sleep(400);
    gestoSvg = await cdp.eval(`JSON.stringify((function(){
      var out = [];
      document.querySelectorAll(".comite-actor").forEach(function(a){
        var svg = a.querySelector("svg");
        if(svg) out.push({clase: a.className, anim: getComputedStyle(svg).animationName});
      });
      return out;
    })())`);
    const g = JSON.parse(gestoSvg);
    const conGesto = g.filter((x) => x.anim && x.anim !== "none");
    if (conGesto.length) { gestoSvg = conGesto; break; }
    gestoSvg = null;
    await sleep(2500);
  }
  console.log("--- COMITE SVG ---", JSON.stringify(gestoSvg));
  check("comité SVG gesticula (animationName != none en un actor svg)", Array.isArray(gestoSvg) && gestoSvg.length > 0 &&
    ["comite-saluda", "comite-celebra", "comite-senala", "comite-sorpresa"].indexOf(gestoSvg[0].anim) >= 0);

  // ---------- 7. Bino local: el piso ya está en vivo ----------
  await cdp.send("Page.navigate", { url: portadaUrl });
  await sleep(2500);
  await cdp.eval(`document.getElementById("bino-bubble").click()`);
  await cdp.waitFor(`!document.getElementById("bino-panel").hidden`, "panel Bino abierto");
  await cdp.eval(`(function(){ var i=document.getElementById("bino-input"); i.value="piso"; document.getElementById("bino-form").dispatchEvent(new Event("submit", {bubbles:true, cancelable:true})); })()`);
  await sleep(1500);
  const binoTxt = await cdp.eval(`(function(){ var ms=document.querySelectorAll("#bino-messages .msg.bino"); return ms.length ? ms[ms.length-1].textContent : ""; })()`);
  console.log("--- BINO piso ---", JSON.stringify((binoTxt || "").slice(0, 200)));
  check("Bino (respaldo local) dice que el piso ya está en vivo", (binoTxt || "").indexOf("ya está en vivo") >= 0);
  check("Bino ya no dice «se está construyendo»", (binoTxt || "").indexOf("se está construyendo") < 0);

  // ---------- 8. Layout 1440x900 y 390x844 ----------
  async function layout(w, h, mobile, colsEsperadas, etiqueta) {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile: !!mobile });
    await cdp.send("Page.navigate", { url: portadaUrl });
    await sleep(2500);
    const geo = await cdp.eval(`JSON.stringify((function(){
      var grid = document.querySelector(".nav-grid");
      var cs = getComputedStyle(grid);
      var cols = cs.gridTemplateColumns.split(" ").filter(Boolean).length;
      var cards = Array.prototype.map.call(document.querySelectorAll(".nav-grid .nav-card"), function(a){
        var r = a.getBoundingClientRect();
        return { x: Math.round(r.left), right: Math.round(r.right) };
      });
      return { scrollW: document.documentElement.scrollWidth, cols: cols, n: cards.length,
        dentro: cards.every(function(c){ return c.x >= 0 && c.right <= ${w}; }) };
    })())`);
    const g = JSON.parse(geo);
    console.log("--- LAYOUT " + etiqueta + " ---", JSON.stringify(g));
    check(etiqueta + ": sin desborde horizontal", g.scrollW <= w);
    check(etiqueta + ": retícula de " + colsEsperadas + " columnas", g.cols === colsEsperadas);
    check(etiqueta + ": 6 tarjetas visibles dentro del ancho", g.n === 6 && g.dentro);
    await cdp.send("Emulation.clearDeviceMetricsOverride");
  }
  await layout(1440, 900, false, 3, "1440x900");
  await layout(390, 844, true, 2, "390x844");

  console.log("\n=== RESUMEN PORTADA ===");
  console.log("fallos: " + failures.length);
  failures.forEach((f) => console.log(" - " + f));
  console.log("consoleErrs: " + consoleErrs.length + " | pageErrs: " + pageErrs.length + " | netFails: " + netFails.length + " | HTTP>=400: " + badResponses.length);
  if (netFails.length) console.log("netFails:", netFails.slice(0, 8));
  cleanup();
  process.exit(failures.length ? 1 : 0);
}

main().catch((e) => { console.error("HARNESS ERROR", e); process.exit(2); });
