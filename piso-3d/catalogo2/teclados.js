/* Catálogo de TECLADOS para el piso 3D simulador (Inter + GMF + TikTok + Total Play).
   Objetos de escritorio: cada build(c) devuelve un THREE.Group con la base en y=0
   (superficie del escritorio), centrado en x=0, +z hacia el asesor.
   Ancho típico 0.9–1.75, fondo 0.45–0.65, alto ~0.1 (misma escala que los 13
   objetos desbloqueables actuales: monitor2 1×.65, taza r=.13; el escritorio
   mide 2.4 de ancho, así que cabe teclado + mouse + teléfono).
   El consumidor (ponerObjetos) debe colocarlos a la altura 'sup' de cada
   escritorio (hay escritorios con sup distinto: pie 1.6, infantil .95),
   no a una y fija. Patrón igual que piso-3d/catalogo/accesorios.js:
   IIFE, THREE global, low-poly, MeshStandardMaterial, geometría original.
   Investigación: Roblox (teclados RGB 60%/TKL, combos), The Sims 4 (sets de
   oficina), Habbo / Animal Crossing / Gacha (clutter de escritorio),
   guías de tipos (mecánico, membrana, chiclet, split, ortolineal,
   40%/60%/65%/75%/TKL/full-size, proyección, enrollable). Nada copiado. */
