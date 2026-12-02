/* ---------- CATÁLOGO DE ESCRITORIOS ----------
   Escritorios personalizables para el piso 3D (Three.js procedural,
   low-poly, flatShading). Mismo patrón que catalogo/accesorios.js:
   IIFE que registra window.CATALOGO_ESCRITORIOS con entradas
   {id, nom, cat:'escritorio', ancla:'escena', sup, ancho, fondo, silla, build}.
   Geometría ORIGINAL — inspirada en conceptos de juegos de gestión y
   simulación (Roblox "Build an Office", The Sims 4, Animal Crossing),
   sin copiar assets ni código de ningún juego.

   CONTRATO DE ANCLAJE (mismo marco local que geoEscritorio del piso):
   - Origen en el suelo, centro del escritorio. Frente (+z) = lado del
     avatar/silla. Fondo (-z) = lado del monitor.
   - Superficie de trabajo: y = sup (normal 1.2). Los objetos de
     escritorio (taza, planta, lámpara, trofeo...) van SOBRE y=sup,
     en z entre -1.15 y +0.05, x entre -1.1 y +1.1.
   - Zona del monitor (la pantalla la pone el piso, el escritorio solo
     aporta soporte/respaldo): x en [-.6,.6], y en [1.4,2.1], z ≈ -1.0.
   - Silla / avatar: asiento en (silla.x, silla.y, silla.z); el avatar
     se sienta mirando hacia -z (hacia el monitor). Respaldo de silla
     en z ≈ silla.z + .45.
   - Huella máxima recomendada: ancho ≤ 2.9, fondo ≤ 1.9 (la rejilla del
     piso separa escritorios 3.2 en x y 3.8 en z).
   - build(c) recibe {ropa, ropa2, pelo, piel} (colores hex del asesor)
     y puede usar c.ropa / c.ropa2 como acento; el resto de colores son
     fijos del diseño. Devuelve un THREE.Group. */
