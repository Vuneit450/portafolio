// Catálogo de ZAPATOS para personalizar asesores en el piso 3D.
// Geometría procedural original (Three.js, low-poly, flatShading), mismo
// patrón que piso-3d/catalogo/{ropa,accesorios}.js: IIFE que registra
// window.CATALOGO_ZAPATOS = [{id, nom, cat:'zapato', ancla:'persona', build(c)}].
// Cada build(c) devuelve un Group con el PAR (izquierdo + derecho).
//
// Coordenadas locales de la persona (ancla 'persona', grupo `p` del avatar):
//   - el suelo está en y=-.8 (el grupo `p` está a y=.8 sobre el suelo del piso)
//   - el tobillo va en x=±.22, z=-.05; la cara mira a -z (la punta va a -z)
//   - el torso (geoCuerpo) termina en y=.1, así que las piernas van de y=.1
//     a y=-.8; los zapatos se asientan con la suela en y=-.8.
// Paleta (como en el piso): c.ropa = color principal, c.ropa2 = acento,
// c.piel = tono de piel (puntas abiertas), c.pelo = pelo.
// Integración futura: añadir ['zapato','zapato'] a CAMPOS en piso-3d/index.html.
// OJO: el código AV2- guarda cada índice en UN carácter base36 (0-35); con
// 55 zapatos la fusión debe ampliar el codec (índice de 2 caracteres o
// campo propio) antes de cablear este catálogo al editor.
(function(){
var T=THREE;
function M(col,o){var m=new T.MeshStandardMaterial({color:col,roughness:.85,flatShading:true});if(o)for(var k in o)m[k]=o[k];return m;}
function G(){return new T.Group();}
function mesh(g,geo,c,x,y,z,rx,ry,rz){var m=new T.Mesh(geo,(c&&c.isMaterial)?c:M(c));m.position.set(x||0,y||0,z||0);if(rx||ry||rz)m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;}
function box(g,w,h,d,c,x,y,z,rx,ry,rz){return mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);}
function cyl(g,rt,rb,h,s,c,x,y,z,rx,ry,rz,open){return mesh(g,new T.CylinderGeometry(rt,rb,h,s,1,!!open),c,x,y,z,rx,ry,rz);}
function sph(g,r,c,x,y,z,sx,sy,sz){var m=mesh(g,new T.SphereGeometry(r,10,8),c,x,y,z);if(sx||sy||sz)m.scale.set(sx||1,sy||1,sz||1);return m;}
function cono(g,r,h,c,x,y,z,rx,ry,rz,s){return mesh(g,new T.ConeGeometry(r,h,s||8),c,x,y,z,rx,ry,rz);}
function tor(g,r,t,c,x,y,z,rx,ry,rz,arc){return mesh(g,new T.TorusGeometry(r,t,6,16,arc||Math.PI*2),c,x,y,z,rx,ry,rz);}

var PIE_X=.22, PIE_Z=-.05, SUELO=-.8;
var SUELA_BLANCA=0xf2f2f2, SUELA_NEGRA=0x222222, SUELA_GOMA=0xc89b6a, CUERO_OSC=0x5a3a20;

// Contorno del pie en el plano de la suela (x=ancho, y=largo; la punta va a -y).
// Tras rotateX(PI/2) la y del shape pasa a ser la z del mundo (punta a -z)
// y la profundidad de extrusión pasa a ser -y (la suela baja desde su cara superior).
function formaPie(len,wid,punta){
  var s=new T.Shape(), hl=len/2, hw=wid/2, aw=hw*(punta==='ancha'?1.28:1);
  s.moveTo(-hw*.72, hl*.42);
  s.quadraticCurveTo(-hw*.98, hl*.72, 0, hl*.8);
  s.quadraticCurveTo(hw*.98, hl*.72, hw*.72, hl*.42);
  s.lineTo(aw*.98, -hl*.08);
  if(punta==='cuadrada'){ s.lineTo(aw*.94, -hl*.8); s.lineTo(-aw*.94, -hl*.8); s.lineTo(-aw*.98, -hl*.08); }
  else if(punta==='puntiaguda'){ s.quadraticCurveTo(aw*.95, -hl*.5, 0, -hl*1.04); s.quadraticCurveTo(-aw*.95, -hl*.5, -aw*.98, -hl*.08); }
  else { s.quadraticCurveTo(aw*1.04, -hl*.7, 0, -hl*.94); s.quadraticCurveTo(-aw*1.04, -hl*.7, -aw*.98, -hl*.08); }
  s.closePath(); return s;
}
// Suela con el contorno real del pie. o:{len,wid,grosor,punta,c|mat,base}
// base = altura del suelo bajo la suela (por defecto SUELO; los tacos la suben).
function suela(g,s,o){
  var gr=o.grosor||.06;
  var geo=new T.ExtrudeGeometry(formaPie(o.len||.52,o.wid||.2,o.punta||'redonda'),{depth:gr,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:1});
  geo.rotateX(Math.PI/2);
  var m=new T.Mesh(geo, o.mat||M(o.c==null?SUELA_BLANCA:o.c));
  m.position.set(s*PIE_X,(o.base||SUELO)+gr+.006,PIE_Z); g.add(m); return m;
}
// Empeine bajo: caja + casquete redondo en la punta + bloque del talón.
// y0 = base del empeine (arriba de la suela). o:{c,h,wid,len,y0}
function vamp(g,s,o){
  var x=s*PIE_X, y0=o.y0, h=o.h||.16, w=o.wid||.2, l=o.len||.52, z=PIE_Z;
  box(g, w*.96, h, l*.5, o.c, x, y0+h/2, z+l*.02);
  sph(g, w*.5, o.c, x, y0+h*.4, z-l*.2, 1, .6, 1.15);
  box(g, w*.9, h*.85, l*.16, o.c, x, y0+h*.42, z+l*.3);
}
// Caña de bota: cilindro abierto + boca oscura + ribete. o:{c,r,y0,y1,rib}
function cano(g,s,o){
  var x=s*PIE_X, z=PIE_Z+.02, y0=o.y0, y1=o.y1, r0=o.r||.115, r1=(o.r||.115)*1.06, h=y1-y0;
  cyl(g, r1, r0, h, 12, o.c, x, (y0+y1)/2, z, 0,0,0, true);
  cyl(g, r1*.92, r1*.92, .02, 12, 0x181818, x, y1-.015, z);
  tor(g, r1, .018, o.rib||o.c, x, y1-.005, z, Math.PI/2);
}
// Cordones horizontales sobre el empeine. o:{n,y,z0,dz,wid,c}
function cordones(g,s,o){
  var x=s*PIE_X, n=o.n||4, z0=o.z0==null?-.12:o.z0, dz=o.dz||.045;
  for(var i=0;i<n;i++) cyl(g,.013,.013,(o.wid||.2)*.7,6,o.c||0xffffff,x,o.y,z0+i*dz,0,0,Math.PI/2);
}
// Cordones verticales sobre la caña (tenis altos, botas). o:{n,y0,y1,c}
function cordonesCana(g,s,o){
  var x=s*PIE_X, n=o.n||5, z=PIE_Z-.135;
  for(var i=0;i<n;i++){var y=o.y0+(o.y1-o.y0)*i/(n-1); cyl(g,.014,.014,.16,6,o.c||0xffffff,x,y,z,0,0,Math.PI/2);}
  box(g,.03,o.y1-o.y0,.012,o.c||0xffffff,x-.05,(o.y0+o.y1)/2,z+.005);
  box(g,.03,o.y1-o.y0,.012,o.c||0xffffff,x+.05,(o.y0+o.y1)/2,z+.005);
}
// Tiras anchas de velcro. o:{y,z,c,c2,wid}
function velcro(g,s,o){
  var w=o.wid||.2;
  box(g, w*1.02, .03, .09, o.c, s*PIE_X, o.y, o.z);
  box(g, w*1.02, .03, .09, o.c2||o.c, s*PIE_X, o.y, o.z+.13);
  box(g, .05, .012, .07, o.c2||0xdddddd, s*PIE_X+w*.3, o.y+.008, o.z+.02);
}
// Hebilla plana sobre el empeine. o:{y,z,c}
function hebilla(g,s,o){
  var m=M(o.c||0xcccccc,{metalness:.6,roughness:.35});
  var t=tor(g,.045,.012,m,s*PIE_X,o.y,o.z,Math.PI/2); t.scale.set(1.3,1,1);
  box(g,.02,.012,.05,m,s*PIE_X,o.y,o.z);
}
// Tachones cónicos bajo la suela (fútbol). La suela va con base=SUELO+.05.
function tachones(g,s,o){
  var x=s*PIE_X;
  [[-.06,-.2],[.06,-.2],[-.06,-.05],[.06,-.05],[-.06,.08],[.06,.08]].forEach(function(p){
    cono(g,.022,.05,o.c||0x222222, x+p[0], SUELO+.025, PIE_Z+p[1], Math.PI,0,0,6);
  });
}
// Ribete de pelo alrededor de una boca. o:{y,z,r}
function forro(g,s,o){
  var r=o.r||.12, x=s*PIE_X;
  tor(g,r,.03,0xf5e6c8,x,o.y,o.z,Math.PI/2);
  for(var i=0;i<5;i++){var a=i/5*Math.PI*2; sph(g,.028,0xf5e6c8, x+Math.cos(a)*r, o.y+.01, o.z+Math.sin(a)*r);}
}
// Cremallera lateral en la caña. o:{y,h,z}
function cremallera(g,s,o){
  var x=s*(PIE_X+.11);
  box(g,.02,o.h||.3,.012,0x888888, x, o.y, o.z==null?PIE_Z+.02:o.z);
  box(g,.03,.05,.015,0xcccccc, x, o.y-.1, (o.z==null?PIE_Z+.02:o.z)+.01);
}
// Lazo / moño sobre la punta. o:{y,z,c,c2}
function lazo(g,s,o){
  var x=s*PIE_X;
  sph(g,.035,o.c,x-.04,o.y,o.z,1,.7,.5); sph(g,.035,o.c,x+.04,o.y,o.z,1,.7,.5);
  sph(g,.02,o.c2||o.c,x,o.y,o.z);
}
// Tira horizontal sobre el empeine (sandalias, mary jane). o:{y,z,c,ancho,prof}
function tira(g,s,o){
  box(g,(o.wid||.2)*(o.ancho||1.02),.02,o.prof||.06,o.c, s*PIE_X, o.y, o.z, 0,0,o.rz||0);
}
// Cuña (prisma triangular bajo la suela inclinada de un tacón).
function cuna(g,s,h){
  var W=.2, tri=new T.Shape(); tri.moveTo(0,0); tri.lineTo(.45,0); tri.lineTo(.45,h); tri.closePath();
  var geo=new T.ExtrudeGeometry(tri,{depth:W*.92,bevelEnabled:false});
  geo.rotateY(-Math.PI/2);
  var m=new T.Mesh(geo,M(0xd9c9a8)); m.position.set(s*PIE_X+W*.46, SUELO, PIE_Z-.3); g.add(m); return m;
}
// Zapato de tacón: el cuerpo se inclina con pivote en la punta del pie y el
// bloque del tacón va aparte, del suelo a la suela levantada.
// o:{h,tipo('aguja'|'bloque'|'cuna'|'gatito'),plataforma,c,suela,vampH,len,wid,tacon}
function tacon(g,s,o){
  var h=o.h||.15, plat=o.plataforma||0, ang=Math.asin(Math.min(h,.3)/.45);
  var L=o.len||.52, W=o.wid||.2, baseY=SUELO+plat;
  var tg=G(); tg.position.set(s*PIE_X, baseY, PIE_Z-.3); tg.rotation.x=-ang; g.add(tg);
  box(tg, W, .035, L, o.suela||0x222222, 0, .018, L/2-.02);           // placa de la suela
  var h2=o.vampH||.13, vL=o.vampLen||.42, vZ=o.vampZ==null?.24:o.vampZ;
  box(tg, W*.96, h2, L*vL, o.c, 0, .035+h2/2, L*vZ);                 // empeine inclinado
  if(!o.sinPuntera) sph(tg, W*.5, o.c, 0, .035+h2*.4, L*.06, 1, .6, 1.1); // punta
  var rise=Math.sin(ang)*.45, hz=PIE_Z-.3+Math.cos(ang)*.45, bh=plat+rise-.02;
  if(o.tipo==='aguja'){ cyl(g,.016,.03,bh,6,o.tacon||0x1a1a1a, s*PIE_X, SUELO+bh/2, hz); }
  else if(o.tipo==='bloque'){ box(g,.075,bh,.09,o.tacon||0x222222, s*PIE_X, SUELO+bh/2, hz); }
  else if(o.tipo==='gatito'){ cyl(g,.03,.045,bh,6,o.tacon||0x222222, s*PIE_X, SUELO+bh/2, hz); }
  else if(o.tipo==='cuna'){ cuna(g,s,plat+rise); }
  if(plat>0) box(g, W, plat, .2, o.suela||0x222222, s*PIE_X, SUELO+plat/2, PIE_Z-.18); // plataforma delantera
  return tg;
}

var L=[];
function Z(id,nom,fn){L.push({id:id,nom:nom,cat:'zapato',ancla:'persona',build:function(c){var g=G();fn(g,c);return g;}});}
function par(g,fn){fn(1);fn(-1);}

// ---------------- TENIS (12) ----------------
Z('zapato_tenis_blanco','Tenis blancos clásicos',function(g,c){par(g,function(s){
  var y0=SUELO+.06;
  suela(g,s,{c:0xffffff,grosor:.06});
  vamp(g,s,{c:0xf5f5f5,y0:y0,h:.16});
  box(g,.2,.03,.03,M(c.ropa2),s*PIE_X,y0+.08,PIE_Z+.05); // franja lateral
  cordones(g,s,{y:y0+.16+.006,n:4,c:0xffffff});
});});
Z('zapato_tenis_altos','Tenis altos',function(g,c){par(g,function(s){
  var y0=SUELO+.06;
  suela(g,s,{c:0x222222,grosor:.06});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.16});
  cano(g,s,{c:M(c.ropa),r:.115,y0:y0+.1,y1:-.42,rib:M(c.ropa2)});
  cordones(g,s,{y:y0+.16+.006,n:2});
  cordonesCana(g,s,{n:5,y0:-.62,y1:-.44,c:0xffffff});
});});
Z('zapato_tenis_running','Tenis de running',function(g,c){par(g,function(s){
  var y0=SUELO+.1;
  suela(g,s,{c:0xeeeeee,grosor:.1});
  // cámaras de aire en la suela
  box(g,.04,.05,.12,M(c.ropa2),s*(PIE_X+.1),SUELO+.05,PIE_Z-.12);
  box(g,.04,.05,.12,M(c.ropa2),s*(PIE_X+.1),SUELO+.05,PIE_Z+.06);
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.15});
  box(g,.02,.1,.3,M(c.ropa2),s*(PIE_X+.1),y0+.07,PIE_Z-.02); // franja lateral
  cordones(g,s,{y:y0+.15+.006,n:5,c:0xffffff});
});});
Z('zapato_tenis_skate','Tenis de skate',function(g,c){par(g,function(s){
  var y0=SUELO+.05;
  suela(g,s,{c:0xf5f5f5,grosor:.05,wid:.23});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.17,wid:.23});
  sph(g,.115,M(c.ropa2),s*PIE_X,y0+.07,PIE_Z-.2,1,.6,1.15); // puntera reforzada
  cordones(g,s,{y:y0+.17+.006,n:4,wid:.23,c:0xffffff});
  box(g,.05,.04,.02,0xffffff,s*PIE_X,y0+.19,PIE_Z+.12); // lengüeta
});});
Z('zapato_tenis_futbol','Tacos de fútbol',function(g,c){par(g,function(s){
  var y0=SUELO+.11;
  suela(g,s,{c:0x111111,grosor:.06,base:SUELO+.05,punta:'redonda'});
  tachones(g,s,{});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.15});
  box(g,.2,.02,.3,M(c.ropa2),s*PIE_X,y0+.1,PIE_Z-.02); // franja
  cordones(g,s,{y:y0+.15+.006,n:4,c:0xffffff});
});});
Z('zapato_tenis_basquet','Tenis de básquet',function(g,c){par(g,function(s){
  var y0=SUELO+.1;
  suela(g,s,{c:0xffffff,grosor:.1});
  box(g,.21,.03,.5,M(c.ropa2),s*PIE_X,SUELO+.085,PIE_Z); // franja de suela
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.16});
  cano(g,s,{c:M(c.ropa),r:.12,y0:y0+.1,y1:-.45,rib:M(c.ropa2)});
  tor(g,.12,.04,M(c.ropa2),s*PIE_X,-.47,PIE_Z+.02,Math.PI/2); // tobillo acolchado
  cordones(g,s,{y:y0+.16+.006,n:2});
  cordonesCana(g,s,{n:5,y0:-.62,y1:-.46,c:0xffffff});
});});
Z('zapato_tenis_plataforma','Tenis con plataforma',function(g,c){par(g,function(s){
  var y0=SUELO+.22;
  suela(g,s,{c:0xffffff,grosor:.22});
  box(g,.21,.04,.5,M(c.ropa2),s*PIE_X,SUELO+.19,PIE_Z); // línea de plataforma
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.16});
  cordones(g,s,{y:y0+.16+.006,n:4,c:0xffffff});
});});
Z('zapato_tenis_velcro','Tenis con velcro',function(g,c){par(g,function(s){
  var y0=SUELO+.06;
  suela(g,s,{c:0xffffff,grosor:.06});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.16});
  velcro(g,s,{y:y0+.16+.015,z:-.12,c:M(c.ropa2),c2:0xdddddd});
  box(g,.05,.05,.02,M(c.ropa2),s*PIE_X,y0+.18,PIE_Z+.14); // tirador del talón
});});
Z('zapato_tenis_slipon','Tenis sin cordones (slip-on)',function(g,c){par(g,function(s){
  var y0=SUELO+.06;
  suela(g,s,{c:0xf2f2f2,grosor:.06});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.15});
  // elásticos laterales
  box(g,.015,.1,.22,0x333333,s*(PIE_X+.1),y0+.07,PIE_Z-.02);
  box(g,.015,.1,.22,0x333333,s*(PIE_X-.1),y0+.07,PIE_Z-.02);
  box(g,.2,.02,.02,M(c.ropa2),s*PIE_X,y0+.14,PIE_Z+.1); // vivo trasero
});});
Z('zapato_tenis_malla','Tenis de malla',function(g,c){par(g,function(s){
  var y0=SUELO+.06;
  suela(g,s,{c:0xeeeeee,grosor:.06});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.15});
  // rejillas de ventilación laterales
  for(var i=0;i<3;i++) box(g,.012,.08,.03,0x222222,s*(PIE_X+.1),y0+.07,PIE_Z-.14+i*.09);
  for(var j=0;j<3;j++) box(g,.012,.08,.03,0x222222,s*(PIE_X-.1),y0+.07,PIE_Z-.14+j*.09);
  cordones(g,s,{y:y0+.15+.006,n:4,c:0xffffff});
});});
Z('zapato_tenis_retro','Tenis retro',function(g,c){par(g,function(s){
  var y0=SUELO+.07;
  suela(g,s,{c:0xffffff,grosor:.07});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.16});
  sph(g,.1,M(c.ropa2),s*PIE_X,y0+.06,PIE_Z-.2,1,.6,1.15); // puntera en acento
  box(g,.2,.1,.08,M(c.ropa2),s*PIE_X,y0+.07,PIE_Z+.12); // talón en acento
  box(g,.02,.04,.3,M(c.ropa2),s*(PIE_X+.1),y0+.08,PIE_Z-.02); // franja
  cordones(g,s,{y:y0+.16+.006,n:4,c:0xffffff});
});});
Z('zapato_tenis_chunky','Tenis chunky',function(g,c){par(g,function(s){
  var y0=SUELO+.16;
  suela(g,s,{c:0xffffff,grosor:.16});
  box(g,.21,.04,.5,M(c.ropa2),s*PIE_X,SUELO+.13,PIE_Z); // capa media
  box(g,.21,.03,.5,0x333333,s*PIE_X,SUELO+.06,PIE_Z); // capa inferior
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.18,wid:.22});
  sph(g,.12,M(c.ropa),s*PIE_X,y0+.07,PIE_Z-.2,1,.65,1.2); // empeine abultado
  cordones(g,s,{y:y0+.18+.006,n:5,wid:.22,c:0xffffff});
});});