(function(){
var T=THREE;
function M(c){return new T.MeshStandardMaterial({color:c,roughness:.8});}
function ME(c,e){return new T.MeshStandardMaterial({color:c,roughness:.4,emissive:e,emissiveIntensity:.9});}
function MT(c){return new T.MeshStandardMaterial({color:c,roughness:.3,transparent:true,opacity:.55});}
function G(){return new T.Group();}
function mesh(g,geo,c,x,y,z,rx,ry,rz){var m=new T.Mesh(geo,c.isMaterial?c:M(c));m.position.set(x||0,y||0,z||0);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;}
function box(g,w,h,d,c,x,y,z,rx,ry,rz){return mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);}
function cyl(g,rt,rb,h,s,c,x,y,z,rx,ry,rz){return mesh(g,new T.CylinderGeometry(rt,rb,h,s),c,x,y,z,rx,ry,rz);}
function tor(g,r,t,c,x,y,z,rx,ry,rz,arc,seg){return mesh(g,new T.TorusGeometry(r,t,6,seg||16,arc||Math.PI*2),c,x,y,z,rx,ry,rz);}
function sph(g,r,c,x,y,z,ws,hs){return mesh(g,new T.SphereGeometry(r,ws||8,hs||6),c,x,y,z);}
function mez(o1,o2){var o={};for(var k in o1)o[k]=o1[k];for(var k2 in o2)o[k2]=o2[k2];return o;}

/* ---------- una tecla ---------- */
function tecla(g,x,z,kw,kd,o,col){
  var h=o.alta?.1:o.baja?.035:.06, y0=o.top||.06;
  if(o.redonda){cyl(g,kw/2,kw/2,h,10,col,x,y0+h/2,z);}
  else if(o.burbuja){var s=sph(g,kw/2,col,x,y0+h/2,z,10,6);s.scale.y=.65;}
  else if(o.transp){box(g,kw,h,kd,MT(col),x,y0+h/2,z);}
  else box(g,kw,h,kd,col,x,y0+h/2,z);
}
/* ---------- rejilla cols x filas (sin la fila de espacio) ---------- */
function rejilla(g,x0,z0,cols,filas,kw,kd,o){
  var gap=o.gap||.01;
  for(var r=0;r<filas;r++){
    var z=z0+r*(kd+gap);
    var off=(o.escalon===false)?0:((r%2)?kw*.28:0);
    for(var i=0;i<cols;i++){
      var x=x0+off+i*(kw+gap);
      var col=o.key;
      if(o.keyCols)col=o.keyCols[i%o.keyCols.length];
      if(o.acentos&&o.acentos[r+':'+i])col=o.acc;
      tecla(g,x,z,kw,kd,o,col);
      if(o.braille&&r===2){sph(g,.008,0x222222,x-.018,(o.top||.06)+(o.alta?.1:.06)+.004,z);sph(g,.008,0x222222,x+.018,(o.top||.06)+(o.alta?.1:.06)+.004,z);}
    }
  }
}
/* ---------- fila inferior con espacio ---------- */
function filaEspacio(g,x0,z,cols,kw,kd,o){
  var gap=o.gap||.01, h=o.alta?.1:o.baja?.035:.06, top=o.top||.06;
  var x=x0;
  for(var i=0;i<3;i++){tecla(g,x,z,kw,kd,o,o.key);x+=kw+gap;}
  var nEsp=cols-6, sw=nEsp*kw+(nEsp-1)*gap;
  if(o.espacioDoble){
    var sw2=(sw-gap)/2;
    box(g,sw2,h,kd,o.key,x+sw2/2,top+h/2,z);
    box(g,sw2,h,kd,o.acc,x+sw2+gap+sw2/2,top+h/2,z);
  }else{
    box(g,sw,h,kd,o.espCol||o.key,x+sw/2,top+h/2,z);
  }
  x+=sw+gap;
  for(var j=0;j<3;j++){tecla(g,x,z,kw,kd,o,o.key);x+=kw+gap;}
}
/* ---------- cable trasero ---------- */
function cable(g,x,y,z,o){
  if(o.cable==='espiral'){for(var i=0;i<3;i++){tor(g,.045,.008,0x222222,x,y,z-.07-i*.09);}}
  else{var cs=o.cable==='trenzado'?[0x222222,0x888888]:[0x222222];
    for(var j=0;j<4;j++){cyl(g,.012,.012,.13,6,cs[j%cs.length],x+(j%2?.02:-.02),y,z-.08-j*.11,Math.PI/2-.12,0,0);}}
}
/* ---------- constructor principal ---------- */
function tecladoBase(g,o){
  o=o||{};
  var gap=o.gap!=null?o.gap:.01, kw=o.kw||.07, kd=o.kd||.075;
  var cols=o.cols||14, filas=o.filas||4;
  var key=o.key!=null?o.key:0xe8e8e8, acc=o.acc||0xff8a3d;
  var col=o.col!=null?o.col:0x2a2a33;
  var top=o.cuerpoH||.06;
  o.top=top; o.key=key; o.acc=acc; o.gap=gap; o.kw=kw; o.kd=kd;
  var macroW=o.macro?(kw+gap+.04):0;
  var numW=o.numpad?(4*(kw+gap)+.05):0;
  var fleW=o.flechasBloque?(3*(kw+gap)+.04):0;
  var W=cols*(kw+gap)+macroW+numW+fleW+.1;
  var D=(filas+1)*(kd+gap)+.14;
  var mat=o.transparente?MT(col):(o.metal?new T.MeshStandardMaterial({color:col,roughness:.35,metalness:.6}):col);
  box(g,W,top,D,mat,0,top/2,0);
  if(o.rgb)box(g,W+.02,.014,D+.02,ME(0x111111,o.rgbCol||0x00ff88),0,.008,0);
  if(o.tiras){var e=ME(0x111111,o.rgbCol||0xff00aa);box(g,W+.015,.012,.02,e,0,.02,-D/2-.004);box(g,W+.015,.012,.02,e,0,.02,D/2+.004);}
  var x0=-W/2+.05+macroW, z0=-D/2+.07;
  if(o.placa)box(g,cols*(kw+gap),.012,filas*(kd+gap),acc,x0+cols*(kw+gap)/2,top+.006,z0+filas*(kd+gap)/2);
  rejilla(g,x0,z0,cols,filas,kw,kd,o);
  filaEspacio(g,x0,z0+filas*(kd+gap),cols,kw,kd,o);
  if(o.macro){for(var m=0;m<5;m++){box(g,kw,o.alta?.1:.06,kd,acc,-W/2+.05+kw/2,top+(o.alta?.1:.06)/2,z0+m*(kd+gap));}}
  if(o.flechasBloque){
    var ax=x0+cols*(kw+gap)+.02;
    tecla(g,ax+kw+gap,z0+(filas-2)*(kd+gap),kw,kd,o,key);
    tecla(g,ax,z0+(filas-1)*(kd+gap),kw,kd,o,key);
    tecla(g,ax+kw+gap,z0+(filas-1)*(kd+gap),kw,kd,o,key);
    tecla(g,ax+2*(kw+gap),z0+(filas-1)*(kd+gap),kw,kd,o,key);
  }
  if(o.numpad){
    var nx=x0+cols*(kw+gap)+fleW+.02;
    for(var r=0;r<5;r++){for(var i2=0;i2<4;i2++){tecla(g,nx+i2*(kw+gap),z0+r*(kd+gap),kw,kd,o,(r===0&&i2===3)?acc:key);}}
  }
  if(o.rueda){cyl(g,.06,.06,.025,16,0x888888,W/2-.12,top+.03,-D/2+.09,0,0,Math.PI/2);}
  if(o.perilla){cyl(g,.05,.05,.06,12,new T.MeshStandardMaterial({color:0xcccccc,roughness:.3,metalness:.7}),W/2-.12,top+.03,-D/2+.09);box(g,.012,.02,.012,0x222222,W/2-.12,top+.065,-D/2+.05);}
  if(o.pantalla){box(g,.28,.02,.14,0x111111,W/2-.3,top+.01,-D/2+.13);box(g,.24,.006,.1,ME(0x001122,0x00ccff),W/2-.3,top+.022,-D/2+.13);}
  if(o.trackball){tor(g,.085,.012,0x222222,W/2-.17,top+.01,D/2-.2,Math.PI/2,0,0);sph(g,.07,0x334455,W/2-.17,top+.05,D/2-.2,12,8);}
  if(o.touchpad){box(g,.42,.012,.28,0x111111,W/2-.3,top+.006,D/2-.22);}
  if(o.reposa){box(g,W,.025,.14,o.reposaCol||0x333333,0,.012,D/2+.08);}
  if(o.cable){cable(g,0,top*.6,-D/2,o);}
  if(o.receptor){box(g,.06,.02,.12,0x222222,0,top+.01,-D/2-.04);sph(g,.012,ME(0x111111,0x00ff00),0,top+.02,-D/2-.1,6,4);}
  if(o.antena){cyl(g,.008,.008,.14,6,0x222222,W/2-.1,top+.07,-D/2+.06);sph(g,.02,ME(0x111111,0x0088ff),W/2-.1,top+.15,-D/2+.06,8,6);}
  if(o.solar){box(g,.5,.012,.12,0x0a2a5a,0,top+.006,-D/2+.08);box(g,.5,.004,.012,0x88aaff,0,top+.013,-D/2+.08);}
  if(o.multimedia){for(var mi=0;mi<4;mi++){cyl(g,.035,.035,.02,10,0x333333,-W/2+.15+mi*.13,top+.01,-D/2+.08);}}
  if(o.palancas){box(g,.02,.18,.02,0x666666,-W/2-.02,top+.09,-D/2+.1);box(g,.02,.18,.02,0x666666,W/2+.02,top+.09,-D/2+.1);cyl(g,.05,.05,W,10,0xdddddd,0,top+.05,-D/2-.03,0,0,Math.PI/2);}
  if(o.remaches){[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(s){sph(g,.015,0xd4af37,s[0]*(W/2-.04),top+.005,s[1]*(D/2-.04),6,4);});}
  if(o.bandera){box(g,.05,.1,.01,0x0000cc,-W/2+.12,top+.05,-D/2+.02);box(g,.05,.1,.01,0xffffff,-W/2+.18,top+.05,-D/2+.02);box(g,.05,.1,.01,0xcc0000,-W/2+.24,top+.05,-D/2+.02);}
  if(o.logo){box(g,.2,.012,.08,ME(0x111111,o.rgbCol||0x00ff88),0,top+.006,-D/2+.07);}
  if(o.pulgares){box(g,.16,.06,.12,acc,W/2-.22,top+.03,D/2-.12);box(g,.12,.06,.12,key,W/2-.42,top+.03,D/2-.12);}
}
/* ---------- mitades para split / curvo ---------- */
function mitad(g,x,z,rotY,rotZ,o){
  var s=G(); s.position.set(x,0,z); s.rotation.y=rotY; if(rotZ)s.rotation.z=rotZ;
  tecladoBase(s,o); g.add(s);
}
/* ---------- especiales que no usan tecladoBase ---------- */
function streamKB(g){
  box(g,.75,.05,.5,0x1a1a22,0,.025,0);
  var cols=[0xff006e,0x3a86ff,0x06d6a0,0xffbe0b,0x8338ec];
  for(var r=0;r<3;r++)for(var i=0;i<5;i++){
    var x=-.3+i*.15, z=-.15+r*.15;
    box(g,.12,.05,.12,0x222222,x,.05,z);
    box(g,.1,.012,.1,ME(0x111111,cols[(r*5+i)%5]),x,.08,z);
  }
}
function proyeccionKB(g){
  box(g,.5,.05,.2,0x222222,0,.025,0);
  cyl(g,.05,.05,.03,12,0x111111,0,.065,-.05,Math.PI/2);
  box(g,1.2,.004,.45,MT(0x88ccff),0,.012,.35);
  var e=ME(0x001122,0x00ccff);
  for(var i=0;i<5;i++)box(g,1.15,.006,.008,e,0,.016,.16+i*.09);
  for(var j=0;j<8;j++)box(g,.008,.006,.42,e,-.5+j*.14,.016,.35);
}
function virtualKB(g){
  box(g,.4,.04,.16,0x222222,0,.02,0);
  box(g,1.1,.004,.4,ME(0x001122,0x00ffcc),0,.012,.3);
  for(var r=0;r<3;r++)for(var i=0;i<5;i++){box(g,.14,.02,.08,MT(0x66ffcc),-.4+i*.2,.16,-.05+r*.12);}
  box(g,.04,.12,.04,ME(0x111111,0x00ffcc),-.55,.08,0);
  box(g,.04,.12,.04,ME(0x111111,0x00ffcc),.55,.08,0);
}
function enrollableKB(g){
  box(g,1.4,.02,.5,0x333333,0,.01,0);
  cyl(g,.055,.055,.5,12,0x222222,-.72,.055,0,Math.PI/2,0,0);
  cyl(g,.055,.055,.5,12,0x222222,.72,.055,0,Math.PI/2,0,0);
  for(var r=0;r<4;r++)for(var i=0;i<12;i++){box(g,.07,.012,.06,0xdddddd,-.44+i*.08,.025,-.16+r*.085);}
}
function plegableKB(g){
  var a=G(); a.position.set(-.4,0,0); a.rotation.z=.07; tecladoBase(a,{cols:7,filas:4}); g.add(a);
  var b=G(); b.position.set(.4,0,0); b.rotation.z=-.07; tecladoBase(b,{cols:7,filas:4}); g.add(b);
  cyl(g,.03,.03,.5,8,0x888888,0,.05,0,Math.PI/2,0,0);
}
function numpadExtraKB(g){
  tecladoBase(g,{cols:14,filas:4});
  var n=G(); n.position.set(1.0,0,0);
  box(n,.36,.06,.5,0x2a2a33,0,.03,0);
  for(var r=0;r<5;r++)for(var i=0;i<4;i++){tecla(n,-.12+i*.08,-.16+r*.085,.07,.068,{top:.06,key:0xe8e8e8},0xe8e8e8);}
  g.add(n);
}

/* ---------- catálogo ---------- */
var L=[];
function K(id,nom,fn){L.push({id:id,nom:nom,cat:'teclado',ancla:'escritorio',build:fn});}

/* ----- LAYOUTS (tamaño y forma) ----- */
K('teclado_completo','Teclado completo 104 teclas',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,numpad:true});return g;});
K('teclado_tkl','Teclado TKL 87 teclas',function(c){var g=G();tecladoBase(g,{cols:14,filas:4});return g;});
K('teclado_60','Teclado compacto 60%',function(c){var g=G();tecladoBase(g,{cols:12,filas:4});return g;});
K('teclado_65','Teclado compacto 65%',function(c){var g=G();tecladoBase(g,{cols:13,filas:4});return g;});
K('teclado_75','Teclado compacto 75%',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,multimedia:true});return g;});
K('teclado_96','Teclado 96% compacto',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,numpad:true,acc:0x3a86ff});return g;});
K('teclado_1800','Teclado layout 1800',function(c){var g=G();tecladoBase(g,{cols:12,filas:4,numpad:true,flechasBloque:true});return g;});
K('teclado_40','Teclado mini 40%',function(c){var g=G();tecladoBase(g,{cols:10,filas:3,escalon:false});return g;});
K('teclado_ortolineal','Teclado ortolineal',function(c){var g=G();tecladoBase(g,{cols:12,filas:4,escalon:false});return g;});
K('teclado_dividido','Teclado dividido split',function(c){var g=G();mitad(g,-.38,0,.12,0,{cols:7,filas:4});mitad(g,.38,0,-.12,0,{cols:7,filas:4});return g;});
K('teclado_dividido_angulo','Teclado dividido en ángulo',function(c){var g=G();mitad(g,-.40,0,.25,0,{cols:7,filas:4});mitad(g,.40,0,-.25,0,{cols:7,filas:4});return g;});
K('teclado_curvo','Teclado curvo ergonómico',function(c){var g=G();mitad(g,-.38,0,.1,.16,{cols:7,filas:4});mitad(g,.38,0,-.1,-.16,{cols:7,filas:4});return g;});
K('teclado_una_mano','Teclado de una mano',function(c){var g=G();tecladoBase(g,{cols:5,filas:4,pulgares:true,acc:0xff006e});return g;});

