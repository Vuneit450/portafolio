/* Sonda atómica acumulado-periodo: construir + animar + muestrear en UN SOLO
 * eval, para distinguir "la animación terminó antes de muestrear" de
 * "la animación no corre". Reutiliza el espejo de la corrida anterior
 * (/tmp/verif-tp-portada-final) y el mismo chrome-headless-shell.
 * Uso: node sonda-serie.cjs
 * Env: VERIF_RAIZ, VERIF_PERFIL, VERIF_PUERTO_CDP (9344), VERIF_PAGINA,
 * VERIF_CLAVE_SERIE (serie-promesas-mes), CHROME_HEADLESS_SHELL.
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const ROOT = process.env.VERIF_RAIZ || "/tmp/verif-tp-portada-final";
const PROFILE = process.env.VERIF_PERFIL || "/tmp/sonda-serie-profile";
const CHROME = process.env.CHROME_HEADLESS_SHELL || path.join(process.env.HOME, ".cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell");

const MIME = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".webp": "image/webp" };
function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end("nf"); return; }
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
}

const PROBE = `(function(){
  return new Promise(function(res){
    var q = null;
    window.__binoPoolExamen().forEach(function(p){ if(p.clave === (process.env.VERIF_CLAVE_SERIE || "serie-promesas-mes")) q = p; });
    var div = document.createElement("div");
    div.id = "ex-test-serie";
    document.getElementById("bino-examen").appendChild(div);
    div.innerHTML = window.__binoGraficoPregunta(q);
    var t0 = Date.now();
    window.__binoAnimarGrafico(div, q.vista, q.grafico.efecto);
    var tAnim = Date.now() - t0;
    function scaleX(el){ var cs = getComputedStyle(el); var m = cs.transform; if(!m || m === "none") return 1; var mm = /matrix\\(([^)]+)\\)/.exec(m); return mm ? parseFloat(mm[1].split(",")[0]) : 1; }
    var out = { tAnimLlamada: tAnim, muestras: [] };
    var iv = setInterval(function(){
      var dt = Date.now() - t0;
      var bars = div.querySelectorAll(".ex-gbar i");
      var vals = [];
      bars.forEach(function(b){ vals.push(+scaleX(b).toFixed(3)); });
      var anims = [];
      try {
        bars[0].getAnimations().forEach(function(a){ anims.push({state: a.playState, t: a.currentTime === null ? null : Math.round(a.currentTime), dur: a.effect ? Math.round(a.effect.getTiming().duration) : null, delay: a.effect ? Math.round(a.effect.getTiming().delay) : null}); });
      } catch(e){ anims.push({error: String(e)}); }
      out.muestras.push({t: dt, v: vals, animName: bars.length ? getComputedStyle(bars[0]).animationName : null, wa: anims});
      if(dt >= 2000){ clearInterval(iv); res(out); }
    }, 50);
  });
})()`;

async function main() {
  const { srv, port } = await serve();
  const base = "http://127.0.0.1:" + port;
  const chrome = spawn(CHROME, ["--no-sandbox", "--disable-gpu",
    "--remote-debugging-port=" + (process.env.VERIF_PUERTO_CDP || 9344), "--user-data-dir=" + PROFILE, "about:blank"],
    { stdio: "ignore", env: Object.assign({}, process.env, { TZ: "UTC" }) });
  const cleanup = () => { try { chrome.kill(); } catch (e) {} srv.close(); };
  process.on("exit", cleanup);
  const targets = await getJson("http://127.0.0.1:" + (process.env.VERIF_PUERTO_CDP || 9344) + "/json/list");
  const page = targets.find((t) => t.type === "page");
  const cdp = new CDP(page.webSocketDebuggerUrl);
  await cdp.connect();
  cdp.on("Fetch.requestPaused", async (p) => {
    try {
      const url = p.request.url;
      const body = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64");
      if (p.request.method === "OPTIONS") {
        await cdp.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 204,
          responseHeaders: [{ name: "Access-Control-Allow-Origin", value: "*" },
            { name: "Access-Control-Allow-Methods", value: "GET, POST, OPTIONS" },
            { name: "Access-Control-Allow-Headers", value: "content-type" }], body: "" });
        return;
      }
      if (url.includes("/api/bino-examen")) {
        await cdp.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 200,
          responseHeaders: [{ name: "Content-Type", value: "application/json" },
            { name: "Access-Control-Allow-Origin", value: "*" }],
          body: body(p.request.method === "POST" ? { ok: true } : { fecha: new Date().toISOString().slice(0, 10), proximo_intento: 1, bloqueado: false }) });
        return;
      }
      if (url.includes("/api/bino-chat")) {
        await cdp.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 200,
          responseHeaders: [{ name: "Content-Type", value: "application/json" },
            { name: "Access-Control-Allow-Origin", value: "*" }], body: body({}) });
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
  await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] });
  await cdp.send("Page.navigate", { url: base + (process.env.VERIF_PAGINA || "/portafolio/totalplay-portada/index.html") });
  await sleep(3000);
  const out = await cdp.eval(PROBE);
  console.log("tAnimLlamada(ms):", out.tAnimLlamada);
  out.muestras.forEach((m) => {
    console.log("t=" + m.t + " v=[" + m.v.join(",") + "] anim=" + m.animName + " wa=" + JSON.stringify(m.wa));
  });
  cleanup();
  process.exit(0);
}
main().catch((e) => { console.error("SONDA ERROR", e); process.exit(2); });
