(function(){
var T=THREE;
function M(c){return new T.MeshStandardMaterial({color:c,roughness:.8});}
function G(){return new T.Group();}
function mesh(g,geo,c,x,y,z,rx,ry,rz){var m=new T.Mesh(geo,c.isMaterial?c:M(c));m.position.set(x||0,y||0,z||0);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;}
function box(g,w,h,d,c,x,y,z,rx,ry,rz){return mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);}
function cyl(g,rt,rb,h,s,c,x,y,z,rx,ry,rz){return mesh(g,new T.CylinderGeometry(rt,rb,h,s),c,x,y,z,rx,ry,rz);}
function tor(g,r,t,c,x,y,z,rx,ry,rz,arc,seg){return mesh(g,new T.TorusGeometry(r,t,6,seg||16,arc||Math.PI*2),c,x,y,z,rx,ry,rz);}
function sph(g,r,c,x,y,z,ws,hs){return mesh(g,new T.SphereGeometry(r,ws||8,hs||6),c,x,y,z);}
function oct(g,r,c,x,y,z){return mesh(g,new T.OctahedronGeometry(r),c,x,y,z);}
var EX=.62, EY=-.12, EZ=-.05; /* orejas, coords de cabeza (igual que 'aretes' en accesorios.js) */
var ORO=0xd4af37, PLATA=0xdddddd, NEGRO=0x1a1a1a, PERLA=0xfff8f0, ROJO=0xcc2222, ROSA=0xff88bb;

/* ---------- componentes ---------- */
function par(g, fn){fn(-1);fn(1);}
function aroE(g, s, r, tube, col){tor(g,r,tube,col,s*EX,EY,EZ,0,Math.PI/2,0);}
function tachuela(g, s, r, col){sph(g,r,col,s*EX,EY,EZ,8,6);}
function formaEstrella(r1,r2){var s=new T.Shape();for(var i=0;i<10;i++){var a=i/10*Math.PI*2-Math.PI/2,r=i%2?r2:r1,x=Math.cos(a)*r,y=Math.sin(a)*r;if(i===0)s.moveTo(x,y);else s.lineTo(x,y);}return s;}
function estrella(g,r,col,x,y,z){mesh(g,new T.ExtrudeGeometry(formaEstrella(r,r*.45),{depth:.015,bevelEnabled:false}),col,x,y,z);}
function corazon(g,r,col,x,y,z){
  sph(g,r*.5,col,x-r*.42,y+r*.18,z,8,6);
  sph(g,r*.5,col,x+r*.42,y+r*.18,z,8,6);
  mesh(g,new T.ConeGeometry(r*.78,r*1.05,4),col,x,y-r*.32,z,Math.PI,Math.PI/4,0);
}
function lagrima(g,r,col,x,y,z){
  mesh(g,new T.ConeGeometry(r*.7,r*.9,10),col,x,y+r*.45,z);
  sph(g,r*.7,col,x,y,z,8,6);
}
function flor(g,r,colC,colP,x,y,z){
  sph(g,r*.35,colC,x,y,z,8,6);
  for(var k=0;k<5;k++){var a=k/5*Math.PI*2;sph(g,r*.32,colP,x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62,z,8,6);}
}
function pluma(g,r,col,x,y,z){
  var f=mesh(g,new T.ConeGeometry(r*.5,r*2.2,6),col,x,y-r*.4,z);
  f.scale.set(1,1,.3);
  cyl(g,.008,.008,r*1.4,4,0x8b5a2b,x,y-r*.4,z);
}
function eslabones(g, s, n){
  var x=s*EX, y=EY;
  for(var k=0;k<n;k++){y-=.035;sph(g,.011,ORO,x,y,EZ,6,4);}
  return y;
}
function colgante(g, x, y, z, forma, col, col2){
  cyl(g,.005,.005,.05,4,col,x,y-.025,z);
  if(forma==='perla') sph(g,.028,PERLA,x,y-.07,z,8,6);
  else if(forma==='gema') oct(g,.03,col,x,y-.07,z);
  else if(forma==='flor') flor(g,.05,col,col2,x,y-.07,z);
  else if(forma==='estrella') estrella(g,.035,col,x,y-.07,z);
  else if(forma==='corazon') corazon(g,.04,col,x,y-.07,z);
  else if(forma==='gota') lagrima(g,.035,col,x,y-.07,z);
  else if(forma==='bola') sph(g,.025,col,x,y-.07,z,8,6);
  else if(forma==='luna') tor(g,.035,.01,col,x,y-.07,z,0,0,0,Math.PI*1.2);
  else if(forma==='sol'){sph(g,.025,col,x,y-.07,z,8,6);for(var k=0;k<6;k++){var a=k/6*Math.PI*2;box(g,.006,.02,.004,col,x+Math.sin(a)*.04,y-.07+Math.cos(a)*.04,z,0,0,-a);}}
}
function candelabro(g, s, col, col2, forma){
  var x=s*EX;
  sph(g,.032,col,x,EY,EZ,8,6);
  [-.05,0,.05].forEach(function(dx){colgante(g,x+dx,EY-.03,EZ,'bola',col,col2);});
  [-.1,-.05,0,.05,.1].forEach(function(dx){colgante(g,x+dx,EY-.1,EZ,forma,col,col2);});
}
function dangle(g, s, n, forma, col, col2){
  var y=eslabones(g, s, n);
  colgante(g, s*EX, y+.02, EZ, forma, col, col2);
}

/* ---------- catálogo: 50 aretes (par izquierdo + derecho) ---------- */
var A=[
/* tachuelas */
{id:'arete_bola_dorada',nom:'Arete bola dorada',b:function(c){var g=G();par(g,function(s){tachuela(g,s,.05,ORO);});return g;}},
{id:'arete_perla',nom:'Arete de perla',b:function(c){var g=G();par(g,function(s){tachuela(g,s,.055,PERLA);});return g;}},
{id:'arete_diamante',nom:'Arete de diamante',b:function(c){var g=G();par(g,function(s){oct(g,.05,0xffffff,s*EX,EY,EZ);});return g;}},
{id:'arete_estrella',nom:'Arete de estrella',b:function(c){var g=G();par(g,function(s){estrella(g,.05,0xffd700,s*EX,EY,EZ);});return g;}},
{id:'arete_corazon',nom:'Arete de corazón',b:function(c){var g=G();par(g,function(s){corazon(g,.05,ROJO,s*EX,EY,EZ);});return g;}},
{id:'arete_flor',nom:'Arete de flor',b:function(c){var g=G();par(g,function(s){flor(g,.05,0xffd700,ROSA,s*EX,EY,EZ);});return g;}},
{id:'arete_cuadrado',nom:'Arete cuadrado',b:function(c){var g=G();par(g,function(s){box(g,.07,.07,.02,PLATA,s*EX,EY,EZ);});return g;}},
{id:'arete_cruz',nom:'Arete de cruz',b:function(c){var g=G();par(g,function(s){var x=s*EX;box(g,.015,.06,.012,ORO,x,EY,EZ);box(g,.05,.015,.012,ORO,x,EY+.01,EZ);});return g;}},
{id:'arete_luna',nom:'Arete de luna',b:function(c){var g=G();par(g,function(s){tor(g,.04,.01,ORO,s*EX,EY,EZ,0,0,.5,Math.PI*1.2);});return g;}},
{id:'arete_mariposa',nom:'Arete de mariposa',b:function(c){var g=G();par(g,function(s){var x=s*EX;
  var w1=sph(g,.035,ROSA,x-.03,EY+.02,EZ,8,6);w1.scale.set(1,.7,.3);
  var w2=sph(g,.035,ROSA,x+.03,EY+.02,EZ,8,6);w2.scale.set(1,.7,.3);
  cyl(g,.01,.01,.06,6,NEGRO,x,EY,EZ);});return g;}},
/* aros */
{id:'arete_aro_pequeno',nom:'Arete de aro pequeño',b:function(c){var g=G();par(g,function(s){aroE(g,s,.05,.012,ORO);});return g;}},
{id:'arete_aro_mediano',nom:'Arete de aro mediano',b:function(c){var g=G();par(g,function(s){aroE(g,s,.09,.014,PLATA);});return g;}},
{id:'arete_aro_grande',nom:'Arete de aro grande',b:function(c){var g=G();par(g,function(s){aroE(g,s,.14,.016,ORO);});return g;}},
{id:'arete_aro_grueso',nom:'Arete de aro grueso',b:function(c){var g=G();par(g,function(s){aroE(g,s,.1,.025,ORO);});return g;}},
{id:'arete_aro_doble',nom:'Arete de aro doble',b:function(c){var g=G();par(g,function(s){aroE(g,s,.09,.012,ORO);tor(g,.06,.01,PLATA,s*EX+s*.02,EY,EZ,0,Math.PI/2,0);});return g;}},
{id:'arete_aro_retorcido',nom:'Arete de aro retorcido',b:function(c){var g=G();par(g,function(s){tor(g,.09,.012,ORO,s*EX,EY,EZ,0,Math.PI/2,0);tor(g,.09,.012,PLATA,s*EX,EY,EZ,0,Math.PI/2,.5);});return g;}},
{id:'arete_huggie',nom:'Arete huggie',b:function(c){var g=G();par(g,function(s){aroE(g,s,.045,.02,ORO);});return g;}},
{id:'arete_aro_perlas',nom:'Arete de aro con perlas',b:function(c){var g=G();par(g,function(s){aroE(g,s,.09,.012,ORO);for(var k=0;k<6;k++){var a=k/6*Math.PI*2;sph(g,.01,PERLA,s*EX,EY+Math.sin(a)*.09,EZ+Math.cos(a)*.09,6,4);}});return g;}},
{id:'arete_aro_cuadrado',nom:'Arete de aro cuadrado',b:function(c){var g=G();par(g,function(s){var x=s*EX;
  box(g,.012,.12,.012,ORO,x,EY,EZ-.06);box(g,.012,.12,.012,ORO,x,EY,EZ+.06);
  box(g,.012,.012,.12,ORO,x,EY+.06,EZ);box(g,.012,.012,.12,ORO,x,EY-.06,EZ);});return g;}},
{id:'arete_aro_negro',nom:'Arete de aro negro',b:function(c){var g=G();par(g,function(s){aroE(g,s,.11,.015,NEGRO);});return g;}},
/* gotas */
{id:'arete_gota_perla',nom:'Arete gota de perla',b:function(c){var g=G();par(g,function(s){tachuela(g,s,.03,ORO);cyl(g,.006,.006,.03,4,ORO,s*EX,EY-.04,EZ);sph(g,.035,PERLA,s*EX,EY-.08,EZ,8,6);});return g;}},
{id:'arete_gota_cristal',nom:'Arete gota de cristal',b:function(c){var g=G();par(g,function(s){tachuela(g,s,.03,PLATA);cyl(g,.006,.006,.03,4,PLATA,s*EX,EY-.04,EZ);var o=oct(g,.035,0x88ccff,s*EX,EY-.09,EZ);o.scale.set(1,1.6,1);});return g;}},
{id:'arete_gota_lagrima',nom:'Arete gota lágrima',b:function(c){var g=G();par(g,function(s){tachuela(g,s,.03,ORO);lagrima(g,.035,0x66aaff,s*EX,EY-.1,EZ);});return g;}},
{id:'arete_gota_moneda',nom:'Arete gota de moneda',b:function(c){var g=G();par(g,function(s){tachuela(g,s,.03,ORO);cyl(g,.006,.006,.03,4,ORO,s*EX,EY-.04,EZ);cyl(g,.03,.03,.008,16,ORO,s*EX,EY-.08,EZ,Math.PI/2);});return g;}},
{id:'arete_gota_estrella',nom:'Arete gota de estrella',b:function(c){var g=G();par(g,function(s){tachuela(g,s,.03,ORO);cyl(g,.006,.006,.03,4,ORO,s*EX,EY-.04,EZ);estrella(g,.04,0xffd700,s*EX,EY-.09,EZ);});return g;}},
{id:'arete_gota_corazon',nom:'Arete gota de corazón',b:function(c){var g=G();par(g,function(s){tachuela(g,s,.03,ORO);cyl(g,.006,.006,.03,4,ORO,s*EX,EY-.04,EZ);corazon(g,.04,ROJO,s*EX,EY-.1,EZ);});return g;}},
{id:'arete_gota_luna',nom:'Arete gota de luna',b:function(c){var g=G();par(g,function(s){tachuela(g,s,.03,PLATA);cyl(g,.006,.006,.03,4,PLATA,s*EX,EY-.04,EZ);tor(g,.035,.01,PLATA,s*EX,EY-.09,EZ,0,0,.5,Math.PI*1.2);});return g;}},
{id:'arete_gota_flor',nom:'Arete gota de flor',b:function(c){var g=G();par(g,function(s){tachuela(g,s,.03,ORO);cyl(g,.006,.006,.03,4,ORO,s*EX,EY-.04,EZ);flor(g,.045,0xffd700,ROSA,s*EX,EY-.1,EZ);});return g;}},
{id:'arete_gota_hoja',nom:'Arete gota de hoja',b:function(c){var g=G();par(g,function(s){tachuela(g,s,.03,ORO);cyl(g,.006,.006,.03,4,ORO,s*EX,EY-.04,EZ);var h=sph(g,.04,0x3a8a3a,s*EX,EY-.1,EZ,8,6);h.scale.set(.6,1.3,.25);});return g;}},
{id:'arete_gota_sol',nom:'Arete gota de sol',b:function(c){var g=G();par(g,function(s){tachuela(g,s,.03,ORO);cyl(g,.006,.006,.03,4,ORO,s*EX,EY-.04,EZ);sph(g,.028,0xffd700,s*EX,EY-.09,EZ,8,6);for(var k=0;k<6;k++){var a=k/6*Math.PI*2;box(g,.006,.02,.004,0xffd700,s*EX+Math.sin(a)*.045,EY-.09+Math.cos(a)*.045,EZ,0,0,-a);}});return g;}},
/* colgantes */
{id:'arete_cadena_estrella',nom:'Arete cadena con estrella',b:function(c){var g=G();par(g,function(s){dangle(g,s,3,'estrella',ORO,ROSA);});return g;}},
{id:'arete_cadena_corazon',nom:'Arete cadena con corazón',b:function(c){var g=G();par(g,function(s){dangle(g,s,3,'corazon',ORO,ROJO);});return g;}},
{id:'arete_pluma',nom:'Arete de pluma',b:function(c){var g=G();par(g,function(s){pluma(g,.05,0x66aaff,s*EX,EY+.02,EZ);});return g;}},
{id:'arete_borla',nom:'Arete de borla',b:function(c){var g=G();par(g,function(s){var x=s*EX;mesh(g,new T.ConeGeometry(.03,.09,8),ROSA,x,EY-.1,EZ,Math.PI,0,0);for(var k=0;k<4;k++){cyl(g,.004,.004,.06,4,ROSA,x-.015+k*.01,EY-.16,EZ);}});return g;}},
{id:'arete_cadena_perlas',nom:'Arete cadena de perlas',b:function(c){var g=G();par(g,function(s){var x=s*EX,y=EY;for(var k=0;k<4;k++){y-=.04;sph(g,.018,PERLA,x,y,EZ,8,6);}sph(g,.03,PERLA,x,y-.05,EZ,8,6);});return g;}},
{id:'arete_nota_musical',nom:'Arete de nota musical',b:function(c){var g=G();par(g,function(s){var y=eslabones(g,s,2);var x=s*EX;sph(g,.02,NEGRO,x,y-.02,EZ,8,6);cyl(g,.005,.005,.07,4,NEGRO,x+.02,y+.01,EZ);box(g,.025,.008,.008,NEGRO,x+.032,y+.045,EZ);});return g;}},
{id:'arete_llave',nom:'Arete de llave',b:function(c){var g=G();par(g,function(s){var y=eslabones(g,s,2);var x=s*EX;cyl(g,.008,.008,.09,6,ORO,x,y-.06,EZ);box(g,.02,.015,.008,ORO,x,y-.1,EZ);box(g,.014,.012,.008,ORO,x+.012,y-.1,EZ);});return g;}},
{id:'arete_ancla',nom:'Arete de ancla',b:function(c){var g=G();par(g,function(s){var y=eslabones(g,s,2);var x=s*EX;tor(g,.025,.008,ORO,x,y-.03,EZ,0,0,0,Math.PI);cyl(g,.008,.008,.08,6,ORO,x,y-.08,EZ);box(g,.05,.008,.008,ORO,x,y-.06,EZ);});return g;}},
/* candelabros */
{id:'arete_candelabro_clasico',nom:'Arete candelabro clásico',b:function(c){var g=G();par(g,function(s){candelabro(g,s,ORO,0xcc2222,'gema');});return g;}},
{id:'arete_candelabro_perlas',nom:'Arete candelabro de perlas',b:function(c){var g=G();par(g,function(s){candelabro(g,s,PLATA,PERLA,'perla');});return g;}},
{id:'arete_candelabro_cristal',nom:'Arete candelabro de cristal',b:function(c){var g=G();par(g,function(s){candelabro(g,s,0x88ccff,PERLA,'gema');});return g;}},
{id:'arete_candelabro_oro',nom:'Arete candelabro dorado',b:function(c){var g=G();par(g,function(s){candelabro(g,s,ORO,ORO,'bola');});return g;}},
{id:'arete_candelabro_flores',nom:'Arete candelabro de flores',b:function(c){var g=G();par(g,function(s){candelabro(g,s,ORO,ROSA,'flor');});return g;}},
/* trepadores / hilo / manguito */
{id:'arete_trepador',nom:'Arete trepador',b:function(c){var g=G();par(g,function(s){for(var k=0;k<4;k++){sph(g,.014,ORO,s*EX,EY+.06+k*.07,EZ-.02+k*.02,6,4);}sph(g,.02,ORO,s*EX,EY,EZ,8,6);});return g;}},
{id:'arete_hilo',nom:'Arete de hilo',b:function(c){var g=G();par(g,function(s){tor(g,.06,.006,PLATA,s*EX,EY-.03,EZ,0,Math.PI/2,0,Math.PI*1.4);sph(g,.015,PERLA,s*EX,EY-.1,EZ-.04,6,4);});return g;}},
{id:'arete_manguito',nom:'Arete manguito',b:function(c){var g=G();par(g,function(s){tor(g,.09,.015,ORO,s*EX,EY+.18,EZ,0,Math.PI/2,0,Math.PI);sph(g,.02,ORO,s*EX,EY,EZ,8,6);});return g;}},
/* temáticos */
{id:'arete_calavera',nom:'Arete de calavera',b:function(c){var g=G();par(g,function(s){var x=s*EX;sph(g,.035,0xffffff,x,EY-.06,EZ,8,6);sph(g,.008,NEGRO,x-.012,EY-.05,EZ-.03,6,4);sph(g,.008,NEGRO,x+.012,EY-.05,EZ-.03,6,4);box(g,.02,.02,.015,0xffffff,x,EY-.09,EZ);});return g;}},
{id:'arete_rayo',nom:'Arete de rayo',b:function(c){var g=G();par(g,function(s){var x=s*EX;box(g,.015,.07,.012,0xffd700,x+.01,EY-.05,EZ,0,0,.4);box(g,.015,.07,.012,0xffd700,x-.01,EY-.11,EZ,0,0,-.4);});return g;}},
{id:'arete_cereza',nom:'Arete de cereza',b:function(c){var g=G();par(g,function(s){var x=s*EX;sph(g,.025,0xcc2222,x-.02,EY-.07,EZ,8,6);sph(g,.025,0xcc2222,x+.02,EY-.09,EZ,8,6);cyl(g,.004,.004,.05,4,0x3a8a3a,x,EY-.03,EZ,0,0,.3);});return g;}},
{id:'arete_copo_nieve',nom:'Arete copo de nieve',b:function(c){var g=G();par(g,function(s){var x=s*EX;for(var k=0;k<6;k++){var a=k/6*Math.PI;box(g,.008,.07,.006,0xbfe3ff,x,EY-.06,EZ,0,0,a);}sph(g,.012,0xbfe3ff,x,EY-.06,EZ,6,4);});return g;}}
];
var out=[];
A.forEach(function(e){out.push({id:e.id,nom:e.nom,cat:'arete',ancla:'cabeza',build:e.b});});
window.CATALOGO_ARETES=out;
})();
