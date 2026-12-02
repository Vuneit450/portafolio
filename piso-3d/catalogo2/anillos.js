// Catálogo de ANILLOS — personalización de asesores en el piso 3D.
// Patrón del catálogo existente (piso-3d/catalogo/accesorios.js):
// IIFE, THREE global, low-poly, flatShading, cada entrada {id, nom, cat, ancla, build}
// build(c) recibe la paleta {ropa, ropa2, piel, ...} y devuelve un THREE.Group.
// Ancla 'persona': el anillo va en la mano izquierda en reposo,
// igual que el reloj existente: mano en (-.5, .26, 0), dedo hacia abajo.
// El aro es horizontal (plano XZ) y la gema va al frente (-z).
// Investigación: Roblox (UGC, collares de cadena y joyas), Zepeto (joyas
// statement y en capas), Gacha Life (estéticas pastel / edgy / kawaii:
// perlas, corazones, calaveras, cadenas), Core Keeper (anillos con gema,
// calavera, luna, espinas). Geometría 100 % original, procedural.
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
var ORO=0xd4af37,PLATA=0xc0c0c0,COBRE=0xb87333,ROSA=0xe0a387,PLAT=0xe5e4e2,NEGRO=0x1a1a1a,ACERO=0x8a8f98,BLANCO=0xf5f0e6;
var RUBI=0xcc1122,ESM=0x00aa55,ZAF=0x2255cc,DIAM=0xffffff,AMAT=0x9966cc,TOP=0xffaa00,ONIX=0x111111,TURQ=0x40c0c0,PERLA=0xf5f0e6,ROSAC=0xff88aa;
var HX=-.5,HY=.17,HZ=0,TX=-.5,TY=.17,TZ=-.10;
function mat(c,v){return (typeof v==='string')?M(c[v]):M(v);}
// --- formas 2D extruidas (de frente, -z) ---
function corazonGeo(s){var sh=new T.Shape();sh.moveTo(0,-.5*s);sh.bezierCurveTo(-.9*s,-.1*s,-.5*s,.7*s,0,.25*s);sh.bezierCurveTo(.5*s,.7*s,.9*s,-.1*s,0,-.5*s);return new T.ExtrudeGeometry(sh,{depth:.3*s,bevelEnabled:false});}
function estrellaGeo(s){var sh=new T.Shape();for(var i=0;i<10;i++){var a=i/10*Math.PI*2-Math.PI/2,r=(i%2? .4*s : s),x=Math.cos(a)*r,y=Math.sin(a)*r;if(i)sh.lineTo(x,y);else sh.moveTo(x,y);}sh.closePath();return new T.ExtrudeGeometry(sh,{depth:.3*s,bevelEnabled:false});}
function rayoGeo(s){var sh=new T.Shape();sh.moveTo(.1*s,.6*s);sh.lineTo(-.25*s,-.05*s);sh.lineTo(-.02*s,-.05*s);sh.lineTo(-.12*s,-.6*s);sh.lineTo(.28*s,.08*s);sh.lineTo(.03*s,.08*s);sh.closePath();return new T.ExtrudeGeometry(sh,{depth:.25*s,bevelEnabled:false});}
// --- aros (12 tipos distintos) ---
var BANDAS={
fina:function(g,m){tor(g,.085,.012,m,HX,HY,HZ,Math.PI/2);},
gruesa:function(g,m){tor(g,.085,.026,m,HX,HY,HZ,Math.PI/2);},
ancha:function(g,m){cyl(g,.105,.105,.055,14,m,HX,HY,HZ);},
doble:function(g,m){tor(g,.085,.012,m,HX,HY-.022,HZ,Math.PI/2);tor(g,.085,.012,m,HX,HY+.022,HZ,Math.PI/2);},
triple:function(g,m){tor(g,.085,.011,m,HX,HY-.026,HZ,Math.PI/2);tor(g,.085,.011,m,HX,HY,HZ,Math.PI/2);tor(g,.085,.011,m,HX,HY+.026,HZ,Math.PI/2);},
cuadrada:function(g,m){tor(g,.085,.02,m,HX,HY,HZ,Math.PI/2,0,0,0,4);},
trenzada:function(g,m){tor(g,.085,.012,m,HX,HY,HZ,Math.PI/2+.35);tor(g,.085,.012,m,HX,HY,HZ,Math.PI/2-.35);},
cuentas:function(g,m){for(var i=0;i<10;i++){var a=i/10*Math.PI*2;sph(g,.022,m,HX+Math.cos(a)*.088,HY,HZ+Math.sin(a)*.088,6,5);}},
picos:function(g,m){tor(g,.085,.012,m,HX,HY,HZ,Math.PI/2);for(var i=0;i<6;i++){var a=i/6*Math.PI*2;con(g,.012,.05,m,HX+Math.cos(a)*.1,HY+.02,HZ+Math.sin(a)*.1,Math.sin(a)*.8,0,-Math.cos(a)*.8);}},
abierta:function(g,m){var a0=.6,arc=Math.PI*1.6;tor(g,.085,.014,m,HX,HY,HZ,Math.PI/2,0,a0,arc);sph(g,.02,m,HX+Math.cos(a0)*.085,HY,HZ+Math.sin(a0)*.085,6,5);var a1=a0+arc;sph(g,.02,m,HX+Math.cos(a1)*.085,HY,HZ+Math.sin(a1)*.085,6,5);},
sello:function(g,m){tor(g,.085,.024,m,HX,HY,HZ,Math.PI/2);box(g,.11,.05,.02,m,HX,HY,-.095);},
ondulada:function(g,m){tor(g,.085,.011,m,HX,HY,HZ,Math.PI/2);for(var i=0;i<8;i++){var a=i/8*Math.PI*2;sph(g,.016,m,HX+Math.cos(a)*.088,HY+(i%2? .012 : -.012),HZ+Math.sin(a)*.088,6,5);}}
};
// --- remates / gemas (30 tipos distintos, al frente del aro) ---
var TOPES={
ninguno:function(g,m){},
gema:function(g,m){sph(g,.05,m,TX,TY,TZ-.02,10,8);},
cuadrada:function(g,m){box(g,.09,.09,.06,m,TX,TY,TZ-.01);},
corazon:function(g,m){mesh(g,corazonGeo(.09),m,TX,TY,TZ-.03,0,Math.PI,0);},
estrella:function(g,m){mesh(g,estrellaGeo(.09),m,TX,TY,TZ-.03,0,Math.PI,0);},
gota:function(g,m){sph(g,.045,m,TX,TY-.01,TZ-.02,8,6);con(g,.04,.07,m,TX,TY+.05,TZ-.02);},
calavera:function(g,m){var s=sph(g,.05,m,TX,TY,TZ-.02,8,6);s.scale.y=.9;box(g,.05,.03,.04,m,TX,TY-.05,TZ-.14);sph(g,.012,NEGRO,TX-.02,TY+.01,TZ-.16,6,4);sph(g,.012,NEGRO,TX+.02,TY+.01,TZ-.16,6,4);},
cruz:function(g,m){box(g,.03,.1,.03,m,TX,TY,TZ-.03);box(g,.07,.03,.03,m,TX,TY+.015,TZ-.03);},
luna:function(g,m){tor(g,.06,.015,m,TX,TY,TZ-.02,0,0,.5,Math.PI*1.3);sph(g,.014,m,TX+.045,TY+.04,TZ-.02,6,4);},
flor:function(g,m){sph(g,.025,0xffcc33,TX,TY,TZ-.02,6,5);for(var i=0;i<5;i++){var a=i/5*Math.PI*2;sph(g,.022,m,TX+Math.cos(a)*.045,TY+Math.sin(a)*.045,TZ-.02,6,5);}},
mariposa:function(g,m){box(g,.07,.05,.01,m,TX-.045,TY+.01,TZ-.02,0,0,.4);box(g,.07,.05,.01,m,TX+.045,TY+.01,TZ-.02,0,0,-.4);cyl(g,.012,.012,.07,6,NEGRO,TX,TY,TZ-.02);},
corona:function(g,m){cyl(g,.05,.06,.03,8,m,TX,TY,TZ-.02);con(g,.012,.04,m,TX-.03,TY+.035,TZ-.02);con(g,.012,.05,m,TX,TY+.04,TZ-.02);con(g,.012,.04,m,TX+.03,TY+.035,TZ-.02);},
dado:function(g,m){box(g,.08,.08,.08,m,TX,TY,TZ-.02);sph(g,.012,NEGRO,TX,TY+.01,TZ-.165,6,4);sph(g,.012,NEGRO,TX-.02,TY-.02,TZ-.165,6,4);},
moneda:function(g,m){cyl(g,.055,.055,.015,14,m,TX,TY,TZ-.02,Math.PI/2);cyl(g,.04,.04,.02,14,0xd4af37,TX,TY,TZ-.02,Math.PI/2);},
perla:function(g,m){sph(g,.06,PERLA,TX,TY,TZ-.02,10,8);},
rayo:function(g,m){mesh(g,rayoGeo(.09),m,TX,TY,TZ-.03,0,Math.PI,0);},
sol:function(g,m){sph(g,.04,m,TX,TY,TZ-.02,8,6);for(var i=0;i<8;i++){var a=i/8*Math.PI*2;con(g,.008,.03,m,TX+Math.cos(a)*.06,TY+Math.sin(a)*.06,TZ-.02,0,0,a-Math.PI/2);}},
llave:function(g,m){tor(g,.03,.01,m,TX,TY+.03,TZ-.02);box(g,.018,.09,.012,m,TX,TY-.02,TZ-.02);box(g,.03,.014,.012,m,TX+.012,TY-.05,TZ-.02);box(g,.02,.014,.012,m,TX+.008,TY-.065,TZ-.02);},
ancla:function(g,m){cyl(g,.012,.012,.09,6,m,TX,TY,TZ-.02);box(g,.06,.012,.012,m,TX,TY+.035,TZ-.02);tor(g,.035,.01,m,TX,TY-.05,TZ-.02,0,0,0,Math.PI);},
serpiente:function(g,m){tor(g,.06,.013,m,TX,TY,TZ-.02,0,0,.8,Math.PI*1.5);sph(g,.024,m,TX+.055,TY+.02,TZ-.02,6,5);con(g,.012,.04,m,TX-.05,TY-.03,TZ-.02,0,0,2.2);},
infinito:function(g,m){tor(g,.03,.01,m,TX-.032,TY,TZ-.02);tor(g,.03,.01,m,TX+.032,TY,TZ-.02);},
planeta:function(g,m){sph(g,.045,m,TX,TY,TZ-.02,8,6);tor(g,.07,.008,0xd4af37,TX,TY,TZ-.02,1.1,0,0);},
diamante:function(g,m){oct(g,.06,DIAM,TX,TY,TZ-.02,.75);},
esmeralda:function(g,m){box(g,.08,.06,.05,m,TX,TY,TZ-.01);box(g,.06,.02,.055,0x00cc66,TX,TY+.035,TZ-.01);},
ojo:function(g,m){var e=sph(g,.045,BLANCO,TX,TY,TZ-.02,8,6);e.scale.set(1,.7,.5);sph(g,.016,NEGRO,TX,TY,TZ-.145,6,4);},
hoja:function(g,m){var l=sph(g,.05,m,TX,TY,TZ-.02,8,6);l.scale.set(.45,1,.2);cyl(g,.006,.006,.04,5,0x3a8a3a,TX,TY-.06,TZ-.02);},
pluma:function(g,m){box(g,.025,.11,.008,m,TX,TY,TZ-.02,0,0,.3);cyl(g,.005,.005,.1,5,0xdddddd,TX,TY,TZ-.02,0,0,.3);},
candado:function(g,m){box(g,.07,.08,.03,m,TX,TY-.01,TZ-.02);tor(g,.03,.01,m,TX,TY+.045,TZ-.02,0,0,0,Math.PI);},
campana:function(g,m){con(g,.05,.07,m,TX,TY,TZ-.02);sph(g,.014,0xd4af37,TX,TY-.045,TZ-.02,6,4);},
trebol:function(g,m){sph(g,.025,m,TX,TY+.02,TZ-.02,6,5);sph(g,.025,m,TX-.022,TY-.015,TZ-.02,6,5);sph(g,.025,m,TX+.022,TY-.015,TZ-.02,6,5);cyl(g,.006,.006,.05,5,m,TX,TY-.05,TZ-.02);}
};
function anillo(c,e){var g=G();BANDAS[e.b](g,mat(c,e.m));if(e.t&&e.t!=='ninguno')TOPES[e.t](g,mat(c,e.g));return g;}
// --- catálogo: 56 anillos, cada uno con par (aro, remate) único ---
// b=aro, t=remate, m=material del aro, g=material de la gema/remate
var D=[
{id:'anillo_oro_simple',nom:'Anillo de oro simple',b:'fina',t:'ninguno',m:ORO},
{id:'anillo_plata_simple',nom:'Anillo de plata simple',b:'gruesa',t:'ninguno',m:PLATA},
{id:'anillo_ancho_negro',nom:'Anillo ancho negro',b:'ancha',t:'ninguno',m:NEGRO},
{id:'anillo_gema_rubi',nom:'Anillo con rubí',b:'fina',t:'gema',m:ORO,g:RUBI},
{id:'anillo_gema_esmeralda',nom:'Anillo con esmeralda',b:'gruesa',t:'gema',m:ORO,g:ESM},
{id:'anillo_gema_zafiro',nom:'Anillo con zafiro',b:'doble',t:'gema',m:PLATA,g:ZAF},
{id:'anillo_triple_gema',nom:'Anillo triple con gema',b:'triple',t:'gema',m:ORO,g:AMAT},
{id:'anillo_corazon_oro',nom:'Anillo corazón de oro',b:'fina',t:'corazon',m:ORO,g:RUBI},
{id:'anillo_corazon_plata',nom:'Anillo corazón de plata',b:'doble',t:'corazon',m:PLATA,g:ROSAC},
{id:'anillo_rosa_corazon',nom:'Anillo rosa corazón',b:'gruesa',t:'corazon',m:ROSA,g:ROSAC},
{id:'anillo_estrella',nom:'Anillo estrella',b:'fina',t:'estrella',m:ORO,g:TOP},
{id:'anillo_doble_estrella',nom:'Anillo doble estrella',b:'doble',t:'estrella',m:PLATA,g:TOP},
{id:'anillo_gota',nom:'Anillo gota de agua',b:'fina',t:'gota',m:PLATA,g:TURQ},
{id:'anillo_cobre_gota',nom:'Anillo cobre gota',b:'gruesa',t:'gota',m:COBRE,g:TURQ},
{id:'anillo_calavera',nom:'Anillo calavera',b:'ancha',t:'calavera',m:NEGRO,g:PLATA},
{id:'anillo_cruz',nom:'Anillo con cruz',b:'fina',t:'cruz',m:ORO,g:ORO},
{id:'anillo_luna',nom:'Anillo luna creciente',b:'doble',t:'luna',m:PLATA,g:PLATA},
{id:'anillo_flor',nom:'Anillo flor',b:'fina',t:'flor',m:ROSA,g:ROSAC},
{id:'anillo_flor_amatista',nom:'Anillo flor amatista',b:'doble',t:'flor',m:PLATA,g:AMAT},
{id:'anillo_mariposa',nom:'Anillo mariposa',b:'fina',t:'mariposa',m:PLATA,g:AMAT},
{id:'anillo_mariposa_oro',nom:'Anillo mariposa de oro',b:'trenzada',t:'mariposa',m:ORO,g:ROSAC},
{id:'anillo_corona',nom:'Anillo corona',b:'gruesa',t:'corona',m:ORO,g:RUBI},
{id:'anillo_corona_zafiro',nom:'Anillo corona con zafiro',b:'sello',t:'corona',m:ORO,g:ZAF},
{id:'anillo_dado',nom:'Anillo dado',b:'cuadrada',t:'dado',m:NEGRO,g:BLANCO},
{id:'anillo_moneda',nom:'Anillo moneda',b:'ancha',t:'moneda',m:ORO,g:ORO},
{id:'anillo_perla',nom:'Anillo perla',b:'fina',t:'perla',m:PLATA,g:PERLA},
{id:'anillo_ondulado_perla',nom:'Anillo ondulado con perla',b:'ondulada',t:'perla',m:PLATA,g:PERLA},
{id:'anillo_rayo',nom:'Anillo rayo',b:'fina',t:'rayo',m:ORO,g:TOP},
{id:'anillo_sol',nom:'Anillo sol',b:'gruesa',t:'sol',m:ORO,g:TOP},
{id:'anillo_sol_cobre',nom:'Anillo sol de cobre',b:'ancha',t:'sol',m:COBRE,g:TOP},
{id:'anillo_llave',nom:'Anillo llave',b:'fina',t:'llave',m:ORO,g:ORO},
{id:'anillo_llave_plata',nom:'Anillo llave de plata',b:'doble',t:'llave',m:PLATA,g:PLATA},
{id:'anillo_ancla',nom:'Anillo ancla',b:'gruesa',t:'ancla',m:PLATA,g:PLATA},
{id:'anillo_serpiente',nom:'Anillo serpiente',b:'trenzada',t:'serpiente',m:ORO,g:ESM},
{id:'anillo_infinito',nom:'Anillo infinito',b:'doble',t:'infinito',m:PLATA,g:PLATA},
{id:'anillo_infinito_oro',nom:'Anillo infinito de oro',b:'triple',t:'infinito',m:ORO,g:ORO},
{id:'anillo_planeta',nom:'Anillo planeta',b:'fina',t:'planeta',m:ORO,g:ZAF},
{id:'anillo_planeta_amatista',nom:'Anillo planeta amatista',b:'gruesa',t:'planeta',m:PLATA,g:AMAT},
{id:'anillo_esmeralda_cuadrada',nom:'Anillo esmeralda cuadrada',b:'cuadrada',t:'esmeralda',m:ORO,g:ESM},
{id:'anillo_ojo',nom:'Anillo ojo',b:'fina',t:'ojo',m:ORO,g:ZAF},
{id:'anillo_hoja',nom:'Anillo hoja',b:'fina',t:'hoja',m:PLATA,g:ESM},
{id:'anillo_pluma',nom:'Anillo pluma',b:'fina',t:'pluma',m:ORO,g:TURQ},
{id:'anillo_candado',nom:'Anillo candado',b:'gruesa',t:'candado',m:ORO,g:ORO},
{id:'anillo_campana',nom:'Anillo campana',b:'fina',t:'campana',m:PLATA,g:PLATA},
{id:'anillo_trebol',nom:'Anillo trébol',b:'fina',t:'trebol',m:ORO,g:ESM},
{id:'anillo_sello_oro',nom:'Anillo sello de oro',b:'sello',t:'ninguno',m:ORO},
{id:'anillo_sello_rubi',nom:'Anillo sello con rubí',b:'sello',t:'gema',m:ORO,g:RUBI},
{id:'anillo_cuentas_rubi',nom:'Anillo de cuentas con rubí',b:'cuentas',t:'gema',m:ORO,g:RUBI},
{id:'anillo_picos',nom:'Anillo con picos',b:'picos',t:'ninguno',m:NEGRO},
{id:'anillo_picos_diamante',nom:'Anillo con picos y diamante',b:'picos',t:'diamante',m:PLATA,g:DIAM},
{id:'anillo_abierto_corazon',nom:'Anillo abierto corazón',b:'abierta',t:'corazon',m:ROSA,g:ROSAC},
{id:'anillo_diamante',nom:'Anillo con diamante',b:'fina',t:'diamante',m:PLAT,g:DIAM},
{id:'anillo_cuadrado_onix',nom:'Anillo cuadrado ónix',b:'cuadrada',t:'cuadrada',m:NEGRO,g:ONIX},
{id:'anillo_cuadrado_calavera',nom:'Anillo cuadrado calavera',b:'cuadrada',t:'calavera',m:COBRE,g:PLATA},
{id:'anillo_gema_cuadrada',nom:'Anillo gema cuadrada',b:'fina',t:'cuadrada',m:ORO,g:ZAF},
{id:'anillo_trenzado_luna',nom:'Anillo trenzado luna',b:'trenzada',t:'luna',m:ORO,g:PLATA}
];
var out=D.map(function(e){return {id:e.id,nom:e.nom,cat:'anillo',ancla:'persona',build:function(c){return anillo(c,e);}};});
window.CATALOGO_ANILLOS=out;
})();