(function(){
var T=THREE;
function M(c){return new T.MeshStandardMaterial({color:c,roughness:.8});}
function MG(c){return new T.MeshStandardMaterial({color:c,roughness:.15,metalness:.1,transparent:true,opacity:.45});}
function ME(c){return new T.MeshStandardMaterial({color:c,roughness:.4,emissive:c,emissiveIntensity:.9});}
function G(){return new T.Group();}
function mesh(g,geo,c,x,y,z,rx,ry,rz){var m=new T.Mesh(geo,c.isMaterial?c:M(c));m.position.set(x||0,y||0,z||0);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;}
function box(g,w,h,d,c,x,y,z,rx,ry,rz){return mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);}
function cyl(g,rt,rb,h,s,c,x,y,z,rx,ry,rz){return mesh(g,new T.CylinderGeometry(rt,rb,h,s),c,x,y,z,rx,ry,rz);}
function tor(g,r,t,c,x,y,z,rx,ry,rz,arc,seg){return mesh(g,new T.TorusGeometry(r,t,6,seg||16,arc||Math.PI*2),c,x,y,z,rx,ry,rz);}
function sph(g,r,c,x,y,z,ws,hs){return mesh(g,new T.SphereGeometry(r,ws||8,hs||6),c,x,y,z);}
function cone(g,r,h,s,c,x,y,z,rx,ry,rz){return mesh(g,new T.ConeGeometry(r,h,s),c,x,y,z,rx,ry,rz);}
/* paleta */
var MC=0xd9a46b,MO=0x6b4a2b,NO=0x5a3a22,RO=0xc89b6a,BL=0xf2f0eb,NE=0x2a2a33,MT=0x8a8f96,CR=0xd8d8d8,VD=0xbfe3ff,AM=0xd9a441;
/* tablero: losa w x d, grosor .12, superficie en y=sup */
function tab(g,w,d,c,sup,z){box(g,w,.12,d,c,0,sup-.06,z||-.6);}
/* pata rectangular de altura h en (x,z) */
function pata(g,c,x,z,h,w){box(g,w||.14,h,w||.14,c,x,h/2,z);}
/* cajonera: cuerpo + n cajones con tirador, orient 'x' (frente a +z) */
function cajonera(g,w,h,d,c,x,y,z,n){
  box(g,w,h,d,c,x,y+h/2,z);
  var dh=(h-.16)/n;
  for(var i=0;i<n;i++){var yy=y+.08+dh*i+dh/2;
    box(g,w-.1,dh-.06,.03,0xf7f3ea,x,yy,z+d/2+.01);
    box(g,.3,.04,.04,MT,x,yy,z+d/2+.035);}
}
/* repisa: tabla + 2 ménsulas */
function repisa(g,w,d,c,x,y,z){box(g,w,.06,d,c,x,y,z);box(g,.05,.18,.05,MT,x-w/2+.1,y-.1,z);box(g,.05,.18,.05,MT,x+w/2-.1,y-.1,z);}
/* mampara: panel divisor + riel superior */
function mampara(g,w,h,c,x,y,z){box(g,w,h,.06,c,x,y+h/2,z);box(g,w+.04,.06,.1,MT,x,y+h+.03,z);}
/* soporte de monitor: poste + brazo + placa (sin pantalla: la pone el piso) */
function soporteMonitor(g,c,x,y,z){cyl(g,.05,.07,1.0,8,MT,x,y+.5,z);box(g,.5,.06,.06,MT,x+.15,y+.95,z);box(g,.3,.22,.03,MT,x+.32,y+.95,z);}
/* silla: estilos 'oficina' | 'madera' | 'taburete' | 'ejecutiva' | 'gamer' | 'plegable' | 'banco' | 'sillon'
   asiento en (x, sy, z), mirando a -z */
function silla(g,estilo,cm,cs,x,sy,z){
  var g2=G();g2.position.set(x,0,z);g.add(g2);
  if(estilo==='taburete'){
    cyl(g2,.32,.32,.08,12,cs,0,sy,0);cyl(g2,.05,.05,sy,8,MT,0,sy/2,0);
    cyl(g2,.3,.34,.06,12,MT,0,.03,0);tor(g2,.3,.03,MT,0,sy*.45,0,Math.PI/2);
  }else if(estilo==='banco'){
    box(g2,1.5,.12,.5,cm,0,sy,0);pata(g2,MO,-.65,-.18,sy,.1);pata(g2,MO,.65,-.18,sy,.1);pata(g2,MO,-.65,.18,sy,.1);pata(g2,MO,.65,.18,sy,.1);
  }else if(estilo==='madera'){
    box(g2,.9,.1,.85,cm,0,sy,0);box(g2,.9,.8,.1,cm,0,sy+.45,.42);
    pata(g2,MO,-.38,-.35,sy,.09);pata(g2,MO,.38,-.35,sy,.09);pata(g2,MO,-.38,.35,sy,.09);pata(g2,MO,.38,.35,sy,.09);
  }else if(estilo==='plegable'){
    box(g2,.85,.08,.8,cs,0,sy,0);box(g2,.85,.7,.08,cs,0,sy+.4,.4);
    box(g2,.06,sy+.3,.06,MT,-.35,sy/2,0,0,0,.5);box(g2,.06,sy+.3,.06,MT,.35,sy/2,0,0,0,-.5);
    box(g2,.06,sy+.3,.06,MT,-.35,sy/2,0,0,0,-.5);box(g2,.06,sy+.3,.06,MT,.35,sy/2,0,0,0,.5);
  }else{ /* oficina / ejecutiva / gamer / sillon comparten base de 5 ruedas */
    var an=estilo==='ejecutiva'?1.1:estilo==='sillon'?1.2:.9, al=estilo==='gamer'?1.35:estilo==='ejecutiva'?1.1:estilo==='sillon'?.9:.85;
    box(g2,an,.12,.85,cm,0,sy,0);box(g2,an,al,.12,cs,0,sy+.1+al/2,.42);
    if(estilo==='gamer'){box(g2,an*.7,.22,.14,cs,0,sy+.1+al+.08,.42);box(g2,.3,.5,.14,cs,-an/2+.12,sy+.6,.42);box(g2,.3,.5,.14,cs,an/2-.12,sy+.6,.42);}
    if(estilo==='ejecutiva'||estilo==='sillon'){box(g2,.12,.1,.6,cm,-an/2,sy+.18,0);box(g2,.12,.1,.6,cm,an/2,sy+.18,0);}
    cyl(g2,.05,.05,sy-.15,8,MT,0,(sy-.15)/2+.08,0);
    for(var i=0;i<5;i++){var a=i/5*Math.PI*2;box(g2,.5,.05,.08,MT,Math.cos(a)*.25,.1,Math.sin(a)*.25,0,-a,0);sph(g2,.06,NE,Math.cos(a)*.48,.05,Math.sin(a)*.48);}
  }
  return g2;
}
/* tira LED (emite luz) */
function led(g,hex,x,y,z,len,vert){if(vert)box(g,.04,len,.04,ME(hex),x,y,z);else box(g,len,.04,.04,ME(hex),x,y,z);}
/* ruedita */
function rueda(g,x,y,z){sph(g,.09,NE,x,y,z);}
/* plantita en maceta */
function planta(g,x,y,z,s){s=s||1;var p=G();p.position.set(x,y,z);p.scale.setScalar(s);g.add(p);
  cyl(p,.14,.11,.2,8,0xd9825b,0,.1,0);sph(p,.16,0x3c9a4c,0,.38,0);sph(p,.12,0x57b368,.12,.3,.05);sph(p,.1,0x2f7d3a,-.1,.32,-.05);return p;}
/* lámpara de escritorio: base + brazo + pantalla cónica */
function lampara(g,x,y,z){var l=G();l.position.set(x,y,z);g.add(l);
  cyl(l,.12,.14,.04,10,NE,0,.02,0);cyl(l,.03,.03,.55,6,NE,0,.3,0);cone(l,.2,.22,10,0xffd166,0,.62,0);return l;}
/* fila de libros de colores */
function libros(g,x,y,z,n){var cols=[0xc0392b,0x2e86c1,0x28b463,0xf39c12,0x8e44ad,0x16a085];for(var i=0;i<n;i++){box(g,.09,.28+((i*37)%3)*.04,.18,cols[i%6],x+i*.1,y+.14,z);}return n;}
var L=[
/* ---------- FORMAS ---------- */
{id:'escritorio_recto',nom:'Escritorio recto',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,MC,1.2);pata(g,MO,-1.05,-1.15,1.14);pata(g,MO,1.05,-1.15,1.14);pata(g,MO,-1.05,-.05,1.14);pata(g,MO,1.05,-.05,1.14);
  box(g,2.2,.5,.05,MO,0,.85,-.25);soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_en_l',nom:'Escritorio en L',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:2.2,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,MC,1.2);tab(g,1.2,1.6,MC,1.2,.2);pata(g,MO,-1.05,-1.15,1.14);pata(g,MO,1.05,-1.15,1.14);pata(g,MO,-1.05,-.05,1.14);pata(g,MO,.55,.9,1.14);
  cajonera(g,.7,.95,1.1,MO,-.75,.12,-.6,2);soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_en_u',nom:'Escritorio en U',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.9,fondo:2.2,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,MC,1.2);tab(g,1.0,1.6,MC,1.2,.2);tab(g,1.0,1.6,MC,1.2,.2);
  box(g,.08,1.14,1.4,MO,-1.35,.57,-.6);box(g,.08,1.14,1.4,MO,1.35,.57,-.6);
  cajonera(g,.7,.95,1.1,MO,-.75,.12,-.6,3);cajonera(g,.7,.95,1.1,MO,.75,.12,-.6,3);
  soporteMonitor(g,0,-.4,1.2,-.95);soporteMonitor(g,0,.4,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_esquina',nom:'Escritorio de esquina',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.8,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,MC,1.2);var d=box(g,1.6,1.2,1.6,MC,0,.6,-.6);d.rotation.y=Math.PI/4;d.scale.set(1,1,.7);
  box(g,2.4,.12,.5,MC,0,1.14,-1.25);pata(g,MO,-1.05,-1.15,1.14);pata(g,MO,1.05,-1.15,1.14);
  cajonera(g,.7,.95,1.1,MO,-.75,.12,-.6,2);soporteMonitor(g,0,0,1.2,-1.15);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_redondo',nom:'Escritorio redondo',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.2,fondo:2.2,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  cyl(g,1.1,1.1,.12,24,MC,0,1.14,-.6);cyl(g,.09,.12,1.08,10,MT,0,.54,-.6);cyl(g,.55,.6,.08,16,MT,0,.04,-.6);
  cyl(g,.5,.5,.5,16,MO,0,.35,-1.3);soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_ovalado',nom:'Escritorio ovalado',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.6,fondo:1.6,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  var t=cyl(g,1.05,1.05,.12,24,RO,0,1.14,-.6);t.scale.set(1.25,1,.75);
  pata(g,MO,-.9,-1.1,1.08);pata(g,MO,.9,-1.1,1.08);pata(g,MO,-.9,-.1,1.08);pata(g,MO,.9,-.1,1.08);
  box(g,1.6,.4,.06,MO,0,.9,-1.2);soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_hexagonal',nom:'Escritorio hexagonal',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:2.2,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  cyl(g,1.25,1.25,.12,6,NO,0,1.14,-.6);cyl(g,1.1,1.1,.05,6,MC,0,1.22,-.6);
  pata(g,MO,-.8,-1.2,1.08);pata(g,MO,.8,-1.2,1.08);pata(g,MO,-.8,0,1.08);pata(g,MO,.8,0,1.08);
  soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_doble',nom:'Escritorio doble (2 puestos)',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.9,fondo:1.4,silla:{x:-.7,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.9,1.4,MC,1.2);pata(g,MO,-1.35,-1.15,1.14);pata(g,MO,1.35,-1.15,1.14);pata(g,MO,-1.35,-.05,1.14);pata(g,MO,1.35,-.05,1.14);
  mampara(g,1.2,.5,c.ropa2||0x3a86ff,0,1.2,-.6);soporteMonitor(g,0,-.7,1.2,-.95);soporteMonitor(g,0,.7,1.2,-.95);
  silla(g,'oficina',c.ropa2||0x3a86ff,NE,-.7,.75,.55);silla(g,'oficina',c.ropa||0xff006e,NE,.7,.75,.55);return g;}},
/* ---------- SOPORTES ---------- */
{id:'escritorio_caballete',nom:'Escritorio de caballete',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'madera'},build:function(c){var g=G();
  tab(g,2.4,1.4,RO,1.2);
  [-1,1].forEach(function(s){box(g,.1,1.1,.1,MO,s*.9,.55,-1.1,0,0,s*.45);box(g,.1,1.1,.1,MO,s*.9,.55,-1.1,0,0,-s*.45);box(g,.1,1.1,.1,MO,s*.9,.55,-.1,0,0,s*.45);box(g,.1,1.1,.1,MO,s*.9,.55,-.1,0,0,-s*.45);box(g,.12,.08,1.2,MO,s*.9,.35,-.6);});
  soporteMonitor(g,0,0,1.2,-.95);silla(g,'madera',RO,NE,0,.75,.55);return g;}},
{id:'escritorio_patas_x',nom:'Escritorio patas en X',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,BL,1.2);
  [-1,1].forEach(function(s){box(g,.09,1.5,.09,NE,s*1.0,.57,-.6,0,0,.55);box(g,.09,1.5,.09,NE,s*1.0,.57,-.6,0,0,-.55);box(g,.09,.09,1.3,NE,s*1.0,.12,-.6);});
  soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_patas_a',nom:'Escritorio patas en A',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'madera'},build:function(c){var g=G();
  tab(g,2.4,1.4,MC,1.2);
  [-1,1].forEach(function(s){box(g,.12,1.35,.12,MO,s*.95,.6,-1.15,0,0,-s*.28);box(g,.12,1.35,.12,MO,s*.95,.6,-1.15,0,0,s*.28);box(g,.12,1.35,.12,MO,s*.95,.6,-.05,0,0,-s*.28);box(g,.12,1.35,.12,MO,s*.95,.6,-.05,0,0,s*.28);box(g,.5,.08,.1,MO,s*.95,1.02,-.6);});
  soporteMonitor(g,0,0,1.2,-.95);silla(g,'madera',RO,NE,0,.75,.55);return g;}},
{id:'escritorio_pedestal',nom:'Escritorio de pedestal',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,NO,1.2);cyl(g,.35,.45,1.05,12,NE,0,.55,-.6);cyl(g,.7,.75,.1,16,NE,0,.05,-.6);
  cyl(g,.5,.5,.06,12,AM,0,1.1,-.6);soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_patas_t',nom:'Escritorio patas en T',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,BL,1.2);
  [-1,1].forEach(function(s){box(g,.1,1.05,.1,MT,s*.95,.55,-.6);box(g,.1,.08,1.3,MT,s*.95,.06,-.6);box(g,.7,.08,.1,MT,s*.95,1.08,-.6);});
  soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_ruedas',nom:'Escritorio con ruedas',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,MC,1.2);pata(g,MO,-1.05,-1.15,1.05);pata(g,MO,1.05,-1.15,1.05);pata(g,MO,-1.05,-.05,1.05);pata(g,MO,1.05,-.05,1.05);
  rueda(g,-1.05,.09,-1.15);rueda(g,1.05,.09,-1.15);rueda(g,-1.05,.09,-.05);rueda(g,1.05,.09,-.05);
  box(g,1.8,.3,.05,c.ropa||0xff006e,0,.35,-1.28);soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_plegable',nom:'Escritorio plegable',cat:'escritorio',ancla:'escena',sup:1.15,ancho:2.0,fondo:1.1,silla:{x:0,y:.7,z:.55,tipo:'plegable'},build:function(c){var g=G();
  tab(g,2.0,1.1,BL,1.15);
  [-1,1].forEach(function(s){box(g,.06,1.2,.06,MT,s*.85,.55,-.6,0,0,.5);box(g,.06,1.2,.06,MT,s*.85,.55,-.6,0,0,-.5);});
  box(g,1.9,.05,.05,MT,0,.5,-1.05);soporteMonitor(g,0,0,1.15,-.9);silla(g,'plegable',BL,NE,0,.7,.55);return g;}},
{id:'escritorio_pie',nom:'Escritorio de pie (alto)',cat:'escritorio',ancla:'escena',sup:1.6,ancho:2.4,fondo:1.4,silla:{x:0,y:1.05,z:.55,tipo:'taburete'},nota:'De pie: se usa con taburete alto; el avatar se sienta a 1.05.',build:function(c){var g=G();
  tab(g,2.4,1.4,MC,1.6);pata(g,MO,-1.05,-1.15,1.54);pata(g,MO,1.05,-1.15,1.54);pata(g,MO,-1.05,-.05,1.54);pata(g,MO,1.05,-.05,1.54);
  box(g,2.2,.06,.06,MT,0,.35,-.6);box(g,.5,.06,.06,MT,0,1.2,-1.28);
  soporteMonitor(g,0,0,1.6,-.95);silla(g,'taburete',c.ropa2||0x3a86ff,NE,0,1.05,.55);return g;}},
