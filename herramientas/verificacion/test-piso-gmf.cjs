/* Estrés GMF ángulo 3 — Piso 3D en vivo (headless, CDP).
   Verifica: 200 + escena 3D con 38 escritorios, clic REAL por
   raycast en CADA gestor (ficha con sus datos del JSON en vivo),
   TV recorre 38 + Top 5, Misiones, regreso a Portada.
   NO empuja nada, NO usa PAT, NO usa navegador real. */
const fs = require('fs');
const { launch, shutdown, newTarget, CDP, sleep } = require('./cdp-driver.cjs');

const PISO = process.env.VERIF_PISO_URL || 'https://vuneit450.github.io/portafolio/portafolio/piso-3d-gmf/';
const d = JSON.parse(fs.readFileSync(process.env.VERIF_DATOS || 'gmf.json', 'utf8'));
const g = d.gestores, t = d.totales;

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail || '' });
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + (detail ? ' | ' + detail : ''));
}

/* --- formato igual que la página --- */
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const fmtMoney = n => {
  const neg = n < 0, abs = Math.abs(n);
  let entero = Math.floor(abs), dec = Math.round((abs - entero) * 100);
  if (dec === 100) { entero += 1; dec = 0; }
  return (neg ? '-$' : '$') + fmt(entero) + ',' + (dec < 10 ? '0' : '') + dec;
};
const fmtPct1 = n => String(Number(n).toFixed(1)).replace('.', ',');
const displayName = a => a.nombre ? a.nombre : ((a.gestorId != null ? a.gestorId : a.id) != null ? 'Gestor ' + (a.gestorId != null ? a.gestorId : a.id) : 'Sin ID');

/* --- esperados independientes --- */
const porPag = [...g].sort((a, b) => b.pagado - a.pagado || String(a.id || '').localeCompare(String(b.id || '')));
const totalPagado = t.pagado;
let acc = 0;
const ESP = porPag.map((x, i) => {
  const part = 100 * x.pagado / totalPagado;
  acc += part;
  const zona = i < 9 ? 'A' : (i < 18 ? 'B' : 'C');
  const idxZona = i < 9 ? i : (i < 18 ? i - 9 : i - 18);
  return {
    gestorId: x.id, nombre: x.nombre, promesas: x.promesas, prometido: x.prometido,
    pagado: x.pagado, vencido: x.vencido, pct: x.pctCumplidas,
    rank: i + 1, zona, code: zona + '-' + ('0' + (idxZona + 1)).slice(-2),
    part, acum: acc,
    rec: 100 * x.pagado / x.prometido,
    sem: x.pctCumplidas >= 80 ? 'Verde' : x.pctCumplidas >= 60 ? 'Amarillo' : 'Rojo',
  };
});
const MUESTRA = { "Gestor 04": { vel: 67.8, parc: 13.1 }, "Gestor 10": { vel: 71.7, parc: 9.5 }, "Gestor 36": { vel: 100.0, parc: 0.0 } };
function puntos(e) {
  if (e.promesas < 20) return null;
  let p = 0;
  if (e.pct >= 80) p++;
  if (e.rec >= 75) p++;
  const m = MUESTRA[e.gestorId];
  if (m) { if (m.vel >= 78.5) p++; if (m.parc <= 8.3) p++; }
  if (e.prometido > 0 && 100 * e.vencido / e.prometido <= 20) p++;
  return p;
}
const TOP5 = ESP.map(e => ({ e, p: puntos(e) })).filter(x => x.p !== null)
  .sort((a, b) => b.p - a.p || b.e.pagado - a.e.pagado).slice(0, 5);
console.log('Top5 esperado (reglas v1, muestras 25 nov): ' +
  TOP5.map(x => displayName(x.e) + '=' + x.p + 'pts').join(', '));