/* ----- SWITCHES Y TECLAS ----- */
K('teclado_mecanico_rgb','Teclado mecánico RGB',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,alta:true,rgb:true});return g;});
K('teclado_mecanico_clicky','Teclado mecánico clicky',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,alta:true,placa:true,cable:'recto'});return g;});
K('teclado_mecanico_lineal','Teclado mecánico lineal',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,alta:true,key:0xcccccc,acc:0x06d6a0});return g;});
K('teclado_membrana','Teclado de membrana',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,numpad:true,baja:true,key:0xbbbbbb});return g;});
K('teclado_chiclet','Teclado chiclet de laptop',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,baja:true,gap:.02,key:0xf0f0f0});return g;});
K('teclado_burbuja','Teclado de teclas burbuja',function(c){var g=G();tecladoBase(g,{cols:13,filas:4,burbuja:true,key:0xffd166});return g;});
K('teclado_teclas_altas','Teclado de teclas altas',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,alta:true,key:0xdddddd});return g;});
K('teclado_teclas_bajas','Teclado de teclas bajas',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,numpad:true,baja:true});return g;});
K('teclado_optico','Teclado óptico translúcido',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,transp:true,placa:true,acc:0x00ccff});return g;});
K('teclado_hall_effect','Teclado de efecto Hall',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,alta:true,placa:true,rgb:true,rgbCol:0xff00aa,acc:0xff00aa});return g;});
K('teclado_topre','Teclado híbrido Topre',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,baja:true,key:0xe8e0d0,acc:0x8b5a2b});return g;});

