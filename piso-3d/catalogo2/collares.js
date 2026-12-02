// Catálogo de COLLARES — personalización de asesores en el piso 3D.
// Patrón del catálogo existente (piso-3d/catalogo/accesorios.js):
// IIFE, THREE global, low-poly, flatShading, cada entrada {id, nom, cat, ancla, build}
// build(c) recibe la paleta {ropa, ropa2, piel, ...} y devuelve un THREE.Group.
// Ancla 'persona': la cadena cuelga del cuello (y≈1.05, como el collar
// existente) y el dije cae al frente del pecho (-z, z≈-.48 para asomar
// del torso). La cadena se construye en un subgrupo inclinado .35 rad,
// igual que el toro del collar existente (rotación x = π/2 + .35).
// Investigación: Roblox (collares de cadena UGC), Zepeto (collares en
// capas y estilo boho), Gacha Life (perlas pastel, chokers con pinchos,
// cadenas edgy), Core Keeper (collares con colmillo, calavera, luna,
// concha, perla). Geometría 100 % original, procedural.
(function(){
var T=THREE;
function M(c){return new T.MeshStandardMaterial({color:c,roughness:.75,flatShading:true});}
function G(){return new T.Group();}
function mesh(g,geo,c,x,y,z,rx,ry,rz){var m=new T.Mesh(geo,(c&&c.isMaterial)?c:M(c));m.position.set(x||0,y||0,z||0);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;}
function box(g,w,h,d,c,x,y,z,rx,ry,rz){return mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);}
function cyl(g,rt,rb,h,s,c,x,y,z,rx,ry,rz){return mesh(g,new T.CylinderGeometry(rt,rb,h,s),c,x,y,z,rx,ry,rz);}
function tor(g,r,t,c,x,y,z,rx,ry,rz,arc,seg){return mesh(g,new T.TorusGeometry(r,t,6,seg||16,arc||Math.PI*2),c,x,y,z,rx,ry,rz);}
function sph(g,r,c,x,y,z,ws,hs){return mesh(g,new T.SphereGeometry(r,ws||8,hs||6),c,x,y,z);}
function oct(g,r,c,x,y,z,sy){var m=mesh(g,new T.OctahedronGeometry(r,0),c,x,y,z);if(sy)m.scale.y=sy;return m;}
function con(g,r,h,c,x,y,z,rx,ry,rz,seg){return mesh(g,new T.ConeGeometry(r,h,seg||8),c,x,y,z,rx,ry,rz);}
var ORO=0xd4af37,PLATA=0xc0c0c0,COBRE=0xb87333,ROSA=0xe0a387,PLAT=0xe5e4e2,NEGRO=0x1a1a1a,ACERO=0x8a8f98,BLANCO=0xf5f0e6,CUERO=0x5a3a1a,ROJO=0x880033;
var RUBI=0xcc1122,ESM=0x00aa55,ZAF=0x2255cc,DIAM=0xffffff,AMAT=0x9966cc,TOP=0xffaa00,ONIX=0x111111,TURQ=0x40c0c0,PERLA=0xf5f0e6,ROSAC=0xff88aa;
function mat(c,v){return (typeof v==='string')?M(c[v]):M(v);}
// --- formas 2D extruidas (de frente, -z) ---
function corazonGeo(s){var sh=new T.Shape();sh.moveTo(0,-.5*s);sh.bezierCurveTo(-.9*s,-.1*s,-.5*s,.7*s,0,.25*s);sh.bezierCurveTo(.5*s,.7*s,.9*s,-.1*s,0,-.5*s);return new T.ExtrudeGeometry(sh,{depth:.3*s,bevelEnabled:false});}
function estrellaGeo(s){var sh=new T.Shape();for(var i=0;i<10;i++){var a=i/10*Math.PI*2-Math.PI/2,r=(i%2? .4*s : s),x=Math.cos(a)*r,y=Math.sin(a)*r;if(i)sh.lineTo(x,y);else sh.moveTo(x,y);}sh.closePath();return new T.ExtrudeGeometry(sh,{depth:.3*s,bevelEnabled:false});}
function rayoGeo(s){var sh=new T.Shape();sh.moveTo(.1*s,.6*s);sh.lineTo(-.25*s,-.05*s);sh.lineTo(-.02*s,-.05*s);sh.lineTo(-.12*s,-.6*s);sh.lineTo(.28*s,.08*s);sh.lineTo(.03*s,.08*s);sh.closePath();return new T.ExtrudeGeometry(sh,{depth:.25*s,bevelEnabled:false});}
// --- cadenas (12 tipos distintos). Cada una devuelve {py, pz} = posición del dije ---
function subCadena(y,tilt){var s=new T.Group();s.position.set(0,y,0);s.rotation.x=tilt;return s;}
function cuentasEn(g,r,n,mat,tam){for(var i=0;i<n;i++){var a=i/n*Math.PI*2;sph(g,tam,mat,Math.cos(a)*r,0,Math.sin(a)*r,6,5);}}
var CADENAS={
fina:function(g,m){var s=subCadena(1.05,.35);tor(s,.38,.015,m,0,0,0,Math.PI/2);g.add(s);return {py:.90,pz:-.48};},
gruesa:function(g,m){var s=subCadena(1.05,.35);tor(s,.38,.035,m,0,0,0,Math.PI/2);g.add(s);return {py:.90,pz:-.48};},
cuentas:function(g,m){var s=subCadena(1.05,.35);cuentasEn(s,.40,14,m,.032);g.add(s);return {py:.90,pz:-.48};},
perlas:function(g,m){var s=subCadena(1.05,.35);cuentasEn(s,.40,14,PERLA,.04);g.add(s);return {py:.90,pz:-.48};},
cuero:function(g,m){var s=subCadena(1.05,.35);tor(s,.38,.02,CUERO,0,0,0,Math.PI/2);g.add(s);return {py:.90,pz:-.48};},
doble:function(g,m){var s=subCadena(1.05,.35);tor(s,.36,.015,m,0,.02,0,Math.PI/2);tor(s,.42,.015,m,0,-.02,0,Math.PI/2);g.add(s);return {py:.88,pz:-.49};},
choker:function(g,m){var s=subCadena(1.13,.15);tor(s,.32,.03,m,0,0,0,Math.PI/2);g.add(s);return {py:1.00,pz:-.44};},
larga:function(g,m){var s=subCadena(1.02,.35);tor(s,.44,.015,m,0,0,0,Math.PI/2);g.add(s);return {py:.76,pz:-.50};},
eslabones:function(g,m){var s=subCadena(1.05,.35);for(var i=0;i<12;i++){var a=i/12*Math.PI*2;var l=tor(s,.045,.012,m,Math.cos(a)*.40,0,Math.sin(a)*.40,0,0,0);l.rotation.set(i%2? Math.PI/2 : 0,0,i%2? 0 : Math.PI/2);}g.add(s);return {py:.90,pz:-.48};},
terciopelo:function(g,m){var s=subCadena(1.05,.35);tor(s,.36,.045,ROJO,0,0,0,Math.PI/2);g.add(s);return {py:.90,pz:-.48};},
pinchos:function(g,m){var s=subCadena(1.05,.35);tor(s,.38,.014,m,0,0,0,Math.PI/2);for(var i=0;i<8;i++){var a=i/8*Math.PI*2;con(s,.014,.06,m,Math.cos(a)*.40,.02,Math.sin(a)*.40,Math.sin(a)*.8,0,-Math.cos(a)*.8);}g.add(s);return {py:.90,pz:-.48};},
cordon:function(g,m){var s=subCadena(1.05,.35);tor(s,.38,.012,CUERO,0,0,0,Math.PI/2);sph(s,.025,CUERO,0,0,.38,6,5);g.add(s);return {py:.90,pz:-.48};}
};
// --- dijes (31 tipos distintos, al frente del pecho) ---
var DIJES={
ninguno:function(g,m,py,pz){},
corazon:function(g,m,py,pz){mesh(g,corazonGeo(.13),m,0,py,pz-.02,0,Math.PI,0);},
cruz:function(g,m,py,pz){box(g,.04,.13,.04,m,0,py,pz-.02);box(g,.09,.04,.04,m,0,py+.02,pz-.02);},
estrella:function(g,m,py,pz){mesh(g,estrellaGeo(.12),m,0,py,pz-.02,0,Math.PI,0);},
luna:function(g,m,py,pz){tor(g,.075,.02,m,0,py,pz-.02,0,0,.5,Math.PI*1.3);sph(g,.018,m,.055,py+.05,pz-.02,6,4);},
gema:function(g,m,py,pz){oct(g,.07,m,0,py,pz-.02,.8);},
perla:function(g,m,py,pz){sph(g,.065,PERLA,0,py,pz-.02,10,8);},
moneda:function(g,m,py,pz){cyl(g,.065,.065,.02,14,m,0,py,pz-.02,Math.PI/2);cyl(g,.048,.048,.026,14,0xd4af37,0,py,pz-.02,Math.PI/2);},
llave:function(g,m,py,pz){tor(g,.035,.012,m,0,py+.05,pz-.02);box(g,.02,.11,.015,m,0,py-.02,pz-.02);box(g,.035,.016,.015,m,.015,py-.06,pz-.02);box(g,.022,.016,.015,m,.01,py-.078,pz-.02);},
ancla:function(g,m,py,pz){cyl(g,.014,.014,.11,6,m,0,py,pz-.02);box(g,.07,.014,.014,m,0,py+.045,pz-.02);tor(g,.04,.012,m,0,py-.06,pz-.02,0,0,0,Math.PI);},
calavera:function(g,m,py,pz){var s=sph(g,.06,m,0,py,pz-.02,8,6);s.scale.y=.9;box(g,.06,.035,.045,m,0,py-.06,pz-.03);sph(g,.014,NEGRO,-.022,py+.01,pz-.07,6,4);sph(g,.014,NEGRO,.022,py+.01,pz-.07,6,4);},
flor:function(g,m,py,pz){sph(g,.03,0xffcc33,0,py,pz-.02,6,5);for(var i=0;i<5;i++){var a=i/5*Math.PI*2;sph(g,.026,m,Math.cos(a)*.055,py+Math.sin(a)*.055,pz-.02,6,5);}},
mariposa:function(g,m,py,pz){box(g,.085,.06,.012,m,-.055,py+.01,pz-.02,0,0,.4);box(g,.085,.06,.012,m,.055,py+.01,pz-.02,0,0,-.4);cyl(g,.014,.014,.08,6,NEGRO,0,py,pz-.02);},
rayo:function(g,m,py,pz){mesh(g,rayoGeo(.12),m,0,py,pz-.02,0,Math.PI,0);},
sol:function(g,m,py,pz){sph(g,.05,m,0,py,pz-.02,8,6);for(var i=0;i<8;i++){var a=i/8*Math.PI*2;con(g,.01,.04,m,Math.cos(a)*.075,py+Math.sin(a)*.075,pz-.02,0,0,a-Math.PI/2);}},
colmillo:function(g,m,py,pz){con(g,.03,.1,BLANCO,0,py-.02,pz-.02,0,0,Math.PI);tor(g,.035,.012,m,0,py+.035,pz-.02,0,0,0,Math.PI);},
concha:function(g,m,py,pz){var s=sph(g,.06,m,0,py,pz-.02,8,6);s.scale.set(1,.75,.35);box(g,.1,.012,.02,m,0,py+.02,pz-.05,0,0,.3);box(g,.1,.012,.02,m,0,py-.02,pz-.05,0,0,-.3);},
dado:function(g,m,py,pz){box(g,.09,.09,.09,m,0,py,pz-.02);sph(g,.014,NEGRO,0,py+.015,pz-.07,6,4);sph(g,.014,NEGRO,-.025,py-.025,pz-.07,6,4);},
candado:function(g,m,py,pz){box(g,.08,.09,.035,m,0,py-.01,pz-.02);tor(g,.035,.012,m,0,py+.05,pz-.02,0,0,0,Math.PI);},
pluma:function(g,m,py,pz){box(g,.03,.13,.01,m,0,py,pz-.02,0,0,.3);cyl(g,.006,.006,.12,5,0xdddddd,0,py,pz-.02,0,0,.3);},
hoja:function(g,m,py,pz){var l=sph(g,.06,m,0,py,pz-.02,8,6);l.scale.set(.45,1,.2);cyl(g,.007,.007,.05,5,0x3a8a3a,0,py-.07,pz-.02);},
planeta:function(g,m,py,pz){sph(g,.055,m,0,py,pz-.02,8,6);tor(g,.085,.01,0xd4af37,0,py,pz-.02,1.1,0,0);},
infinito:function(g,m,py,pz){tor(g,.038,.012,m,-.04,py,pz-.02);tor(g,.038,.012,m,.04,py,pz-.02);},
trebol:function(g,m,py,pz){sph(g,.03,m,0,py+.025,pz-.02,6,5);sph(g,.03,m,-.028,py-.018,pz-.02,6,5);sph(g,.03,m,.028,py-.018,pz-.02,6,5);cyl(g,.007,.007,.06,5,m,0,py-.06,pz-.02);},
campana:function(g,m,py,pz){con(g,.06,.08,m,0,py,pz-.02);sph(g,.016,0xd4af37,0,py-.05,pz-.02,6,4);},
ojo:function(g,m,py,pz){var e=sph(g,.055,BLANCO,0,py,pz-.02,8,6);e.scale.set(1,.7,.5);sph(g,.02,NEGRO,0,py,pz-.05,6,4);},
corona:function(g,m,py,pz){cyl(g,.06,.07,.035,8,m,0,py,pz-.02);con(g,.014,.05,m,-.035,py+.04,pz-.02);con(g,.014,.06,m,0,py+.045,pz-.02);con(g,.014,.05,m,.035,py+.04,pz-.02);},
gota:function(g,m,py,pz){sph(g,.05,m,0,py-.01,pz-.02,8,6);con(g,.045,.08,m,0,py+.05,pz-.02);},
herradura:function(g,m,py,pz){tor(g,.06,.016,m,0,py,pz-.02,0,0,0,Math.PI*1.4);sph(g,.02,m,-.055,py-.02,pz-.02,6,4);sph(g,.02,m,.055,py-.02,pz-.02,6,4);},
pez:function(g,m,py,pz){con(g,.035,.1,m,0,py,pz-.02,0,0,Math.PI/2);con(g,.03,.05,m,-.07,py,pz-.02,0,0,-Math.PI/2);sph(g,.01,NEGRO,.03,py+.015,pz-.045,6,4);},
nota:function(g,m,py,pz){sph(g,.03,m,-.03,py-.04,pz-.02,6,5);box(g,.014,.11,.014,m,.01,py,pz-.02);box(g,.05,.014,.014,m,.032,py+.045,pz-.02);}
};
function collar(c,e){var g=G();var pos=CADENAS[e.c](g,mat(c,e.m));if(e.d&&e.d!=='ninguno'){tor(g,.02,.008,mat(c,e.m),0,pos.py+.09,pos.pz+.01);DIJES[e.d](g,mat(c,e.g),pos.py,pos.pz);}return g;}
// --- catálogo: 56 collares, cada uno con par (cadena, dije) único ---
// c=cadena, d=dije, m=material de la cadena, g=material del dije
var D=[
{id:'collar_cadena_fina',nom:'Cadena fina de oro',c:'fina',d:'ninguno',m:ORO},
{id:'collar_cadena_gruesa',nom:'Cadena gruesa de plata',c:'gruesa',d:'ninguno',m:PLATA},
{id:'collar_perlas',nom:'Collar de perlas',c:'perlas',d:'ninguno',m:PERLA},
{id:'collar_choker_negro',nom:'Choker negro',c:'choker',d:'ninguno',m:NEGRO},
{id:'collar_corazon',nom:'Collar corazón',c:'fina',d:'corazon',m:ORO,g:RUBI},
{id:'collar_doble_corazon',nom:'Collar doble corazón',c:'doble',d:'corazon',m:ORO,g:ROSAC},
{id:'collar_cuentas_corazon',nom:'Collar de cuentas con corazón',c:'cuentas',d:'corazon',m:ROSAC,g:ROSAC},
{id:'collar_choker_corazon',nom:'Choker con corazón',c:'choker',d:'corazon',m:NEGRO,g:RUBI},
{id:'collar_cruz_oro',nom:'Collar cruz de oro',c:'fina',d:'cruz',m:ORO,g:ORO},
{id:'collar_cruz_plata',nom:'Collar cruz de plata',c:'gruesa',d:'cruz',m:PLATA,g:PLATA},
{id:'collar_perlas_cruz',nom:'Collar de perlas con cruz',c:'perlas',d:'cruz',m:PERLA,g:PLATA},
{id:'collar_estrella',nom:'Collar estrella',c:'fina',d:'estrella',m:ORO,g:TOP},
{id:'collar_larga_estrella',nom:'Collar largo con estrella',c:'larga',d:'estrella',m:ORO,g:TOP},
{id:'collar_luna',nom:'Collar luna creciente',c:'doble',d:'luna',m:PLATA,g:PLATA},
{id:'collar_larga_luna',nom:'Collar largo con luna',c:'larga',d:'luna',m:PLATA,g:PLATA},
{id:'collar_gema_rubi',nom:'Collar con rubí',c:'gruesa',d:'gema',m:ORO,g:RUBI},
{id:'collar_gema_esmeralda',nom:'Collar con esmeralda',c:'fina',d:'gema',m:ORO,g:ESM},
{id:'collar_terciopelo_gema',nom:'Collar de terciopelo con gema',c:'terciopelo',d:'gema',m:ROJO,g:DIAM},
{id:'collar_perla_gota',nom:'Collar perla gota',c:'perlas',d:'perla',m:PERLA,g:PERLA},
{id:'collar_moneda',nom:'Collar moneda de oro',c:'gruesa',d:'moneda',m:ORO,g:ORO},
{id:'collar_moneda_cobre',nom:'Collar moneda de cobre',c:'cuero',d:'moneda',m:CUERO,g:COBRE},
{id:'collar_llave',nom:'Collar llave',c:'fina',d:'llave',m:ORO,g:ORO},
{id:'collar_ancla',nom:'Collar ancla',c:'cuero',d:'ancla',m:CUERO,g:COBRE},
{id:'collar_eslabones_ancla',nom:'Collar de eslabones con ancla',c:'eslabones',d:'ancla',m:ACERO,g:ACERO},
{id:'collar_calavera',nom:'Collar calavera',c:'cuero',d:'calavera',m:CUERO,g:PLATA},
{id:'collar_negro_calavera',nom:'Collar negro con calavera',c:'pinchos',d:'calavera',m:NEGRO,g:PLATA},
{id:'collar_flor',nom:'Collar flor',c:'cuentas',d:'flor',m:ROSAC,g:ROSAC},
{id:'collar_doble_flor',nom:'Collar doble con flor',c:'doble',d:'flor',m:COBRE,g:ROSAC},
{id:'collar_mariposa',nom:'Collar mariposa',c:'fina',d:'mariposa',m:PLATA,g:AMAT},
{id:'collar_rosa_mariposa',nom:'Collar de perlas con mariposa',c:'perlas',d:'mariposa',m:PERLA,g:AMAT},
{id:'collar_rayo',nom:'Collar rayo',c:'fina',d:'rayo',m:ORO,g:TOP},
{id:'collar_sol',nom:'Collar sol',c:'gruesa',d:'sol',m:ORO,g:TOP},
{id:'collar_plata_sol',nom:'Collar sol de plata',c:'fina',d:'sol',m:PLATA,g:TOP},
{id:'collar_colmillo',nom:'Collar colmillo',c:'cuero',d:'colmillo',m:CUERO,g:BLANCO},
{id:'collar_concha',nom:'Collar concha de mar',c:'cuentas',d:'concha',m:ROSAC,g:ROSAC},
{id:'collar_dado',nom:'Collar dado',c:'fina',d:'dado',m:NEGRO,g:BLANCO},
{id:'collar_candado',nom:'Collar candado',c:'gruesa',d:'candado',m:ORO,g:ORO},
{id:'collar_pluma',nom:'Collar pluma',c:'fina',d:'pluma',m:ORO,g:TURQ},
{id:'collar_hoja',nom:'Collar hoja',c:'cuentas',d:'hoja',m:PLATA,g:ESM},
{id:'collar_planeta',nom:'Collar planeta',c:'doble',d:'planeta',m:ORO,g:ZAF},
{id:'collar_oro_planeta',nom:'Collar planeta de oro',c:'gruesa',d:'planeta',m:ORO,g:AMAT},
{id:'collar_infinito',nom:'Collar infinito',c:'fina',d:'infinito',m:PLATA,g:PLATA},
{id:'collar_infinito_oro',nom:'Collar infinito de oro',c:'doble',d:'infinito',m:ORO,g:ORO},
{id:'collar_trebol',nom:'Collar trébol',c:'fina',d:'trebol',m:ORO,g:ESM},
{id:'collar_campana',nom:'Collar campana',c:'cuero',d:'campana',m:CUERO,g:COBRE},
{id:'collar_ojo',nom:'Collar ojo',c:'fina',d:'ojo',m:ORO,g:ZAF},
{id:'collar_corona',nom:'Collar corona',c:'gruesa',d:'corona',m:ORO,g:RUBI},
{id:'collar_gota',nom:'Collar largo gota de agua',c:'larga',d:'gota',m:PLATA,g:TURQ},
{id:'collar_herradura',nom:'Collar herradura',c:'cuero',d:'herradura',m:CUERO,g:COBRE},
{id:'collar_pez',nom:'Collar pez',c:'cuentas',d:'pez',m:TURQ,g:TURQ},
{id:'collar_nota',nom:'Collar nota musical',c:'fina',d:'nota',m:ORO,g:ORO},
{id:'collar_choker_pinchos',nom:'Choker con pinchos',c:'pinchos',d:'ninguno',m:NEGRO},
{id:'collar_cordon_cuero',nom:'Collar cordón de cuero',c:'cordon',d:'ninguno',m:CUERO},
{id:'collar_largo_gema',nom:'Collar largo con gema',c:'larga',d:'gema',m:PLATA,g:AMAT},
{id:'collar_cordon_colmillo',nom:'Collar cordón con colmillo',c:'cordon',d:'colmillo',m:CUERO,g:BLANCO},
{id:'collar_eslabones_gema',nom:'Collar de eslabones con gema',c:'eslabones',d:'gema',m:ACERO,g:ZAF}
];
var out=D.map(function(e){return {id:e.id,nom:e.nom,cat:'collar',ancla:'persona',build:function(c){return collar(c,e);}};});
window.CATALOGO_COLLARES=out;
})();
