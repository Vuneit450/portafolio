/* Verificación de la parte EXAMEN (hallazgos 1, 3, 4, 9 y 10, estrés pase 1).
 * Uso: node verificar-parte.cjs [ruta-json]
 * Por defecto lee /tmp/totalplay.json (descargado en vivo con curl + UA de
 * navegador). No toca el worker, no gasta intentos (todo en local contra el
 * módulo real). Cero errores = salida 0 y "OK".
 * Correlo con varias zonas para el hallazgo 10, p. ej.:
 *   TZ=UTC node verificar-parte.cjs
 *   TZ=America/New_York node verificar-parte.cjs
 *   TZ=Asia/Tokyo node verificar-parte.cjs
 */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const TP = require("./examen-totalplay.js");

const JSON_PATH = process.argv[2] || process.env.VERIF_DATOS || path.join(process.cwd(), "totalplay.json");
const datos = JSON.parse(fs.readFileSync(JSON_PATH, "utf8"));

let n = 0;
function check(nombre, fn) { n++; fn(); console.log("ok " + n + " - " + nombre); }

/* ---------- cálculo independiente desde el JSON ---------- */
const a = datos.por_asesor.filter((x) => typeof x.cuentas === "number");
const seg = datos.por_segmento;
const serie = datos.serie_diaria;
const suma = (arr, k) => arr.reduce((s, x) => s + (x[k] || 0), 0);
const kpi = (id) => datos.kpis.find((k) => k.id === id).valor;
const fmtPct1 = (v) => (Math.round(v * 10) / 10).toLocaleString("es-MX", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " %";
const fmtInt = (v) => Math.round(v).toLocaleString("es-MX");
const fmtMXN = (v) => "$" + Number(v).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const fmtDia = (iso) => { const p = String(iso).split("-"); return parseInt(p[2], 10) + " " + MESES[parseInt(p[1], 10) - 1] + " " + p[0]; };
const mediana = (vals) => { const v = [...vals].sort((x, y) => x - y); const m = Math.floor(v.length / 2); return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };

const g = a.filter((x) => x.cuentas >= 100);
const medianaContacto = mediana(g.map((x) => x.contacto_con_titular));
const topMonto = [...a].sort((x, y) => y.monto_recuperado - x.monto_recuperado)[0];
const seg29 = seg.find((x) => x.segmento === "2 a 9");
const seg4060 = seg.find((x) => x.segmento === "40 a 60");
const mejorDia = [...serie].sort((x, y) => y.monto_recuperado - x.monto_recuperado)[0];
const misionContacto = g.filter((x) => x.contacto_con_titular >= 20).length;
const misionPago = g.filter((x) => x.pagos >= 1).length;
const sinPago = a.filter((x) => x.pagos === 0).length;
/* Serie mensual independiente (hallazgo 4). */
const porMes = {};
serie.forEach((x) => { const m = x.fecha.slice(0, 7); porMes[m] = (porMes[m] || 0) + (x.promesas || 0); });
const mesesOrd = Object.keys(porMes).sort((x, y) => porMes[y] - porMes[x]);
const sumaMensual = Object.values(porMes).reduce((s, v) => s + v, 0);

const ESPERADO = {
  "tp-c21-equipo": fmtPct1(kpi("contacto_con_titular")),
  "cuentas-equipo": fmtInt(kpi("cuentas")),
  "monto-recuperado": fmtMXN(kpi("monto_recuperado")),
  "asesor-top-monto": String(topMonto.login),
  "segmento-contacto": fmtPct1(seg29.contacto_con_titular),
  "conversion-promesa-pago": fmtPct1(2.6),
  "asesor-top-contacto": "Asesor 56",
  "mejor-dia-monto": "15 jul 2026",
  "mision-contacto": "19",
  "mision-pago": "56",
  "asesores-sin-pago": "61",
  "promesas-equipo": "5,161",
  "serie-promesas-mes": "Julio (2,960)",
};
const EFECTOS_ESPERADOS = {
  "tp-c21-equipo": "anillo-progreso",
  "cuentas-equipo": "escalonado",
  "monto-recuperado": "escalonado",
  "asesor-top-monto": "resorte-barra",
  "segmento-contacto": "escalonado",
  "conversion-promesa-pago": "anillo-progreso",
  "asesor-top-contacto": "resorte-barra",
  "mejor-dia-monto": "escalonado",
  "mision-contacto": "meta-pulso",
  "mision-pago": "meta-pulso",
  "asesores-sin-pago": "meta-pulso",
  "promesas-equipo": "escalonado",
  "serie-promesas-mes": "acumulado-periodo",
};
const VISTAS_ESPERADAS = {
  "tp-c21-equipo": "global", "cuentas-equipo": "embudo",
  "monto-recuperado": "monto-segmento", "asesor-top-monto": "top-pago",
  "segmento-contacto": "segmento-contacto", "conversion-promesa-pago": "global",
  "asesor-top-contacto": "top-contacto", "mejor-dia-monto": "mejor-dia",
  "mision-contacto": "misiones", "mision-pago": "misiones",
  "asesores-sin-pago": "misiones", "promesas-equipo": "embudo",
  "serie-promesas-mes": "serie",
};

check("base: JSON en vivo + versión 1.1.0 + REGLAS intactas", () => {
  assert.equal(datos.actualizadoISO, "2026-12-02T01:45:31-06:00", "sello del JSON");
  assert.equal(a.length, 117);
  assert.equal(TP.VERSION, "1.1.0");
  assert.equal(TP.REGLAS.preguntasPorRonda, 5);
  assert.equal(TP.REGLAS.paraAprobar, 5);
  assert.equal(TP.REGLAS.intentosPorDia, 2);
  assert.equal(TP.REGLAS.zonaHoraria, "America/Mexico_City");
  assert.equal(TP.REGLAS.maxMinutos, 60);
  assert.equal(TP.REGLAS.guardaCuentas, 100);
  console.log("    sello: " + datos.actualizadoISO + " · zona del proceso: " + (process.env.TZ || "(sistema)") +
    " · meses serie: " + Object.keys(porMes).length + " · suma mensual promesas: " + fmtInt(sumaMensual));
});

check("(H1/H3) pool = 13 y cada spec usa un nombre final de efecto válido", () => {
  const pool = TP.pool(datos);
  assert.equal(pool.length, 13, "pool = 13 (12 + serie nueva): " + pool.map((p) => p.id).join(","));
  const porId = Object.fromEntries(pool.map((p) => [p.id, p]));
  for (const [id, efecto] of Object.entries(EFECTOS_ESPERADOS)) {
    assert.ok(porId[id], "falta en pool: " + id);
    assert.equal(porId[id].grafico.efecto, efecto, id + ": efecto=" + porId[id].grafico.efecto);
  }
  const usados = new Set(pool.map((p) => p.grafico.efecto));
  assert.deepEqual([...usados].sort(), ["acumulado-periodo", "anillo-progreso", "escalonado", "meta-pulso", "resorte-barra"]);
  assert.ok(!usados.has("resorte") && !usados.has("meta") && !usados.has("serie"),
    "sin nombres cortos ni 'serie' como efecto");
  const conteo = {};
  pool.forEach((p) => { conteo[p.grafico.efecto] = (conteo[p.grafico.efecto] || 0) + 1; });
  assert.deepEqual(conteo, { "anillo-progreso": 2, "escalonado": 5, "resorte-barra": 2, "meta-pulso": 3, "acumulado-periodo": 1 });
  console.log("    efectos: " + JSON.stringify(conteo));
});

check("(H1) cada nombre final existe en el catálogo o en el precedente GMF A2", () => {
  const catalogo = fs.readFileSync(process.env.VERIF_CATALOGO || path.join(process.env.HOME, "workspace/lifefx-fx/fx/dist/catalogo.md"), "utf8");
  assert.ok(catalogo.includes("`resorte-barra`"), "resorte-barra en dist/catalogo.md");
  assert.ok(catalogo.includes("`meta-pulso`"), "meta-pulso en dist/catalogo.md");
  const origen = process.env.VERIF_FX_ORIGEN || path.join(process.env.HOME, "workspace/arreglos-gmf/partes/extension/origen-galeria");
  for (const ef of ["anillo-progreso", "escalonado", "acumulado-periodo"]) {
    const src = fs.readFileSync(path.join(origen, ef + ".js"), "utf8");
    assert.ok(src.includes("LifeFX.efecto('" + ef + "'"), ef + " registrado en origen-galeria (precedente GMF A2)");
  }
  assert.ok(!catalogo.includes("`anillo-progreso`"), "anillo-progreso NO está en el catálogo de referencia (se añade al bundle, GMF A2)");
  assert.ok(!catalogo.includes("`escalonado`"), "escalonado NO está en el catálogo de referencia (se añade al bundle, GMF A2)");
});

check("(H1/GMF) cada pregunta trae pregunta/peso/vista (patrón GMF v1.1.0)", () => {
  const pool = TP.pool(datos);
  for (const p of pool) {
    assert.equal(p.pregunta, p.texto, p.id + ": pregunta === texto");
    assert.ok(Number.isInteger(p.peso) && p.peso > 0, p.id + ": peso entero");
    assert.equal(p.vista, VISTAS_ESPERADAS[p.id], p.id + ": vista=" + p.vista);
    assert.equal(TP.VISTA_POR_CLAVE[p.id], p.vista, p.id + ": VISTA_POR_CLAVE exportado coincide");
  }
  const r1 = TP.ronda(datos, 1);
  assert.deepEqual(r1.map((p) => p.peso), [100, 95, 90, 85, 80], "ronda 1 = 5 primarias por peso");
});

check("(H4) pregunta nueva de serie con datos reales de serie_diaria", () => {
  assert.deepEqual(mesesOrd, ["2026-07", "2026-01", "2026-02", "2026-03", "2026-06", "2026-04", "2026-05"],
    "orden mensual independiente: jul 2,960, ene 1,139, feb 639, mar 481, jun 400, abr 348, may 331");
  assert.equal(porMes["2026-07"], 2960);
  assert.equal(porMes["2026-01"], 1139);
  assert.equal(sumaMensual, 6298, "suma mensual 6,298 ≠ KPI promesas 5,161 (doble conteo COUNTD por día)");
  assert.notEqual(sumaMensual, kpi("promesas"));
  const p = TP.pool(datos).find((x) => x.id === "serie-promesas-mes");
  assert.ok(p, "serie-promesas-mes en pool");
  assert.equal(p.tipo, "serie");
  assert.equal(p.opciones[p.correcta], "Julio (2,960)");
  for (const d of ["Enero (1,139)", "Febrero (639)", "Marzo (481)"]) assert.ok(p.opciones.includes(d), "distractor " + d);
  assert.ok(/6,298/.test(p.explicacion) && /5,161/.test(p.explicacion), "la explicación enseña el doble conteo");
  assert.equal(p.grafico.kind, "barras");
  assert.equal(p.grafico.efecto, "acumulado-periodo");
  assert.equal(p.grafico.titulo, "Promesas por mes (serie diaria)");
  assert.equal(p.grafico.filas.length, 7, "7 filas, un mes por fila");
  assert.deepEqual(p.grafico.filas.map((f) => f.etiqueta), ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul"]);
  assert.deepEqual(p.grafico.filas.map((f) => f.valor), [1139, 639, 481, 348, 331, 400, 2960]);
  console.log("    serie: correcta " + p.opciones[p.correcta] + " · gráfico 7 filas ene–jul");
});

check("(H4) sin serie_diaria el pool baja a 11 y la ronda sigue en 5", () => {
  const deg = JSON.parse(JSON.stringify(datos));
  delete deg.serie_diaria;
  const pool = TP.pool(deg);
  assert.equal(pool.length, 11, "sin serie caen 2 (serie nueva + mejor día), quedan 11");
  assert.ok(!pool.some((p) => p.id === "serie-promesas-mes"));
  assert.ok(!pool.some((p) => p.id === "mejor-dia-monto"), "sin serie tampoco hay mejor día");
  assert.equal(TP.ronda(deg, 1).length, 5);
  const deg2 = JSON.parse(JSON.stringify(datos));
  deg2.serie_diaria = datos.serie_diaria.slice(0, 40); // solo ene–feb
  assert.ok(!TP.pool(deg2).some((p) => p.id === "serie-promesas-mes"), "con <4 meses no se genera");
});

check("(H9) etiqueta del anillo de conversión completa, sin slice", () => {
  const p = TP.pool(datos).find((x) => x.id === "conversion-promesa-pago");
  assert.equal(p.grafico.titulo, "Conversión promesa → pago confirmado");
  assert.equal(p.grafico.etiqueta, "Conversión promesa → pago confirmado", "etiqueta del spec = título completo");
  assert.equal(TP.ETIQUETAS_ANILLO.conversion, "CONVERSIÓN PROMESA → PAGO CONFIRMADO");
  assert.equal(TP.ETIQUETAS_ANILLO.conversion.length, 36, "36 caracteres: ya no cabe en un slice(0, 24)");
  assert.ok(!/PAG$/.test(TP.ETIQUETAS_ANILLO.conversion), "no termina en 'PAG' cortado");
  assert.equal(TP.ETIQUETAS_ANILLO.totales, "% CONTACTO CON TITULAR");
  assert.equal(TP.ETIQUETAS_ANILLO.misiones, "MISIÓN DE PAGO");
  const src = fs.readFileSync(path.join(__dirname, "examen-totalplay.js"), "utf8");
  const codigo = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.ok(!/slice\(0, 24\)/.test(codigo), "el código del módulo no corta etiquetas con slice (solo lo cita el comentario)");
});

check("(H10) fmtFecha fija America/Mexico_City en cualquier zona del visor", () => {
  assert.equal(TP.fmtFecha(datos.actualizadoISO), "2 dic 2026, 01:45",
    "sello 01:45 -06:00 → 01:45 CDMX (visor " + (process.env.TZ || "sistema") + ")");
  assert.equal(TP.fmtFecha("2026-12-03T00:05:00-06:00"), "3 dic 2026, 00:05", "medianoche no sale 24:05");
  assert.equal(TP.fmtFecha("2026-07-29T23:59:00-06:00"), "29 jul 2026, 23:59");
  assert.equal(TP.fmtFecha(null), "sin fecha");
  assert.equal(TP.fmtFecha("no-fecha"), "no-fecha");
  const fr = TP.evaluarFrescura(datos, new Date(datos.actualizadoISO).getTime() + 30 * 60000);
  assert.ok(/2 dic 2026, 01:45/.test(fr.etiquetaFuente), "etiquetaFuente con hora CDMX: " + fr.etiquetaFuente);
});

check("examen completo en local: 5/5 intento 1, reprobar → intento 2 con gráfico → 5/5", () => {
  const r1 = TP.ronda(datos, 1);
  assert.equal(r1.length, 5);
  const aciertos1 = r1.filter((p) => p.opciones[p.correcta] === ESPERADO[p.id]).length;
  assert.equal(aciertos1, 5, "ronda 1 con correctas = 5/5");
  // Reprobar: responder la opción siguiente a la correcta en 1 pregunta.
  const fallo = r1.map((p, i) => (i === 0 ? (p.correcta + 1) % 4 : p.correcta));
  const aciertosFallo = r1.filter((p, i) => p.opciones[fallo[i]] === ESPERADO[p.id]).length;
  assert.equal(aciertosFallo, 4, "con 1 fallo = 4/5");
  const ex = {};
  r1.forEach((p) => { ex[p.clave] = true; });
  const r2 = TP.ronda(datos, 2, ex);
  assert.equal(r2.length, 5, "ronda 2 = 5 sin repetir la ronda 1");
  assert.ok(r2.every((p) => !ex[p.id]), "ronda 2 no repite claves");
  const aciertos2 = r2.filter((p) => p.opciones[p.correcta] === ESPERADO[p.id]).length;
  assert.equal(aciertos2, 5, "ronda 2 con correctas = 5/5");
  for (const p of r2) {
    assert.ok(p.grafico && p.grafico.titulo && p.grafico.efecto, p.id + ": gráfico animado con título y efecto");
    assert.equal(p.grafico.soloIntento2, true);
  }
  console.log("    ronda 1: " + r1.map((p) => p.id).join(", "));
  console.log("    ronda 2: " + r2.map((p) => p.id + " [" + p.grafico.efecto + "]").join(", "));
});

check("las 13 correctas coinciden con el cálculo independiente + 13 gráficos con título y efecto", () => {
  for (const p of TP.pool(datos)) {
    assert.equal(p.opciones[p.correcta], ESPERADO[p.id], p.id + ": correcta=" + p.opciones[p.correcta]);
    assert.ok(p.opciones.length === 4 && new Set(p.opciones).size === 4, p.id + ": 4 opciones únicas");
    assert.ok(p.grafico && typeof p.grafico.titulo === "string" && p.grafico.titulo.length > 0, p.id + ": título de gráfico");
    assert.ok(["anillo", "barras"].includes(p.grafico.kind), p.id + ": kind válido");
    assert.equal(p.grafico.tipo, p.grafico.kind, p.id + ": tipo alias de kind");
    if (p.grafico.kind === "anillo") {
      assert.ok(typeof p.grafico.valor === "number", p.id + ": anillo con valor");
      assert.ok(typeof p.grafico.etiqueta === "string" && p.grafico.etiqueta.length > 0, p.id + ": anillo con etiqueta");
      assert.ok("meta" in p.grafico, p.id + ": anillo con meta (puede ser null)");
    } else {
      assert.ok(Array.isArray(p.grafico.filas) && p.grafico.filas.length >= 2, p.id + ": barras con filas");
      p.grafico.filas.forEach((f) => {
        assert.ok(typeof f.etiqueta === "string" && typeof f.valor === "number", p.id + ": fila {etiqueta, valor}");
      });
    }
    console.log("    [" + p.tipo + "] " + p.id + " → " + p.opciones[p.correcta] + " · " + p.grafico.kind + "/" + p.grafico.efecto + " · vista " + p.vista);
  }
});

check("sin repetir en silencio: excluir 9 de 13 deja 4 → error claro", () => {
  const ex9 = {};
  TP.pool(datos).slice(0, 9).forEach((p) => { ex9[p.clave] = true; });
  assert.throws(() => TP.ronda(datos, 2, ex9), /sin repetir/);
  assert.throws(() => TP.ronda(null, 1), /falta el JSON/);
  assert.throws(() => TP.ronda({ ...datos, por_asesor: datos.por_asesor.slice(0, 3) }, 1), /insuficientes/);
});

check("ratio ~60× intacto; sin nombres cortos de efecto en el código de specs", () => {
  const src = fs.readFileSync(path.join(__dirname, "examen-totalplay.js"), "utf8");
  assert.ok(src.includes("~60×"), "el motivo del prometido sigue citando ~60×");
  assert.ok(src.includes("331.109,76"), "sigue citando la pareja $331.109,76");
  assert.ok(!/218×/.test(src), "sin rastro del ratio viejo 218×");
  const specs = src.match(/, "(anillo-progreso|escalonado|resorte-barra|meta-pulso|acumulado-periodo)"\)/g) || [];
  assert.equal(specs.length, 13, "13 specs con efecto final");
  assert.ok(!/, "resorte"\)/.test(src) && !/, "meta"\)/.test(src), "ningún spec usa 'resorte' ni 'meta' cortos");
  const codigo = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.ok(!/29\.7/.test(src), "sin literal 29.7 en el módulo");
  assert.ok(!/51428/.test(src), "sin literal 51428 en el módulo");
  assert.ok(!/90631\.49/.test(src), "sin literal 90631.49 en el módulo");
  assert.ok(!/2960/.test(codigo), "sin literal 2960 en el código (la cifra sale del JSON)");
});

console.log("\n" + n + "/" + n + " checks OK — 0 errores");