/* ----- CONECTIVIDAD Y FORMAS ESPECIALES ----- */
K('teclado_inalambrico','Teclado inalámbrico',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,receptor:true});return g;});
K('teclado_bluetooth','Teclado bluetooth',function(c){var g=G();tecladoBase(g,{cols:13,filas:4,antena:true});return g;});
K('teclado_cable_trenzado','Teclado de cable trenzado',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,numpad:true,cable:'trenzado'});return g;});
K('teclado_cable_espiral','Teclado de cable en espiral',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,cable:'espiral'});return g;});
K('teclado_plegable','Teclado plegable',function(c){var g=G();plegableKB(g);return g;});
K('teclado_enrollable','Teclado enrollable de silicona',function(c){var g=G();enrollableKB(g);return g;});
K('teclado_proyeccion','Teclado de proyección láser',function(c){var g=G();proyeccionKB(g);return g;});
K('teclado_virtual','Teclado virtual holográfico',function(c){var g=G();virtualKB(g);return g;});

/* ----- FUNCIONES EXTRA ----- */
K('teclado_reposamunecas','Teclado con reposamuñecas',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,numpad:true,reposa:true});return g;});
K('teclado_reposamunecas_madera','Teclado con reposamuñecas de madera',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,reposa:true,reposaCol:0x8b5a2b});return g;});
K('teclado_rueda_volumen','Teclado con rueda de volumen',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,rueda:true});return g;});
K('teclado_perilla','Teclado con perilla metálica',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,perilla:true});return g;});
K('teclado_pantalla','Teclado con pantalla OLED',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,pantalla:true});return g;});
K('teclado_macros','Teclado con teclas macro',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,macro:true});return g;});
K('teclado_trackball','Teclado con trackball',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,trackball:true});return g;});
K('teclado_touchpad','Teclado con touchpad',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,touchpad:true});return g;});
K('teclado_multimedia','Teclado con teclas multimedia',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,numpad:true,multimedia:true});return g;});
K('teclado_numpad_extra','Teclado con pad numérico aparte',function(c){var g=G();numpadExtraKB(g);return g;});
K('teclado_stream','Teclado de stream 15 teclas',function(c){var g=G();streamKB(g);return g;});
K('teclado_solar','Teclado con panel solar',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,solar:true});return g;});
K('teclado_luces_laterales','Teclado con luces laterales',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,tiras:true,rgbCol:0x00ccff});return g;});
K('teclado_retroiluminado','Teclado retroiluminado blanco',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,rgb:true,rgbCol:0xffffff,key:0xf5f5f5});return g;});
K('teclado_rgb_arcoiris','Teclado RGB arcoíris',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,numpad:true,rgb:true,tiras:true,rgbCol:0xff00aa,keyCols:[0xff006e,0xffbe0b,0x06d6a0,0x3a86ff,0x8338ec]});return g;});

