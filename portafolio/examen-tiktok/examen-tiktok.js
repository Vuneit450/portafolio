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
 *    HOMÓNIMOS: Asesor 04 y Asesor 01 están en 2 canales cada uno
 *    (BNPL M1 y PL M1). La identidad se resuelve por SEUDÓNIMO + CANAL
 *    (ver resolverIdentidad): si el seudónimo coincide con una persona
 *    de 2 canales, la Portada muestra un selector de canal; el
 *    discriminador es el canal, no la cartera.
 *    Las preguntas usan el seudónimo del asesor (el JSON trae seudónimos
 *    «Asesor NN»; el asesor sin llamadas es Asesor 09, con 0 llamadas,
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
 *  - por_asesor[] {id, nombre|null, canales[], llamadas, contestadas,
 *    conexion, monto_recuperado, promesas, monto_promesas,
 *    efectividad_promesas, pago_por_hora, dias_con_llamadas,
 *    cumplimiento_meta, estado_meta}
 *  - serie_diaria[] {fecha, llamadas} (para días con/sin llamadas)
 *  Semáforo del libro (Estado_Meta): cumplimiento ≥80 % «Cerca o en
 *  meta», si no «Bajo meta (menos de 80 %)» — esa es la clasificación
 *  del publicador (D8). DECISIÓN DE JONATHAN
 *  2026-12-07 (semáforo 80 %; antes 20 % por decisión 2026-12-02)
 *  + 2026-12-04 (decisión #4: el examen aplica la regla del semáforo):
 *  el examen YA NO lee estado_meta del JSON en ningún lado; calcula
 *  «en meta» como cumplimiento_meta ≥ REGLAS.metaCerca (80 %) en Q1
 *  y en Q5, en vivo y en foto, con la misma guarda ≥10 días
 *  (ver mision-cerca-meta).
 *  Meta diaria: 4.000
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
 *      canal, ambigua, opciones} (discriminador = canal; resuelve por
 *      seudónimo exacto o por tokens del seudónimo —"Asesor 14" basta—;
 *      si los tokens casan con 2 personas, ambigua entre personas con
 *      encontrada:false y `personas` para el selector)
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
 *  soloIntento2}. Efectos LifeFX (nombres del catálogo de la galería, ver B3):
 *  'anillo-progreso' (anillo), 'escalonado' (barras generales),
 *  'resorte-barra' (rankings por asesor), 'meta-pulso' (misiones),
 *  'acumulado-periodo' (serie diaria). La Portada debe mapear estos
 *  nombres en efectoBarras(); los alias viejos 'resorte'/'meta'/'serie'
 *  ya NO se emiten desde este módulo.
 *
 * SELECCIÓN (reparo B4, v1.1.1): la ronda 1 son las 5 primarias en orden
 *  (una por tipo, por peso). La ronda 2 excluye la ronda 1 y toma una por
 *  tipo por peso: hay 6 tipos en reserva para 5 huecos, así que un tipo
 *  siempre queda fuera. Para que la pregunta de serie y los 5 efectos
 *  puedan salir en el intento 2 (donde la Portada muestra «Ver gráfico»):
 *   - serie-diaria-top, peso 36: gana el hueco `periodo` a
 *     dias-con-llamadas (35) todos los días. El hueco `periodo` solo
 *     admite una pregunta por ronda, así que dias-con-llamadas ya no
 *     sale; su respuesta (16 de 19 días con llamadas) vive en la
 *     explicación de serie-diaria-top, no se pierde el dato.
 *   - asesor-top-efectividad, peso 46: gana el hueco `asesor` en la
 *     ronda 2 todos los días (por encima de efectividad-promesas 45,
 *     muy por debajo de asesor-top-llamadas 90, así que la ronda 1 no
 *     cambia). Es la que lleva resorte-barra al intento 2.
 *   - Rotación del portador `escalonado` por paridad del día del sello
 *     (día de actualizadoISO, sin zona horaria): día par, bnpl-m2
 *     (40→25) queda fuera y efectividad-promesas representa el
 *     escalonado; día impar, efectividad-promesas (45→25) queda fuera
 *     y bnpl-m2 lo representa. Ninguna de las dos muere: cada una sale
 *     ~la mitad de los días. La rotación es determinista dado el JSON
 *     (mismo sello → misma ronda 2); sin sello no se rota.
 *  Ronda 2 resultante, todos los días: porcentaje-conexion
 *  (anillo-progreso), meta-diaria (meta-pulso), asesor-top-efectividad
 *  (resorte-barra), serie-diaria-top (acumulado-periodo) + una
 *  escalonado (efectividad-promesas en día par, bnpl-m2 en día impar).
 *  Los 5 efectos con «Ver gráfico» en el intento 2, todos los días.
 *  La ronda 1 es en frío por diseño (sin gráficos): resorte-barra ya
 *  estaba en la ronda 1 (asesor-top-llamadas) pero sin «Ver gráfico»;
 *  ahora también sale en el intento 2, que sí lo trae.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.TIKTOK_EXAMEN = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  var VERSION = "1.3.3";
  var REGLAS = {
    preguntasPorRonda: 5,
    paraAprobar: 5,
    intentosPorDia: 2,
    zonaHoraria: "America/Mexico_City",
    maxMinutos: 60,
    /* GUARDA DE VOLUMEN — días con llamadas ≥10.
       El periodo trae 16 días con llamadas (1–19 oct 2026). El corte 10
       (≈62 % de los 16 días) separa a los 13 asesores con presencia
       estable de los 6 de muestra chica: Asesor 15 (6 días), Asesor 02
       (5), Asesor 10 (5), Asesor 03 (3), Asesor 16 (3, BNPL M2) y
       Asesor 09 (0). Sin la guarda, los rankings los ganarían muestras
       de 3 días: Asesor 16 tendría la conexión más alta (5,8 %) y
       Asesor 03 el pago por hora más alto ($5.925,68). Con la guarda,
       el top de conexión es Asesor 13 (4,4 %) y el top de pago por
       hora es Asesor 12 ($3.156,01). La guarda NO cambia el conteo de
       «Cerca o en meta» al 80 % (de los 13 con guarda, 2 están ≥80 %;
       el mínimo es 55,4 %); al 70 % de estado_meta los 7 sí estaban
       entre los 13 con guarda. «Bajo meta» al 80 %: 11 con guarda, 17
       sin ella (los 2 más bajos son Asesor 16 2,6 % y Asesor 09 0,0 %).
       Mismo criterio que las
       misiones del piso TikTok. */
    guardaDias: 10,
    metaDiaria: 4000,
    /* UMBRAL DE MISIÓN «Cerca o en meta» — DECISIÓN DE JONATHAN 2026-12-07
       (semáforo 80 %; antes 20 % por decisión 2026-12-02, antes 70 % en
       Portada, 100 % en Piso). Se aplica a la pregunta mision-cerca-meta
       y a la meta del anillo de cumplimiento-equipo, que se calculan
       desde cumplimiento_meta, NO desde estado_meta del JSON (el
       publicador clasifica estado_meta al 80 %, D8). Con el JSON vivo
       2026-12-02T00:54:18-06:00 da 2/13 con la guarda ≥10 días.
       v1.3.1 (2026-12-04, decisión #4): el conteo de «Cerca o en meta»
       de cumplimiento-equipo también se unificó a esta regla (antes en
       vivo contaba estado_meta: 7; ahora 2 de 19 sin guarda).
       v1.3.2 (2026-12-04, decisión #12): cumplimiento-equipo (Q1)
       cuenta con la guarda ≥10 días, como mision-cerca-meta: 2/13
       (antes 13 de 13 al 20 %). La foto manda 2/13 (decisión #13). */
    metaCerca: 80,
    semaforoCerca: 2000,
    endpointExamen: "https://biblioteca.jesusjonathan171.workers.dev/api/bino-examen",
    endpointDatos: "https://biblioteca.jesusjonathan171.workers.dev/api/tiktok.json"
  };

  /* BANCO DE RESPALDO (R3, v1.3.0) — patrón ALERTAS_RESPALDO de Inter.
     Cuando la Portada está en modo foto (datosParaExamen() pasa
     vivo: false porque el JSON en vivo no cargó), el examen pregunta
     estas 5 con RESPUESTAS FIJAS, leídas de la foto curada del
     tablero (la SNAPSHOT de la Portada, sello abajo). Son las cifras
     reales de esa foto — nunca inventadas — y se responden solo con
     ella. Con datos en vivo (vivo: true, o sin el flag) el banco NO
     se emite y el examen es byte-idéntico al de v1.1.1.
     MANTENIMIENTO: si la foto se re-cura (nuevo sello), hay que
     re-calcular estas 5 cifras desde la foto nueva y actualizar
     esta constante (mismo sello, mismas 5 preguntas, nuevos valores).
     R2 (foto curada) debe mantener visibles estos campos, o el banco
     deja de ser verificable desde la foto. */
  var FOTO_RESPALDO = {
    sello: "2026-12-02T00:54:18-06:00",
    etiqueta: "Foto fija · 2 dic 2026 (tiktok.json, sello 2026-12-02T00:54:18-06:00)",
    /* 1. kpis.cumplimiento_meta (media por asesor, 19 asesores).
       H7 (F-W6): 60,6 % es el KPI del tablero (media de los 19 en
       vivo), NO la media de los 14 de la foto: esa media es 59,5 %
       (64,1 % sin el asesor sin llamadas). La respuesta correcta sigue
       siendo el KPI, que es lo que pregunta la pregunta y lo que se ve
       en el tablero; la explicación ya no lo atribuye a los 14. */
    cumplimientoEquipo: 60.6, cumplimientoEquipoTxt: "60,6 %",
    mediaFotoTxt: "59,5 %",
    cumplimientoSinGuardaTxt: "64,1 %",
    efectividadTxt: "44,8 %",
    /* 2. por_canal[].llamadas (BNPL M1 mayor; total del equipo). */
    canalTop: "BNPL M1", canalTopLlamadas: 513880, canalTopLlamadasTxt: "513.880",
    canal2Txt: "70.226", canal3Txt: "309", llamadasTotalTxt: "584.415",
    /* 3. por_asesor[].llamadas con guarda ≥10 días (top 4). */
    topLlamadas: [
      { nombre: "Asesor 14", llamadas: 53842, txt: "53.842" },
      { nombre: "Asesor 11", llamadas: 50384, txt: "50.384" },
      { nombre: "Asesor 18", llamadas: 46295, txt: "46.295" },
      { nombre: "Asesor 20", llamadas: 45584, txt: "45.584" }
    ],
    /* 4. kpis.monto_recuperado; por_canal[].monto_recuperado; PTP. */
    montoRecuperado: 4612942.86, montoRecuperadoTxt: "$4.612.942,86",
    montoCanalTopTxt: "$4.057.139,54", montoCanal2Txt: "$555.603,32",
    montoCanal3: 200, montoCanal3Txt: "$200,00",
    montoPromesasTxt: "$722.808,13",
    /* 5. Misión «Cerca o en meta» ≥80 % con guarda ≥10 días: 2/13
       (decisión #13, 2026-12-04: la foto manda 2/13, su
       resumen.misiones.llamadas). por_asesor de la foto R2 trae 14
       filas y solo 12 con guarda: Asesor 01 (15 días, 70,8 %)
       no viene en por_asesor de la foto pero sí cuenta en el
       resumen (13 elegibles). Sin guarda, los «Bajo meta» al 80 % son
       17 de 19 (solo Asesor 14 y Asesor 20 llegan al 80 %).
       cercaMetaTotal es el denominador con guarda (13); asesoresTotal
       sigue siendo 14 (filas de la foto, para la media 59,5 % y el
       distractor). */
    cercaMeta: 2, cercaMetaTotal: 13, bajoGuarda: 11, bajoSinGuarda: 17, asesoresTotal: 14, equipoTotal: 19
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

  /* ---------- formato es-MX (manual, sin Intl) ----------
     NO usar toLocaleString("es-MX"): en Node sin ICU completa cae al
     formato US (513,880 / 60.6 % / $4,612,942.86) y en el navegador el
     resultado depende del runtime. Estas funciones dan siempre es-MX:
     miles con punto, decimales con coma, $ delante como la Portada
     ($4.612.942,86) y % con espacio (60,6 %). Ver m1. */
  function agruparMiles(enteroStr) {
    var s = String(enteroStr), out = "";
    while (s.length > 3) { out = "." + s.slice(-3) + out; s = s.slice(0, -3); }
    return s + out;
  }
  function fmtInt(n) {
    var v = Math.round(Number(n) || 0);
    var neg = v < 0 ? "-" : "";
    return neg + agruparMiles(String(Math.abs(v)));
  }
  function fmtMXN(n) {
    var v = Number(n) || 0;
    var neg = v < 0 ? "-" : "";
    var abs = Math.abs(v);
    var ent = Math.floor(abs);
    var dec = Math.round((abs - ent) * 100);
    if (dec === 100) { ent += 1; dec = 0; }
    return neg + "$" + agruparMiles(String(ent)) + "," + (dec < 10 ? "0" : "") + dec;
  }
  function fmtPct1(n) {
    var v = Number(n) || 0;
    var neg = v < 0 ? "-" : "";
    var abs = Math.abs(v);
    var r = Math.round(abs * 10) / 10;
    var ent = Math.floor(r);
    var dec = Math.round((r - ent) * 10);
    if (dec === 10) { ent += 1; dec = 0; }
    return neg + agruparMiles(String(ent)) + "," + dec + " %";
  }
  var MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  function fmtFecha(iso) {
    if (!iso) return "sin fecha";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.getDate() + " " + MESES[d.getMonth()] + " " + d.getFullYear() + ", " +
      String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }
  /* Día corto es-MX para la serie diaria: "6 oct 2026". Día y mes sin
     ceros a la izquierda, como los escribe la Portada. */
  function fmtDia(iso) {
    if (!iso) return "sin fecha";
    var d = new Date(iso + "T12:00:00");
    if (isNaN(d.getTime())) return String(iso);
    return d.getDate() + " " + MESES[d.getMonth()] + " " + d.getFullYear();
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
    a.forEach(function (x) { if (x && !x.login && x.id) x.login = x.id; });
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
         19 asesores de por_asesor —también a Asesor 09, sin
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

  /* Homónimos: asesores con 2 canales en el JSON (hoy Asesor 04
     y Asesor 01, BNPL M1 y PL M1). Se
     derivan de los datos, no de una lista fija: si mañana un tercer
     asesor trabaja en 2 canales, aparece solo. */
  function homonimos(datos) {
    return asesoresDe(datos)
      .filter(function (x) { return x.nombre && (x.canales || []).length > 1; })
      .map(function (x) { return { nombre: x.nombre, login: x.login, canales: x.canales.slice() }; });
  }
  /* Identidad por nombre + canal. Espejo del resolver de la Portada
     (verificado en vivo): login exacto primero; si no, coincidencia por
     TOKENS del seudónimo — todos los tokens escritos deben ser tokens
     del seudónimo del asesor (sin acentos, minúsculas). Así «Asesor 14»
     o «Asesor 01» resuelven sin escribir nada más. Un solo token
     «Asesor» casa con todas las personas: eso es ambigüedad entre
     PERSONAS, no entre
     canales, y se devuelve ambigua con encontrada:false y las personas
     en `personas` para que la Portada muestre su selector (el de canal
     solo aplica cuando la persona es única y tiene 2 canales).
     Con nombre completo + canal INVÁLIDO: canalValido:false y la clave
     NO incluye el canal inválido (antes lo incluía). */
  function tokensDe(s) {
    return normalizarIdentidad(s).split(" ").filter(function (t) { return t; });
  }
  function resolverIdentidad(nombre, canal, datos) {
    if (typeof canal === "object" && canal !== null && datos === undefined) { datos = canal; canal = null; }
    var norm = normalizarIdentidad(nombre);
    var toks = tokensDe(nombre);
    var lista = [];
    if (datos && toks.length) {
      var todos = asesoresDe(datos);
      var porLogin = todos.filter(function (x) { return normalizarIdentidad(x.login || "") === norm; });
      if (porLogin.length) {
        lista = porLogin;
      } else {
        lista = todos.filter(function (x) {
          var tn = tokensDe(x.nombre || "");
          return tn.length && toks.every(function (t) { return tn.indexOf(t) !== -1; });
        });
      }
    }
    if (!lista.length) return { clave: norm, nombre: nombre || "", canal: canal || null, ambigua: false, opciones: [], encontrada: false };
    if (lista.length > 1) {
      return {
        clave: norm,
        nombre: nombre || "",
        canal: null,
        ambigua: true,
        opciones: lista.reduce(function (acc, p) {
          return acc.concat((p.canales || []).map(function (c) { return { nombre: p.nombre || p.login, canal: c, login: p.login }; }));
        }, []),
        personas: lista.map(function (p) { return { nombre: p.nombre || p.login, login: p.login, canales: (p.canales || []).slice() }; }),
        encontrada: false,
        multiPersona: true
      };
    }
    var persona = lista[0];
    var canales = (persona.canales || []).slice();
    if (canal) {
      var ok = canales.indexOf(canal) !== -1;
      return {
        /* Canal inválido: la clave NO lo incluye (antes sí). */
        clave: ok ? norm + "|" + normalizarIdentidad(canal) : norm,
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
  /* Parsea un número ya formateado en es-MX (miles con punto, decimales
     con coma, $ delante, % detrás). El parseo viejo quitaba comas y leía
     el punto como decimal: "513.880" daba 513,88. Solo lo usa
     completarDistractores para la base ±deltas. */
  function numDe(s) {
    var t = String(s).replace(/[$\s%]/g, "").replace(/\./g, "").replace(",", ".");
    var m = t.match(/-?\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : NaN;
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
    /* REPARO tresDistintos (decisión #7, 2026-12-04): el relleno nunca
       emite valores negativos. Con correcta 0 o 1 el delta −1 daba
       «−1» (o «−1,0 %») como distractor, imposible para un conteo o
       un %. La deduplicación por seen (aquí y en armarOpciones) ya
       garantiza 3 distractores distintos entre sí y distintos de la
       respuesta; esto quita además el negativo. Verificado por fuzz:
       95 preguntas (vivo, foto y variantes con valores 0/1), 0
       duplicados y 0 negativos antes y después del cambio. */
    var deltas = [1, -1, 2, -2, 5, -5, 10, -10, 3, -3, 20, -20];
    var i = 0;
    while (out.length < 3 && i < deltas.length && !isNaN(base)) {
      var cand = base + deltas[i];
      if (cand >= 0) {
        var v = fmt(cand);
        if (!seen[v]) { seen[v] = true; out.push(v); }
      }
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
       aunque a la foto le falte un campo. */
    if (ctx.datos && ctx.datos.vivo === false) {
      var F = FOTO_RESPALDO;
      add("cumplimiento-equipo-foto", "totales", 100, function () {
        return {
          texto: "¿Cuál es el % de cumplimiento de la meta de llamadas del equipo?",
          correctaTexto: F.cumplimientoEquipoTxt,
          distractores: [F.cumplimientoSinGuardaTxt, F.efectividadTxt, "80,0 %"],
          explicacion: F.cumplimientoEquipoTxt + " es el KPI del tablero (media de los 19 asesores en vivo). La media de los " + F.asesoresTotal + " asesores de la foto es " + F.mediaFotoTxt + " (" + F.cumplimientoSinGuardaTxt + " sin el asesor sin llamadas): la respuesta es el KPI que muestra el tablero. La meta es " + REGLAS.metaCerca + " % para estar «Cerca o en meta»; hoy hay " + F.cercaMeta + " de " + F.cercaMetaTotal + " asesores en ese estado.",
          grafico: { tipo: "anillo", titulo: "Cumplimiento de meta de llamadas del equipo", valor: F.cumplimientoEquipo, meta: REGLAS.metaCerca, metaTexto: "Meta: ≥" + REGLAS.metaCerca + " % «Cerca o en meta»", efecto: "anillo-progreso", soloIntento2: true,
            filas: [
              { etiqueta: "Cumplimiento del equipo", valor: F.cumplimientoEquipo, texto: F.cumplimientoEquipoTxt },
              { etiqueta: "Meta «Cerca o en meta»", valor: REGLAS.metaCerca, texto: fmtPct1(REGLAS.metaCerca) },
              { etiqueta: "Asesores «Cerca o en meta»", valor: F.cercaMeta, texto: F.cercaMeta + " de " + F.cercaMetaTotal }
            ] },
          fuente: F.etiqueta + " · kpis.cumplimiento_meta"
        };
      });

      add("canal-mas-llamadas-foto", "canal", 95, function () {
        return {
          texto: "¿Cuántas llamadas salientes hizo " + F.canalTop + ", el canal con más llamadas?",
          correctaTexto: F.canalTopLlamadasTxt,
          distractores: [F.canal2Txt, F.canal3Txt, F.llamadasTotalTxt],
          explicacion: F.canalTop + " hizo " + F.canalTopLlamadasTxt + " llamadas de " + F.llamadasTotalTxt + " del equipo (87,9 %). Los otros canales: PL M1 " + F.canal2Txt + " · BNPL M2 " + F.canal3Txt + ".",
          grafico: { tipo: "barras", titulo: "Llamadas salientes por canal", efecto: "escalonado", soloIntento2: true,
            filas: [
              { etiqueta: "BNPL M1", valor: F.canalTopLlamadas, texto: F.canalTopLlamadasTxt },
              { etiqueta: "PL M1", valor: 70226, texto: F.canal2Txt },
              { etiqueta: "BNPL M2", valor: 309, texto: F.canal3Txt }
            ] },
          fuente: F.etiqueta + " · por_canal[].llamadas, canal con más llamadas"
        };
      });

      add("asesor-top-llamadas-foto", "asesor", 90, function () {
        var top = F.topLlamadas;
        return {
          texto: "Con 10 días o más con llamadas, ¿qué asesor hizo más llamadas salientes en el periodo?",
          correctaTexto: top[0].nombre,
          distractores: [top[1].nombre, top[2].nombre, top[3].nombre],
          explicacion: top[0].nombre + " hizo " + top[0].txt + " llamadas en 16 días con llamadas, la mayor cifra entre los 13 asesores con 10 días o más.",
          grafico: { tipo: "barras", titulo: "Llamadas salientes por asesor (mayores, con ≥10 días con llamadas)", efecto: "resorte-barra", soloIntento2: true,
            filas: top.map(function (x) { return { etiqueta: x.nombre, valor: x.llamadas, texto: x.txt }; }) },
          fuente: F.etiqueta + " · por_asesor[].llamadas, mayor valor con guarda ≥10 días con llamadas"
        };
      });

      add("monto-recuperado-foto", "recuperacion", 85, function () {
        return {
          texto: "¿Cuánto dinero recuperó el equipo en el periodo (1–19 oct 2026)?",
          correctaTexto: F.montoRecuperadoTxt,
          distractores: [F.montoCanalTopTxt, F.montoCanal2Txt, F.montoPromesasTxt],
          explicacion: "El equipo recuperó " + F.montoRecuperadoTxt + ". Por canal: BNPL M1 " + F.montoCanalTopTxt + " · PL M1 " + F.montoCanal2Txt + " · BNPL M2 " + F.montoCanal3Txt + ". El monto prometido en promesas (PTP) fue " + F.montoPromesasTxt + ", que no es lo recuperado.",
          grafico: { tipo: "barras", titulo: "Monto recuperado por canal", efecto: "escalonado", soloIntento2: true,
            filas: [
              { etiqueta: "BNPL M1", valor: 4057139.54, texto: F.montoCanalTopTxt },
              { etiqueta: "PL M1", valor: 555603.32, texto: F.montoCanal2Txt },
              { etiqueta: "BNPL M2", valor: F.montoCanal3, texto: F.montoCanal3Txt },
              { etiqueta: "Total del equipo", valor: F.montoRecuperado, texto: F.montoRecuperadoTxt }
            ] },
          fuente: F.etiqueta + " · kpis.monto_recuperado"
        };
      });

      add("mision-cerca-meta-foto", "misiones", 80, function () {
        return {
          texto: "Con 10 días o más con llamadas, ¿cuántos asesores están «Cerca o en meta» (80 % o más de cumplimiento)?",
          correctaTexto: String(F.cercaMeta),
          distractores: [String(F.bajoSinGuarda), String(F.bajoGuarda), String(F.asesoresTotal)],
          explicacion: "De los 13 asesores con 10 días o más con llamadas, " + F.cercaMeta + " están «Cerca o en meta» (≥80 % de cumplimiento) y " + F.bajoGuarda + " «Bajo meta». Sin la guarda de 10 días, los «Bajo meta» serían " + F.bajoSinGuarda + " de " + F.equipoTotal + ".",
          grafico: { tipo: "barras", titulo: "Misión «Cerca o en meta» ≥80 % (solo asesores con ≥10 días con llamadas)", efecto: "meta-pulso", soloIntento2: true,
            filas: [
              { etiqueta: "Cerca o en meta", valor: F.cercaMeta, texto: String(F.cercaMeta) },
              { etiqueta: "Bajo meta", valor: F.bajoGuarda, texto: String(F.bajoGuarda), riesgo: true }
            ] },
          fuente: F.etiqueta + " · por_asesor[].cumplimiento_meta ≥80 % con guarda ≥10 días con llamadas"
        };
      });
    }

    /* --- PRIMARIAS (una por tipo, en orden de peso) --- */
    add("cumplimiento-equipo", "totales", 100, function () {
      if (t.cumplimientoEquipo == null || !a.length) return null;
      var sinGuarda = null;
      var conDatos = a.filter(function (x) { return x.llamadas > 0; });
      if (conDatos.length) sinGuarda = conDatos.reduce(function (s, x) { return s + (x.cumplimiento_meta || 0); }, 0) / conDatos.length;
      /* REGLA 80 % UNIFICADA (decisión #4, 2026-12-04; corte 80 % desde
         2026-12-07, semáforo 80 % decisión Jonathan) + DENOMINADOR
         2/13 (decisión #12, 2026-12-04): «Cerca o en meta» se cuenta
         SIEMPRE desde cumplimiento_meta ≥ REGLAS.metaCerca (80 %),
         en vivo y en foto, con la guarda ≥10 días, el mismo criterio
         de mision-cerca-meta (Q5). Antes Q1 contaba sin guarda: 17 de
         19 al 20 % viejo (los 2 por debajo son Asesor 09 0 % y
         Asesor 16 2,6 %, ambos sin guarda); con guarda y corte 80 %
         son 2 de 13, igual que Q5 y que la foto (2/13, decisión #13:
         la foto manda). Antes de la decisión #4 en vivo se contaba
         estado_meta del JSON (clasificado al 70 % por el publicador: 7).
         El resumen precomputado NO sirve aquí para el conteo sin guarda:
         resumen.sem.enMeta (2) es sin guarda al 80 %; resumen.misiones.
         llamadas.pasan (2) sí es con guarda y coincide con el 2
         del banco. En foto el estado_meta ni siquiera se conserva
         (solo 2/14 filas lo traen), así que contar estado_meta
         diría «1» en vez de 2. */
      var cerca = g.filter(function (x) { return (x.cumplimiento_meta || 0) >= REGLAS.metaCerca; }).length;
      return {
        texto: "¿Cuál es el % de cumplimiento de la meta de llamadas del equipo?",
        correctaTexto: fmtPct1(t.cumplimientoEquipo),
        distractores: completarDistractores(fmtPct1(t.cumplimientoEquipo),
          [sinGuarda != null ? fmtPct1(sinGuarda) : null, fmtPct1(t.efectividad != null ? t.efectividad : 0), fmtPct1(REGLAS.metaCerca)], fmtPct1),
        explicacion: "Media por asesor: " + fmtPct1(t.cumplimientoEquipo) + " (los " + a.length + " asesores de por_asesor, incluido uno sin llamadas). La meta es " + REGLAS.metaCerca + " % para estar «Cerca o en meta»; hoy hay " + cerca + " de " + g.length + " asesores en ese estado (con 10 días o más con llamadas).",
        grafico: { tipo: "anillo", titulo: "Cumplimiento de meta de llamadas del equipo", valor: Math.round(t.cumplimientoEquipo * 10) / 10, meta: REGLAS.metaCerca, metaTexto: "Meta: ≥" + REGLAS.metaCerca + " % «Cerca o en meta»", efecto: "anillo-progreso", soloIntento2: true,
          filas: [
            { etiqueta: "Cumplimiento del equipo", valor: Math.round(t.cumplimientoEquipo * 10) / 10, texto: fmtPct1(t.cumplimientoEquipo) },
            { etiqueta: "Meta «Cerca o en meta»", valor: REGLAS.metaCerca, texto: fmtPct1(REGLAS.metaCerca) },
            { etiqueta: "Asesores «Cerca o en meta»", valor: cerca, texto: String(cerca) + " de " + g.length }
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
        grafico: { tipo: "barras", titulo: "Llamadas salientes por asesor (mayores, con ≥10 días con llamadas)", efecto: "resorte-barra", soloIntento2: true,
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
      /* Umbral 80 % (REGLAS.metaCerca, semáforo 80 % decisión Jonathan
         2026-12-07): se calcula desde cumplimiento_meta, NO desde
         estado_meta del JSON (el publicador clasifica estado_meta al
         80 %: 2 «Cerca o en meta» sin guarda; al 80 % son 2/13 con la
         guarda). Con el JSON vivo 2026-12-02T00:54:18-06:00: cumplen 2,
         bajo 11 con guarda, 17 sin guarda (Asesor 16 2,6 % y Asesor 09
         0,0 % son los 2 más bajos). */
      var cumplen = g.filter(function (x) { return (x.cumplimiento_meta || 0) >= REGLAS.metaCerca; }).length;
      var bajoGuarda = g.length - cumplen;
      var bajoSinGuarda = a.filter(function (x) { return (x.cumplimiento_meta || 0) < REGLAS.metaCerca; }).length;
      return {
        texto: "Con 10 días o más con llamadas, ¿cuántos asesores están «Cerca o en meta» (" + REGLAS.metaCerca + " % o más de cumplimiento)?",
        correctaTexto: String(cumplen),
        distractores: completarDistractores(String(cumplen), [String(bajoSinGuarda), String(bajoGuarda), String(a.length)], function (v) { return fmtInt(v); }),
        explicacion: "De los " + g.length + " asesores con 10 días o más con llamadas, " + cumplen + " están «Cerca o en meta» (≥" + REGLAS.metaCerca + " % de cumplimiento) y " + bajoGuarda + " «Bajo meta». Sin la guarda de 10 días, los «Bajo meta» serían " + bajoSinGuarda + " de " + a.length + ".",
        grafico: { tipo: "barras", titulo: "Misión «Cerca o en meta» ≥" + REGLAS.metaCerca + " % (solo asesores con ≥10 días con llamadas)", efecto: "meta-pulso", soloIntento2: true,
          filas: [
            { etiqueta: "Cerca o en meta", valor: cumplen, texto: String(cumplen) },
            { etiqueta: "Bajo meta", valor: bajoGuarda, texto: String(bajoGuarda), riesgo: true }
          ] },
        fuente: "por_asesor[].cumplimiento_meta ≥" + REGLAS.metaCerca + " % con guarda ≥10 días con llamadas (tiktok.json; el examen no lee estado_meta, que el publicador clasifica al 80 %)"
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
        texto: "¿Qué % de las promesas registradas terminó en pago (efectividad de promesas del equipo)?",
        correctaTexto: fmtPct1(t.efectividad),
        distractores: completarDistractores(fmtPct1(t.efectividad),
          porCanal.slice(0, 2).map(function (c) { return fmtPct1(c.efectividad_promesas); }).concat([fmtPct1(t.conexion != null ? t.conexion : 0)]), fmtPct1),
        explicacion: "Efectividad = promesas que terminaron en pago / promesas registradas = " + fmtPct1(t.efectividad) + " (por conteo de promesas, no por monto: el monto recuperado del periodo no se divide entre el prometido). El equipo hizo " + fmtInt(t.promesas) + " promesas por " + fmtMXN(t.montoPromesas) + ". Por canal, la más alta es " + (porCanal[0] ? porCanal[0].canal + " (" + fmtPct1(porCanal[0].efectividad_promesas) + ")" : "—") + ".",
        grafico: { tipo: "barras", titulo: "Efectividad de promesas por canal (promesas cobradas / promesas)", efecto: "escalonado", soloIntento2: true,
          filas: porCanal.map(function (c) { return { etiqueta: c.canal, valor: c.efectividad_promesas, texto: fmtPct1(c.efectividad_promesas) }; }).concat([
            { etiqueta: "Equipo", valor: Math.round(t.efectividad * 10) / 10, texto: fmtPct1(t.efectividad) }
          ]) },
        fuente: "kpis.efectividad_promesas (tiktok.json): % de promesas que terminaron en pago, por conteo"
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

    /* REPARO B4 (v1.1.1): esta pregunta ya no sale en la ronda 2 — el
       hueco `periodo` lo gana serie-diaria-top (36 > 35) todos los días.
       Sigue en el pool (12→13) y saldría si la serie no se pudiera
       calcular (serie_diaria ausente o <4 días). Su respuesta (16 de 19
       días con llamadas) vive en la explicación de serie-diaria-top. */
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

    /* B4 — PREGUNTA DE SERIE (nueva): antes ninguna pregunta del pool era
       de serie y el efecto 'acumulado-periodo' nunca se disparaba (era
       una vista del contrato viejo). La serie_diaria del JSON trae 19
       días (16 con llamadas); la pregunta pide el día con más llamadas
       y su gráfico es la serie completa por día con efecto
       'acumulado-periodo'. El gráfico es tipo 'barras' para que la
       Portada lo pinte (graficoPregunta solo conoce anillo/barras); el
       tipo de pregunta es 'periodo' (dedup y nota de Operación).
       REPARO B4 (v1.1.1): peso 36, por encima de dias-con-llamadas (35):
       la serie gana el hueco `periodo` en la ronda 2 todos los días;
       con 15 perdía siempre y nunca salía en el examen real. */
    add("serie-diaria-top", "periodo", 36, function () {
      var serie = (ctx.datos.serie_diaria || []).filter(function (x) { return x && typeof x.llamadas === "number" && x.fecha; });
      if (serie.length < 4) return null;
      var orden = serie.slice().sort(function (x, y) { return (y.llamadas - x.llamadas) || String(x.fecha).localeCompare(String(y.fecha)); });
      var top = orden[0];
      var conLlamadas = serie.filter(function (x) { return x.llamadas > 0; }).length;
      var total = serie.reduce(function (s, x) { return s + x.llamadas; }, 0);
      return {
        texto: "¿Qué día del periodo tuvo más llamadas salientes?",
        correctaTexto: fmtDia(top.fecha),
        distractores: orden.slice(1, 4).map(function (x) { return fmtDia(x.fecha); }),
        correctas: empatadosEnExtremo(orden, function (x) { return x.llamadas; }, function (x) { return fmtDia(x.fecha); }),
        explicacion: "El " + fmtDia(top.fecha) + " hubo " + fmtInt(top.llamadas) + " llamadas salientes, el día más alto del periodo (" + conLlamadas + " de " + serie.length + " días con llamadas; el total de la serie es " + fmtInt(total) + ", igual que el KPI de llamadas).",
        grafico: { tipo: "barras", titulo: "Llamadas salientes por día (1–19 oct 2026)", efecto: "acumulado-periodo", soloIntento2: true,
          filas: serie.map(function (x) { return { etiqueta: fmtDia(x.fecha).replace(/ \d{4}$/, ""), valor: x.llamadas, texto: fmtInt(x.llamadas) }; }) },
        fuente: "serie_diaria[].llamadas, día con más llamadas (tiktok.json)"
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
        grafico: { tipo: "barras", titulo: "Meta diaria por asesor (semáforo de llamadas)", efecto: "meta-pulso", soloIntento2: true,
          filas: [
            { etiqueta: "Cumple (≥4.000/día)", valor: REGLAS.metaDiaria, texto: fmtInt(REGLAS.metaDiaria) },
            { etiqueta: "Cerca (≥2.000/día)", valor: REGLAS.semaforoCerca, texto: fmtInt(REGLAS.semaforoCerca) },
            { etiqueta: "Bajo (<2.000/día)", valor: 0, texto: "menos de 2.000" }
          ] },
        fuente: "Libro TIK TOK Comite v23 §1.4 (K_MLl_v / M_MetaDay): meta 4.000 llamadas/día"
      };
    });

    /* REPARO B4 (v1.1.1): peso 46 — gana el hueco `asesor` en la ronda 2
       todos los días (por encima de efectividad-promesas 45) y lleva
       resorte-barra al intento 2 con «Ver gráfico». Con 25 perdía el
       hueco contra meta-diaria (30) y resorte-barra solo salía en la
       ronda 1, en frío. Muy por debajo de asesor-top-llamadas (90):
       la ronda 1 no cambia. */
    add("asesor-top-efectividad", "asesor", 46, function () {
      if (g.length < 4) return null;
      var orden = g.slice().sort(function (x, y) { return (y.efectividad_promesas - x.efectividad_promesas) || porLlamadasDesc(x, y); });
      var top = orden.slice(0, 4);
      return {
        texto: "Con 10 días o más con llamadas, ¿qué asesora tiene la efectividad de promesas más alta?",
        correctaTexto: nombreAsesor(top[0]),
        distractores: [nombreAsesor(top[1]), nombreAsesor(top[2]), nombreAsesor(top[3])],
        correctas: empatadosEnExtremo(orden, function (x) { return x.efectividad_promesas; }, nombreAsesor),
        explicacion: nombreAsesor(top[0]) + " tiene " + fmtPct1(top[0].efectividad_promesas) + " de efectividad (promesas que terminaron en pago / promesas registradas), la más alta entre los " + g.length + " asesores con 10 días o más. Trabaja en " + (top[0].canales || []).join(" y ") + (top[0].canales && top[0].canales.length > 1 ? " (homónima: su identidad se resuelve por nombre + canal)." : "."),
        grafico: { tipo: "barras", titulo: "Efectividad de promesas por asesor (mayores, con ≥10 días con llamadas)", efecto: "resorte-barra", soloIntento2: true,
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
        grafico: { tipo: "barras", titulo: "% conexión por asesor (mayores, con ≥10 días con llamadas)", efecto: "resorte-barra", soloIntento2: true,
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

  /* ---------- selección: pesos + rotación del portador escalonado ----------
     REPARO B4 (v1.1.1). La ronda 2 tiene 5 huecos y 6 tipos en reserva;
     el tipo con menor peso efectivo queda fuera. Con los pesos fijos
     (contacto 50, asesor 46, promesas 45, canal 40, periodo-serie 36,
     glosario 30) el 6º sería siempre el canal o promesas y una de las
     dos preguntas moriría. La rotación alterna cuál queda fuera por la
     paridad del día del sello (día de actualizadoISO, leído del texto
     ISO para no depender de la zona horaria del runtime): día par se
     baja bnpl-m2 (40→25) y día impar efectividad-promesas (45→25).
     El peso bajado (25) sigue por encima de asesor-top-conexion (20)
     y por debajo de meta-diaria (30), así que el hueco `glosario`
     (meta-pulso) no se mueve. Sin sello válido no se rota (orden
     natural: día par). Determinista dado el JSON. */
  function diaDelSello(datos) {
    var s = datos && datos.actualizadoISO;
    if (typeof s !== "string") return null;
    var m = s.match(/^\d{4}-\d{2}-(\d{2})/);
    if (!m) return null;
    var d = parseInt(m[1], 10);
    return isNaN(d) ? null : d;
  }
  function pesoEfectivo(c, datos) {
    var dia = diaDelSello(datos);
    if (dia == null) return c.peso;
    if (dia % 2 === 0 && c.id === "bnpl-m2-casi-muerto") return 25;
    if (dia % 2 === 1 && c.id === "efectividad-promesas") return 25;
    return c.peso;
  }
  function porPesoEfectivo(datos) {
    return function (x, y) { return pesoEfectivo(y, datos) - pesoEfectivo(x, datos); };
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
    var pool = candidatas(ctx).sort(porPesoEfectivo(datos));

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
    candidatas(ctx).sort(porPesoEfectivo(datos)).forEach(function (c) {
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
    resolverIdentidad: resolverIdentidad,
    homonimos: homonimos,
    fmtInt: fmtInt,
    fmtMXN: fmtMXN,
    fmtPct1: fmtPct1,
    fmtFecha: fmtFecha,
    fmtDia: fmtDia
  };
});