/* ---------- ALMACENAJE ---------- */
{id:'escritorio_cajones',nom:'Escritorio con cajones',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,MC,1.2);cajonera(g,.75,1.05,1.2,MO,-.78,.07,-.6,3);pata(g,MO,1.05,-1.15,1.14);pata(g,MO,1.05,-.05,1.14);
  box(g,1.4,.06,.06,MT,0,.9,-1.28);soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_cajones_dobles',nom:'Escritorio con cajones dobles',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,NO,1.2);cajonera(g,.7,1.05,1.2,MO,-.8,.07,-.6,3);cajonera(g,.7,1.05,1.2,MO,.8,.07,-.6,3);
  box(g,.9,.06,.06,AM,0,1.23,-.6);soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_archivero',nom:'Escritorio con archivero',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.9,fondo:1.4,silla:{x:-.3,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,MC,1.2);cajonera(g,.55,1.6,1.2,MT,1.35,.07,-.6,4);
  box(g,.5,.04,.04,NE,1.35,1.55,-.6);pata(g,MO,-1.05,-1.15,1.14);pata(g,MO,.55,-1.15,1.14);pata(g,MO,-1.05,-.05,1.14);pata(g,MO,.55,-.05,1.14);
  libros(g,-.9,1.2,-1.1,3);soporteMonitor(g,0,-.3,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,-.3,.75,.55);return g;}},
{id:'escritorio_repisas',nom:'Escritorio con repisas',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,MC,1.2);pata(g,MO,-1.05,-1.15,1.14);pata(g,MO,1.05,-1.15,1.14);pata(g,MO,-1.05,-.05,1.14);pata(g,MO,1.05,-.05,1.14);
  box(g,.12,1.5,.12,MO,-1.05,1.95,-1.25);box(g,.12,1.5,.12,MO,1.05,1.95,-1.25);
  repisa(g,2.2,.5,MC,0,1.7,-1.05);repisa(g,2.2,.5,MC,0,2.15,-1.05);repisa(g,2.2,.5,MC,0,2.6,-1.05);
  libros(g,-.8,1.76,-1.05,4);libros(g,.3,2.21,-1.05,3);planta(g,.85,2.66,-1.05,.8);
  soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_librero',nom:'Escritorio con librero',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.9,fondo:1.4,silla:{x:.3,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.2,1.4,RO,1.2);box(g,.6,2.4,1.2,MO,-1.35,1.2,-.6);
  repisa(g,.55,.9,MC,-1.35,.7,-.6);repisa(g,.55,.9,MC,-1.35,1.25,-.6);repisa(g,.55,.9,MC,-1.35,1.8,-.6);
  libros(g,-1.35,.76,-.6,4);libros(g,-1.35,1.31,-.6,5);libros(g,-1.35,1.86,-.6,3);
  pata(g,MO,.85,-1.15,1.14);pata(g,MO,.85,-.05,1.14);soporteMonitor(g,0,.3,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,.3,.75,.55);return g;}},
{id:'escritorio_repisas_lateral',nom:'Escritorio con repisa lateral',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.9,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,MC,1.2);pata(g,MO,-1.05,-1.15,1.14);pata(g,MO,1.05,-1.15,1.14);pata(g,MO,-1.05,-.05,1.14);pata(g,MO,1.05,-.05,1.14);
  box(g,.5,1.8,.5,MO,1.5,.9,-.6);repisa(g,.5,.5,MC,1.5,.7,-.6);repisa(g,.5,.5,MC,1.5,1.2,-.6);repisa(g,.5,.5,MC,1.5,1.7,-.6);
  libros(g,1.5,1.26,-.6,2);planta(g,1.5,1.76,-.6,.7);soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_organizador',nom:'Escritorio con organizador',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,BL,1.2);pata(g,MT,-1.05,-1.15,1.14);pata(g,MT,1.05,-1.15,1.14);pata(g,MT,-1.05,-.05,1.14);pata(g,MT,1.05,-.05,1.14);
  box(g,.5,.3,.3,c.ropa||0xff006e,-.8,1.35,-1.0);box(g,.5,.2,.3,c.ropa2||0x3a86ff,-.25,1.3,-1.0);
  cyl(g,.09,.09,.22,10,0xffd166,.85,1.31,-1.0);box(g,.3,.25,.2,0x8ecae6,.5,1.32,-1.0);
  libros(g,.15,1.2,-1.05,2);soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