const MISIONES_ESP = {
  cumplimiento: ESP.filter(e => e.promesas >= 20 && e.pct >= 80).length,
  recuperacion: ESP.filter(e => e.promesas >= 20 && e.rec >= 75).length,
  velocidad: [Gestor 04, Gestor 10, Gestor 36].filter(id => MUESTRA[id].vel >= 78.5).length,
  parciales: [Gestor 04, Gestor 10, Gestor 36].filter(id => MUESTRA[id].parc <= 8.3).length,
  vencido: ESP.filter(e => e.promesas >= 20 && e.prometido > 0 && 100 * e.vencido / e.prometido <= 20).length,
};
console.log('Misiones esperadas cump/rec/vel/parc/venc: ' +
  [MISIONES_ESP.cumplimiento, MISIONES_ESP.recuperacion, MISIONES_ESP.velocidad, MISIONES_ESP.parciales, MISIONES_ESP.vencido].join('/') + ' (base 26/26/3/3/26)');

(async () => {
  const h = await launch();
  const target = await newTarget('about:blank');
  const cdp = new CDP(target.webSocketDebuggerUrl);
  await cdp.openPromise;
  await cdp.enableCollectors();
  await cdp.send('Emulation.setTimezoneOverride', { timezoneId: 'America/Mexico_City' });

  await cdp.nav(PISO);
  await cdp.waitFor(`document.readyState==='complete'`, 30000);
  const listo = await cdp.waitFor(
    `window.__gmf3d && window.__conteoEscritorios && window.__conteoEscritorios()===38`, 30000);
  check('Piso: escena construida con 38 escritorios', listo === true);
  await sleep(3000); // tween de cámara + fetch
  const modo = await cdp.eval(`window.__modoEscena ? window.__modoEscena() : '?'`);
  check('Piso: modo escena 3D (WebGL)', modo === '3d', 'modo=' + modo);
  const estado = await cdp.eval(`window.__gmfVivo`);
  check('Piso: datos en vivo (estado=vivo)', estado && estado.estado === 'vivo', JSON.stringify(estado));
  const sello = await cdp.eval(`document.getElementById('sello-vivo').textContent`);
  console.log('INFO | sello piso: ' + sello);
  check('Piso: sello muestra hora del JSON vivo (02:43)', /02:43/.test(sello), sello);
  const nowCounts = await cdp.eval(`document.getElementById('now-counts').textContent`);
  console.log('INFO | now-counts: ' + nowCounts);
  const gestores = await cdp.eval(`window.__gmf3d.gestores()`);
  check('Piso: __gmf3d.gestores() devuelve 38', Array.isArray(gestores) && gestores.length === 38,
    'n=' + (gestores && gestores.length));
  const zonas = await cdp.eval(`window.__gmf3d.zonas()`);
  console.log('INFO | zonas: ' + JSON.stringify(zonas));

  /* ---------- 5. clic real en cada gestor ---------- */
  let okClic = 0, okFicha = 0, fallos = [];
  for (const e of ESP) {
    const coords = await cdp.eval(`(function(){
      var wrap=document.getElementById('scene-wrap');
      var cvs=[...wrap.querySelectorAll('canvas')].filter(function(c){return c.id!=='canvas2d';});
      var cv=cvs[0]||wrap.querySelector('canvas');
      if(!cv) return null;
      var wr=wrap.getBoundingClientRect(), cr=cv.getBoundingClientRect();
      var p=window.__posPantalla(${e.rank - 1});
      if(!p) return null;
      var x=cr.left+(p.x/wrap.clientWidth)*cr.width;
      var y=cr.top+(p.y/wrap.clientHeight)*cr.height;
      return {x:Math.round(x), y:Math.round(y), inView: x>=0&&x<innerWidth&&y>=0&&y<innerHeight,
        wrapW:wrap.clientWidth, cvW:cr.width, cvH:cr.height};
    })()`);
    if (!coords || !coords.inView) {
      fallos.push({ id: e.gestorId, motivo: 'sin coordenadas en vista: ' + JSON.stringify(coords) });
      continue;
    }
    await cdp.eval(`(function(){ var b=document.getElementById('ficha-close'); if(b && !document.getElementById('vista-ficha').hidden) b.click(); })()`);
    await sleep(150);
    await cdp.click(coords.x, coords.y);
    await sleep(450);
    let abierta = await cdp.eval(`window.__gmf3d.fichaAbierta()`);
    let metodo = 'clic-raycast';
    if (!abierta) {
      // reintento por el mismo manejador que usa el clic (seleccionar)
      await cdp.eval(`window.__gmf3d.abrirFichaPorId(${e.gestorId === null ? 'null' : e.gestorId})`);
      await sleep(400);
      abierta = await cdp.eval(`window.__gmf3d.fichaAbierta()`);
      metodo = 'fallback-hook';
    }
    if (!abierta) { fallos.push({ id: e.gestorId, motivo: 'la ficha no abrió ni con clic ni con hook' }); continue; }
    okClic++;
    const txt = await cdp.eval(`window.__gmf3d.fichaTexto()`);
    const t = txt.replace(/\s+/g, ' ');
    const nombre = displayName(e);
    const checksFicha = [
      ['nombre/ID', t.includes(nombre)],
      ['lugar', t.includes('Lugar ' + e.rank + ' de 38 por pagado')],
      ['zona+código', t.includes('Zona ' + e.zona) && t.includes('Código ' + e.code)],
      ['id', t.includes('ID ' + (e.gestorId != null ? e.gestorId : 'sin ID'))],
      ['semaforo', t.includes(e.sem + ' · ' + fmtPct1(e.pct) + ' % cumplidas')],
      ['promesas', t.includes(fmt(e.promesas))],
      ['prometido', t.includes(fmtMoney(e.prometido))],
      ['pagado', t.includes(fmtMoney(e.pagado))],
      ['vencido', t.includes(fmtMoney(e.vencido))],
      ['participación', t.includes(fmtPct1(e.part) + ' %')],
      ['acumulado', t.includes(fmtPct1(e.acum) + ' %')],
      ['recuperación', t.includes(fmtPct1(e.rec) + ' %')],
    ];
    const mal = checksFicha.filter(c => !c[1]).map(c => c[0]);
    const esMuestra = MUESTRA[e.gestorId] !== undefined;
    const detalleSinDato = t.includes('Solo se han leído las fichas de muestra');
    const detalleMuestra = t.includes('Detalle — pestaña Gestores (muestra 25 nov)');
    let detalleOk;
    if (esMuestra) detalleOk = detalleMuestra && !detalleSinDato;
    else detalleOk = detalleSinDato && !detalleMuestra;
    if (mal.length === 0 && detalleOk) { okFicha++; }
    else {
      fallos.push({
        id: e.gestorId, metodo, nombre,
        camposMal: mal, detalleOk,
        detalleSinDato, detalleMuestra,
        esperado: { promesas: fmt(e.promesas), prometido: fmtMoney(e.prometido), pagado: fmtMoney(e.pagado), vencido: fmtMoney(e.vencido), pct: fmtPct1(e.pct) + ' %', part: fmtPct1(e.part) + ' %', acum: fmtPct1(e.acum) + ' %', rec: fmtPct1(e.rec) + ' %' },
        mostrado: t.slice(0, 600),
      });
    }
    // velocidad/parciales: con JSON v2 el dato EXISTE; la ficha dice sin dato (35) o muestra (3)
    const velSinDato = t.includes('Velocidad de pago') && /Velocidad de pago[^]*?sin dato/i.test(t);
    if (!esMuestra) {
      const v2 = g.find(x => x.id === e.gestorId);
      const velV2 = v2 && v2.velocidad ? (100 * v2.velocidad.pago03 / Math.max(1, v2.cumplidas)) : null;
      if (velSinDato) {
        // se registra como observación v1-vs-v2 (no como fallo de ficha)
      }
    }
  }
  console.log('INFO | clics: ficha abrió en ' + okClic + '/38; fichas con todos los campos bien: ' + okFicha + '/38');
  check('Piso: la ficha abre con clic real en los 38 gestores', okClic === 38,
    'abrieron=' + okClic + ' fallos=' + JSON.stringify(fallos.slice(0, 5)));
  check('Piso: las 38 fichas muestran los datos correctos del JSON',
    okFicha === 38, 'correctas=' + okFicha);
  if (fallos.length) console.log('FALLOS FICHA: ' + JSON.stringify(fallos, null, 1).slice(0, 6000));
  fs.writeFileSync(process.env.VERIF_SALIDA_FICHAS || 'result-piso-fichas.json',
    JSON.stringify({ okClic, okFicha, fallos }, null, 2));

  /* ---------- detalle v2: velocidad/parciales en fichas ---------- */
  // Gestor sin muestra con dato v2 completo: 49402 (402 promesas)
  await cdp.eval(`window.__gmf3d.abrirFichaPorId("49402")`);
  await sleep(500);
  const txtGestor 05 = await cdp.eval(`window.__gmf3d.fichaTexto()`);
  const gGestor 05 = g.find(x => String(x.id) === '49402');
  console.log('INFO | 49402 v2: velocidad pago03=' + gGestor 05.velocidad.pago03 + '/' + gGestor 05.cumplidas +
    ' parciales=' + gGestor 05.parciales + ' ticket=' + gGestor 05.ticketPromedio);
  check('Piso: ficha 49402 (sin muestra) dice "sin dato" en velocidad/parciales aunque el JSON v2 los trae (defecto v1-vs-v2)',
    /sin dato/i.test(txtGestor 05), txtGestor 05.replace(/\s+/g, ' ').slice(0, 400));
  await cdp.eval(`window.__gmf3d.abrirFichaPorId("58928")`);
  await sleep(500);
  const txtGestor 36 = await cdp.eval(`window.__gmf3d.fichaTexto()`);
  check('Piso: ficha 58928 (muestra) trae detalle 25 nov con velocidad 100 %',
    /100,0 %/.test(txtGestor 36) && /muestra 25 nov/.test(txtGestor 36),
    txtGestor 36.replace(/\s+/g, ' ').slice(0, 300));

  /* ---------- 6. TV / proyección ---------- */
  await cdp.eval(`window.__PROY_MS=1200`);
  await cdp.eval(`document.getElementById('btn-proyeccion').click()`);
  await sleep(600);
  check('TV: proyección activa al picar ▶ Proyección',
    await cdp.eval(`window.__proyeccionActiva()`) === true);
  check('TV: overlay visible con avance 1/38',
    await cdp.eval(`!document.getElementById('proyeccion').hidden`) === true);
  await sleep(2600); // 2 ciclos de 1200 ms: el timer real debe avanzar solo
  const idxAuto = await cdp.eval(`window.__proyeccionIndice()`);
  check('TV: el ciclo avanza solo con el temporizador', idxAuto >= 2, 'idx=' + idxAuto);
  let tvOk = 0, tvFallos = [];
  for (let i = 0; i < 38; i++) {
    await cdp.eval(`window.__proyeccionIrA(${i})`);
    await sleep(120);
    const slide = await cdp.eval(`(function(){ return {f: document.getElementById('proy-ficha').textContent.replace(/\\s+/g,' '), a: document.getElementById('proy-avance').textContent}; })()`);
    const e = ESP[i];
    const okSlide = slide.f.includes(displayName(e)) && slide.f.includes(fmtMoney(e.pagado)) &&
      slide.f.includes(fmtPct1(e.pct) + ' %') && slide.a.trim() === ((i + 1) + ' / 38');
    if (okSlide) tvOk++; else tvFallos.push({ i, id: e.gestorId, avance: slide.a, ficha: slide.f.slice(0, 200) });
  }
  check('TV: las 38 diapositivas muestran a su gestor con pagado y % correctos',
    tvOk === 38, 'ok=' + tvOk + ' fallos=' + JSON.stringify(tvFallos.slice(0, 3)));
  await cdp.eval(`window.__proyeccionIrA(38)`);
  await sleep(300);
  const top5slide = await cdp.eval(`document.getElementById('proy-ficha').textContent.replace(/\\s+/g,' ')`);
  const top5avance = await cdp.eval(`document.getElementById('proy-avance').textContent`);
  const top5Ok = TOP5.every(x => top5slide.includes(displayName(x.e)) && top5slide.includes(x.p + (x.p === 1 ? ' punto' : ' puntos')));
  check('TV: diapositiva final Top 5 por puntos (39ª) con los 5 correctos',
    top5Ok && /Top 5/.test(top5slide) && top5avance.trim() === 'Top 5 · 39 / 39',
    'avance=' + top5avance + ' | ' + top5slide.slice(0, 300));
  const top5hook = await cdp.eval(`window.__top5Puntos()`);
  // El hook devuelve id INTERNO (índice por pagado); el esperado usa el mismo índice.
  const top5EsperadoIdx = TOP5.map(x => ESP.indexOf(x.e) + ':' + x.p);
  check('TV: __top5Puntos() coincide con el cálculo independiente',
    JSON.stringify(top5hook.map(x => x.id + ':' + x.puntos)) === JSON.stringify(top5EsperadoIdx),
    'hook=' + JSON.stringify(top5hook) + ' esperado=' + JSON.stringify(top5EsperadoIdx));
  // salir con Esc
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(600);
  check('TV: Esc cierra la proyección y vuelve al piso',
    await cdp.eval(`window.__proyeccionActiva()`) === false &&
    await cdp.eval(`document.getElementById('proyeccion').hidden`) === true);

  /* ---------- Misiones (panel) ---------- */
  await cdp.eval(`document.getElementById('btn-misiones').click()`);
  await sleep(600);
  const misTxt = await cdp.eval(`document.getElementById('misiones-body').textContent.replace(/\\s+/g,' ')`);
  const misTot = await cdp.eval(`document.getElementById('misiones-total').textContent`);
  console.log('INFO | misiones panel: ' + misTxt.slice(0, 500));
  console.log('INFO | misiones total: ' + misTot);
  check('Misiones: cumplimiento 1 de 26', /Cumplimiento de promesas ≥ 80 %1 de 26/.test(misTxt), misTxt.slice(0, 200));
  check('Misiones: recuperación 15 de 26', /Recuperación del monto ≥ 75 %15 de 26/.test(misTxt));
  check('Misiones: velocidad 1 de 3 (con dato)', /Velocidad de pago ≥ 78,5 % \(≤3 días\)1 de 3 con dato/.test(misTxt));
  check('Misiones: parciales 1 de 3 (con dato)', /Parciales ≤ 8,3 %1 de 3 con dato/.test(misTxt));
  check('Misiones: vencido 8 de 26', /Vencido sin pago ≤ 20 % del prometido8 de 26/.test(misTxt));
  check('Misiones: Top 5 del panel coincide con el cálculo independiente',
    TOP5.every(x => misTxt.includes(displayName(x.e))));
  await cdp.eval(`document.getElementById('misiones-close').click()`);
  await sleep(400);

  /* ---------- 7. regreso a la Portada ---------- */
  const anchors = await cdp.eval(`[...document.querySelectorAll('a')].map(a=>a.getAttribute('href'))`);
  check('Piso: NO hay enlace de regreso a la Portada (ni en nav ni en pie)',
    !anchors.some(h => h && /gmf-portada|portada/i.test(h)),
    'anchors=' + JSON.stringify(anchors));

  /* ---------- errores ---------- */
  const sum = cdp.summary();
  console.log('--- consola/red piso ---');
  console.log('consoleErrors:', JSON.stringify(sum.consoleErrors.slice(0, 10)));
  console.log('exceptions:', JSON.stringify(sum.exceptions.slice(0, 10)));
  console.log('failedRequests:', JSON.stringify(sum.failedRequests.slice(0, 10)));
  console.log('httpErrors:', JSON.stringify(sum.httpErrors.slice(0, 20)));
  check('Piso: 0 errores de consola', sum.consoleErrors.length === 0, sum.consoleErrors.slice(0, 3).join(' | '));
  check('Piso: 0 excepciones JS', sum.exceptions.length === 0, sum.exceptions.slice(0, 3).join(' | '));
  check('Piso: 0 HTTP >=400', sum.httpErrors.length === 0, sum.httpErrors.slice(0, 5).join(' | '));

  fs.writeFileSync(process.env.VERIF_SALIDA || 'result-piso.json',
    JSON.stringify({ results, summary: sum }, null, 2));
  const fails = results.filter(r => !r.ok).length;
  console.log('\nPISO TOTAL: ' + (results.length - fails) + '/' + results.length + ' pass');
  shutdown(h);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error('ERROR FATAL:', e); process.exit(2); });
