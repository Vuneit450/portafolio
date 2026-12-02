/* Sonda rápida: ¿WebGL/3D levanta en este headless shell? */
const { launch, shutdown, newTarget, CDP, sleep } = require('./cdp-driver.cjs');
(async () => {
  const h = await launch();
  const target = await newTarget('about:blank');
  const cdp = new CDP(target.webSocketDebuggerUrl);
  await cdp.openPromise;
  await cdp.enableCollectors();
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 960, height: 600, deviceScaleFactor: 1, mobile: false });
  await cdp.nav(process.env.VERIF_PISO_URL || 'https://vuneit450.github.io/portafolio/portafolio/piso-3d-gmf/');
  for (let i = 0; i < 12; i++) {
    await sleep(5000);
    let s;
    try {
      s = await Promise.race([
        cdp.eval(`(function(){ return JSON.stringify({t: document.title, ready: document.readyState, modo: (window.__modoEscena?window.__modoEscena():'?'), escritorios: (window.__conteoEscritorios?window.__conteoEscritorios():-1), vivo: (window.__gmfVivo||{}).estado, webglFail: (document.getElementById('webgl-fail')||{}).textContent || '', webgl: (function(){ try{ var c=document.createElement('canvas'); return !!c.getContext('webgl2'); }catch(e){ return 'err:'+e.message; } })()}); })()`),
        sleep(8000).then(() => 'EVAL-TIMEOUT'),
      ]);
    } catch (e) { s = 'EVAL-ERR ' + e.message.slice(0, 120); }
    console.log('t+' + ((i + 1) * 5) + 's: ' + s);
    if (typeof s === 'string' && s.includes('"escritorios":' + (process.env.VERIF_ESCRITORIOS || 38))) break;
  }
  try {
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    require('fs').writeFileSync(process.env.VERIF_SALIDA || 'piso-sonda.png', Buffer.from(shot.data, 'base64'));
    console.log('screenshot guardado');
  } catch (e) { console.log('screenshot falló: ' + e.message); }
  console.log('errores consola: ' + JSON.stringify(cdp.summary().consoleErrors.slice(0, 5)));
  console.log('excepciones: ' + JSON.stringify(cdp.summary().exceptions.slice(0, 5)));
  shutdown(h);
  process.exit(0);
})().catch(e => { console.error('FATAL:', e.message); process.exit(2); });
