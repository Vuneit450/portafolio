/* ---------- CATÁLOGO DE SILLAS (muebles de escena, piso 3D) ----------
   58 sillas procedurales low-poly (Three.js), mismo patrón que
   catalogo/accesorios.js: IIFE que registra window.CATALOGO_SILLAS.
   Cada entrada: {id, nom, cat:'silla', ancla:'escena', h, build}
   - h = altura del asiento (tope) en unidades del piso.
   - Escala del simulador (piso-3d/index.html): el avatar sentado tiene su
     base en y=0.80 frente a un escritorio de 2.4 x 1.4 con tablero a y=1.2.
     La silla original fusionada era: asiento 1x0.15x1 a (0,0.75,0.55) y
     respaldo 1x1x0.15 a (0,1.2,1.02). TODAS las sillas de este catálogo
     usan ese mismo origen local: suelo y=0, asiento centrado en z=0.55,
     respaldo en z≈1.02, mirando a -z (hacia el escritorio).
   - Integración: quitar del geoEscritorio los dos bloques del asiento y
     el respaldo, y añadir g.add(CATALOGO_SILLAS[i].build(col)) en el
     grupo del agente. Si h !== 0.80, la base del avatar (p.position.y)
     se ajusta a h para que no flote ni se hunda.
   - build(c) recibe la paleta del avatar {ropa, ropa2, pelo, piel}:
     la tapicería usa c.ropa / c.ropa2 y la estructura colores fijos.
   Geometría 100% original, inspirada en la variedad de juegos de
   gestión y simulación de oficinas (Roblox/Bloxburg, The Sims, Habbo):
   de tarea, gamer, visita, plegables, madera, bancos, sala y especiales.
*/
(function(){
var T=THREE;
function M(c){return new T.MeshStandardMaterial({color:c,roughness:.8});}
function MT(c,o){return new T.MeshStandardMaterial({color:c,roughness:.25,transparent:true,opacity:o});}
function G(){return new T.Group();}
function mesh(g,geo,c,x,y,z,rx,ry,rz){var m=new T.Mesh(geo,c&&c.isMaterial?c:M(c));m.position.set(x||0,y||0,z||0);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;}
function box(g,w,h,d,c,x,y,z,rx,ry,rz){return mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);}
function cyl(g,rt,rb,h,s,c,x,y,z,rx,ry,rz){return mesh(g,new T.CylinderGeometry(rt,rb,h,s),c,x,y,z,rx,ry,rz);}
function tor(g,r,t,c,x,y,z,rx,ry,rz,arc,seg){return mesh(g,new T.TorusGeometry(r,t,6,seg||16,arc||Math.PI*2),c,x,y,z,rx,ry,rz);}
function sph(g,r,c,x,y,z,ws,hs){return mesh(g,new T.SphereGeometry(r,ws||10,hs||8),c,x,y,z);}
function con(g,r,h,c,x,y,z,rx,ry,rz,s){return mesh(g,new T.ConeGeometry(r,h,s||10),c,x,y,z,rx,ry,rz);}
/* colores fijos de estructura */
var METAL=0x9aa0a6,CROMO=0xd8dde2,NEGRO=0x222222,GRIS=0x555555,
    MADERA=0x8b5a2b,MADERA2=0xa9743f,MADERA3=0x6b4423,BLANCO=0xf2f2f2,
    CUERO=0x5a3a22,CUERO2=0x7a4a2a,MALLA=0x2f3336,PLAST=0xe8e8e8;
/* asiento centrado en z=0.55 ; SZ = centro del asiento, BZ = respaldo */
var SZ=0.55,BZ=1.02;
/* ---------- bases y piezas compartidas ---------- */
/* base de 5 ruedas con columna de gas hasta yCol */
function baseEstrella(g,col,yCol){
  cyl(g,.07,.07,yCol,8,col,0,yCol/2+.03,SZ);
  box(g,.5,.06,.5,col,0,yCol+.02,SZ);
  for(var k=0;k<5;k++){var a=k/5*Math.PI*2;
    box(g,.55,.05,.09,col,Math.cos(a)*.27,.06,SZ+Math.sin(a)*.27,0,-a,0);
    sph(g,.06,NEGRO,Math.cos(a)*.52,.06,SZ+Math.sin(a)*.52,8,6);}
}
/* pedestal de disco */
function baseDisco(g,col,yCol){
  cyl(g,.42,.46,.06,20,col,0,.03,SZ);
  cyl(g,.06,.06,yCol,8,col,0,yCol/2+.05,SZ);
  box(g,.5,.05,.5,col,0,yCol+.02,SZ);
}
/* 4 patas rectas (w x d) hasta altura h, centradas en SZ */
function patas4(g,col,w,d,h,t){
  t=t||.08;
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(s){
    box(g,t,h,t,col,s[0]*w/2,h/2,SZ+s[1]*d/2);});
}
/* asiento tapizado: tope en `top`, grosor t */
function asiento(g,col,w,d,top,t){
  t=t||.12;
  box(g,w,t,d,col,0,top-t/2,SZ);
  box(g,w*.94,.04,d*.94,col,0,top+.02,SZ);
}
/* respaldo plano: base en yBase, alto h, inclinación rx (positivo = hacia atrás) */
function respaldo(g,col,w,h,yBase,rx){
  return box(g,w,h,.12,col,0,yBase+h/2,BZ,rx||0,0,0);
}
/* brazos: postes desde el asiento hasta topY + apoyos */
function brazos(g,col,topY,padCol){
  [-1,1].forEach(function(s){
    box(g,.06,topY-.8,.06,col,s*.52,(topY+.8)/2,SZ);
    box(g,.12,.05,.4,padCol||col,s*.52,topY+.02,SZ);});
}
/* aro para los pies (bancos altos) */
function aroPies(g,col,y,r){
  tor(g,r||.3,.025,col,0,y,SZ,Math.PI/2,0,0);
}
var L=[
/* ================= OFICINA / TAREA ================= */
{id:'silla_oficina_ruedas',nom:'Silla de oficina con ruedas',h:.80,b:function(c){var g=G();
  baseEstrella(g,METAL,.68);
  asiento(g,c.ropa,1,.95,.80);
  /* respaldo de malla: marco + panel */
  box(g,.06,.8,.06,METAL,-.45,1.2,BZ);box(g,.06,.8,.06,METAL,.45,1.2,BZ);
  box(g,.9,.06,.06,METAL,0,1.6,BZ);
  box(g,.84,.68,.04,MALLA,0,1.22,BZ);
  box(g,.5,.08,.05,MALLA,0,1.02,BZ); /* barra lumbar */
  return g;}},
{id:'silla_oficina_brazos',nom:'Silla de oficina con brazos',h:.80,b:function(c){var g=G();
  baseEstrella(g,METAL,.68);
  asiento(g,c.ropa,1,.95,.80);
  brazos(g,METAL,1.02,c.ropa2);
  box(g,.06,.8,.06,METAL,-.45,1.2,BZ);box(g,.06,.8,.06,METAL,.45,1.2,BZ);
  box(g,.9,.06,.06,METAL,0,1.6,BZ);
  box(g,.84,.68,.04,MALLA,0,1.22,BZ);
  return g;}},
{id:'silla_oficina_brazos_ajustables',nom:'Silla de oficina con brazos ajustables',h:.80,b:function(c){var g=G();
  baseEstrella(g,CROMO,.68);
  asiento(g,c.ropa,1.05,.95,.80);
  /* brazos en L con pad ancho y botón de ajuste */
  [-1,1].forEach(function(s){
    box(g,.07,.22,.07,CROMO,s*.5,.92,SZ);
    box(g,.07,.07,.34,CROMO,s*.5,1.04,SZ);
    box(g,.16,.05,.36,c.ropa2,s*.5,1.1,SZ);
    sph(g,.035,0xffc83d,s*.5,1.0,SZ+.18,8,6);});
  box(g,.06,.85,.06,CROMO,-.45,1.22,BZ);box(g,.06,.85,.06,CROMO,.45,1.22,BZ);
  box(g,.9,.06,.06,CROMO,0,1.66,BZ);
  box(g,.84,.72,.04,MALLA,0,1.24,BZ);
  box(g,.6,.1,.05,c.ropa2,0,1.06,BZ); /* lumbar ajustable */
  return g;}},
{id:'silla_ejecutiva_cuero',nom:'Silla ejecutiva de cuero',h:.80,b:function(c){var g=G();
  baseEstrella(g,CROMO,.66);
  asiento(g,CUERO,1.15,1,.80,.16);
  box(g,1.05,.06,.9,CUERO2,0,.9,SZ); /* cojín inferior */
  brazos(g,CUERO2,1.06,CUERO);
  /* respaldo alto acolchado en 2 cojines + cabezal */
  box(g,1.05,1.25,.16,CUERO,0,1.45,BZ,.08);
  box(g,.95,.5,.06,CUERO2,0,1.15,BZ-.02,.08);
  box(g,.95,.5,.06,CUERO2,0,1.68,BZ-.06,.08);
  box(g,.5,.22,.14,CUERO2,0,2.12,BZ-.1,.08); /* reposacabezas */
  return g;}},
{id:'silla_ejecutiva_malla',nom:'Silla ejecutiva de malla',h:.80,b:function(c){var g=G();
  baseEstrella(g,CROMO,.66);
  asiento(g,MALLA,1.1,1,.80,.14);
  brazos(g,CROMO,1.05,MALLA);
  box(g,.07,1.35,.07,CROMO,-.48,1.45,BZ);box(g,.07,1.35,.07,CROMO,.48,1.45,BZ);
  box(g,1.03,.07,.07,CROMO,0,2.14,BZ-.08);
  box(g,.92,1.2,.04,MALLA,0,1.45,BZ-.04,.06); /* malla alta */
  box(g,.5,.24,.12,MALLA,0,2.26,BZ-.1,.06); /* reposacabezas de malla */
  box(g,.55,.09,.05,CROMO,0,1.08,BZ-.02); /* lumbar */
  return g;}},
{id:'silla_ergonomica',nom:'Silla ergonómica de respaldo partido',h:.80,b:function(c){var g=G();
  baseEstrella(g,METAL,.68);
  asiento(g,c.ropa,1.02,.98,.80);
  brazos(g,METAL,1.04,c.ropa2);
  /* respaldo partido: dos alas con hueco central + cojín lumbar */
  [-1,1].forEach(function(s){
    box(g,.38,.95,.1,c.ropa,s*.26,1.28,BZ,.06);
    box(g,.38,.06,.12,METAL,s*.26,1.78,BZ);});
  cyl(g,.09,.09,.5,10,c.ropa2,0,1.05,BZ-.08,Math.PI/2,0,0); /* lumbar */
  box(g,.42,.2,.1,c.ropa,0,2.0,BZ-.06,.06); /* apoyo dorsal alto */
  return g;}},
{id:'silla_oficina_respaldo_bajo',nom:'Silla de oficina de respaldo bajo',h:.80,b:function(c){var g=G();
  baseEstrella(g,METAL,.68);
  asiento(g,c.ropa,1,.95,.80);
  box(g,.06,.5,.06,METAL,-.44,1.05,BZ);box(g,.06,.5,.06,METAL,.44,1.05,BZ);
  box(g,.88,.06,.06,METAL,0,1.3,BZ);
  box(g,.82,.42,.05,c.ropa2,0,1.06,BZ); /* respaldo corto */
  return g;}},
{id:'silla_oficina_respaldo_alto',nom:'Silla de oficina de respaldo alto',h:.80,b:function(c){var g=G();
  baseEstrella(g,METAL,.68);
  asiento(g,c.ropa,1,.95,.80);
  brazos(g,METAL,1.02);
  box(g,.06,1.15,.06,METAL,-.45,1.38,BZ);box(g,.06,1.15,.06,METAL,.45,1.38,BZ);
  box(g,.9,.06,.06,METAL,0,1.95,BZ);
  box(g,.84,1.05,.05,MALLA,0,1.4,BZ);
  box(g,.46,.2,.1,c.ropa2,0,2.06,BZ-.04); /* reposacabezas */
  return g;}},
{id:'silla_oficina_reposapies',nom:'Silla de oficina con reposapiés',h:.80,b:function(c){var g=G();
  baseEstrella(g,METAL,.68);
  asiento(g,c.ropa,1,.95,.80);
  brazos(g,METAL,1.02);
  box(g,.06,.8,.06,METAL,-.45,1.2,BZ);box(g,.06,.8,.06,METAL,.45,1.2,BZ);
  box(g,.84,.68,.04,MALLA,0,1.22,BZ);
  /* reposapiés retráctil extendido hacia adelante */
  box(g,.06,.06,.7,METAL,-.3,.42,SZ-.5,0,0,0);box(g,.06,.06,.7,METAL,.3,.42,SZ-.5,0,0,0);
  box(g,.8,.06,.35,c.ropa2,0,.38,SZ-.75);
  return g;}},
{id:'silla_oficina_antigua',nom:'Silla de oficina antigua de cuero y madera',h:.80,b:function(c){var g=G();
  patas4(g,MADERA3,.9,.9,.78,.09);
  box(g,.95,.06,.95,MADERA3,0,.78,SZ); /* marco del asiento */
  asiento(g,CUERO,1,1,.84,.12);
  /* botones de tapizado en el asiento */
  [[-.3,-.25],[.3,-.25],[0,0],[-.3,.25],[.3,.25]].forEach(function(p){
    sph(g,.03,CUERO2,p[0],.86,SZ+p[1],6,5);});
  brazos(g,MADERA3,1.08,CUERO);
  /* respaldo alto de cuero con tachuelas */
  box(g,1,1.15,.14,CUERO,0,1.45,BZ,.1);
  [-1,1].forEach(function(s){for(var i=0;i<4;i++)sph(g,.025,0xd4af37,s*.48,.95+i*.3,BZ-.08,6,5);});
  box(g,.7,.16,.1,CUERO2,0,2.05,BZ-.1,.1);
  return g;}},
{id:'silla_giratoria_madera',nom:'Silla giratoria de madera',h:.80,b:function(c){var g=G();
  baseEstrella(g,MADERA,.66);
  asiento(g,MADERA2,.95,.9,.80,.1);
  /* respaldo de barrotes de madera */
  [-1,1].forEach(function(s){cyl(g,.035,.035,.75,6,MADERA3,s*.42,1.2,BZ,0,0,0);});
  box(g,.9,.07,.07,MADERA3,0,1.58,BZ);
  for(var i=0;i<4;i++)cyl(g,.03,.03,.85,6,MADERA2,-.3+i*.2,1.2,BZ,0,0,Math.PI/2);
  box(g,.9,.07,.07,MADERA3,0,.86,BZ);
  return g;}},
{id:'silla_giratoria_disco',nom:'Silla giratoria de pedestal',h:.80,b:function(c){var g=G();
  baseDisco(g,CROMO,.68);
  asiento(g,c.ropa,1,.95,.80);
  brazos(g,CROMO,1.02);
  respaldo(g,c.ropa2,.9,.8,.82,.06);
  box(g,.5,.16,.08,c.ropa,0,1.72,BZ-.04,.06);
  return g;}},
{id:'silla_giratoria_alta',nom:'Silla alta de dibujo con aro',h:.95,b:function(c){var g=G();
  baseEstrella(g,METAL,.83);
  aroPies(g,CROMO,.32,.34);
  asiento(g,c.ropa,1,.95,.95);
  box(g,.06,.7,.06,METAL,-.45,1.3,BZ);box(g,.06,.7,.06,METAL,.45,1.3,BZ);
  box(g,.84,.6,.04,MALLA,0,1.32,BZ);
  box(g,.5,.08,.05,c.ropa2,0,1.12,BZ);
  return g;}},
/* ================= GAMER ================= */
{id:'silla_gamer',nom:'Silla gamer tipo racing',h:.80,b:function(c){var g=G();
  baseEstrella(g,NEGRO,.68);
  /* asiento bucket con laterales */
  asiento(g,NEGRO,1,.95,.80,.14);
  [-1,1].forEach(function(s){
    box(g,.14,.22,.9,c.ropa2,s*.5,.92,SZ,0,0,-s*.35); /* bolster lateral */
    box(g,.14,.3,.7,c.ropa2,s*.48,1.35,BZ-.05,.08,0,-s*.3); /* bolster del respaldo */
    box(g,.06,.06,.5,NEGRO,s*.5,.35,SZ,0,0,0);});
  /* respaldo alto racing con franja central */
  box(g,.95,1.25,.14,NEGRO,0,1.45,BZ,.1);
  box(g,.3,1.2,.05,c.ropa2,0,1.45,BZ-.08,.1);
  box(g,.5,.2,.1,c.ropa,0,2.12,BZ-.12,.1); /* cojín de cabeza */
  box(g,.45,.16,.08,c.ropa,0,1.08,BZ-.08,.1); /* cojín lumbar */
  return g;}},
{id:'silla_gamer_premium',nom:'Silla gamer premium con reposapiés',h:.80,b:function(c){var g=G();
  baseEstrella(g,NEGRO,.68);
  asiento(g,NEGRO,1.1,1,.80,.16);
  [-1,1].forEach(function(s){
    box(g,.16,.24,.95,c.ropa2,s*.55,.93,SZ,0,0,-s*.35);
    box(g,.16,.32,.75,c.ropa2,s*.53,1.35,BZ-.05,.08,0,-s*.3);});
  box(g,1.05,1.3,.15,NEGRO,0,1.48,BZ,.1);
  box(g,.34,1.25,.05,c.ropa2,0,1.48,BZ-.09,.1);
  box(g,.52,.2,.1,c.ropa,0,2.16,BZ-.12,.1);
  box(g,.48,.16,.08,c.ropa,0,1.1,BZ-.08,.1);
  /* tira de luz en la base del respaldo */
  box(g,.9,.04,.04,0x00e5ff,0,.86,BZ-.1);
  /* reposapiés retráctil */
  box(g,.06,.06,.75,METAL,-.32,.4,SZ-.55);box(g,.06,.06,.75,METAL,.32,.4,SZ-.55);
  box(g,.85,.06,.4,c.ropa2,0,.36,SZ-.85);
  return g;}},
{id:'silla_gamer_fija',nom:'Silla gamer de base fija',h:.80,b:function(c){var g=G();
  patas4(g,NEGRO,.95,.95,.78,.09);
  box(g,1,.06,1,NEGRO,0,.78,SZ);
  asiento(g,NEGRO,1,.95,.82,.14);
  [-1,1].forEach(function(s){
    box(g,.14,.22,.9,c.ropa2,s*.5,.94,SZ,0,0,-s*.35);
    box(g,.14,.3,.7,c.ropa2,s*.48,1.38,BZ-.05,.08,0,-s*.3);});
  box(g,.95,1.2,.14,NEGRO,0,1.46,BZ,.1);
  box(g,.3,1.15,.05,c.ropa2,0,1.46,BZ-.08,.1);
  box(g,.5,.2,.1,c.ropa,0,2.1,BZ-.12,.1);
  return g;}},
/* ================= VISITA / CONFERENCIA ================= */
{id:'silla_conferencia',nom:'Silla de conferencia base trineo',h:.80,b:function(c){var g=G();
  /* base trineo: riel en el suelo + postes */
  [-1,1].forEach(function(s){
    box(g,.06,.06,1.4,METAL,s*.45,.03,SZ);
    box(g,.06,.78,.06,METAL,s*.45,.42,SZ-.55);
    box(g,.06,.78,.06,METAL,s*.45,.42,SZ+.55,0,0,0);
    box(g,.06,.06,1.15,METAL,s*.45,.8,SZ);});
  asiento(g,c.ropa,.95,.9,.82,.1);
  box(g,.9,.75,.1,c.ropa,0,1.2,BZ,.1);
  box(g,.9,.06,.12,METAL,0,.84,BZ);
  return g;}},
{id:'silla_conferencia_brazos',nom:'Silla de conferencia con brazos',h:.80,b:function(c){var g=G();
  [-1,1].forEach(function(s){
    box(g,.06,.06,1.4,METAL,s*.45,.03,SZ);
    box(g,.06,.78,.06,METAL,s*.45,.42,SZ-.55);
    box(g,.06,.78,.06,METAL,s*.45,.42,SZ+.55);
    box(g,.06,.06,1.15,METAL,s*.45,.8,SZ);});
  asiento(g,c.ropa,.95,.9,.82,.1);
  brazos(g,METAL,1.04,c.ropa2);
  box(g,.9,.75,.1,c.ropa,0,1.2,BZ,.1);
  return g;}},
{id:'silla_visita_metal',nom:'Silla de visita voladizo de metal',h:.80,b:function(c){var g=G();
  /* marco voladizo en Z: riel suelo, subida trasera, asiento suspendido */
  [-1,1].forEach(function(s){
    box(g,.07,.07,1.5,CROMO,s*.46,.035,SZ);
    box(g,.07,1.0,.07,CROMO,s*.46,.5,SZ+.68,.28,0,0); /* diagonal trasera */
    box(g,.07,.07,1.1,CROMO,s*.46,.82,SZ);});
  asiento(g,NEGRO,.95,.9,.84,.1);
  box(g,.9,.7,.09,NEGRO,0,1.2,BZ,.12);
  box(g,.9,.05,.1,CROMO,0,.86,BZ);
  return g;}},
{id:'silla_visita_madera',nom:'Silla de visita de madera',h:.80,b:function(c){var g=G();
  patas4(g,MADERA,.9,.9,.78,.08);
  /* travesaños */
  box(g,.9,.06,.06,MADERA,0,.25,SZ-.42);box(g,.9,.06,.06,MADERA,0,.25,SZ+.42);
  asiento(g,MADERA2,.95,.9,.82,.09);
  /* respaldo de 3 listones */
  [-1,1].forEach(function(s){box(g,.07,.75,.07,MADERA,s*.42,1.2,BZ);});
  for(var i=0;i<3;i++)box(g,.9,.12,.05,MADERA2,0,.95+i*.28,BZ,.06);
  return g;}},
{id:'silla_visita_plastico',nom:'Silla de visita de plástico moldeado',h:.80,b:function(c){var g=G();
  patas4(g,CROMO,.85,.85,.78,.06);
  asiento(g,c.ropa,.95,.9,.82,.1);
  /* carcasa: respaldo curvo de una pieza */
  box(g,.9,.7,.08,c.ropa,0,1.18,BZ,.14);
  box(g,.9,.06,.1,c.ropa2,0,1.56,BZ-.06,.14); /* borde superior */
  return g;}},
{id:'silla_eames_moldeada',nom:'Silla moldeada de patas de madera',h:.80,b:function(c){var g=G();
  /* patas de madera abiertas (dowel) */
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(s){
    box(g,.07,.8,.07,MADERA2,s*.4,.4,SZ+s*.38,0,s*.12,s*.12);});
  box(g,.8,.05,.8,MADERA2,0,.78,SZ);
  asiento(g,c.ropa,.95,.9,.82,.1);
  box(g,.88,.72,.09,c.ropa,0,1.18,BZ,.16); /* carcasa inclinada */
  box(g,.88,.05,.1,c.ropa2,0,1.56,BZ-.08,.16);
  return g;}},
{id:'silla_cascara_cromo',nom:'Silla carcasa con pedestal cromo',h:.80,b:function(c){var g=G();
  baseDisco(g,CROMO,.68);
  /* carcasa envolvente: asiento + respaldo curvo */
  asiento(g,BLANCO,.95,.9,.82,.1);
  box(g,.9,.75,.09,BLANCO,0,1.2,BZ,.18);
  box(g,.94,.08,.12,CROMO,0,.86,BZ); /* aro de refuerzo */
  return g;}},
{id:'silla_alambre',nom:'Silla de alambre',h:.80,b:function(c){var g=G();
  /* patas horquilla de alambre */
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(s){
    cyl(g,.025,.025,.8,6,CROMO,s*.4,.4,SZ+s*.38,0,0,s*.1);});
  /* rejilla del asiento: marco + varillas */
  box(g,.95,.05,.9,CROMO,0,.8,SZ);
  for(var i=0;i<5;i++)cyl(g,.015,.015,.85,5,CROMO,-.36+i*.18,.83,SZ,Math.PI/2,0,0);
  for(var j=0;j<4;j++)cyl(g,.015,.015,.9,5,CROMO,0,.83,SZ-.33+j*.22,0,0,Math.PI/2);
  /* respaldo de varillas verticales */
  for(var k=0;k<6;k++)cyl(g,.015,.015,.75,5,CROMO,-.4+k*.16,1.2,BZ,0,0,0);
  box(g,.9,.05,.05,CROMO,0,1.58,BZ);
  box(g,.9,.05,.05,CROMO,0,.84,BZ);
  return g;}},