/* ---------- DIVISORES Y LUZ ---------- */
{id:'escritorio_mampara',nom:'Escritorio con mampara',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.6,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,MC,1.2);pata(g,MO,-1.05,-1.15,1.14);pata(g,MO,1.05,-1.15,1.14);pata(g,MO,-1.05,-.05,1.14);pata(g,MO,1.05,-.05,1.14);
  mampara(g,2.4,.55,c.ropa2||0x3a86ff,0,1.2,-1.28);soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_mampara_alta',nom:'Escritorio con mampara alta',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.6,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,MC,1.2);pata(g,MO,-1.05,-1.15,1.14);pata(g,MO,1.05,-1.15,1.14);pata(g,MO,-1.05,-.05,1.14);pata(g,MO,1.05,-.05,1.14);
  box(g,2.4,.9,.06,0x5a6b7a,0,1.65,-1.28);box(g,2.4,.35,.04,MG(0xbfe3ff),0,2.25,-1.28);
  box(g,2.44,.06,.1,MO,0,2.45,-1.28);soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_con_luz',nom:'Escritorio con luz integrada',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,MO,1.2);pata(g,NE,-1.05,-1.15,1.14);pata(g,NE,1.05,-1.15,1.14);pata(g,NE,-1.05,-.05,1.14);pata(g,NE,1.05,-.05,1.14);
  lampara(g,-.95,1.2,-1.0);led(g,0xffd166,0,1.27,-1.25,2.0);led(g,0xffd166,-1.14,1.1,-.6,1.1,true);
  soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_cable',nom:'Escritorio con canal de cables',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,MC,1.2);pata(g,MO,-1.05,-1.15,1.14);pata(g,MO,1.05,-1.15,1.14);pata(g,MO,-1.05,-.05,1.14);pata(g,MO,1.05,-.05,1.14);
  box(g,1.8,.14,.3,NE,0,.95,-1.1);cyl(g,.07,.07,.02,10,NE,-.7,1.21,-.9);cyl(g,.07,.07,.02,10,NE,.7,1.21,-.9);
  box(g,.5,.12,.12,0xffffff,.5,1.26,-1.15);box(g,.12,.3,.06,NE,0,.5,-.6);
  soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
