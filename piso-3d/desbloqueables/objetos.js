/* CATÁLOGO DE OBJETOS DESBLOQUEABLES POR CAMPAÑA — piso 3D simulador.
   Idea de Jonathan (2026-12-02): que se vea VISUALMENTE qué campaña va mejor.
   La isla de la campaña líder se ve más rica: más objetos, más grandes, más
   brillantes y con animación (banderas ondeando, globos flotando, brillo).
   Referencias de juegos: los tycoon/idle (Pocket Metropolis, Neon Tycoon) suben
   de aspecto los edificios al subir de nivel; Animal Crossing / The Sims premian
   con trofeos y muebles dorados que se exhiben; la recompensa ES la decoración.
   Geometría ORIGINAL (Three.js procedural, low-poly, flatShading), mismo patrón
   que catalogo/accesorios.js: cada entrada {id, nom, ic, tier, capa, anim, build}.
   - tier: 'oro' | 'plata' | 'bronce' | 'umbral' (por umbral de KPI, no por nivel)
   - capa: 'base' (sobre la isla) | 'suelo' (alfombra/podio, y≈0) | 'aire' (flotante)
   - anim: 'ondear' | 'flotar' | 'girar' | 'brillo' | 'agua' | 'caer' | null
     (la animación la registra sistema.js en el ANIM del piso; aquí solo se
     marca el tipo y, cuando hace falta, se guarda la pieza en g.userData).
   - build(c): c = paleta {ropa, ropa2, pelo, piel, isla} — `isla` es el color
     de la isla/campaña, para banderas y estandartes. Devuelve un THREE.Group
     con la base en y=0, en unidades de isla (1 escritorio ≈ 3,2 de ancho).
   NO usa el código de personaje AV2- (los desbloqueos se calculan del KPI en
   vivo, no se guardan por asesor), así que no le afecta el límite base36. */