/* ----- ESTILOS ----- */
K('teclado_retro','Teclado retro beige años 80',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,numpad:true,col:0xd8cdb4,key:0xf5efe0,acc:0xe07b39,cable:'recto'});return g;});
K('teclado_maquina_escribir','Teclado estilo máquina de escribir',function(c){var g=G();tecladoBase(g,{cols:13,filas:4,redonda:true,col:0x2b2b2b,key:0xf5efe0,palancas:true});return g;});
K('teclado_madera','Teclado de madera',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,col:0x8b5a2b,col2:0x5a3a1a,key:0xf5efe0,acc:0x8b5a2b});return g;});
K('teclado_transparente','Teclado transparente',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,transparente:true,transp:true,key:0xdddddd});return g;});
K('teclado_metal','Teclado de aluminio',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,metal:true,col:0xb8b8c0,key:0x222222,acc:0x888888});return g;});
K('teclado_blanco','Teclado blanco minimalista',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,baja:true,col:0xffffff,key:0xffffff,acc:0xdddddd});return g;});
K('teclado_negro','Teclado negro mate',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,numpad:true,alta:true,col:0x111111,key:0x222222,acc:0x444444});return g;});
K('teclado_rosa','Teclado rosa pastel',function(c){var g=G();tecladoBase(g,{cols:13,filas:4,redonda:true,col:0xffb6c1,key:0xffe4ec,acc:0xff69b4});return g;});
K('teclado_azul','Teclado azul de teclas altas',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,alta:true,col:0x1e4f9c,key:0xdbeafe,acc:0x3a86ff});return g;});
K('teclado_verde','Teclado verde dividido',function(c){var g=G();mitad(g,-.38,0,.12,0,{cols:7,filas:4,acc:0x06d6a0});mitad(g,.38,0,-.12,0,{cols:7,filas:4,acc:0x06d6a0});return g;});
K('teclado_amarillo','Teclado amarillo con enter gigante',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,col:0xffd166,key:0xfff3c4,acc:0xffb703,espCol:0xffb703});return g;});
K('teclado_morado','Teclado morado con perilla',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,perilla:true,col:0x6a1fb5,key:0xe9d5ff,acc:0x8338ec});return g;});
K('teclado_gamer','Teclado gamer con logo',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,macro:true,rgb:true,logo:true,alta:true});return g;});
K('teclado_infantil','Teclado infantil de colores',function(c){var g=G();tecladoBase(g,{cols:12,filas:4,keyCols:[0xff595e,0xffca3a,0x8ac926,0x1982c4,0x6a4c93]});return g;});
K('teclado_pastel','Teclado pastel chiclet',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,baja:true,gap:.02,keyCols:[0xffd6e0,0xc8e6ff,0xd8f3dc,0xfff1c4,0xe7c6ff]});return g;});
K('teclado_neon','Teclado neón',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,tiras:true,rgb:true,rgbCol:0x00ffcc,key:0x111111,acc:0x00ffcc});return g;});
K('teclado_steampunk','Teclado steampunk',function(c){var g=G();tecladoBase(g,{cols:13,filas:4,redonda:true,remaches:true,col:0x8b6f3a,key:0xd9b380,acc:0xd4af37});return g;});
K('teclado_cyberpunk','Teclado cyberpunk',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,tiras:true,rgb:true,rgbCol:0xff00aa,col:0x0a0a14,key:0x1a1a2e,acc:0xff00aa});return g;});
K('teclado_minimalista','Teclado ultra minimalista',function(c){var g=G();tecladoBase(g,{cols:13,filas:4,baja:true,col:0xeeeeee,key:0xeeeeee,acc:0xeeeeee});return g;});
K('teclado_naranja','Teclado naranja con reposamuñecas',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,reposa:true,col:0xe36414,key:0xffe8cc,acc:0xe36414});return g;});

