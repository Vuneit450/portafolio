#!/usr/bin/env node
/* Harness de verificación para la 6ª tarjeta (Piso 3D) en las Portadas
 * TikTok y Total Play — contra el MÓDULO REAL de examen (no stub).
 * Uso: node harness-piso.js tiktok|totalplay [ruta-a-index.html]
 * Sin ruta: usa VERIF_STAGING_<LIBRO> o el stage del libro.
 * - Sirve la Portada + módulo real de examen + JSON local en 127.0.0.1.
 * - Self-test (?selftest=1) con 0 errores de consola/JS/red.
 * - DOM: anillo, 6 tarjetas, 5 hrefs Tableau intactos + href piso 3D.
 * - Puerta: clic en la 6ª tarjeta sin 5/5 abre el examen; con 5/5 navega.
 * - Layout 1440x900 (3 cols) y 390x844 (2 cols): sin desborde, sin solape.
 * Intercepta /api/bino-examen y /api/bino-chat con respuestas enlatadas:
 * no gasta intentos reales ni depende del worker.
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn, execSync } = require("child_process");

const BOOK = process.argv[2];
if (BOOK !== "tiktok" && BOOK !== "totalplay") {
  console.error("uso: node harness-piso.js tiktok|totalplay [ruta-a-index.html]");
  process.exit(2);
}
const CFG = {
  tiktok: {
    staging: process.env.VERIF_STAGING_TIKTOK || path.join(process.env.HOME, "workspace/enlace-piso-portadas/portafolio/tiktok-portada/index.html"),
    portadaDir: "tiktok-portada",
    examenDir: "examen-tiktok",
    examenFile: "examen-tiktok.js",
    examenGlobal: "TIKTOK_EXAMEN",
    jsonSrc: process.env.VERIF_JSON_TIKTOK || path.join(process.env.HOME, "workspace/modelo-inter-x3/tiktok-datos/tiktok.json"),
    apiPath: "tiktok.json",
    vivoVar: "__TIKTOK_VIVO_URL",
    ringId: "cumplimiento-valor",
    ringTxt: "60,6",
    selftestTotal: 59,
    port: 9341,
    root: "/tmp/piso-harness-root-tiktok",
    profile: "/tmp/piso-harness-profile-tiktok",
    hrefs: ["Direccin", "Operacin", "Seguimiento", "Comit", "ComitDesempeo"],
    pisoHref: "https://vuneit450.github.io/portafolio/portafolio/piso-3d-tiktok/",
    pisoTxt: "los 22 asesores",
  },
  totalplay: {
    staging: process.env.VERIF_STAGING_TOTALPLAY || path.join(process.env.HOME, "workspace/enlace-piso-portadas/portafolio/totalplay-portada/index.html"),
    portadaDir: "totalplay-portada",
    examenDir: "examen-totalplay",
    examenFile: "examen-totalplay.js",
    examenGlobal: "TOTALPLAY_EXAMEN",
    jsonSrc: process.env.VERIF_JSON_TOTALPLAY || path.join(process.env.HOME, "workspace/modelo-inter-x3/totalplay-datos/totalplay.json"),
    apiPath: "totalplay.json",
    vivoVar: "__TOTALPLAY_VIVO_URL",
    ringId: "contacto-valor",
    ringTxt: "29,7",
    selftestTotal: 62,
    port: 9342,
    root: "/tmp/piso-harness-root-totalplay",
    profile: "/tmp/piso-harness-profile-totalplay",
    hrefs: ["Direccin", "Operacin", "Seguimiento", "AVANCEDECARTERA", "OPERATIVOADHERENCIA"],
    pisoHref: "https://vuneit450.github.io/portafolio/portafolio/piso-3d-totalplay/",
    pisoTxt: "los 117 asesores",
  },
}[BOOK];
if (process.argv[3]) CFG.staging = path.resolve(process.argv[3]);
if (process.argv[4]) CFG.jsonSrc = path.resolve(process.argv[4]);

const CHROME = process.env.CHROME_HEADLESS_SHELL || path.join(process.env.HOME, ".cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell");
const DEBUG_PORT = CFG.port;
const ROOT = CFG.root;

let failures = [];
function fail(m) { failures.push(m); console.log("FAIL " + m); }
function ok(m) { console.log("ok   " + m); }
function check(n, c) { c ? ok(n) : fail(n); return !!c; }

function prepareRoot() {
  fs.rmSync(ROOT, { recursive: true, force: true });
  fs.mkdirSync(path.join(ROOT, CFG.portadaDir), { recursive: true });
  fs.mkdirSync(path.join(ROOT, CFG.examenDir), { recursive: true });
  fs.mkdirSync(path.join(ROOT, "api"), { recursive: true });
  fs.copyFileSync(CFG.staging, path.join(ROOT, CFG.portadaDir, "index.html"));
  const examenSrc = process.env.VERIF_EXAMEN || path.join(process.env.HOME, "workspace/modelo-inter-x3/") +
    (BOOK === "tiktok" ? "tiktok-construccion/examen-tiktok/examen-tiktok.js"
                       : "totalplay-construccion/examen-totalplay/examen-totalplay.js");
  fs.copyFileSync(examenSrc, path.join(ROOT, CFG.examenDir, CFG.examenFile));
  fs.copyFileSync(CFG.jsonSrc, path.join(ROOT, "api", CFG.apiPath));
  const mirror = ["css/bino.css", "js/bino/bino-acciones.js", "js/bino/bino-relleno.js", "js/bino/bino.js"];
  ["lina", "don_billeton", "don_pesos", "sofi"].forEach((pj) => {
    ["normal", "senala", "saluda", "celebra", "sorpresa"].forEach((pose) => {
      mirror.push(`js/bino/personajes/${pj}_${pose}.webp`);
    });
  });
  for (const rel of mirror) {
    const dest = path.join(ROOT, "__mirror__", rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    try {
      execSync(`curl -s --max-time 20 -o ${JSON.stringify(dest)} ${JSON.stringify("https://biblioteca.jesusjonathan171.workers.dev/" + rel)}`, { stdio: "ignore" });
      if (fs.statSync(dest).size === 0) throw new Error("vacío");
    } catch (e) { console.log("note espejo sin descargar: " + rel); }
  }
}

const MIME = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json" };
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
}

async function main() {
  prepareRoot();
  const { srv, port } = await serve();
  const base = `http://127.0.0.1:${port}`;
  console.log("sirviendo " + base + " [" + BOOK + "] staging=" + CFG.staging);

  const chrome = spawn(CHROME, ["--no-sandbox", "--disable-gpu",
    "--remote-debugging-port=" + DEBUG_PORT, "--user-data-dir=" + CFG.profile, "about:blank"],
    { stdio: "ignore" });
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
  cdp.on("Log.entryAdded", (p) => {
    if (p.entry.level === "error") consoleErrs.push(p.entry.text + " " + (p.entry.url || ""));
  });
  cdp.on("Network.loadingFailed", (p) => { netFails.push(p.errorText + " " + (p.type || "")); });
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
          body: body({ respuesta: "ok" }) });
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
    } catch (e) {}
  });

  await cdp.send("Runtime.enable");
  await cdp.send("Page.enable");
  await cdp.send("Log.enable");
  await cdp.send("Network.enable");
  await cdp.send("Fetch.enable", { patterns: [
    { urlPattern: "*/api/bino-examen*", requestStage: "Request" },
    { urlPattern: "*/api/bino-chat*", requestStage: "Request" },
    { urlPattern: "*://biblioteca.jesusjonathan171.workers.dev/*", requestStage: "Request" },
  ] });
  await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
    source: `window.${CFG.vivoVar} = ${JSON.stringify(base + "/api/" + CFG.apiPath)};`,
  });

  // ---------- 1. Self-test (módulo real) ----------
  await cdp.send("Page.navigate", { url: base + "/" + CFG.portadaDir + "/index.html?selftest=1" });
  await cdp.waitFor(`document.title.indexOf("SELFTEST") === 0`, "selftest en el título");
  await sleep(1500);
  const title = await cdp.eval("document.title");
  const selftest = await cdp.eval(`(document.getElementById("selftest")||{}).textContent || ""`);
  const m = /SELFTEST (\d+)\/(\d+)/.exec(title || "");
  console.log("--- SELFTEST " + title + " ---");
  if (m && m[1] !== m[2]) console.log(selftest.split("\n").filter((l) => l.indexOf("FAIL") === 0).join("\n"));
  check("self-test completo (" + title + ")", !!m && m[1] === m[2]);
  check("self-test total esperado " + CFG.selftestTotal, !!m && Number(m[2]) === CFG.selftestTotal);
  check("0 errores de consola", consoleErrs.length === 0);
  if (consoleErrs.length) console.log("consoleErrs:", consoleErrs.slice(0, 5));
  check("0 pageerrors", pageErrs.length === 0);
  if (pageErrs.length) console.log("pageErrs:", pageErrs.slice(0, 5));
  check("0 fallos de red", netFails.length === 0);
  if (netFails.length) console.log("netFails:", netFails.slice(0, 5));
  check("0 respuestas HTTP >= 400", badResponses.length === 0);
  if (badResponses.length) console.log("badResponses:", badResponses.slice(0, 5));
  check("módulo examen " + CFG.examenGlobal + " cargó (módulo real)", await cdp.eval("!!window." + CFG.examenGlobal));

  // ---------- 2. DOM: anillo + 6 tarjetas + hrefs ----------
  const dom = await cdp.eval(`JSON.stringify({
    ring: (document.getElementById("${CFG.ringId}")||{}).textContent,
    nav: document.querySelectorAll(".nav-grid .nav-card").length,
    titulo: (document.querySelector(".nav-title")||{}).textContent,
    hrefs: Array.prototype.map.call(document.querySelectorAll(".nav-grid .nav-card"), function(a){ return a.getAttribute("href"); }),
    titulos: Array.prototype.map.call(document.querySelectorAll(".nav-grid .nav-card h3"), function(h){ return h.textContent; }),
    pisoTxt: (document.querySelectorAll(".nav-grid .nav-card p")[5]||{}).textContent
  })`);
  const d = JSON.parse(dom);
  console.log("--- DOM ---", JSON.stringify(d));
  check("anillo pinta " + CFG.ringTxt, (d.ring || "").indexOf(CFG.ringTxt) >= 0);
  check("6 tarjetas en el nav-grid", d.nav === 6);
  check("título nav menciona piso 3D", (d.titulo || "").indexOf("PISO 3D") >= 0);
  CFG.hrefs.forEach((slug, i) => check("href " + (i + 1) + " intacto (/" + slug + ")", (d.hrefs[i] || "").endsWith("/" + slug)));
  check("href 6º = piso 3D en vivo", d.hrefs[5] === CFG.pisoHref);
  check("6ª tarjeta se llama Piso 3D", d.titulos[5] === "Piso 3D");
  check("6ª tarjeta describe " + CFG.pisoTxt, (d.pisoTxt || "").indexOf(CFG.pisoTxt) >= 0);

  // ---------- 3. Puerta: la 6ª tarjeta está bajo el mismo candado ----------
  await cdp.eval("try{ localStorage.clear(); sessionStorage.clear(); }catch(e){}");
  await cdp.send("Page.navigate", { url: base + "/" + CFG.portadaDir + "/index.html" });
  await sleep(2000);
  const puertaAntes = await cdp.eval(`(function(){
    var a = document.querySelectorAll(".nav-grid .nav-card")[5];
    var ev = new MouseEvent("click", {bubbles: true, cancelable: true});
    a.dispatchEvent(ev);
    return { prevenido: ev.defaultPrevented, examen: document.getElementById("bino-examen").classList.contains("on") };
  })()`);
  console.log("--- PUERTA sin 5/5 ---", JSON.stringify(puertaAntes));
  check("sin 5/5: clic en Piso 3D abre el examen (no navega)", puertaAntes.prevenido === true && puertaAntes.examen === true);
  await cdp.eval(`(function(){
    try{
      var hoy = new Date().toLocaleDateString("en-CA", {timeZone: "America/Mexico_City"});
      localStorage.setItem("bino-examen-hecho", hoy);
    }catch(e){}
  })()`);
  await cdp.send("Page.navigate", { url: base + "/" + CFG.portadaDir + "/index.html" });
  await sleep(2000);
  const puertaDespues = await cdp.eval(`(function(){
    var a = document.querySelectorAll(".nav-grid .nav-card")[5];
    var ev = new MouseEvent("click", {bubbles: true, cancelable: true});
    a.dispatchEvent(ev);
    return { prevenido: ev.defaultPrevented, examen: document.getElementById("bino-examen").classList.contains("on") };
  })()`);
  console.log("--- PUERTA con 5/5 ---", JSON.stringify(puertaDespues));
  check("con 5/5: clic en Piso 3D ya no se bloquea", puertaDespues.prevenido === false && puertaDespues.examen === false);

  // ---------- 4. Layout 1440x900 y 390x844 ----------
  async function layout(w, h, mobile, colsEsperadas, etiqueta) {
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile: !!mobile });
    await cdp.send("Page.navigate", { url: base + "/" + CFG.portadaDir + "/index.html" });
    await sleep(2500);
    const geo = await cdp.eval(`JSON.stringify((function(){
      var grid = document.querySelector(".nav-grid");
      var cs = getComputedStyle(grid);
      var cols = cs.gridTemplateColumns.split(" ").filter(Boolean).length;
      var cards = Array.prototype.map.call(document.querySelectorAll(".nav-grid .nav-card"), function(a){
        var r = a.getBoundingClientRect();
        return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height),
          right: Math.round(r.right), bottom: Math.round(r.bottom) };
      });
      var solape = false;
      for (var i = 0; i < cards.length; i++) for (var j = i + 1; j < cards.length; j++) {
        var a = cards[i], b = cards[j];
        if (a.x < b.right && b.x < a.right && a.y < b.bottom && b.y < a.bottom) solape = true;
      }
      return { scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
        cols: cols, cards: cards, solape: solape };
    })())`);
    const g = JSON.parse(geo);
    console.log("--- LAYOUT " + etiqueta + " ---", JSON.stringify(g));
    check(etiqueta + ": sin desborde horizontal", g.scrollW <= w);
    check(etiqueta + ": retícula de " + colsEsperadas + " columnas", g.cols === colsEsperadas);
    check(etiqueta + ": 6 tarjetas visibles (ancho y alto > 0)", g.cards.length === 6 && g.cards.every((c) => c.w > 0 && c.h > 0));
    check(etiqueta + ": tarjetas dentro del ancho (" + w + ")", g.cards.every((c) => c.x >= 0 && c.right <= w));
    check(etiqueta + ": sin solape entre tarjetas", g.solape === false);
    check(etiqueta + ": 6ª tarjeta en su sitio (última fila)", g.cards[5].y >= g.cards[2].y);
    await cdp.send("Emulation.clearDeviceMetricsOverride");
  }
  await layout(1440, 900, false, 3, "1440x900");
  await layout(390, 844, true, 2, "390x844");

  console.log("\n=== RESUMEN " + BOOK.toUpperCase() + " ===");
  console.log("fallos: " + failures.length);
  failures.forEach((f) => console.log(" - " + f));
  cleanup();
  process.exit(failures.length ? 1 : 0);
}

main().catch((e) => { console.error("HARNESS ERROR", e); process.exit(2); });