// ---------------- BOTAS (10) ----------------
Z('zapato_bota_militar','Botas militares',function(g,c){par(g,function(s){
  var y0=SUELO+.1;
  suela(g,s,{c:0x1a1a1a,grosor:.1});
  // tacos laterales de la suela
  [-.2,-.1,0,.08].forEach(function(dz){ box(g,.02,.04,.05,0x1a1a1a,s*(PIE_X+.105),SUELO+.03,PIE_Z+dz); box(g,.02,.04,.05,0x1a1a1a,s*(PIE_X-.105),SUELO+.03,PIE_Z+dz); });
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.16});
  cano(g,s,{c:M(c.ropa),r:.12,y0:y0+.08,y1:-.15,rib:M(c.ropa2)});
  cordones(g,s,{y:y0+.16+.006,n:2});
  cordonesCana(g,s,{n:7,y0:-.6,y1:-.18,c:0x222222});
  sph(g,.11,M(c.ropa2),s*PIE_X,y0+.06,PIE_Z-.2,1,.6,1.15); // puntera reforzada
});});
Z('zapato_bota_trabajo','Botas de trabajo',function(g,c){par(g,function(s){
  var y0=SUELO+.1;
  suela(g,s,{c:0x222222,grosor:.1});
  [-.2,-.1,0,.08].forEach(function(dz){ box(g,.02,.04,.05,0x222222,s*(PIE_X+.105),SUELO+.03,PIE_Z+dz); box(g,.02,.04,.05,0x222222,s*(PIE_X-.105),SUELO+.03,PIE_Z+dz); });
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.16});
  // puntera de acero
  sph(g,.105,M(0xaaaaaa,{metalness:.7,roughness:.35}),s*PIE_X,y0+.06,PIE_Z-.2,1,.6,1.15);
  cano(g,s,{c:M(c.ropa),r:.12,y0:y0+.08,y1:-.35,rib:M(c.ropa2)});
  cordones(g,s,{y:y0+.16+.006,n:2});
  cordonesCana(g,s,{n:5,y0:-.6,y1:-.38,c:0x333333});
});});
Z('zapato_bota_vaquera','Botas vaqueras',function(g,c){par(g,function(s){
  // tacón cubano bajo + caña con escote en V
  tacon(g,s,{h:.06,tipo:'bloque',c:M(c.ropa),suela:0x5a3a20,vampH:.13,punta:'puntiaguda'});
  cano(g,s,{c:M(c.ropa),r:.115,y0:SUELO+.08,y1:-.2,rib:M(c.ropa2)});
  // escote en V al frente de la caña
  box(g,.05,.22,.02,M(c.ropa2),s*PIE_X,-.28,PIE_Z-.11,0,0,.5);
  box(g,.05,.22,.02,M(c.ropa2),s*PIE_X,-.28,PIE_Z-.11,0,0,-.5);
  box(g,.2,.03,.02,M(c.ropa2),s*PIE_X,-.2,PIE_Z-.12); // vivo superior
});});
Z('zapato_bota_lluvia','Botas de lluvia',function(g,c){par(g,function(s){
  var y0=SUELO+.08;
  suela(g,s,{c:0x222222,grosor:.08});
  vamp(g,s,{c:M(c.ropa,{roughness:.4}),y0:y0,h:.16});
  cano(g,s,{c:M(c.ropa,{roughness:.4}),r:.125,y0:y0+.08,y1:-.15,rib:M(c.ropa2)});
  box(g,.04,.08,.02,M(c.ropa2),s*PIE_X,-.16,PIE_Z-.13); // tirador
  box(g,.22,.02,.02,M(c.ropa2),s*PIE_X,y0+.02,PIE_Z+.1); // vivo del talón
});});
Z('zapato_bota_montana','Botas de montaña',function(g,c){par(g,function(s){
  var y0=SUELO+.12;
  suela(g,s,{c:0x2a1f14,grosor:.12});
  [-.2,-.1,0,.08].forEach(function(dz){ box(g,.02,.05,.06,0x2a1f14,s*(PIE_X+.105),SUELO+.04,PIE_Z+dz); box(g,.02,.05,.06,0x2a1f14,s*(PIE_X-.105),SUELO+.04,PIE_Z+dz); });
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.17});
  sph(g,.11,0x333333,s*PIE_X,y0+.06,PIE_Z-.2,1,.6,1.15); // puntera de goma
  cano(g,s,{c:M(c.ropa),r:.12,y0:y0+.08,y1:-.35,rib:M(c.ropa2)});
  cordones(g,s,{y:y0+.17+.006,n:2});
  cordonesCana(g,s,{n:5,y0:-.6,y1:-.38,c:0xdddddd});
  // ganchos metálicos de los cordones
  [-.55,-.45].forEach(function(y){ cyl(g,.012,.012,.03,6,0xcccccc,s*(PIE_X+.11),y,PIE_Z-.13,0,0,Math.PI/2); cyl(g,.012,.012,.03,6,0xcccccc,s*(PIE_X-.11),y,PIE_Z-.13,0,0,Math.PI/2); });
});});
Z('zapato_bota_mosquetero','Botas mosqueteras',function(g,c){par(g,function(s){
  var y0=SUELO+.08;
  suela(g,s,{c:0x222222,grosor:.08});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.16});
  cano(g,s,{c:M(c.ropa),r:.12,y0:y0+.08,y1:.05,rib:M(c.ropa2)});
  tor(g,.125,.02,M(c.ropa2),s*PIE_X,-.02,PIE_Z+.02,Math.PI/2); // tira superior
  box(g,.03,.3,.02,M(c.ropa2),s*PIE_X,-.25,PIE_Z-.1); // vivo frontal
});});
Z('zapato_botin_chelsea','Botines Chelsea',function(g,c){par(g,function(s){
  var y0=SUELO+.06;
  suela(g,s,{c:0x222222,grosor:.06});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.16});
  cano(g,s,{c:M(c.ropa),r:.115,y0:y0+.08,y1:-.5,rib:M(c.ropa2)});
  // elásticos laterales
  box(g,.012,.24,.1,0x222222,s*(PIE_X+.115),-.38,PIE_Z+.02);
  box(g,.012,.24,.1,0x222222,s*(PIE_X-.115),-.38,PIE_Z+.02);
  box(g,.05,.06,.02,M(c.ropa2),s*PIE_X,-.5,PIE_Z-.11); // tirador trasero
});});
Z('zapato_botin_desierto','Botines del desierto',function(g,c){par(g,function(s){
  var y0=SUELO+.07;
  suela(g,s,{c:0xe8dcc0,grosor:.07}); // suela de crepé
  vamp(g,s,{c:M(c.ropa,{roughness:1}),y0:y0,h:.16});
  cano(g,s,{c:M(c.ropa,{roughness:1}),r:.115,y0:y0+.08,y1:-.35,rib:M(c.ropa2)});
  cordones(g,s,{y:y0+.16+.006,n:2,c:0x8a6d4b});
  cordonesCana(g,s,{n:4,y0:-.58,y1:-.38,c:0x8a6d4b});
});});
Z('zapato_bota_nieve','Botas de nieve',function(g,c){par(g,function(s){
  var y0=SUELO+.1;
  suela(g,s,{c:0x222222,grosor:.1});
  [-.2,-.1,0,.08].forEach(function(dz){ box(g,.02,.04,.05,0x222222,s*(PIE_X+.105),SUELO+.03,PIE_Z+dz); box(g,.02,.04,.05,0x222222,s*(PIE_X-.105),SUELO+.03,PIE_Z+dz); });
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.17});
  cano(g,s,{c:M(c.ropa),r:.125,y0:y0+.08,y1:-.25,rib:0xf5e6c8});
  forro(g,s,{y:-.25,z:PIE_Z+.02,r:.125}); // forro de pelo en el cuello
  cordones(g,s,{y:y0+.17+.006,n:3,c:0xffffff});
});});
Z('zapato_bota_motociclista','Botas de motociclista',function(g,c){par(g,function(s){
  var y0=SUELO+.1;
  suela(g,s,{c:0x1a1a1a,grosor:.1});
  vamp(g,s,{c:M(0x222226,{roughness:.4}),y0:y0,h:.17});
  cano(g,s,{c:M(0x222226,{roughness:.4}),r:.12,y0:y0+.08,y1:-.35,rib:M(c.ropa2)});
  // 2 correas con hebilla alrededor de la caña
  [-.48,-.3].forEach(function(y){
    tor(g,.125,.015,0x111111,s*PIE_X,y,PIE_Z+.02,Math.PI/2);
    hebilla(g,s,{y:y,z:PIE_Z-.1,c:0xcccccc});
  });
  sph(g,.11,0x333333,s*PIE_X,y0+.06,PIE_Z-.2,1,.6,1.15); // puntera reforzada
});});