(function(){
var T=THREE;
function M(c){return new T.MeshStandardMaterial({color:c,roughness:.8});}
function G(){return new T.Group();}
function mesh(g,geo,c,x,y,z,rx,ry,rz){var m=new T.Mesh(geo,c.isMaterial?c:M(c));m.position.set(x||0,y||0,z||0);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;}
function box(g,w,h,d,c,x,y,z,rx,ry,rz){return mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);}
function cyl(g,rt,rb,h,s,c,x,y,z,rx,ry,rz){return mesh(g,new T.CylinderGeometry(rt,rb,h,s),c,x,y,z,rx,ry,rz);}
function tor(g,r,t,c,x,y,z,rx,ry,rz,arc,seg){return mesh(g,new T.TorusGeometry(r,t,6,seg||16,arc||Math.PI*2),c,x,y,z,rx,ry,rz);}
function sph(g,r,c,x,y,z,ws,hs){return mesh(g,new T.SphereGeometry(r,ws||8,hs||6),c,x,y,z);}
function cono(g,r,h,s,c,x,y,z,rx,ry,rz){return mesh(g,new T.ConeGeometry(r,h,s),c,x,y,z,rx,ry,rz);}
function ico(g,r,c,x,y,z){return mesh(g,new T.IcosahedronGeometry(r,0),c,x,y,z);}
var ORO=0xffc83d, PLATA=0xdfe6ee, BRONCE=0xc47b3a;
function oro(){return new T.MeshStandardMaterial({color:ORO,roughness:.25,metalness:.7});}
function plata(){return new T.MeshStandardMaterial({color:PLATA,roughness:.3,metalness:.7});}
function bronce(){return new T.MeshStandardMaterial({color:BRONCE,roughness:.4,metalness:.6});}
function brillo(c){return new T.MeshStandardMaterial({color:c,roughness:.3,metalness:.4,emissive:c,emissiveIntensity:.5});}
function aguaMat(){return new T.MeshStandardMaterial({color:0x4db2ff,roughness:.15,transparent:true,opacity:.75});}
function banderaDe(c){return (c&&c.isla!=null)?c.isla:ORO;}
var L=[];
function reg(id,nom,ic,tier,capa,anim,b){L.push({id:id,nom:nom,ic:ic,tier:tier,capa:capa,anim:anim||null,build:b});}

/* ================= NIVEL ORO (la isla líder) ================= */
reg('desbloqueable_trofeo_oro','Trofeo de oro','🏆','oro','base','brillo',function(c){
  var g=G(),m=oro();
  cyl(g,.28,.34,.12,12,m,0,.06,0); cyl(g,.07,.09,.5,8,m,0,.4,0);
  cyl(g,.34,.12,.55,12,m,0,.95,0);
  tor(g,.18,.035,m,.36,1.0,0,0,0,0,Math.PI); tor(g,.18,.035,m,-.36,1.0,0,0,0,0,Math.PI);
  sph(g,.09,brillo(0xff006e),0,1.32,0); return g;});
reg('desbloqueable_copa_oro','Copa de oro','🥇','oro','base','brillo',function(c){
  var g=G(),m=oro();
  cyl(g,.3,.36,.1,12,m,0,.05,0); cyl(g,.06,.08,.7,8,m,0,.55,0);
  cyl(g,.45,.15,.4,12,m,0,1.0,0); tor(g,.45,.03,m,0,1.2,0,Math.PI/2);
  sph(g,.05,brillo(0xff006e),0,1.05,.42); sph(g,.05,brillo(0x3a86ff),0,1.05,-.42); return g;});
reg('desbloqueable_bandera_oro','Bandera de oro','🚩','oro','base','ondear',function(c){
  var g=G(),m=oro();
  cyl(g,.05,.06,3.4,8,0x8a6d2f,0,1.7,0); sph(g,.09,m,0,3.5,0);
  var f=box(g,1.5,.9,.04,banderaDe(c),.8,2.9,0);
  box(g,1.5,.18,.045,c.ropa2||0x8b0000,.8,2.62,0);
  g.userData.onda=f; return g;});
reg('desbloqueable_estandarte_oro','Estandarte de oro','🎏','oro','base','ondear',function(c){
  var g=G(),m=oro();
  cyl(g,.04,.05,2.6,8,0x8a6d2f,-.7,1.3,0); cyl(g,.04,.05,2.6,8,0x8a6d2f,.7,1.3,0);
  box(g,1.5,.07,.07,m,0,2.5,0);
  var b=box(g,1.3,1.6,.04,banderaDe(c),0,1.6,0);
  box(g,1.34,.08,.05,m,0,2.42,0); box(g,1.34,.08,.05,m,0,.82,0);
  cyl(g,.28,.28,.05,16,m,0,1.8,0,Math.PI/2);
  cono(g,.65,.5,4,m,0,.55,0,Math.PI);
  g.userData.onda=b; return g;});
reg('desbloqueable_corona_isla','Corona de la isla','👑','oro','base','brillo',function(c){
  var g=G(),m=oro();
  tor(g,.8,.08,m,0,.15,0,Math.PI/2);
  cyl(g,.7,.75,.3,12,0x8b0000,0,.3,0);
  var cols=[0xff006e,0x3a86ff,0x06d6a0,0xffbe0b,0x8338ec];
  for(var k=0;k<5;k++){var a=k/5*Math.PI*2;
    cono(g,.16,.55,5,m,Math.cos(a)*.8,.7,Math.sin(a)*.8);
    sph(g,.09,brillo(cols[k]),Math.cos(a+.63)*.8,.35,Math.sin(a+.63)*.8);}
  return g;});
reg('desbloqueable_fuente_dorada','Fuente dorada','⛲','oro','base','agua',function(c){
  var g=G(),m=oro();
  cyl(g,1.1,1.25,.5,16,0xd9c9a3,0,.25,0);
  var ag=cyl(g,1.0,1.0,.06,16,aguaMat(),0,.5,0); g.userData.agua=ag;
  tor(g,1.1,.06,m,0,.5,0,Math.PI/2);
  cyl(g,.18,.25,1.0,10,m,0,1.0,0); cyl(g,.55,.3,.35,12,m,0,1.6,0);
  var t=sph(g,.3,aguaMat(),0,1.85,0); t.scale.set(1,.4,1); return g;});
reg('desbloqueable_arco_triunfo','Arco de triunfo','🏛️','oro','base',null,function(c){
  var g=G(),m=oro(),piedra=0xe8dcc0;
  box(g,.7,3.2,.7,piedra,-1.6,1.6,0); box(g,.7,3.2,.7,piedra,1.6,1.6,0);
  box(g,4.2,.7,.9,piedra,0,3.4,0);
  tor(g,1.1,.25,piedra,0,3.75,0,0,0,0,Math.PI);
  box(g,4.2,.12,.95,m,0,3.05,0); box(g,.4,.5,.95,m,0,3.4,0);
  cyl(g,.03,.03,.6,6,0x8a6d2f,0,4.4,0); box(g,.5,.3,.02,banderaDe(c),.28,4.5,0);
  return g;});
reg('desbloqueable_alfombra_roja','Alfombra roja','🔴','oro','suelo',null,function(c){
  var g=G(),m=oro();
  box(g,3.2,.06,1.6,0xb3122f,0,.03,0);
  box(g,3.2,.07,.12,m,0,.035,.74); box(g,3.2,.07,.12,m,0,.035,-.74);
  box(g,.12,.07,1.6,m,-1.54,.035,0); box(g,.12,.07,1.6,m,1.54,.035,0); return g;});
reg('desbloqueable_estrella_dorada','Estrella dorada','⭐','oro','base','girar',function(c){
  var g=G(),m=brillo(ORO);
  cyl(g,.06,.08,3.0,8,0x8a6d2f,0,1.5,0);
  var e=G(); e.position.set(0,3.3,0); g.add(e);
  sph(e,.28,m,0,0,0);
  for(var k=0;k<5;k++){var a=k/5*Math.PI*2-Math.PI/2;
    cono(e,.16,.6,4,m,Math.cos(a)*.45,Math.sin(a)*.45,0,0,0,a-Math.PI/2);}
  g.userData.gira=e; return g;});

/* ================= NIVEL PLATA (2º lugar) ================= */
reg('desbloqueable_trofeo_plata','Trofeo de plata','🏆','plata','base','brillo',function(c){
  var g=G(),m=plata();
  cyl(g,.24,.3,.1,12,m,0,.05,0); cyl(g,.06,.08,.4,8,m,0,.32,0);
  cyl(g,.3,.1,.45,12,m,0,.75,0);
  tor(g,.15,.03,m,.32,.8,0,0,0,0,Math.PI);
  sph(g,.07,brillo(0x3a86ff),0,1.05,0); return g;});
reg('desbloqueable_copa_plata','Copa de plata','🥈','plata','base','brillo',function(c){
  var g=G(),m=plata();
  cyl(g,.26,.32,.09,12,m,0,.045,0); cyl(g,.05,.07,.5,8,m,0,.4,0);
  cyl(g,.42,.18,.32,12,m,0,.78,0); tor(g,.42,.025,m,0,.95,0,Math.PI/2); return g;});
reg('desbloqueable_bandera_plata','Bandera de plata','🏳️','plata','base','ondear',function(c){
  var g=G(),m=plata();
  cyl(g,.045,.055,3.0,8,0x6b7280,0,1.5,0); sph(g,.08,m,0,3.1,0);
  var f=box(g,1.35,.8,.04,0xe8ecf2,.72,2.6,0);
  box(g,1.35,.16,.045,banderaDe(c),.72,2.35,0);
  g.userData.onda=f; return g;});
reg('desbloqueable_estandarte_plata','Estandarte de plata','🎏','plata','base','ondear',function(c){
  var g=G(),m=plata();
  cyl(g,.035,.045,2.3,8,0x6b7280,-.6,1.15,0); cyl(g,.035,.045,2.3,8,0x6b7280,.6,1.15,0);
  box(g,1.3,.06,.06,m,0,2.25,0);
  var b=box(g,1.15,1.4,.04,0xe8ecf2,0,1.45,0);
  box(g,1.19,.07,.05,m,0,2.18,0);
  cono(g,.57,.45,4,m,0,.5,0,Math.PI);
  g.userData.onda=b; return g;});
reg('desbloqueable_cofre_plata','Cofre de plata','🧰','plata','base',null,function(c){
  var g=G(),m=plata();
  box(g,1.0,.6,.7,0x8a8f98,0,.3,0);
  cyl(g,.35,.35,1.0,12,m,0,.6,0,0,0,Math.PI/2);
  box(g,1.02,.08,.72,0x666666,0,.3,.25); box(g,1.02,.08,.72,0x666666,0,.3,-.25);
  box(g,.15,.2,.05,oro(),0,.45,.36); return g;});
reg('desbloqueable_medalla_gigante','Medalla gigante','🎖️','plata','base','girar',function(c){
  var g=G(),m=plata();
  box(g,.5,1.0,.4,0x8a6d2f,0,.5,0);
  var d=cyl(g,.7,.7,.12,20,m,0,1.6,0,Math.PI/2);
  sph(g,.12,brillo(0xffc83d),0,1.6,.1);
  box(g,.25,.9,.05,0xc1121f,-.25,2.2,0,0,0,.4); box(g,.25,.9,.05,0xc1121f,.25,2.2,0,0,0,-.4);
  g.userData.gira=d; return g;});
reg('desbloqueable_planta_plateada','Planta plateada','🪴','plata','base',null,function(c){
  var g=G();
  cyl(g,.4,.3,.5,10,0xb0b8c0,0,.25,0);
  ico(g,.5,0x9fb8a8,0,1.1,0); ico(g,.35,0x8aa898,.45,1.35,0); ico(g,.35,0x8aa898,-.45,1.35,0);
  return g;});
reg('desbloqueable_medalla_plata','Medalla de plata','🥈','plata','base',null,function(c){
  var g=G(),m=plata();
  cyl(g,.05,.05,1.8,8,0x8a6d2f,0,.9,0);
  cyl(g,.45,.45,.1,16,m,0,2.1,0,Math.PI/2);
  sph(g,.08,brillo(0x3a86ff),0,2.1,.08);
  box(g,.2,.6,.04,0x3a86ff,0,2.6,0); return g;});

/* ================= NIVEL BRONCE (3er lugar) ================= */
reg('desbloqueable_trofeo_bronce','Trofeo de bronce','🏆','bronce','base',null,function(c){
  var g=G(),m=bronce();
  cyl(g,.2,.26,.09,12,m,0,.045,0); cyl(g,.05,.07,.35,8,m,0,.28,0);
  cyl(g,.26,.09,.4,12,m,0,.62,0); return g;});
reg('desbloqueable_copa_bronce','Copa de bronce','🥉','bronce','base',null,function(c){
  var g=G(),m=bronce();
  cyl(g,.22,.28,.08,12,m,0,.04,0); cyl(g,.045,.06,.4,8,m,0,.32,0);
  cyl(g,.36,.15,.28,12,m,0,.62,0); return g;});
reg('desbloqueable_bandera_bronce','Bandera de bronce','🏳️','bronce','base','ondear',function(c){
  var g=G(),m=bronce();
  cyl(g,.04,.05,2.6,8,0x6b4a2f,0,1.3,0); sph(g,.07,m,0,2.7,0);
  var f=box(g,1.2,.7,.04,0xc47b3a,.65,2.3,0);
  box(g,1.2,.14,.045,0x5a3a20,.65,2.08,0);
  g.userData.onda=f; return g;});
reg('desbloqueable_cofre_bronce','Cofre de bronce','🧰','bronce','base',null,function(c){
  var g=G();
  box(g,.9,.5,.6,0x8a5a2b,0,.25,0); box(g,.9,.12,.6,0x8a5a2b,0,.55,0);
  box(g,.92,.07,.62,bronce(),0,.25,.2); box(g,.92,.07,.62,bronce(),0,.25,-.2);
  box(g,.13,.16,.05,bronce(),0,.4,.31); return g;});
reg('desbloqueable_planta_bronce','Planta de bronce','🪴','bronce','base',null,function(c){
  var g=G();
  cyl(g,.34,.26,.42,10,0x8a5a2b,0,.21,0);
  ico(g,.42,bronce(),0,.95,0); ico(g,.3,bronce(),.38,1.15,0); ico(g,.3,bronce(),-.38,1.15,0);
  return g;});
reg('desbloqueable_medalla_bronce','Medalla de bronce','🥉','bronce','base',null,function(c){
  var g=G(),m=bronce();
  cyl(g,.045,.045,1.5,8,0x6b4a2f,0,.75,0);
  cyl(g,.38,.38,.09,16,m,0,1.75,0,Math.PI/2);
  sph(g,.07,brillo(0xffc83d),0,1.75,.07);
  box(g,.18,.5,.04,0x8a5a2b,0,2.15,0); return g;});

/* ================= POR UMBRAL / ESPECIALES (se suman a cualquier nivel) ================= */
reg('desbloqueable_letrero_lider','Letrero #1 del mes','1️⃣','umbral','aire','flotar',function(c){
  var g=G(),m=oro();
  box(g,2.6,1.4,.12,0x2b2118,0,0,0);
  box(g,2.7,.1,.14,m,0,.72,0); box(g,2.7,.1,.14,m,0,-.72,0);
  box(g,.1,1.5,.14,m,-1.32,0,0); box(g,.1,1.5,.14,m,1.32,0,0);
  box(g,.28,1.0,.06,m,-.45,0,.08);
  box(g,.22,.8,.06,m,-.75,.28,.08,0,0,.6);
  box(g,.28,1.0,.06,m,.45,0,.08); box(g,.9,.12,.06,m,.1,-.5,.08);
  cono(g,.14,.3,4,m,0,.95,.08); return g;});
reg('desbloqueable_globo_dorado','Globo dorado','🎈','umbral','aire','flotar',function(c){
  var g=G(),m=oro();
  var b=sph(g,.7,brillo(0xffd166),0,0,0,12,10); b.scale.set(1,1.25,1);
  cono(g,.12,.25,6,m,0,-.95,0,Math.PI);
  cyl(g,.015,.015,1.2,4,0xdddddd,0,-1.6,0); return g;});
reg('desbloqueable_globo_plata','Globo de plata','🎈','umbral','aire','flotar',function(c){
  var g=G(),m=plata();
  var b=sph(g,.6,brillo(0xe8ecf2),0,0,0,12,10); b.scale.set(1,1.25,1);
  cono(g,.1,.22,6,m,0,-.85,0,Math.PI);
  cyl(g,.015,.015,1.1,4,0xdddddd,0,-1.45,0); return g;});
reg('desbloqueable_cofre_tesoro','Cofre del tesoro','💰','umbral','base','brillo',function(c){
  var g=G(),m=oro();
  box(g,1.1,.55,.75,0x7a4a21,0,.28,0);
  var tapa=box(g,1.1,.5,.12,0x7a4a21,0,.85,-.35); tapa.rotation.x=-.9;
  for(var k=0;k<8;k++){var a=k/8*Math.PI*2;
    cyl(g,.09,.09,.04,8,m,Math.cos(a)*.35,.62+((k%3)*.05),Math.sin(a)*.22,0);}
  sph(g,.3,brillo(ORO),0,.75,0).scale.set(1,.4,1); return g;});
reg('desbloqueable_faro_dorado','Faro dorado','🗼','umbral','base','girar',function(c){
  var g=G(),m=oro();
  cyl(g,.8,.9,.3,12,0x8a6d2f,0,.15,0);
  cyl(g,.5,.6,1.0,12,0xffffff,0,.8,0); cyl(g,.42,.5,1.0,12,m,0,1.8,0); cyl(g,.35,.42,1.0,12,0xffffff,0,2.8,0);
  cyl(g,.3,.3,.5,8,0x333333,0,3.5,0); sph(g,.22,brillo(0xfff2a0),0,3.5,0);
  cono(g,.4,.4,8,0xc1121f,0,3.95,0);
  var haz=cono(g,1.2,3.0,12,new T.MeshStandardMaterial({color:0xfff2a0,transparent:true,opacity:.3}),2.0,3.5,0,0,0,-Math.PI/2);
  g.userData.gira=haz; return g;});
reg('desbloqueable_arbol_dorado','Árbol dorado','🌳','umbral','base','brillo',function(c){
  var g=G(),m=oro();
  cyl(g,.18,.28,1.2,8,0x7a4a21,0,.6,0);
  sph(g,.8,m,0,1.9,0); sph(g,.6,m,-.5,1.5,0); sph(g,.6,m,.5,1.5,0);
  var cols=[0xff006e,0xff006e,0x3a86ff,0xff006e,0x06d6a0];
  [[-.4,2.2,.5],[.5,2.1,.4],[0,2.5,.6],[-.6,1.7,-.3],[.6,1.6,-.4]].forEach(function(p,i){
    sph(g,.08,brillo(cols[i]),p[0],p[1],p[2]);});
  cono(g,.12,.3,4,brillo(ORO),0,2.9,0); return g;});
reg('desbloqueable_planta_dorada','Planta dorada','🌿','umbral','base','brillo',function(c){
  var g=G(),m=oro();
  cyl(g,.45,.35,.55,10,m,0,.28,0);
  ico(g,.5,brillo(ORO),0,1.1,0); ico(g,.35,m,.45,1.35,0); ico(g,.35,m,-.45,1.35,0);
  return g;});
reg('desbloqueable_podium','Podio de ganadores','🥇','umbral','suelo',null,function(c){
  var g=G();
  box(g,1.2,1.5,.9,0xffd166,0,.75,0);
  box(g,1.0,1.0,.9,0xdfe6ee,-1.15,.5,0);
  box(g,1.0,.7,.9,0xc47b3a,1.15,.35,0);
  sph(g,.14,brillo(0xffc83d),0,1.65,0); return g;});
reg('desbloqueable_escudo_campeon','Escudo de campeón','🛡️','umbral','base','brillo',function(c){
  var g=G(),m=oro();
  box(g,.4,1.2,.3,0x8a6d2f,0,.6,0);
  box(g,1.1,.9,.12,m,0,1.9,0);
  cono(g,.55,.9,4,m,0,1.0,0,Math.PI);
  tor(g,.5,.04,bronce(),0,1.9,.08);
  sph(g,.12,brillo(0xc1121f),0,1.9,.1); return g;});
reg('desbloqueable_corona_laurel','Corona de laurel','🌿','umbral','base',null,function(c){
  var g=G();
  cyl(g,.05,.05,1.0,6,0x8a6d2f,0,.5,0); cyl(g,.3,.35,.1,12,0x8a6d2f,0,.05,0);
  tor(g,.7,.09,0x3a8a3a,0,1.2,0);
  for(var k=0;k<8;k++){var a=k/8*Math.PI*2;
    cono(g,.09,.3,4,0x4caf50,Math.cos(a)*.7,1.2+Math.sin(a)*.7,0,0,0,a);}
  return g;});
reg('desbloqueable_llama_victoria','Llama de la victoria','🔥','umbral','base','brillo',function(c){
  var g=G();
  [[-.3,0,-.25],[.3,0,-.25],[0,0,.35]].forEach(function(p){
    cyl(g,.05,.05,1.0,6,0x444444,p[0],.5,p[2],p[2]?0.25:0,0,p[0]?-.25:0);});
  cyl(g,.5,.25,.35,12,0x666666,0,1.15,0);
  cono(g,.28,.8,8,brillo(0xff7b00),0,1.7,0);
  cono(g,.15,.5,8,brillo(0xffd166),0,1.6,0); return g;});
reg('desbloqueable_campana_victoria','Campana de la victoria','🔔','umbral','base','brillo',function(c){
  var g=G(),m=oro();
  box(g,.12,2.2,.12,0x8a6d2f,-.6,1.1,0); box(g,.12,2.2,.12,0x8a6d2f,.6,1.1,0);
  box(g,1.5,.12,.12,0x8a6d2f,0,2.2,0);
  var b=sph(g,.55,m,0,1.7,0,12,8); b.scale.set(1,.8,1);
  cyl(g,.6,.65,.25,12,m,0,1.35,0);
  sph(g,.12,0x8a6d2f,0,1.15,0); cyl(g,.02,.02,.5,4,0xdddddd,.6,1.9,0); return g;});
reg('desbloqueable_banderin_cadena','Cadena de banderines','🎏','umbral','aire','ondear',function(c){
  var g=G();
  cyl(g,.02,.02,7.0,4,0xdddddd,0,0,0,0,0,Math.PI/2);
  var cols=[banderaDe(c),ORO,0xc1121f,0x3a86ff,banderaDe(c),ORO,0x06d6a0];
  for(var k=0;k<7;k++){cono(g,.22,.45,4,cols[k],-3+k*1,-.35,0,Math.PI);}
  g.userData.onda=g; return g;});
reg('desbloqueable_confeti','Cañón de confeti','🎉','umbral','aire','caer',function(c){
  var g=G(),cols=[0xff006e,0xffbe0b,0x3a86ff,0x06d6a0,0x8338ec,ORO],pz=[];
  for(var k=0;k<24;k++){
    var x=Math.sin(k*2.399)*.9, y=Math.abs(Math.cos(k*1.7))*1.6+.2, z=Math.cos(k*2.399)*.9;
    var p=box(g,.12,.02,.18,cols[k%6],x,y,z,0,k*.7,0); pz.push({m:p,y0:y,ph:k*.9});}
  g.userData.piezas=pz; return g;});
reg('desbloqueable_alfombra_azul','Alfombra azul','🔵','plata','suelo',null,function(c){
  var g=G(),m=plata();
  box(g,3.2,.06,1.6,0x1d4e89,0,.03,0);
  box(g,3.2,.07,.12,m,0,.035,.74); box(g,3.2,.07,.12,m,0,.035,-.74);
  box(g,.12,.07,1.6,m,-1.54,.035,0); box(g,.12,.07,1.6,m,1.54,.035,0); return g;});

window.CATALOGO_DESBLOQUEABLES=L;
})();