/* ================= PLEGABLES / DIRECTOR ================= */
{id:'silla_plegable',nom:'Silla plegable de metal',h:.80,b:function(c){var g=G();
  /* marco en X a cada lado */
  [-1,1].forEach(function(s){
    box(g,.06,.95,.06,METAL,s*.45,.48,SZ,.5,0,0);
    box(g,.06,.95,.06,METAL,s*.45,.48,SZ,-.5,0,0);
    box(g,.06,.06,.9,METAL,s*.45,.78,SZ);});
  asiento(g,PLAST,.92,.85,.82,.07);
  box(g,.9,.4,.05,PLAST,0,1.05,BZ,.08);
  return g;}},
{id:'silla_plegable_tela',nom:'Silla plegable de tela',h:.80,b:function(c){var g=G();
  [-1,1].forEach(function(s){
    box(g,.06,.95,.06,MADERA3,s*.45,.48,SZ,.5,0,0);
    box(g,.06,.95,.06,MADERA3,s*.45,.48,SZ,-.5,0,0);
    box(g,.06,.06,.9,MADERA3,s*.45,.78,SZ);});
  /* asiento y respaldo de tela con caída */
  box(g,.9,.05,.85,c.ropa,0,.8,SZ);
  box(g,.9,.04,.85,c.ropa2,0,.78,SZ);
  box(g,.88,.42,.04,c.ropa,0,1.06,BZ,.1);
  box(g,.88,.04,.05,c.ropa2,0,1.28,BZ,.1);
  return g;}},
{id:'silla_director',nom:'Silla de director',h:.80,b:function(c){var g=G();
  /* marco de madera en X + travesaños */
  [-1,1].forEach(function(s){
    box(g,.07,.95,.07,MADERA,s*.45,.48,SZ,.45,0,0);
    box(g,.07,.95,.07,MADERA,s*.45,.48,SZ,-.45,0,0);
    box(g,.07,.07,.9,MADERA,s*.45,.78,SZ);
    box(g,.07,.5,.07,MADERA,s*.45,1.05,SZ+.42); /* poste del respaldo */
    /* brazos de madera */
    box(g,.07,.07,.85,MADERA,s*.5,1.06,SZ);});
  box(g,.9,.06,.85,BLANCO,0,.82,SZ); /* asiento de lona */
  box(g,.88,.4,.05,BLANCO,0,1.28,BZ,.05); /* respaldo de lona */
  box(g,.88,.05,.06,MADERA,0,1.5,BZ,.05);
  return g;}},
{id:'silla_tijera',nom:'Silla de tijera de madera',h:.80,b:function(c){var g=G();
  /* dos pares de listones cruzados */
  [-1,1].forEach(function(s){
    box(g,.08,1.15,.08,MADERA2,s*.42,.55,SZ,.55,0,0);
    box(g,.08,1.15,.08,MADERA2,s*.42,.55,SZ,-.55,0,0);
    sph(g,.05,MADERA3,s*.42,.55,SZ,8,6); /* remache central */
    box(g,.08,.08,.9,MADERA2,s*.42,.8,SZ);});
  asiento(g,MADERA,.92,.85,.84,.07);
  box(g,.9,.45,.06,MADERA,0,1.1,BZ,.08);
  box(g,.9,.06,.07,MADERA2,0,1.34,BZ,.08);
  return g;}},
