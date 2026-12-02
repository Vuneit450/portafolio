/* Examen TikTok — banco de preguntas + lógica de generación (Modelo Inter ×3)
 *
 * Trasplante del examen formal de INTER ATC / GMF a TikTok. El armazón
 * (modal, identidad, 2 intentos por día calendario CDMX, bloqueo del
 * tablero, gráficos solo en el intento 2, POST a /api/bino-examen) vive
 * en la Portada TikTok; este módulo es SOLO el banco + la generación +
 * los specs de gráfico que la Portada llama vía `window.TIKTOK_EXAMEN`.
 *
 * REGLAS (las mismas que INTER/GMF):
 *  - 5 preguntas por ronda, 5/5 para aprobar.
 *  - 2 intentos por día calendario CDMX. El endpoint /api/bino-examen
 *    ya existe y NO cambia; este módulo no toca el worker ni la red.
 *  - Identidad: la Portada pide el nombre al inicio, como en INTER.
 *    HOMÓNIMOS: Andrea Quiroz Valenzuela y Laura Andrea Aragón Novelo
 *    están en 2 canales cada una (BNPL M1 y PL M1). La identidad se
 *    resuelve por NOMBRE + CANAL (ver resolverIdentidad): si el nombre
 *    coincide con una persona de 2 canales, la Portada muestra un
 *    selector de canal; el discriminador es el canal, no la cartera.
 *    Las preguntas usan el nombre completo del asesor (TikTok sí tiene
 *    nombres; solo oscar.hernandezg viene sin nombre, con 0 llamadas,
 *    y la guarda lo excluye de todo ranking).
 *  - TODAS las respuestas correctas se calculan en vivo desde el JSON
 *    que se pasa a generarPreguntas(). Nada hardcodeado: lo que cambia
 *    en los datos, cambia en el examen. Única excepción: la pregunta
 *    de glosario «meta diaria 4.000» (reserva), que es la meta del
 *    libro, no un dato del periodo — su fuente lo dice.
 *  - Sin PII: solo tiktok.json (resumen diario agregado por asesor).
 *    El extracto `llamada_saliente` está PROHIBIDO: trae nombre y
 *    teléfonos de clientes por llamada. Ninguna pregunta usa detalle
 *    por llamada, y el módulo jamás lee ese extracto.
 *  - Frescura: si el JSON tiene más de 60 min (maxMinutos del
 *    contrato), el examen lo dice y usa la foto fija con su sello;
 *    nunca inventa cifras frescas.
 *  - «Sin dato»: una pregunta que no se puede calcular con el JSON v1
 *    (detalle por llamada, NPS/TMO/FCR/NS, % cartera gestionada,
 *    cambio vs periodo previo) NO se genera; las preguntas de reserva
 *    completan siempre 5. Ver preguntasFuera() y PREGUNTAS_FUERA.
 *
 * CONTRATO tiktok.json v1 (campos usados):
 *  - actualizadoISO, periodo {dias, dias_con_llamadas}, kpis[] {id, valor}
 *  - por_canal[] {canal, asesores, llamadas, contestadas, conexion,
 *    monto_recuperado, promesas, monto_promesas, efectividad_promesas,
 *    dias_con_llamadas, cumplimiento_meta}
 *  - por_asesor[] {login, nombre|null, canales[], llamadas, contestadas,
 *    conexion, monto_recuperado, promesas, monto_promesas,
 *    efectividad_promesas, pago_por_hora, dias_con_llamadas,
 *    cumplimiento_meta, estado_meta}
 *  - serie_diaria[] {fecha, llamadas} (para días con/sin llamadas)
 *  Semáforo del libro (Estado_Meta): cumplimiento ≥70 % «Cerca o en
 *  meta», si no «Bajo meta (menos de 70 %)». Meta diaria: 4.000
 *  llamadas por asesor (M_MetaDay / K_MLl_v). Guarda de volumen:
 *  días_con_llamadas ≥10 (ver REGLAS.guardaDias y el comentario
 *  abajo; trasplante del guard ≥20 atendidas de INTER / ≥20 promesas
 *  de GMF, adaptado a saliente: aquí la muestra chica es un asesor
 *  con pocos días trabajados, no pocas llamadas).
 *
 * Interfaz (window.TIKTOK_EXAMEN):
 *  - generarPreguntas(datosTikTok[, {excluir} | mapaClaves]) → [5 preguntas]
 *      (el 2º argumento acepta {excluir:{clave:true}} o el mapa directo
 *      {clave:true} que pasa la Portada; sin él no hay exclusión)
 *  - pool(datosTikTok) → [todas las candidatas construibles] (para reanudar
 *      la misma ronda tras un recargo; la Portada busca por p.clave)
 *  - generarConMeta(datosTikTok) → {preguntas, fresco, minutos, sello,
 *      fuente, fuera}
 *  - evaluarFrescura(datosTikTok[, ahoraMs]) → {fresco, minutos, sello,
 *      etiquetaFuente}
 *  - preguntasFuera(datosTikTok) → [{id, motivo}]
 *  - normalizarIdentidad(nombre) → clave sin acentos/minúsculas
 *  - resolverIdentidad(nombre[, canal], datosTikTok) → {clave, nombre,
 *      canal, ambigua, opciones} (discriminador = canal)
 *  - homonimos(datosTikTok) → [{nombre, canales[]}]
 *  - REGLAS, PREGUNTAS_FUERA, VERSION
 *
 * Cada pregunta: {id, clave (= id, para la Portada), tipo, texto,
 *  opciones[4], correcta (índice), explicacion, grafico, fuente, sello,
 *  fresco}. `correctas` (array) solo aparece si hay empate en el extremo
 *  (todas las empatadas valen, como en INTER). `grafico` es el spec para
 *  el intento 2 (la Portada lo pinta con su graficoPregunta/
 *  animarPanelGrafico): {tipo: 'anillo'|'barras', titulo, valor?, meta?,
 *  metaTexto?, filas?: [{etiqueta, valor, texto, riesgo?}], efecto,
 *  soloIntento2}. Efectos LifeFX: 'anillo-progreso' (anillo),
 *  'escalonado' (barras generales), 'resorte' (rankings por asesor),
 *  'meta' (misiones).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.TIKTOK_EXAMEN = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  var VERSION = "1.0.0";
  var REGLAS = {
    preguntasPorRonda: 5,
    paraAprobar: 5,
    intentosPorDia: 2,
    zonaHoraria: "America/Mexico_City",
    maxMinutos: 60,
    /* GUARDA DE VOLUMEN — días con llamadas ≥10.
       El periodo trae 16 días con llamadas (1–19 oct 2026). El corte 10
       (≈62 % de los 16 días) separa a los 13 asesores con presencia
       estable de los 6 de muestra chica: Cecilia Huerta 6 días, Diego
       Bobadilla 5, Jonathan Colin 5, Arturo Rodríguez 3, Ana Isabel
       Flores 3 (BNPL M2) y oscar.hernandezg 0. Sin la guarda, los
       rankings los ganarían muestras de 3 días: Ana Isabel tendría la
       conexión más alta (5,8 %) y Arturo Rodríguez el pago por hora más
       alto ($5.925,68). Con la guarda, el top de conexión es Roberto
       Huerta (4,4 %) y el top de pago por hora es Fátima Rosas
       ($3.156,01). La guarda NO cambia el conteo de «Cerca o en meta»
       (los 7 están entre los 13 con guarda); sí cambia el de «Bajo
       meta» (6 con guarda, 12 sin ella). Mismo criterio que las
       misiones del piso TikTok. */
    guardaDias: 10,
    metaDiaria: 4000,
    metaCerca: 70,
    semaforoCerca: 2000,
    endpointExamen: "https://biblioteca.jesusjonathan171.workers.dev/api/bino-examen",
    endpointDatos: "https://biblioteca.jesusjonathan171.workers.dev/api/tiktok.json"
  };

  /* Preguntas que NO se pueden hacer con el JSON v1 (sin dato).
     Se documentan aquí y las devuelve preguntasFuera(); el banco
     tiene reservas calculables para completar siempre 5. */
  var PREGUNTAS_FUERA = [
    { id: "detalle-por-llamada", motivo: "Sin dato en JSON v1 (y PROHIBIDO): resultados por llamada, tipificaciones y tiempos de conversación/espera necesitan el extracto por llamada, que trae nombre y datos de contacto de clientes (PII). El JSON vivo jamás lo lleva. No entra ni en v2 como examen por llamada; solo agregados." },
    { id: "nps-tmo-fcr-ns", motivo: "Sin dato: TikTok es cobranza saliente y no mide NS, TMO, NPS ni FCR (ni por asesor ni de equipo). No hay anillo NS ni pregunta de calidad hasta que el libro los mida." },
    { id: "cartera-gestionada", motivo: "Sin dato en JSON v1: % de cartera gestionada e intentos por caso necesitan casos en cobranza / casos marcados, que el resumen v1 no trae por asesor. Entra con el publicador v2 si publica casos." },
    { id: "comparativo-previo", motivo: "Sin dato en JSON v1: cambio vs periodo previo y vs 7 días previos (el libro compara contra previo _p y 7 días _s). El JSON v1 trae solo el periodo 1–19 oct 2026, sin previo. Entra con el publicador v2 si publica el periodo previo." },
    { id: "tasa-recuperacion-equipo", motivo: "Sin dato en JSON v1: la tasa de recuperación del equipo (pago / monto en cobranza) necesita monto_cobranza, que el resumen v1 no trae. Los canales sí traen su tasa (BNPL M1 8,2 %, BNPL M2 14,2 %, PL M1 19,4 %), pero sin monto_cobranza del equipo no se puede ponderar el total. Entra con el publicador v2." }
  ];

  /* ---------- formato es-MX ---------- */
  function fmtInt(n) {
    return Math.round(n).toLocaleString("es-MX");
  }
  function fmtMXN(n) {
    return "$" + Number(n).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtPct1(n) {
    return (Math.round(n * 10) / 10).toLocaleString("es-MX", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " %";
  }
  var MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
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
  function asesoresDe(datos) {
    var a = (datos && datos.por_asesor) || [];
    return a.filter(function (x) { return x && typeof x.llamadas === "number"; });
  }
  function canalesDe(datos) {
    var c = (datos && datos.por_canal) || [];
    return c.filter(function (x) { return x && typeof x.llamadas === "number"; });
  }
  function kpiDe(datos, id) {
    var kpis = (datos && datos.kpis) || [];
    for (var i = 0; i < kpis.length; i++) if (kpis[i].id === id) return kpis[i].valor;
    return null;
  }
  /* Totales del equipo. El JSON trae los kpis; si uno viene en 0 o
     ausente con asesores presentes, se recalcula sumando por_asesor /
     por_canal, nunca se inventa. */
  function totalesDe(datos, asesores, canales) {
    function suma(arr, k) { return arr.reduce(function (s, x) { return s + (x[k] || 0); }, 0); }
    var llamadas = kpiDe(datos, "llamadas");
    var contestadas = suma(asesores, "contestadas");
    var monto = kpiDe(datos, "monto_recuperado");
    var promesas = kpiDe(datos, "promesas");
    var montoPtp = suma(asesores, "monto_promesas");
    return {
      llamadas: llamadas > 0 ? llamadas : suma(canales, "llamadas"),
      contestadas: contestadas,
      montoRecuperado: monto > 0 ? monto : suma(asesores, "monto_recuperado"),
      promesas: promesas > 0 ? promesas : suma(asesores, "promesas"),
      montoPromesas: montoPtp,
      /* % cumplimiento del equipo: media simple por asesor, como la
         publica el publicador (kpi cumplimiento_meta). Incluye a los
         19 asesores de por_asesor —también a oscar.hernandezg, sin
         nombre y con 0 llamadas—, por eso la media es 60,6 % y no
         63,9 % (la media de los 18 con llamadas). */
      cumplimientoEquipo: (function () {
        var k = kpiDe(datos, "cumplimiento_meta");
        if (k != null) return k;
        if (!asesores.length) return null;
        return asesores.reduce(function (s, x) { return s + (x.cumplimiento_meta || 0); }, 0) / asesores.length;
      })(),
      conexion: (function () {
        var k = kpiDe(datos, "conexion");
        if (k != null) return k;
        var ll = llamadas > 0 ? llamadas : suma(canales, "llamadas");
        return ll > 0 ? contestadas / ll * 100 : null;
      })(),
      efectividad: kpiDe(datos, "efectividad_promesas")
    };
  }
  function conGuarda(asesores) {
    return asesores.filter(function (x) { return (x.dias_con_llamadas || 0) >= REGLAS.guardaDias; });
  }
  function nombreAsesor(a) { return a.nombre || a.login || "sin nombre"; }
  function porLlamadasDesc(a, b) { return (b.llamadas - a.llamadas) || String(a.login || "").localeCompare(String(b.login || "")); }

  /* Homónimos: asesores con 2 canales en el JSON (hoy Andrea Quiroz
     Valenzuela y Laura Andrea Aragón Novelo, BNPL M1 y PL M1). Se
     derivan de los datos, no de una lista fija: si mañana un tercer
     asesor trabaja en 2 canales, aparece solo. */
  function homonimos(datos) {
    return asesoresDe(datos)
      .filter(function (x) { return x.nombre && (x.canales || []).length > 1; })
      .map(function (x) { return { nombre: x.nombre, login: x.login, canales: x.canales.slice() }; });
  }
  /* Identidad por nombre + canal. Sin canal y con 2 canales, la
     identidad queda ambigua y la Portada debe mostrar el selector de
     canal; con canal, la clave es única. El discriminador es el canal,
     no la cartera (TikTok tiene una sola cartera, ByteDance). */
  function resolverIdentidad(nombre, canal, datos) {
    if (typeof canal === "object" && canal !== null && datos === undefined) { datos = canal; canal = null; }
    var norm = normalizarIdentidad(nombre);
    var lista = (datos ? asesoresDe(datos) : []).filter(function (x) {
      return normalizarIdentidad(x.nombre || "") === norm || normalizarIdentidad(x.login || "") === norm;
    });
    if (!lista.length) return { clave: norm, nombre: nombre || "", canal: canal || null, ambigua: false, opciones: [], encontrada: false };
    var persona = lista[0];
    var canales = (persona.canales || []).slice();
    if (canal) {
      var ok = canales.indexOf(canal) !== -1;
      return {
        clave: norm + "|" + normalizarIdentidad(canal),
        nombre: persona.nombre || persona.login,
        canal: ok ? canal : null,
        ambigua: false,
        opciones: canales.map(function (c) { return { nombre: persona.nombre || persona.login, canal: c, login: persona.login }; }),
        encontrada: true,
        canalValido: ok
      };
    }
    if (canales.length > 1) {
      return {
        clave: norm,
        nombre: persona.nombre || persona.login,
        canal: null,
        ambigua: true,
        opciones: canales.map(function (c) { return { nombre: persona.nombre || persona.login, canal: c, login: persona.login }; }),
        encontrada: true
      };
    }
    return {
      clave: norm + "|" + normalizarIdentidad(canales[0] || "sin-canal"),
      nombre: persona.nombre || persona.login,
      canal: canales[0] || null,
      ambigua: false,
      opciones: canales.map(function (c) { return { nombre: persona.nombre || persona.login, canal: c, login: persona.login }; }),
      encontrada: true
    };
  }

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
      opciones: arm.opciones,
      correcta: arm.correcta,
      explicacion: r.explicacion,
      grafico: r.grafico,
      fuente: r.fuente,
      sello: datos.actualizadoISO || null,
      fresco: frescura.fresco
    };
    if (r.correctas) p.correctas = r.correctas;
    return p;
  }
  /* Empate en el extremo: todas las empatadas en el valor extremo valen. */
  function empatadosEnExtremo(ordenados, valorFn, idFn) {
    if (!ordenados.length) return null;
    var v0 = valorFn(ordenados[0]);
    var emp = ordenados.filter(function (x) { return valorFn(x) === v0; });
    return emp.length > 1 ? emp.map(idFn) : null;
  }
  /* Distractores numéricos: quita duplicados y la correcta, y si faltan
     completa con la correcta ±1, ±2, ±5… con el mismo formato. Siguen
     siendo plausibles y calculables como falsos; sin esto el banco se
     queda sin 4 opciones y la pregunta no se genera. */
  function numDe(s) {
    var m = String(s).replace(/,/g, "").replace(/^\$/, "").match(/-?\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : NaN;
  }
  function completarDistractores(correcta, lista, fmt) {
    var seen = {}, out = [];
    seen[String(correcta)] = true;
    (lista || []).forEach(function (v) {
      var s = String(v);
      if (!seen[s]) { seen[s] = true; out.push(s); }
    });
    var base = numDe(correcta);
    var deltas = [1, -1, 2, -2, 5, -5, 10, -10, 3, -3, 20, -20];
    var i = 0;
    while (out.length < 3 && i < deltas.length && !isNaN(base)) {
      var v = fmt(base + deltas[i]);
      if (!seen[v]) { seen[v] = true; out.push(v); }
      i++;
    }
    return out.slice(0, 3);
  }

  /* Cada candidata: {id, tipo, peso, construir(ctx)}.
     construir devuelve {texto, correctaTexto, distractores, explicacion,
     grafico, fuente} o null si no se puede calcular. */
  function candidatas(ctx) {
    var a = ctx.asesores, ch = ctx.canales, t = ctx.totales;
    var g = conGuarda(a);
    var porLlam = g.slice().sort(porLlamadasDesc);
    var porLlamSinGuarda = a.slice().sort(porLlamadasDesc);
    var list = [];

    function add(id, tipo, peso, fn) { list.push({ id: id, tipo: tipo, peso: peso, construir: fn }); }

    /* --- PRIMARIAS (una por tipo, en orden de peso) --- */
    add("cumplimiento-equipo", "totales", 100, function () {
      if (t.cumplimientoEquipo == null || !a.length) return null;
      var sinGuarda = null;
      var conDatos = a.filter(function (x) { return x.llamadas > 0; });
      if (conDatos.length) sinGuarda = conDatos.reduce(function (s, x) { return s + (x.cumplimiento_meta || 0); }, 0) / conDatos.length;
      var cerca = a.filter(function (x) { return x.estado_meta === "Cerca o en meta"; }).length;
      return {
        texto: "¿Cuál es el % de cumplimiento de la meta de llamadas del equipo?",
        correctaTexto: fmtPct1(t.cumplimientoEquipo),
        distractores: completarDistractores(fmtPct1(t.cumplimientoEquipo),
          [sinGuarda != null ? fmtPct1(sinGuarda) : null, fmtPct1(t.efectividad != null ? t.efectividad : 0), fmtPct1(REGLAS.metaCerca)], fmtPct1),
        explicacion: "Media por asesor: " + fmtPct1(t.cumplimientoEquipo) + " (los " + a.length + " asesores de por_asesor, incluido uno sin llamadas). La meta es " + REGLAS.metaCerca + " % para estar «Cerca o en meta»; hoy hay " + cerca + " asesores en ese estado.",
        grafico: { tipo: "anillo", titulo: "Cumplimiento de meta de llamadas del equipo", valor: Math.round(t.cumplimientoEquipo * 10) / 10, meta: REGLAS.metaCerca, metaTexto: "Meta: ≥70 % «Cerca o en meta»", efecto: "anillo-progreso", soloIntento2: true,
          filas: [
            { etiqueta: "Cumplimiento del equipo", valor: Math.round(t.cumplimientoEquipo * 10) / 10, texto: fmtPct1(t.cumplimientoEquipo) },
            { etiqueta: "Meta «Cerca o en meta»", valor: REGLAS.metaCerca, texto: fmtPct1(REGLAS.metaCerca) },
            { etiqueta: "Asesores «Cerca o en meta»", valor: cerca, texto: String(cerca) + " de " + a.length }
          ] },
        fuente: "kpis.cumplimiento_meta = media de por_asesor[].cumplimiento_meta (tiktok.json)"
      };
    });

    add("canal-mas-llamadas", "canal", 95, function () {
      if (ch.length < 2 || !(t.llamadas > 0)) return null;
      var orden = ch.slice().sort(function (x, y) { return y.llamadas - x.llamadas; });
      var top = orden[0];
      return {
        texto: "¿Cuántas llamadas salientes hizo " + top.canal + ", el canal con más llamadas?",
        correctaTexto: fmtInt(top.llamadas),
        distractores: completarDistractores(fmtInt(top.llamadas),
          orden.slice(1).map(function (c) { return fmtInt(c.llamadas); }).concat([fmtInt(t.llamadas)]), fmtInt),
        explicacion: top.canal + " hizo " + fmtInt(top.llamadas) + " llamadas de " + fmtInt(t.llamadas) + " del equipo (" + fmtPct1(top.llamadas / t.llamadas * 100) + "). Los otros canales: " + orden.slice(1).map(function (c) { return c.canal + " " + fmtInt(c.llamadas); }).join(" · ") + ".",
        grafico: { tipo: "barras", titulo: "Llamadas salientes por canal", efecto: "escalonado", soloIntento2: true,
          filas: orden.map(function (c) { return { etiqueta: c.canal, valor: c.llamadas, texto: fmtInt(c.llamadas) }; }) },
        fuente: "por_canal[].llamadas, canal con más llamadas (tiktok.json)"
      };
    });

    add("asesor-top-llamadas", "asesor", 90, function () {
      if (porLlam.length < 4) return null;
      var top = porLlam.slice(0, 4);
      return {
        texto: "Con 10 días o más con llamadas, ¿qué asesor hizo más llamadas salientes en el periodo?",
        correctaTexto: nombreAsesor(top[0]),
        distractores: [nombreAsesor(top[1]), nombreAsesor(top[2]), nombreAsesor(top[3])],
        correctas: empatadosEnExtremo(porLlam, function (x) { return x.llamadas; }, nombreAsesor),
        explicacion: nombreAsesor(top[0]) + " hizo " + fmtInt(top[0].llamadas) + " llamadas en " + top[0].dias_con_llamadas + " días con llamadas, la mayor cifra entre los " + g.length + " asesores con 10 días o más.",
        grafico: { tipo: "barras", titulo: "Llamadas salientes por asesor (mayores, con ≥10 días con llamadas)", efecto: "resorte", soloIntento2: true,
          filas: top.map(function (x) { return { etiqueta: nombreAsesor(x), valor: x.llamadas, texto: fmtInt(x.llamadas) }; }) },
        fuente: "por_asesor[].llamadas, mayor valor con guarda ≥10 días con llamadas (tiktok.json)"
      };
    });

    add("monto-recuperado", "recuperacion", 85, function () {
      if (!(t.montoRecuperado > 0) || ch.length < 2) return null;
      var orden = ch.slice().sort(function (x, y) { return y.monto_recuperado - x.monto_recuperado; });
      return {
        texto: "¿Cuánto dinero recuperó el equipo en el periodo (1–19 oct 2026)?",
        correctaTexto: fmtMXN(t.montoRecuperado),
        distractores: [fmtMXN(orden[0].monto_recuperado), fmtMXN(orden[1].monto_recuperado), fmtMXN(t.montoPromesas)],
        explicacion: "El equipo recuperó " + fmtMXN(t.montoRecuperado) + ". Por canal: " + orden.map(function (c) { return c.canal + " " + fmtMXN(c.monto_recuperado); }).join(" · ") + ". El monto prometido en promesas (PTP) fue " + fmtMXN(t.montoPromesas) + ", que no es lo recuperado.",
        grafico: { tipo: "barras", titulo: "Monto recuperado por canal", efecto: "escalonado", soloIntento2: true,
          filas: orden.map(function (c) { return { etiqueta: c.canal, valor: c.monto_recuperado, texto: fmtMXN(c.monto_recuperado) }; }).concat([
            { etiqueta: "Total del equipo", valor: t.montoRecuperado, texto: fmtMXN(t.montoRecuperado) }
          ]) },
        fuente: "kpis.monto_recuperado = suma de por_asesor[].monto_recuperado (tiktok.json)"
      };
    });

    add("mision-cerca-meta", "misiones", 80, function () {
      if (g.length < 4) return null;
      var cumplen = g.filter(function (x) { return x.estado_meta === "Cerca o en meta"; }).length;
      var bajoGuarda = g.length - cumplen;
      var bajoSinGuarda = a.filter(function (x) { return x.estado_meta !== "Cerca o en meta"; }).length;
      return {
        texto: "Con 10 días o más con llamadas, ¿cuántos asesores están «Cerca o en meta» (70 % o más de cumplimiento)?",
        correctaTexto: String(cumplen),
        distractores: completarDistractores(String(cumplen), [String(bajoSinGuarda), String(bajoGuarda), String(a.length)], function (v) { return fmtInt(v); }),
        explicacion: "De los " + g.length + " asesores con 10 días o más con llamadas, " + cumplen + " están «Cerca o en meta» y " + bajoGuarda + " «Bajo meta». Sin la guarda de 10 días, los «Bajo meta» serían " + bajoSinGuarda + " de " + a.length + ".",
        grafico: { tipo: "barras", titulo: "Misión «Cerca o en meta» ≥70 % (solo asesores con ≥10 días con llamadas)", efecto: "meta", soloIntento2: true,
          filas: [
            { etiqueta: "Cerca o en meta", valor: cumplen, texto: String(cumplen) },
            { etiqueta: "Bajo meta", valor: bajoGuarda, texto: String(bajoGuarda), riesgo: true }
          ] },
        fuente: "por_asesor[].estado_meta con guarda ≥10 días con llamadas (tiktok.json)"
      };
    });

    /* --- RESERVAS (completan 5 si una primaria no se puede calcular) --- */
    add("porcentaje-conexion", "contacto", 50, function () {
      if (t.conexion == null || !(t.llamadas > 0)) return null;
      var porCanal = ch.slice().sort(function (x, y) { return y.conexion - x.conexion; });
      return {
        texto: "¿Qué % de las llamadas salientes fueron contestadas (% conexión del equipo)?",
        correctaTexto: fmtPct1(t.conexion),
        distractores: completarDistractores(fmtPct1(t.conexion),
          porCanal.slice(0, 2).map(function (c) { return fmtPct1(c.conexion); }).concat([fmtPct1(t.efectividad != null ? t.efectividad : 0)]), fmtPct1),
        explicacion: "Contestadas " + fmtInt(t.contestadas) + " de " + fmtInt(t.llamadas) + " salientes = " + fmtPct1(t.conexion) + ". Por canal, la conexión más alta es " + (porCanal[0] ? porCanal[0].canal + " (" + fmtPct1(porCanal[0].conexion) + ")" : "—") + ".",
        grafico: { tipo: "anillo", titulo: "% conexión del equipo (contestadas / salientes)", valor: Math.round(t.conexion * 10) / 10, meta: null, metaTexto: "Sin meta de conexión en el libro", efecto: "anillo-progreso", soloIntento2: true,
          filas: [
            { etiqueta: "Contestadas", valor: t.contestadas, texto: fmtInt(t.contestadas) },
            { etiqueta: "Salientes", valor: t.llamadas, texto: fmtInt(t.llamadas) }
          ].concat(porCanal.map(function (c) { return { etiqueta: c.canal + " (% conexión)", valor: c.conexion, texto: fmtPct1(c.conexion) }; })) },
        fuente: "kpis.conexion = contestadas / salientes (tiktok.json)"
      };
    });

    add("efectividad-promesas", "promesas", 45, function () {
      if (t.efectividad == null) return null;
      var porCanal = ch.slice().sort(function (x, y) { return y.efectividad_promesas - x.efectividad_promesas; });
      return {
        texto: "¿Qué % del monto prometido (PTP) se cobró (efectividad de promesas del equipo)?",
        correctaTexto: fmtPct1(t.efectividad),
        distractores: completarDistractores(fmtPct1(t.efectividad),
          porCanal.slice(0, 2).map(function (c) { return fmtPct1(c.efectividad_promesas); }).concat([fmtPct1(t.conexion != null ? t.conexion : 0)]), fmtPct1),
        explicacion: "Efectividad = monto cobrado de promesas (KP) / monto prometido (PTP) = " + fmtPct1(t.efectividad) + ". El equipo hizo " + fmtInt(t.promesas) + " promesas por " + fmtMXN(t.montoPromesas) + ". Por canal, la más alta es " + (porCanal[0] ? porCanal[0].canal + " (" + fmtPct1(porCanal[0].efectividad_promesas) + ")" : "—") + ".",
        grafico: { tipo: "barras", titulo: "Efectividad de promesas por canal (monto KP / monto PTP)", efecto: "escalonado", soloIntento2: true,
          filas: porCanal.map(function (c) { return { etiqueta: c.canal, valor: c.efectividad_promesas, texto: fmtPct1(c.efectividad_promesas) }; }).concat([
            { etiqueta: "Equipo", valor: Math.round(t.efectividad * 10) / 10, texto: fmtPct1(t.efectividad) }
          ]) },
        fuente: "kpis.efectividad_promesas = monto_kp / monto_ptp (tiktok.json)"
      };
    });

    add("bnpl-m2-casi-muerto", "canal", 40, function () {
      var m2 = null;
      ch.forEach(function (c) { if (c.canal === "BNPL M2") m2 = c; });
      if (!m2 || !(t.llamadas > 0)) return null;
      var orden = ch.slice().sort(function (x, y) { return y.llamadas - x.llamadas; });
      return {
        texto: "¿Cuántas llamadas hizo BNPL M2, el canal más chico del periodo?",
        correctaTexto: fmtInt(m2.llamadas),
        distractores: [fmtInt(m2.contestadas), fmtInt(orden[1].llamadas), fmtInt(orden[0].llamadas)],
        explicacion: "BNPL M2 hizo solo " + fmtInt(m2.llamadas) + " llamadas en " + m2.dias_con_llamadas + " días con llamadas, con " + m2.asesores + " asesora y " + fmtMXN(m2.monto_recuperado) + " recuperado. Es el canal casi muerto del periodo.",
        grafico: { tipo: "barras", titulo: "Llamadas salientes por canal", efecto: "escalonado", soloIntento2: true,
          filas: orden.map(function (c) { return { etiqueta: c.canal, valor: c.llamadas, texto: fmtInt(c.llamadas) }; }) },
        fuente: "por_canal[] BNPL M2 .llamadas (tiktok.json)"
      };
    });

    add("dias-con-llamadas", "periodo", 35, function () {
      var per = ctx.datos.periodo || {};
      if (!(per.dias > 0) || !(per.dias_con_llamadas > 0)) return null;
      var sinLlamadas = per.dias - per.dias_con_llamadas;
      return {
        texto: "¿En cuántos de los " + per.dias + " días del periodo hubo llamadas salientes?",
        correctaTexto: String(per.dias_con_llamadas),
        distractores: completarDistractores(String(per.dias_con_llamadas), [String(per.dias), String(sinLlamadas)], function (v) { return fmtInt(v); }),
        explicacion: "Hubo llamadas en " + per.dias_con_llamadas + " de los " + per.dias + " días del periodo (" + (ctx.datos.periodo.inicio || "") + " a " + (ctx.datos.periodo.fin || "") + "). Los " + sinLlamadas + " días sin llamadas fueron domingo (4, 11 y 18 de octubre).",
        grafico: { tipo: "barras", titulo: "Días del periodo con y sin llamadas", efecto: "escalonado", soloIntento2: true,
          filas: [
            { etiqueta: "Días con llamadas", valor: per.dias_con_llamadas, texto: String(per.dias_con_llamadas) },
            { etiqueta: "Días sin llamadas", valor: sinLlamadas, texto: String(sinLlamadas), riesgo: true }
          ] },
        fuente: "periodo.dias_con_llamadas / periodo.dias (tiktok.json)"
      };
    });

    add("meta-diaria", "glosario", 30, function () {
      /* Única pregunta que NO se calcula del JSON: es la meta del libro
         (K_MLl_v / M_MetaDay). Su fuente lo dice; si el libro cambia la
         meta, cambia aquí, no en los datos. */
      return {
        texto: "¿Cuántas llamadas al día debe hacer cada asesor para cumplir la meta?",
        correctaTexto: fmtInt(REGLAS.metaDiaria),
        distractores: [fmtInt(REGLAS.semaforoCerca), fmtInt(400), fmtInt(40000)],
        explicacion: "La meta es " + fmtInt(REGLAS.metaDiaria) + " llamadas al día por asesor. Con " + fmtInt(REGLAS.semaforoCerca) + " o más el semáforo marca «Cerca», y por debajo «Bajo». El cumplimiento del equipo se calcula con MIN(1, llamadas / (4.000 × días con llamadas)).",
        grafico: { tipo: "barras", titulo: "Meta diaria por asesor (semáforo de llamadas)", efecto: "meta", soloIntento2: true,
          filas: [
            { etiqueta: "Cumple (≥4.000/día)", valor: REGLAS.metaDiaria, texto: fmtInt(REGLAS.metaDiaria) },
            { etiqueta: "Cerca (≥2.000/día)", valor: REGLAS.semaforoCerca, texto: fmtInt(REGLAS.semaforoCerca) },
            { etiqueta: "Bajo (<2.000/día)", valor: 0, texto: "menos de 2.000" }
          ] },
        fuente: "Libro TIK TOK Comite v23 §1.4 (K_MLl_v / M_MetaDay): meta 4.000 llamadas/día"
      };
    });

    add("asesor-top-efectividad", "asesor", 25, function () {
      if (g.length < 4) return null;
      var orden = g.slice().sort(function (x, y) { return (y.efectividad_promesas - x.efectividad_promesas) || porLlamadasDesc(x, y); });
      var top = orden.slice(0, 4);
      return {
        texto: "Con 10 días o más con llamadas, ¿qué asesora tiene la efectividad de promesas más alta?",
        correctaTexto: nombreAsesor(top[0]),
        distractores: [nombreAsesor(top[1]), nombreAsesor(top[2]), nombreAsesor(top[3])],
        correctas: empatadosEnExtremo(orden, function (x) { return x.efectividad_promesas; }, nombreAsesor),
        explicacion: nombreAsesor(top[0]) + " tiene " + fmtPct1(top[0].efectividad_promesas) + " de efectividad (monto KP / monto PTP), la más alta entre los " + g.length + " asesores con 10 días o más. Trabaja en " + (top[0].canales || []).join(" y ") + (top[0].canales && top[0].canales.length > 1 ? " (homónima: su identidad se resuelve por nombre + canal)." : "."),
        grafico: { tipo: "barras", titulo: "Efectividad de promesas por asesor (mayores, con ≥10 días con llamadas)", efecto: "resorte", soloIntento2: true,
          filas: top.map(function (x) { return { etiqueta: nombreAsesor(x), valor: x.efectividad_promesas, texto: fmtPct1(x.efectividad_promesas) }; }) },
        fuente: "por_asesor[].efectividad_promesas, mayor valor con guarda ≥10 días con llamadas (tiktok.json)"
      };
    });

    add("asesor-top-conexion", "asesor", 20, function () {
      if (g.length < 4) return null;
      var orden = g.slice().sort(function (x, y) { return (y.conexion - x.conexion) || porLlamadasDesc(x, y); });
      var top = orden.slice(0, 4);
      var sinGuardaTop = porLlamSinGuarda.slice().sort(function (x, y) { return (y.conexion - x.conexion) || porLlamadasDesc(x, y); })[0];
      return {
        texto: "Con 10 días o más con llamadas, ¿qué asesor tiene el % de conexión más alto?",
        correctaTexto: nombreAsesor(top[0]),
        distractores: [nombreAsesor(top[1]), nombreAsesor(top[2]), nombreAsesor(top[3])],
        correctas: empatadosEnExtremo(orden, function (x) { return x.conexion; }, nombreAsesor),
        explicacion: nombreAsesor(top[0]) + " tiene " + fmtPct1(top[0].conexion) + " de conexión, la más alta entre los " + g.length + " asesores con 10 días o más. Sin la guarda ganaría " + nombreAsesor(sinGuardaTop) + " (" + fmtPct1(sinGuardaTop.conexion) + ") con solo " + sinGuardaTop.dias_con_llamadas + " días con llamadas.",
        grafico: { tipo: "barras", titulo: "% conexión por asesor (mayores, con ≥10 días con llamadas)", efecto: "resorte", soloIntento2: true,
          filas: top.map(function (x) { return { etiqueta: nombreAsesor(x), valor: x.conexion, texto: fmtPct1(x.conexion) }; }) },
        fuente: "por_asesor[].conexion, mayor valor con guarda ≥10 días con llamadas (tiktok.json)"
      };
    });

    return list;
  }

  function preguntasFuera(datos) {
    var a = (datos && datos.por_asesor) || [];
    var tiene = function (campo) {
      return a.some(function (x) { return x && x[campo] != null; }) ||
        (datos && datos[campo] != null);
    };
    /* En v1 no existe ninguno de estos campos; si el publicador v2
       los trae, la pregunta deja de estar fuera. */
    var fuera = [];
    if (!(datos && datos.por_llamada)) fuera.push(PREGUNTAS_FUERA[0]);
    if (!tiene("nps") && !tiene("tmo") && !tiene("ns")) fuera.push(PREGUNTAS_FUERA[1]);
    if (!tiene("casos_cobranza") && !tiene("casos_marcados")) fuera.push(PREGUNTAS_FUERA[2]);
    if (!(datos && datos.periodo_previo) && !tiene("cambio_vs_previo")) fuera.push(PREGUNTAS_FUERA[3]);
    if (!tiene("monto_cobranza") && !(datos && datos.tasa_recuperacion_equipo)) fuera.push(PREGUNTAS_FUERA[4]);
    return fuera;
  }

  function generarPreguntas(datos, opts) {
    if (!datos || typeof datos !== "object") throw new Error("TIKTOK_EXAMEN: falta el JSON de TikTok (datosTikTok).");
    var asesores = asesoresDe(datos);
    if (asesores.length < 4) throw new Error("TIKTOK_EXAMEN: datos insuficientes (menos de 4 asesores con llamadas).");
    var canales = canalesDe(datos);
    var ctx = { datos: datos, asesores: asesores, canales: canales, totales: totalesDe(datos, asesores, canales) };
    var frescura = evaluarFrescura(datos);
    var excluir = (opts && opts.excluir) || opts || {};
    var elegidas = [];
    var tiposUsados = {};
    var pool = candidatas(ctx).sort(function (x, y) { return y.peso - x.peso; });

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
      throw new Error("TIKTOK_EXAMEN: no se pudieron generar 5 preguntas con estos datos (solo " + elegidas.length + ").");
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
    if (!datos || typeof datos !== "object") throw new Error("TIKTOK_EXAMEN: falta el JSON de TikTok (datosTikTok).");
    var asesores = asesoresDe(datos);
    if (asesores.length < 4) throw new Error("TIKTOK_EXAMEN: datos insuficientes (menos de 4 asesores con llamadas).");
    var canales = canalesDe(datos);
    var ctx = { datos: datos, asesores: asesores, canales: canales, totales: totalesDe(datos, asesores, canales) };
    var frescura = evaluarFrescura(datos);
    var out = [];
    candidatas(ctx).sort(function (x, y) { return y.peso - x.peso; }).forEach(function (c) {
      var p = construirPregunta(c, ctx, frescura, datos);
      if (p) out.push(p);
    });
    return out;
  }

  return {
    VERSION: VERSION,
    REGLAS: REGLAS,
    PREGUNTAS_FUERA: PREGUNTAS_FUERA,
    generarPreguntas: generarPreguntas,
    generarConMeta: generarConMeta,
    pool: pool,
    evaluarFrescura: evaluarFrescura,
    preguntasFuera: preguntasFuera,
    normalizarIdentidad: normalizarIdentidad,
    resolverIdentidad: resolverIdentidad,
    homonimos: homonimos,
    fmtInt: fmtInt,
    fmtMXN: fmtMXN,
    fmtPct1: fmtPct1,
    fmtFecha: fmtFecha
  };
});
