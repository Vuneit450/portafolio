// Verificación independiente (Node) del módulo de examen (perfil: TikTok).
// Solo verificación: sin navegador, sin POST, sin intentos.
// Uso: node verificar-modulo.cjs
// Env: VERIF_MODULO (ruta al examen-*.js), VERIF_DATOS (JSON vivo), VERIF_VERSION.
// Insumos documentados (59/59): módulo 1.3.3
//   ~/workspace/arreglos-tiktok/stage/portafolio/examen-tiktok/examen-tiktok.js
// y fixture ANONIMIZADO del sello 2026-12-02T00:54:18-06:00
//   ~/workspace/arreglos-tiktok/verificacion2/tiktok-vivo-anonimizado.json
// (mismos números que tiktok-vivo.json; identidades mapeadas a «Asesor NN» /
// «asesor-NN» por join 1:1 de métricas contra el vivo actual; el top de
// efectividad es «Asesor 01» (ex-14) bajo la numeración NUEVA, publicada el
// 9 dic 2026 — re-derivado contra el JSON vivo fresco (sello 2026-12-09T08:41:32-06:00):
// 79,0 %, 154 promesas, canales BNPL M1 + PL M1. Sin PII real en este archivo ni en el fixture.
// Corrida canónica:
//   VERIF_MODULO=$HOME/workspace/arreglos-tiktok/stage/portafolio/examen-tiktok/examen-tiktok.js \
//   VERIF_DATOS=$HOME/workspace/arreglos-tiktok/verificacion2/tiktok-vivo-anonimizado.json \
//   node verificar-modulo.cjs   # -> MODULO2: 59 PASS, 0 FAIL
const fs = require('fs');
const MODULO = process.env.VERIF_MODULO || path.resolve('examen-tiktok.js');
const M = require(MODULO);
const datos = JSON.parse(fs.readFileSync(process.env.VERIF_DATOS || path.resolve('tiktok-vivo.json'), 'utf8'));
let pass = 0, fail = 0;
function check(n, c, extra) {
  if (c) { pass++; console.log('PASS', n); }
  else { fail++; console.log('FAIL', n, extra !== undefined ? ':: ' + String(extra).slice(0, 500) : ''); }
}
// --- pool ---
const pool = M.pool(datos);
check('pool 13', pool.length === 13, 'pool=' + pool.length);
const ef = {};
pool.forEach(p => { ef[p.grafico && p.grafico.efecto] = (ef[p.grafico && p.grafico.efecto] || 0) + 1; });
console.log('efectos pool:', JSON.stringify(ef));
check('efectos: anillo-progreso 2, escalonado 5, resorte-barra 3, meta-pulso 2, acumulado-periodo 1',
  ef['anillo-progreso'] === 2 && ef['escalonado'] === 5 && ef['resorte-barra'] === 3 && ef['meta-pulso'] === 2 && ef['acumulado-periodo'] === 1,
  JSON.stringify(ef));
check('cero alias viejos (resorte/meta/serie como efecto)',
  !pool.some(p => ['resorte', 'meta', 'serie', 'serie-diaria'].includes(p.grafico && p.grafico.efecto)));