/* ----- ESPECIALES ----- */
K('teclado_braille','Teclado braille',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,braille:true,key:0xf5f5f5});return g;});
K('teclado_gigante','Teclado gigante decorativo',function(c){var g=G();var s=G();tecladoBase(s,{cols:14,filas:4,numpad:true});s.scale.set(1.35,1.35,1.35);g.add(s);return g;});
K('teclado_portatil','Teclado de laptop con trackpad',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,cuerpoH:.035,baja:true});box(g,.55,.01,.28,0x111111,0,.04,.45);return g;});
K('teclado_tablet','Teclado para tablet con soporte',function(c){var g=G();tecladoBase(g,{cols:12,filas:4,cuerpoH:.035,baja:true});box(g,.9,.02,.5,0x333333,0,.2,-.5,-.5,0,0);return g;});
K('teclado_dvorak','Teclado layout Dvorak',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,espacioDoble:true,acentos:{'2:3':1,'2:4':1,'2:5':1,'2:6':1,'2:7':1,'2:8':1,'2:9':1,'2:10':1}});return g;});
K('teclado_azerty','Teclado layout AZERTY',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,bandera:true,acentos:{'1:0':1,'1:1':1,'1:2':1,'1:3':1}});return g;});
K('teclado_silencioso','Teclado silencioso de oficina',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,numpad:true,baja:true,key:0xcccccc,acc:0x888888});return g;});
K('teclado_viaje','Teclado de viaje mini',function(c){var g=G();tecladoBase(g,{cols:11,filas:3,baja:true});return g;});
K('teclado_ergonomico_ola','Teclado ergonómico de ola',function(c){var g=G();mitad(g,-.38,0,.08,.12,{cols:7,filas:4});mitad(g,.38,0,-.08,-.12,{cols:7,filas:4});return g;});
K('teclado_doble','Teclado doble con cable',function(c){var g=G();mitad(g,-.42,0,0,0,{cols:6,filas:4});mitad(g,.42,0,0,0,{cols:6,filas:4});cable(g,0,.04,-.3,{cable:'recto'});return g;});
K('teclado_resistente_agua','Teclado resistente al agua',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,baja:true,col:0x1a3a5a,key:0x9fc3e0,acc:0x00ccff});return g;});
K('teclado_fosforescente','Teclado fosforescente',function(c){var g=G();tecladoBase(g,{cols:14,filas:4,rgb:true,rgbCol:0x39ff14,key:0x0a1a0a,acc:0x39ff14});return g;});

window.CATALOGO_TECLADOS=L;
})();
