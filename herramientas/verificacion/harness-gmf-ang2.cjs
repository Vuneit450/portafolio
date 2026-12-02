#!/usr/bin/env node
/* Estrés GMF ángulo 2 — LifeFX (pase 1, solo verificación, sin arreglos).
 * Sirve los archivos EN VIVO verificados byte-idénticos (sha1) + gmf.json v2
 * local, con espejo por curl de los assets de biblioteca y de los CDN three.js.
 * Pruebas de MOVIMIENTO REAL (no solo animationName):
 *  P1 self-test con el módulo REAL de examen (vista/peso)
 *  P2 anillo héroe: ¿cambia dashoffset/valor en el tiempo?
 *  P3 comité: ronda forzada + ronda natural ?comite=rapido, muestreo 500 ms
 *  P4 examen real: pool de preguntas (__binoPoolExamen) → ¿traen vista?
 *      graficoPregunta(pregunta real) → ¿hay barras/anillo?
 *  P5 efectos directos por vista sintética: resorte / meta / anillo / escalonado
 *  P6 piso 3D: escena real + screenshots t0/t1 con diff de píxeles (PIL)
 * Uso: node harness-ang2.cjs
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn, execSync } = require("child_process");

const WORK = path.resolve(__dirname);
const ROOT = process.env.VERIF_RAIZ || "/tmp/gmf-ang2-root";
const CHROME = process.env.CHROME_HEADLESS_SHELL || path.join(process.env.HOME, ".cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell");
const DEBUG_PORT = +(process.env.VERIF_PUERTO_CDP || 9334);
const SHOTS = process.env.VERIF_SALIDA || path.join(WORK, "shots");

let failures = [];
let notes = [];
function fail(m) { failures.push(m); console.log("FAIL " + m); }
function ok(m) { console.log("ok   " + m); }
function note(m) { notes.push(m); console.log("note " + m); }
function check(name, cond) { cond ? ok(name) : fail(name); return !!cond; }

function prepareRoot() {
  fs.rmSync(ROOT, { recursive: true, force: true });
  fs.mkdirSync(path.join(ROOT, "gmf-portada"), { recursive: true });
  fs.mkdirSync(path.join(ROOT, "examen-gmf"), { recursive: true });
  fs.mkdirSync(path.join(ROOT, "piso-3d-gmf"), { recursive: true });
  fs.mkdirSync(path.join(ROOT, "api"), { recursive: true });
  fs.mkdirSync(SHOTS, { recursive: true });
  fs.copyFileSync(path.join(WORK, "gmf-portada.html"), path.join(ROOT, "gmf-portada", "index.html"));
  fs.copyFileSync(path.join(WORK, "examen-gmf.js"), path.join(ROOT, "examen-gmf", "examen-gmf.js"));
  fs.copyFileSync(path.join(WORK, "piso-3d-gmf.html"), path.join(ROOT, "piso-3d-gmf", "index.html"));
  fs.copyFileSync(path.join(WORK, "gmf.json"), path.join(ROOT, "api", "gmf.json"));
  const mirror = [
    "css/bino.css", "js/bino/bino-acciones.js", "js/bino/bino-relleno.js", "js/bino/bino.js",
    "api/gmf.json",
  ];
  ["lina", "don_billeton", "don_pesos", "sofi"].forEach((pj) => {
    ["normal", "senala", "saluda", "celebra", "sorpresa"].forEach((pose) => {
      mirror.push(`js/bino/personajes/${pj}_${pose}.webp`);
    });
  });
  for (const rel of mirror) {
    const dest = path.join(ROOT, "__mirror__", rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    try {
      execSync(`curl -s --max-time 25 -o ${JSON.stringify(dest)} ${JSON.stringify("https://biblioteca.jesusjonathan171.workers.dev/" + rel)}`, { stdio: "ignore" });
      if (fs.statSync(dest).size === 0) throw new Error("vacío");
    } catch (e) { note("espejo sin descargar: " + rel); }
  }
  // three.js r128 + OrbitControls (CDN del piso)
  const cdn = [
    ["https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js", "__cdn__/cdnjs/three.min.js"],
    ["https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js", "__cdn__/jsdelivr/OrbitControls.js"],
  ];
  for (const [url, rel] of cdn) {
    const dest = path.join(ROOT, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    try {
      execSync(`curl -s --max-time 25 -o ${JSON.stringify(dest)} ${JSON.stringify(url)}`, { stdio: "ignore" });
      if (fs.statSync(dest).size === 0) throw new Error("vacío");
    } catch (e) { note("CDN sin descargar: " + url); }
  }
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
        } else if (m.method && this.handlers[m.method]) { this.handlers[m.method](m.params); }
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
    if (r.exceptionDetails) throw new Error("eval: " + JSON.stringify(r.exceptionDetails).slice(0, 500));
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
  async shot(file) {
    const r = await this.send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(file, Buffer.from(r.data, "base64"));
    return file;
  }
}

async function main() {
  prepareRoot();
  const { srv, port } = await serve();
  const base = `http://127.0.0.1:${port}`;
  console.log("sirviendo " + base);

  const chrome = spawn(CHROME, ["--no-sandbox", "--disable-gpu", "--remote-debugging-port=" + DEBUG_PORT, "--user-data-dir=" + (process.env.VERIF_PERFIL || "/tmp/gmf-ang2-profile"), "about:blank"], { stdio: "ignore" });
  const cleanup = () => { try { chrome.kill(); } catch (e) {} srv.close(); };
  process.on("exit", cleanup);

  const targets = await getJson(`http://127.0.0.1:${DEBUG_PORT}/json/list`);
  const page = targets.find((t) => t.type === "page");
  const cdp = new CDP(page.webSocketDebuggerUrl);
  await cdp.connect();

  const consoleErrs = [], pageErrs = [], netFails = [], badResponses = [];
  cdp.on("Runtime.consoleAPICalled", (p) => {
    if (p.type === "error") consoleErrs.push(p.args.map((a) => a.value || a.description || "").join(" "));
  });
  cdp.on("Runtime.exceptionThrown", (p) => {
    pageErrs.push((p.exceptionDetails.exception && p.exceptionDetails.exception.description) || p.exceptionDetails.text || "exception");
  });
  cdp.on("Network.loadingFailed", (p) => { netFails.push(p.errorText); });
  cdp.on("Network.responseReceived", (p) => {
    if (p.response.status >= 400) badResponses.push(p.response.status + " " + p.response.url);
  });
  cdp.on("Fetch.requestPaused", async (p) => {
    const url = p.request.url;
    const body = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64");
    try {
      if (url.includes("/api/bino-examen")) {
        if (p.request.method === "POST") {
          await cdp.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 200,
            responseHeaders: [{ name: "Content-Type", value: "application/json" }], body: body({ ok: true }) });
        } else {
          await cdp.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 200,
            responseHeaders: [{ name: "Content-Type", value: "application/json" }],
            body: body({ fecha: new Date().toISOString().slice(0, 10), proximo_intento: 1, bloqueado: false }) });
        }
        return;
      }
      if (url.includes("/api/bino-chat")) {
        await cdp.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 200,
          responseHeaders: [{ name: "Content-Type", value: "application/json" }],
          body: body({ respuesta: "El cumplimiento es **69,2 %**." }) });
        return;
      }
      if (url.includes("cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js")) {
        const local = path.join(ROOT, "__cdn__/cdnjs/three.min.js");
        if (fs.existsSync(local)) {
          await cdp.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 200,
            responseHeaders: [{ name: "Content-Type", value: "text/javascript" }],
            body: fs.readFileSync(local).toString("base64") });
          return;
        }
      }
      if (url.includes("cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js")) {
        const local = path.join(ROOT, "__cdn__/jsdelivr/OrbitControls.js");
        if (fs.existsSync(local)) {
          await cdp.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 200,
            responseHeaders: [{ name: "Content-Type", value: "text/javascript" }],
            body: fs.readFileSync(local).toString("base64") });
          return;
        }
      }
      if (url.includes("biblioteca.jesusjonathan171.workers.dev/")) {
        const rel = url.split("biblioteca.jesusjonathan171.workers.dev/")[1].split("?")[0];
        const local = path.join(ROOT, "__mirror__", rel);
        if (fs.existsSync(local)) {
          const ext = path.extname(local);
          const ct = ext === ".js" ? "text/javascript" : ext === ".css" ? "text/css" : ext === ".webp" ? "image/webp" : ext === ".json" ? "application/json" : "application/octet-stream";
          await cdp.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 200,
            responseHeaders: [{ name: "Content-Type", value: ct }],
            body: fs.readFileSync(local).toString("base64") });
          return;
        }
      }
      await cdp.send("Fetch.continueRequest", { requestId: p.requestId });
    } catch (e) {}
  });

  await cdp.send("Runtime.enable");
  await cdp.send("Page.enable");
  await cdp.send("Network.enable");
  await cdp.send("Fetch.enable", { patterns: [
    { urlPattern: "*/api/bino-examen*", requestStage: "Request" },
    { urlPattern: "*/api/bino-chat*", requestStage: "Request" },
    { urlPattern: "*://biblioteca.jesusjonathan171.workers.dev/*", requestStage: "Request" },
    { urlPattern: "*://cdnjs.cloudflare.com/*", requestStage: "Request" },
    { urlPattern: "*://cdn.jsdelivr.net/*", requestStage: "Request" },
  ] });
  await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
    source: `window.__GMF_VIVO_URL = ${JSON.stringify(base + "/api/gmf.json")};`,
  });

  // ============ P1: self-test con el MÓDULO REAL ============
  console.log("\n===== P1 self-test (módulo real) =====");
  await cdp.send("Page.navigate", { url: base + "/gmf-portada/index.html?selftest=1" });
  await cdp.waitFor(`document.title.indexOf("SELFTEST") === 0`, "selftest en el título");
  await sleep(1500);
  const title = await cdp.eval("document.title");
  const selftest = await cdp.eval(`(document.getElementById("selftest")||{}).textContent || ""`);
  console.log("título: " + title);
  console.log(selftest.split("\n").filter((l) => l.indexOf("FAIL") === 0 || l.indexOf("examen") >= 0).join("\n"));
  check("módulo examen real cargó (GMF_EXAMEN)", await cdp.eval("!!window.GMF_EXAMEN"));

  // ============ P2: anillo héroe ¿anima? ============
  console.log("\n===== P2 anillo héroe =====");
  await cdp.send("Page.navigate", { url: base + "/gmf-portada/index.html" });
  await cdp.waitFor(`!!document.getElementById("ring-prog")`, "anillo presente");
  await sleep(300);
  const ringSamples = [];
  for (let i = 0; i < 4; i++) {
    ringSamples.push(await cdp.eval(`JSON.stringify({off: document.getElementById("ring-prog").getAttribute("stroke-dashoffset"), val: (document.getElementById("cumplidas-valor")||{}).textContent, tr: getComputedStyle(document.getElementById("ring-prog")).transition})`));
    await sleep(600);
  }
  console.log("muestras anillo (t+0.3/0.9/1.5/2.1s):");
  ringSamples.forEach((s) => console.log("  " + s));
  const ringParsed = ringSamples.map((s) => JSON.parse(s));
  const ringStatic = ringParsed.every((r) => r.off === ringParsed[0].off && r.val === ringParsed[0].val);
  console.log(ringStatic ? "RESULTADO: anillo héroe ESTÁTICO (sin cambio en 2,1 s)" : "RESULTADO: anillo héroe CAMBIA en el tiempo");

  // ============ P3: comité ============
  console.log("\n===== P3 comité (ronda forzada) =====");
  await cdp.eval(`window.__comite && window.__comite.ronda()`);
  const comiteForzado = [];
  for (let i = 0; i < 8; i++) {
    comiteForzado.push(await cdp.eval(`JSON.stringify({t:${i}*500, actores: document.querySelectorAll(".comite-actor").length, srcs: Array.prototype.map.call(document.querySelectorAll(".comite-actor img"), function(x){ return x.getAttribute("src").split("/").pop(); }), ultima: window.__comite ? window.__comite.ultimaRonda() : null})`));
    await sleep(500);
  }
  comiteForzado.forEach((s) => console.log("  " + s));
  const cf0 = JSON.parse(comiteForzado[0]);
  check("comité forzado: crea actores en DOM", cf0.actores > 0);
  check("comité forzado: ultimaRonda registrada", !!(cf0.ultima && cf0.ultima.actores > 0));

  console.log("\n===== P3b comité natural (?comite=rapido, muestreo 500 ms, 20 s) =====");
  await cdp.send("Page.navigate", { url: base + "/gmf-portada/index.html?comite=rapido" });
  await cdp.waitFor(`!!document.getElementById("ring-prog")`, "anillo presente (rapido)");
  let seenActors = 0, samples = 0, lastUltima = null;
  for (let i = 0; i < 40; i++) {
    const s = await cdp.eval(`JSON.stringify({actores: document.querySelectorAll(".comite-actor").length, ultima: window.__comite ? window.__comite.ultimaRonda() : null})`);
    const o = JSON.parse(s);
    samples++;
    if (o.actores > 0) seenActors++;
    if (o.ultima) lastUltima = o.ultima;
    await sleep(500);
  }
  console.log(`muestras con actores: ${seenActors}/${samples}; ultimaRonda: ${JSON.stringify(lastUltima)}`);
  check("comité natural: actúa solo (ronda a los ~8 s, visible en muestreo 500 ms)", seenActors > 0 && !!lastUltima);

  // ============ P4: preguntas reales → vista ============
  console.log("\n===== P4 preguntas reales del módulo =====");
  const pool = await cdp.eval(`JSON.stringify((window.__binoPoolExamen ? window.__binoPoolExamen() : []).map(function(p){ return {clave: p.clave, vista: p.vista, peso: p.peso, efectoSpec: p.grafico && p.grafico.efecto, tipoSpec: p.grafico && p.grafico.tipo}; }))`);
  console.log(pool);
  const poolArr = JSON.parse(pool);
  check("pool real trae 5+ preguntas", poolArr.length >= 5);
  const conVista = poolArr.filter((p) => !!p.vista).length;
  console.log(`preguntas con vista: ${conVista}/${poolArr.length}`);
  // ¿qué pinta graficoPregunta con una pregunta real?
  const grafReal = await cdp.eval(`(function(){
    var pool = window.__binoPoolExamen ? window.__binoPoolExamen() : [];
    if(!pool.length) return "sin-pool";
    var h = window.__binoGraficoPregunta(pool[0]);
    var tmp = document.createElement("div"); tmp.innerHTML = h;
    return JSON.stringify({clave: pool[0].clave, len: h.length, barras: tmp.querySelectorAll(".ex-gbar i").length, anillo: tmp.querySelectorAll(".ex-ring").length, tit: (tmp.querySelector(".ex-gtit")||{}).textContent || ""});
  })()`);
  console.log("graficoPregunta(pregunta real #1): " + grafReal);
  const gr = JSON.parse(grafReal);
  console.log(gr.barras === 0 && gr.anillo === 0
    ? "RESULTADO: la pregunta real pinta tabla global SIN barras ni anillo → ningún efecto LifeFX se dispara"
    : "RESULTADO: la pregunta real SÍ pinta barras/anillo");

  // ============ P5: efectos directos por vista sintética ============
  console.log("\n===== P5 efectos directos (vista sintética) =====");
  async function sampleBars(vista, clave) {
    // Monta el gráfico en un panel real del DOM y anima; muestrea transform scaleX de la 1ª barra + texto contador
    return await cdp.eval(`(function(){
      var panel = document.getElementById("ex-grafico") || (function(){ var d = document.createElement("div"); d.id = "ex-grafico"; document.body.appendChild(d); return d; })();
      panel.hidden = false;
      panel.innerHTML = window.__binoGraficoPregunta({vista: ${JSON.stringify(vista)}, clave: ${JSON.stringify(clave)}});
      window.__binoAnimarGrafico(panel, ${JSON.stringify(vista)});
      return "montado";
    })()`);
  }
  async function probeBar(label, ms) {
    const out = [];
    for (let i = 0; i < ms.length; i++) {
      if (i > 0) await sleep(ms[i] - ms[i - 1]);
      out.push(await cdp.eval(`JSON.stringify({t:${ms[i]}, bar: (function(){ var b = document.querySelector("#ex-grafico .ex-gbar i"); if(!b) return null; var cs = getComputedStyle(b); return {w: b.style.width, anim: cs.animationName, tf: cs.transform}; })(), val: (function(){ var b = document.querySelector("#ex-grafico .ex-gfila b[data-contar]"); return b ? b.textContent : null; })(), ringVal: (function(){ var v = document.querySelector("#ex-grafico [data-contar]"); return v ? v.textContent : null; })(), ringOff: (function(){ var p = document.querySelector("#ex-grafico .ring .prog"); return p ? (p.style.strokeDashoffset || p.getAttribute("stroke-dashoffset")) : null; })()})`));
    }
    console.log("--- " + label + " ---");
    out.forEach((s) => console.log("  " + s));
    return out;
  }
  // resorte: cumplidas-gestor (26 barras)
  await sampleBars("cumplidas-gestor", "x");
  const res = await probeBar("resorte (vista cumplidas-gestor)", [100, 300, 600, 900, 1300, 1800]);
  const resVals = res.map((s) => JSON.parse(s));
  const resMoved = resVals.some((r, i) => i > 0 && r.bar && r.bar.tf !== resVals[0].bar.tf);
  const resOvershoot = resVals.some((r) => r.bar && /matrix\((1\.[0-9]+)/.test(r.bar.tf || ""));
  check("resorte: la barra se mueve en el tiempo (scaleX cambia)", resMoved);
  console.log(resOvershoot ? "note: resorte con sobreimpulso >1 detectado en muestreo" : "note: sin sobreimpulso >1 captado en el muestreo (puede caer entre muestras)");
  // meta: misiones (fila cumplimiento en riesgo, pulso infinito)
  await sampleBars("misiones", "x");
  const meta = await probeBar("meta (vista misiones)", [100, 1200, 2100, 3000]);
  const metaVals = meta.map((s) => JSON.parse(s));
  const metaRowRaw = await cdp.eval(`(function(){ var f = document.querySelector('#ex-grafico .ex-gfila[data-riesgo="1"]'); if(!f) return JSON.stringify({sinFila: true}); var cs = getComputedStyle(f); return JSON.stringify({anim: cs.animationName, filter: cs.filter}); })()`);
  console.log("fila en riesgo (datos v2): " + metaRowRaw);
  const metaRow = JSON.parse(metaRowRaw);
  if (metaRow.sinFila) {
    console.log("RESULTADO: con los datos v2 NINGUNA misión está en 0 → no hay fila data-riesgo=1 → meta-pulso NO se dispara (depende del dato)");
    // Mecanismo: forzar una fila en riesgo y verificar que el pulso sí se aplica y late.
    // (animarPanelGrafico fija la animación dentro de un doble rAF: hay que leer DESPUÉS.)
    await cdp.eval(`(function(){
      var panel = document.getElementById("ex-grafico");
      panel.innerHTML = "<div class='ex-gtit'>Misiones (prueba mecanismo)</div>" +
        "<div class='ex-gfila' data-riesgo='1'><span class='ex-get'>Cumplimiento ≥ 80 %</span><span class='ex-gbar'><i data-w='4' style='width:0%'></i></span><b data-contar='0' data-formato='pct1'>0,0 %</b></div>";
      window.__binoAnimarGrafico(panel, "misiones");
      return "ok";
    })()`);
    await sleep(250);
    const mech = await cdp.eval(`(function(){ var f = document.querySelector('#ex-grafico .ex-gfila[data-riesgo="1"]'); var cs = getComputedStyle(f); var an = f.getAnimations().map(function(a){ return {n: a.animationName, st: a.playState, t: Math.round(a.currentTime)}; }); return JSON.stringify({anim: cs.animationName, dur: cs.animationDuration, iter: cs.animationIterationCount, anims: an}); })()`);
    console.log("mecanismo meta-pulso (fila forzada, +250 ms): " + mech);
    const mechO = JSON.parse(mech);
    check("meta-pulso (mecanismo): fila en riesgo recibe exMetaBajo infinita", (mechO.anim || "").indexOf("exMetaBajo") >= 0 && mechO.iter === "infinite");
    // ¿late de verdad? la animación tiene delay 1 s y periodo 1,8 s: muestrear currentTime
    // de la animación en dos instantes separados (debe avanzar) y el filter tras el delay.
    await sleep(1200);
    const g1 = await cdp.eval(`(function(){ var f = document.querySelector('#ex-grafico .ex-gfila[data-riesgo="1"]'); return JSON.stringify({t: f.getAnimations().map(function(a){ return Math.round(a.currentTime); }), filter: getComputedStyle(f).filter}); })()`);
    await sleep(700);
    const g2 = await cdp.eval(`(function(){ var f = document.querySelector('#ex-grafico .ex-gfila[data-riesgo="1"]'); return JSON.stringify({t: f.getAnimations().map(function(a){ return Math.round(a.currentTime); }), filter: getComputedStyle(f).filter}); })()`);
    console.log("animación fila riesgo t+1.45s=" + g1 + " t+2.15s=" + g2);
    const g1o = JSON.parse(g1), g2o = JSON.parse(g2);
    check("meta-pulso (mecanismo): la animación avanza en el tiempo (currentTime crece)", (g1o.t[0] != null && g2o.t[0] != null && g2o.t[0] > g1o.t[0]));
    console.log("filter fila riesgo t+1.45s=" + g1o.filter + " t+2.15s=" + g2o.filter);
  } else {
    check("meta-pulso: fila en riesgo con animación exMetaBajo infinita", (metaRow.anim || "").indexOf("exMetaBajo") >= 0);
  }
  // anillo-progreso: global + clave cumplidas-global
  await sampleBars("global", "cumplidas-global");
  const ani = await probeBar("anillo-progreso (vista global, clave cumplidas-global)", [100, 400, 800, 1200, 1600]);
  const aniVals = ani.map((s) => JSON.parse(s));
  const aniMoved = aniVals.some((r, i) => i > 0 && r.ringVal !== aniVals[0].ringVal);
  const aniOffMoved = aniVals.some((r, i) => i > 0 && r.ringOff !== aniVals[0].ringOff);
  check("anillo-progreso: el número cuenta (0→valor) y el dashoffset barre", aniMoved && aniOffMoved);
  // escalonado: ¿alguna vista lo produce? (vista desconocida → tabla global, sin barras)
  await sampleBars("desconocida-xyz", "x");
  const esc = await cdp.eval(`JSON.stringify({barras: document.querySelectorAll("#ex-grafico .ex-gbar i").length, anillo: document.querySelectorAll("#ex-grafico .ex-ring").length, tit: (document.querySelector("#ex-grafico .ex-gtit")||{}).textContent || ""})`);
  console.log("vista desconocida (ruta escalonado por defecto): " + esc);
  const escO = JSON.parse(esc);
  console.log(escO.barras === 0
    ? "RESULTADO: escalonado NO tiene ninguna vista con barras: el efecto por defecto nunca anima nada"
    : "RESULTADO: vista desconocida SÍ pinta barras");

  // ============ P6: piso 3D ============
  console.log("\n===== P6 piso 3D =====");
  await cdp.send("Page.navigate", { url: base + "/piso-3d-gmf/index.html" });
  await cdp.waitFor(`!!window.__escenaConstruida`, "escena construida");
  await sleep(1500);
  const info = await cdp.eval(`JSON.stringify({render: window.__infoRender ? window.__infoRender() : null, avatares: window.__avatarAspecto ? window.__avatarAspecto().length : null, sello: (document.querySelector(".sello, #sello, .live")||{}).textContent || ""})`);
  console.log("piso info: " + info);
  const infoO = JSON.parse(info);
  check("piso 3D: escena real con draw calls > 0", infoO.render && infoO.render.calls > 0);
  await cdp.shot(path.join(SHOTS, "piso-t0.png"));
  await sleep(2500);
  await cdp.shot(path.join(SHOTS, "piso-t1.png"));
  console.log("screenshots: " + path.join(SHOTS, "piso-t0.png") + " / piso-t1.png");
  // conteo de píxeles distintos con PIL
  try {
    const diff = execSync(`python3 -c "
from PIL import Image, ImageChops
import sys
a = Image.open('${path.join(SHOTS, "piso-t0.png")}').convert('RGB')
b = Image.open('${path.join(SHOTS, "piso-t1.png")}').convert('RGB')
d = ImageChops.difference(a, b)
bbox = d.getbbox()
import numpy as np
arr = np.asarray(d.convert('L'))
nz = int((arr > 12).sum())
print(f'DIFF px>12: {nz} de {arr.size} ({100.0*nz/arr.size:.2f}%) bbox={bbox}')
"`, { encoding: "utf8" });
    console.log(diff.trim());
    const m = /DIFF px>12: (\d+)/.exec(diff);
    check("piso 3D: movimiento real entre t0 y t1 (píxeles distintos > 0)", !!m && parseInt(m[1], 10) > 0);
  } catch (e) {
    note("diff PIL falló: " + e.message.slice(0, 200));
    const h0 = execSync(`sha1sum ${path.join(SHOTS, "piso-t0.png")} | cut -d' ' -f1`, { encoding: "utf8" }).trim();
    const h1 = execSync(`sha1sum ${path.join(SHOTS, "piso-t1.png")} | cut -d' ' -f1`, { encoding: "utf8" }).trim();
    console.log("sha1 t0=" + h0 + " t1=" + h1);
    check("piso 3D: screenshots t0/t1 distintos (hash)", h0 !== h1);
  }

  // ============ errores ============
  console.log("\n===== errores acumulados =====");
  console.log("consoleErrs: " + JSON.stringify(consoleErrs.slice(0, 5)));
  console.log("pageErrs: " + JSON.stringify(pageErrs.slice(0, 5)));
  console.log("netFails: " + JSON.stringify(netFails.slice(0, 5)));
  console.log("badResponses: " + JSON.stringify(badResponses.slice(0, 5)));
  check("0 pageerrors en todo el pase", pageErrs.length === 0);

  console.log("\n=== RESUMEN ===");
  console.log("fallos: " + failures.length);
  failures.forEach((f) => console.log(" - " + f));
  cleanup();
  process.exit(failures.length ? 1 : 0);
}

main().catch((e) => { console.error("HARNESS ERROR", e); process.exit(2); });
