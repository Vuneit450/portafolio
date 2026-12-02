// Banco de estrés del boceto del piso. Uso: node estres.js <ruta-json-real>
const {chromium}=require('playwright');
const fs=require('fs');
// servidor local: la página lee datos/*.json con fetch (no funciona con file://)
const http=require('http'),path=require('path');const RAIZ=path.resolve(__dirname,'..');
const SRV=http.createServer((q,r)=>{const f=path.join(RAIZ,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('Content-Type',f.endsWith('.json')?'application/json':f.endsWith('.js')?'text/javascript':'text/html');r.end(b)})}).listen(8799);
const PAGE='http://localhost:8799/index.html';
const real=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const OUT=__dirname;

function clon(x){return JSON.parse(JSON.stringify(x))}
function escenarios(){
  const S={};
  S.real=real;
  // 300 asesores repartidos en 15 carteras
  const big=clon(real);const base=real.por_asesor;
  big.por_asesor=[];for(let i=0;i<300;i++){const a=clon(base[i%base.length]);a.login='x'+i+'@t';a.nombre='ASESOR NUMERO '+i;a.campana_dominante='CARTERA '+(i%15);big.por_asesor.push(a)}
  S.trescientos=big;
  // vacío
  const vac=clon(real);vac.por_asesor=[];vac.por_cartera=[];S.vacio=vac;
  // campos nulos / faltantes
  const nul=clon(real);nul.kpis=[];delete nul.extras;delete nul.semana;nul.serie_mensual=[];nul.por_cartera_semana=[];
  nul.por_asesor=nul.por_asesor.map((a,i)=>i%3?a:{login:a.login});S.nulos=nul;
  // nombres larguísimos / caracteres raros
  const lar=clon(real);lar.por_asesor.forEach((a,i)=>{if(i<5)a.nombre='<b>MARÍA JOSÉ ÑÚÑEZ DE LA CONCEPCIÓN Y BARRIENTOS SALAZAR</b> "&\''+i});S.largos=lar;
  // un solo asesor
  const uno=clon(real);uno.por_asesor=[real.por_asesor[0]];S.uno=uno;
  return S;
}

async function correr(nombre,data,opts){
  opts=opts||{};
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const ctx=await b.newContext({viewport:opts.vp||{width:1400,height:850},deviceScaleFactor:1});
  const p=await ctx.newPage();
  const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
  await p.route('**/api/inter-atc.json',async r=>{
    if(opts.falla)return r.fulfill({status:500,body:'boom'});
    if(opts.fallaPrimera&&!opts._ya){opts._ya=1;return r.fulfill({status:503,body:'x'})}
    if(opts.lento)await new Promise(x=>setTimeout(x,opts.lento));
    if(opts.basura)return r.fulfill({status:200,contentType:'application/json',body:'{no es json'});
    r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});
  });
  if(opts.sinStorage)await p.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new Error('bloqueado')}})});
  const t0=Date.now();await p.goto(PAGE);await p.waitForTimeout(opts.espera||8000);
  const res={nombre,cargaMs:Date.now()-t0};
  try{res.info=await p.evaluate(()=>window.__piso&&window.__piso())}catch(e){res.info='sin __piso'}
  res.toast=await p.evaluate(()=>{const t=document.getElementById('toast');return t.style.display==='none'?'(oculto)':t.textContent});
  if(opts.acciones){try{await opts.acciones(p,res)}catch(e){errs.push('BLOQUEO UI: '+e.message.split('\n').filter(l=>l.includes('intercepts')||l.includes('waiting for locator')).slice(0,2).join(' / '))}}
  res.errs=errs;
  await p.screenshot({path:OUT+'/'+nombre+'.png'});
  await b.close();
  return res;
}

