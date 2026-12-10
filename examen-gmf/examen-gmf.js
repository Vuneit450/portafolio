/* Examen GMF — banco de preguntas + lógica de generación (Modelo Inter ×3)
 *
 * Trasplante del examen formal de INTER ATC a GMF. El armazón (modal,
 * identidad, 2 intentos por día calendario CDMX, bloqueo del tablero,
 * gráficos solo en el intento 2, POST a /api/bino-examen) vive en la
 * Portada GMF; este módulo es SOLO el banco + la generación + los specs
 * de gráfico que la Portada llama vía `window.GMF_EXAMEN`.
 *
 * REGLAS (las mismas que INTER):
 *  - 5 preguntas por ronda, 5/5 para aprobar.
 *  - 2 intentos por día calendario CDMX. El endpoint /api/bino-examen
 *    ya existe y NO cambia; este módulo no toca el worker ni la red.
 *  - Identidad: la Portada pide el nombre al inicio, como en INTER.
 *    Las preguntas usan ID de gestor, NUNCA nombre: 17 de 38 gestores
 *    no tienen nombre en gmf.json y 1 no tiene ni ID. No hay homónimos
 *    por nombre que resolver (en GMF el discriminador es el ID).
 *  - TODAS las respuestas correctas se calculan en vivo desde el JSON
 *    que se pasa a generarPreguntas(). Nada hardcodeado: lo que cambia
 *    en los datos, cambia en el examen.
 *  - El «Monto prometido» de Gestiones NO se usa en ninguna pregunta:
 *    solo Convenios, vía gmf.json (totales + gestores).
 *  - Sin PII de clientes. Gestores por ID.
 *  - Frescura: si el JSON tiene más de 60 min (maxMinutos del
 *    contrato), el examen lo dice y usa la foto fija con su sello;
 *    nunca inventa cifras frescas.
 *  - «Sin dato»: una pregunta que no se puede calcular con el JSON
 *    (adherencia, retraso, monto prometido legacy, NPS/TMO/FCR/NS,
 *    % cartera gestionada, detalle por cuenta, cambio vs periodo
 *    previo, desglose por campaña de un asesor) NO se genera; las
 *    preguntas de reserva completan siempre 5. Ver preguntasFuera()
 *    y PREGUNTAS_FUERA. La velocidad de pago, los parciales, los
 *    vigentes y la evolución mensual SÍ se preguntan desde v1.3.0:
 *    el publicador v2 ya los trae (totales.velocidad, parciales,
 *    vigentes, evolucionMensual) y el pool los incluye como reservas.
 *
 * CONTRATO gmf.json v1/v2 (campos usados):
 *  - actualizadoISO, totales {promesas, prometido, pagado, vencido}
 *  - gestores[] {id, nombre|null, promesas, prometido, pagado,
 *    vencido, pctCumplidas}
 *  - v2 además: velocidad {pago03…}, parciales, vigentes,
 *    ticketPromedio y evolucionMensual[] por gestor (ver n3).
 *  Semáforo (el del libro): verde ≥80 % cumplidas, amarillo 60–79 %,
 *  rojo <60 %. Guarda de volumen: ≥20 promesas (trasplante del
 *  guard ≥20 atendidas de INTER; sin ella el Top 5 lo ganan gestores
 *  de 1–3 promesas al 100 %).
 *  Misiones §4.5 (gmf.md): cumplimiento ≥80 %, recuperación ≥75 %,
 *  vencido ≤20 % del prometido. Velocidad (≤3 d) y parciales ya se
 *  preguntan desde el publicador v2 (v1.3.0, hallazgo H6). Ojo con el
 *  denominador (D1, estándar unificado): la velocidad del EQUIPO se
 *  pregunta sobre PAGOS y lo dice en cada texto (6.083 de 10.014 =
 *  60,7 % en ≤3 días, vivo 5 dic 16:47); la velocidad por ASESOR
 *  (gestor-mas-rapido) va sobre CUMPLIDAS (#7, Jonathan 5 dic: el más
 *  rápido llega al 100,0 % = 23 de 23). Los estados (parciales,
 *  vigentes, cumplidas) se preguntan sobre PROMESAS, sin mezclarlo con
 *  los umbrales de misión del libro (≤3 d ≥78,5 %, parciales ≤8,3 %).
 *
 * Interfaz (window.GMF_EXAMEN):
 *  - generarPreguntas(datosGMF[, {excluir} | mapaClaves]) → [5 preguntas]
 *      (el 2º argumento acepta {excluir:{clave:true}} o el mapa directo
 *      {clave:true} que pasa la Portada; sin él no hay exclusión)
 *  - pool(datosGMF) → [todas las candidatas construibles] (para reanudar
 *      la misma ronda tras un recargo; la Portada busca por p.clave)
 *  - generarConMeta(datosGMF) → {preguntas, fresco, minutos, sello,
 *      fuente, fuera}
 *  - evaluarFrescura(datosGMF[, ahoraMs]) → {fresco, minutos, sello,
 *      etiquetaFuente}
 *  - preguntasFuera(datosGMF) → [{id, motivo}]
 *  - normalizarIdentidad(nombre) → clave sin acentos/minúsculas
 *  - REGLAS, PREGUNTAS_FUERA, VERSION
 *
 * Cada pregunta: {id, clave (= id, para la Portada), tipo, texto,
 *  pregunta (= texto, alias que lee la Portada), opciones[4],
 *  correcta (ÍNDICE en opciones, número 0–3 — la Portada compara
 *  con p.opciones[p.correcta], nunca con la cadena), explicacion,
 *  grafico, fuente, sello, fresco, peso, vista}. `correctas` (array
 *  de textos) solo aparece si hay empate en el extremo (todas las
 *  empatadas valen, como en INTER). `peso` ordena las 5 primarias
 *  (100→80) y las reservas (50→25). `vista` es la clave que la
 *  Portada pasa a graficoPregunta()/animarPanelGrafico() — TODA
 *  candidata trae una, y TODA vista pinta barras o anillo (ver
 *  VISTA_POR_CLAVE; la Portada además deriva la vista de p.clave
 *  como respaldo). `grafico` es el spec para el intento 2
 *  (la Portada lo pinta con su graficoPregunta/animarPanelGrafico):
 *  {tipo: 'anillo'|'barras', titulo, valor?, meta?, metaTexto?,
 *   filas?: [{etiqueta, valor, texto, riesgo?}], efecto, soloIntento2}
 *  Efectos LifeFX (nombres cortos internos de la Portada):
 *  'anillo-progreso' (anillo), 'escalonado' (barras generales:
 *  semáforo, pareto y totales — SÍ tiene vistas con barras),
 *  'resorte' (rankings por gestor), 'meta' (misiones).
 *  La Portada lee p.grafico.efecto y lo aplica; sin spec, deriva
 *  el efecto de p.vista.
 *
 * FORMATO (l2): los números salen en es-MX con coma decimal y punto
 *  de miles («77,5 %», «5.582», «$25.375.118,73»), igual que el resto
 *  de la Portada. NO se usa toLocaleString("es-MX"): en Node y en
 *  Chromium es-MX da formato US («77.5 %», «5,582»). El formato es
 *  manual (fmtInt/fmtMXN/fmtPct1) y determinista en ambos motores.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.GMF_EXAMEN = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  var VERSION = "1.3.2";
  var REGLAS = {
    preguntasPorRonda: 5,
    paraAprobar: 5,
    intentosPorDia: 2,
    zonaHoraria: "America/Mexico_City",
    maxMinutos: 60,
    guardaPromesas: 20,
    metaCumplimiento: 80,
    misionRecuperacion: 75,
    misionVencidoMax: 20,
    semaforoVerde: 80,
    semaforoAmarillo: 60,
    endpointExamen: "https://biblioteca.jesusjonathan171.workers.dev/api/bino-examen",
    endpointDatos: "https://biblioteca.jesusjonathan171.workers.dev/api/gmf.json"
  };

  /* BANCO DE RESPALDO (R3, v1.3.0) — patrón ALERTAS_RESPALDO de Inter.
     Cuando la Portada está en modo foto (datosParaExamen() pasa
     vivo: false porque el JSON en vivo no cargó), el examen pregunta
     estas 5 con RESPUESTAS FIJAS, leídas de la foto curada del
     tablero (la SNAPSHOT de la Portada, sello abajo). Son las cifras
     reales de esa foto — nunca inventadas — y se responden solo con
     ella. Con datos en vivo (vivo: true, o sin el flag) el banco NO
     se emite y el examen es byte-idéntico al de v1.1.0.
     OJO (H8, F-W6): la foto GMF es del 2 dic 02:43 — el MISMO sello
     que el JSON vivo — y sus cifras son idénticas a las vivas
     (promesas 5.582; pagado $87.299.098,82). El comentario anterior
     decía que era del 30 nov con cifras distintas (5.563;
     $86.719.141): falso; la foto se re-curó el 2 dic. El banco
     responde con la FOTO, que aquí coincide con el vivo.
     MANTENIMIENTO: si la foto se re-cura (nuevo sello), hay que
     re-calcular estas 5 cifras desde la foto nueva y actualizar
     esta constante. R2 (foto curada) debe mantener visibles estos
     campos, o el banco deja de ser verificable desde la foto. */
  var FOTO_RESPALDO = {
    sello: "2026-12-02T02:43:19-06:00",
    etiqueta: "Foto fija · 2 dic 2026 (gmf.json, sello 2026-12-02T02:43:19-06:00)",
    /* 1. totales.pagado / totales.prometido. */
    prometido: 112674217.55, prometidoTxt: "$112.674.217,55",
    pagado: 87299098.82, pagadoTxt: "$87.299.098,82",
    vencido: 21924473.88, vencidoTxt: "$21.924.473,88",
    recuperacion: 77.5, recuperacionTxt: "77,5 %",
    vencidoPctTxt: "19,5 %", mediaCumplidasTxt: "69,5 %",
    /* 2. Semáforo por pctCumplidas (verde ≥80, amarillo 60–79, rojo <60).
       Rojo (5) coincide con verde (5): NO sirve de distractor; el
       tercero es el total de gestores (38). */
    verde: 5, amarillo: 28, rojo: 5, conGuarda: 26, gestoresTotal: 38,
    /* 3. Pareto: top 2 / top 9 (zona A) / top 18 del pagado. */
    top2Txt: "26,6 %", top9: 79.5, top9Txt: "79,5 %", top18Txt: "95,0 %",
    /* 4. gestores[].pagado (top 4). */
    topPagado: [
      { id: "Gestor 04", pagado: 12015505.65, txt: "$12.015.505,65" },
      { id: "Gestor 10", pagado: 11166129.36, txt: "$11.166.129,36" },
      { id: "Gestor 05", pagado: 8692350.91, txt: "$8.692.350,91" },
      { id: "Gestor 27", pagado: 7326459.73, txt: "$7.326.459,73" }
    ],
    /* 5. Misión recuperación ≥75 % con guarda ≥20 promesas: 15/26. */
    misionRecuperacion: 15, misionSinGuarda: 21, misionVencidoOk: 8, cumpl80: 5
  };

  /* Preguntas que NO se pueden hacer con el JSON v1 (sin dato).
     Se documentan aquí y las devuelve preguntasFuera(); el banco
     tiene reservas calculables para completar siempre 5. */
  var PREGUNTAS_FUERA = [
    { id: "velocidad-pago", motivo: "Entra con el publicador v2 (desde v1.3.0 ya se pregunta: velocidad-pago03). Sin dato en JSON v1: % que paga en ≤3 días por gestor (necesita Fecha Pago − Fecha Entrada por gestor; solo 3 fichas de muestra lo traen)." },
    { id: "parciales", motivo: "Entra con el publicador v2 (desde v1.3.0 ya se pregunta: parciales-equipo). Sin dato en JSON v1: % de parciales por gestor (necesita el Estado por promesa: cumplida/parcial/vigente/vencida)." },
    { id: "evolucion-mensual", motivo: "Entra con el publicador v2 (desde v1.3.0 ya se pregunta: evolucion-mejor-mes). Sin dato en JSON v1: evolución mensual por gestor. El JSON v2 la trae como evolucionMensual[] por gestor (y en totales); si falta, la pregunta queda fuera." },
    { id: "vigentes", motivo: "Entra con el publicador v2 (desde v1.3.0 ya se pregunta: vigentes-equipo). Sin dato en JSON v1: conteos de parciales y vigentes por gestor (necesita el Estado por promesa)." }
  ];

  /* ---------- formato es-MX (coma decimal, punto de miles) ----------
     Manual, como la Portada (fmtInt/fmtDinero/fmtPct1): toLocaleString
     ("es-MX") da formato US en Node y Chromium («77.5 %», «5,582»). */
  function miles(n) {
    /* Trunca, no redondea: los decimales los maneja fmtMXN aparte.
       (Con Math.round, 25.375.118,73 salía 25.375.119.) */
    var s = String(Math.floor(Math.abs(n)));
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }
  function fmtInt(n) {
    if (n == null || isNaN(n)) return "sin dato";
    return (n < 0 ? "-" : "") + miles(Math.round(n));
  }
  function fmtMXN(n) {
    if (n == null || isNaN(n)) return "sin dato";
    var v = Number(n);
    var ent = miles(v);
    var dec = Math.round((Math.abs(v) - Math.floor(Math.abs(v))) * 100);
    if (dec === 100) { ent = miles(Math.floor(Math.abs(v)) + 1); dec = 0; }
    return (v < 0 ? "-$" : "$") + ent + "," + (dec < 10 ? "0" : "") + dec;
  }
  function fmtPct1(n) {
    if (n == null || isNaN(n)) return "sin dato";
    return Number(n).toFixed(1).replace(".", ",") + " %";
  }
  var MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  /* Mes de evolucionMensual ("2026-11") → "nov 2026" (H6, v1.3.0). */
  function fmtMes(m) {
    if (!m) return "sin dato";
    var p = String(m).split("-");
    if (p.length < 2) return String(m);
    var mi = parseInt(p[1], 10);
    return (MESES[mi - 1] || p[1]) + " " + p[0];
  }
  function fmtFecha(iso) {
    if (!iso) return "sin fecha";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.getDate() + " " + MESES[d.getMonth()] + " " + d.getFullYear() + ", " +
      String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }
  function normalizarIdentidad(nombre) {
    return String(nombre || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/\s+/g, " ").trim();
  }

  /* ---------- frescura ---------- */
  function evaluarFrescura(datos, ahoraMs) {
    var sello = datos && datos.actualizadoISO;
    var t = sello ? new Date(sello).getTime() : NaN;
    var ahora = ahoraMs != null ? ahoraMs : Date.now();
    if (isNaN(t)) return { fresco: false, minutos: null, sello: sello || null, etiquetaFuente: "Sin sello: examen con foto fija" };
    var minutos = Math.max(0, Math.round((ahora - t) / 60000));
    var fresco = minutos <= REGLAS.maxMinutos;
    return {
      fresco: fresco,
      minutos: minutos,
      sello: sello,
      etiquetaFuente: fresco
        ? "Datos en vivo · act. " + fmtFecha(sello)
        : "Foto fija · act. " + fmtFecha(sello) + " (desactualizado, +" + minutos + " min)"
    };
  }

  /* ---------- cálculos desde el JSON (nada hardcodeado) ---------- */
  function gestoresDe(datos) {
    var g = (datos && datos.gestores) || [];
    return g.filter(function (x) { return x && typeof x.promesas === "number"; });
  }
  function totalesDe(datos, gestores) {
    var t = (datos && datos.totales) || {};
    function suma(k) { return gestores.reduce(function (a, x) { return a + (x[k] || 0); }, 0); }
    /* Un total en 0 (o ausente) con gestores presentes es inconsistente:
       se recalcula sumando los gestores, nunca se inventa. */
    return {
      promesas: t.promesas > 0 ? t.promesas : suma("promesas"),
      prometido: t.prometido > 0 ? t.prometido : suma("prometido"),
      pagado: t.pagado > 0 ? t.pagado : suma("pagado"),
      vencido: t.vencido > 0 ? t.vencido : suma("vencido")
    };
  }
  function semaforo(pct) {
    if (pct >= REGLAS.semaforoVerde) return "verde";
    if (pct >= REGLAS.semaforoAmarillo) return "amarillo";
    return "rojo";
  }
  function idGestor(g) { return g.id != null ? String(g.id) : "sin ID"; }
  function porPagadoDesc(a, b) { return (b.pagado - a.pagado) || String(a.id || "").localeCompare(String(b.id || "")); }

  /* Opciones: 4 únicas, correcta mezclada. Devuelve {opciones, correcta}. */
  function armarOpciones(correcta, distractores) {
    var seen = {}, ops = [];
    [correcta].concat(distractores || []).forEach(function (v) {
      var s = String(v);
      if (!seen[s]) { seen[s] = true; ops.push(s); }
    });
    if (ops.length < 4) return null;
    for (var i = ops.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = ops[i]; ops[i] = ops[j]; ops[j] = tmp;
    }
    return { opciones: ops, correcta: ops.indexOf(String(correcta)) };
  }
  /* Vista de gráfico por candidata (B1/B2): TODA candidata trae una,
     y TODA vista pinta barras o anillo en la Portada — ninguna cae a
     la tabla global estática. La Portada tiene el mismo mapa como
     respaldo (derivarVista) y lo verifica su self-test; si se añade
     una candidata, hay que añadir su vista AQUÍ y ALLÍ.
     - global: anillo de recuperación (total-recuperacion, total-brecha)
     - semaforo: barras verde/amarillo/rojo (efecto escalonado)
     - pareto: barras top 2 / top 9 / top 18 (efecto escalonado)
     - total-promesas: barras total / top 2 / mayor gestor (escalonado)
     - vencido-gestor, top-pagado, cumplidas-gestor: rankings (resorte)
     - misiones: barras de las 5 misiones (meta) */
  var VISTA_POR_CLAVE = {
    "total-recuperacion": "global",
    "semaforo-verde": "semaforo",
    "pareto-top9": "pareto",
    "gestor-peor-vencido": "vencido-gestor",
    "mision-recuperacion": "misiones",
    "total-promesas": "total-promesas",
    "gestor-top1-pagado": "top-pagado",
    "semaforo-rojo": "semaforo",
    "mision-vencido": "misiones",
    "total-brecha": "global",
    "gestor-peor-cumplidas": "cumplidas-gestor",
    /* V2 (H6, v1.3.0): vistas nuevas; la Portada las pinta desde el
       spec (barras) por el `default` de graficoPregunta, y el mismo
       mapa vive en la Portada (regla AMBOS). */
    "velocidad-pago03": "velocidad",
    "parciales-equipo": "parciales",
    "evolucion-mejor-mes": "evolucion",
    "vigentes-equipo": "vigentes",
    "gestor-mas-rapido": "velocidad-gestor",
    /* Banco de respaldo (R3): vistas EXISTENTES — el gráfico sale del
       spec (filas) vía barrasSpec o del recomputo por vista; «global»
       NO se usa en el banco porque con clave desconocida cae a la
       tabla global y el self-test exige barras o anillo. */
    "total-recuperacion-foto": "total-promesas",
    "semaforo-verde-foto": "semaforo",
    "pareto-top9-foto": "pareto",
    "gestor-top1-pagado-foto": "top-pagado",
    "mision-recuperacion-foto": "misiones"
  };
  /* Construye una pregunta completa desde una candidata (la usa
     generarPreguntas —vía tomar— y pool). `clave` es el id: la Portada
     identifica las preguntas por p.clave (reanudar ronda, no repetir). */
  function construirPregunta(c, ctx, frescura, datos) {
    var r = c.construir(ctx);
    if (!r) return null;
    var arm = armarOpciones(r.correctaTexto, r.distractores);
    if (!arm) return null;
    var p = {
      id: c.id,
      clave: c.id,
      tipo: c.tipo,
      texto: r.texto,
      pregunta: r.texto,
      opciones: arm.opciones,
      correcta: arm.correcta,
      explicacion: r.explicacion,
      grafico: r.grafico,
      fuente: r.fuente,
      sello: datos.actualizadoISO || null,
      fresco: frescura.fresco,
      peso: c.peso,
      vista: VISTA_POR_CLAVE[c.id] || null
    };
    if (r.correctas) p.correctas = r.correctas;
    return p;
  }
  /* Empate en el extremo: todas las empatadas en el valor extremo valen. */
  function empatadosEnExtremo(ordenados, valorFn) {
    if (!ordenados.length) return null;
    var v0 = valorFn(ordenados[0]);
    var emp = ordenados.filter(function (x) { return valorFn(x) === v0; });
    return emp.length > 1 ? emp.map(idGestor) : null;
  }
  /* Distractores numéricos: quita duplicados y la correcta, y si faltan
     (p. ej. verde 0 y rojo 0 en un JSON chico) completa con la correcta
     ±1, ±2, ±5… con el mismo formato. Siguen siendo plausibles y
     calculables como falsos; sin esto el banco se queda sin 4 opciones
     y la pregunta no se genera. */
  /* Inversa del formato es-MX de arriba: «5.582» → 5582,
     «77,5 %» → 77.5, «$25.375.118,73» → 25375118.73. */
  function numDe(s) {
    var t = String(s).replace(/[^0-9,.\-]/g, "");
    if (!t || t === "-") return NaN;
    if (t.indexOf(",") >= 0) t = t.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
    return parseFloat(t);
  }
  function completarDistractores(correcta, lista, fmt) {
    var seen = {}, out = [];
    seen[String(correcta)] = true;
    (lista || []).forEach(function (v) {
      if (v == null) return; /* banda sin dato: no vale "null" de distractor */
      var s = String(v);
      if (!seen[s]) { seen[s] = true; out.push(s); }
    });
    var base = numDe(correcta);
    /* % (0–100) y conteos (≥0): con correcta 0 o 1 el ±1 viejo caía
       en "-1" / "-1,0 %" y en ">100 %". Se saltan los imposibles y
       la escalera se alarga para completar siempre 3 distintos. */
    var esPct = String(correcta).indexOf("%") >= 0;
    var deltas = [1, -1, 2, -2, 5, -5, 10, -10, 3, -3, 4, -4, 6, -6, 7, -7, 8, -8, 15, -15, 20, -20, 25, -25, 50, -50, 100, -100];
    var i = 0;
    while (out.length < 3 && i < deltas.length && !isNaN(base)) {
      var n = base + deltas[i];
      i++;
      if (n < 0 || (esPct && n > 100)) continue;
      var v = fmt(n);
      if (!seen[v]) { seen[v] = true; out.push(v); }
    }
    return out.slice(0, 3);
  }

  /* Cada candidata: {id, tipo, peso, disponible, construir(ctx)}.
     construir devuelve {texto, correctaTexto, distractores, explicacion,
     grafico, fuente} o null si no se puede calcular. */
  function candidatas(ctx) {
    var g = ctx.gestores, t = ctx.totales;
    /* Totales crudos del JSON (velocidad, parciales, vigentes,
       evolucionMensual, cumplidas…): ctx.totales solo trae los 4
       campos que totalesDe() reduce. Los builders v2 leen de aquí. */
    var tot = (ctx.datos && ctx.datos.totales) || {};
    var porPag = g.slice().sort(porPagadoDesc);
    var porVenc = g.slice().sort(function (a, b) { return (b.vencido - a.vencido) || String(a.id || "").localeCompare(String(b.id || "")); });
    var conGuarda = g.filter(function (x) { return x.promesas >= REGLAS.guardaPromesas; });
    var list = [];

    function add(id, tipo, peso, fn) { list.push({ id: id, tipo: tipo, peso: peso, construir: fn }); }

    /* --- BANCO DE RESPALDO (foto fija, R3) ---
       Solo cuando ctx.datos.vivo === false (la Portada lo pone así
       cuando el JSON en vivo no cargó y pinta la foto). Las 5 usan
       los mismos tipos y pesos que las 5 primarias vivas (100/95/90/
       85/80) y se insertan ANTES que ellas: el sort por peso es
       estable, así que en empate por tipo gana el banco y la ronda 1
       en modo foto es exactamente estas 5. En la ronda 2 (banco
       excluido) salen las 5 primarias vivas calculadas desde la foto,
       como en Inter. Las respuestas son fijas (FOTO_RESPALDO): no se
       calculan del JSON que se pasa, así que el banco nunca se rompe
       aunque a la foto le falte un campo. Los gráficos salen del spec
       (barrasSpec) o del recomputo por vista sobre la foto; las 5
       pintan barras, nunca la tabla global. */
    if (ctx.datos && ctx.datos.vivo === false) {
      var F = FOTO_RESPALDO;
      add("total-recuperacion-foto", "totales", 100, function () {
        return {
          texto: "¿Qué porcentaje del monto prometido ya se cobró (pagado)?",
          correctaTexto: F.recuperacionTxt,
          distractores: [F.vencidoPctTxt, F.mediaCumplidasTxt, "80,0 %"],
          explicacion: "Pagado " + F.pagadoTxt + " de " + F.prometidoTxt + " prometido = " + F.recuperacionTxt + ".",
          grafico: { tipo: "barras", titulo: "Recuperación del monto", efecto: "escalonado", soloIntento2: true,
            filas: [
              { etiqueta: "Prometido", valor: F.prometido, texto: F.prometidoTxt },
              { etiqueta: "Pagado", valor: F.pagado, texto: F.pagadoTxt },
              { etiqueta: "Vencido sin pago", valor: F.vencido, texto: F.vencidoTxt }
            ] },
          fuente: F.etiqueta + " · totales.pagado / totales.prometido"
        };
      });

      add("semaforo-verde-foto", "semaforo", 95, function () {
        return {
          texto: "¿Cuántos gestores están en verde (80 % o más de promesas cumplidas)?",
          correctaTexto: String(F.verde),
          distractores: [String(F.amarillo), String(F.gestoresTotal), String(F.conGuarda)],
          explicacion: "Verde " + F.verde + " · amarillo " + F.amarillo + " · rojo " + F.rojo + ". Verde es ≥80 % de promesas cumplidas.",
          grafico: { tipo: "barras", titulo: "Semáforo del equipo (verde ≥80 %, amarillo 60–79 %, rojo <60 %)", efecto: "escalonado", soloIntento2: true,
            filas: [
              { etiqueta: "Verde (≥80 %)", valor: F.verde, texto: String(F.verde) },
              { etiqueta: "Amarillo (60–79 %)", valor: F.amarillo, texto: String(F.amarillo) },
              { etiqueta: "Rojo (<60 %)", valor: F.rojo, texto: String(F.rojo) }
            ] },
          fuente: F.etiqueta + " · gestores[].pctCumplidas con semáforo verde ≥80 / amarillo 60–79 / rojo <60"
        };
      });

      add("pareto-top9-foto", "pareto", 90, function () {
        return {
          texto: "¿Qué porcentaje del pagado concentran los 9 primeros gestores (zona A)?",
          correctaTexto: F.top9Txt,
          distractores: [F.top2Txt, F.top18Txt, F.mediaCumplidasTxt],
          explicacion: "Los 9 primeros suman $69.371.457,71 de " + F.pagadoTxt + " pagado = " + F.top9Txt + ".",
          grafico: { tipo: "barras", titulo: "Pagado acumulado por los primeros gestores (zona A = 9)", efecto: "escalonado", soloIntento2: true,
            filas: [
              { etiqueta: "Top 2", valor: 26.6, texto: F.top2Txt },
              { etiqueta: "Top 9 (zona A)", valor: F.top9, texto: F.top9Txt },
              { etiqueta: "Top 18", valor: 95.0, texto: F.top18Txt }
            ] },
          fuente: F.etiqueta + " · gestores[].pagado ordenado desc. / totales.pagado (zona A = 9 primeros)"
        };
      });

      add("gestor-top1-pagado-foto", "gestor", 85, function () {
        var top = F.topPagado;
        return {
          texto: "¿Qué gestor (ID) tiene más pagado?",
          correctaTexto: top[0].id,
          distractores: [top[1].id, top[2].id, top[3].id],
          explicacion: "El gestor " + top[0].id + " tiene " + top[0].txt + " pagado, el mayor del equipo.",
          grafico: { tipo: "barras", titulo: "Pagado por gestor (mayores)", efecto: "resorte", soloIntento2: true,
            filas: top.map(function (x) { return { etiqueta: "Gestor " + x.id, valor: x.pagado, texto: x.txt }; }) },
          fuente: F.etiqueta + " · gestores[].pagado, mayor valor (ID, no nombre)"
        };
      });

      add("mision-recuperacion-foto", "misiones", 80, function () {
        return {
          texto: "Con 20 promesas o más, ¿cuántos gestores cobran el 75 % o más de su monto prometido?",
          correctaTexto: String(F.misionRecuperacion),
          distractores: [String(F.misionSinGuarda), String(F.misionVencidoOk), String(F.cumpl80)],
          explicacion: "De los " + F.conGuarda + " gestores con 20 promesas o más, " + F.misionRecuperacion + " cobran ≥75 % de lo prometido. Sin la guarda de 20 serían " + F.misionSinGuarda + " de 38.",
          grafico: { tipo: "barras", titulo: "Misión recuperación ≥75 % (solo gestores con ≥20 promesas)", efecto: "meta", soloIntento2: true,
            filas: [
              { etiqueta: "Cumplen ≥75 %", valor: F.misionRecuperacion, texto: String(F.misionRecuperacion) },
              { etiqueta: "No llegan", valor: F.conGuarda - F.misionRecuperacion, texto: String(F.conGuarda - F.misionRecuperacion), riesgo: true }
            ] },
          fuente: F.etiqueta + " · gestores[].pagado / gestores[].prometido ≥75 %, con guarda ≥20 promesas"
        };
      });
    }

    /* --- PRIMARIAS (una por tipo, en orden de peso) --- */
    add("total-recuperacion", "totales", 100, function () {
      if (!(t.prometido > 0)) return null;
      var rec = t.pagado / t.prometido * 100;
      var venc = t.vencido / t.prometido * 100;
      var mediaCumpl = g.length ? g.reduce(function (a, x) { return a + x.pctCumplidas; }, 0) / g.length : null;
      if (mediaCumpl == null) return null;
      return {
        texto: "¿Qué porcentaje del monto prometido ya se cobró (pagado)?",
        correctaTexto: fmtPct1(rec),
        distractores: completarDistractores(fmtPct1(rec), [fmtPct1(venc), fmtPct1(mediaCumpl), fmtPct1(REGLAS.metaCumplimiento)], fmtPct1),
        explicacion: "Pagado " + fmtMXN(t.pagado) + " de " + fmtMXN(t.prometido) + " prometido = " + fmtPct1(rec) + ".",
        grafico: { tipo: "anillo", titulo: "Recuperación del monto", valor: Math.round(rec * 10) / 10, meta: REGLAS.misionRecuperacion, metaTexto: "Misión: ≥75 %", efecto: "anillo-progreso", soloIntento2: true,
          filas: [
            { etiqueta: "Prometido", valor: t.prometido, texto: fmtMXN(t.prometido) },
            { etiqueta: "Pagado", valor: t.pagado, texto: fmtMXN(t.pagado) },
            { etiqueta: "Vencido sin pago", valor: t.vencido, texto: fmtMXN(t.vencido) }
          ] },
        fuente: "totales.pagado / totales.prometido (Convenios, gmf.json)"
      };
    });

    add("semaforo-verde", "semaforo", 95, function () {
      if (!g.length) return null;
      var verde = g.filter(function (x) { return semaforo(x.pctCumplidas) === "verde"; }).length;
      var amar = g.filter(function (x) { return semaforo(x.pctCumplidas) === "amarillo"; }).length;
      var rojo = g.filter(function (x) { return semaforo(x.pctCumplidas) === "rojo"; }).length;
      return {
        texto: "¿Cuántos gestores están en verde (80 % o más de promesas cumplidas)?",
        correctaTexto: String(verde),
        distractores: completarDistractores(String(verde), [String(amar), String(rojo), String(conGuarda.length)], function (v) { return fmtInt(v); }),
        explicacion: "Verde " + verde + " · amarillo " + amar + " · rojo " + rojo + ". Verde es ≥80 % de promesas cumplidas.",
        grafico: { tipo: "barras", titulo: "Semáforo del equipo (verde ≥80 %, amarillo 60–79 %, rojo <60 %)", efecto: "escalonado", soloIntento2: true,
          filas: [
            { etiqueta: "Verde (≥80 %)", valor: verde, texto: String(verde) },
            { etiqueta: "Amarillo (60–79 %)", valor: amar, texto: String(amar) },
            { etiqueta: "Rojo (<60 %)", valor: rojo, texto: String(rojo) }
          ] },
        fuente: "gestores[].pctCumplidas con semáforo verde ≥80 / amarillo 60–79 / rojo <60"
      };
    });

    add("pareto-top9", "pareto", 90, function () {
      if (!(t.pagado > 0) || porPag.length < 18) return null;
      function pctTop(n) { return porPag.slice(0, n).reduce(function (a, x) { return a + x.pagado; }, 0) / t.pagado * 100; }
      var top2 = pctTop(2), top9 = pctTop(9), top18 = pctTop(18);
      var sumaTop9 = porPag.slice(0, 9).reduce(function (a, x) { return a + x.pagado; }, 0);
      return {
        texto: "¿Qué porcentaje del pagado concentran los 9 primeros gestores (zona A)?",
        correctaTexto: fmtPct1(top9),
        distractores: completarDistractores(fmtPct1(top9), [fmtPct1(top2), fmtPct1(top18), fmtPct1(porPag.slice(0, 2).reduce(function (a, x) { return a + x.prometido; }, 0) / t.prometido * 100)], fmtPct1),
        explicacion: "Los 9 primeros suman " + fmtMXN(sumaTop9) + " de " + fmtMXN(t.pagado) + " pagado = " + fmtPct1(top9) + ".",
        grafico: { tipo: "barras", titulo: "Pagado acumulado por los primeros gestores (zona A = 9)", efecto: "escalonado", soloIntento2: true,
          filas: [
            { etiqueta: "Top 2", valor: Math.round(top2 * 10) / 10, texto: fmtPct1(top2) },
            { etiqueta: "Top 9 (zona A)", valor: Math.round(top9 * 10) / 10, texto: fmtPct1(top9) },
            { etiqueta: "Top 18", valor: Math.round(top18 * 10) / 10, texto: fmtPct1(top18) }
          ] },
        fuente: "gestores[].pagado ordenado desc. / totales.pagado (zona A = 9 primeros)"
      };
    });

    add("gestor-peor-vencido", "gestor", 85, function () {
      if (porVenc.length < 4) return null;
      var top = porVenc.slice(0, 4);
      return {
        texto: "¿Qué gestor (ID) tiene más vencido sin pago, en pesos?",
        correctaTexto: idGestor(top[0]),
        distractores: [idGestor(top[1]), idGestor(top[2]), idGestor(top[3])],
        correctas: empatadosEnExtremo(porVenc, function (x) { return x.vencido; }),
        explicacion: "El gestor " + idGestor(top[0]) + " tiene " + fmtMXN(top[0].vencido) + " vencido sin pago, el mayor del equipo.",
        grafico: { tipo: "barras", titulo: "Vencido sin pago por gestor (mayores)", efecto: "resorte", soloIntento2: true,
          filas: top.map(function (x) { return { etiqueta: "Gestor " + idGestor(x), valor: x.vencido, texto: fmtMXN(x.vencido) }; }) },
        fuente: "gestores[].vencido, mayor valor (ID, no nombre)"
      };
    });

    add("mision-recuperacion", "misiones", 80, function () {
      if (conGuarda.length < 4) return null;
      var cumplen = conGuarda.filter(function (x) { return x.prometido > 0 && x.pagado / x.prometido * 100 >= REGLAS.misionRecuperacion; }).length;
      var sinGuarda = g.filter(function (x) { return x.prometido > 0 && x.pagado / x.prometido * 100 >= REGLAS.misionRecuperacion; }).length;
      var vencOk = conGuarda.filter(function (x) { return x.prometido > 0 && x.vencido / x.prometido * 100 <= REGLAS.misionVencidoMax; }).length;
      var cumpl80 = g.filter(function (x) { return x.pctCumplidas >= REGLAS.metaCumplimiento; }).length;
      return {
        texto: "Con 20 promesas o más, ¿cuántos gestores cobran el 75 % o más de su monto prometido?",
        correctaTexto: String(cumplen),
        distractores: completarDistractores(String(cumplen), [String(sinGuarda), String(vencOk), String(cumpl80)], function (v) { return fmtInt(v); }),
        explicacion: "De los " + conGuarda.length + " gestores con 20 promesas o más, " + cumplen + " cobran ≥75 % de lo prometido. Sin la guarda de 20 serían " + sinGuarda + " de " + g.length + ".",
        grafico: { tipo: "barras", titulo: "Misión recuperación ≥75 % (solo gestores con ≥20 promesas)", efecto: "meta", soloIntento2: true,
          filas: [
            { etiqueta: "Cumplen ≥75 %", valor: cumplen, texto: String(cumplen) },
            { etiqueta: "No llegan", valor: conGuarda.length - cumplen, texto: String(conGuarda.length - cumplen), riesgo: true }
          ] },
        fuente: "gestores[].pagado / gestores[].prometido ≥75 %, con guarda ≥20 promesas"
      };
    });

    /* --- RESERVAS (completan 5 si una primaria no se puede calcular) --- */
    add("total-promesas", "totales", 50, function () {
      if (!(t.promesas > 0) || porPag.length < 2) return null;
      var top2Prom = porPag.slice(0, 2).reduce(function (a, x) { return a + x.promesas; }, 0);
      return {
        texto: "¿Cuántas promesas tiene el equipo en total?",
        correctaTexto: fmtInt(t.promesas),
        distractores: completarDistractores(fmtInt(t.promesas), [fmtInt(top2Prom), fmtInt(porPag[0].promesas), fmtInt(g.length)], fmtInt),
        explicacion: "El equipo suma " + fmtInt(t.promesas) + " promesas entre los " + g.length + " gestores.",
        grafico: { tipo: "barras", titulo: "Promesas del equipo", efecto: "escalonado", soloIntento2: true,
          filas: [
            { etiqueta: "Total del equipo", valor: t.promesas, texto: fmtInt(t.promesas) },
            { etiqueta: "Top 2 gestores", valor: top2Prom, texto: fmtInt(top2Prom) },
            { etiqueta: "Gestor con más promesas", valor: porPag[0].promesas, texto: fmtInt(porPag[0].promesas) }
          ] },
        fuente: "totales.promesas (Convenios, gmf.json)"
      };
    });

    add("gestor-top1-pagado", "gestor", 45, function () {
      if (porPag.length < 4) return null;
      var top = porPag.slice(0, 4);
      return {
        texto: "¿Qué gestor (ID) tiene más pagado?",
        correctaTexto: idGestor(top[0]),
        distractores: [idGestor(top[1]), idGestor(top[2]), idGestor(top[3])],
        correctas: empatadosEnExtremo(porPag, function (x) { return x.pagado; }),
        explicacion: "El gestor " + idGestor(top[0]) + " tiene " + fmtMXN(top[0].pagado) + " pagado, el mayor del equipo.",
        grafico: { tipo: "barras", titulo: "Pagado por gestor (mayores)", efecto: "resorte", soloIntento2: true,
          filas: top.map(function (x) { return { etiqueta: "Gestor " + idGestor(x), valor: x.pagado, texto: fmtMXN(x.pagado) }; }) },
        fuente: "gestores[].pagado, mayor valor (ID, no nombre)"
      };
    });

    add("semaforo-rojo", "semaforo", 40, function () {
      if (!g.length) return null;
      var verde = g.filter(function (x) { return semaforo(x.pctCumplidas) === "verde"; }).length;
      var amar = g.filter(function (x) { return semaforo(x.pctCumplidas) === "amarillo"; }).length;
      var rojo = g.filter(function (x) { return semaforo(x.pctCumplidas) === "rojo"; }).length;
      return {
        texto: "¿Cuántos gestores están en rojo (menos de 60 % de promesas cumplidas)?",
        correctaTexto: String(rojo),
        distractores: completarDistractores(String(rojo), [String(verde), String(amar), String(g.length)], function (v) { return fmtInt(v); }),
        explicacion: "Verde " + verde + " · amarillo " + amar + " · rojo " + rojo + ". Rojo es <60 % cumplidas.",
        grafico: { tipo: "barras", titulo: "Semáforo del equipo (verde ≥80 %, amarillo 60–79 %, rojo <60 %)", efecto: "escalonado", soloIntento2: true,
          filas: [
            { etiqueta: "Verde (≥80 %)", valor: verde, texto: String(verde) },
            { etiqueta: "Amarillo (60–79 %)", valor: amar, texto: String(amar) },
            { etiqueta: "Rojo (<60 %)", valor: rojo, texto: String(rojo) }
          ] },
        fuente: "gestores[].pctCumplidas con semáforo verde ≥80 / amarillo 60–79 / rojo <60"
      };
    });

    add("mision-vencido", "misiones", 35, function () {
      if (conGuarda.length < 4) return null;
      var cumplen = conGuarda.filter(function (x) { return x.prometido > 0 && x.vencido / x.prometido * 100 <= REGLAS.misionVencidoMax; }).length;
      var sinGuarda = g.filter(function (x) { return x.prometido > 0 && x.vencido / x.prometido * 100 <= REGLAS.misionVencidoMax; }).length;
      var recOk = conGuarda.filter(function (x) { return x.prometido > 0 && x.pagado / x.prometido * 100 >= REGLAS.misionRecuperacion; }).length;
      var cumpl80 = g.filter(function (x) { return x.pctCumplidas >= REGLAS.metaCumplimiento; }).length;
      return {
        texto: "Con 20 promesas o más, ¿cuántos gestores tienen vencido sin pago de 20 % o menos de su prometido?",
        correctaTexto: String(cumplen),
        distractores: completarDistractores(String(cumplen), [String(sinGuarda), String(recOk), String(cumpl80)], function (v) { return fmtInt(v); }),
        explicacion: "De los " + conGuarda.length + " gestores con 20 promesas o más, " + cumplen + " tienen vencido ≤20 % de su prometido. Sin la guarda de 20 serían " + sinGuarda + " de " + g.length + ".",
        grafico: { tipo: "barras", titulo: "Misión vencido ≤20 % del prometido (solo gestores con ≥20 promesas)", efecto: "meta", soloIntento2: true,
          filas: [
            { etiqueta: "Cumplen ≤20 %", valor: cumplen, texto: String(cumplen) },
            { etiqueta: "No llegan", valor: conGuarda.length - cumplen, texto: String(conGuarda.length - cumplen), riesgo: true }
          ] },
        fuente: "gestores[].vencido / gestores[].prometido ≤20 %, con guarda ≥20 promesas"
      };
    });

    add("total-brecha", "totales", 30, function () {
      if (!(t.prometido > 0)) return null;
      var brecha = t.prometido - t.pagado;
      return {
        texto: "¿Cuánto falta por cobrar (prometido menos pagado)?",
        correctaTexto: fmtMXN(brecha),
        distractores: [fmtMXN(t.vencido), fmtMXN(t.pagado), fmtMXN(t.prometido)],
        explicacion: "Prometido " + fmtMXN(t.prometido) + " menos pagado " + fmtMXN(t.pagado) + " = " + fmtMXN(brecha) + " por cobrar.",
        grafico: { tipo: "anillo", titulo: "Lo que falta por cobrar", valor: Math.round((t.pagado / t.prometido * 100) * 10) / 10, meta: REGLAS.misionRecuperacion, metaTexto: "Misión: ≥75 %", efecto: "anillo-progreso", soloIntento2: true,
          filas: [
            { etiqueta: "Prometido", valor: t.prometido, texto: fmtMXN(t.prometido) },
            { etiqueta: "Pagado", valor: t.pagado, texto: fmtMXN(t.pagado) },
            { etiqueta: "Falta por cobrar", valor: brecha, texto: fmtMXN(brecha) }
          ] },
        fuente: "totales.prometido − totales.pagado (Convenios, gmf.json)"
      };
    });

    add("gestor-peor-cumplidas", "gestor", 25, function () {
      if (conGuarda.length < 4) return null;
      var orden = conGuarda.slice().sort(function (a, b) { return (a.pctCumplidas - b.pctCumplidas) || String(a.id || "").localeCompare(String(b.id || "")); });
      var top = orden.slice(0, 4);
      return {
        texto: "Con 20 promesas o más, ¿qué gestor (ID) tiene el % de promesas cumplidas más bajo?",
        correctaTexto: idGestor(top[0]),
        distractores: [idGestor(top[1]), idGestor(top[2]), idGestor(top[3])],
        correctas: empatadosEnExtremo(orden, function (x) { return x.pctCumplidas; }),
        explicacion: "El gestor " + idGestor(top[0]) + " tiene " + fmtPct1(top[0].pctCumplidas) + " de promesas cumplidas, el más bajo entre los de 20 promesas o más.",
        grafico: { tipo: "barras", titulo: "% de promesas cumplidas por gestor (más bajos, con ≥20 promesas)", efecto: "resorte", soloIntento2: true,
          filas: top.map(function (x) { return { etiqueta: "Gestor " + idGestor(x), valor: x.pctCumplidas, texto: fmtPct1(x.pctCumplidas) }; }) },
        fuente: "gestores[].pctCumplidas, menor valor con guarda ≥20 promesas (ID, no nombre)"
      };
    });

    /* --- V2 (publicador v2, H6 F-W6): velocidad, parciales, vigentes y
           evolución mensual. El JSON ya los trae (totales.velocidad,
           parciales, vigentes, evolucionMensual + lo mismo por gestor)
           pero el pool (11) no preguntaba nada de eso. Entran como
           reservas (pesos 48→40): en la ronda 1 mandan las 5 primarias
           y en la ronda 2 aparecen las v2. Cada respuesta se recalcula
           desde el JSON que se pasa y cita su fuente; si falta el campo,
           la candidata devuelve null y el pool sigue en 11 (sin romper
           JSON v1 viejos). Denominador explícito en cada texto: la
           velocidad se mide sobre PAGOS (D1, estándar unificado:
           pago03/pagos) y los estados sobre PROMESAS. */
    add("velocidad-pago03", "velocidad", 48, function () {
      var v = tot.velocidad;
      if (!v || v.pago03 == null || !(tot.pagos > 0)) return null;
      var p03 = v.pago03 / tot.pagos * 100;
      var p47 = v.pago47 != null ? v.pago47 / tot.pagos * 100 : null;
      var p815 = v.pago815 != null ? v.pago815 / tot.pagos * 100 : null;
      var p16p = v.pago16p != null ? v.pago16p / tot.pagos * 100 : null;
      var pParc = tot.parciales != null ? tot.parciales / tot.pagos * 100 : null;
      return {
        texto: "¿Qué % de los pagos se hizo en 3 días o menos?",
        correctaTexto: fmtPct1(p03),
        distractores: completarDistractores(fmtPct1(p03),
          [p47 != null ? fmtPct1(p47) : null, p815 != null ? fmtPct1(p815) : null, p16p != null ? fmtPct1(p16p) : null, pParc != null ? fmtPct1(pParc) : null], fmtPct1),
        explicacion: "De los " + fmtInt(tot.pagos) + " pagos, " + fmtInt(v.pago03) + " se hicieron en ≤3 días = " + fmtPct1(p03) + ". Las demás: 4 a 7 días " + (p47 != null ? fmtPct1(p47) : "sin dato") + " · 8 a 15 días " + (p815 != null ? fmtPct1(p815) : "sin dato") + " · 16 días o más " + (p16p != null ? fmtPct1(p16p) : "sin dato") + " · parciales " + (pParc != null ? fmtPct1(pParc) : "sin dato") + ".",
        grafico: { tipo: "barras", titulo: "Velocidad de pago: % de pagos por días hasta el pago", efecto: "escalonado", soloIntento2: true,
          filas: [
            { etiqueta: "≤3 días", valor: Math.round(p03 * 10) / 10, texto: fmtPct1(p03) },
            { etiqueta: "4 a 7 días", valor: p47 != null ? Math.round(p47 * 10) / 10 : 0, texto: p47 != null ? fmtPct1(p47) : "sin dato" },
            { etiqueta: "8 a 15 días", valor: p815 != null ? Math.round(p815 * 10) / 10 : 0, texto: p815 != null ? fmtPct1(p815) : "sin dato" },
            { etiqueta: "16 días o más", valor: p16p != null ? Math.round(p16p * 10) / 10 : 0, texto: p16p != null ? fmtPct1(p16p) : "sin dato" },
            { etiqueta: "Parciales", valor: pParc != null ? Math.round(pParc * 10) / 10 : 0, texto: pParc != null ? fmtPct1(pParc) : "sin dato" }
          ] },
        fuente: "totales.velocidad.pago03 / totales.pagos (gmf.json)"
      };
    });

    add("parciales-equipo", "parciales", 46, function () {
      if (!(t.promesas > 0) || tot.parciales == null || tot.cumplidas == null || tot.incumplidas == null || tot.vigentes == null) return null;
      var pParc = tot.parciales / t.promesas * 100;
      var pCump = tot.cumplidas / t.promesas * 100;
      var pInc = tot.incumplidas / t.promesas * 100;
      var pVig = tot.vigentes / t.promesas * 100;
      return {
        texto: "¿Qué % de las promesas quedó parcial (pagó solo una parte)?",
        correctaTexto: fmtPct1(pParc),
        distractores: completarDistractores(fmtPct1(pParc),
          [fmtPct1(pVig), fmtPct1(pInc), fmtPct1(pCump)], fmtPct1),
        explicacion: fmtInt(tot.parciales) + " de " + fmtInt(t.promesas) + " promesas quedaron parciales = " + fmtPct1(pParc) + ". El resto: cumplidas " + fmtPct1(pCump) + " · incumplidas " + fmtPct1(pInc) + " · vigentes " + fmtPct1(pVig) + ".",
        grafico: { tipo: "barras", titulo: "Estado de las promesas (% del total)", efecto: "escalonado", soloIntento2: true,
          filas: [
            { etiqueta: "Cumplidas", valor: Math.round(pCump * 10) / 10, texto: fmtPct1(pCump) },
            { etiqueta: "Parciales", valor: Math.round(pParc * 10) / 10, texto: fmtPct1(pParc) },
            { etiqueta: "Incumplidas", valor: Math.round(pInc * 10) / 10, texto: fmtPct1(pInc) },
            { etiqueta: "Vigentes", valor: Math.round(pVig * 10) / 10, texto: fmtPct1(pVig) }
          ] },
        fuente: "totales.parciales / totales.promesas (gmf.json)"
      };
    });

    add("evolucion-mejor-mes", "evolucion", 44, function () {
      var ev = tot.evolucionMensual || (ctx.datos && ctx.datos.serie_mensual);
      if (!ev || ev.length < 4) return null;
      var orden = ev.slice().sort(function (x, y) { return (y.pagado || 0) - (x.pagado || 0); });
      if (orden[0].pagado == null || orden[3].pagado == null) return null;
      var top = orden.slice(0, 4);
      return {
        texto: "¿En qué mes se pagó más dinero (monto pagado)?",
        correctaTexto: fmtMes(top[0].mes),
        distractores: [fmtMes(top[1].mes), fmtMes(top[2].mes), fmtMes(top[3].mes)],
        explicacion: "En " + fmtMes(top[0].mes) + " se pagaron " + fmtMXN(top[0].pagado) + " de " + fmtInt(top[0].promesas) + " promesas, el mayor monto mensual. Después: " + fmtMes(top[1].mes) + " " + fmtMXN(top[1].pagado) + " · " + fmtMes(top[2].mes) + " " + fmtMXN(top[2].pagado) + ".",
        grafico: { tipo: "barras", titulo: "Pagado por mes (mayores)", efecto: "escalonado", soloIntento2: true,
          filas: top.map(function (x) { return { etiqueta: fmtMes(x.mes), valor: x.pagado, texto: fmtMXN(x.pagado) }; }) },
        fuente: "totales.evolucionMensual[].pagado, mayor valor (gmf.json)"
      };
    });

    add("vigentes-equipo", "vigentes", 42, function () {
      if (tot.vigentes == null || tot.parciales == null || tot.incumplidas == null || tot.cumplidas == null || !(t.promesas > 0)) return null;
      return {
        texto: "¿Cuántas promesas siguen vigentes (ni pagadas ni vencidas)?",
        correctaTexto: fmtInt(tot.vigentes),
        distractores: completarDistractores(fmtInt(tot.vigentes),
          [fmtInt(tot.parciales), fmtInt(tot.incumplidas), tot.pagos != null ? fmtInt(tot.pagos) : null], fmtInt),
        explicacion: "Siguen vigentes " + fmtInt(tot.vigentes) + " promesas de " + fmtInt(t.promesas) + " (" + fmtPct1(tot.vigentes / t.promesas * 100) + "). No son las parciales (" + fmtInt(tot.parciales) + ") ni las incumplidas (" + fmtInt(tot.incumplidas) + ").",
        grafico: { tipo: "barras", titulo: "Promesas por estado (conteo)", efecto: "escalonado", soloIntento2: true,
          filas: [
            { etiqueta: "Cumplidas", valor: tot.cumplidas, texto: fmtInt(tot.cumplidas) },
            { etiqueta: "Parciales", valor: tot.parciales, texto: fmtInt(tot.parciales) },
            { etiqueta: "Incumplidas", valor: tot.incumplidas, texto: fmtInt(tot.incumplidas) },
            { etiqueta: "Vigentes", valor: tot.vigentes, texto: fmtInt(tot.vigentes) }
          ] },
        fuente: "totales.vigentes (gmf.json)"
      };
    });

    add("gestor-mas-rapido", "gestor", 40, function () {
      var conVel = conGuarda.filter(function (x) { return x.velocidad && x.velocidad.pago03 != null && x.cumplidas > 0; });
      if (conVel.length < 4) return null;
      var velCump = function (x) { return x.velocidad.pago03 / x.cumplidas * 100; };
      var orden = conVel.slice().sort(function (a, b) { return (velCump(b) - velCump(a)) || String(a.id || "").localeCompare(String(b.id || "")); });
      var top = orden.slice(0, 4);
      return {
        texto: "Con 20 promesas o más, ¿qué gestor (ID) cobra más rápido (mayor % de sus promesas CUMPLIDAS pagado en 3 días o menos)?",
        correctaTexto: idGestor(top[0]),
        distractores: [idGestor(top[1]), idGestor(top[2]), idGestor(top[3])],
        correctas: empatadosEnExtremo(orden, velCump),
        explicacion: "El gestor " + idGestor(top[0]) + " hizo en ≤3 días el " + fmtPct1(velCump(top[0])) + " de sus promesas CUMPLIDAS (" + fmtInt(top[0].velocidad.pago03) + " de " + fmtInt(top[0].cumplidas) + "), el mayor entre los de 20 promesas o más.",
        grafico: { tipo: "barras", titulo: "% de promesas CUMPLIDAS pagado en ≤3 días por gestor (mayores, con ≥20 promesas)", efecto: "resorte", soloIntento2: true,
          filas: top.map(function (x) { return { etiqueta: "Gestor " + idGestor(x), valor: Math.round(velCump(x) * 10) / 10, texto: fmtPct1(velCump(x)) }; }) },
        fuente: "gestores[].velocidad.pago03 / gestores[].cumplidas, mayor valor con guarda ≥20 promesas (ID, no nombre) (gmf.json)"
      };
    });

    return list;
  }

  function preguntasFuera(datos) {
    var g = (datos && datos.gestores) || [];
    var tiene = function (campo) {
      return g.some(function (x) { return x && x[campo] != null; }) ||
        (datos && datos[campo] != null);
    };
    /* En v1 no existe ninguno de estos campos; si el publicador v2
       los trae, la pregunta deja de estar fuera. */
    var fuera = [];
    if (!tiene("velocidadPct") && !tiene("velocidad")) fuera.push(PREGUNTAS_FUERA[0]);
    if (!tiene("parcialesPct") && !tiene("parciales")) fuera.push(PREGUNTAS_FUERA[1]);
    /* n3: el v2 trae la serie mensual como `evolucionMensual` por
       gestor (no `serieMensual`/`serie_mensual`); se revisa ese
       nombre primero. Con v2, evolucion-mensual ya NO está fuera. */
    if (!tiene("evolucionMensual") && !tiene("serieMensual") && !(datos && datos.serie_mensual)) fuera.push(PREGUNTAS_FUERA[2]);
    if (!tiene("vigentes") && !tiene("parciales")) fuera.push(PREGUNTAS_FUERA[3]);
    return fuera;
  }

  function generarPreguntas(datos, opts) {
    if (!datos || typeof datos !== "object") throw new Error("GMF_EXAMEN: falta el JSON de GMF (datosGMF).");
    var gestores = gestoresDe(datos);
    if (gestores.length < 4) throw new Error("GMF_EXAMEN: datos insuficientes (menos de 4 gestores con promesas).");
    var ctx = { datos: datos, gestores: gestores, totales: totalesDe(datos, gestores) };
    var frescura = evaluarFrescura(datos);
    var excluir = (opts && opts.excluir) || opts || {};
    var elegidas = [];
    var tiposUsados = {};
    var pool = candidatas(ctx).sort(function (a, b) { return b.peso - a.peso; });

    function tomar(c) {
      var p = construirPregunta(c, ctx, frescura, datos);
      if (!p) return false;
      elegidas.push(p);
      tiposUsados[c.tipo] = true;
      return true;
    }

    /* 1) Una por tipo, por peso (las 5 primarias cubren 5 tipos). */
    pool.forEach(function (c) {
      if (elegidas.length >= REGLAS.preguntasPorRonda) return;
      if (excluir[c.id] || tiposUsados[c.tipo]) return;
      tomar(c);
    });
    /* 2) Relleno con reservas (cualquier tipo) hasta 5. */
    pool.forEach(function (c) {
      if (elegidas.length >= REGLAS.preguntasPorRonda) return;
      if (excluir[c.id]) return;
      if (elegidas.some(function (p) { return p.id === c.id; })) return;
      tomar(c);
    });
    /* 3) Si se excluyeron preguntas (ronda 2), se repite lo necesario. */
    if (elegidas.length < REGLAS.preguntasPorRonda) {
      pool.forEach(function (c) {
        if (elegidas.length >= REGLAS.preguntasPorRonda) return;
        if (elegidas.some(function (p) { return p.id === c.id; })) return;
        if (tomar(c)) elegidas[elegidas.length - 1].repetida = true;
      });
    }
    if (elegidas.length < REGLAS.preguntasPorRonda) {
      throw new Error("GMF_EXAMEN: no se pudieron generar 5 preguntas con estos datos (solo " + elegidas.length + ").");
    }
    return elegidas.slice(0, REGLAS.preguntasPorRonda);
  }

  function generarConMeta(datos, opts) {
    var frescura = evaluarFrescura(datos);
    return {
      preguntas: generarPreguntas(datos, opts),
      fresco: frescura.fresco,
      minutos: frescura.minutos,
      sello: frescura.sello,
      fuente: frescura.etiquetaFuente,
      fuera: preguntasFuera(datos)
    };
  }

  /* Todas las candidatas construibles con estos datos (sin límite de 5
     ni dedup por tipo). La Portada la usa para reanudar la misma ronda
     tras un recargo: busca por p.clave. Sin pool, la ronda se reinicia. */
  function pool(datos) {
    if (!datos || typeof datos !== "object") throw new Error("GMF_EXAMEN: falta el JSON de GMF (datosGMF).");
    var gestores = gestoresDe(datos);
    if (gestores.length < 4) throw new Error("GMF_EXAMEN: datos insuficientes (menos de 4 gestores con promesas).");
    var ctx = { datos: datos, gestores: gestores, totales: totalesDe(datos, gestores) };
    var frescura = evaluarFrescura(datos);
    var out = [];
    candidatas(ctx).sort(function (a, b) { return b.peso - a.peso; }).forEach(function (c) {
      var p = construirPregunta(c, ctx, frescura, datos);
      if (p) out.push(p);
    });
    return out;
  }

  return {
    VERSION: VERSION,
    REGLAS: REGLAS,
    FOTO_RESPALDO: FOTO_RESPALDO,
    PREGUNTAS_FUERA: PREGUNTAS_FUERA,
    generarPreguntas: generarPreguntas,
    generarConMeta: generarConMeta,
    pool: pool,
    evaluarFrescura: evaluarFrescura,
    preguntasFuera: preguntasFuera,
    normalizarIdentidad: normalizarIdentidad,
    fmtInt: fmtInt,
    fmtMXN: fmtMXN,
    fmtPct1: fmtPct1,
    fmtFecha: fmtFecha
  };
});
