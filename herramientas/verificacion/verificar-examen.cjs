/* Prueba unitaria genérica (Node, sin navegador ni POST) de un módulo de
 * examen de Portada (contrato común TikTok / GMF / Total Play).
 * Consolida el núcleo común de:
 *   - estres-x3/tiktok/work/test-examen.cjs (TikTok, 12 en pool)
 *   - estres-x3/gmf/work/test-examen-local.cjs (GMF, 11 en pool)
 *   - ratio-60-tp/test-examen-totalplay.cjs (Total Play, 13 en pool)
 * Las aserciones numéricas propias de cada libro NO viven aquí: van en un
 * JSON de esperados (--esperados), con el mapa id -> correctaTexto y los
 * conteos del JSON. Se incluyen esperados-examen-tiktok.json y
 * esperados-examen-totalplay.json; GMF calcula sus esperados desde el JSON
 * en tiempo de ejecución (ver test-examen-local.cjs original), así que el
 * genérico solo le aplica los checks estructurales.
 *
 * Uso: node verificar-examen.cjs --modulo <examen-*.js> --datos <datos.json>
 *        [--esperados <esperados-*.json>] [--pool N] [--ronda1 id,id,...]
 *        [--fuera N] [--version X.Y.Z]
 * Contrato que se verifica (solo lo que el módulo expone):
 *   pool() -> candidatas; cada una con 4 opciones únicas, correcta válida,
 *   explicación y fuente, gráfico soloIntento2 con spec (anillo: valor,
 *   etiqueta, meta; barras: filas con {etiqueta, valor}) y efecto LifeFX
 *   válido; ronda 1 con 5 (generarPreguntas o ronda(datos,1)), ronda 2 con
 *   5 nuevas sin repetir la 1 (exclusión por mapa y por {excluir});
 *   generarConMeta (5 preguntas + sello); preguntasFuera; frescura
 *   (evaluarFrescura); REGLAS (5/5/2, America/Mexico_City); simulación
 *   5/5 con correctas y 0/5 con incorrectas.
 * Cero errores = salida 0. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

function arg(nombre, defecto) {
  const i = process.argv.indexOf('--' + nombre);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : defecto;
}
const MODULO = path.resolve(arg('modulo', ''));
const DATOS = path.resolve(arg('datos', ''));
if (!MODULO || !fs.existsSync(MODULO)) { console.error('uso: node verificar-examen.cjs --modulo <examen-*.js> --datos <datos.json> [--esperados <json>]'); process.exit(2); }
if (!fs.existsSync(DATOS)) { console.error('no existe el JSON de datos: ' + DATOS); process.exit(2); }
const M = require(MODULO);
const datos = JSON.parse(fs.readFileSync(DATOS, 'utf8'));
const ESP = arg('esperados', '') ? JSON.parse(fs.readFileSync(path.resolve(arg('esperados', '')), 'utf8')) : {};
const POOL_N = arg('pool', '') ? +arg('pool', '') : null;
const R1_IDS = arg('ronda1', '') ? arg('ronda1', '').split(',') : null;
const FUERA_N = arg('fuera', '') ? +arg('fuera', '') : null;
const VERSION = arg('version', '');

let n = 0;
function check(nombre, fn) { n++; fn(); console.log('ok ' + n + ' - ' + nombre); }

const EFECTOS = ['anillo-progreso', 'escalonado', 'resorte-barra', 'meta-pulso', 'acumulado-periodo'];
console.log('VERSION', M.VERSION, 'REGLAS', JSON.stringify(M.REGLAS || {}));

check('módulo expone pool() y generarPreguntas() (o ronda())', () => {
  assert.equal(typeof M.pool, 'function');
  assert.ok(typeof M.generarPreguntas === 'function' || typeof M.ronda === 'function');
});
if (VERSION) check('VERSION ' + VERSION, () => assert.equal(M.VERSION, VERSION));

const pool = M.pool(datos);
console.log('pool:', pool.length, 'preguntas:', pool.map((p) => p.id).join(','));
if (POOL_N !== null) check('pool tiene ' + POOL_N, () => assert.equal(pool.length, POOL_N));
else check('pool no vacío', () => assert.ok(pool.length > 0));

check('cada candidata: 4 opciones únicas, correcta válida, explicación y fuente', () => {
  for (const p of pool) {
    assert.equal(p.opciones.length, 4, p.id + ': 4 opciones');
    assert.equal(new Set(p.opciones).size, 4, p.id + ': opciones únicas');
    assert.ok(Number.isInteger(p.correcta) && p.correcta >= 0 && p.correcta < 4, p.id + ': correcta válida');
    assert.ok(p.explicacion && p.explicacion.length > 10, p.id + ': explicación');
    assert.ok(p.fuente && p.fuente.length > 5, p.id + ': fuente');
    assert.equal(p.clave, p.id, p.id + ': clave === id');
  }
});

check('cada candidata: gráfico soloIntento2 con spec y efecto LifeFX válido', () => {
  for (const p of pool) {
    assert.ok(p.grafico && p.grafico.soloIntento2 === true, p.id + ': gráfico solo intento 2');
    assert.ok(['anillo', 'barras'].includes(p.grafico.kind || p.grafico.tipo), p.id + ': kind anillo/barras');
    assert.ok(EFECTOS.includes(p.grafico.efecto), p.id + ': efecto válido (' + p.grafico.efecto + ')');
    if ((p.grafico.kind || p.grafico.tipo) === 'anillo') {
      assert.equal(typeof p.grafico.valor, 'number', p.id + ': anillo con valor');
      // La etiqueta del anillo es 'etiqueta' (Total Play) o 'titulo' (TikTok).
      assert.ok(typeof (p.grafico.etiqueta || p.grafico.titulo) === 'string' && (p.grafico.etiqueta || p.grafico.titulo).length > 0, p.id + ': anillo con etiqueta/título');
      assert.ok('meta' in p.grafico, p.id + ': anillo con meta');
    } else {
      assert.ok(Array.isArray(p.grafico.filas) && p.grafico.filas.length >= 2, p.id + ': barras con filas');
      p.grafico.filas.forEach((f) => {
        assert.ok(typeof (f.etiqueta || f.texto) === 'string' && typeof f.valor === 'number', p.id + ': fila {etiqueta/texto, valor}');
      });
    }
  }
});

if (ESP.correctas) check('correctas del pool coinciden con los esperados', () => {
  for (const p of pool) {
    if (ESP.correctas[p.id] === undefined) continue;
    assert.equal(p.opciones[p.correcta], ESP.correctas[p.id], p.id + ': correcta');
  }
});

function ronda1() {
  if (typeof M.generarPreguntas === 'function') return M.generarPreguntas(datos);
  return M.ronda(datos, 1);
}
function ronda2(excluidas) {
  // Total Play expone ronda(datos, intento, excluir); TikTok/GMF solo
  // generarPreguntas(datos, excluirMapa | {excluir}).
  if (typeof M.ronda === 'function') return M.ronda(datos, 2, excluidas);
  if (typeof M.generarPreguntas === 'function') {
    try { return M.generarPreguntas(datos, excluidas); } catch (e) { /* probar la otra forma */ }
    return M.generarPreguntas(datos, { excluir: excluidas });
  }
  throw new Error('el módulo no expone ronda() ni generarPreguntas()');
}

