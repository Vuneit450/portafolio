/* Estrés GMF ángulo 3 — sonda del examen EN VIVO (headless).
   Responde las 5 preguntas con la respuesta CORRECTA calculada
   en Node desde el JSON en vivo y observa si el examen las marca
   bien. Peticiones a /api/bino-examen ABORTADAS en CDP: ningún
   intento se gasta en vivo. */
const fs = require('fs');
const { launch, shutdown, newTarget, CDP, sleep } = require('./cdp-driver.cjs');

const PORTADA = process.env.VERIF_PORTADA || 'https://vuneit450.github.io/portafolio/portafolio/gmf-portada/';
const d = JSON.parse(fs.readFileSync(process.env.VERIF_DATOS || 'gmf.json', 'utf8'));
const g = d.gestores, t = d.totales;
const fmtPct1 = n => (Math.round(n * 10) / 10).toLocaleString('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %';
const porPag = [...g].sort((a, b) => b.pagado - a.pagado);
const porVenc = [...g].sort((a, b) => b.vencido - a.vencido);
const conGuarda = g.filter(x => x.promesas >= 20);
const top9 = porPag.slice(0, 9).reduce((a, x) => a + x.pagado, 0) / t.pagado * 100;
const misionRec = conGuarda.filter(x => x.prometido > 0 && x.pagado / x.prometido * 100 >= 75).length;
/* Ronda 1 = 5 primarias por peso: total-recuperacion, semaforo-verde,
   pareto-top9, gestor-peor-vencido, mision-recuperacion. */
const CORRECTAS_EN_ORDEN = [
  fmtPct1(t.pagado / t.prometido * 100),          // 77,5 %
  String(g.filter(x => x.pctCumplidas >= 80).length), // 5
  fmtPct1(top9),                                   // 79,5 %
  String(porVenc[0].id),                          // 53251
  String(misionRec),                              // 15
];
console.log('correctas en orden: ' + JSON.stringify(CORRECTAS_EN_ORDEN));

(async () => {
  const h = await launch();
  const target = await newTarget('about:blank');
  const cdp = new CDP(target.webSocketDebuggerUrl);
  await cdp.openPromise;
  await cdp.enableCollectors();
  await cdp.send('Emulation.setTimezoneOverride', { timezoneId: 'America/Mexico_City' });
  await cdp.blockRequests('*bino-examen*');

  /* ---------- A. self-test propio de la página (?selftest=1) ---------- */
  await cdp.nav(PORTADA + '?selftest=1');
  await cdp.waitFor(`document.readyState==='complete'`, 30000);
  await cdp.waitFor(`!document.getElementById('selftest').hidden`, 20000);
  await sleep(2000);
  const selftest = await cdp.eval(`document.getElementById('selftest').textContent`);
  console.log('===== SELFTEST DE LA PÁGINA (?selftest=1) =====');
  console.log(selftest);
  console.log('===== fin selftest =====');

  /* ---------- B. examen en vivo, respuestas correctas ---------- */
  await cdp.nav(PORTADA);
  await cdp.waitFor(`document.readyState==='complete'`, 30000);
  await cdp.waitFor(`document.querySelectorAll('.nav-card').length===5`, 10000);
  await sleep(4000);
  // Verificar zona horaria efectiva de la página
  console.log('TZ página: ' + await cdp.eval(`Intl.DateTimeFormat().resolvedOptions().timeZone`));
  console.log('ring visible: ' + await cdp.eval(`document.getElementById('cumplidas-valor').textContent`));
  console.log('ring aria: ' + await cdp.eval(`document.getElementById('ring-hero').getAttribute('aria-label')`));

  await cdp.eval(`document.querySelectorAll('.nav-grid .nav-card')[0].click()`);
  await sleep(800);
  await cdp.eval(`(function(){ var i=document.getElementById('ex-nombre'); if(i) i.value='Prueba Estrés'; })()`);
  await cdp.eval(`document.getElementById('ex-empezar').click()`);
  await sleep(1500);
  await cdp.eval(`document.getElementById('ex-empezar-2').click()`);
  await cdp.waitFor(`document.querySelectorAll('#ex-card .ex-op').length===4`, 15000);
  await sleep(500);
  const cardQ1 = await cdp.eval(`document.getElementById('ex-card').innerHTML.slice(0, 900)`);
  console.log('===== HTML de la pregunta 1 =====');
  console.log(cardQ1);
  console.log('===== fin HTML P1 =====');

  for (let q = 0; q < 5; q++) {
    const estado = await cdp.eval(`(function(){ var p=document.querySelector('#ex-card .ex-preg'); var ops=[...document.querySelectorAll('#ex-card .ex-op')].map(b=>({t:b.textContent.trim(), c:b.className})); return p ? {preg: p.textContent.trim(), ops} : null; })()`);
    if (!estado) { console.log('P' + (q + 1) + ': SIN PREGUNTA EN DOM'); break; }
    console.log('P' + (q + 1) + ' texto: ' + JSON.stringify(estado.preg));
    console.log('P' + (q + 1) + ' opciones: ' + JSON.stringify(estado.ops.map(o => o.t)));
    const esperada = CORRECTAS_EN_ORDEN[q];
    const idx = estado.ops.findIndex(o => o.t === esperada);
    console.log('P' + (q + 1) + ' correcta esperada: ' + JSON.stringify(esperada) + ' -> índice ' + idx);
    if (idx < 0) { console.log('P' + (q + 1) + ': LA CORRECTA NO ESTÁ ENTRE LAS OPCIONES'); break; }
    await cdp.eval(`document.querySelectorAll('#ex-card .ex-op')[${idx}].click()`);
    await sleep(400);
    const marca = await cdp.eval(`(function(){ var b=document.querySelectorAll('#ex-card .ex-op')[${idx}]; return b ? b.className : 'sin botón'; })()`);
    console.log('P' + (q + 1) + ' clase del botón tras responder: ' + marca);
    await sleep(1200);
  }
  await sleep(800);
  const resultado = await cdp.eval(`(function(){ var p=document.querySelector('#ex-card .ex-puntaje'); var lista=[...document.querySelectorAll('#ex-card .ex-lista li')].map(li=>li.textContent.trim()); var botones=[...document.querySelectorAll('#ex-card .ex-btn')].map(b=>b.id+':'+b.textContent.trim()); return {puntaje: p?p.textContent.trim():null, lista, botones}; })()`);
  console.log('===== RESULTADO =====');
  console.log(JSON.stringify(resultado, null, 2));
  const hecho = await cdp.eval(`localStorage.getItem('bino-examen-hecho')`);
  console.log('localStorage bino-examen-hecho: ' + hecho);
  const sum = cdp.summary();
  console.log('interceptadas (bino-examen): ' + JSON.stringify(sum.intercepted));
  console.log('excepciones: ' + JSON.stringify(sum.exceptions.slice(0, 5)));
  fs.writeFileSync(process.env.VERIF_SALIDA || 'result-examen-probe.json',
    JSON.stringify({ selftest, cardQ1, resultado, hecho, intercepted: sum.intercepted }, null, 2));
  shutdown(h);
  process.exit(0);
})().catch(e => { console.error('ERROR FATAL:', e); process.exit(2); });
