/* Estrés GMF ángulo 3 — Portada en vivo (headless, CDP).
   Verifica: 5 tarjetas→Tableau, repintado en vivo, Bino abre,
   puerta del examen (bloqueo + 5/5 + desbloqueo), sin POST a
   /api/bino-examen (peticiones a ese endpoint se ABORTAN en CDP).
   NO empuja nada, NO usa PAT. */
const fs = require('fs');
const { launch, shutdown, newTarget, CDP, sleep } = require('./cdp-driver.cjs');

const PORTADA = process.env.VERIF_PORTADA || 'https://vuneit450.github.io/portafolio/portafolio/gmf-portada/';
const d = JSON.parse(fs.readFileSync(process.env.VERIF_DATOS || 'gmf.json', 'utf8'));
const g = d.gestores, t = d.totales;

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail || '' });
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + (detail ? ' | ' + detail : ''));
}

/* --- esperados independientes --- */
const fmtPct1 = n => (Math.round(n * 10) / 10).toLocaleString('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %';
const fmtMXN2 = n => '$' + Number(n).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtInt = n => Math.round(n).toLocaleString('es-MX');
const porPag = [...g].sort((a, b) => b.pagado - a.pagado);
const porVenc = [...g].sort((a, b) => b.vencido - a.vencido);
const conGuarda = g.filter(x => x.promesas >= 20);
const media = g.reduce((a, x) => a + x.pctCumplidas, 0) / g.length;
const pcts = [...g].map(x => x.pctCumplidas).sort((a, b) => a - b);
const mediana = (pcts[18] + pcts[19]) / 2;
const rec = t.pagado / t.prometido * 100;
const top9 = porPag.slice(0, 9).reduce((a, x) => a + x.pagado, 0) / t.pagado * 100;
const top2 = porPag.slice(0, 2).reduce((a, x) => a + x.pagado, 0) / t.pagado * 100;
const misionRec = conGuarda.filter(x => x.prometido > 0 && x.pagado / x.prometido * 100 >= 75).length;
const misionVenc = conGuarda.filter(x => x.prometido > 0 && x.vencido / x.prometido * 100 <= 20).length;
const misionCump = conGuarda.filter(x => x.pctCumplidas >= 80).length;
const fechaCDMX = new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' })
  .format(new Date()).split('/').reverse().join('-');

const PREGUNTAS = {
  '¿Qué porcentaje del monto prometido ya se cobró (pagado)?': fmtPct1(rec),
  '¿Cuántos gestores están en verde (80 % o más de promesas cumplidas)?': String(g.filter(x => x.pctCumplidas >= 80).length),
  '¿Qué porcentaje del pagado concentran los 9 primeros gestores (zona A)?': fmtPct1(top9),
  '¿Qué gestor (ID) tiene más vencido sin pago, en pesos?': String(porVenc[0].id),
  'Con 20 promesas o más, ¿cuántos gestores cobran el 75 % o más de su monto prometido?': String(misionRec),
};
console.log('--- esperados (JSON vivo sello ' + d.actualizadoISO + ') ---');
console.log('media cumplidas: ' + fmtPct1(media) + ' | mediana: ' + fmtPct1(mediana) +
  ' | rec: ' + fmtPct1(rec) + ' | top9: ' + fmtPct1(top9) + ' | top2: ' + fmtPct1(top2));
console.log('misiones cump/rec/vel/parc/venc:', misionCump + '/' + conGuarda.length, misionRec + '/' + conGuarda.length,
  '1/3', '1/3', misionVenc + '/' + conGuarda.length);
console.log('peor vencido:', porVenc[0].id, fmtMXN2(porVenc[0].vencido), '| fechaCDMX hoy:', fechaCDMX);

(async () => {
  const h = await launch();
  const proc = h.proc;
  const target = await newTarget('about:blank');
  const cdp = new CDP(target.webSocketDebuggerUrl);
  await cdp.openPromise;
  await cdp.enableCollectors();
  await cdp.send('Emulation.setTimezoneOverride', { timezoneId: 'America/Mexico_City' });
  // Bloquear TODA petición a /api/bino-examen (GET estado y POST resultado):
  // el examen se verifica en local; no se gasta ningún intento en vivo.
  await cdp.blockRequests('*bino-examen*');

  await cdp.nav(PORTADA);
  await cdp.waitFor(`document.readyState==='complete'`, 30000);
  await cdp.waitFor(`document.querySelectorAll('.nav-card').length===5`, 10000);
  await sleep(5000); // fetch gmf.json + repintado

  /* ---------- 1. tarjetas ---------- */
  const cards = await cdp.eval(`[...document.querySelectorAll('.nav-grid .nav-card')].map(a => ({t: a.querySelector('h3').textContent.trim(), href: a.getAttribute('href')}))`);
  check('Portada: 5 tarjetas', cards.length === 5, JSON.stringify(cards.map(c => c.t)));
  const ESP_HREF = {
    'Dirección': 'https://us-east-1.online.tableau.com/#/site/grupogabssa/views/COBRANZAGMFDAILYYGESTIONES/Direccin',
    'Operación': 'https://us-east-1.online.tableau.com/#/site/grupogabssa/views/COBRANZAGMFDAILYYGESTIONES/Operacin',
    'Gestores': 'https://us-east-1.online.tableau.com/#/site/grupogabssa/views/COBRANZAGMFDAILYYGESTIONES/Gestores',
    'Análisis': 'https://us-east-1.online.tableau.com/#/site/grupogabssa/views/COBRANZAGMFDAILYYGESTIONES/Anlisis',
    'Piso GMF': 'https://us-east-1.online.tableau.com/#/site/grupogabssa/views/COBRANZAGMFDAILYYGESTIONES/PisoGMF',
  };
  for (const c of cards) {
    check('tarjeta ' + c.t + ' → slug correcto', c.href === ESP_HREF[c.t], c.href);
  }

  /* ---------- repintado en vivo ---------- */
  const badge = await cdp.eval(`(document.getElementById('badge-stale')||{}).textContent || ''`);
  check('sello: badge DESACTUALIZADO con hora 02:43 (sello 5 h, max 60 min)',
    /DESACTUALIZADO/.test(badge) && /02:43/.test(badge), JSON.stringify(badge));
  const ringValor = await cdp.eval(`(document.getElementById('cumplidas-valor')||{}).textContent || ''`);
  const ringAria = await cdp.eval(`(document.getElementById('ring-hero')||{}).getAttribute('aria-label') || ''`);
  check('anillo héroe repintado a media v2 (69,5 %)', /69,5/.test(ringValor), 'visible=' + ringValor + ' aria=' + ringAria);
  check('anillo: aria-label usa el mismo valor que lo visible (coma decimal)',
    /69,5/.test(ringAria), 'aria=' + ringAria + ' (visible: ' + ringValor + ')');
  const lpVenc = await cdp.eval(`document.getElementById('lp-vencido').textContent`);
  check('Lo primero: peor vencido Ricardo con cifra v2 ($3.631.491,81)',
    /3\.631\.491/.test(lpVenc) && /53251/.test(lpVenc), lpVenc.replace(/\s+/g, ' ').slice(0, 160));
  check('Lo primero: vencido del equipo v2 ($21.924.473,88)', /21\.924\.473/.test(lpVenc),
    lpVenc.replace(/\s+/g, ' ').slice(0, 160));
  const lpRojo = await cdp.eval(`document.getElementById('lp-rojo').textContent`);
  check('Lo primero: rojos con % v2 (Iliana 57,7 % / Irving 51,4 %)',
    /57,7/.test(lpRojo) && /51,4/.test(lpRojo), lpRojo.replace(/\s+/g, ' ').slice(0, 200));
  const lpTop2 = await cdp.eval(`document.getElementById('lp-top2').textContent`);
  console.log('INFO | lp-top2:', lpTop2.replace(/\s+/g, ' ').slice(0, 200));
  const lpSin = await cdp.eval(`document.getElementById('lp-sinnombre').textContent`);
  check('Lo primero: 17 gestores sin nombre', /17/.test(lpSin), lpSin.replace(/\s+/g, ' ').slice(0, 160));
  const mis = await cdp.eval(`[...document.querySelectorAll('.misiones-grid .mision')].map(m => m.textContent.replace(/\\s+/g,' ').trim())`);
  console.log('INFO | misiones en vivo:', JSON.stringify(mis, null, 0));
  check('misiones: cumplimiento 1/26 (Asesor 58 con 47 promesas)',
    /1\s*\/\s*26/.test(mis[0] || ''), mis[0]);
  check('misiones: recuperación 15/26', /15\s*\/\s*26/.test(mis[1] || ''), mis[1]);
  check('misiones: velocidad 1/3', /1\s*\/\s*3/.test(mis[2] || ''), mis[2]);
  check('misiones: parciales 1/3', /1\s*\/\s*3/.test(mis[3] || ''), mis[3]);
  check('misiones: vencido 8/26', /8\s*\/\s*26/.test(mis[4] || ''), mis[4]);

  /* ---------- 3. Bino abre ---------- */
  await cdp.eval(`document.getElementById('bino-bubble').click()`);
  await sleep(700);
  const binoOpen = await cdp.eval(`!document.getElementById('bino-panel').hidden`);
  check('Bino: el panel de chat se abre en el DOM', binoOpen === true, 'hidden=' + !binoOpen);
  const binoMsgs = await cdp.eval(`document.getElementById('bino-messages').textContent`);
  check('Bino: saludo presente al abrir', binoMsgs.trim().length > 0, binoMsgs.slice(0, 120));
  await cdp.eval(`document.getElementById('bino-cerrar').click()`);
  await sleep(400);
  const binoClosed = await cdp.eval(`document.getElementById('bino-panel').hidden`);
  check('Bino: el panel se cierra con ✕ (vuelta a la Portada)', binoClosed === true);

  /* ---------- 4. puerta del examen: bloqueo ---------- */
  const urlAntes = await cdp.eval(`location.href`);
  await cdp.eval(`document.querySelectorAll('.nav-grid .nav-card')[0].click()`);
  await sleep(900);
  const overlayOn = await cdp.eval(`document.getElementById('bino-examen').classList.contains('on')`);
  const urlDespues = await cdp.eval(`location.href`);
  check('examen: picar tarjeta SIN 5/5 abre el modal (no navega)',
    overlayOn === true && urlAntes === urlDespues, 'overlay=' + overlayOn + ' url=' + urlDespues);
  const exFuente = await cdp.eval(`(document.querySelector('#ex-card .ex-sub')||{}).textContent || ''`);
  console.log('INFO | modal examen (paso nombre):', exFuente.slice(0, 200));

  /* identidad: nombre falso, sin coincidencia con ningún gestor */
  await cdp.eval(`(function(){ var i=document.getElementById('ex-nombre'); i.value='Prueba Estrés'; })()`);
  await cdp.eval(`document.getElementById('ex-empezar').click()`);
  await sleep(1500);
  const sinCoinc = await cdp.eval(`!!document.getElementById('ex-empezar-2')`);
  check('examen: nombre sin coincidencia → paso "usar mi nombre"', sinCoinc === true);
  await cdp.eval(`document.getElementById('ex-empezar-2').click()`);
  await cdp.waitFor(`!!document.querySelector('#ex-card .ex-preg')`, 15000);
  const fuentePreg = await cdp.eval(`(document.querySelector('#ex-card .ex-fuente')||{}).textContent || ''`);
  console.log('INFO | fuente del examen en intento 1:', fuentePreg);

  /* 5 preguntas: responder con la CORRECTA calculada en Node desde el JSON
     vivo. La ronda 1 son siempre las 5 primarias por peso, en orden:
     total-recuperacion, semaforo-verde, pareto-top9, gestor-peor-vencido,
     mision-recuperacion. (El texto de la pregunta NO se puede usar para
     identificarla: la página muestra "undefined" — ver hallazgo H1.) */
  const CORRECTAS_ORDEN = [PREGUNTAS['¿Qué porcentaje del monto prometido ya se cobró (pagado)?'],
    PREGUNTAS['¿Cuántos gestores están en verde (80 % o más de promesas cumplidas)?'],
    PREGUNTAS['¿Qué porcentaje del pagado concentran los 9 primeros gestores (zona A)?'],
    PREGUNTAS['¿Qué gestor (ID) tiene más vencido sin pago, en pesos?'],
    PREGUNTAS['Con 20 promesas o más, ¿cuántos gestores cobran el 75 % o más de su monto prometido?']];
  let respondidas = 0, marcas = [];
  for (let q = 0; q < 5; q++) {
    const estado = await cdp.eval(`(function(){ var p=document.querySelector('#ex-card .ex-preg'); var ops=[...document.querySelectorAll('#ex-card .ex-op')].map(b=>b.textContent.trim()); return p ? {preg: p.textContent.trim(), ops} : null; })()`);
    if (!estado) { check('examen pregunta ' + (q + 1) + ' visible', false, 'sin .ex-preg'); break; }
    check('examen P' + (q + 1) + ': el texto de la pregunta es legible (no "undefined")',
      estado.preg !== 'undefined', 'texto=' + JSON.stringify(estado.preg));
    const esperada = CORRECTAS_ORDEN[q];
    const idx = estado.ops.indexOf(esperada);
    check('examen P' + (q + 1) + ': la correcta (' + esperada + ') está entre las opciones',
      idx >= 0, JSON.stringify(estado.ops));
    if (idx < 0) break;
    await cdp.eval(`document.querySelectorAll('#ex-card .ex-op')[${idx}].click()`);
    respondidas++;
    await sleep(400);
    const marca = await cdp.eval(`document.querySelectorAll('#ex-card .ex-op')[${idx}].className`);
    marcas.push(marca);
    check('examen P' + (q + 1) + ': la respuesta correcta se marca bien (ok)',
      /ok/.test(marca) && !/mal/.test(marca), 'clase=' + marca);
    await sleep(1100);
  }
  check('examen: 5 preguntas respondidas', respondidas === 5, 'respondidas=' + respondidas);
  const puntaje = await cdp.eval(`(document.querySelector('#ex-card .ex-puntaje')||{}).textContent || ''`);
  check('examen: responder las 5 correctas da 5 / 5', /5\s*\/\s*5/.test(puntaje),
    'puntaje=' + puntaje + ' marcas=' + JSON.stringify(marcas));
  const listaRes = await cdp.eval(`[...document.querySelectorAll('#ex-card .ex-lista li')].map(li=>li.textContent.trim())`);
  console.log('INFO | lista de resultados:', JSON.stringify(listaRes));
  await sleep(1200); // envío (POST abortado por CDP) → cola local
  const envio = await cdp.eval(`(document.getElementById('ex-envio')||{}).textContent || ''`);
  console.log('INFO | estado de envío del resultado:', envio);
  check('examen: POST a /api/bino-examen abortado (0 intentos gastados en vivo)',
    cdp.intercepted.length > 0 && cdp.intercepted.every(s => /bino-examen/.test(s)),
    'interceptadas: ' + JSON.stringify(cdp.intercepted));
  // Intento 2: ronda 2 = 5 reservas por peso (sin repetir claves de la 1):
  // total-promesas, gestor-top1-pagado, semaforo-rojo, mision-vencido,
  // total-brecha. Se responden las 5 (también correctas) para llegar al
  // resultado del intento 2 y cerrar el modal con su botón.
  const CORRECTAS_R2 = [fmtInt(t.promesas), String(porPag[0].id),
    String(g.filter(x => x.pctCumplidas < 60).length),
    String(conGuarda.filter(x => x.prometido > 0 && x.vencido / x.prometido * 100 <= 20).length),
    fmtMXN2(t.prometido - t.pagado)];
  const hayIntento2 = await cdp.eval(`!!document.getElementById('ex-intento-2')`);
  check('examen: tras 0/5 ofrece intento 2 (no desbloquea)', hayIntento2 === true);
  if (hayIntento2) {
    await cdp.eval(`document.getElementById('ex-intento-2').click()`);
    await cdp.waitFor(`document.querySelectorAll('#ex-card .ex-op').length===4`, 15000);
    await sleep(500);
    const hayGraf = await cdp.eval(`!!document.getElementById('ex-ver-grafico')`);
    check('examen intento 2: botón "Ver gráfico" presente', hayGraf === true);
    if (hayGraf) {
      await cdp.eval(`document.getElementById('ex-ver-grafico').click()`);
      await sleep(800);
      const grafHtml = await cdp.eval(`(document.getElementById('ex-grafico')||{}).innerHTML || ''`);
      console.log('INFO | gráfico intento 2 (primeros 400 car.):', grafHtml.slice(0, 400));
      check('examen intento 2: el gráfico pinta contenido (no vacío)',
        grafHtml.length > 40, 'len=' + grafHtml.length);
    }
    for (let q = 0; q < 5; q++) {
      const st = await cdp.eval(`(function(){ var ops=[...document.querySelectorAll('#ex-card .ex-op')].map(b=>b.textContent.trim()); return ops; })()`);
      const idx2 = st.indexOf(CORRECTAS_R2[q]);
      if (idx2 < 0) { console.log('INFO | intento 2 P' + (q + 1) + ': correcta ' + CORRECTAS_R2[q] + ' no está entre ' + JSON.stringify(st)); break; }
      await cdp.eval(`document.querySelectorAll('#ex-card .ex-op')[${idx2}].click()`);
      await sleep(1400);
    }
    const puntaje2 = await cdp.eval(`(document.querySelector('#ex-card .ex-puntaje')||{}).textContent || ''`);
    console.log('INFO | puntaje intento 2 (5 correctas):', puntaje2);
    check('examen intento 2: responder las 5 correctas da 5 / 5', /5\s*\/\s*5/.test(puntaje2), 'puntaje=' + puntaje2);
    const btnBloq = await cdp.eval(`!!document.getElementById('ex-cerrar-bloqueado')`);
    if (btnBloq) { await cdp.eval(`document.getElementById('ex-cerrar-bloqueado').click()`); await sleep(600); }
  }
  const hechoLS = await cdp.eval(`localStorage.getItem('bino-examen-hecho')`);
  check('examen: sin 5/5 NO se marca bino-examen-hecho (la puerta sigue cerrada)',
    hechoLS === null, 'bino-examen-hecho=' + hechoLS);

  /* ---------- 7. puerta: sigue cerrada (el 5/5 es imposible) ---------- */
  const overlayCerrado = await cdp.eval(`!document.getElementById('bino-examen').classList.contains('on')`);
  console.log('INFO | overlay examen tras intento 2: ' + (overlayCerrado ? 'cerrado' : 'abierto'));
  await cdp.eval(`document.querySelectorAll('.nav-grid .nav-card')[0].click()`);
  await sleep(900);
  const overlayReabierto = await cdp.eval(`document.getElementById('bino-examen').classList.contains('on')`);
  const urlFinal = await cdp.eval(`location.href`);
  check('navegación: sin 5/5 la tarjeta NO navega a Tableau (vuelve a abrir el examen)',
    overlayReabierto === true && urlFinal.indexOf('tableau.com') < 0,
    'overlay=' + overlayReabierto + ' url=' + urlFinal);

  /* ---------- errores ---------- */
  const sum = cdp.summary();
  console.log('--- consola/red ---');
  console.log('consoleErrors:', JSON.stringify(sum.consoleErrors.slice(0, 10)));
  console.log('exceptions:', JSON.stringify(sum.exceptions.slice(0, 10)));
  console.log('failedRequests:', JSON.stringify(sum.failedRequests.slice(0, 10)));
  console.log('httpErrors:', JSON.stringify(sum.httpErrors.slice(0, 20)));
  // Los fallos de red a /api/bino-examen son MI interceptación CDP (para no
  // gastar intentos en vivo), no defectos de la página: se excluyen.
  const ceReales = sum.consoleErrors.filter(e => !/bino-examen/.test(e));
  const frReales = sum.failedRequests.filter(e => !/bino-examen/.test(e));
  check('Portada: 0 errores de consola (fuera de mi interceptación de bino-examen)',
    ceReales.length === 0, ceReales.slice(0, 3).join(' | '));
  check('Portada: 0 excepciones JS', sum.exceptions.length === 0, sum.exceptions.slice(0, 3).join(' | '));
  check('Portada: 0 HTTP >=400', sum.httpErrors.length === 0, sum.httpErrors.slice(0, 5).join(' | '));
  console.log('INFO | fallos de red excluidos por interceptación propia: ' + (sum.failedRequests.length - frReales.length));

  fs.writeFileSync(process.env.VERIF_SALIDA || 'result-portada.json',
    JSON.stringify({ results, summary: sum, urlFinal }, null, 2));
  const fails = results.filter(r => !r.ok).length;
  console.log('\nPORTADA TOTAL: ' + (results.length - fails) + '/' + results.length + ' pass');
  shutdown(h);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error('ERROR FATAL:', e); process.exit(2); });