// ---------------- VESTIR (8) ----------------
Z('zapato_oxford','Zapatos Oxford',function(g,c){par(g,function(s){
  var y0=SUELO+.04;
  suela(g,s,{c:0x3a2a1a,grosor:.04});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.15});
  box(g,.2,.012,.02,0x222222,s*PIE_X,y0+.1,PIE_Z-.02); // costura
  cordones(g,s,{y:y0+.15+.006,n:5,c:0x222222});
});});
Z('zapato_derby','Zapatos Derby',function(g,c){par(g,function(s){
  var y0=SUELO+.04;
  suela(g,s,{c:0x3a2a1a,grosor:.04});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.15});
  // solapas abiertas a los lados
  box(g,.02,.12,.24,M(c.ropa2),s*(PIE_X+.1),y0+.08,PIE_Z-.02,0,0,.25);
  box(g,.02,.12,.24,M(c.ropa2),s*(PIE_X-.1),y0+.08,PIE_Z-.02,0,0,-.25);
  cordones(g,s,{y:y0+.15+.006,n:4,c:0x222222});
});});
Z('zapato_mocasin','Mocasines',function(g,c){par(g,function(s){
  var y0=SUELO+.04;
  suela(g,s,{c:0x3a2a1a,grosor:.04});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.14});
  box(g,.2,.025,.07,M(c.ropa2),s*PIE_X,y0+.13,PIE_Z-.06); // banda superior
  box(g,.1,.012,.02,0x222222,s*PIE_X,y0+.145,PIE_Z-.06); // ranura
});});
Z('zapato_mocasin_borlas','Mocasines con borlas',function(g,c){par(g,function(s){
  var y0=SUELO+.04;
  suela(g,s,{c:0x3a2a1a,grosor:.04});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.14});
  box(g,.2,.025,.07,M(c.ropa2),s*PIE_X,y0+.13,PIE_Z-.06);
  [-.05,.05].forEach(function(dx){
    cyl(g,.008,.008,.05,6,M(c.ropa2),s*PIE_X+dx,y0+.1,PIE_Z-.06);
    sph(g,.02,M(c.ropa2),s*PIE_X+dx,y0+.07,PIE_Z-.06,1,1.4,1); // borla
  });
});});
Z('zapato_charol','Zapatos de charol',function(g,c){par(g,function(s){
  var y0=SUELO+.04, ch=M(0x111111,{roughness:.22,metalness:.3});
  suela(g,s,{c:0x111111,grosor:.04});
  vamp(g,s,{c:ch,y0:y0,h:.15});
  cordones(g,s,{y:y0+.15+.006,n:5,c:0x111111});
  box(g,.02,.02,.3,M(0xffffff,{roughness:.15,metalness:.4}),s*(PIE_X+.1),y0+.1,PIE_Z-.02); // brillo lateral
});});
Z('zapato_monje','Zapatos de monje',function(g,c){par(g,function(s){
  var y0=SUELO+.04;
  suela(g,s,{c:0x3a2a1a,grosor:.04});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.15});
  box(g,.2,.035,.07,M(c.ropa2),s*PIE_X,y0+.14,PIE_Z-.06); // correa ancha
  hebilla(g,s,{y:y0+.16,z:PIE_Z-.06,c:0xcccccc});
});});
Z('zapato_brogue','Zapatos Brogue',function(g,c){par(g,function(s){
  var y0=SUELO+.04;
  suela(g,s,{c:0x3a2a1a,grosor:.04});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.15});
  // puntera con ala (forma de W)
  box(g,.09,.012,.02,0x222222,s*PIE_X-.05,y0+.12,PIE_Z-.22,0,0,.6);
  box(g,.09,.012,.02,0x222222,s*PIE_X+.05,y0+.12,PIE_Z-.22,0,0,-.6);
  // perforaciones en la punta
  [-.06,-.02,.02,.06].forEach(function(dx){ cyl(g,.008,.008,.012,6,0x222222,s*PIE_X+dx,y0+.1,PIE_Z-.24); });
  cordones(g,s,{y:y0+.15+.006,n:5,c:0x222222});
});});
Z('zapato_nautico','Zapatos náuticos',function(g,c){par(g,function(s){
  var y0=SUELO+.05;
  suela(g,s,{c:0xffffff,grosor:.05});
  box(g,.21,.015,.5,M(c.ropa2),s*PIE_X,SUELO+.045,PIE_Z); // franja de la suela
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.13});
  box(g,.2,.025,.06,M(c.ropa2),s*PIE_X,y0+.12,PIE_Z-.05); // banda
  // cordón alrededor del tobillo
  tor(g,.13,.012,M(c.ropa2),s*PIE_X,-.58,PIE_Z+.02,Math.PI/2);
  lazo(g,s,{y:-.58,z:PIE_Z-.12,c:M(c.ropa2)});
});});

