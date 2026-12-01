/* superficie-kit.js — motor isométrico ligero para la galería LifeFX (ronda 2, ángulo 35).
   SVG puro, sin WebGL ni librerías. Misma proyección que barras-3d (ronda 1):
   rotación alrededor del eje vertical (theta), arrastre con el mouse, balanceo
   suave cuando está quieto, pausa con pestaña oculta, respeta prefers-reduced-motion.
   Datos de ejemplo deterministas, genéricos, sin cifras reales. */
(function(){
  var NS='http://www.w3.org/2000/svg';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

  function shade(col,f){ /* acepta '#rrggbb' o 'rgb(r,g,b)' */
    var m=/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/.exec(col);
    var r,g,b;
    if(m){ r=+m[1]; g=+m[2]; b=+m[3]; }
    else { var n=parseInt(col.slice(1),16); r=n>>16&255; g=n>>8&255; b=n&255; }
    function c(v){return Math.max(0,Math.min(255,Math.round(v*f)));}
    return 'rgb('+c(r)+','+c(g)+','+c(b)+')';}

  /* rampa de la galería: azul marino → azul → turquesa → verde → ámbar → naranja */
  var STOPS=[[13,35,64],[42,120,214],[20,184,212],[27,175,122],[237,161,0],[235,104,52]];
  function ramp(t){t=Math.max(0,Math.min(1,t));var x=t*(STOPS.length-1),i=Math.min(STOPS.length-2,Math.floor(x)),f=x-i;
    var a=STOPS[i],b=STOPS[i+1];
    return 'rgb('+Math.round(a[0]+(b[0]-a[0])*f)+','+Math.round(a[1]+(b[1]-a[1])*f)+','+Math.round(a[2]+(b[2]-a[2])*f)+')';}
  /* rampa cálida (segunda superficie): crema → ámbar → naranja → terracota */
  var STOPS_W=[[253,230,138],[245,158,11],[235,104,52],[154,52,18]];
  function rampWarm(t){t=Math.max(0,Math.min(1,t));var x=t*(STOPS_W.length-1),i=Math.min(STOPS_W.length-2,Math.floor(x)),f=x-i;
    var a=STOPS_W[i],b=STOPS_W[i+1];
    return 'rgb('+Math.round(a[0]+(b[0]-a[0])*f)+','+Math.round(a[1]+(b[1]-a[1])*f)+','+Math.round(a[2]+(b[2]-a[2])*f)+')';}

  function gauss(cx,cy,sx,sy,amp){return function(x,y){var dx=(x-cx)/sx,dy=(y-cy)/sy;return amp*Math.exp(-(dx*dx+dy*dy));};}
  function makeMatrix(cols,rows,fn){var m=[];for(var r=0;r<rows;r++){var row=[];for(var c=0;c<cols;c++)row.push(Math.round(fn(c,r)*10)/10);m.push(row);}return m;}
  /* matriz A: 12 × 7 (mes × día) — la comparten superficie, wireframe, contornos, corte y comparadas */
  function matrizA(){var r=mulberry32(11);var g1=gauss(3.2,2.1,2.6,1.8,55),g2=gauss(8.6,4.6,2.2,1.6,48);
    return makeMatrix(12,7,function(c,rr){return Math.max(12,Math.min(98,18+g1(c,rr)+g2(c,rr)+r()*8));});}
  /* matriz B: segundo periodo, para superficies-comparadas */
  function matrizB(){var r=mulberry32(23);var g1=gauss(5.4,3.0,2.8,1.9,50),g2=gauss(9.2,1.8,2.0,1.5,40);
    return makeMatrix(12,7,function(c,rr){return Math.max(10,Math.min(95,16+g1(c,rr)+g2(c,rr)+r()*8));});}
  /* matriz hora: 24 × 7 (hora × día) con pico claro — terreno */
  function matrizHora(){var r=mulberry32(37);var g1=gauss(10.5,3.2,3.4,2.2,62),g2=gauss(17.5,4.8,2.6,1.8,40);
    return makeMatrix(24,7,function(c,rr){return Math.max(8,Math.min(99,14+g1(c,rr)+g2(c,rr)+r()*7));});}
  /* matriz calor: 12 × 12 — mapa-calor-3d */
  function matrizCalor(){var r=mulberry32(51);var g1=gauss(4,4,3.2,3.2,52),g2=gauss(8.5,8,2.8,2.8,44);
    return makeMatrix(12,12,function(c,rr){return Math.max(10,Math.min(98,15+g1(c,rr)+g2(c,rr)+r()*8));});}
  /* matriz voxel: 8 × 8 — voxels-3d */
  function matrizVoxel(){var r=mulberry32(67);var g1=gauss(2.2,2.4,2.0,2.0,55),g2=gauss(5.8,5.6,1.8,1.8,45);
    return makeMatrix(8,8,function(c,rr){return Math.max(10,Math.min(98,16+g1(c,rr)+g2(c,rr)+r()*9));});}

  function el(t,a){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);return e;}
  function poly(pts,fill,op,extra){var p=el('polygon',{points:pts.map(function(q){return q[0].toFixed(1)+','+q[1].toFixed(1);}).join(' '),fill:fill,stroke:'rgba(20,32,51,.20)','stroke-width':'0.6'});
    if(op!==undefined)p.setAttribute('opacity',op);
    if(extra)for(var k in extra)p.setAttribute(k,extra[k]);
    return p;}

  function createScene(svg,tip,opts){
    opts=opts||{};
    var CX=opts.cx||360, CY=opts.cy||225, S=opts.s||20;
    var theta0=opts.theta0!==undefined?opts.theta0:0.785;
    var theta=opts.theta!==undefined?opts.theta:theta0;
    var auto=opts.autoSway!==false && !REDUCED;
    var lastDrag=0, drag=null, raf=null, running=false, t0=performance.now();
    function proj(x,y,z){
      var xr=x*Math.cos(theta)-y*Math.sin(theta), yr=x*Math.sin(theta)+y*Math.cos(theta);
      return [CX+(xr-yr)*0.866*S, CY+(xr+yr)*0.5*S-z*S, xr+yr];
    }
    function clear(){while(svg.firstChild)svg.removeChild(svg.firstChild);}
    function loop(draw){
      function frame(now){
        if(!running)return;
        if(document.hidden){raf=requestAnimationFrame(frame);return;}
        var t=(now-t0)/1000;
        if(auto && now-lastDrag>3000) theta=theta0+0.22*Math.sin(t*0.35);
        draw(now,t);
        raf=requestAnimationFrame(frame);
      }
      running=true; raf=requestAnimationFrame(frame);
    }
    function stop(){running=false; if(raf)cancelAnimationFrame(raf); raf=null;}
    svg.addEventListener('pointerdown',function(e){drag={x:e.clientX,th:theta};try{svg.setPointerCapture(e.pointerId);}catch(_){}});
    svg.addEventListener('pointermove',function(e){
      if(drag){theta=drag.th+(e.clientX-drag.x)*0.008;auto=false;lastDrag=performance.now();}
    });
    svg.addEventListener('pointerup',function(){drag=null;});
    svg.addEventListener('pointerleave',function(){drag=null; if(tip)tip.style.opacity=0;});
    function nearest(items,mx,my,maxD){
      var best=null,bd=maxD*maxD;
      for(var i=0;i<items.length;i++){var d=(items[i].x-mx)*(items[i].x-mx)+(items[i].y-my)*(items[i].y-my);if(d<bd){bd=d;best=items[i];}}
      return best;
    }
    function showTip(x,y,text,rect){
      if(!tip)return; tip.style.opacity=1;
      tip.style.left=(x/720*rect.width+12)+'px';
      tip.style.top=(y/460*rect.height-10)+'px';
      tip.textContent=text;
    }
    function svgPoint(e){var r=svg.getBoundingClientRect();return [(e.clientX-r.left)/r.width*720,(e.clientY-r.top)/r.height*460,r];}
    return {proj:proj,clear:clear,loop:loop,stop:stop,el:el,poly:poly,
      get theta(){return theta;}, setTheta:function(v){theta=v;},
      nearest:nearest,showTip:showTip,svgPoint:svgPoint,reduced:REDUCED};
  }

  /* Marching squares: polilíneas de contorno {nivel, pts:[[x,y],...]} en coords de rejilla.
     Esquinas: a=TL(8) b=TR(4) c=BR(2) d=BL(1). Bordes: T(a-b) R(b-c) B(d-c) L(a-d). */
  function contornos(M,niveles){
    var rows=M.length, cols=M[0].length, out=[];
    niveles.forEach(function(nivel){
      var segs=[];
      for(var r=0;r<rows-1;r++)for(var c=0;c<cols-1;c++){
        var a=M[r][c],b=M[r][c+1],cc=M[r+1][c+1],d=M[r+1][c];
        var idx=0; if(a>nivel)idx|=8; if(b>nivel)idx|=4; if(cc>nivel)idx|=2; if(d>nivel)idx|=1;
        if(idx===0||idx===15)continue;
        function ip(p,q,vp,vq){var t=(nivel-vp)/(vq-vp);return p+(q-p)*t;}
        var T=[ip(c,c+1,a,b),r], R=[c+1,ip(r,r+1,b,cc)], B=[ip(c,c+1,d,cc),r+1], L=[c,ip(r,r+1,a,d)];
        var table={1:[L,B],2:[R,B],3:[L,R],4:[T,R],5:[L,T,R,B],6:[T,B],7:[L,T],8:[L,T],9:[T,B],10:[L,T,R,B],11:[T,R],12:[L,R],13:[R,B],14:[L,B]};
        var pair=table[idx]; if(!pair)continue;
        segs.push([pair[0],pair[1]]);
        if(pair.length===4)segs.push([pair[2],pair[3]]);
      }
      var key=function(p){return p[0].toFixed(3)+','+p[1].toFixed(3);};
      var map={}; segs.forEach(function(s){(map[key(s[0])]=map[key(s[0])]||[]).push(s);(map[key(s[1])]=map[key(s[1])]||[]).push(s);});
      var used=new Set();
      segs.forEach(function(s,si){
        if(used.has(si))return; used.add(si);
        var line=[s[0],s[1]];
        var grow=function(end,atStart){
          for(var k=0;k<300;k++){
            var cands=map[key(end)]||[], done=true;
            for(var j=0;j<cands.length;j++){
              var s2=cands[j], idx2=segs.indexOf(s2);
              if(used.has(idx2))continue;
              used.add(idx2);
              var other=(key(s2[0])===key(end))?s2[1]:s2[0];
              if(atStart)line.unshift(other);else line.push(other);
              end=other;done=false;break;
            }
            if(done)break;
          }
        };
        grow(line[1],false); grow(line[0],true);
        out.push({nivel:nivel,pts:line});
      });
    });
    return out;
  }

  window.FX3={NS:NS,el:el,poly:poly,shade:shade,ramp:ramp,rampWarm:rampWarm,mulberry32:mulberry32,
    matrizA:matrizA,matrizB:matrizB,matrizHora:matrizHora,matrizCalor:matrizCalor,matrizVoxel:matrizVoxel,
    createScene:createScene,contornos:contornos,REDUCED:REDUCED};
})();