/* ---------- MATERIALES Y ESTILOS ---------- */
{id:'escritorio_vidrio',nom:'Escritorio de vidrio',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  box(g,2.4,.08,1.4,MG(0xbfe3ff),0,1.16,-.6);box(g,2.4,.03,1.4,CR,0,1.1,-.6);
  cyl(g,.07,.07,1.1,12,CR,-1.05,.55,-1.15);cyl(g,.07,.07,1.1,12,CR,1.05,.55,-1.15);cyl(g,.07,.07,1.1,12,CR,-1.05,.55,-.05);cyl(g,.07,.07,1.1,12,CR,1.05,.55,-.05);
  soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_vidrio_ahumado',nom:'Escritorio de vidrio ahumado',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  box(g,2.4,.08,1.4,MG(0x4a4a55),0,1.16,-.6);box(g,2.4,.03,1.4,NE,0,1.1,-.6);
  box(g,.16,1.1,.16,NE,-1.05,.55,-1.15);box(g,.16,1.1,.16,NE,1.05,.55,-1.15);box(g,.16,1.1,.16,NE,-1.05,.55,-.05);box(g,.16,1.1,.16,NE,1.05,.55,-.05);
  box(g,2.2,.05,.05,AM,0,.3,-1.28);soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_metal',nom:'Escritorio industrial de metal',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  box(g,2.4,.1,1.4,MT,0,1.15,-.6);box(g,2.4,.04,1.4,0x5a5e63,0,1.08,-.6);
  box(g,.12,1.08,1.2,NE,-1.05,.54,-.6);box(g,.12,1.08,1.2,NE,1.05,.54,-.6);
  box(g,1.6,.5,.04,NE,0,.75,-1.28);cyl(g,.06,.06,.06,8,AM,-.9,1.21,-1.1);cyl(g,.06,.06,.06,8,AM,.9,1.21,-1.1);
  soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_madera_clara',nom:'Escritorio de madera clara',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'madera'},build:function(c){var g=G();
  tab(g,2.4,1.4,RO,1.2);pata(g,BL,-1.05,-1.15,1.14,.12);pata(g,BL,1.05,-1.15,1.14,.12);pata(g,BL,-1.05,-.05,1.14,.12);pata(g,BL,1.05,-.05,1.14,.12);
  box(g,2.4,.1,1.4,0xe8d9b0,0,1.05,-.6);planta(g,-.9,1.2,-1.0,.8);soporteMonitor(g,0,0,1.2,-.95);silla(g,'madera',RO,BL,0,.75,.55);return g;}},
{id:'escritorio_madera_oscura',nom:'Escritorio de madera oscura',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'ejecutiva'},build:function(c){var g=G();
  tab(g,2.4,1.4,NO,1.2);cajonera(g,.7,1.05,1.2,0x3a2414,-.78,.07,-.6,3);
  box(g,1.0,.04,.7,0x1a3a2a,.35,1.22,-.6);box(g,2.4,.06,.06,AM,0,1.05,-.25);
  pata(g,NO,1.05,-1.15,1.14);pata(g,NO,1.05,-.05,1.14);soporteMonitor(g,0,.35,1.2,-.95);silla(g,'ejecutiva',0x4a2c14,NE,0,.75,.55);return g;}},
{id:'escritorio_blanco',nom:'Escritorio blanco minimalista',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,BL,1.2);box(g,.14,1.08,1.3,BL,-1.05,.54,-.6);box(g,.14,1.08,1.3,BL,1.05,.54,-.6);
  box(g,2.2,.04,.04,0xdfe8f0,0,1.0,-.6);planta(g,.9,1.2,-1.0,.7);
  soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',BL,BL,0,.75,.55);return g;}},
{id:'escritorio_negro',nom:'Escritorio negro mate',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,NE,1.2);pata(g,NE,-1.05,-1.15,1.14);pata(g,NE,1.05,-1.15,1.14);pata(g,NE,-1.05,-.05,1.14);pata(g,NE,1.05,-.05,1.14);
  box(g,2.4,.05,.05,0x444444,0,.6,-.6);lampara(g,-.9,1.2,-1.0);
  soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',NE,NE,0,.75,.55);return g;}},
{id:'escritorio_gamer',nom:'Escritorio gamer',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.5,silla:{x:0,y:.75,z:.55,tipo:'gamer'},build:function(c){var g=G();
  tab(g,2.4,1.5,NE,1.2);pata(g,NE,-1.05,-1.2,1.14);pata(g,NE,1.05,-1.2,1.14);pata(g,NE,-1.05,0,1.14);pata(g,NE,1.05,0,1.14);
  led(g,c.ropa||0xff006e,0,1.14,-1.32,2.3);led(g,c.ropa2||0x00e5ff,-1.14,1.1,-.6,1.2,true);led(g,c.ropa2||0x00e5ff,1.14,1.1,-.6,1.2,true);
  soporteMonitor(g,0,-.45,1.2,-1.0);soporteMonitor(g,0,.45,1.2,-1.0);
  tor(g,.12,.03,MT,.95,1.45,-1.1,0,0,Math.PI/2);silla(g,'gamer',NE,c.ropa||0xff006e,0,.75,.55);return g;}},
{id:'escritorio_gamer_luz',nom:'Escritorio gamer con neón',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.5,silla:{x:0,y:.75,z:.55,tipo:'gamer'},build:function(c){var g=G();
  tab(g,2.4,1.5,0x1c1c26,1.2);pata(g,MT,-1.05,-1.2,1.14);pata(g,MT,1.05,-1.2,1.14);pata(g,MT,-1.05,0,1.14);pata(g,MT,1.05,0,1.14);
  led(g,0x00e5ff,0,1.26,-.7,2.3);led(g,0xff006e,0,.06,-1.3,2.3);led(g,0xffd166,0,.06,.15,2.3);
  box(g,2.4,.5,.06,0x1c1c26,0,1.5,-1.32);led(g,0x9d4edd,0,1.78,-1.3,2.3);
  soporteMonitor(g,0,0,1.2,-1.0);silla(g,'gamer',0x1c1c26,0x00e5ff,0,.75,.55);return g;}},
{id:'escritorio_ejecutivo',nom:'Escritorio ejecutivo',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.8,fondo:1.6,silla:{x:0,y:.75,z:.6,tipo:'ejecutiva'},build:function(c){var g=G();
  tab(g,2.8,1.6,NO,1.2);box(g,2.8,.08,1.6,0x3a2414,0,1.08,-.6);
  cajonera(g,.8,1.05,1.4,0x3a2414,-.95,.07,-.6,3);cajonera(g,.8,1.05,1.4,0x3a2414,.95,.07,-.6,3);
  box(g,1.0,.03,.7,0x1a3a2a,0,1.22,-.6);box(g,2.8,.05,.05,AM,0,.55,-.6);
  cyl(g,.09,.09,.2,10,AM,-.6,1.3,-1.1);soporteMonitor(g,0,0,1.2,-1.05);silla(g,'ejecutiva',0x4a2c14,NE,0,.75,.6);return g;}},