/* ============ FUSIÓN CATÁLOGO AMPLIADO → CATALOGO_DESBLOQUEABLES ============
   2026-12-04 · Decisión 19 de Jonathan («sí» a fusionar el catálogo en Inter).
   Pieza 3 de 3 · Staging: ~/workspace/decisiones-1204-grandes/pieza3-catalogo/
   NADA empujado: este archivo es el entregable para el pusher/coordinador.

   QUÉ HACE: suma a los 38 desbloqueables de Inter los 1.760 objetos del
   catálogo ampliado que Inter NO tenía, sin duplicar nada:
     Inter antes (38) + catálogo (1.798) − solapamiento (38) = fusionado (1.798).
   El solapamiento son EXACTAMENTE los 38 desbloqueables: el catálogo trae su
   propia copia de desbloqueables-campana/objetos.js, byte-idéntica a la viva.

   CLAVE DE DEDUPLICACIÓN: `id` (cadena exacta). Verificado por ejecución:
   0 duplicados dentro del catálogo y 0 colisiones fuera del solapamiento
   (ningún otro id del catálogo empieza por `desbloqueable_`).

   ORDEN (intencionado, NO reordenar): los 38 originales PRIMERO (índices
   0–37), luego el catálogo en el orden de carga de catalogo2/*.js en
   index.html (anillos → zapatos) y, dentro de cada tipo, el orden del
   archivo. Los códigos de compra 'c:' (codCompras/leerCompras en
   index.html) codifican el ÍNDICE en CATALOGO_DESBLOQUEABLES: con los 38
   primero, todos los códigos ya repartidos siguen apuntando al mismo objeto.
   Los 1.760 nuevos quedan en los índices 38–1.797.

   CONVERSIÓN de cada objeto del catálogo {id, nom, cat, ancla, build} al
   formato desbloqueable {id, nom, ic, tier, capa, anim, build}:
   - build: SE REUTILIZA la función original (closure sobre los helpers de su
     archivo). Recibe la paleta {ropa, ropa2, pelo, piel, isla}: los builds
     del catálogo solo usan ropa/ropa2/pelo/piel, así que son compatibles.
   - ic: emoji por `cat` (tabla IC abajo; barba_* → 🧔; sin cat → 📦).
   - tier: 'bronce' para TODOS. El catálogo NO trae rareza ni precio
     (verificado); asignar oro/plata inventaría un valor. Es un neutro a la
     espera de la economía de precios (vista-personaje). sistema.js no lee
     tier, así que no cambia ningún comportamiento.
   - capa: 'base' para TODOS. Ningún objeto del catálogo flota ni es
     alfombra/suelo. sistema.js no lee capa.
   - anim: null para TODOS. Los builds del catálogo no registran
     userData.onda/gira/agua/piezas, así que registrarAnim no haría nada.
   - cat/ancla (y h/sup/ancho/fondo/silla/nota cuando existen) se CONSERVAN
     como campos extra, para que el Vestidor/tienda puedan filtrar por tipo.

   DEPENDENCIA DE ORDEN DE CARGA: este bloque cosecha los globales
   window.CATALOGO_* que registran catalogo2/*.js (defer, líneas 14–43 de
   index.html), que corren ANTES que desbloqueables/objetos.js (línea 44).
   Si un tipo no está cargado, se salta sin romper nada (su conteo queda en
   0 en window.__FUSION_CATALOGO) y el piso sigue con los 38. Los globales
   CATALOGO_* se DEJAN intactos: el Vestidor (SLOTS/CAT) los sigue usando.

   QUÉ NO CAMBIA (a propósito, sin inventar reglas):
   - sistema.js NO se toca: SETS/UMBRALES siguen listando solo los 38
     originales. Un objeto del catálogo comprado ('c:<id>', precio plano
     PRECIO_CAMP=80 que ya existe en index.html) queda registrado y
     codificado, pero NO aparece en ninguna isla hasta que se decida la
     regla de colocación (qué objetos, en qué slot, a qué escala: los
     builds del catálogo son a escala de persona/escritorio, no de isla).
     Esa regla es decisión pendiente de Jonathan, no de esta pieza.
   - Las compras 'c:' siguen siendo UNA por equipo (comprarObjeto bloquea
     con motivo 'equipo' si la isla ya lo tiene). */