// ---------------- TACONES (8) ----------------
Z('zapato_tacon_aguja','Tacones de aguja',function(g,c){par(g,function(s){
  tacon(g,s,{h:.16,tipo:'aguja',c:M(c.ropa),suela:0x111111,vampH:.12});
  tor(g,.13,.012,M(c.ropa2),s*PIE_X,-.55,PIE_Z+.02,Math.PI/2); // tira al tobillo
});});
Z('zapato_tacon_bloque','Tacones de bloque',function(g,c){par(g,function(s){
  tacon(g,s,{h:.18,tipo:'bloque',c:M(c.ropa),suela:0x222222,vampH:.14});
});});
Z('zapato_tacon_cuna','Tacones de cuña',function(g,c){par(g,function(s){
  tacon(g,s,{h:.16,tipo:'cuna',c:M(c.ropa),suela:0xd9c9a8,vampH:.13});
});});
Z('zapato_tacon_plataforma','Tacones con plataforma',function(g,c){par(g,function(s){
  tacon(g,s,{h:.28,tipo:'aguja',plataforma:.1,c:M(c.ropa),suela:0x111111,vampH:.13});
});});
Z('zapato_botin_tacon','Botines con tacón',function(g,c){par(g,function(s){
  tacon(g,s,{h:.14,tipo:'bloque',c:M(c.ropa),suela:0x222222,vampH:.13});
  cano(g,s,{c:M(c.ropa),r:.115,y0:SUELO+.12,y1:-.5,rib:M(c.ropa2)});
  cremallera(g,s,{y:-.3,h:.25});
});});
Z('zapato_tacon_gatito','Tacones gatito',function(g,c){par(g,function(s){
  tacon(g,s,{h:.1,tipo:'gatito',c:M(c.ropa),suela:0x222222,vampH:.12});
});});
Z('zapato_tacon_abierto','Tacones abiertos (peep toe)',function(g,c){par(g,function(s){
  tacon(g,s,{h:.15,tipo:'aguja',c:M(c.ropa),suela:0x111111,vampH:.11,vampLen:.22,vampZ:.32,sinPuntera:true});
  sph(g,.06,M(c.piel),s*PIE_X,SUELO+.045,PIE_Z-.24,1,.55,1.25); // dedos al aire
});});
Z('zapato_tacon_maryjane','Mary Jane con tacón',function(g,c){par(g,function(s){
  var tg=tacon(g,s,{h:.12,tipo:'bloque',c:M(c.ropa),suela:0x222222,vampH:.13});
  box(tg,.2,.02,.05,M(c.ropa2),0,.035+.13+.01,.52*.3); // tira sobre el empeine
  var b=tor(tg,.035,.01,M(0xcccccc,{metalness:.6,roughness:.35}),0,.035+.13+.015,.52*.3,Math.PI/2); b.scale.set(1.3,1,1);
});});

