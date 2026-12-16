/* Examen Total Play — banco de preguntas + lógica de generación (Modelo Inter ×3)
 *
 * Trasplante del examen formal de INTER ATC / GMF / TikTok a Total Play.
 * El armazón (modal, identidad, 2 intentos por día calendario CDMX,
 * bloqueo del tablero, gráficos solo en el intento 2, POST a
 * /api/bino-examen) vive en la Portada Total Play; este módulo es SOLO
 * el banco + la generación + los specs de gráfico que la Portada llama
 * vía `window.TOTALPLAY_EXAMEN`.
 *
 * REGLAS (las mismas que INTER/GMF/TikTok):
 *  - 5 preguntas por ronda, 5/5 para aprobar.
 *  - 2 intentos por día calendario CDMX. El endpoint /api/bino-examen
 *    ya existe y NO cambia; este módulo no toca el worker ni la red.
 *  - Identidad por Usuario Id (ver resolverIdentidad): los logins son
 *    numéricos; el JSON v1 trae nombre en 23 de los 117 asesores.
 *    HOMÓNIMOS (v1.4.0): la clave visible que escribe el usuario
 *    (login o nombre) puede coincidir con 2+ asesores: mismo nombre
 *    en varios logins, o mismo login en varias filas (doble canal /
 *    varios segmentos). Entonces resolverIdentidad devuelve
 *    ambigua:true con las opciones (login + nombre + segmento
 *    dominante + cuentas, nunca un nombre inventado) y la Portada
 *    muestra el selector para que el usuario elija cuál es.
 *    Este módulo NUNCA inventa un nombre para un ID.
 *  - TODAS las respuestas correctas se calculan en vivo desde el JSON
 *    que se pasa a ronda()/pool(). Nada hardcodeado: lo que cambia en
 *    los datos, cambia en el examen. No hay pregunta de glosario con
 *    cifra fija: la meta de TP_C21 se lee del propio kpi del JSON
 *    (meta del libro, provisional) y su fuente lo dice.
 *  - Sin PII: solo totalplay.json (agregados por asesor, por segmento
 *    y serie diaria). Ninguna pregunta usa detalle por cuenta ni por
 *    llamada, y el módulo jamás lee esos extractos.
 *  - Frescura: si el JSON tiene más de 60 min (maxMinutos del
 *    contrato), el examen lo dice y usa la foto fija con su sello;
 *    nunca inventa cifras frescas.
 *  - «Sin dato»: una pregunta que no se puede calcular con el JSON v1
 *    (adherencia, retraso, monto prometido legacy, NPS/TMO/FCR/NS,
 *    % cartera gestionada, detalle por cuenta, cambio vs periodo
 *    previo, desglose por campaña de un asesor) NO se genera; las
 *    preguntas de reserva completan siempre 5. Ver preguntasFuera()
 *    y PREGUNTAS_FUERA.
 *  - SOLAPE DE SEGMENTOS (el libro calcula igual): por_segmento suma
 *    unas 4 veces el total de cuentas (COUNTD por campaña: una cuenta
 *    en 2 campañas cuenta en ambas) y la suma de cuentas por asesor
 *    también supera el total por el mismo motivo. La Portada y el
 *    examen NUNCA suman segmentos ni asesores esperando el total.
 *    La pregunta de cuentas usa esa suma como distractor, para que
 *    el examen enseñe el solape.
 *
 * CONTRATO totalplay.json v1 (campos usados):
 *  - actualizadoISO, periodo {inicio, fin, dias, dias_con_gestiones}
 *  - kpis[] {id, valor, meta?} (contacto_con_titular, cuentas,
 *    contacto, promesas, monto_recuperado, conversion_promesa_pago)
 *  - por_segmento[] {segmento, cuentas, contacto, promesas, pagos,
 *    monto_recuperado, contacto_con_titular}
 *  - por_asesor[] {id, nombre|null, segmento_dominante, cuentas,
 *    contacto, promesas, pagos, monto_recuperado,
 *    contacto_con_titular} (orden por monto desc)
 *  - serie_diaria[] {fecha, cuentas, contacto, promesas, pagos,
 *    monto_recuperado, contacto_con_titular}
 *  Guarda de volumen: cuentas ≥100 (ver REGLAS.guardaCuentas y el
 *  comentario abajo; trasplante de la guarda ≥10 días de TikTok y
 *  ≥20 promesas de GMF, adaptado a cobranza por cuentas: aquí la
 *  muestra chica es un asesor con pocas cuentas asignadas, no pocos
 *  días). Mismo criterio que las misiones del piso Total Play.
 *
 * Interfaz (window.TOTALPLAY_EXAMEN) — CONTRATO EXACTO, el mismo de
 * GMF/TikTok:
 *  - ronda(datos[, intento[, excluidas]]) → [5 preguntas]
 *      intento 1 o 2 (por defecto 1); `excluidas` acepta el mapa
 *      directo {clave:true} que pasa la Portada o {excluir:{...}}.
 *      La ronda 2 no repite ninguna clave de la ronda 1.
 *  - generarPreguntas(datos[, {excluir} | mapaClaves]) → [5 preguntas]
 *      (alias de ronda, misma firma que GMF/TikTok).
 *  - pool(datos) → [todas las candidatas construibles] (para reanudar
 *      la misma ronda tras un recargo; la Portada busca por p.clave)
 *  - generarConMeta(datos) → {preguntas, fresco, minutos, sello,
 *      fuente, fuera}
 *  - evaluarFrescura(datos[, ahoraMs]) → {fresco, minutos, sello,
 *      etiquetaFuente}
 *  - preguntasFuera(datos) → [{id, motivo}]
 *  - normalizarIdentidad(login) → clave (el Usuario Id, sin espacios)
 *  - resolverIdentidad(login[, datos]) → {clave, login, nombre,
 *      ambigua, opciones, encontrada} (resuelve por login exacto o
 *      por nombre normalizado; ambigua:true + opciones cuando la
 *      clave coincide con 2+ asesores)
 *  - homonimos(datos) → [{tipo:'nombre', nombre, logins[]} |
 *      {tipo:'login', login, segmentos[], filas}] (grupos con clave
 *      compartida; [] si no hay ninguno en los datos)
 *  - REGLAS, PREGUNTAS_FUERA, VERSION
 *
 * Cada pregunta: {id, clave (= id, para la Portada), tipo, texto,
 *  opciones[4], correcta (índice), explicacion, grafico, fuente, sello,
 *  fresco, pregunta (= texto, alias GMF), peso, vista}. `grafico` es el spec para el intento 2 (la Portada lo
 *  pinta desde el spec, nunca desde una tabla global):
 *  {kind: 'anillo'|'barras', valor?, meta?, etiqueta?,
 *   filas?: [{etiqueta, valor, texto, riesgo?}], titulo, efecto,
 *   soloIntento2}. `tipo` dentro de grafico es alias de `kind`
 *  (compatibilidad con la Portada TikTok); el campo canónico es
 *  `kind`. Efectos LifeFX (nombres finales; todos existen en el
 *  catálogo — ver decisión abajo): 'anillo-progreso' (anillo),
 *  'escalonado' (barras generales, default), 'resorte-barra'
 *  (rankings por asesor), 'meta-pulso' (misiones),
 *  'acumulado-periodo' (serie mensual). `vista` es la clave que la
 *  Portada lee (respaldo: derivarVista(p.clave), mismo mapa aquí y
 *  allí — patrón GMF B2) y `p.grafico.efecto` manda en
 *  efectoBarras(vista, efectoSpec).
 *
 * DECISIÓN DE NOMBRES (estrés pase 1, hallazgos 1 y 3):
 *  - resorte → resorte-barra y meta → meta-pulso: renombres a los
 *    nombres reales del catálogo (efectos/resorte-barra.js,
 *    efectos/meta-pulso.js, dist/catalogo.md).
 *  - anillo-progreso y escalonado SE QUEDAN (no hay equivalente real
 *    en el catálogo: marea-dona/giro-dona no son un barrido con
 *    conteo, y ningún efecto de barras es una entrada escalonada) y
 *    se AÑADEN al catálogo siguiendo el precedente GMF A2 — GMF ya
 *    metió los 3 (anillo-progreso, escalonado, acumulado-periodo) en
 *    su bundle de 64 efectos y los archivos existen en
 *    ~/workspace/arreglos-gmf/partes/extension/origen-galeria/.
 *    La Portada debe incluir esos 3 archivos en su anim.js (parte
 *    del agente de la Portada; este módulo no carga la galería).
 *  - serie → acumulado-periodo (el mismo efecto GMF A2, para las
 *    barras mensuales periodo ↔ acumulado de la pregunta nueva).
 * Etiquetas del anillo: ETIQUETAS_ANILLO (exportado) es la fuente
 * única, con la clave `conversion` completa y sin slice (hallazgo 9).
 * fmtFecha fija America/Mexico_City (hallazgo 10).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.TOTALPLAY_EXAMEN = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  var VERSION = "1.4.0";
  var REGLAS = {
    preguntasPorRonda: 5,
    paraAprobar: 5,
    intentosPorDia: 2,
    zonaHoraria: "America/Mexico_City",
    maxMinutos: 60,
    /* GUARDA DE VOLUMEN — cuentas ≥100.
       El JSON trae 117 asesores; 11 tienen menos de 100 cuentas
       (muestra chica) y quedan 106 elegibles. Sin la guarda, el top
       de contacto lo ganaría un asesor con 3 cuentas y 2 contactos;
       con la guarda, el top es el asesor con más % entre los 106.
       La guarda NO cambia el conteo de «con al menos 1 pago» (los
       11 de muestra chica tienen 0 pagos, así que los 56 con pago
       están entre los 106 elegibles); sí cambia el de «sin pago»
       (50 con guarda, 61 sin ella). Mismo criterio que las misiones
       del piso Total Play. */
    guardaCuentas: 100,
    misionContacto: 20,
    metaContacto: 90,
    endpointExamen: "https://biblioteca.jesusjonathan171.workers.dev/api/bino-examen",
    endpointDatos: "https://biblioteca.jesusjonathan171.workers.dev/api/totalplay.json"
  };

  /* BANCO DE RESPALDO (R3, v1.3.0) — patrón ALERTAS_RESPALDO de Inter.
     Cuando la Portada está en modo foto (datosParaExamen() pasa
     vivo: false porque el JSON en vivo no cargó), el examen pregunta
     estas 5 con RESPUESTAS FIJAS, leídas de la foto curada del
     tablero (la SNAPSHOT de la Portada, sello abajo). Son las cifras
     reales de esa foto — nunca inventadas — y se responden solo con
     ella. Con datos en vivo (vivo: true, o sin el flag) el banco NO
     se emite y el examen es byte-idéntico al de v1.1.0.
     MANTENIMIENTO: si la foto se re-cura (nuevo sello), hay que
     re-calcular estas 5 cifras desde la foto nueva y actualizar
     esta constante. R2 (foto curada) debe mantener visibles estos
     campos, o el banco deja de ser verificable desde la foto.
     NOTA: las cifras se guardan YA FORMATEADAS (es-MX); el módulo
     formatea a mano desde v1.3.0 (antes toLocaleString("es-MX"), que en
     Node sin ICU completa caía al formato US), así que vivo y foto
     coinciden en ambos motores y el banco no depende del runtime. */
  var FOTO_RESPALDO = {
    sello: "2026-12-02T13:57:03-06:00",
    etiqueta: "Foto fija · 2 dic 2026 (totalplay.json, sello 2026-12-02T13:57:03-06:00)",
    /* 1. kpis.contacto_con_titular (TP_C21); mediana; meta 90; seg 2 a 9. */
    tpC21: 29.7, tpC21Txt: "29,7 %",
    medianaContactoTxt: "12,0 %", metaTxt: "90,0 %", seg29Txt: "15,0 %",
    /* 2. kpis.cuentas / contacto / promesas / pagos; suma segmentos. */
    cuentas: 51428, cuentasTxt: "51.428",
    contactoTxt: "15.285", promesasTxt: "5.161", pagos: 136, sumaSegTxt: "200.111",
    /* 3. kpis.monto_recuperado; por_segmento[].monto_recuperado. */
    montoRecuperado: 90631.49, montoRecuperadoTxt: "$90.631,49",
    montoSeg4060Txt: "$53.697,49", montoSeg29Txt: "$36.934,00",
    mejorDiaTxt: "$5.722,00",
    /* 4. por_asesor[].monto_recuperado con guarda ≥100 cuentas (top 4). */
    topMonto: [
      { login: "Asesor 71", monto: 5554, txt: "$5.554,00" },
      { login: "Asesor 89", monto: 4394, txt: "$4.394,00" },
      { login: "Asesor 41", monto: 4046, txt: "$4.046,00" },
      { login: "Asesor 42", monto: 4012, txt: "$4.012,00" }
    ],
    /* 5. serie_diaria[].monto_recuperado (top 4 días). */
    topDias: [
      { fecha: "15 jul 2026", monto: 5722, txt: "$5.722,00", pagos: 8 },
      { fecha: "16 jul 2026", monto: 4574, txt: "$4.574,00", pagos: 6 },
      { fecha: "14 jul 2026", monto: 3506, txt: "$3.506,00", pagos: 4 },
      { fecha: "11 feb 2026", monto: 3410, txt: "$3.410,00", pagos: 1 }
    ]
  };

  /* Preguntas que NO se pueden hacer con el JSON v1 (sin dato).
     Se documentan aquí y las devuelve preguntasFuera(); el banco
     tiene reservas calculables para completar siempre 5. */
  var PREGUNTAS_FUERA = [
    { id: "adherencia", motivo: "Sin dato en JSON v1: la adherencia (tiempo conectado dentro del turno ÷ duración del turno, TP_A_Adherencia) necesita la fuente Asesores Total Play por jornada, que el publicador v1 no publica. La sonda de adherencia v1.1 ya funciona (LOD FIXED aceptado por VDS); entra con el publicador v1.1 si publica jornadas." },
    { id: "retraso-entrada", motivo: "Sin dato en JSON v1: el retraso de entrada (primera franja conectada − inicio de turno, TP_A_RetProm) y las entradas tarde necesitan la misma fuente de jornadas que la adherencia. Entra con el publicador v1.1." },
    { id: "monto-prometido-legacy", motivo: "PROHIBIDO, no solo sin dato: el campo legacy de monto prometido suma el importe de TODOS los pagos por Pago Id sin filtrar por CONFIRMADO (SUM sin filtro de estatus, literal del libro), y la medición del publicador lo encontró inflado ~60× frente al monto recuperado confirmado (mismo periodo histórico: $19,79M sin filtrar vs $331.109,76 CONFIRMADO). El JSON v1 no lo trae por diseño y jamás se pregunta por él; el KPI seguro es el monto recuperado (solo CONFIRMADO)." },
    { id: "nps-tmo-fcr-ns", motivo: "Sin dato: Total Play es cobranza por cuentas y no mide NS, TMO, NPS ni FCR (ni por asesor ni de equipo). No hay anillo NS ni pregunta de calidad hasta que el libro los mida." },
    { id: "cartera-gestionada", motivo: "Sin dato en JSON v1: el % de cartera gestionada necesita cuentas asignadas / cuentas en gestión por asesor, que el resumen v1 no trae (la vista AVANCE DE CARTERA del libro mide cuentas asignadas y estado en campaña, no un % por asesor). Entra con el publicador v2 si publica asignadas." },
    { id: "detalle-por-cuenta", motivo: "Sin dato en JSON v1 (y PROHIBIDO): resultados por cuenta o por llamada, tipificaciones y tiempos necesitan el extracto por cuenta, que trae datos de clientes (PII). El JSON vivo jamás lo lleva. No entra ni en v2 como examen por cuenta; solo agregados." },
    { id: "comparativo-previo", motivo: "Sin dato en JSON v1: cambio vs periodo previo y vs 7 días previos (el libro compara contra previo _p y 7 días _s en sus 231 campos TP_K_*). El JSON v1 trae solo el año 2026, sin previo. Entra con el publicador v2 si publica el periodo previo." },
    { id: "desglose-campana-asesor", motivo: "Sin dato en JSON v1: el desglose por campaña de un asesor necesita cuentas por asesor y campaña; el JSON v1 trae solo el segmento dominante por asesor (2 a 9 o 40 a 60). Entra con el publicador v2 si publica por asesor y campaña." }
  ];

  /* ---------- formato es-MX (coma decimal, punto de miles) ----------
     Manual, como GMF y TikTok: toLocaleString("es-MX") da formato US
     en Node sin ICU completa y en Chromium («29.7 %», «51,428»,
     «$90,631.49» — hallazgo H5, F-W6), mientras el tablero y la foto
     usan es-MX («29,7 %», «51.428», «$90.631,49»). El formato es
     manual y determinista en ambos motores; el gráfico R2 Q1 también
     sale con coma porque su spec usa estos mismos formateadores. */
  function miles(n) {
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
  var MESES_LARGO = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  /* fmtFecha SIEMPRE en America/Mexico_City (hallazgo 10): el sello
     del JSON trae -06:00 y el badge de la Portada muestra su hora
     literal (01:45); con getHours()/getMinutes() locales, un visor
     en UTC pintaba 07:45 en el pie del gráfico. Intl con timeZone
     explícito fija la zona en cualquier visor. El formato no cambia:
     "2 dic 2026, 01:45". */
  var FMT_CDMX = null;
  try {
    FMT_CDMX = new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, hourCycle: "h23" });
  } catch (e) { FMT_CDMX = null; }
  function fmtFecha(iso) {
    if (!iso) return "sin fecha";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    if (FMT_CDMX) {
      var parts = {};
      FMT_CDMX.formatToParts(d).forEach(function (p) { parts[p.type] = p.value; });
      return parseInt(parts.day, 10) + " " + MESES[parseInt(parts.month, 10) - 1] + " " + parts.year + ", " +
        String(parts.hour).padStart(2, "0") + ":" + String(parts.minute).padStart(2, "0");
    }
    /* Respaldo sin Intl (no ocurre en navegadores modernos): UTC-6
       fijo — America/Mexico_City no tiene horario de verano desde
       2022 — nunca la hora local del visor. */
    var c = new Date(d.getTime() - 6 * 3600 * 1000);
    return c.getUTCDate() + " " + MESES[c.getUTCMonth()] + " " + c.getUTCFullYear() + ", " +
      String(c.getUTCHours()).padStart(2, "0") + ":" + String(c.getUTCMinutes()).padStart(2, "0");
  }
  function fmtDia(iso) {
    if (!iso) return "sin fecha";
    var p = String(iso).split("-");
    if (p.length !== 3) return String(iso);
    return parseInt(p[2], 10) + " " + MESES[parseInt(p[1], 10) - 1] + " " + p[0];
  }
  function normalizarIdentidad(login) {
    return String(login == null ? "" : login).trim().toLowerCase();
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
    a.forEach(function (x) { if (x && !x.login) x.login = x.nombre || x.id; });
    return a.filter(function (x) { return x && typeof x.cuentas === "number"; });
  }
  function segmentosDe(datos) {
    var s = (datos && datos.por_segmento) || [];
    return s.filter(function (x) { return x && typeof x.cuentas === "number"; });
  }
  function serieDe(datos) {
    var s = (datos && datos.serie_diaria) || [];
    return s.filter(function (x) { return x && typeof x.monto_recuperado === "number"; });
  }
  function kpiDe(datos, id) {
    var kpis = (datos && datos.kpis) || [];
    for (var i = 0; i < kpis.length; i++) if (kpis[i].id === id) return kpis[i];
    return null;
  }
  function kpiValor(datos, id) {
    var k = kpiDe(datos, id);
    return k ? k.valor : null;
  }
  function conGuarda(asesores) {
    return asesores.filter(function (x) { return (x.cuentas || 0) >= REGLAS.guardaCuentas; });
  }
  function mediana(vals) {
    if (!vals.length) return null;
    var v = vals.slice().sort(function (x, y) { return x - y; });
    var m = Math.floor(v.length / 2);
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  }
  function idAsesor(a) { return String(a.login); }
  function porCuentasDesc(a, b) { return (b.cuentas - a.cuentas) || String(a.login).localeCompare(String(b.login)); }

  /* Identidad por Usuario Id o por nombre. La clave visible que escribe
     el usuario (login o nombre) puede coincidir con 2+ asesores: mismo
     nombre en varios logins, o mismo login en varias filas (doble canal
     / varios segmentos). Entonces la identidad es ambigua y
     resolverIdentidad devuelve las opciones (login + nombre + segmento
     dominante + cuentas, nunca un nombre inventado) para que la Portada
     muestre el selector. En v1 no hay ningún caso real (117 logins
     distintos, 23 nombres distintos en vivo y en el testbed); el camino
     existe y se ejercita con datos de prueba. */
  function homonimos(datos) {
    var porNombre = {};
    var porLogin = {};
    asesoresDe(datos).forEach(function (x) {
      if (x.nombre) {
        var n = normalizarIdentidad(x.nombre);
        porNombre[n] = porNombre[n] || { nombre: x.nombre, logins: [] };
        if (porNombre[n].logins.indexOf(String(x.login)) === -1) porNombre[n].logins.push(String(x.login));
      }
      var l = normalizarIdentidad(x.login);
      porLogin[l] = porLogin[l] || { login: String(x.login), segmentos: [], filas: 0 };
      porLogin[l].filas++;
      var seg = x.segmento_dominante || null;
      if (seg && porLogin[l].segmentos.indexOf(seg) === -1) porLogin[l].segmentos.push(seg);
    });
    var out = Object.keys(porNombre)
      .filter(function (n) { return porNombre[n].logins.length > 1; })
      .map(function (n) { return { tipo: "nombre", nombre: porNombre[n].nombre, logins: porNombre[n].logins }; });
    Object.keys(porLogin).forEach(function (l) {
      if (porLogin[l].filas > 1) out.push({ tipo: "login", login: porLogin[l].login, segmentos: porLogin[l].segmentos, filas: porLogin[l].filas });
    });
    return out;
  }
  function opcionIdentidad(x) {
    return { login: String(x.login), nombre: x.nombre || null, segmento_dominante: x.segmento_dominante || null, cuentas: x.cuentas || 0, contacto_con_titular: (typeof x.contacto_con_titular === "number" ? x.contacto_con_titular : null) };
  }
  function resolverIdentidad(login, datos) {
    if (typeof login === "object" && login !== null && datos === undefined) { datos = login; login = null; }
    var clave = normalizarIdentidad(login);
    var lista = datos ? asesoresDe(datos).filter(function (x) { return normalizarIdentidad(x.login) === clave || (x.nombre && normalizarIdentidad(x.nombre) === clave); }) : [];
    if (!lista.length) return { clave: clave, login: clave, nombre: null, ambigua: false, opciones: [], encontrada: false };
    if (lista.length > 1) {
      var esLogin = lista.some(function (x) { return normalizarIdentidad(x.login) === clave; });
      return {
        clave: clave,
        login: esLogin ? clave : null,
        nombre: esLogin ? null : (lista[0].nombre || null),
        segmentoDominante: null,
        ambigua: true,
        opciones: lista.map(opcionIdentidad),
        encontrada: true
      };
    }
    var persona = lista[0];
    return {
      clave: clave,
      login: String(persona.login),
      nombre: persona.nombre || null,
      segmentoDominante: persona.segmento_dominante || null,
      ambigua: false,
      opciones: [],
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
  /* Vista de gráfico por candidata (patrón GMF v1.1.0, B1/B2): TODA
     candidata trae una, y TODA vista pinta barras o anillo en la
     Portada — ninguna cae a la tabla global estática. La Portada
     tiene el mismo mapa como respaldo (derivarVista) y lo verifica
     su self-test; si se añade una candidata, hay que añadir su
     vista AQUÍ y ALLÍ.
     - global: anillos del equipo (TP_C21, conversión)
     - embudo: barras del embudo cuentas/contacto/promesa/pago
     - monto-segmento: barras de monto por segmento + total
     - top-pago / top-contacto: rankings por asesor (resorte-barra)
     - segmento-contacto: barras de % contacto por segmento
     - mejor-dia: barras de monto por día (mejores días)
     - misiones: barras de misión, filas en riesgo (meta-pulso)
     - serie: barras mensuales de promesas (acumulado-periodo) */
  var VISTA_POR_CLAVE = {
    "tp-c21-equipo": "global",
    "cuentas-equipo": "embudo",
    "monto-recuperado": "monto-segmento",
    "asesor-top-monto": "top-pago",
    "segmento-contacto": "segmento-contacto",
    "conversion-promesa-pago": "global",
    "asesor-top-contacto": "top-contacto",
    "mejor-dia-monto": "mejor-dia",
    "mision-contacto": "misiones",
    "mision-pago": "misiones",
    "asesores-sin-pago": "misiones",
    "promesas-equipo": "embudo",
    "serie-promesas-mes": "serie",
    /* Banco de respaldo (R3): mismas vistas que sus hermanas vivas. */
    "tp-c21-equipo-foto": "global",
    "cuentas-equipo-foto": "embudo",
    "monto-recuperado-foto": "monto-segmento",
    "asesor-top-monto-foto": "top-pago",
    "mejor-dia-monto-foto": "mejor-dia"
  };
  /* Etiquetas del anillo (hallazgo 9): el mapa de la Portada no
     tenía clave `conversion` y caía al fallback
     (g.titulo || "").toUpperCase().slice(0, 24), que cortaba
     «CONVERSIÓN PROMESA → PAGO CONFIRMADO» a «…PAG». Este mapa es
     la fuente única y se exporta: la Portada lo lee
     (TOTALPLAY_EXAMEN.ETIQUETAS_ANILLO[p.tipo]) o añade la clave
     `conversion` a su mapa local con este mismo valor. SIN slice:
     la etiqueta completa, mida lo que mida. */
  var ETIQUETAS_ANILLO = {
    totales: "% CONTACTO CON TITULAR",
    contacto: "% CONTACTO CON TITULAR",
    recuperacion: "CONVERSIÓN PROMESA → PAGO",
    conversion: "CONVERSIÓN PROMESA → PAGO CONFIRMADO",
    misiones: "MISIÓN DE PAGO"
  };
  /* Construye una pregunta completa desde una candidata (la usa
     ronda —vía tomar— y pool). `clave` es el id: la Portada
     identifica las preguntas por p.clave (reanudar ronda, no repetir). */
  function construirPregunta(c, ctx, frescura, datos) {
    var r = c.construir(ctx);
    if (!r) return null;
    var arm = armarOpciones(r.correctaTexto, r.distractores);
    if (!arm) return null;
    return {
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
  /* Spec de gráfico: `kind` es el campo canónico del contrato;
     `tipo` es alias con el mismo valor (la Portada TikTok lee tipo).
     La Portada pinta desde este spec, nunca desde una tabla global. */
  function specAnillo(titulo, valor, meta, metaTexto, etiqueta, filas, efecto) {
    return { kind: "anillo", tipo: "anillo", titulo: titulo, valor: valor, meta: meta, metaTexto: metaTexto, etiqueta: etiqueta, filas: filas, efecto: efecto, soloIntento2: true };
  }
  function specBarras(titulo, filas, efecto) {
    return { kind: "barras", tipo: "barras", titulo: titulo, filas: filas, efecto: efecto, soloIntento2: true };
  }

  /* Cada candidata: {id, tipo, peso, construir(ctx)}.
     construir devuelve {texto, correctaTexto, distractores, explicacion,
     grafico, fuente} o null si no se puede calcular. */
  function candidatas(ctx) {
    var a = ctx.asesores, s = ctx.segmentos, d = ctx.serie;
    var g = conGuarda(a);
    var t = ctx.totales;
    var list = [];

    function add(id, tipo, peso, fn) { list.push({ id: id, tipo: tipo, peso: peso, construir: fn }); }

    /* --- BANCO DE RESPALDO (foto fija, R3) ---
       Solo cuando ctx.datos.vivo === false (la Portada lo pone así
       cuando el JSON en vivo no cargó y pinta la foto). Las 5 usan
       los mismos tipos y pesos que las 5 primarias vivas (100/95/90/
       85/80) — la 5ª es tipo «dia», como la reserva mejor-dia-monto —
       y se insertan ANTES que ellas: el sort por peso es estable,
       así que en empate por tipo gana el banco y la ronda 1 en modo
       foto es exactamente estas 5. En la ronda 2 (banco excluido)
       salen las 5 primarias vivas calculadas desde la foto, como en
       Inter; con 13 candidatas vivas disponibles no se dispara el
       throw de generar() («la ronda 2 NUNCA repite»). Las respuestas
       son fijas (FOTO_RESPALDO): no se calculan del JSON que se pasa,
       así que el banco nunca se rompe aunque a la foto le falte un
       campo. Los gráficos salen del spec (la Portada pinta desde el
       spec, nunca desde una tabla global). */
    if (ctx.datos && ctx.datos.vivo === false) {
      var F = FOTO_RESPALDO;
      add("tp-c21-equipo-foto", "totales", 100, function () {
        return {
          texto: "¿Cuál es el % de contacto con titular (TP_C21) del equipo en 2026?",
          correctaTexto: F.tpC21Txt,
          distractores: [F.medianaContactoTxt, F.metaTxt, F.seg29Txt],
          explicacion: "TP_C21 = cuentas con contacto / cuentas = 15.285 de 51.428 = " + F.tpC21Txt + ". La meta del libro es " + F.metaTxt + " (provisional) y la mediana por asesor es " + F.medianaContactoTxt + ": el promedio del equipo está muy por encima de la mitad de los asesores.",
          grafico: specAnillo("TP_C21 del equipo (% contacto con titular)", F.tpC21, REGLAS.metaContacto,
            "Meta del libro: " + F.metaTxt + " (provisional)", "TP_C21 del equipo",
            [
              { etiqueta: "TP_C21 del equipo", valor: F.tpC21, texto: F.tpC21Txt },
              { etiqueta: "Meta del libro (provisional)", valor: REGLAS.metaContacto, texto: F.metaTxt },
              { etiqueta: "Mediana por asesor", valor: 12, texto: F.medianaContactoTxt }
            ], "anillo-progreso"),
          fuente: F.etiqueta + " · kpis.contacto_con_titular (TP_C21 = CCont/Cuentas); meta del kpi"
        };
      });

      add("cuentas-equipo-foto", "volumen", 95, function () {
        return {
          texto: "¿Cuántas cuentas de Total Play se gestionaron en 2026?",
          correctaTexto: F.cuentasTxt,
          distractores: [F.contactoTxt, F.promesasTxt, F.sumaSegTxt],
          explicacion: "El equipo gestionó " + F.cuentasTxt + " cuentas distintas (COUNTD). La suma por segmento es " + F.sumaSegTxt + ": NO es el total, porque una cuenta en 2 campañas cuenta en ambas (solape COUNTD, el libro calcula igual). Con contacto hubo " + F.contactoTxt + " y con promesa " + F.promesasTxt + ".",
          grafico: specBarras("Cuentas del embudo (Total Play, 2026)",
            [
              { etiqueta: "Cuentas gestionadas", valor: F.cuentas, texto: F.cuentasTxt },
              { etiqueta: "Con contacto", valor: 15285, texto: F.contactoTxt },
              { etiqueta: "Con promesa", valor: 5161, texto: F.promesasTxt },
              { etiqueta: "Con pago confirmado", valor: F.pagos, texto: "136" }
            ], "escalonado"),
          fuente: F.etiqueta + " · kpis.cuentas = COUNTD(Campana Cuenta Id)"
        };
      });

      add("monto-recuperado-foto", "recuperacion", 90, function () {
        return {
          texto: "¿Cuánto dinero recuperó el equipo en 2026 (solo pagos CONFIRMADO)?",
          correctaTexto: F.montoRecuperadoTxt,
          distractores: [F.montoSeg4060Txt, F.montoSeg29Txt, F.mejorDiaTxt],
          explicacion: "El equipo recuperó " + F.montoRecuperadoTxt + " en 136 pagos confirmados. Por segmento: 40 a 60 " + F.montoSeg4060Txt + " · 2 a 9 " + F.montoSeg29Txt + ". El mejor día (15 jul 2026) aportó " + F.mejorDiaTxt + ", que no es el total.",
          grafico: specBarras("Monto recuperado por segmento",
            [
              { etiqueta: "Segmento 40 a 60", valor: 53697.49, texto: F.montoSeg4060Txt },
              { etiqueta: "Segmento 2 a 9", valor: 36934, texto: F.montoSeg29Txt },
              { etiqueta: "Total del equipo", valor: F.montoRecuperado, texto: F.montoRecuperadoTxt }
            ], "escalonado"),
          fuente: F.etiqueta + " · kpis.monto_recuperado = SUM(Importe solo CONFIRMADO)"
        };
      });

      add("asesor-top-monto-foto", "asesor", 85, function () {
        var top = F.topMonto;
        return {
          texto: "¿Qué asesor (Usuario Id) recuperó más dinero en 2026?",
          correctaTexto: top[0].login,
          distractores: [top[1].login, top[2].login, top[3].login],
          explicacion: "El asesor " + top[0].login + " recuperó " + top[0].txt + " con 7.912 cuentas y 16,0 % de contacto (segmento dominante 40 a 60), el mayor del equipo. Los logins son numéricos y el JSON v1 no trae nombres: la identidad es por Usuario Id.",
          grafico: specBarras("Monto recuperado por asesor (mayores)",
            top.map(function (x) { return { etiqueta: "Asesor " + x.login, valor: x.monto, texto: x.txt }; }), "resorte-barra"),
          fuente: F.etiqueta + " · por_asesor[].monto_recuperado, mayor valor"
        };
      });

      add("mejor-dia-monto-foto", "dia", 80, function () {
        var top = F.topDias;
        return {
          texto: "¿Qué día se recuperó más dinero en 2026?",
          correctaTexto: top[0].fecha,
          distractores: [top[1].fecha, top[2].fecha, top[3].fecha],
          explicacion: "El " + top[0].fecha + " se recuperaron " + top[0].txt + " en " + top[0].pagos + " pagos, el día más alto de 2026. El segundo fue el " + top[1].fecha + " (" + top[1].txt + ").",
          grafico: specBarras("Monto recuperado por día (mejores días)",
            top.map(function (x) { return { etiqueta: x.fecha, valor: x.monto, texto: x.txt }; }), "escalonado"),
          fuente: F.etiqueta + " · serie_diaria[].monto_recuperado, día con más monto"
        };
      });
    }

    /* --- PRIMARIAS (una por tipo, en orden de peso) --- */
    add("tp-c21-equipo", "totales", 100, function () {
      if (t.tpC21 == null || !(t.cuentas > 0)) return null;
      var meta = t.metaContacto != null ? t.metaContacto : REGLAS.metaContacto;
      var seg29 = null;
      s.forEach(function (x) { if (x.segmento === "2 a 9") seg29 = x; });
      return {
        texto: "¿Cuál es el % de contacto con titular (TP_C21) del equipo en 2026?",
        correctaTexto: fmtPct1(t.tpC21),
        distractores: completarDistractores(fmtPct1(t.tpC21),
          [t.medianaContacto != null ? fmtPct1(t.medianaContacto) : null,
           fmtPct1(meta),
           seg29 ? fmtPct1(seg29.contacto_con_titular) : null], fmtPct1),
        explicacion: "TP_C21 = cuentas con contacto / cuentas = " + fmtInt(t.contacto) + " de " + fmtInt(t.cuentas) + " = " + fmtPct1(t.tpC21) + ". La meta del libro es " + fmtPct1(meta) + " (provisional) y la mediana por asesor es " + (t.medianaContacto != null ? fmtPct1(t.medianaContacto) : "sin dato") + ": el promedio del equipo está muy por encima de la mitad de los asesores.",
        grafico: specAnillo("TP_C21 del equipo (% contacto con titular)", Math.round(t.tpC21 * 10) / 10, meta,
          "Meta del libro: " + fmtPct1(meta) + " (provisional)", "TP_C21 del equipo",
          [
            { etiqueta: "TP_C21 del equipo", valor: Math.round(t.tpC21 * 10) / 10, texto: fmtPct1(t.tpC21) },
            { etiqueta: "Meta del libro (provisional)", valor: meta, texto: fmtPct1(meta) },
            { etiqueta: "Mediana por asesor", valor: t.medianaContacto, texto: t.medianaContacto != null ? fmtPct1(t.medianaContacto) : "sin dato" }
          ], "anillo-progreso"),
        fuente: "kpis.contacto_con_titular (TP_C21 = CCont/Cuentas, totalplay.json); meta del kpi"
      };
    });

    add("cuentas-equipo", "volumen", 95, function () {
      if (!(t.cuentas > 0)) return null;
      var sumaSeg = s.reduce(function (x, y) { return x + (y.cuentas || 0); }, 0);
      return {
        texto: "¿Cuántas cuentas de Total Play se gestionaron en 2026?",
        correctaTexto: fmtInt(t.cuentas),
        distractores: [fmtInt(t.contacto), fmtInt(t.promesas), fmtInt(sumaSeg)],
        explicacion: "El equipo gestionó " + fmtInt(t.cuentas) + " cuentas distintas (COUNTD). La suma por segmento es " + fmtInt(sumaSeg) + ": NO es el total, porque una cuenta en 2 campañas cuenta en ambas (solape COUNTD, el libro calcula igual). Con contacto hubo " + fmtInt(t.contacto) + " y con promesa " + fmtInt(t.promesas) + ".",
        grafico: specBarras("Cuentas del embudo (Total Play, 2026)",
          [
            { etiqueta: "Cuentas gestionadas", valor: t.cuentas, texto: fmtInt(t.cuentas) },
            { etiqueta: "Con contacto", valor: t.contacto, texto: fmtInt(t.contacto) },
            { etiqueta: "Con promesa", valor: t.promesas, texto: fmtInt(t.promesas) },
            { etiqueta: "Con pago confirmado", valor: t.pagos, texto: fmtInt(t.pagos) }
          ], "escalonado"),
        fuente: "kpis.cuentas = COUNTD(Campana Cuenta Id) (totalplay.json)"
      };
    });

    add("monto-recuperado", "recuperacion", 90, function () {
      if (!(t.montoRecuperado > 0) || s.length < 2) return null;
      var orden = s.slice().sort(function (x, y) { return y.monto_recuperado - x.monto_recuperado; });
      var mejorDia = d.slice().sort(function (x, y) { return y.monto_recuperado - x.monto_recuperado; })[0];
      /* Tercer distractor: el mejor día si hay serie; si no, el monto
         del asesor que más recuperó (siempre calculable). Sin esto,
         un JSON sin serie_diaria rompía la pregunta. */
      var topAsesorMonto = a.slice().sort(function (x, y) { return y.monto_recuperado - x.monto_recuperado; })[0];
      var tercerDistractor = mejorDia ? fmtMXN(mejorDia.monto_recuperado) : fmtMXN(topAsesorMonto.monto_recuperado);
      var mejorDiaTxt = mejorDia
        ? "El mejor día (" + fmtDia(mejorDia.fecha) + ") aportó " + fmtMXN(mejorDia.monto_recuperado) + ", que no es el total."
        : "El asesor que más recuperó aportó " + fmtMXN(topAsesorMonto.monto_recuperado) + ", que no es el total.";
      return {
        texto: "¿Cuánto dinero recuperó el equipo en 2026 (solo pagos CONFIRMADO)?",
        correctaTexto: fmtMXN(t.montoRecuperado),
        distractores: [fmtMXN(orden[0].monto_recuperado), fmtMXN(orden[1].monto_recuperado), tercerDistractor],
        explicacion: "El equipo recuperó " + fmtMXN(t.montoRecuperado) + " en " + fmtInt(t.pagos) + " pagos confirmados. Por segmento: " + orden.map(function (x) { return x.segmento + " " + fmtMXN(x.monto_recuperado); }).join(" · ") + ". " + mejorDiaTxt,
        grafico: specBarras("Monto recuperado por segmento",
          orden.map(function (x) { return { etiqueta: "Segmento " + x.segmento, valor: x.monto_recuperado, texto: fmtMXN(x.monto_recuperado) }; }).concat([
            { etiqueta: "Total del equipo", valor: t.montoRecuperado, texto: fmtMXN(t.montoRecuperado) }
          ]), "escalonado"),
        fuente: "kpis.monto_recuperado = SUM(Importe solo CONFIRMADO) (totalplay.json)"
      };
    });

    add("asesor-top-monto", "asesor", 85, function () {
      if (g.length < 4) return null;
      var orden = g.slice().sort(function (x, y) { return (y.monto_recuperado - x.monto_recuperado) || porCuentasDesc(x, y); });
      var top = orden.slice(0, 4);
      return {
        texto: "¿Qué asesor (Usuario Id) recuperó más dinero en 2026?",
        correctaTexto: idAsesor(top[0]),
        distractores: [idAsesor(top[1]), idAsesor(top[2]), idAsesor(top[3])],
        explicacion: "El asesor " + idAsesor(top[0]) + " recuperó " + fmtMXN(top[0].monto_recuperado) + " con " + fmtInt(top[0].cuentas) + " cuentas y " + fmtPct1(top[0].contacto_con_titular) + " de contacto (segmento dominante " + (top[0].segmento_dominante || "sin segmento") + "). Los logins son numéricos y el JSON v1 no trae nombres: la identidad es por Usuario Id.",
        grafico: specBarras("Monto recuperado por asesor (mayores)",
          top.map(function (x) { return { etiqueta: "Asesor " + idAsesor(x), valor: x.monto_recuperado, texto: fmtMXN(x.monto_recuperado) }; }), "resorte-barra"),
        fuente: "por_asesor[].monto_recuperado, mayor valor (totalplay.json)"
      };
    });

    add("segmento-contacto", "segmento", 80, function () {
      if (s.length < 2 || t.tpC21 == null) return null;
      var orden = s.slice().sort(function (x, y) { return y.contacto_con_titular - x.contacto_con_titular; });
      var top = orden[0], segundo = orden[1];
      var topCx = null;
      g.slice().sort(function (x, y) { return y.contacto_con_titular - x.contacto_con_titular; }).forEach(function (x) { if (!topCx) topCx = x; });
      /* H4 (F-W6): la comparación con el equipo se calcula, no se
         presupone: 15,0 % NO está por encima del equipo (29,7 %).
         El segmento top sí está por encima del segundo por
         construcción (orden desc), pero contra el equipo puede ir
         por arriba o por abajo según los datos. */
      var vsEquipo = top.contacto_con_titular >= t.tpC21
        ? "por encima del equipo (" + fmtPct1(t.tpC21) + ")"
        : "aunque por debajo del equipo (" + fmtPct1(t.tpC21) + ")";
      return {
        texto: "¿Qué % de contacto con titular tiene el segmento de mora 2 a 9 días?",
        correctaTexto: fmtPct1(top.contacto_con_titular),
        distractores: completarDistractores(fmtPct1(top.contacto_con_titular),
          [fmtPct1(segundo.contacto_con_titular), fmtPct1(t.tpC21),
           topCx ? fmtPct1(topCx.contacto_con_titular) : null], fmtPct1),
        explicacion: "El segmento 2 a 9 tiene " + fmtPct1(top.contacto_con_titular) + " de contacto (" + fmtInt(top.contacto) + " de " + fmtInt(top.cuentas) + " cuentas), por encima del segmento 40 a 60 (" + fmtPct1(segundo.contacto_con_titular) + "), " + vsEquipo + ". Ojo: el 40 a 60 recupera más dinero (" + fmtMXN(segundo.monto_recuperado) + " con " + fmtInt(segundo.pagos) + " pagos, contra " + fmtMXN(top.monto_recuperado) + " del 2 a 9) aunque contacta menos. Los segmentos se solapan y no suman el total.",
        grafico: specBarras("% contacto con titular por segmento de mora",
          orden.map(function (x) { return { etiqueta: "Segmento " + x.segmento, valor: x.contacto_con_titular, texto: fmtPct1(x.contacto_con_titular) }; }).concat([
            { etiqueta: "Equipo (TP_C21)", valor: Math.round(t.tpC21 * 10) / 10, texto: fmtPct1(t.tpC21) }
          ]), "escalonado"),
        fuente: "por_segmento[].contacto_con_titular, segmento 2 a 9 (totalplay.json)"
      };
    });

    /* --- RESERVAS (completan 5 si una primaria no se puede calcular
           o en la ronda 2, cuando las primarias ya se usaron) --- */
    add("conversion-promesa-pago", "conversion", 70, function () {
      if (t.conversion == null || !(t.promesas > 0) || !(t.contacto > 0)) return null;
      var c32 = t.promesas / t.contacto * 100;
      return {
        texto: "¿Qué % de las promesas terminó en pago confirmado?",
        correctaTexto: fmtPct1(t.conversion),
        distractores: completarDistractores(fmtPct1(t.conversion),
          [fmtPct1(c32), fmtPct1(t.tpC21), t.medianaContacto != null ? fmtPct1(t.medianaContacto) : null], fmtPct1),
        explicacion: "Conversión = pagos confirmados / promesas = " + fmtInt(t.pagos) + " de " + fmtInt(t.promesas) + " = " + fmtPct1(t.conversion) + ". No es el % de contactados que promete (TP_C32 = " + fmtPct1(c32) + "), ni el TP_C21 del equipo (" + fmtPct1(t.tpC21) + "): cada paso del embudo se mide sobre su propio denominador.",
        grafico: specAnillo("Conversión promesa → pago confirmado", Math.round(t.conversion * 10) / 10, null,
          "Sin meta de conversión en el libro", "Conversión promesa → pago confirmado",
          [
            { etiqueta: "Pagos confirmados", valor: t.pagos, texto: fmtInt(t.pagos) },
            { etiqueta: "Promesas", valor: t.promesas, texto: fmtInt(t.promesas) },
            { etiqueta: "Conversión", valor: Math.round(t.conversion * 10) / 10, texto: fmtPct1(t.conversion) }
          ], "anillo-progreso"),
        fuente: "kpis.conversion_promesa_pago = CPago/CProm (totalplay.json)"
      };
    });

    add("asesor-top-contacto", "asesor", 65, function () {
      if (g.length < 4) return null;
      var orden = g.slice().sort(function (x, y) { return (y.contacto_con_titular - x.contacto_con_titular) || porCuentasDesc(x, y); });
      var top = orden.slice(0, 4);
      var sinGuarda = a.slice().sort(function (x, y) { return (y.contacto_con_titular - x.contacto_con_titular) || porCuentasDesc(x, y); })[0];
      return {
        texto: "Con 100 cuentas o más, ¿qué asesor (Usuario Id) tiene el mayor % de contacto con titular?",
        correctaTexto: idAsesor(top[0]),
        distractores: [idAsesor(top[1]), idAsesor(top[2]), idAsesor(top[3])],
        explicacion: "El asesor " + idAsesor(top[0]) + " tiene " + fmtPct1(top[0].contacto_con_titular) + " de contacto (" + fmtInt(top[0].contacto) + " de " + fmtInt(top[0].cuentas) + " cuentas). Sin la guarda de 100 cuentas ganaría el asesor " + idAsesor(sinGuarda) + " (" + fmtPct1(sinGuarda.contacto_con_titular) + ") con solo " + fmtInt(sinGuarda.cuentas) + " cuentas: muestra chica, no liderazgo.",
        grafico: specBarras("% contacto por asesor (mayores, con ≥100 cuentas)",
          top.map(function (x) { return { etiqueta: "Asesor " + idAsesor(x), valor: x.contacto_con_titular, texto: fmtPct1(x.contacto_con_titular) }; }), "resorte-barra"),
        fuente: "por_asesor[].contacto_con_titular, mayor valor con guarda ≥100 cuentas (totalplay.json)"
      };
    });

    add("mejor-dia-monto", "dia", 60, function () {
      if (d.length < 4) return null;
      var orden = d.slice().sort(function (x, y) { return (y.monto_recuperado - x.monto_recuperado) || String(x.fecha).localeCompare(String(y.fecha)); });
      var top = orden.slice(0, 4);
      return {
        texto: "¿Qué día se recuperó más dinero en 2026?",
        correctaTexto: fmtDia(top[0].fecha),
        distractores: [fmtDia(top[1].fecha), fmtDia(top[2].fecha), fmtDia(top[3].fecha)],
        explicacion: "El " + fmtDia(top[0].fecha) + " se recuperaron " + fmtMXN(top[0].monto_recuperado) + " con " + fmtInt(top[0].pagos) + " pagos y " + fmtInt(top[0].cuentas) + " cuentas gestionadas (" + fmtPct1(top[0].contacto_con_titular) + " de contacto). El segundo mejor día fue el " + fmtDia(top[1].fecha) + " (" + fmtMXN(top[1].monto_recuperado) + ").",
        grafico: specBarras("Monto recuperado por día (mejores días)",
          top.map(function (x) { return { etiqueta: fmtDia(x.fecha), valor: x.monto_recuperado, texto: fmtMXN(x.monto_recuperado) }; }), "escalonado"),
        fuente: "serie_diaria[].monto_recuperado, mayor valor (totalplay.json)"
      };
    });

    add("mision-contacto", "misiones", 55, function () {
      if (g.length < 4) return null;
      var cumplen = g.filter(function (x) { return (x.contacto_con_titular || 0) >= REGLAS.misionContacto; }).length;
      var noLlegan = g.length - cumplen;
      var ceroPagos = a.filter(function (x) { return (x.pagos || 0) === 0; }).length;
      return {
        texto: "De los " + g.length + " asesores con 100 cuentas o más, ¿cuántos llegan a " + REGLAS.misionContacto + " % o más de contacto con titular?",
        correctaTexto: String(cumplen),
        distractores: completarDistractores(String(cumplen),
          [String(ctx.totales.conPago || 0), String(noLlegan), String(ceroPagos)], function (v) { return fmtInt(v); }),
        explicacion: "De los " + g.length + " asesores con 100 cuentas o más, " + cumplen + " llegan a " + REGLAS.misionContacto + " % o más de contacto y " + noLlegan + " no llegan. La mediana por asesor es " + (t.medianaContacto != null ? fmtPct1(t.medianaContacto) : "sin dato") + ", por debajo del umbral de la misión.",
        grafico: specBarras("Misión Contacto ≥" + REGLAS.misionContacto + " % (solo asesores con ≥100 cuentas)",
          [
            { etiqueta: "Llegan a la misión", valor: cumplen, texto: String(cumplen) },
            { etiqueta: "No llegan", valor: noLlegan, texto: String(noLlegan), riesgo: true }
          ], "meta-pulso"),
        fuente: "por_asesor[].contacto_con_titular ≥" + REGLAS.misionContacto + " % con guarda ≥100 cuentas (totalplay.json)"
      };
    });

    add("mision-pago", "misiones", 50, function () {
      if (g.length < 4) return null;
      var conPago = g.filter(function (x) { return (x.pagos || 0) >= 1; }).length;
      var sinPagoEleg = g.length - conPago;
      var ceroPagos = a.filter(function (x) { return (x.pagos || 0) === 0; }).length;
      var cumplenContacto = g.filter(function (x) { return (x.contacto_con_titular || 0) >= REGLAS.misionContacto; }).length;
      return {
        texto: "De los " + g.length + " asesores con 100 cuentas o más, ¿cuántos tienen al menos 1 pago confirmado?",
        correctaTexto: String(conPago),
        distractores: completarDistractores(String(conPago),
          [String(cumplenContacto), String(ceroPagos), String(sinPagoEleg)], function (v) { return fmtInt(v); }),
        explicacion: "De los " + g.length + " asesores con 100 cuentas o más, " + conPago + " tienen al menos 1 pago confirmado y " + sinPagoEleg + " ninguno. En todo el equipo son " + ceroPagos + " los asesores sin ningún pago (los 11 de muestra chica tampoco tienen pago).",
        grafico: specBarras("Misión Pago ≥1 pago confirmado (solo asesores con ≥100 cuentas)",
          [
            { etiqueta: "Con al menos 1 pago", valor: conPago, texto: String(conPago) },
            { etiqueta: "Sin pago", valor: sinPagoEleg, texto: String(sinPagoEleg), riesgo: true }
          ], "meta-pulso"),
        fuente: "por_asesor[].pagos ≥1 con guarda ≥100 cuentas (totalplay.json)"
      };
    });

    add("asesores-sin-pago", "asesor", 45, function () {
      if (a.length < 4) return null;
      var cero = a.filter(function (x) { return (x.pagos || 0) === 0; }).length;
      var conPago = a.length - cero;
      var chicos = a.filter(function (x) { return (x.cuentas || 0) < REGLAS.guardaCuentas; }).length;
      var sinPagoEleg = g.filter(function (x) { return (x.pagos || 0) === 0; }).length;
      return {
        texto: "¿Cuántos asesores no tienen ningún pago confirmado en 2026?",
        correctaTexto: String(cero),
        distractores: completarDistractores(String(cero),
          [String(conPago), String(sinPagoEleg), String(chicos)], function (v) { return fmtInt(v); }),
        explicacion: "Son " + cero + " asesores sin ningún pago confirmado, de " + a.length + " en total. De ellos, " + sinPagoEleg + " tienen 100 cuentas o más (muestra suficiente) y " + chicos + " tienen menos de 100 cuentas. Solo " + conPago + " asesores tienen al menos 1 pago.",
        grafico: specBarras("Asesores con y sin pago confirmado",
          [
            { etiqueta: "Sin ningún pago", valor: cero, texto: String(cero), riesgo: true },
            { etiqueta: "Con al menos 1 pago", valor: conPago, texto: String(conPago) }
          ], "meta-pulso"),
        fuente: "por_asesor[].pagos = 0 (totalplay.json)"
      };
    });

    add("promesas-equipo", "promesas", 40, function () {
      if (!(t.promesas > 0)) return null;
      return {
        texto: "¿Cuántas cuentas tienen promesa de pago en 2026?",
        correctaTexto: fmtInt(t.promesas),
        distractores: [fmtInt(t.contacto), fmtInt(t.pagos), fmtInt(t.cuentas)],
        explicacion: "Hay " + fmtInt(t.promesas) + " cuentas con promesa, de " + fmtInt(t.contacto) + " con contacto (TP_C32 = " + fmtPct1(t.promesas / t.contacto * 100) + ") y " + fmtInt(t.cuentas) + " gestionadas. De esas promesas, solo " + fmtInt(t.pagos) + " terminaron en pago confirmado (" + fmtPct1(t.conversion) + " de conversión).",
        grafico: specBarras("Cuentas del embudo: promesas",
          [
            { etiqueta: "Cuentas gestionadas", valor: t.cuentas, texto: fmtInt(t.cuentas) },
            { etiqueta: "Con contacto", valor: t.contacto, texto: fmtInt(t.contacto) },
            { etiqueta: "Con promesa", valor: t.promesas, texto: fmtInt(t.promesas) },
            { etiqueta: "Con pago confirmado", valor: t.pagos, texto: fmtInt(t.pagos) }
          ], "escalonado"),
        fuente: "kpis.promesas = COUNTD con Negociacion Id (totalplay.json)"
      };
    });

    add("serie-promesas-mes", "serie", 35, function () {
      if (d.length < 4) return null;
      /* Promesas por mes desde serie_diaria (dato real): se agrupa por
         YYYY-MM. Julio 2026 trae 2,960, enero 1,139, febrero 639,
         marzo 481… La suma mensual (6,298) NO es el total de promesas
         del equipo (5,161): la serie cuenta una promesa cada día que
         aparece (COUNTD por día), así que una misma promesa suma en
         varios días — doble conteo, como el solape de segmentos que
         no suma el total. El gráfico es la serie mensual con el
         efecto acumulado-periodo (periodo ↔ acumulado, GMF A2). */
      var porMes = {};
      d.forEach(function (x) {
        var m = String(x.fecha || "").slice(0, 7);
        if (!/^\d{4}-\d{2}$/.test(m)) return;
        porMes[m] = porMes[m] || { mes: m, promesas: 0, dias: 0 };
        porMes[m].promesas += x.promesas || 0;
        porMes[m].dias++;
      });
      var meses = Object.keys(porMes).map(function (k) { return porMes[k]; })
        .sort(function (x, y) { return (y.promesas - x.promesas) || String(x.mes).localeCompare(String(y.mes)); });
      if (meses.length < 4) return null;
      var top = meses.slice(0, 4);
      function etMes(m) {
        var n = MESES_LARGO[parseInt(m.slice(5, 7), 10) - 1];
        return n.charAt(0).toUpperCase() + n.slice(1) + " (" + fmtInt(porMes[m].promesas) + ")";
      }
      var cron = meses.slice().sort(function (x, y) { return String(x.mes).localeCompare(String(y.mes)); });
      var sumaMensual = meses.reduce(function (s, x) { return s + x.promesas; }, 0);
      var filaJulio = porMes[top[0].mes];
      return {
        texto: "Según la serie diaria, ¿en qué mes se registraron más promesas?",
        correctaTexto: etMes(top[0].mes),
        distractores: [etMes(top[1].mes), etMes(top[2].mes), etMes(top[3].mes)],
        explicacion: "En la serie diaria, " + etMes(top[0].mes).split(" (")[0].toLowerCase() + " de 2026 registró " + fmtInt(filaJulio.promesas) + " promesas (" + filaJulio.dias + " días con gestiones), por encima de " + top.slice(1).map(function (x) { return etMes(x.mes); }).join(", ") + ". Ojo: la suma de los " + meses.length + " meses es " + fmtInt(sumaMensual) + ", que NO es el total de promesas del equipo (" + fmtInt(t.promesas) + "): la serie cuenta una promesa cada día que aparece, así que una misma promesa suma en varios días (doble conteo COUNTD por día, como el solape de segmentos).",
        grafico: specBarras("Promesas por mes (serie diaria)",
          cron.map(function (x) {
            var corto = MESES[parseInt(x.mes.slice(5, 7), 10) - 1];
            return { etiqueta: corto.charAt(0).toUpperCase() + corto.slice(1), valor: x.promesas, texto: fmtInt(x.promesas) };
          }), "acumulado-periodo"),
        fuente: "serie_diaria[].promesas agrupadas por mes (totalplay.json)"
      };
    });

    return list;
  }

  function totalesDe(datos, asesores, segmentos, serie) {
    var g = conGuarda(asesores);
    return {
      tpC21: kpiValor(datos, "contacto_con_titular"),
      metaContacto: (function () { var k = kpiDe(datos, "contacto_con_titular"); return k && k.meta != null ? k.meta : null; })(),
      cuentas: kpiValor(datos, "cuentas"),
      contacto: kpiValor(datos, "contacto"),
      promesas: kpiValor(datos, "promesas"),
      pagos: (function () {
        /* El JSON v1 no trae kpi de pagos: se suma por_asesor (SUM
           aditiva; los pagos CONFIRMADO sí suman, a diferencia de
           COUNTD). La suma coincide con el total del publicador.
           En modo foto la SNAPSHOT trae por_asesor como subconjunto
           (75/117) y la suma daría 51 en vez de 136: en foto se
           prefiere resumen.pagos (136, precomputado por derivados()
           desde el JSON vivo completo). En vivo el JSON no trae
           resumen, así que el camino no cambia. */
        if (datos && datos.vivo === false && datos.resumen && typeof datos.resumen.pagos === "number") return datos.resumen.pagos;
        return asesores.reduce(function (s, x) { return s + (x.pagos || 0); }, 0);
      })(),
      montoRecuperado: kpiValor(datos, "monto_recuperado"),
      conversion: kpiValor(datos, "conversion_promesa_pago"),
      medianaContacto: mediana(g.map(function (x) { return x.contacto_con_titular; }).filter(function (v) { return typeof v === "number"; })),
      conPago: g.filter(function (x) { return (x.pagos || 0) >= 1; }).length
    };
  }

  function preguntasFuera(datos) {
    var a = (datos && datos.por_asesor) || [];
    var tiene = function (campo) {
      return a.some(function (x) { return x && x[campo] != null; }) ||
        (datos && datos[campo] != null);
    };
    /* En v1 no existe ninguno de estos campos; si el publicador v2
       los trae, la pregunta deja de estar fuera (salvo el monto
       prometido legacy y el detalle por cuenta, que quedan fuera
       por diseño aunque el dato existiera). */
    var fuera = [];
    if (!tiene("adherencia") && !tiene("adherencia_jornada")) fuera.push(PREGUNTAS_FUERA[0]);
    if (!tiene("retraso_promedio") && !tiene("entradas_tarde")) fuera.push(PREGUNTAS_FUERA[1]);
    fuera.push(PREGUNTAS_FUERA[2]);
    if (!tiene("nps") && !tiene("tmo") && !tiene("ns") && !tiene("fcr")) fuera.push(PREGUNTAS_FUERA[3]);
    if (!tiene("cuentas_asignadas") && !tiene("cartera_gestionada")) fuera.push(PREGUNTAS_FUERA[4]);
    fuera.push(PREGUNTAS_FUERA[5]);
    if (!(datos && datos.periodo_previo) && !tiene("cambio_vs_previo")) fuera.push(PREGUNTAS_FUERA[6]);
    if (!tiene("por_campana") && !a.some(function (x) { return x && x.campanas; })) fuera.push(PREGUNTAS_FUERA[7]);
    return fuera;
  }

  /* Núcleo compartido por ronda() y generarPreguntas(). `excluir` es
     el mapa {clave:true} (directo o dentro de {excluir}). Si tras
     excluir no quedan 5 candidatas distintas, se lanza error: la
     ronda 2 NUNCA repite en silencio una pregunta de la ronda 1. */
  function generar(datos, excluir) {
    if (!datos || typeof datos !== "object") throw new Error("TOTALPLAY_EXAMEN: falta el JSON de Total Play (datosTotalPlay).");
    var asesores = asesoresDe(datos);
    if (asesores.length < 4) throw new Error("TOTALPLAY_EXAMEN: datos insuficientes (menos de 4 asesores con cuentas).");
    var segmentos = segmentosDe(datos);
    var serie = serieDe(datos);
    var ctx = { datos: datos, asesores: asesores, segmentos: segmentos, serie: serie, totales: totalesDe(datos, asesores, segmentos, serie) };
    var frescura = evaluarFrescura(datos);
    var ex = excluir || {};
    var elegidas = [];
    var tiposUsados = {};
    var poolC = candidatas(ctx).sort(function (x, y) { return y.peso - x.peso; });

    function tomar(c) {
      var p = construirPregunta(c, ctx, frescura, datos);
      if (!p) return false;
      elegidas.push(p);
      tiposUsados[c.tipo] = true;
      return true;
    }

    /* 1) Una por tipo, por peso (las 5 primarias cubren 5 tipos). */
    poolC.forEach(function (c) {
      if (elegidas.length >= REGLAS.preguntasPorRonda) return;
      if (ex[c.id] || tiposUsados[c.tipo]) return;
      tomar(c);
    });
    /* 2) Relleno con reservas (cualquier tipo) hasta 5. */
    poolC.forEach(function (c) {
      if (elegidas.length >= REGLAS.preguntasPorRonda) return;
      if (ex[c.id]) return;
      if (elegidas.some(function (p) { return p.id === c.id; })) return;
      tomar(c);
    });
    if (elegidas.length < REGLAS.preguntasPorRonda) {
      throw new Error("TOTALPLAY_EXAMEN: no se pudieron generar 5 preguntas sin repetir con estos datos y esta exclusión (solo " + elegidas.length + ").");
    }
    return elegidas.slice(0, REGLAS.preguntasPorRonda);
  }

  /* CONTRATO: ronda(datos[, intento[, excluidas]]). `intento` es 1 o 2
     (por defecto 1); `excluidas` es el mapa directo {clave:true} que
     pasa la Portada o {excluir:{...}}. También acepta
     ronda(datos, {excluir}) como 2º argumento. */
  function ronda(datos, intento, excluidas) {
    if (typeof intento === "object" && intento !== null) { excluidas = intento; intento = 1; }
    if (intento == null) intento = 1;
    var ex = (excluidas && excluidas.excluir) || excluidas || {};
    void intento;
    return generar(datos, ex);
  }

  function generarPreguntas(datos, opts) {
    var ex = (opts && opts.excluir) || opts || {};
    return generar(datos, ex);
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
    if (!datos || typeof datos !== "object") throw new Error("TOTALPLAY_EXAMEN: falta el JSON de Total Play (datosTotalPlay).");
    var asesores = asesoresDe(datos);
    if (asesores.length < 4) throw new Error("TOTALPLAY_EXAMEN: datos insuficientes (menos de 4 asesores con cuentas).");
    var segmentos = segmentosDe(datos);
    var serie = serieDe(datos);
    var ctx = { datos: datos, asesores: asesores, segmentos: segmentos, serie: serie, totales: totalesDe(datos, asesores, segmentos, serie) };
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
    FOTO_RESPALDO: FOTO_RESPALDO,
    PREGUNTAS_FUERA: PREGUNTAS_FUERA,
    ETIQUETAS_ANILLO: ETIQUETAS_ANILLO,
    VISTA_POR_CLAVE: VISTA_POR_CLAVE,
    ronda: ronda,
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
    fmtFecha: fmtFecha,
    fmtDia: fmtDia
  };
});