/* ================= MADERA / CLÁSICA ================= */
{id:'silla_madera_clasica',nom:'Silla clásica de madera',h:.80,b:function(c){var g=G();
  patas4(g,MADERA,.9,.9,.78,.08);
  box(g,.9,.06,.06,MADERA,0,.25,SZ-.42);box(g,.9,.06,.06,MADERA,0,.25,SZ+.42);
  asiento(g,MADERA2,.95,.9,.82,.09);
  [-1,1].forEach(function(s){box(g,.07,.8,.07,MADERA,s*.42,1.22,BZ);});
  for(var i=0;i<3;i++)box(g,.9,.11,.05,MADERA2,0,.98+i*.26,BZ,.06);
  box(g,.9,.07,.07,MADERA,0,1.62,BZ,.06);
  return g;}},
{id:'silla_madera_curva',nom:'Silla de madera curvada',h:.80,b:function(c){var g=G();
  patas4(g,MADERA2,.9,.9,.78,.07);
  asiento(g,MADERA,.95,.9,.82,.08);
  /* respaldo curvado: arco superior + listones curvos */
  var arco=tor(g,.45,.045,MADERA2,0,1.55,BZ,0,0,0,Math.PI);
  arco.rotation.x=0;arco.scale.set(1,1,.6);
  [-1,1].forEach(function(s){box(g,.06,.7,.06,MADERA2,s*.42,1.2,BZ);});
  box(g,.8,.05,.05,MADERA2,0,1.5,BZ);
  box(g,.8,.05,.05,MADERA2,0,1.25,BZ);
  return g;}},
{id:'silla_madera_brazos',nom:'Sillón de madera con brazos',h:.80,b:function(c){var g=G();
  patas4(g,MADERA3,.95,.95,.76,.09);
  asiento(g,MADERA2,1,.95,.82,.12);
  /* brazos de panel macizo */
  [-1,1].forEach(function(s){
    box(g,.08,.3,.85,MADERA,s*.55,.98,SZ);
    box(g,.1,.06,.9,MADERA,s*.55,1.14,SZ);});
  [-1,1].forEach(function(s){box(g,.07,.85,.07,MADERA,s*.44,1.25,BZ);});
  for(var i=0;i<3;i++)box(g,.95,.12,.05,MADERA2,0,1.0+i*.28,BZ,.06);
  box(g,.95,.07,.07,MADERA,0,1.66,BZ,.06);
  return g;}},
{id:'silla_metal_industrial',nom:'Silla industrial de metal y madera',h:.80,b:function(c){var g=G();
  /* marco de tubo cuadrado */
  [-1,1].forEach(function(s){
    box(g,.07,.78,.07,METAL,s*.42,.39,SZ-.42);
    box(g,.07,.78,.07,METAL,s*.42,.39,SZ+.42);
    box(g,.07,.07,.9,METAL,s*.42,.78,SZ);
    box(g,.07,1.5,.07,METAL,s*.42,1.0,BZ);});
  box(g,.9,.06,.06,METAL,0,.2,SZ-.42);box(g,.9,.06,.06,METAL,0,.2,SZ+.42);
  asiento(g,MADERA,.95,.9,.82,.08);
  for(var i=0;i<3;i++)box(g,.9,.1,.06,MADERA,0,1.05+i*.26,BZ,.06);
  return g;}},
{id:'silla_ratan',nom:'Silla de ratán',h:.80,b:function(c){var g=G();
  patas4(g,0xc9a06a,.9,.9,.78,.07);
  box(g,.9,.05,.9,0xc9a06a,0,.78,SZ);
  /* asiento tejido: rejilla de varillas cruzadas */
  for(var i=0;i<5;i++)cyl(g,.02,.02,.85,5,0xa9824f,-.34+i*.17,.83,SZ,Math.PI/2,0,0);
  for(var j=0;j<4;j++)cyl(g,.02,.02,.85,5,0xa9824f,0,.83,SZ-.32+j*.21,0,0,Math.PI/2);
  /* respaldo de listones verticales de ratán */
  [-1,1].forEach(function(s){box(g,.06,.8,.06,0xc9a06a,s*.42,1.22,BZ);});
  for(var k=0;k<7;k++)cyl(g,.022,.022,.78,5,0xa9824f,-.36+k*.12,1.22,BZ,0,0,0);
  box(g,.9,.06,.06,0xc9a06a,0,1.64,BZ);
  return g;}},
{id:'silla_mimbre',nom:'Silla de mimbre',h:.80,b:function(c){var g=G();
  patas4(g,0xb08d57,.9,.9,.78,.07);
  asiento(g,0xd9b380,.95,.9,.82,.08);
  /* respaldo de anillos horizontales de mimbre */
  [-1,1].forEach(function(s){box(g,.06,.85,.06,0xb08d57,s*.42,1.24,BZ);});
  for(var i=0;i<5;i++)box(g,.86,.06,.05,0xd9b380,0,.92+i*.18,BZ,.05);
  box(g,.86,.08,.06,0xb08d57,0,1.68,BZ,.05);
  /* borde trenzado del asiento */
  tor(g,.42,.03,0xb08d57,0,.84,SZ,Math.PI/2,0,0);
  return g;}},