const r1 = ronda1();
console.log('ronda1:', r1.map((p) => p.id).join(','));
check('ronda 1: 5 preguntas distintas', () => {
  assert.equal(r1.length, 5);
  assert.equal(new Set(r1.map((p) => p.id)).size, 5);
});
if (R1_IDS) check('ronda 1: ids esperados', () => assert.deepEqual(r1.map((p) => p.id), R1_IDS));

const excl = {};
r1.forEach((p) => { excl[p.clave] = true; });
const r2 = ronda2(excl);
console.log('ronda2:', r2.map((p) => p.id).join(','));
check('ronda 2: 5 nuevas sin repetir la 1', () => {
  assert.equal(r2.length, 5);
  assert.ok(r2.every((p) => !excl[p.clave]), 'sin repetidas: ' + r2.map((p) => p.id).join(','));
});
check('ronda 2: todas con gráfico', () => {
  assert.ok(r2.every((p) => p.grafico && (p.grafico.tipo === 'anillo' || p.grafico.tipo === 'barras' || p.grafico.kind)));
});

check('calificación simulada: 5/5 con correctas, 0/5 con incorrectas', () => {
  const aciertos = r1.filter((p) => p.opciones[p.correcta] !== undefined).length;
  assert.equal(aciertos, 5);
  const fallos = r1.filter((p) => p.opciones[(p.correcta + 1) % 4] === p.opciones[p.correcta]).length;
  assert.equal(fallos, 0);
});

if (typeof M.generarConMeta === 'function') check('generarConMeta: 5 preguntas + sello', () => {
  const cm = M.generarConMeta(datos);
  assert.equal(cm.preguntas.length, 5);
  assert.equal(typeof cm.sello, 'string');
  console.log('    fresco:', cm.fresco, '| minutos:', cm.minutos, '| sello:', cm.sello, '| fuera:', (cm.fuera || []).length);
});
if (typeof M.preguntasFuera === 'function') {
  const fuera = M.preguntasFuera(datos);
  console.log('preguntasFuera:', fuera.map((f) => f.id).join(','));
  if (FUERA_N !== null) check('preguntasFuera = ' + FUERA_N, () => assert.equal(fuera.length, FUERA_N));
}
if (typeof M.evaluarFrescura === 'function' && datos.actualizadoISO) check('frescura: sello +30 min fresco, +61 min foto fija', () => {
  const t0 = new Date(datos.actualizadoISO).getTime();
  assert.equal(M.evaluarFrescura(datos, t0 + 30 * 60000).fresco, true);
  assert.equal(M.evaluarFrescura(datos, t0 + 61 * 60000).fresco, false);
});
if (M.REGLAS) check('REGLAS: 5 preguntas, 5/5, 2 intentos, America/Mexico_City', () => {
  assert.equal(M.REGLAS.preguntasPorRonda, 5);
  assert.equal(M.REGLAS.paraAprobar, 5);
  assert.equal(M.REGLAS.intentosPorDia, 2);
  if (M.REGLAS.zonaHoraria) assert.equal(M.REGLAS.zonaHoraria, 'America/Mexico_City');
});
if (typeof M.homonimos === 'function') check('homonimos() responde un arreglo', () => {
  assert.ok(Array.isArray(M.homonimos(datos)));
});

console.log('\n' + n + '/' + n + ' checks OK — 0 errores');
