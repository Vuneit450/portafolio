/* PERSONAJE_ECONOMIA — economía de la vista dedicada del personaje (piso 3D de Inter).
 *
 * Una sola moneda: 🪙 (respuesta 2 de Jonathan). NO hay wallet de Patitas aquí:
 * las Patitas ya existen en el piso vivo (piso.mascotas.inter.v1, 100 🐾/★, tope 750)
 * con su propia economía de mascotas, que queda FUERA de esta vista.
 *
 * Fuentes:
 * - precios.json (mismo directorio): generado por generar-precios.js desde el piso
 *   vivo sha1 0606cafc. Es la ÚNICA fuente de precios/rareza/grupos/slots.
 * - localStorage['piso.avatares.v1']: registro del avatar por login, extendido con
 *   `comprasCat` (lista de ids de catálogo comprados). `compras` sigue siendo la
 *   lista legacy (19 OBJETOS + `c:` desbloqueables) del vivo.
 * - localStorage['piso.monedas.vitalicio.v1']: libro vitalicio por login
 *   (ganado siempre − gastado siempre, respuesta 3 de Jonathan).
 *
 * POZO DEL EQUIPO (decisión de Jonathan 2026-12-05 21:41 — el regalo del
 * supervisor se fondea con los puntos del equipo, NO con la wallet del
 * supervisor, que es 0 por diseño):
 * - Fuente: cada asesor cede el 30 % de sus monedas del periodo al pozo de
 *   su campaña al registrarse el periodo (sembrar/registrarPeriodo con
 *   opts.campana); conserva el 70 % en su wallet vitalicio (para la tienda).
 * - Ganador del periodo: el asesor con más monedas del periodo en su
 *   campaña; empate → más atendidas; luego login alfabético (determinista).
 *   Al liquidarse el pozo, el ganador recibe un bono personal del 20 % del
 *   pozo acumulado (acreditado a su libro vitalicio) y el 80 % restante
 *   queda como fondo de regalos para todo el equipo.
 * - Pago del regalo: regalar() paga desde el fondo de la campaña del
 *   asesor. Si el fondo no alcanza → {ok:false, error:'fondos'} con el
 *   saldo del pozo y el faltante. El gasto ya NO se registra en el libro
 *   del supervisor (su wallet no se toca); la constancia sí queda en
 *   libro[supervisor].regalos (auditoría) y cada regalo en el libro del pozo.
 * - Liquidación: una vez por (tablero, campaña, periodo). La primera vez
 *   que se consulta el pozo con aportes (estadoPozo, llamado al abrir el
 *   modal de regalo o al pagar un regalo) se acredita el bono del ganador
 *   y el resto queda como fondo. Un aporte que llega DESPUÉS de liquidar
 *   va íntegro al fondo (el bono ya se pagó para ese periodo).
 * - Persistencia: localStorage['piso.pozo-equipo.v1'] (por tablero+campaña+
 *   periodo). LIMITACIÓN: sin servidor, cada navegador/supervisor ve su
 *   propio pozo (igual que hoy el libro vitalicio y `regalos[]`, que nunca
 *   suben al servidor). Un pozo compartido y auditable requeriría un worker
 *   nuevo (/api/piso/pozo) — fuera de este alcance. La vista siembra el
 *   pozo registrando a TODOS los asesores de la campaña al abrir el modal,
 *   así el pozo local refleja la campaña completa en ese navegador.
 * - Alcance: SOLO Inter (tablero 'inter-atc'). No hay pozo en GMF/TikTok/
 *   Total Play (sin vista de personaje ni economia.js).
 *
 * DIVERGENCIA CON EL VIVO (documentada en ECONOMIA.md §3): el vivo calcula el
 * saldo POR PERIODO (saldoDe = monedasDe − gastoPeriodo, comentario «D8 pendiente
 * de Jonathan»). Este módulo implementa el ámbito VITALICIO aprobado por Jonathan
 * y NO copia el cálculo por periodo.
 *
 * Lo que este módulo NO hace (lo hace la vista que lo consume):
 * - No evalúa requisitos: dependen de logros/misiones del vivo. La vista pasa
 *   opts.requisitoOk (booleano) u opts.verificarRequisito(login, id, req) → bool.
 *   Sin verificador y con requisito, la compra se rechaza (fail closed).
 * - No calcula ganancias: monedasDe depende de los datos vivos. La vista siembra
 *   el libro con sembrar() y lo acumula con registrarPeriodo() pasando el número.
 * - No muestra UI: la confirmación de una línea («Comprar X por 🪙 N? Te quedan M»)
 *   la hace la vista antes de llamar a comprar() con opts.confirmado.
 *
 * Uso en navegador:
 *   <script src="economia/economia.js"></script>
 *   <script>PERSONAJE_ECONOMIA.listo.then(() => { ... });</script>
 *   o: await PERSONAJE_ECONOMIA.cargar('ruta/a/precios.json')
 */