/* ---------- TEMÁTICOS ---------- */
{id:'escritorio_vintage',nom:'Escritorio vintage',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'madera'},build:function(c){var g=G();
  tab(g,2.4,1.4,0x7a5a3a,1.2);box(g,2.4,.1,1.4,0x8a6a4a,0,1.05,-.6);
  [-1,1].forEach(function(s){cyl(g,.09,.12,1.05,10,0x5a3a22,s*1.0,.55,-1.15);cyl(g,.09,.12,1.05,10,0x5a3a22,s*1.0,.55,-.05);sph(g,.12,0x5a3a22,s*1.0,.06,-1.15);sph(g,.12,0x5a3a22,s*1.0,.06,-.05);});
  box(g,.7,.5,.04,0x3a2414,0,.8,-1.28);sph(g,.06,AM,-.2,1.22,-.6);sph(g,.06,AM,.2,1.22,-.6);
  lampara(g,-.85,1.2,-1.0);soporteMonitor(g,0,0,1.2,-.95);silla(g,'madera',0x7a5a3a,NE,0,.75,.55);return g;}},
{id:'escritorio_rustico',nom:'Escritorio rústico de troncos',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.6,fondo:1.5,silla:{x:0,y:.75,z:.55,tipo:'banco'},build:function(c){var g=G();
  box(g,2.6,.14,1.5,0x8a6a42,0,1.13,-.6);box(g,2.5,.05,1.4,0x9a7a52,0,1.22,-.6);
  cyl(g,.22,.26,1.05,9,0x5a3a22,-1.05,.55,-1.2);cyl(g,.22,.26,1.05,9,0x5a3a22,1.05,.55,-1.2);cyl(g,.22,.26,1.05,9,0x5a3a22,-1.05,.55,0);cyl(g,.22,.26,1.05,9,0x5a3a22,1.05,.55,0);
  box(g,1.8,.12,.3,0x6b4a2b,0,.3,-.6);planta(g,.9,1.2,-1.05,1);
  soporteMonitor(g,0,0,1.2,-.95);silla(g,'banco',0x8a6a42,NE,0,.75,.55);return g;}},
{id:'escritorio_escandinavo',nom:'Escritorio escandinavo',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'madera'},build:function(c){var g=G();
  tab(g,2.4,1.4,0xe8dcc8,1.2);
  [-1,1].forEach(function(s){box(g,.09,1.2,.09,0xd9c9a8,s*1.0,.58,-1.15,0,0,s*.22);box(g,.09,1.2,.09,0xd9c9a8,s*1.0,.58,-.05,0,0,s*.22);});
  box(g,1.2,.5,.05,0xffffff,0,.85,-1.28);planta(g,-.9,1.2,-1.0,.8);
  soporteMonitor(g,0,0,1.2,-.95);silla(g,'madera',0xe8dcc8,BL,0,.75,.55);return g;}},
{id:'escritorio_futurista',nom:'Escritorio futurista',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.5,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  var t=cyl(g,1.0,1.0,.12,24,BL,0,1.14,-.6);t.scale.set(1.25,1,.78);
  var b=cyl(g,.85,.85,.1,24,0xdfe8f0,0,1.05,-.6);b.scale.set(1.25,1,.78);
  cyl(g,.3,.4,.9,12,0xdfe8f0,0,.5,-.6);cyl(g,.55,.6,.08,16,0xdfe8f0,0,.04,-.6);
  led(g,0x00e5ff,0,1.2,-.6,2.2);led(g,c.ropa||0xff006e,0,1.26,-1.2,1.8);
  soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',BL,0x00e5ff,0,.75,.55);return g;}},
{id:'escritorio_flotante',nom:'Escritorio flotante de pared',cat:'escritorio',ancla:'escena',sup:1.15,ancho:2.2,fondo:1.1,silla:{x:0,y:.7,z:.55,tipo:'oficina'},nota:'Sin patas: va atornillado a la pared trasera; suelo libre.',build:function(c){var g=G();
  tab(g,2.2,1.1,BL,1.15);
  box(g,.12,.5,.12,MT,-.9,.85,-1.12);box(g,.12,.5,.12,MT,.9,.85,-1.12);
  box(g,2.2,.08,.5,BL,0,1.35,-1.2);led(g,0xffd166,0,1.32,-1.05,2.0);
  soporteMonitor(g,0,0,1.15,-.9);silla(g,'oficina',BL,BL,0,.7,.55);return g;}},
{id:'escritorio_inclinado',nom:'Escritorio inclinado de dibujo',cat:'escritorio',ancla:'escena',sup:1.35,ancho:2.2,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'taburete'},nota:'Tablero inclinado; la superficie útil va de 1.1 (frente) a 1.6 (fondo).',build:function(c){var g=G();
  var t=box(g,2.2,.1,1.4,RO,0,1.35,-.6,-.5,0,0);
  box(g,2.2,.06,.08,MO,0,1.08,-.05);pata(g,MO,-1.0,-1.2,1.0);pata(g,MO,1.0,-1.2,1.0);pata(g,MO,-1.0,-.05,1.35);pata(g,MO,1.0,-.05,1.35);
  box(g,.8,.06,.5,BL,-.6,1.55,-1.0,-.5,0,0);cyl(g,.05,.05,.3,8,0xc0392b,.85,1.45,-.7,-.5,0,0);
  soporteMonitor(g,0,0,1.35,-.95);silla(g,'taburete',RO,NE,0,.75,.55);return g;}},