// ---------------- ABIERTOS (9) ----------------
Z('zapato_sandalia_cuero','Sandalias de cuero',function(g,c){par(g,function(s){
  var y0=SUELO+.04;
  suela(g,s,{c:CUERO_OSC,grosor:.04});
  tira(g,s,{y:y0+.01,z:PIE_Z-.18,c:M(c.ropa)});
  tira(g,s,{y:y0+.01,z:PIE_Z-.06,c:M(c.ropa)});
  tira(g,s,{y:y0+.01,z:PIE_Z+.06,c:M(c.ropa)});
  tor(g,.13,.012,M(c.ropa),s*PIE_X,-.6,PIE_Z+.02,Math.PI/2); // tira al tobillo
});});
Z('zapato_sandalia_gladiador','Sandalias gladiador',function(g,c){par(g,function(s){
  var y0=SUELO+.04;
  suela(g,s,{c:CUERO_OSC,grosor:.04});
  tira(g,s,{y:y0+.01,z:PIE_Z-.18,c:M(c.ropa)});
  tira(g,s,{y:y0+.01,z:PIE_Z-.06,c:M(c.ropa)});
  tira(g,s,{y:y0+.01,z:PIE_Z+.06,c:M(c.ropa)});
  // tiras cruzadas subiendo por la pierna
  box(g,.025,.3,.015,M(c.ropa),s*PIE_X-.05,-.65,PIE_Z-.06,0,0,.35);
  box(g,.025,.3,.015,M(c.ropa),s*PIE_X+.05,-.65,PIE_Z-.06,0,0,-.35);
  tor(g,.12,.015,M(c.ropa2),s*PIE_X,-.5,PIE_Z+.02,Math.PI/2);
});});
Z('zapato_chancla_playa','Chanclas de playa',function(g,c){par(g,function(s){
  var y0=SUELO+.03;
  suela(g,s,{c:M(c.ropa2),grosor:.03});
  box(g,.03,.012,.2,M(c.ropa),s*PIE_X-.04,y0+.01,PIE_Z-.12,0,.55,0);
  box(g,.03,.012,.2,M(c.ropa),s*PIE_X+.04,y0+.01,PIE_Z-.12,0,-.55,0);
  cyl(g,.012,.012,.05,6,M(c.ropa),s*PIE_X,y0+.02,PIE_Z-.22); // poste
});});
Z('zapato_chancla_dedo','Chanclas de dedo',function(g,c){par(g,function(s){
  var y0=SUELO+.03;
  suela(g,s,{c:0x333333,grosor:.03});
  cyl(g,.012,.012,.05,6,M(c.ropa),s*PIE_X,y0+.02,PIE_Z-.22); // poste entre dedos
  box(g,.025,.012,.16,M(c.ropa),s*PIE_X-.05,y0+.01,PIE_Z-.14,0,.5,0);
  box(g,.025,.012,.16,M(c.ropa),s*PIE_X+.05,y0+.01,PIE_Z-.14,0,-.5,0);
});});
Z('zapato_huarache','Huaraches',function(g,c){par(g,function(s){
  var y0=SUELO+.04;
  suela(g,s,{c:CUERO_OSC,grosor:.04});
  // tejido: 3 tiras horizontales + 2 verticales
  tira(g,s,{y:y0+.01,z:PIE_Z-.18,c:M(c.ropa)});
  tira(g,s,{y:y0+.01,z:PIE_Z-.06,c:M(c.ropa)});
  tira(g,s,{y:y0+.01,z:PIE_Z+.06,c:M(c.ropa)});
  box(g,.025,.012,.34,M(c.ropa2),s*PIE_X-.05,y0+.02,PIE_Z-.06);
  box(g,.025,.012,.34,M(c.ropa2),s*PIE_X+.05,y0+.02,PIE_Z-.06);
  tor(g,.12,.012,M(c.ropa),s*PIE_X,-.62,PIE_Z+.02,Math.PI/2); // tira al tobillo
});});
Z('zapato_alpargata','Alpargatas',function(g,c){par(g,function(s){
  var y0=SUELO+.05;
  suela(g,s,{c:0xd9c08a,grosor:.05}); // suela de yute
  box(g,.012,.02,.5,0x8a6d4b,s*(PIE_X+.1),SUELO+.03,PIE_Z); // líneas de cuerda
  box(g,.012,.02,.5,0x8a6d4b,s*(PIE_X-.1),SUELO+.03,PIE_Z);
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.12});
  box(g,.02,.012,.14,M(c.ropa2),s*PIE_X,y0+.12,PIE_Z-.08,0,.6,0); // cruce de cintas
  box(g,.02,.012,.14,M(c.ropa2),s*PIE_X,y0+.12,PIE_Z-.08,0,-.6,0);
});});
Z('zapato_crocs','Zuecos tipo Crocs',function(g,c){par(g,function(s){
  var y0=SUELO+.06;
  suela(g,s,{c:M(c.ropa2),grosor:.06});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.17});
  sph(g,.11,M(c.ropa),s*PIE_X,y0+.08,PIE_Z-.14,1,.6,1.25); // empeine redondeado
  // agujeritos
  [-.18,-.1,-.02].forEach(function(dz){ [-.04,.04].forEach(function(dx){ cyl(g,.014,.014,.012,6,0x222222,s*PIE_X+dx,y0+.13,PIE_Z+dz); }); });
  // tira trasera alrededor del talón
  var t=tor(g,.11,.018,M(c.ropa2),s*PIE_X,-.62,PIE_Z+.08,0,Math.PI/2,0); t.scale.set(1,1.2,1);
});});
Z('zapato_mule','Mules sin talón',function(g,c){par(g,function(s){
  var y0=SUELO+.06;
  suela(g,s,{c:0x222222,grosor:.06});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.14,len:.4}); // solo la mitad delantera
  box(g,.2,.02,.02,M(c.ropa2),s*PIE_X,y0+.12,PIE_Z+.08); // vivo trasero
});});
Z('zapato_bailarina','Bailarinas',function(g,c){par(g,function(s){
  var y0=SUELO+.03;
  suela(g,s,{c:0x222222,grosor:.03});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.09});
  lazo(g,s,{y:y0+.1,z:PIE_Z-.2,c:M(c.ropa2)}); // moño en la punta
});});