/* ================= BANCOS / TABURETES ================= */
{id:'silla_banco_alto',nom:'Banco alto con aro para pies',h:.95,b:function(c){var g=G();
  baseEstrella(g,METAL,.83);
  aroPies(g,CROMO,.35,.34);
  cyl(g,.42,.42,.1,18,c.ropa,0,.9,SZ);
  cyl(g,.38,.38,.04,18,c.ropa2,0,.97,SZ);
  return g;}},
{id:'silla_banco_bajo',nom:'Banco bajo',h:.55,b:function(c){var g=G();
  patas4(g,MADERA,.7,.7,.52,.07);
  box(g,.7,.05,.7,MADERA,0,.28,SZ);
  cyl(g,.4,.4,.08,16,MADERA2,0,.52,SZ);
  cyl(g,.36,.36,.03,16,c.ropa,0,.57,SZ);
  return g;}},
{id:'silla_taburete_redondo',nom:'Taburete redondo de 4 patas',h:.55,b:function(c){var g=G();
  patas4(g,METAL,.75,.75,.5,.06);
  box(g,.75,.05,.05,METAL,0,.2,SZ-.35);box(g,.75,.05,.05,METAL,0,.2,SZ+.35);
  box(g,.05,.05,.75,METAL,-.35,.2,SZ);box(g,.05,.05,.75,METAL,.35,.2,SZ);
  cyl(g,.42,.42,.09,18,c.ropa,0,.5,SZ);
  return g;}},
{id:'silla_taburete_giratorio',nom:'Taburete giratorio redondo',h:.60,b:function(c){var g=G();
  baseDisco(g,CROMO,.48);
  cyl(g,.4,.4,.09,18,c.ropa,0,.55,SZ);
  cyl(g,.36,.36,.03,18,c.ropa2,0,.6,SZ);
  return g;}},
{id:'silla_silla_montar',nom:'Silla de montar (sillín)',h:.70,b:function(c){var g=G();
  baseEstrella(g,METAL,.58);
  /* sillín: forma alargada con punta hacia el escritorio */
  box(g,.5,.1,.8,CUERO,0,.66,SZ-.05);
  cyl(g,.16,.16,.1,10,CUERO,0,.66,SZ+.28);
  box(g,.2,.08,.3,CUERO,0,.66,SZ-.42,-.15,0,0);
  return g;}},
{id:'silla_percha',nom:'Taburete de pie inclinado',h:.75,b:function(c){var g=G();
  /* asiento inclinado hacia adelante, patas altas inclinadas */
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(s){
    box(g,.06,.78,.06,METAL,s*.38,.39,SZ+s*.3,0,s*.1,s*.08);});
  box(g,.8,.05,.8,METAL,0,.74,SZ);
  box(g,.7,.09,.6,c.ropa,0,.78,SZ,-.22,0,0); /* asiento inclinado */
  box(g,.7,.04,.1,c.ropa2,0,.86,SZ+.28,-.22,0,0); /* borde trasero elevado */
  return g;}},
{id:'silla_bici',nom:'Bici de escritorio',h:.85,b:function(c){var g=G();
  /* base con pedales y sillín de bicicleta */
  box(g,.9,.06,.5,METAL,0,.03,SZ);
  cyl(g,.05,.05,.8,8,METAL,0,.42,SZ);
  box(g,.06,.06,.5,METAL,0,.82,SZ); /* manillar bajo */
  box(g,.45,.09,.3,NEGRO,0,.88,SZ-.05); /* sillín */
  box(g,.45,.04,.1,c.ropa2,0,.9,SZ-.2);
  /* pedales: biela + pedales */
  cyl(g,.04,.04,.5,8,METAL,0,.22,SZ-.35,0,0,Math.PI/2);
  [-1,1].forEach(function(s){
    box(g,.05,.16,.05,METAL,s*.28,.22,SZ-.35);
    box(g,.16,.04,.1,NEGRO,s*.28,.14,SZ-.35);});
  return g;}},