async function golpes(p,res){
  // Ráfaga de cambios. Se llama a los botones por DOM (sin esperar estabilidad
  // de cuadros) y se mide cuánto tarda cada acción en el hilo principal:
  // así se detecta un bloqueo real y no la lentitud del render sin GPU.
  const r=await p.evaluate(async()=>{
    const camps=[...document.querySelectorAll('#fCampana option')].map(o=>o.value),s=document.getElementById('fCampana');let max=0,n=0;
    const med=f=>{const t=performance.now();f();const d=performance.now()-t;max=Math.max(max,d);n++};
    for(let i=0;i<40;i++){
      med(()=>{s.value=camps[i%camps.length];s.onchange()});
      for(const [k,id] of [[3,'bProy'],[4,'bDiag'],[5,'bMis'],[6,'bCentrar']])if(i%k===0)med(()=>document.getElementById(id).click());
      if(i%7===0)med(()=>dispatchEvent(new Event('resize')));
      await new Promise(r=>setTimeout(r,60));
    }
    s.value='';s.onchange();return {acciones:n,maxMs:Math.round(max)};
  });
  res.golpes=r;if(r.maxMs>500)throw new Error('acción lenta: '+r.maxMs+' ms');
  await p.waitForTimeout(1500);
  res.trasGolpes=await p.evaluate(()=>window.__piso());
  // y al final un clic real con el mouse, con margen para el render sin GPU
  await p.click('#bDiag',{timeout:20000});
}
async function largo(p,res){
  // simula uso prolongado: x8 y 90 s reales
  /* la velocidad solo existe en repetición: uso prolongado en vivo */
  const muestras=[];
  for(let i=0;i<6;i++){await p.waitForTimeout(15000);muestras.push(await p.evaluate(()=>Object.assign(window.__piso(),{heap:performance.memory?Math.round(performance.memory.usedJSHeapSize/1e6):null,dom:document.getElementsByTagName('*').length})))}
  res.muestras=muestras;
}

(async()=>{
  const S=escenarios(),out=[];
  out.push(await correr('real',S.real));
  out.push(await correr('trescientos',S.trescientos,{espera:15000}));
  out.push(await correr('vacio',S.vacio));
  out.push(await correr('nulos',S.nulos,{acciones:async(p,res)=>{await p.click('#bDiag',{timeout:15000});for(const t of ['duele','confia','apoyo','misiones','kpis']){await p.click('#diag [data-tab="'+t+'"]');await p.waitForTimeout(200)}await p.selectOption('#fCampana',{index:1});await p.waitForTimeout(1500);await p.click('#bProy',{timeout:15000});await p.waitForTimeout(1500);}}));
  out.push(await correr('largos',S.largos,{acciones:async(p)=>{await p.click('#bCentrar',{timeout:15000});await p.waitForTimeout(800)}}));
  out.push(await correr('uno',S.uno,{acciones:async(p)=>{await p.selectOption('#fCampana',{index:1});await p.waitForTimeout(1500);await p.click('#bDiag',{timeout:15000});await p.waitForTimeout(500)}}));
  out.push(await correr('falla500',S.real,{falla:true,espera:3000}));
  out.push(await correr('basura',S.real,{basura:true,espera:3000}));
  out.push(await correr('lento',S.real,{lento:6000,espera:3000}));
  out.push(await correr('sinStorage',S.real,{sinStorage:true,acciones:async(p)=>{await p.click('#bDiag',{timeout:15000});await p.click('#diag [data-tab="duele"]',{timeout:15000});await p.locator('#diag [data-rev]').first().click();await p.waitForTimeout(300)}}));
  out.push(await correr('celular',S.real,{vp:{width:390,height:780},acciones:async(p)=>{await p.click('#bDiag',{timeout:15000});await p.waitForTimeout(500)}}));
  out.push(await correr('golpes',S.real,{acciones:golpes}));
  out.push(await correr('largo',S.real,{acciones:largo,espera:6000}));
  // falla y luego se recupera con el reintento
  out.push(await correr('recupera',S.real,{fallaPrimera:true,espera:22000}));
  SRV.close();
  fs.writeFileSync(OUT+'/resultado.json',JSON.stringify(out,null,1));
  out.forEach(r=>console.log('\n### '+r.nombre+' ('+r.cargaMs+' ms)\n info: '+JSON.stringify(r.info)+'\n toast: '+r.toast+(r.golpes?'\n golpes: '+JSON.stringify(r.golpes):'')+(r.trasGolpes?'\n tras golpes: '+JSON.stringify(r.trasGolpes):'')+(r.muestras?'\n muestras: '+r.muestras.map(m=>'['+m.calls+' calls, '+m.burbujas+' burb, '+m.charlas+' charlas, cam '+m.caminando+', heap '+m.heap+' MB, dom '+m.dom+', tex '+m.texs+']').join(' '):'')+'\n errores: '+(r.errs.length?r.errs.slice(0,6).join(' || '):'ninguno')));
})();