// ---------------- OTROS (8) ----------------
Z('zapato_pantufla','Pantuflas',function(g,c){par(g,function(s){
  var y0=SUELO+.05;
  suela(g,s,{c:0xdddddd,grosor:.05});
  sph(g,.11,M(c.ropa),s*PIE_X,y0+.02,PIE_Z-.05,1.1,.55,1.5); // empeine acolchado
  tor(g,.1,.03,0xf5e6c8,s*PIE_X,y0+.06,PIE_Z+.1,Math.PI/2); // forro en la boca
});});
Z('zapato_zueco_madera','Zuecos de madera',function(g,c){par(g,function(s){
  var y0=SUELO+.1;
  suela(g,s,{c:0x7a4f22,grosor:.1});
  vamp(g,s,{c:M(0x9c6b30),y0:y0,h:.17});
  sph(g,.11,M(0x9c6b30),s*PIE_X,y0+.07,PIE_Z-.2,1,.6,1.15);
  box(g,.2,.02,.02,0x5a3a20,s*PIE_X,y0+.15,PIE_Z+.1); // vivo
});});
Z('zapato_tenis_luces','Tenis con luces',function(g,c){par(g,function(s){
  var y0=SUELO+.06;
  suela(g,s,{c:0x222222,grosor:.06});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.16});
  cordones(g,s,{y:y0+.16+.006,n:4,c:0xffffff});
  // LEDs en el costado de la suela
  var cols=[0xff006e,0x00e5ff,0xffd700];
  for(var i=0;i<3;i++) box(g,.015,.03,.05,M(0x222222,{emissive:cols[i]}),s*(PIE_X+.105),SUELO+.03,PIE_Z-.15+i*.15);
});});
Z('zapato_bota_astronauta','Botas de astronauta',function(g,c){par(g,function(s){
  var y0=SUELO+.1;
  suela(g,s,{c:0xffffff,grosor:.1});
  vamp(g,s,{c:M(0xffffff),y0:y0,h:.17});
  cano(g,s,{c:M(0xffffff),r:.15,y0:y0+.08,y1:-.35,rib:0xcccccc});
  tor(g,.15,.015,M(0xcccccc,{metalness:.7,roughness:.35}),s*PIE_X,-.5,PIE_Z+.02,Math.PI/2);
  tor(g,.15,.015,M(0xcccccc,{metalness:.7,roughness:.35}),s*PIE_X,-.35,PIE_Z+.02,Math.PI/2);
});});
Z('zapato_bota_pelo','Botas con pelo',function(g,c){par(g,function(s){
  var y0=SUELO+.08;
  suela(g,s,{c:0x222222,grosor:.08});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.16});
  cano(g,s,{c:M(c.ropa),r:.12,y0:y0+.08,y1:-.35,rib:0xf5e6c8});
  forro(g,s,{y:-.35,z:PIE_Z+.02,r:.12});
  box(g,.05,.2,.02,0xf5e6c8,s*PIE_X,-.45,PIE_Z-.1); // franja de pelo al frente
});});
Z('zapato_ortopedico','Zapatos ortopédicos',function(g,c){par(g,function(s){
  var y0=SUELO+.1;
  suela(g,s,{c:0xe8dcc8,grosor:.1,wid:.24});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.17,wid:.24});
  sph(g,.13,M(c.ropa),s*PIE_X,y0+.07,PIE_Z-.2,1,.6,1.2); // empeine ancho y redondo
  velcro(g,s,{y:y0+.17+.015,z:-.12,c:M(c.ropa2),c2:0xdddddd,wid:.24});
});});
Z('zapato_payaso','Zapatos de payaso',function(g,c){par(g,function(s){
  var y0=SUELO+.08;
  suela(g,s,{c:M(c.ropa2),grosor:.08,len:.72,wid:.3,punta:'ancha'});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.18,len:.72,wid:.3});
  sph(g,.15,M(c.ropa),s*PIE_X,y0+.08,PIE_Z-.26,1,.7,1.3); // punta gigante
  sph(g,.05,M(c.ropa2),s*PIE_X,y0+.16,PIE_Z-.34); // pompón en la punta
});});
Z('zapato_elfo','Zapatos de elfo',function(g,c){par(g,function(s){
  var y0=SUELO+.05;
  suela(g,s,{c:0x2a5a2a,grosor:.05,punta:'puntiaguda'});
  vamp(g,s,{c:M(c.ropa),y0:y0,h:.14,punta:'puntiaguda'});
  cono(g,.06,.18,M(c.ropa),s*PIE_X,y0+.12,PIE_Z-.3,-.9,0,0,8); // punta curvada hacia arriba
  hebilla(g,s,{y:y0+.15,z:PIE_Z-.06,c:0xd4af37});
});});

window.CATALOGO_ZAPATOS=L;
})();
