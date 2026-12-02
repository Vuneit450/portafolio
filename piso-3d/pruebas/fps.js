const {chromium}=require('playwright');
(async()=>{
  for(const vp of [{width:390,height:780},{width:1400,height:850}]){
    const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
    const p=await b.newPage({viewport:vp});
    await p.goto('file://'+require('path').resolve(__dirname,'../index.html'));await p.waitForTimeout(20000);
    const fps=await p.evaluate(()=>new Promise(r=>{let n=0;const t0=performance.now();function f(){n++;if(performance.now()-t0<4000)requestAnimationFrame(f);else r(+(n/((performance.now()-t0)/1000)).toFixed(1))}requestAnimationFrame(f)}));
    const t0=Date.now();await p.click('#bDiag',{timeout:60000});const clickMs=Date.now()-t0;
    console.log(vp.width+'x'+vp.height,'fps',fps,'clic',clickMs+' ms',await p.evaluate(()=>window.__calidad||'-'));
    await b.close();
  }
})();