(function (global) {
  'use strict';

  var AVKEY = 'piso.avatares.v1';
  var LEDGER_KEY = 'piso.monedas.vitalicio.v1';
  var POZO_KEY = 'piso.pozo-equipo.v1';
  var POZO_TASA_CEDE = 0.30; // cada asesor cede el 30 % de sus monedas del periodo
  var POZO_TASA_BONO = 0.20; // el ganador del periodo recibe el 20 % del pozo
  var TABLERO = 'inter-atc'; // el pozo del equipo es SOLO Inter
  var ENDPOINT = 'https://biblioteca.jesusjonathan171.workers.dev/api/piso/avatares';
  var PRECIO_CAMP = 80; // desbloqueable de campaña, como en el vivo (PRECIO_CAMP)
  // Constantes del codec del vivo (piso-3d/index.html sha1 0606cafc, L2656 y L2746):
  var ROPA_N = 8, PIEL_N = 5, PELO_N = 5;
  var ACCS = ['ninguno', 'audif', 'gorra', 'lentes', 'capa', 'corona'];
  // CAMPOS del codec AV2 (vivo L2760): orden fijo de los 7 campos base.
  var CAMPOS = ['cuerpo', 'prenda', 'peinado', 'barba', 'lentes', 'sombrero', 'comp'];

  var PRECIOS = null;      // datos de precios.json (null hasta cargar/inyectar)
  var FUSION = null;       // orden fusionado: Object.keys(PRECIOS.objetos)
  var POR_SLOT = null;     // {slot: [ids...]} en orden fusionado
  var SLOTS_ORDEN = null;  // [slots...] en orden fusionado
  var _listoResolver = null;
  var listo = new Promise(function (res) { _listoResolver = res; });

  /* ---------------- utilidades ---------------- */
  function esArr(v) { return Object.prototype.toString.call(v) === '[object Array]'; }
  function clonar(o) { return JSON.parse(JSON.stringify(o)); }
  function ahoraISO() { try { return new Date().toISOString(); } catch (e) { return ''; } }
  function b36(n) { return Math.max(0, n).toString(36); }
  function p36(s) { var n = parseInt(s, 36); return isNaN(n) ? -1 : n; }

  /* Código de acceso de 6 caracteres (B1): hash FNV-1a byte-idéntico al de
     la vista (vista-personaje.html L816/L966). Es el ÚNICO código que el
     servidor acepta en el POST /api/piso/avatares (o la cabecera de
     supervisor); el código AV3 del avatar NO es un código de acceso. */
  function hash(str){var h=2166136261>>>0;for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h}
  function codigoAccesoDe(login) { return (hash('inter-atc|' + login) >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(-6); }

  function leerLS(clave) {
    try {
      var raw = global.localStorage && global.localStorage.getItem(clave);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
  }
  function escribirLS(clave, valor) {
    try {
      if (global.localStorage) global.localStorage.setItem(clave, JSON.stringify(valor));
      return true;
    } catch (e) { return false; }
  }

  /* ---------------- carga de precios.json ---------------- */
  function aplicarPrecios(datos) {
    if (!datos || !datos.objetos || !datos.legacy) return false;
    PRECIOS = datos;
    FUSION = Object.keys(datos.objetos);
    POR_SLOT = {};
    SLOTS_ORDEN = [];
    FUSION.forEach(function (id) {
      var slot = datos.objetos[id].slot;
      if (!POR_SLOT[slot]) { POR_SLOT[slot] = []; SLOTS_ORDEN.push(slot); }
      POR_SLOT[slot].push(id);
    });
    return true;
  }
  function rutaPrecios() {
    try {
      var doc = global.document;
      var s = doc && doc.currentScript && doc.currentScript.src;
      if (s) return s.replace(/[^/]*$/, '') + 'precios.json';
    } catch (e) { /* sin document: no hay auto-carga */ }
    return 'precios.json';
  }
  function cargar(url) {
    var u = url || rutaPrecios();
    if (typeof global.fetch !== 'function') { _listoResolver(null); return listo; }
    return global.fetch(u).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (datos) {
      aplicarPrecios(datos);
      _listoResolver(datos);
      return datos;
    }).catch(function () { _listoResolver(null); return null; });
  }
  // Auto-carga en navegador (silenciosa si falla: la vista puede llamar a cargar()).
  try {
    if (typeof global.document !== 'undefined' && typeof global.fetch === 'function') {
      cargar();
    } else { _listoResolver(null); }
  } catch (e) { _listoResolver(null); }

  /* ---------------- consultas de precio/rareza ---------------- */
  // Colisión conocida (ver ECONOMIA.md §5): los ids legacy 'reloj' y 'gorra'
  // existen TAMBIÉN como objetos de catálogo (base, gratis). El origen decide:
  // opts.origen 'catalogo' (por defecto) o 'legado'.
  function resolverOrigen(id, origen) {
    if (origen === 'legado') return 'legado';
    if (origen === 'catalogo') return 'catalogo';
    if (PRECIOS.objetos[id]) return 'catalogo';
    if (PRECIOS.legacy[id]) return 'legado';
    return null;
  }
  function precioDe(id, origen) {
    if (!PRECIOS) return null;
    if (typeof id === 'string' && id.indexOf('c:') === 0) return PRECIO_CAMP;
    var o = resolverOrigen(id, origen);
    if (o === 'catalogo') return PRECIOS.objetos[id].precio;
    if (o === 'legado') return PRECIOS.legacy[id].precio;
    return null;
  }
  function rarezaDe(id) {
    if (!PRECIOS) return null;
    if (PRECIOS.objetos[id]) return PRECIOS.objetos[id].rareza;
    if (PRECIOS.legacy[id]) return 'legado';
    return null;
  }
  function grupoDe(id) {
    if (!PRECIOS) return null;
    if (PRECIOS.objetos[id]) return PRECIOS.objetos[id].grupo;
    if (PRECIOS.legacy[id]) return 'legado';
    return null;
  }
  function slotDe(id) {
    if (!PRECIOS) return null;
    if (PRECIOS.objetos[id]) return PRECIOS.objetos[id].slot;
    return null; // los legacy no tienen slot: son ACCS base o decoración de escritorio
  }
  function esGratis(id, origen) {
    var p = precioDe(id, origen);
    return p === 0;
  }

  /* ---------------- registro de avatar ---------------- */
  function leerAvatar(login) {
    var m = leerLS(AVKEY);
    var av = m[login] || {};
    if (!esArr(av.compras)) av.compras = [];
    if (!esArr(av.comprasCat)) av.comprasCat = [];
    return av;
  }
  function guardarAvatar(login, av) {
    var m = leerLS(AVKEY);
    m[login] = av;
    return escribirLS(AVKEY, m);
  }
  function esTuyo(login, id, origen) {
    if (precioDe(id, origen) === 0) return true; // gratis = de todos
    var av = leerAvatar(login);
    if (typeof id === 'string' && id.indexOf('c:') === 0) return av.compras.indexOf(id) >= 0;
    var o = resolverOrigen(id, origen);
    if (o === 'catalogo') return av.comprasCat.indexOf(id) >= 0;
    if (o === 'legado') return av.compras.indexOf(id) >= 0;
    return false;
  }

  /* ---------------- libro vitalicio ---------------- */
  // Forma: { [login]: { version:1, ganado, gastado,
  //   periodos: { [periodo]: {ganado, gastado} },
  //   siembra: {periodo, monedasPeriodo, gastoPeriodo, gastadoTotal, fecha, supuesto},
  //   regalos: [{para, id, precio, fecha}], actualizado } }
  function leerLibro() { return leerLS(LEDGER_KEY); }
  function guardarLibro(libro) { return escribirLS(LEDGER_KEY, libro); }

  // Gasto total de lo que el asesor YA posee, valorado con precios.json.
  // compras[] legacy a su precio, `c:` a 80 🪙, comprasCat[] a su precio de catálogo.
  function gastadoDeAvatar(av) {
    var total = 0;
    (av.compras || []).forEach(function (id) {
      var p = precioDe(id, 'legado');
      if (p == null) p = precioDe(id, 'catalogo');
      total += (p == null ? 0 : p);
    });
    (av.comprasCat || []).forEach(function (id) {
      var p = precioDe(id, 'catalogo');
      total += (p == null ? 0 : p);
    });
    return total;
  }
  // Gasto del periodo en curso, con la misma regla del vivo (gastoPeriodo):
  // si hay comprasPer, solo ese periodo; si no, todas las compras cuentan en el mes en curso.
  function gastoPeriodoDeAvatar(av, periodo) {
    var cp = av.comprasPer;
    if (cp && typeof cp === 'object') {
      var lista = cp[periodo] || [];
      var t = 0;
      lista.forEach(function (id) {
        var p = precioDe(id, 'legado');
        if (p == null) p = precioDe(id, 'catalogo');
        t += (p == null ? 0 : p);
      });
      return t;
    }
    return gastadoDeAvatar(av);
  }

  function saldoVitalicio(login) {
    var libro = leerLibro();
    var e = libro[login];
    if (!e) return 0;
    return Math.max(0, (e.ganado || 0) - (e.gastado || 0));
  }
  function desgloseSaldo(login) {
    var libro = leerLibro();
    var e = libro[login];
    var av = leerAvatar(login);
    if (!e) {
      return { saldo: 0, ganado: 0, gastado: gastadoDeAvatar(av), periodos: {},
        siembra: null, tieneLibro: false, regalos: [] };
    }
    return { saldo: Math.max(0, (e.ganado || 0) - (e.gastado || 0)),
      ganado: e.ganado || 0, gastado: e.gastado || 0,
      periodos: clonar(e.periodos || {}), siembra: e.siembra || null,
      tieneLibro: true, regalos: (e.regalos || []).slice() };
  }

  // Siembra del libro (una sola vez por login). El vivo NO guarda historial de
  // ganancias por periodo: monedasDe se deriva en vivo de los datos del periodo
  // en curso y nada lo persiste por mes. Por eso el libro NO puede reconstruir
  // el excedente de meses pasados; se siembra así (ver ECONOMIA.md §3):
  //   gastado = todo lo que el asesor ya posee, valorado (siempre conocido)
  //   saldo inicial = saldo que el vivo muestra hoy = max(0, monedasPeriodo − gastoPeriodo)
  //   ganado = gastado + saldo inicial
  // Supuesto documentado: lo gastado en periodos anteriores se presume cubierto
  // por lo ganado en esos periodos (el vivo solo permitía comprar con saldo del
  // periodo en curso, así que cada compra pasada era asequible cuando se hizo).
  // opts (pozo del equipo): {campana, tablero, atendidas} — con campana, el
  // 30 % de monedasPeriodo se cede al pozo de esa campaña (ver cederAlPozo).
  function sembrar(login, periodo, monedasPeriodo, opts) {
    opts = opts || {};
    if (!PRECIOS) return { ok: false, error: 'sin_precios', mensaje: 'precios.json no cargado.' };
    if (periodo == null || monedasPeriodo == null || isNaN(+monedasPeriodo)) {
      return { ok: false, error: 'sin_datos', mensaje: 'sembrar necesita periodo y monedas del periodo en curso.' };
    }
    var libro = leerLibro();
    if (libro[login]) return { ok: false, error: 'ya_existe', mensaje: 'El libro vitalicio de ' + login + ' ya existe; no se re-siembra.' };
    var av = leerAvatar(login);
    var gastadoTotal = gastadoDeAvatar(av);
    var gastoPeriodo = gastoPeriodoDeAvatar(av, periodo);
    var saldoInicial = Math.max(0, (+monedasPeriodo) - gastoPeriodo);
    var ganado = gastadoTotal + saldoInicial;
    libro[login] = {
      version: 1,
      ganado: ganado,
      gastado: gastadoTotal,
      periodos: {},
      siembra: { periodo: periodo, monedasPeriodo: +monedasPeriodo, gastoPeriodo: gastoPeriodo,
        gastadoTotal: gastadoTotal, fecha: ahoraISO(),
        supuesto: 'Lo gastado en periodos anteriores se presume cubierto por lo ganado en esos periodos (el vivo solo permitía comprar con saldo del periodo). El excedente pasado no es recuperable: el libro parte del saldo vivo actual.' },
      regalos: [],
      actualizado: ahoraISO(),
    };
    libro[login].periodos[periodo] = { ganado: +monedasPeriodo, gastado: gastoPeriodo,
      campana: opts.campana || null, atendidas: opts.atendidas != null ? +opts.atendidas : null };
    var cedido = 0;
    if (opts.campana) {
      cedido = cederAlPozo(opts.tablero || TABLERO, opts.campana, periodo, login, +monedasPeriodo);
      if (cedido >= 0) libro[login].periodos[periodo].cedePozo = { campana: opts.campana, cedido: cedido, fecha: ahoraISO() };
    }
    guardarLibro(libro);
    return { ok: true, saldo: saldoInicial, ganado: ganado, gastado: gastadoTotal, periodo: periodo, cedidoPozo: cedido };
  }

  // Acumula las ganancias de un periodo nuevo. Idempotente: si el periodo ya
  // está registrado, no suma dos veces. Devuelve {ok, registrado:boolean}.
  // opts (pozo del equipo): {campana, tablero, atendidas} — con campana, el
  // 30 % del ganado del periodo se cede al pozo de esa campaña. Si el periodo
  // ya estaba registrado sin cede (libros sembrados antes del pozo), el cede
  // se aplica ahora, una sola vez (cedePozo marca el periodo como cedido).
  function registrarPeriodo(login, periodo, ganadoPeriodo, opts) {
    opts = opts || {};
    if (!PRECIOS) return { ok: false, error: 'sin_precios', mensaje: 'precios.json no cargado.' };
    var libro = leerLibro();
    var e = libro[login];
    if (!e) return { ok: false, error: 'sin_libro', mensaje: 'Sin libro vitalicio para ' + login + '; siembra primero con sembrar().' };
    if (periodo == null || ganadoPeriodo == null || isNaN(+ganadoPeriodo)) {
      return { ok: false, error: 'sin_datos', mensaje: 'registrarPeriodo necesita periodo y ganado del periodo.' };
    }
    e.periodos = e.periodos || {};
    if (e.periodos[periodo] && e.periodos[periodo].ganado != null) {
      var per = e.periodos[periodo];
      if (opts.campana && !per.campana) per.campana = opts.campana;
      if (opts.atendidas != null && per.atendidas == null) per.atendidas = +opts.atendidas;
      var cedidoYa = 0;
      if (opts.campana && !per.cedePozo) {
        cedidoYa = cederAlPozo(opts.tablero || TABLERO, opts.campana, periodo, login, +per.ganado);
        if (cedidoYa >= 0) per.cedePozo = { campana: opts.campana, cedido: cedidoYa, fecha: ahoraISO() };
      } else if (per.cedePozo) { cedidoYa = per.cedePozo.cedido; }
      e.actualizado = ahoraISO();
      guardarLibro(libro);
      return { ok: true, registrado: false, saldo: saldoVitalicio(login), cedidoPozo: cedidoYa };
    }
    e.periodos[periodo] = { ganado: +ganadoPeriodo, gastado: (e.periodos[periodo] || {}).gastado || 0,
      campana: opts.campana || null, atendidas: opts.atendidas != null ? +opts.atendidas : null };
    var cedido = 0;
    if (opts.campana) {
      cedido = cederAlPozo(opts.tablero || TABLERO, opts.campana, periodo, login, +ganadoPeriodo);
      if (cedido >= 0) e.periodos[periodo].cedePozo = { campana: opts.campana, cedido: cedido, fecha: ahoraISO() };
    }
    e.ganado = (e.ganado || 0) + (+ganadoPeriodo);
    e.actualizado = ahoraISO();
    guardarLibro(libro);
    return { ok: true, registrado: true, saldo: saldoVitalicio(login), cedidoPozo: cedido };
  }

  function registrarGasto(login, precio, periodo) {
    var libro = leerLibro();
    var e = libro[login];
    if (!e) return false;
    e.gastado = (e.gastado || 0) + precio;
    e.periodos = e.periodos || {};
    var per = periodo || (e.siembra && e.siembra.periodo) || 'sin-periodo';
    if (!e.periodos[per]) e.periodos[per] = { ganado: 0, gastado: 0 };
    e.periodos[per].gastado = (e.periodos[per].gastado || 0) + precio;
    e.actualizado = ahoraISO();
    guardarLibro(libro);
    return true;
  }

  /* ---------------- pozo del equipo ---------------- */
  // Forma: { [tablero|campana|periodo]: { version:1, tablero, campana, periodo,
  //   aportes: { [login]: cedido }, totalAportado, liquidado, ganador,
  //   bonoGanador, fondo, regalos: [{para, id, precio, fecha, por}],
  //   movimientos: [{tipo:'aporte'|'bono'|'regalo', login/para, monto, fecha}] } }
  // El fondo solo existe tras la liquidación: fondo = totalAportado − bono −
  // regalos pagados. Antes de liquidar, fondo es 0 (aún no se puede gastar).
  function llavePozo(tablero, campana, periodo) { return (tablero || TABLERO) + '|' + campana + '|' + periodo; }
  function leerPozos() { return leerLS(POZO_KEY); }
  function guardarPozos(pozos) { return escribirLS(POZO_KEY, pozos); }
  function resumenPozo(pz, tablero, campana, periodo) {
    if (!pz) return { tablero: tablero || TABLERO, campana: campana, periodo: periodo,
      totalAportado: 0, nAportantes: 0, liquidado: false, ganador: null,
      bonoGanador: 0, fondo: 0, regalos: [] };
    return { tablero: pz.tablero, campana: pz.campana, periodo: pz.periodo,
      totalAportado: pz.totalAportado || 0,
      nAportantes: Object.keys(pz.aportes || {}).length,
      liquidado: !!pz.liquidado, ganador: pz.ganador || null,
      bonoGanador: pz.bonoGanador || 0, fondo: pz.fondo || 0,
      regalos: (pz.regalos || []).slice() };
  }

  // Cede el 30 % de las monedas del periodo de un asesor al pozo de su
  // campaña. Idempotente por (login, periodo): si ya cedió, no vuelve a
  // ceder. Devuelve el monto cedido (0 si no hay nada que ceder, -1 si no
  // se pudo determinar la campaña). Un aporte que llega DESPUÉS de la
  // liquidación va íntegro al fondo (el bono del periodo ya se pagó).
  function cederAlPozo(tablero, campana, periodo, login, ganadoPeriodo) {
    if (!campana || periodo == null || ganadoPeriodo == null || isNaN(+ganadoPeriodo)) return -1;
    var pozos = leerPozos();
    var llave = llavePozo(tablero, campana, periodo);
    var pz = pozos[llave];
    if (!pz) {
      pz = { version: 1, tablero: tablero || TABLERO, campana: campana, periodo: periodo,
        aportes: {}, totalAportado: 0, liquidado: false, ganador: null,
        bonoGanador: 0, fondo: 0, regalos: [], movimientos: [] };
      pozos[llave] = pz;
    }
    if (pz.aportes[login] != null) return pz.aportes[login];
    var cedido = Math.floor((+ganadoPeriodo) * POZO_TASA_CEDE);
    pz.aportes[login] = cedido;
    pz.totalAportado += cedido;
    if (pz.liquidado) pz.fondo += cedido;
    pz.movimientos.push({ tipo: 'aporte', login: login, monto: cedido, fecha: ahoraISO() });
    guardarPozos(pozos);
    return cedido;
  }

  // Liquidación del pozo, una sola vez por (tablero, campaña, periodo).
  // Ganador: más monedas del periodo en la campaña (según el libro vitalicio
  // local); empate → más atendidas; luego login alfabético (determinista).
  // El ganador recibe el 20 % del pozo acumulado en su libro vitalicio y el
  // 80 % restante queda como fondo de regalos. Sin aportes o sin ganador en
  // el libro local, no liquida (error 'sin_aportes' / 'sin_ganador').
  function liquidarPozo(tablero, campana, periodo) {
    if (!campana || periodo == null) {
      return { ok: false, error: 'sin_datos', mensaje: 'liquidarPozo necesita campaña y periodo.' };
    }
    var pozos = leerPozos();
    var pz = pozos[llavePozo(tablero, campana, periodo)];
    if (!pz || (pz.totalAportado || 0) <= 0) {
      return { ok: false, error: 'sin_aportes',
        mensaje: 'El pozo de ' + campana + ' (' + periodo + ') aún no tiene aportes.',
        pozo: resumenPozo(pz, tablero, campana, periodo) };
    }
    if (pz.liquidado) {
      return { ok: true, liquidado: true, yaEstaba: true, pozo: resumenPozo(pz) };
    }
    var libro = leerLibro();
    var mejor = null;
    Object.keys(libro).forEach(function (login) {
      var e = libro[login];
      if (!e || !e.periodos) return;
      var per = e.periodos[periodo];
      if (!per || per.ganado == null || per.campana !== campana) return;
      var cand = { login: login, ganado: +per.ganado, atendidas: +(per.atendidas || 0) };
      if (!mejor) { mejor = cand; return; }
      if (cand.ganado > mejor.ganado) { mejor = cand; return; }
      if (cand.ganado === mejor.ganado) {
        if (cand.atendidas > mejor.atendidas) { mejor = cand; return; }
        if (cand.atendidas === mejor.atendidas && cand.login < mejor.login) mejor = cand;
      }
    });
    if (!mejor) {
      return { ok: false, error: 'sin_ganador',
        mensaje: 'No hay asesores de ' + campana + ' con monedas del periodo ' + periodo + ' en este navegador.',
        pozo: resumenPozo(pz) };
    }
    var bono = Math.floor(pz.totalAportado * POZO_TASA_BONO);
    var fondo = pz.totalAportado - bono;
    var g = libro[mejor.login];
    g.ganado = (g.ganado || 0) + bono;
    g.periodos[periodo].bonoPozo = bono;
    g.actualizado = ahoraISO();
    guardarLibro(libro);
    pz.liquidado = true;
    pz.ganador = mejor.login;
    pz.bonoGanador = bono;
    pz.fondo = fondo;
    pz.movimientos.push({ tipo: 'bono', login: mejor.login, monto: bono, fecha: ahoraISO(),
      nota: '20% del pozo de ' + campana + ' (' + periodo + ')' });
    guardarPozos(pozos);
    return { ok: true, liquidado: true, yaEstaba: false, pozo: resumenPozo(pz) };
  }

  // Consulta el pozo de una campaña y periodo. Si tiene aportes y aún no
  // está liquidado, liquida en este momento (primera consulta con aportes:
  // acredita el bono del ganador y deja el fondo listo). Devuelve
  // {ok, pozo:{...}} con el resumen del pozo (ver resumenPozo).
  function estadoPozo(tablero, campana, periodo) {
    if (!campana || periodo == null) {
      return { ok: false, error: 'sin_datos', mensaje: 'estadoPozo necesita campaña y periodo.' };
    }
    var pozos = leerPozos();
    var pz = pozos[llavePozo(tablero, campana, periodo)];
    if (pz && !pz.liquidado && (pz.totalAportado || 0) > 0) {
      var liq = liquidarPozo(tablero, campana, periodo);
      if (liq.ok) return { ok: true, pozo: liq.pozo };
      return { ok: true, pozo: resumenPozo(pz) };
    }
    return { ok: true, pozo: resumenPozo(pz, tablero, campana, periodo) };
  }

  /* ---------------- codec AV3 / AV2 ---------------- */
  // Orden fusionado e índices por slot, derivados de precios.json (el generador
  // emite las claves en orden de SLOTS del vivo, y dentro de cada slot en orden CAT).
  function indiceFusionado(id) { return FUSION ? FUSION.indexOf(id) : -1; }

  function codificarAV3(av) {
    if (!PRECIOS) return null;
    av = av || {};
    var base = [av.ropa || 0, av.ropa2 || 0, av.piel || 0, av.pelo || 0, av.estilo || 0,
      Math.max(0, ACCS.indexOf(av.acc || 'ninguno'))].map(function (n) { return b36(n); }).join('');
    var slots = SLOTS_ORDEN.map(function (k) {
      var i = av[k] ? POR_SLOT[k].indexOf(av[k]) : -1;
      return ('0' + b36(i + 1)).slice(-2);
    }).join('');
    var largo = 'AV3-' + base + slots;
    // El vivo recorta solo los pares '00' finales de las piezas (no de la base).
    var codigo = largo.slice(0, 10) + largo.slice(10).replace(/(00)+$/, '');
    codigo += codificarSufijo(av);
    return codigo;
  }
  // Sufijo: -<bitmask legacy en base36>[.<índices c: en base36>...][.<índices cat: 'x'+base36>...]
  // El tercer segmento usa el prefijo 'x' a propósito: el lector VIEJO (leerCompras)
  // trata cada token tras el punto como índice de desbloqueable y descarta lo que
  // no existe (cat[parseInt] indefinido); 'x…' siempre parsea ≥ 1188, fuera del
  // rango de los 38 desbloqueables, así que un código nuevo leído por el piso viejo
  // NO dibuja desbloqueables espurios. El lector nuevo distingue: token 'x…' = catálogo.
  function codificarSufijo(av) {
    var compras = av.compras || [];
    var m = 0;
    Object.keys(PRECIOS.legacy).forEach(function (id, i) {
      if (compras.indexOf(id) >= 0) m |= (1 << i);
    });
    var desbloq = PRECIOS.desbloqueables || [];
    var ci = compras.filter(function (id) { return id.indexOf('c:') === 0; })
      .map(function (id) { return desbloq.indexOf(id.slice(2)); })
      .filter(function (i) { return i >= 0; });
    var cat = (av.comprasCat || []).map(function (id) { return indiceFusionado(id); })
      .filter(function (i) { return i >= 0; })
      .map(function (i) { return 'x' + b36(i); });
    if (!m && !ci.length && !cat.length) return '';
    var sfx = '-' + b36(m);
    if (ci.length) sfx += '.' + ci.map(b36).join('.');
    if (cat.length) sfx += '.' + cat.join('.');
    return sfx;
  }

  function leerSufijo(sfx) {
    var compras = [], comprasCat = [];
    if (!sfx) return { compras: compras, comprasCat: comprasCat };
    var p = sfx.split('.');
    var m = p36(p[0]);
    if (m > 0) {
      Object.keys(PRECIOS.legacy).forEach(function (id, i) {
        if (m & (1 << i)) compras.push(id);
      });
    }
    var desbloq = PRECIOS.desbloqueables || [];
    p.slice(1).forEach(function (t) {
      if (t.charAt(0) === 'x') {
        var idx = p36(t.slice(1));
        if (idx >= 0 && idx < FUSION.length) {
          var id = FUSION[idx];
          if (comprasCat.indexOf(id) < 0) comprasCat.push(id);
        }
      } else {
        var q = desbloq[p36(t)];
        if (q) { var cid = 'c:' + q; if (compras.indexOf(cid) < 0) compras.push(cid); }
      }
    });
    return { compras: compras, comprasCat: comprasCat };
  }

  function decodificarAV3(codigo) {
    if (!PRECIOS) return null;
    codigo = (codigo || '').trim();
    var sx = /^(AV3-[0-9a-z]{6,})-([0-9a-z.]+)$/i.exec(codigo);
    var cuerpo, sfx = null;
    if (sx) { cuerpo = sx[1]; sfx = sx[2]; }
    else {
      var m3 = /^AV3-([0-9a-z]{6})([0-9a-z]*)$/i.exec(codigo);
      if (!m3) return null;
      cuerpo = 'AV3-' + m3[1] + m3[2];
    }
    var resto = cuerpo.slice(4); // tras 'AV3-'
    var base36 = resto.slice(0, 6);
    var piezas = resto.slice(6);
    if (piezas.length % 2 !== 0) return null;
    if (piezas.length < SLOTS_ORDEN.length * 2) {
      piezas = piezas + new Array(SLOTS_ORDEN.length * 2 - piezas.length + 1).join('0');
    }
    if (piezas.length !== SLOTS_ORDEN.length * 2) return null;
    var v = base36.split('').map(function (x) { return p36(x); });
    if (v[0] >= ROPA_N || v[1] >= ROPA_N || v[2] >= PIEL_N || v[3] >= PELO_N || v[4] > 3 || v[5] >= ACCS.length) return null;
    var av = { ropa: v[0], ropa2: v[1], piel: v[2], pelo: v[3], estilo: v[4], acc: ACCS[v[5]] };
    var ok = true;
    SLOTS_ORDEN.forEach(function (k, i) {
      var n = p36(piezas.substr(i * 2, 2));
      if (n > POR_SLOT[k].length) ok = false;
      av[k] = n ? POR_SLOT[k][n - 1] : '';
    });
    if (!ok) return null;
    var partes = leerSufijo(sfx);
    av.compras = partes.compras;
    av.comprasCat = partes.comprasCat;
    return av;
  }

  // Lector legacy AV2- (13 chars base36: 6 base + 7 CAMPOS) y AV- (5 chars, v1).
  // La vista NO emite AV2 (respuesta 6 de Jonathan: se mantiene la lectura).
  function leerAV2(codigo) {
    if (!PRECIOS) return null;
    codigo = (codigo || '').trim();
    var m2 = /^AV2-([0-9a-z]{13})$/i.exec(codigo);
    if (m2) {
      var v = m2[1].split('').map(function (x) { return p36(x); });
      if (v[0] >= ROPA_N || v[1] >= ROPA_N || v[2] >= PIEL_N || v[3] >= PELO_N || v[4] > 3 || v[5] >= ACCS.length) return null;
      var av = { ropa: v[0], ropa2: v[1], piel: v[2], pelo: v[3], estilo: v[4], acc: ACCS[v[5]], compras: [], comprasCat: [] };
      var ok = true;
      CAMPOS.forEach(function (f, i) {
        var n = v[6 + i];
        var lista = POR_SLOT[f] || [];
        if (n > lista.length) ok = false;
        av[f] = n ? lista[n - 1] : '';
      });
      return ok ? av : null;
    }
    var m1 = /^AV-([0-9a-z])([0-9a-z])([0-9a-z])([0-9a-z])([0-9a-z])$/i.exec(codigo);
    if (!m1) return null;
    var w = m1.slice(1).map(function (x) { return p36(x); });
    if (w[0] >= ROPA_N || w[1] >= PIEL_N || w[2] >= PELO_N || w[3] > 3 || w[4] >= ACCS.length) return null;
    return { ropa: w[0], ropa2: 0, piel: w[1], pelo: w[2], estilo: w[3], acc: ACCS[w[4]], compras: [], comprasCat: [] };
  }

  /* ---------------- compra y regalo ---------------- */
  var EN_CURSO = {}; // llave login|id -> true mientras la compra está en vuelo (anti doble clic)
  function llaveEnCurso(login, id) { return login + '|' + id; }

  function resolverRequisito(opts, login, id, req) {
    if (typeof opts.verificarRequisito === 'function') {
      try {
        var r = opts.verificarRequisito(login, id, req);
        return (r && typeof r.then === 'function') ? r : Promise.resolve(!!r);
      } catch (e) { return Promise.resolve(false); }
    }
    if (typeof opts.requisitoOk === 'boolean') return Promise.resolve(opts.requisitoOk);
    return Promise.resolve(false); // sin verificador y con requisito: no se vende
  }

  function publicarAvatar(login, av, codigo) {
    return global.fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login: login, codigo: codigo, avatar: av }),
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return true;
    });
  }

  /* ---------------- fusión con el servidor (B2) ---------------- */
  // El POST reemplaza el registro entero en el servidor: antes de publicar
  // se lee el registro y se fusiona, para no borrar compras previas hechas
  // desde otro navegador (p. ej. la taza de mlal).
  function unionListas(a, b) {
    var out = [];
    (a || []).forEach(function (id) { if (out.indexOf(id) < 0) out.push(id); });
    (b || []).forEach(function (id) { if (out.indexOf(id) < 0) out.push(id); });
    return out;
  }
  // Fusiona el avatar local (nuevo) con el del servidor. Reglas:
  // - compras / comprasCat: unión servidor ∪ local.
  // - cada slot de catálogo: el valor local manda SOLO si el ítem es poseído
  //   tras la unión o gratis (precio 0); si no, el valor del servidor (o '').
  //   Un slot local vacío no borra lo del servidor: para quitar un ítem hay
  //   que guardarlo con Guardar, que escribe directo al servidor.
  // - acc: 'auto' se deja tal cual; un id legacy no poseído tras la unión
  //   vuelve al valor del servidor (o 'ninguno').
  // - el resto de campos (ropa, piel, pelo, estilo...) manda el local.
  function fusionarAvatares(avLocal, avServidor) {
    if (!PRECIOS) return clonar(avLocal);
    if (!avServidor) return clonar(avLocal);
    var fusionado = clonar(avLocal);
    var compras = unionListas(avServidor.compras, avLocal.compras);
    var comprasCat = unionListas(avServidor.comprasCat, avLocal.comprasCat);
    fusionado.compras = compras;
    fusionado.comprasCat = comprasCat;
    (SLOTS_ORDEN || []).forEach(function (slot) {
      var local = avLocal[slot];
      // Chequeo directo (no esGratis()): precioDe() con origen explícito
      // lanza si el id no existe en el catálogo; aquí un id ajeno no es gratis.
      var gratis = !!(PRECIOS.objetos[local] && PRECIOS.objetos[local].precio === 0);
      var poseido = compras.indexOf(local) >= 0 || comprasCat.indexOf(local) >= 0;
      if (local && (poseido || gratis)) fusionado[slot] = local;
      else fusionado[slot] = avServidor[slot] || '';
    });
    var accLocal = avLocal.acc;
    if (accLocal === 'auto') {
      fusionado.acc = 'auto';
    } else if (accLocal == null || accLocal === '') {
      fusionado.acc = avServidor.acc || 'ninguno';
    } else if (PRECIOS.legacy[accLocal] && compras.indexOf(accLocal) < 0) {
      fusionado.acc = avServidor.acc || 'ninguno';
    } else {
      fusionado.acc = accLocal;
    }
    return fusionado;
  }
  // GET al endpoint (cache no-store). Si falla o no hay registro, devuelve
  // el avatar local: el POST fallará igual sin red y no se cobra nada
  // (fail closed, como hoy). Nunca rechaza.
  function fusionarConServidor(login, avLocal) {
    if (typeof global.fetch !== 'function') return Promise.resolve(clonar(avLocal));
    var p;
    try {
      p = global.fetch(ENDPOINT, { cache: 'no-store' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (j) {
        var srv = j && j.avatares && j.avatares[login];
        return fusionarAvatares(avLocal, srv || null);
      });
    } catch (e) {
      return Promise.resolve(clonar(avLocal));
    }
    return p.catch(function () { return clonar(avLocal); });
  }

  // comprar(login, id, opts)
  // opts: {simulado:boolean, confirmado:boolean, origen:'catalogo'|'legado',
  //   requisitoOk:boolean, verificarRequisito:fn, periodo:string, monedasPeriodo:number}
  // Devuelve {ok:true, precio, saldo, codigo} o
  // {ok:false, error:'ya_lo_tiene'|'requisito'|'fondos'|'noexiste'|'no_en_vista'|
  //   'sin_precios'|'sin_libro'|'servidor'|'en_curso', faltante, mensaje, ...}
  function comprar(login, id, opts) {
    opts = opts || {};
    if (!PRECIOS) return Promise.resolve({ ok: false, error: 'sin_precios', mensaje: 'precios.json no cargado.' });
    if (typeof id === 'string' && id.indexOf('c:') === 0) {
      return Promise.resolve({ ok: false, error: 'no_en_vista', mensaje: 'Los desbloqueables de campaña no se venden en la vista de personaje.' });
    }
    var origen = resolverOrigen(id, opts.origen);
    if (!origen) return Promise.resolve({ ok: false, error: 'noexiste', mensaje: 'No existe el objeto "' + id + '".' });
    var esLegacy = (origen === 'legado');
    var clave = llaveEnCurso(login, id);
    if (EN_CURSO[clave]) return Promise.resolve({ ok: false, error: 'en_curso', mensaje: 'Compra en curso; espera a que se confirme.' });
    EN_CURSO[clave] = true;

    var precio = precioDe(id, origen);
    var req = esLegacy ? PRECIOS.legacy[id].req : null;
    var pasoReq = req ? resolverRequisito(opts, login, id, req) : Promise.resolve(true);
    return pasoReq.then(function (reqOk) {
      if (!reqOk) {
        return { ok: false, error: 'requisito', req: req, mensaje: 'Te falta el requisito: ' + req + '.' };
      }
      // Si la vista pasa el periodo y sus monedas, el libro se siembra o se
      // acumula antes de vender (idempotente). Sin libro y sin esos datos, el
      // saldo es 0 y la compra se rechaza por fondos (fail closed: no se inventa dinero).
      // Con opts.campana, sembrar/registrarPeriodo ceden el 30 % al pozo del equipo.
      if (opts.periodo && opts.monedasPeriodo != null) {
        var libro = leerLibro();
        var oPozo = { campana: opts.campana, tablero: opts.tablero, atendidas: opts.atendidas };
        if (!libro[login]) sembrar(login, opts.periodo, opts.monedasPeriodo, oPozo);
        else registrarPeriodo(login, opts.periodo, opts.monedasPeriodo, oPozo);
      }
      var av = leerAvatar(login);
      var lista = esLegacy ? av.compras : av.comprasCat;
      if (lista.indexOf(id) >= 0) {
        return { ok: false, error: 'ya_lo_tiene', faltante: 0, mensaje: 'Ya lo tienes ✓.' };
      }
      var saldo = saldoVitalicio(login);
      if (saldo < precio) {
        return { ok: false, error: 'fondos', faltante: precio - saldo,
          mensaje: 'Te faltan ' + (precio - saldo) + ' 🪙 para comprarlo.' };
      }
      var nuevoAv = clonar(av);
      if (esLegacy) nuevoAv.compras = nuevoAv.compras.filter(function (v) { return v !== id; }).concat([id]);
      else nuevoAv.comprasCat = nuevoAv.comprasCat.filter(function (v) { return v !== id; }).concat([id]);
      var codigo = codificarAV3(nuevoAv);
      // B1: el POST lleva el código de acceso de 6 caracteres, NO el AV3
      // (el `codigo` devuelto sigue siendo el AV3, como antes: la vista
      // no lo usa, pero no se cambia el contrato).
      // B2: antes del POST se fusiona con el registro del servidor y en
      // local se guarda el avatar FUSIONADO, no el local solo.
      var avatarAEnviar = nuevoAv;
      var confirmar = opts.simulado ? Promise.resolve(true) : fusionarConServidor(login, nuevoAv).then(function (fusionado) {
        avatarAEnviar = fusionado;
        return publicarAvatar(login, fusionado, codigoAccesoDe(login));
      });
      return confirmar.then(function () {
        guardarAvatar(login, avatarAEnviar);
        registrarGasto(login, precio, opts.periodo);
        return { ok: true, precio: precio, saldo: saldoVitalicio(login), codigo: codigo };
      }, function () {
        // El servidor no confirmó: NO se cobra nada en local (corrige B8).
        return { ok: false, error: 'servidor', mensaje: 'No se pudo confirmar la compra con el servidor; no se cobró nada. Inténtalo de nuevo.' };
      });
    }).then(function (r) { delete EN_CURSO[clave]; return r; },
      function (e) { delete EN_CURSO[clave]; throw e; });
  }

  // regalar(supervisorLogin, asesorLogin, id, opts)
  // POZO DEL EQUIPO (decisión de Jonathan 2026-12-05 21:41): el regalo se
  // paga del FONDO DE REGALOS del pozo de la campaña del asesor (el 80 %
  // del pozo del periodo tras el bono del 20 % al ganador), NO de la wallet
  // del supervisor (que es 0 por diseño y ya no se toca: ni se siembra su
  // gasto ni se descuenta nada de su libro). El requisito se verifica
  // contra el asesor (es quien lo va a vestir). El gasto se registra en el
  // libro del pozo (regalos + movimientos) y la constancia queda en
  // `libro[supervisor].regalos` (auditoría); el libro del asesor NO se toca:
  // el asesor no gastó nada.
  // opts: {origen, verificarRequisito, periodo, monedasPeriodo (del
  //   supervisor, para su propio cede), campanaSupervisor, atendidasSupervisor,
  //   campana (del asesor — obligatoria para pagar del pozo), tablero,
  //   monedasPeriodoAsesor, atendidasAsesor}
  // Devuelve {ok:true, precio, fondoRestante, pozo, saldoSupervisor,
  //   saldoAsesor, codigo} o {ok:false, error:'fondos'|'sin_campana'|...,
  //   faltante, pozo, mensaje}.
  function regalar(supervisorLogin, asesorLogin, id, opts) {
    opts = opts || {};
    if (!PRECIOS) return Promise.resolve({ ok: false, error: 'sin_precios', mensaje: 'precios.json no cargado.' });
    if (typeof id === 'string' && id.indexOf('c:') === 0) {
      return Promise.resolve({ ok: false, error: 'no_en_vista', mensaje: 'Los desbloqueables de campaña no se regalan desde la vista de personaje.' });
    }
    var origen = resolverOrigen(id, opts.origen);
    if (!origen) return Promise.resolve({ ok: false, error: 'noexiste', mensaje: 'No existe el objeto "' + id + '".' });
    var esLegacy = (origen === 'legado');
    var clave = llaveEnCurso('regalo:' + supervisorLogin + '>' + asesorLogin, id);
    if (EN_CURSO[clave]) return Promise.resolve({ ok: false, error: 'en_curso', mensaje: 'Regalo en curso; espera a que se confirme.' });
    EN_CURSO[clave] = true;

    var precio = precioDe(id, origen);
    var req = esLegacy ? PRECIOS.legacy[id].req : null;
    var pasoReq = req ? resolverRequisito(opts, asesorLogin, id, req) : Promise.resolve(true);
    return pasoReq.then(function (reqOk) {
      if (!reqOk) {
        return { ok: false, error: 'requisito', req: req, mensaje: 'Al asesor le falta el requisito: ' + req + '.' };
      }
      var avAsesor = leerAvatar(asesorLogin);
      var lista = esLegacy ? avAsesor.compras : avAsesor.comprasCat;
      if (lista.indexOf(id) >= 0) {
        return { ok: false, error: 'ya_lo_tiene', faltante: 0, mensaje: 'El asesor ya lo tiene ✓.' };
      }
      // El supervisor también cede su 30 % al pozo de SU campaña (si está
      // en los datos vivos); su wallet no se usa para pagar el regalo.
      if (opts.periodo && opts.monedasPeriodo != null) {
        var libroSup = leerLibro();
        var oSup = { campana: opts.campanaSupervisor, tablero: opts.tablero, atendidas: opts.atendidasSupervisor };
        if (!libroSup[supervisorLogin]) sembrar(supervisorLogin, opts.periodo, opts.monedasPeriodo, oSup);
        else registrarPeriodo(supervisorLogin, opts.periodo, opts.monedasPeriodo, oSup);
      }
      // El asesor cede su 30 % al pozo de SU campaña (si aún no lo hizo).
      if (opts.periodo && opts.monedasPeriodoAsesor != null) {
        var libroAs = leerLibro();
        var oAs = { campana: opts.campana, tablero: opts.tablero, atendidas: opts.atendidasAsesor };
        if (!libroAs[asesorLogin]) sembrar(asesorLogin, opts.periodo, opts.monedasPeriodoAsesor, oAs);
        else registrarPeriodo(asesorLogin, opts.periodo, opts.monedasPeriodoAsesor, oAs);
      }
      // Campaña del asesor: la que pasa la vista, o la registrada en su libro.
      var campana = opts.campana || null;
      if (!campana) {
        var libroA2 = leerLibro();
        var eA2 = libroA2[asesorLogin];
        if (eA2 && eA2.periodos && eA2.periodos[opts.periodo]) campana = eA2.periodos[opts.periodo].campana || null;
      }
      if (!campana) {
        return { ok: false, error: 'sin_campana',
          mensaje: 'No se pudo determinar la campaña de ' + asesorLogin + ' para pagar del Pozo del Equipo.' };
      }
      // Liquidación (si es la primera consulta con aportes) y fondo.
      var est = estadoPozo(opts.tablero || TABLERO, campana, opts.periodo);
      var pozo = est.pozo;
      if (!pozo.liquidado) {
        return { ok: false, error: 'sin_fondo', pozo: pozo,
          mensaje: 'El Pozo del Equipo de ' + campana + ' (' + (opts.periodo || 'periodo') + ') aún no tiene fondo para regalos (sin aportes o sin liquidar).' };
      }
      if (pozo.fondo < precio) {
        return { ok: false, error: 'fondos', faltante: precio - pozo.fondo, pozo: pozo,
          mensaje: 'El Pozo del Equipo de ' + campana + ' tiene 🪙 ' + pozo.fondo + '; te faltan ' + (precio - pozo.fondo) + ' 🪙 para regalarlo.' };
      }
      var nuevoAv = clonar(avAsesor);
      if (esLegacy) nuevoAv.compras = nuevoAv.compras.filter(function (v) { return v !== id; }).concat([id]);
      else nuevoAv.comprasCat = nuevoAv.comprasCat.filter(function (v) { return v !== id; }).concat([id]);
      var codigo = codificarAV3(nuevoAv);
      // B1: el POST lleva el código de acceso del ASESOR (dueño del
      // registro), NO el AV3. B2: fusión con el registro del asesor y en
      // local se guarda el avatar FUSIONADO.
      var avatarAEnviar = nuevoAv;
      var confirmar = opts.simulado ? Promise.resolve(true) : fusionarConServidor(asesorLogin, nuevoAv).then(function (fusionado) {
        avatarAEnviar = fusionado;
        return publicarAvatar(asesorLogin, fusionado, codigoAccesoDe(asesorLogin));
      });
      return confirmar.then(function () {
        guardarAvatar(asesorLogin, avatarAEnviar);
        // Pago desde el fondo del pozo (la wallet del supervisor NO se toca).
        var pozos = leerPozos();
        var pz = pozos[llavePozo(opts.tablero || TABLERO, campana, opts.periodo)];
        pz.fondo -= precio;
        pz.regalos.push({ para: asesorLogin, id: id, precio: precio, fecha: ahoraISO(), por: supervisorLogin });
        pz.movimientos.push({ tipo: 'regalo', para: asesorLogin, id: id, monto: precio, fecha: ahoraISO(), por: supervisorLogin });
        guardarPozos(pozos);
        // Constancia en el libro del supervisor (auditoría; sin gasto).
        var libro = leerLibro();
        var e = libro[supervisorLogin];
        if (e) {
          e.regalos = e.regalos || [];
          e.regalos.push({ para: asesorLogin, id: id, precio: precio, fecha: ahoraISO(), pozo: campana });
          guardarLibro(libro);
        }
        return { ok: true, precio: precio, fondoRestante: pz.fondo, pozo: resumenPozo(pz),
          saldoSupervisor: saldoVitalicio(supervisorLogin),
          saldoAsesor: saldoVitalicio(asesorLogin), codigo: codigo };
      }, function () {
        return { ok: false, error: 'servidor', mensaje: 'No se pudo confirmar el regalo con el servidor; no se cobró nada. Inténtalo de nuevo.' };
      });
    }).then(function (r) { delete EN_CURSO[clave]; return r; },
      function (e) { delete EN_CURSO[clave]; throw e; });
  }

  /* ---------------- API pública ---------------- */
  global.PERSONAJE_ECONOMIA = {
    listo: listo,
    cargar: cargar,
    inyectar: function (datos) {
      var ok = aplicarPrecios(datos);
      if (ok) { try { _listoResolver(datos); } catch (e) { /* ya resuelto */ } }
      return ok;
    },
    precioDe: precioDe,
    rarezaDe: rarezaDe,
    grupoDe: grupoDe,
    slotDe: slotDe,
    esGratis: esGratis,
    esTuyo: esTuyo,
    saldoVitalicio: saldoVitalicio,
    desgloseSaldo: desgloseSaldo,
    sembrar: sembrar,
    registrarPeriodo: registrarPeriodo,
    estadoPozo: estadoPozo,
    liquidarPozo: liquidarPozo,
    comprar: comprar,
    regalar: regalar,
    codigoAccesoDe: codigoAccesoDe,
    fusionarAvatares: fusionarAvatares,
    codificarAV3: codificarAV3,
    decodificarAV3: decodificarAV3,
    leerAV2: leerAV2,
    // Constantes útiles para la vista (no son parte del contrato, son lectura):
    AVKEY: AVKEY,
    LEDGER_KEY: LEDGER_KEY,
    POZO_KEY: POZO_KEY,
    POZO_TASA_CEDE: POZO_TASA_CEDE,
    POZO_TASA_BONO: POZO_TASA_BONO,
    TABLERO: TABLERO,
    ENDPOINT: ENDPOINT,
  };
  // `precios` como propiedad viva (el contrato la lista): se actualiza al cargar.
  Object.defineProperty(global.PERSONAJE_ECONOMIA, 'precios', {
    get: function () { return PRECIOS; }, enumerable: true, configurable: true,
  });
})(typeof window !== 'undefined' ? window : globalThis);