(function(){
var CAT=window.CATALOGO_DESBLOQUEABLES||[];
if(!CAT.length)return;
var vistos={};
CAT.forEach(function(o){vistos[o.id]=1;});
var IC={anillo:'💍',arete:'💎',botella:'🍾',bufanda:'🧣',cinturon:'🔗',collar:'📿',
  computadora:'🖥️',diadema:'🎀',escritorio:'🗄️',falda:'👗',guante:'🧤',
  headset:'🎧',lentes:'👓',mochila:'🎒',mouse:'🖱️',pantalon:'👖',pelo:'💇',
  pulsera:'💠',reloj:'⌚',ropa:'👕',silla:'🪑',taza:'☕',teclado:'⌨️',
  telefono:'☎️',termo:'🧴',zapato:'👞'};
/* Mismo orden que los <script defer src="catalogo2/..."> de index.html. */
var TIPOS=['ANILLOS','ARETES','BOTELLAS','BUFANDAS','CAMISAS','CHALECOS',
  'CHAQUETAS','CINTURONES','COLLARES','COMPUTADORAS','DIADEMAS','ESCRITORIOS',
  'FALDAS','GUANTES','HEADSETS','LENTES','MOCHILAS','MOUSE','PANTALONES',
  'PEINADOS','PULSERAS','RELOJES','SILLAS','SUDADERAS','SUETERES','TAZAS',
  'TECLADOS','TELEFONOS','TERMOS','ZAPATOS'];
var base=CAT.length, agreg=0, porTipo={};
TIPOS.forEach(function(t){
  var arr=window['CATALOGO_'+t]||[], n=0;
  arr.forEach(function(o){
    if(!o||!o.id||typeof o.build!=='function'||vistos[o.id])return;
    vistos[o.id]=1;
    var ic=IC[o.cat]||'📦';
    if(o.cat==='pelo'&&/^barba/.test(o.id))ic='🧔';
    var e={id:o.id,nom:o.nom,ic:ic,tier:'bronce',capa:'base',anim:null,
      build:o.build,cat:o.cat,ancla:o.ancla};
    for(var k in o){if(!(k in e))e[k]=o[k];}
    CAT.push(e); n++;
  });
  porTipo[t]=n; agreg+=n;
});
try{window.__FUSION_CATALOGO={base:base,agregados:agreg,total:CAT.length,porTipo:porTipo};}catch(e){}
})();