/* ================= SALA / ESPECIALES ================= */
{id:'silla_sala_baja',nom:'Sillón de sala bajo',h:.55,b:function(c){var g=G();
  patas4(g,MADERA3,1.1,1,.3,.09);
  box(g,1.15,.28,1.05,c.ropa,0,.42,SZ); /* base acolchada */
  asiento(g,c.ropa2,1.05,.95,.56,.16);
  /* brazos anchos bajos */
  [-1,1].forEach(function(s){box(g,.22,.5,1,c.ropa,s*.62,.62,SZ);});
  box(g,1.05,.75,.18,c.ropa,0,.95,BZ,.12);
  box(g,.9,.12,.06,c.ropa2,0,1.32,BZ,.12);
  return g;}},
{id:'silla_orejas',nom:'Sillón de orejas (wingback)',h:.55,b:function(c){var g=G();
  patas4(g,MADERA3,1.05,1,.32,.09);
  asiento(g,c.ropa,1.05,.95,.56,.16);
  [-1,1].forEach(function(s){box(g,.22,.5,1,c.ropa,s*.6,.62,SZ);});
  /* respaldo alto con alas laterales */
  box(g,1.05,1.15,.18,c.ropa,0,1.15,BZ,.1);
  [-1,1].forEach(function(s){
    box(g,.14,1.0,.3,c.ropa,s*.52,1.15,BZ-.12,.1,0,-s*.35);});
  box(g,.9,.1,.06,c.ropa2,0,1.72,BZ,.1);
  return g;}},
{id:'silla_chester',nom:'Sillón chesterfield',h:.55,b:function(c){var g=G();
  patas4(g,MADERA3,1.1,1,.3,.09);
  asiento(g,CUERO,1.05,.95,.56,.16);
  /* brazos enrollados: cilindros horizontales */
  [-1,1].forEach(function(s){
    cyl(g,.16,.16,.95,10,CUERO,s*.62,.72,SZ,Math.PI/2,0,0);
    box(g,.18,.4,.95,CUERO,s*.62,.5,SZ);});
  box(g,1.05,1.0,.2,CUERO,0,1.05,BZ,.1);
  /* botones de capitoné */
  for(var i=0;i<3;i++)for(var j=0;j<3;j++)
    sph(g,.03,CUERO2,-.3+i*.3,.75+j*.28,BZ-.11,6,5);
  box(g,.9,.1,.06,CUERO2,0,1.55,BZ,.1);
  return g;}},
{id:'silla_reclinable',nom:'Sillón reclinable',h:.60,b:function(c){var g=G();
  patas4(g,METAL,1,1,.28,.08);
  asiento(g,c.ropa,1.05,1,.6,.18);
  [-1,1].forEach(function(s){box(g,.2,.45,1,c.ropa,s*.6,.68,SZ);});
  /* respaldo reclinado + reposapiés extendido */
  box(g,1.05,1.1,.2,c.ropa,0,1.05,BZ,.35);
  box(g,.9,.14,.08,c.ropa2,0,1.6,BZ-.18,.35);
  box(g,.06,.06,.8,METAL,-.35,.45,SZ-.6);box(g,.06,.06,.8,METAL,.35,.45,SZ-.6);
  box(g,.9,.1,.45,c.ropa2,0,.42,SZ-.85);
  return g;}},
{id:'silla_masaje',nom:'Sillón de masaje',h:.60,b:function(c){var g=G();
  box(g,1.2,.3,1.1,NEGRO,0,.15,SZ); /* base pesada */
  asiento(g,c.ropa,1.1,1,.6,.2);
  [-1,1].forEach(function(s){
    box(g,.24,.7,1.05,c.ropa,s*.62,.8,SZ);
    /* botones de control en el brazo */
    sph(g,.035,0x00e5ff,s*.62,1.08,SZ-.2,6,5);
    sph(g,.035,0xff006e,s*.62,1.08,SZ,6,5);
    sph(g,.035,0xffc83d,s*.62,1.08,SZ+.2,6,5);});
  box(g,1.1,1.25,.24,c.ropa,0,1.2,BZ,.12);
  box(g,.9,.18,.1,c.ropa2,0,1.85,BZ-.12,.12); /* cabezal acolchado */
  /* rodillos de masaje (dos protuberancias) */
  [-1,1].forEach(function(s){sph(g,.09,c.ropa2,s*.25,1.25,BZ-.14,8,6);});
  return g;}},
{id:'silla_puff',nom:'Puff (bean bag)',h:.45,b:function(c){var g=G();
  /* saco aplastado + abultamiento superior */
  var p=sph(g,.55,c.ropa,0,.32,SZ,12,10);p.scale.set(1,.62,1);
  var q=sph(g,.38,c.ropa2,0,.5,SZ-.1,10,8);q.scale.set(1,.5,1);
  /* costura superior */
  tor(g,.2,.02,c.ropa2,0,.62,SZ,Math.PI/2,0,0);
  /* asa para moverlo + cremallera */
  tor(g,.09,.02,c.ropa2,.3,.55,SZ-.3,0,0,0,Math.PI);
  box(g,.16,.03,.02,NEGRO,-.2,.42,SZ-.52);
  return g;}},
{id:'silla_balon',nom:'Silla balón de ejercicio',h:.60,b:function(c){var g=G();
  tor(g,.42,.05,METAL,0,.05,SZ,Math.PI/2,0,0); /* aro base */
  box(g,.5,.05,.5,METAL,0,.03,SZ);
  box(g,.5,.05,.12,METAL,0,.03,SZ); /* refuerzo de la base */
  sph(g,.46,c.ropa,0,.52,SZ,14,12); /* pelota */
  cyl(g,.05,.05,.06,8,NEGRO,.3,.9,SZ-.2,.6,0,0); /* válvula de aire */
  return g;}},
{id:'silla_rodilla',nom:'Silla de rodillas',h:.65,b:function(c){var g=G();
  /* marco en forma de Z tumbada */
  [-1,1].forEach(function(s){
    box(g,.06,.06,1.2,MADERA3,s*.4,.03,SZ);
    box(g,.06,.65,.06,MADERA3,s*.4,.35,SZ+.5,.2,0,0);
    box(g,.06,.06,1.0,MADERA3,s*.4,.62,SZ);});
  /* asiento inclinado + almohadilla para rodillas */
  box(g,.85,.1,.6,c.ropa,0,.68,SZ-.05,-.25,0,0);
  box(g,.8,.12,.4,c.ropa2,0,.3,SZ-.45,.5,0,0);
  return g;}},
{id:'silla_mecedora',nom:'Mecedora clásica',h:.70,b:function(c){var g=G();
  /* rieles curvos en 3 tramos */
  [-1,1].forEach(function(s){
    box(g,.07,.05,1.3,MADERA2,s*.42,.06,SZ);
    box(g,.07,.05,.45,MADERA2,s*.42,.14,SZ-.75,.45,0,0);
    box(g,.07,.05,.45,MADERA2,s*.42,.14,SZ+.75,-.45,0,0);
    /* patas cortas sobre el riel */
    box(g,.07,.6,.07,MADERA2,s*.42,.38,SZ-.4);
    box(g,.07,.6,.07,MADERA2,s*.42,.38,SZ+.4);});
  asiento(g,MADERA,.9,.85,.72,.08);
  [-1,1].forEach(function(s){
    box(g,.07,.08,.8,MADERA,s*.48,.98,SZ); /* brazos */
    box(g,.07,.75,.07,MADERA,s*.42,1.1,BZ);});
  for(var i=0;i<3;i++)box(g,.9,.11,.05,MADERA2,0,.95+i*.26,BZ,.06);
  box(g,.9,.07,.07,MADERA,0,1.5,BZ,.06);
  return g;}},
{id:'silla_mecedora_moderna',nom:'Mecedora moderna de carcasa',h:.65,b:function(c){var g=G();
  /* rieles metálicos curvos en 3 tramos */
  [-1,1].forEach(function(s){
    box(g,.06,.05,1.25,CROMO,s*.4,.06,SZ);
    box(g,.06,.05,.4,CROMO,s*.4,.13,SZ-.72,.45,0,0);
    box(g,.06,.05,.4,CROMO,s*.4,.13,SZ+.72,-.45,0,0);
    box(g,.06,.55,.06,CROMO,s*.4,.34,SZ-.38);
    box(g,.06,.55,.06,CROMO,s*.4,.34,SZ+.38);});
  /* carcasa moldeada de una pieza */
  asiento(g,c.ropa,.9,.85,.67,.1);
  box(g,.88,.8,.09,c.ropa,0,1.08,BZ,.2);
  box(g,.88,.05,.1,c.ropa2,0,1.48,BZ-.08,.2);
  return g;}},
{id:'silla_huevo',nom:'Silla huevo colgante',h:.70,b:function(c){var g=G();
  /* soporte en C por detrás: base + poste + brazo hacia el asiento */
  cyl(g,.38,.42,.06,18,METAL,0,.03,SZ+1.05);
  cyl(g,.05,.05,1.9,8,METAL,0,.95,SZ+1.05);
  box(g,.06,.06,1.15,METAL,0,1.9,SZ+.5); /* brazo superior */
  cyl(g,.02,.02,.16,6,METAL,0,1.82,SZ+.55); /* cadena */
  /* huevo: esfera parcial con abertura al frente (-z), asiento en z=0.55 */
  var huevo=new T.Mesh(new T.SphereGeometry(.62,14,12,Math.PI*.15,Math.PI*1.7,0,Math.PI*.85),M(c.ropa2));
  huevo.position.set(0,1.12,SZ);g.add(huevo);
  sph(g,.4,c.ropa,0,.72,SZ,10,8); /* cojín interior */
  return g;}},
{id:'silla_acrilico',nom:'Silla fantasma de acrílico',h:.80,b:function(c){var g=G();
  var ac=MT(0xcfe8ff,.35);
  patas4(g,ac,.85,.85,.78,.06);
  box(g,.95,.08,.9,ac,0,.82,SZ);
  box(g,.9,.7,.08,ac,0,1.18,BZ,.14);
  box(g,.9,.05,.1,ac,0,1.55,BZ-.06,.14);
  return g;}},
{id:'silla_futurista',nom:'Silla futurista tipo pod',h:.70,b:function(c){var g=G();
  baseDisco(g,BLANCO,.55);
  /* carcasa curva: esfera parcial que envuelve el asiento */
  var c1=new T.Mesh(new T.SphereGeometry(.62,14,10,Math.PI*1.15,Math.PI*.7,Math.PI*.15,Math.PI*.5),M(c.ropa));
  c1.position.set(0,1.0,SZ);g.add(c1);
  asiento(g,c.ropa2,.8,.7,.72,.1);
  box(g,.7,.06,.06,0x00e5ff,0,.55,SZ-.35); /* tira de luz */
  return g;}},
{id:'silla_capsula',nom:'Silla cápsula cerrada',h:.65,b:function(c){var g=G();
  baseDisco(g,NEGRO,.5);
  /* cápsula: media esfera hueca con abertura frontal */
  var cap=new T.Mesh(new T.SphereGeometry(.72,16,12,Math.PI*.85,Math.PI*1.3,0,Math.PI*.62),M(c.ropa));
  cap.position.set(0,1.05,SZ+.1);g.add(cap);
  asiento(g,c.ropa2,.85,.75,.67,.12);
  box(g,.6,.5,.08,c.ropa2,0,1.15,BZ,.1); /* respaldo interior */
  return g;}},
{id:'silla_trono',nom:'Trono dorado',h:.85,b:function(c){var g=G();
  patas4(g,0xd4af37,1.1,1,.5,.1);
  box(g,1.2,.12,1.1,0xd4af37,0,.55,SZ);
  asiento(g,0xc1121f,1.1,1,.87,.18); /* cojín rojo */
  [-1,1].forEach(function(s){
    box(g,.2,.55,1,0xd4af37,s*.65,.85,SZ);
    sph(g,.12,0xffd700,s*.65,1.16,SZ-.4,8,6);});
  /* respaldo alto con marco dorado */
  box(g,1.15,1.4,.16,0xc1121f,0,1.55,BZ,.08);
  box(g,1.25,.08,.2,0xd4af37,0,2.26,BZ-.06,.08);
  box(g,1.25,.08,.2,0xd4af37,0,.9,BZ-.02,.08);
  con(g,.12,.25,0xffd700,0,2.4,BZ-.06,0,0,0,4); /* punta dorada */
  return g;}},
{id:'silla_escuela_pala',nom:'Silla escolar con pala para escribir',h:.80,b:function(c){var g=G();
  patas4(g,METAL,.85,.85,.78,.06);
  box(g,.85,.05,.85,METAL,0,.78,SZ);
  asiento(g,c.ropa,.9,.85,.82,.08);
  [-1,1].forEach(function(s){box(g,.06,.7,.06,METAL,s*.4,1.15,BZ);});
  for(var i=0;i<2;i++)box(g,.86,.11,.05,c.ropa2,0,1.0+i*.3,BZ,.06);
  /* pala para escribir a la derecha */
  box(g,.06,.3,.06,METAL,.45,.95,SZ+.1);
  box(g,.45,.05,.55,MADERA2,.62,1.1,SZ-.05);
  return g;}},
{id:'silla_clinica',nom:'Silla clínica de vinil',h:.80,b:function(c){var g=G();
  baseEstrella(g,CROMO,.68);
  asiento(g,0xbfe3ff,1,.95,.80,.12); /* vinil celeste */
  brazos(g,CROMO,1.02,0xbfe3ff);
  box(g,.06,.75,.06,CROMO,-.45,1.18,BZ);box(g,.06,.75,.06,CROMO,.45,1.18,BZ);
  box(g,.88,.68,.07,0xbfe3ff,0,1.2,BZ);
  box(g,.88,.06,.09,0xffffff,0,1.56,BZ); /* borde superior blanco */
  return g;}}
];
/* registro: mismo patrón que CATALOGO_ACC */
var out=[];
L.forEach(function(o){out.push({id:o.id,nom:o.nom,cat:'silla',ancla:'escena',h:o.h,build:o.b});});
window.CATALOGO_SILLAS=out;
})();