/* ---------- FUNCIÓN ---------- */
{id:'escritorio_atril',nom:'Escritorio atril',cat:'escritorio',ancla:'escena',sup:1.3,ancho:2.0,fondo:1.2,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  var t=box(g,2.0,.08,1.1,NO,0,1.3,-.6,-.35,0,0);
  box(g,2.0,.05,.1,AM,0,1.05,-.12);pata(g,NO,-.85,-1.05,1.05);pata(g,NO,.85,-1.05,1.05);pata(g,NO,-.85,-.15,1.3);pata(g,NO,.85,-.15,1.3);
  box(g,1.6,.06,.4,NO,0,.5,-.6);libros(g,-.5,.53,-.6,3);
  soporteMonitor(g,0,0,1.3,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_mostrador',nom:'Escritorio mostrador',cat:'escritorio',ancla:'escena',sup:1.35,ancho:2.6,fondo:1.2,silla:{x:0,y:.75,z:.55,tipo:'oficina'},nota:'Mostrador alto: frente cerrado hasta el suelo, barra superior.',build:function(c){var g=G();
  tab(g,2.6,1.2,MC,1.35);box(g,2.6,1.25,1.1,MO,0,.62,-.6);
  box(g,2.6,.08,.3,c.ropa2||0x3a86ff,0,1.28,-.05);box(g,2.6,.06,.06,AM,0,.95,-.05);
  box(g,.5,.3,.25,BL,-.8,1.5,-.9);cyl(g,.08,.08,.2,10,0xffd166,.8,1.45,-.9);
  soporteMonitor(g,0,0,1.35,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_isla',nom:'Escritorio isla (2 lados)',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.6,fondo:1.8,silla:{x:0,y:.75,z:.6,tipo:'oficina'},nota:'Isla: se trabaja por los dos lados; segunda silla en z=-1.6 mirando a +z.',build:function(c){var g=G();
  tab(g,2.6,1.8,BL,1.2);pata(g,MT,-1.15,-1.3,1.14);pata(g,MT,1.15,-1.3,1.14);pata(g,MT,-1.15,.1,1.14);pata(g,MT,1.15,.1,1.14);
  box(g,2.6,.3,.06,MT,0,.85,0);box(g,.6,.25,.3,c.ropa||0xff006e,0,1.32,-.6);
  soporteMonitor(g,0,-.5,1.2,-.9);soporteMonitor(g,0,.5,1.2,-.9);
  silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.6);silla(g,'oficina',c.ropa||0xff006e,NE,0,.75,-1.6);return g;}},
{id:'escritorio_banco',nom:'Escritorio banco de trabajo',cat:'escritorio',ancla:'escena',sup:1.15,ancho:2.6,fondo:1.5,silla:{x:0,y:.75,z:.55,tipo:'banco'},build:function(c){var g=G();
  box(g,2.6,.16,1.5,0x9a7a52,0,1.07,-.6);pata(g,MO,-1.15,-1.2,1.0,.18);pata(g,MO,1.15,-1.2,1.0,.18);pata(g,MO,-1.15,0,1.0,.18);pata(g,MO,1.15,0,1.0,.18);
  box(g,2.4,.08,1.2,0x6b4a2b,0,.45,-.6);
  box(g,2.2,1.0,.06,0x8a6a42,0,1.9,-1.3);box(g,.3,.3,.1,NE,-.8,1.7,-1.25);box(g,.2,.4,.1,MT,-.3,1.75,-1.25);box(g,.25,.25,.1,0xc0392b,.3,1.68,-1.25);
  soporteMonitor(g,0,0,1.15,-.95);silla(g,'banco',0x9a7a52,NE,0,.75,.55);return g;}},
{id:'escritorio_taller',nom:'Escritorio de taller',cat:'escritorio',ancla:'escena',sup:1.15,ancho:2.6,fondo:1.5,silla:{x:0,y:.75,z:.55,tipo:'banco'},build:function(c){var g=G();
  box(g,2.6,.16,1.5,MT,0,1.07,-.6);box(g,.14,1.0,1.4,NE,-1.2,.5,-.6);box(g,.14,1.0,1.4,NE,1.2,.5,-.6);
  box(g,.5,.3,.3,0xffd166,-.8,1.3,-1.0);box(g,.4,.25,.25,0xc0392b,.6,1.28,-.95);
  box(g,2.2,.9,.06,0x5a5e63,0,1.85,-1.32);cyl(g,.1,.1,.08,12,AM,-.7,1.6,-1.28,Math.PI/2);box(g,.12,.5,.08,NE,.2,1.7,-1.28);
  soporteMonitor(g,0,0,1.15,-.95);silla(g,'banco',MT,NE,0,.75,.55);return g;}},
{id:'escritorio_escolar',nom:'Escritorio escolar',cat:'escritorio',ancla:'escena',sup:1.05,ancho:1.8,fondo:1.2,silla:{x:0,y:.65,z:.5,tipo:'madera'},build:function(c){var g=G();
  tab(g,1.8,1.2,0xe8d9a0,1.05);box(g,1.6,.7,.9,0xd9c98a,0,.6,-.6);
  box(g,1.5,.08,1.0,0xc9b97a,0,.95,-.55);box(g,.3,.15,.2,0x2e86c1,-.5,1.13,-.9);box(g,.3,.12,.2,0xc0392b,.2,1.12,-.9);
  pata(g,MO,-.8,-1.1,.55);pata(g,MO,.8,-1.1,.55);pata(g,MO,-.8,-.1,.55);pata(g,MO,.8,-.1,.55);
  soporteMonitor(g,0,0,1.05,-.85);silla(g,'madera',0xe8d9a0,NE,0,.65,.5);return g;}},
{id:'escritorio_infantil',nom:'Escritorio infantil',cat:'escritorio',ancla:'escena',sup:.95,ancho:1.8,fondo:1.2,silla:{x:0,y:.6,z:.5,tipo:'madera'},nota:'Bajo (sup .95) y esquinas redondeadas; para asesores jóvenes o zonas de descanso.',build:function(c){var g=G();
  tab(g,1.8,1.2,c.ropa||0xff70a6,.95);
  [-1,1].forEach(function(sx){[-1,1].forEach(function(sz){sph(g,.09,c.ropa||0xff70a6,sx*.85,.95,sz*.55+-.6);});});
  pata(g,c.ropa2||0x3a86ff,-.75,-1.1,.9,.12);pata(g,c.ropa2||0x3a86ff,.75,-1.1,.9,.12);pata(g,c.ropa2||0x3a86ff,-.75,-.1,.9,.12);pata(g,c.ropa2||0x3a86ff,.75,-.1,.9,.12);
  box(g,.4,.25,.15,0xffd166,-.4,1.1,-.9);box(g,.3,.2,.15,0x8ecae6,.3,1.08,-.9);sph(g,.08,0xffd166,.75,1.0,-.9);
  soporteMonitor(g,0,0,.95,-.85);silla(g,'madera',c.ropa||0xff70a6,NE,0,.6,.5);return g;}},