check('VERSION ' + (process.env.VERIF_VERSION || '1.3.3'), M.VERSION === (process.env.VERIF_VERSION || '1.3.3'), M.VERSION);
check('metaCerca 80', M.REGLAS.metaCerca === 80, M.REGLAS.metaCerca);
// --- serie ---
const serie = pool.find(p => p.id === 'serie-diaria-top');
check('pregunta serie-diaria-top existe', !!serie);
if (serie) {
  check('serie correcta = 6 oct 2026', serie.correctaTexto === '6 oct 2026' || (serie.opciones && serie.opciones[serie.correcta] === '6 oct 2026'),
    JSON.stringify(serie.opciones && serie.opciones[serie.correcta]));
  check('serie distractores 7/8/5 oct', JSON.stringify((serie.opciones || []).slice().sort()) === JSON.stringify(['5 oct 2026', '6 oct 2026', '7 oct 2026', '8 oct 2026'].sort()),
    JSON.stringify(serie.opciones));
  check('serie gráfico 19 filas, suma 584.415', serie.grafico && serie.grafico.filas.length === 19 &&
    serie.grafico.filas.reduce((s, f) => s + f.valor, 0) === 584415,
    serie.grafico && serie.grafico.filas.length + ' filas, suma ' + (serie.grafico && serie.grafico.filas.reduce((s, f) => s + f.valor, 0)));
  check('serie efecto acumulado-periodo', serie.grafico && serie.grafico.efecto === 'acumulado-periodo');
  check('serie tipo periodo (peso 36 verificado en fuente, ver abajo)', serie.tipo === 'periodo', 'tipo=' + serie.tipo);
  check('serie explicación conserva el dato dias-con-llamadas (16 de 19)',
    (serie.explicacion || '').includes('16 de 19'), serie.explicacion);
}
const dcl = pool.find(p => p.id === 'dias-con-llamadas');
check('dias-con-llamadas sigue en el pool (fallback)', !!dcl);
if (dcl) {
  const src = fs.readFileSync(MODULO, 'utf8');
  check('pesos en fuente: serie 36 > dias-con-llamadas 35', /add\("serie-diaria-top",\s*"periodo",\s*36/.test(src) && /add\("dias-con-llamadas",\s*"periodo",\s*35/.test(src));
  check('pesos en fuente: asesor-top-efectividad 46', /add\("asesor-top-efectividad",\s*"asesor",\s*46/.test(src));
}
// --- formato es-MX ---
const usRe = /(\d),(?=\d{3})|(\d)\.(\d)\s*%|\$\d{1,3}(,\d{3})+\.\d{2}/;
let usHits = [];
pool.forEach(p => {
  const scan = (t, w) => { if (typeof t === 'string' && usRe.test(t)) usHits.push(w + ': ' + t.slice(0, 120)); };
  scan(p.texto, p.id + '.texto');
  (p.opciones || []).forEach((o, i) => scan(o, p.id + '.op' + i));
  scan(p.explicacion, p.id + '.expl');
  if (p.grafico) {
    scan(p.grafico.titulo, p.id + '.gtit');
    (p.grafico.filas || []).forEach((f, i) => { scan(f.etiqueta, p.id + '.fila' + i); scan(f.texto, p.id + '.filaTxt' + i); });
  }
});
check('0 cifras formato US en todo el pool', usHits.length === 0, usHits.join(' | '));
check('fmtInt 513.880', M.fmtInt(513880) === '513.880', M.fmtInt(513880));
check('fmtPct1 60,6 %', M.fmtPct1(60.6) === '60,6 %', M.fmtPct1(60.6));
check('fmtMXN $4.612.942,86', M.fmtMXN(4612942.86) === '$4.612.942,86', M.fmtMXN(4612942.86));
check('fmtDia 6 oct 2026', M.fmtDia('2026-10-06') === '6 oct 2026', M.fmtDia('2026-10-06'));
// --- resolverIdentidad (regresión) ---
// Entradas SOLO con seudónimos: el fixture es dato anonimizado
// (tiktok-vivo-anonimizado.json, sello 2026-12-02) y el resolver del módulo
// resuelve por tokens del seudónimo y por login anonimizado. Sin nombres
// reales ni logins del CRM en este archivo.
// NOTA: «Asesor 01» (ex-14), «Asesor 04» (ex-01) y «Asesor 14» (ex-04) refieren a
// la numeración NUEVA (renumeración publicada 9 dic 2026); casos re-derivados
// contra el JSON vivo fresco (sello 2026-12-09T08:41:32-06:00).
function r(n, c) { return M.resolverIdentidad(n, c, datos); }
let t;
t = r('Asesor 01'); check('Asesor 01: encontrada+ambigua 2 opciones', t.encontrada && t.ambigua && (t.opciones || t.canales) && (t.opciones || t.canales).length === 2, JSON.stringify(t));
t = r('Asesor 04'); check('Asesor 04: encontrada+ambigua 2 opciones', t.encontrada && t.ambigua && (t.opciones || t.canales) && (t.opciones || t.canales).length === 2, JSON.stringify(t));
t = r('Asesor 14'); check('Asesor 14: encontrada, 1 canal, no ambigua', t.encontrada && !t.ambigua && t.nombre && t.nombre.indexOf('Asesor 14') === 0, JSON.stringify(t));
t = r('Asesor 01', 'PL M1'); check('seudónimo + canal válido: única, clave con canal', t.encontrada && !t.ambigua && t.canal === 'PL M1' && String(t.clave).indexOf('pl m1') >= 0, JSON.stringify(t));
t = r('Asesor 01', 'BNPL M2'); check('canal inválido: canalValido false, canal null, clave SIN canal', t.canalValido === false && (t.canal === null || t.canal === undefined) && String(t.clave).indexOf('bnpl') < 0, JSON.stringify(t));
t = r('Asesor'); check('Asesor (1 token, 19 personas): multiPersona, encontrada false', t.encontrada === false && t.multiPersona === true && t.personas && t.personas.length === 19, JSON.stringify(t));
t = r('03'); check('03 (1 token numérico): resuelve Asesor 01, encontrada+ambigua', t.encontrada && t.ambigua && t.nombre === 'Asesor 01', JSON.stringify(t));
t = r('Asesor 99'); check('Asesor 99: no encontrada', t.encontrada === false, JSON.stringify(t));
t = r('asesor-01'); check('login asesor-01: encontrada', t.encontrada === true, JSON.stringify(t));
t = r('Persona Inexistente Xyz'); check('inexistente: no encontrada', t.encontrada === false, JSON.stringify(t));
// --- rondas con el sello vivo (día 9, impar) ---
const r1 = M.generarPreguntas(datos);
check('ronda 1: 5 preguntas', r1.length === 5, r1.length);
check('ronda 1: las 5 primarias en orden', JSON.stringify(r1.map(p => p.id)) === JSON.stringify(['cumplimiento-equipo', 'canal-mas-llamadas', 'asesor-top-llamadas', 'monto-recuperado', 'mision-cerca-meta']),
  JSON.stringify(r1.map(p => p.id)));
const claves1 = {}; r1.forEach(p => { claves1[p.clave] = true; });
const r2 = M.generarPreguntas(datos, claves1);
console.log('R2 sello vivo (día 9, impar):', JSON.stringify(r2.map(p => p.id)), 'efectos:', JSON.stringify(r2.map(p => p.grafico && p.grafico.efecto)));
check('ronda 2 sello vivo: 5 nuevas sin repetir', r2.length === 5 && r2.every(p => !claves1[p.clave]), JSON.stringify(r2.map(p => p.id)));
check('ronda 2 sello vivo: incluye serie-diaria-top', r2.some(p => p.id === 'serie-diaria-top'), JSON.stringify(r2.map(p => p.id)));
check('ronda 2 sello vivo: incluye asesor-top-efectividad (resorte-barra)', r2.some(p => p.id === 'asesor-top-efectividad'), JSON.stringify(r2.map(p => p.id)));
check('ronda 2 sello vivo: los 5 efectos presentes', ['anillo-progreso', 'escalonado', 'resorte-barra', 'meta-pulso', 'acumulado-periodo'].every(e => r2.some(p => p.grafico && p.grafico.efecto === e)),
  JSON.stringify(r2.map(p => p.grafico && p.grafico.efecto)));
check('ronda 2 sello vivo: todas con gráfico soloIntento2', r2.every(p => p.grafico && p.grafico.soloIntento2 === true));
check('ronda 2 sello vivo: día impar → bnpl-m2 presente, efectividad-promesas fuera',
  !r2.some(p => p.id === 'efectividad-promesas') && r2.some(p => p.id === 'bnpl-m2-casi-muerto'), JSON.stringify(r2.map(p => p.id)));
check('ronda 2 sello vivo: dias-con-llamadas fuera (por diseño)', !r2.some(p => p.id === 'dias-con-llamadas'), JSON.stringify(r2.map(p => p.id)));
// --- simulación por días de sello 1..28 ---
let serieN = 0, ateN = 0, fx5N = 0, dclN = 0, epN = 0, bnplN = 0, r1ok = 0, r2ok = 0;
for (let d = 1; d <= 28; d++) {
  const dd = JSON.parse(JSON.stringify(datos));
  dd.actualizadoISO = '2026-12-' + String(d).padStart(2, '0') + 'T00:54:18-06:00';
  const a = M.generarPreguntas(dd);
  const c1 = {}; a.forEach(p => { c1[p.clave] = true; });
  const b = M.generarPreguntas(dd, c1);
  if (JSON.stringify(a.map(p => p.id)) === JSON.stringify(['cumplimiento-equipo', 'canal-mas-llamadas', 'asesor-top-llamadas', 'monto-recuperado', 'mision-cerca-meta'])) r1ok++;
  const ids = b.map(p => p.id);
  const fxs = b.map(p => p.grafico && p.grafico.efecto);
  if (b.length === 5 && b.every(p => !c1[p.clave])) r2ok++;
  if (ids.includes('serie-diaria-top')) serieN++;
  if (ids.includes('asesor-top-efectividad')) ateN++;
  if (['anillo-progreso', 'escalonado', 'resorte-barra', 'meta-pulso', 'acumulado-periodo'].every(e => fxs.includes(e))) fx5N++;
  if (ids.includes('dias-con-llamadas')) dclN++;
  if (ids.includes('efectividad-promesas')) epN++;
  if (ids.includes('bnpl-m2-casi-muerto')) bnplN++;
}
console.log('simulación días 1-28: serie', serieN, '| asesor-top-efectividad', ateN, '| R2 con 5 efectos', fx5N, '| dias-con-llamadas', dclN, '| efectividad-promesas', epN, '| bnpl-m2', bnplN, '| R1 intacta', r1ok, '| R2 válida', r2ok);
check('simulación 28 días: serie 28/28', serieN === 28, 'serie=' + serieN);
check('simulación 28 días: asesor-top-efectividad 28/28', ateN === 28, 'ate=' + ateN);
check('simulación 28 días: R2 con los 5 efectos 28/28', fx5N === 28, 'fx5=' + fx5N);
check('simulación 28 días: dias-con-llamadas 0/28', dclN === 0, 'dcl=' + dclN);
check('simulación 28 días: efectividad-promesas 14/28 (días pares)', epN === 14, 'ep=' + epN);
check('simulación 28 días: bnpl-m2 14/28 (días impares)', bnplN === 14, 'bnpl=' + bnplN);
check('simulación 28 días: R1 intacta 28/28', r1ok === 28, 'r1=' + r1ok);
check('simulación 28 días: R2 válida 28/28', r2ok === 28, 'r2=' + r2ok);
// --- correctas R1+R2 (sello vivo) verificadas ---
const esperadas = { 'cumplimiento-equipo': '63,9 %', 'canal-mas-llamadas': '513.880', 'monto-recuperado': '$4.612.942,86', 'mision-cerca-meta': '2',
  'porcentaje-conexion': '3,2 %', 'efectividad-promesas': '44,8 %', 'meta-diaria': '4.000', 'asesor-top-efectividad': 'Asesor 01', 'serie-diaria-top': '6 oct 2026' };
[...r1, ...r2].forEach(p => {
  const esp = esperadas[p.id];
  if (esp) check('correcta ' + p.id + ' = ' + esp, p.opciones[p.correcta] === esp, JSON.stringify(p.opciones[p.correcta]));
});
// --- fallback sin serie_diaria ---
const sinSerie = JSON.parse(JSON.stringify(datos));
delete sinSerie.serie_diaria;
const poolSin = M.pool(sinSerie);
check('sin serie_diaria: pool 12', poolSin.length === 12, 'pool=' + poolSin.length);
const r1s = M.generarPreguntas(sinSerie);
const c1s = {}; r1s.forEach(p => { c1s[p.clave] = true; });
const r2s = M.generarPreguntas(sinSerie, c1s);
check('sin serie_diaria: R2 con 5 nuevas y dias-con-llamadas vuelve', r2s.length === 5 && r2s.some(p => p.id === 'dias-con-llamadas'), JSON.stringify(r2s.map(p => p.id)));
// --- determinismo ---
const r2b = M.generarPreguntas(datos, claves1);
check('determinismo: misma R2 con el mismo sello', JSON.stringify(r2b.map(p => p.id)) === JSON.stringify(r2.map(p => p.id)));
check('generarConMeta OK, fuera 5', M.generarConMeta(datos).preguntas.length === 5 && M.preguntasFuera(datos).length === 5,
  JSON.stringify(M.preguntasFuera(datos)));
console.log('\nMODULO2: ' + pass + ' PASS, ' + fail + ' FAIL');
process.exit(fail ? 1 : 0);