/* ---------- EXTRAS ---------- */
{id:'escritorio_con_plantas',nom:'Escritorio con plantas',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.6,fondo:1.5,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.6,1.5,MC,1.2);pata(g,MO,-1.15,-1.2,1.14);pata(g,MO,1.15,-1.2,1.14);pata(g,MO,-1.15,.05,1.14);pata(g,MO,1.15,.05,1.14);
  box(g,1.0,.18,.4,0x8a5a2b,-.6,1.29,-1.15);planta(g,-.85,1.38,-1.15,.9);planta(g,-.6,1.38,-1.15,.7);planta(g,-.35,1.38,-1.15,.8);
  planta(g,1.0,1.2,-1.1,1);cyl(g,.05,.05,.8,6,0x3c9a4c,1.15,1.6,-1.2);sph(g,.18,0x57b368,1.15,2.05,-1.2);
  soporteMonitor(g,0,.1,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_bandeja',nom:'Escritorio con bandeja de teclado',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.5,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.5,MC,1.2);pata(g,MO,-1.05,-1.2,1.14);pata(g,MO,1.05,-1.2,1.14);pata(g,MO,-1.05,0,1.14);pata(g,MO,1.05,0,1.14);
  box(g,1.6,.06,.5,0x8a6a42,0,1.0,.35);box(g,1.6,.04,.06,MT,0,1.0,.62);
  box(g,.5,.2,.3,0xffffff,-.7,1.3,-1.0);box(g,.5,.14,.3,0xdfe8f0,.7,1.27,-1.0);
  soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_portamonitor',nom:'Escritorio con brazo portamonitor',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.4,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,BL,1.2);pata(g,MT,-1.05,-1.15,1.14);pata(g,MT,1.05,-1.15,1.14);pata(g,MT,-1.05,-.05,1.14);pata(g,MT,1.05,-.05,1.14);
  cyl(g,.06,.09,1.1,8,MT,0,1.75,-1.2);box(g,.7,.06,.06,MT,-.25,2.25,-1.15);box(g,.3,.24,.04,MT,-.55,2.2,-1.1);
  box(g,.35,.06,.06,MT,.3,2.0,-1.15);box(g,.3,.22,.04,MT,.45,1.95,-1.1);
  led(g,0x00e5ff,0,2.3,-1.2,.6);soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_dos_monitores',nom:'Escritorio con dos monitores',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.6,fondo:1.5,silla:{x:0,y:.75,z:.55,tipo:'gamer'},build:function(c){var g=G();
  tab(g,2.6,1.5,NE,1.2);pata(g,NE,-1.15,-1.2,1.14);pata(g,NE,1.15,-1.2,1.14);pata(g,NE,-1.15,0,1.14);pata(g,NE,1.15,0,1.14);
  soporteMonitor(g,0,-.55,1.2,-1.0);soporteMonitor(g,0,.55,1.2,-1.0);
  box(g,.12,.5,.12,MT,-.55,1.6,-1.0,0,0,.3);box(g,.12,.5,.12,MT,.55,1.6,-1.0,0,0,-.3);
  led(g,c.ropa||0xff006e,0,1.14,-1.32,2.4);led(g,c.ropa2||0x00e5ff,0,.06,-1.3,2.4);
  silla(g,'gamer',NE,c.ropa||0xff006e,0,.75,.55);return g;}},
{id:'escritorio_con_alfombra',nom:'Escritorio con alfombra',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.6,fondo:2.2,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  var a=cyl(g,1.3,1.3,.03,24,c.ropa2||0x3a86ff,0,.02,.1);a.scale.set(1,1,.85);
  var b=cyl(g,1.0,1.0,.035,24,c.ropa||0xff006e,0,.02,.1);b.scale.set(1,1,.85);
  tab(g,2.4,1.4,MC,1.2);pata(g,MO,-1.05,-1.15,1.14);pata(g,MO,1.05,-1.15,1.14);pata(g,MO,-1.05,-.05,1.14);pata(g,MO,1.05,-.05,1.14);
  soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}},
{id:'escritorio_con_papelera',nom:'Escritorio con papelera',cat:'escritorio',ancla:'escena',sup:1.2,ancho:2.6,fondo:1.4,silla:{x:0,y:.75,z:.55,tipo:'oficina'},build:function(c){var g=G();
  tab(g,2.4,1.4,MC,1.2);pata(g,MO,-1.05,-1.15,1.14);pata(g,MO,1.05,-1.15,1.14);pata(g,MO,-1.05,-.05,1.14);pata(g,MO,1.05,-.05,1.14);
  cyl(g,.22,.18,.5,12,MT,1.35,.25,-.9);cyl(g,.16,.13,.3,12,0x2e86c1,1.35,.65,-.9);
  box(g,.3,.35,.2,0xffffff,-.9,1.38,-1.0);box(g,.3,.04,.2,0xc0392b,-.9,1.57,-1.0);
  soporteMonitor(g,0,0,1.2,-.95);silla(g,'oficina',c.ropa2||0x3a86ff,NE,0,.75,.55);return g;}}
];
window.CATALOGO_ESCRITORIOS=L;
})();
