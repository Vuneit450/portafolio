/* Catálogo de SUDADERAS para personalizar asesores (piso 3D, Three.js procedural).
   Mismo patrón que catalogo/ropa.js: IIFE, helpers M/mesh/tex/hex/torso/mangas/
   hombros/cuello/frente, registro R('id','Nombre',fn) con cat:'ropa' y ancla
   'persona', expone window.CATALOGO_SUDADERAS. Geometría ORIGINAL (no se copia
   ningún asset ni código de juegos). Variedad inspirada en los armarios de
   Roblox / The Sims / Zepeto / Habbo: corte, capucha, cierre, bolsillos,
   mangas, estampados y detalles, cada prenda con geometría distinta de verdad
   (no solo cambio de color). Recolorea con la paleta c.ropa / c.ropa2.
   Fusión: en piso-3d/index.html, catDe() debe concatenar también
   window.CATALOGO_SUDADERAS; al ser cat:'ropa' entran directo al campo
   'prenda' del editor y a los códigos AV2-. No repite 'sudadera_capucha'
   (ya existe en ropa.js). */
(function(){
var T=THREE;
function M(col,o){var m=new T.MeshStandardMaterial({color:col,roughness:.8,flatShading:true});if(o)for(var k in o)m[k]=o[k];return m;}
function mesh(g,m,x,y,z){var o=new T.Mesh(g,m);o.position.set(x||0,y||0,z||0);return o;}
function tex(w,h,draw){var cv=document.createElement('canvas');cv.width=w;cv.height=h;var x=cv.getContext('2d');draw(x,w,h);var t=new T.CanvasTexture(cv);t.magFilter=T.NearestFilter;return t;}
function hex(c){return '#'+('000000'+c.toString(16)).slice(-6);}
// torso shell: y0..y1, slightly bigger than body cylinder
function torso(mat,y0,y1,rt,rb){y0=y0==null?.08:y0;y1=y1==null?1.12:y1;
  var h=y1-y0, rTop=rt||.45, rBot=rb||.585;
  return mesh(new T.CylinderGeometry(rTop,rBot,h,12),mat,0,(y0+y1)/2,0);}
function mangas(g,mat,len,r){len=len||.32;r=r||.15;
  [-1,1].forEach(function(s){var m=mesh(new T.CylinderGeometry(r,r*1.1,len,8),mat,s*.52,1.02-len/2+.04,0);m.userData.manga=true;g.add(m);});}
function hombros(g,mat){[-1,1].forEach(function(s){var m=mesh(new T.SphereGeometry(.17,8,6),mat,s*.48,1.04,0);m.userData.manga=true;g.add(m);});}
function cuello(g,mat,r,h){g.add(mesh(new T.CylinderGeometry(r||.3,r?r+.04:.36,h||.1,12),mat,0,1.14,0));}
// front panel (faces -z) at given height
function frente(mat,w,h,y,z){var m=mesh(new T.PlaneGeometry(w,h),mat,0,y,z);m.rotation.y=Math.PI;return m;}
function G(){return new T.Group();}
// --- helpers propios de sudaderas ---
function banda(g,mat,y,r,h){g.add(mesh(new T.CylinderGeometry(r||.6,r||.6,h||.1,12),mat,0,y,0));} // banda acanalada (dobladillo/cintura)
function aro(g,mat,r,tubo,x,y,z){var o=mesh(new T.TorusGeometry(r,tubo,6,12),mat,x,y,z);o.rotation.x=Math.PI/2;g.add(o);return o;} // anillo horizontal (capucha, puño, cordón cintura)
function bulto(g,mat,x,y,z,r,sy){var o=mesh(new T.SphereGeometry(r||.3,10,8),mat,x,y,z);o.scale.set(1,sy||.8,.7);g.add(o);return o;} // bulto trasero de capucha
function cordon(g,mat,x,y0,y1){var o=mesh(new T.CylinderGeometry(.015,.015,y0-y1,6),mat,x,(y0+y1)/2,-.52);g.add(o);g.add(mesh(new T.SphereGeometry(.03,6,5),mat,x,y1,-.52));} // cordón con cuenta en la punta
function canguro(g,mat,w,h,y){g.add(mesh(new T.BoxGeometry(w,h,.08),mat,0,y,-.55));} // bolsillo canguro frontal
function cremallera(g,mat,y0,y1,x){g.add(mesh(new T.BoxGeometry(.035,y1-y0,.025),mat,x||0,(y0+y1)/2,-.56));} // línea de cierre vertical
function manga1(g,mat,len,rT,rB,s){var m=mesh(new T.CylinderGeometry(rT,rB,len,8),mat,s*.52,1.02-len/2+.04,0);m.userData.manga=true;g.add(m);return m;} // una manga a medida
function punio(g,mat,s,y,r,tubo){aro(g,mat,r||.165,tubo||.03,s*.52,y,0);} // puño acanalado en la manga
function estrella(x,px,py,r,relleno){x.beginPath();for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;x[i?'lineTo':'moveTo'](px+rr*Math.cos(a),py+rr*Math.sin(a));}x.closePath();x.fillStyle=relleno;x.fill();}

var L=[];
function R(id,nom,fn){L.push({id:id,nom:nom,cat:'ropa',ancla:'persona',build:function(c){var g=G();fn(g,c,M(c.ropa),M(c.ropa2));return g;}});}

/* ============ CAPUCHA (10) ============ */
R('sudadera_capucha_canguro','Sudadera con capucha y bolsillo canguro',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);bulto(g,a,0,1.26,.3,.3);
  canguro(g,b,.52,.24,.42);cordon(g,b,-.08,1.1,.82);cordon(g,b,.08,1.1,.82);banda(g,b,.14,.6,.08);});
R('sudadera_capucha_forrada','Sudadera con capucha forrada',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);aro(g,b,.28,.09,0,1.2,.12);bulto(g,b,0,1.26,.3,.28);canguro(g,a,.5,.22,.42);});
R('sudadera_doble_capucha','Sudadera de doble capucha',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);aro(g,b,.3,.11,0,1.34,.1);bulto(g,a,0,1.3,.3,.3);canguro(g,b,.5,.22,.42);});
R('sudadera_capucha_puntiaguda','Sudadera con capucha puntiaguda',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);var p=mesh(new T.ConeGeometry(.16,.42,8),a,0,1.48,.14);p.rotation.x=-.35;g.add(p);canguro(g,b,.5,.22,.42);});
R('sudadera_capucha_orejas','Sudadera con orejas de gato',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);
  [-1,1].forEach(function(s){var o=mesh(new T.ConeGeometry(.09,.24,6),b,s*.2,1.42,.1);o.rotation.z=-s*.25;g.add(o);});
  canguro(g,b,.5,.22,.42);});
R('sudadera_capucha_cuernos','Sudadera con cuernitos',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);
  [-1,1].forEach(function(s){var o=mesh(new T.ConeGeometry(.06,.26,6),M(0xf5f0e6),s*.22,1.4,.06);o.rotation.z=-s*.55;g.add(o);});
  canguro(g,b,.5,.22,.42);});
R('sudadera_capucha_grande','Sudadera con capucha grande',function(g,c,a,b){g.add(torso(a,.06,1.14,.5,.62));mangas(g,a,.64,.18);
  aro(g,a,.42,.17,0,1.18,.12);bulto(g,a,0,1.28,.3,.38);canguro(g,b,.54,.24,.42);});
R('sudadera_capucha_capa','Sudadera con capa',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);bulto(g,a,0,1.26,.3,.3);
  g.add(mesh(new T.BoxGeometry(.95,1.05,.04),b,0,.55,.56));
  [-1,1].forEach(function(s){g.add(mesh(new T.SphereGeometry(.05,6,5),M(0xdddddd),s*.3,1.05,-.5));});});
R('sudadera_capucha_bufanda','Sudadera con bufanda',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);aro(g,b,.34,.07,0,1.1,.1);
  g.add(mesh(new T.BoxGeometry(.12,.45,.05),b,.14,.78,-.55));
  g.add(mesh(new T.BoxGeometry(.12,.3,.05),b,.26,.86,-.55));canguro(g,a,.5,.22,.42);});
R('sudadera_capucha_piel','Sudadera con capucha de borrega',function(g,c,a,b){var f=M(0xf5f0e6);g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);aro(g,f,.4,.06,0,1.18,.12);bulto(g,f,0,1.26,.3,.3);
  banda(g,f,.14,.61,.07);punio(g,f,-1,.44);punio(g,f,1,.44);canguro(g,a,.5,.22,.42);});

/* ============ CIERRE / BOTONES (5) ============ */
R('sudadera_cierre_completo','Sudadera con cierre completo',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);cremallera(g,M(0xcccccc),.15,1.12,0);
  g.add(mesh(new T.BoxGeometry(.04,.04,.04),M(0x888888),0,1.1,-.57));
  [-1,1].forEach(function(s){g.add(mesh(new T.BoxGeometry(.1,.2,.3),b,s*.56,.4,0));});});
R('sudadera_media_cremallera','Sudadera de media cremallera',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  cremallera(g,M(0xcccccc),.85,1.14,0);cuello(g,b,.3,.08);canguro(g,b,.5,.22,.42);});
R('sudadera_botones','Sudadera con botones',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);
  g.add(mesh(new T.BoxGeometry(.12,.8,.02),b,0,.7,-.56));
  [.95,.7,.45].forEach(function(y){g.add(mesh(new T.SphereGeometry(.035,8,6),M(0xeeeeee),0,y,-.58));});
  canguro(g,a,.5,.22,.42);});
R('sudadera_cierre_lateral','Sudadera con cierre lateral',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);
  var z=mesh(new T.BoxGeometry(.035,.8,.025),M(0xcccccc),.56,.65,0);z.rotation.y=Math.PI/2;g.add(z);
  canguro(g,b,.5,.22,.42);});
R('sudadera_cremallera_doble','Sudadera de doble cremallera',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);cremallera(g,M(0xcccccc),.15,1.12,0);
  g.add(mesh(new T.BoxGeometry(.2,.14,.04),b,.18,.88,-.53));cremallera(g,M(0xcccccc),.82,.94,.18);
  canguro(g,a,.5,.22,.42);});

/* ============ SIN CAPUCHA (4) ============ */
R('sudadera_cuello_redondo','Sudadera de cuello redondo',function(g,c,a,b){g.add(torso(a,.08,1.12,.45,.585));mangas(g,a,.6,.16);
  cuello(g,b,.3,.07);banda(g,b,.14,.6,.08);});
R('sudadera_cuello_alto','Sudadera de cuello alto',function(g,c,a,b){g.add(torso(a,.08,1.12,.45,.585));mangas(g,a,.6,.16);
  cuello(g,a,.3,.2);canguro(g,b,.5,.22,.42);});
R('sudadera_cuello_cruzado','Sudadera de cuello cruzado',function(g,c,a,b){g.add(torso(a,.08,1.12,.45,.585));mangas(g,a,.6,.16);
  [-1,1].forEach(function(s){var cr=mesh(new T.BoxGeometry(.3,.09,.06),b,s*.06,1.12,-.46);cr.rotation.z=s*.45;g.add(cr);});
  canguro(g,a,.5,.22,.42);});
R('sudadera_cuello_tortuga','Sudadera de cuello de tortuga',function(g,c,a,b){g.add(torso(a,.08,1.12,.45,.585));mangas(g,a,.6,.16);
  cuello(g,b,.34,.3);banda(g,b,.14,.6,.08);});

/* ============ CORTE (6) ============ */
R('sudadera_oversize','Sudadera oversize',function(g,c,a,b){g.add(torso(a,.04,1.14,.55,.68));mangas(g,a,.7,.19);
  hombros(g,a);aro(g,a,.38,.14,0,1.18,.12);canguro(g,b,.58,.26,.4);banda(g,b,.12,.68,.09);});
R('sudadera_corta','Sudadera corta',function(g,c,a,b){g.add(torso(a,.55,1.12,.45,.55));mangas(g,a,.5,.16);
  aro(g,a,.36,.13,0,1.18,.12);banda(g,b,.58,.56,.08);cordon(g,b,-.08,1.1,.85);cordon(g,b,.08,1.1,.85);});
R('sudadera_larga','Sudadera larga',function(g,c,a,b){g.add(torso(a,-.12,1.14,.47,.62));mangas(g,a,.66,.17);
  aro(g,a,.36,.13,0,1.18,.12);banda(g,b,-.06,.62,.08);canguro(g,b,.5,.22,.3);});
R('sudadera_ajustada','Sudadera ajustada',function(g,c,a,b){g.add(torso(a,.08,1.12,.4,.5));mangas(g,a,.5,.13);
  aro(g,a,.33,.12,0,1.18,.12);canguro(g,b,.44,.2,.42);banda(g,b,.14,.51,.07);});
R('sudadera_asimetrica','Sudadera asimétrica',function(g,c,a,b){g.add(torso(a,.08,1.12,.45,.585));mangas(g,a,.6,.16);
  aro(g,a,.36,.13,0,1.18,.12);
  var f=mesh(new T.BoxGeometry(.3,.55,.05),b,-.28,.32,-.5);f.rotation.z=.12;g.add(f);
  var hb=mesh(new T.CylinderGeometry(.6,.6,.09,12),b,0,.16,0);hb.rotation.z=.1;g.add(hb);});
R('sudadera_hombros_caidos','Sudadera de hombros caídos',function(g,c,a,b){g.add(torso(a,.08,1.12,.52,.6));mangas(g,a,.66,.17);
  [-1,1].forEach(function(s){var o=mesh(new T.SphereGeometry(.19,8,6),a,s*.55,.98,0);o.userData.manga=true;g.add(o);});
  aro(g,a,.36,.13,0,1.18,.12);canguro(g,b,.5,.22,.42);});

/* ============ MANGAS (8) ============ */
R('sudadera_manga_corta','Sudadera de manga corta',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));
  mangas(g,a,.28,.19);aro(g,a,.36,.13,0,1.18,.12);canguro(g,b,.5,.22,.42);});
R('sudadera_manga_tres_cuartos','Sudadera de manga tres cuartos',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));
  mangas(g,a,.45,.16);aro(g,a,.36,.13,0,1.18,.12);canguro(g,b,.5,.22,.42);});
R('sudadera_manga_raglan','Sudadera raglán',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));
  mangas(g,b,.62,.17);hombros(g,b);aro(g,a,.36,.13,0,1.18,.12);canguro(g,a,.5,.22,.42);});
R('sudadera_manga_acampanada','Sudadera de manga acampanada',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));
  manga1(g,a,.62,.14,.3,-1);manga1(g,a,.62,.14,.3,1);
  aro(g,a,.36,.13,0,1.18,.12);canguro(g,b,.5,.22,.42);});
R('sudadera_manga_abullonada','Sudadera de manga abullonada',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));
  manga1(g,a,.5,.15,.2,-1);manga1(g,a,.5,.15,.2,1);
  [-1,1].forEach(function(s){var o=mesh(new T.SphereGeometry(.2,8,6),a,s*.52,.82,0);o.userData.manga=true;g.add(o);});
  aro(g,a,.36,.13,0,1.18,.12);canguro(g,b,.5,.22,.42);});
R('sudadera_manga_rayas','Sudadera con rayas en las mangas',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);
  [-1,1].forEach(function(s){aro(g,b,.17,.02,s*.52,.9,0);aro(g,b,.17,.02,s*.52,.7,0);});
  canguro(g,b,.5,.22,.42);});
R('sudadera_manga_codos','Sudadera con coderas',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);
  [-1,1].forEach(function(s){g.add(mesh(new T.BoxGeometry(.14,.12,.04),b,s*.52,.72,-.17));});
  canguro(g,a,.5,.22,.42);});
R('sudadera_manga_puno','Sudadera con puños acanalados',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);punio(g,b,-1,.44);punio(g,b,1,.44);banda(g,b,.14,.6,.08);});

/* ============ BOLSILLOS (5) ============ */
R('sudadera_bolsillo_pecho','Sudadera con bolsillo en el pecho',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);
  g.add(mesh(new T.BoxGeometry(.2,.16,.05),b,.18,.88,-.53));
  g.add(mesh(new T.BoxGeometry(.2,.05,.05),a,.18,.97,-.53));canguro(g,a,.5,.22,.42);});
R('sudadera_bolsillos_laterales','Sudadera con bolsillos laterales',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);
  [-1,1].forEach(function(s){g.add(mesh(new T.BoxGeometry(.1,.22,.3),b,s*.56,.4,0));});});
R('sudadera_bolsillo_cremallera','Sudadera con bolsillo de cremallera',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);
  g.add(mesh(new T.BoxGeometry(.22,.16,.05),b,-.18,.88,-.53));cremallera(g,M(0xcccccc),.82,.94,-.18);
  canguro(g,a,.5,.22,.42);});
R('sudadera_bolsillo_canguro_grande','Sudadera con bolsillo canguro grande',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);canguro(g,b,.62,.3,.38);
  g.add(mesh(new T.BoxGeometry(.62,.05,.09),a,0,.52,-.55));});
R('sudadera_bolsillo_interior','Sudadera con bolsillo interior visible',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);
  g.add(mesh(new T.BoxGeometry(.46,.2,.06),b,0,.42,-.54));
  g.add(mesh(new T.BoxGeometry(.46,.07,.07),a,0,.51,-.54));});

/* ============ ESTAMPADOS (12) ============ */
R('sudadera_estampado_estrella','Sudadera con estrella',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);[0,64,128].forEach(function(px){estrella(x,px,32,15,hex(c.ropa2));});});
  g.add(torso(M(0xffffff,{map:t})));mangas(g,a,.6,.16);aro(g,a,.36,.13,0,1.18,.12);});
R('sudadera_tie_dye','Sudadera tie-dye',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);var cols=[hex(c.ropa2),'#ffffff'];[[32,32],[96,20],[96,44],[0,32],[128,32]].forEach(function(p,i){for(var r=16;r>0;r-=4){x.beginPath();x.arc(p[0],p[1],r,0,7);x.fillStyle=cols[(i+r)%2];x.globalAlpha=.7;x.fill();}});x.globalAlpha=1;});
  t.wrapS=t.wrapT=T.RepeatWrapping;var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.6,.16);aro(g,a,.36,.13,0,1.18,.12);});
R('sudadera_camuflaje','Sudadera de camuflaje',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);var cols=[hex(c.ropa2),'#3a4a2a','#6b7a4a'];for(var i=0;i<12;i++){x.fillStyle=cols[i%3];x.beginPath();x.ellipse((i*37)%w,(i*29)%h,12,7,i,0,7);x.fill();}});
  t.wrapS=t.wrapT=T.RepeatWrapping;var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.62,.17);aro(g,a,.36,.13,0,1.18,.12);});
R('sudadera_rayas_horizontales','Sudadera de rayas horizontales',function(g,c,a,b){
  var t=tex(64,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var j=0;j<h;j+=16)x.fillRect(0,j,w,7);});
  t.wrapS=t.wrapT=T.RepeatWrapping;var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.6,.16);cuello(g,b,.3,.06);});
R('sudadera_cuadros','Sudadera de cuadros',function(g,c,a,b){
  var t=tex(64,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var i=0;i<w;i+=16)for(var j=0;j<h;j+=16)if(((i+j)/16)%2===0)x.fillRect(i,j,8,8);});
  t.wrapS=t.wrapT=T.RepeatWrapping;var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.6,.16);aro(g,a,.36,.13,0,1.18,.12);});
R('sudadera_rombos_grandes','Sudadera de rombos grandes',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var i=0;i<w;i+=32){x.beginPath();x.moveTo(i+16,4);x.lineTo(i+30,32);x.lineTo(i+16,60);x.lineTo(i+2,32);x.fill();}});
  t.wrapS=T.RepeatWrapping;var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.28,.08);});
R('sudadera_numero_07','Sudadera con número 07',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='bold 36px sans-serif';x.textAlign='center';x.fillText('07',96,46);x.fillText('07',0,46);x.fillText('07',128,46);});
  g.add(torso(M(0xffffff,{map:t})));mangas(g,b,.6,.16);aro(g,a,.36,.13,0,1.18,.12);});
R('sudadera_flores','Sudadera de flores',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);var cols=[hex(c.ropa2),'#fff','#ffd23c','#ff8fb3'];for(var i=0;i<8;i++){var px=(i*47)%w,py=12+(i*17)%40;x.fillStyle=cols[i%4];for(var p=0;p<5;p++){x.beginPath();x.arc(px+6*Math.cos(p*1.26),py+6*Math.sin(p*1.26),5,0,7);x.fill();}x.fillStyle='#2a8a3a';x.fillRect(px+7,py+5,6,4);}});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.6,.16);cuello(g,M(c.ropa),.3,.08);});
R('sudadera_calaveras','Sudadera de calaveras',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);[32,96].forEach(function(px){x.fillStyle='#fff';x.beginPath();x.arc(px,28,11,0,7);x.fill();x.fillRect(px-7,34,14,8);x.fillStyle='#222';x.beginPath();x.arc(px-4,26,2.5,0,7);x.arc(px+4,26,2.5,0,7);x.fill();});});
  g.add(torso(M(0xffffff,{map:t})));mangas(g,a,.6,.16);aro(g,a,.36,.13,0,1.18,.12);});
R('sudadera_espacio','Sudadera espacial',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);var cols=['#fff','#ffd23c','#9fd8ff'];for(var i=0;i<22;i++){x.fillStyle=cols[i%3];x.beginPath();x.arc((i*53)%w,(i*31)%h,i%3+1,0,7);x.fill();}});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.6,.16);aro(g,a,.36,.13,0,1.18,.12);});
R('sudadera_arcoiris','Sudadera arcoíris',function(g,c,a,b){
  var t=tex(64,64,function(x,w,h){var cols=['#e63946','#f4a261','#ffd23c','#2a9d8f','#4361ee','#9b5de5'];cols.forEach(function(cl,i){x.fillStyle=cl;x.fillRect(0,i*11,w,11);});});
  t.wrapS=t.wrapT=T.RepeatWrapping;var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.6,.16);cuello(g,M(0xffffff),.3,.06);});
R('sudadera_gamer','Sudadera gamer',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);x.fillRect(82,22,28,16);x.fillStyle='#fff';x.fillRect(88,27,4,4);x.fillRect(100,27,4,4);x.fillStyle='#222';x.fillRect(86,28,5,5);});
  g.add(torso(M(0xffffff,{map:t})));mangas(g,a,.6,.16);aro(g,a,.36,.13,0,1.18,.12);});

/* ============ DETALLES (10) ============ */
R('sudadera_cordones_largos','Sudadera con cordones largos',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);cordon(g,b,-.08,1.1,.55);cordon(g,b,.08,1.1,.55);canguro(g,a,.5,.22,.42);});
R('sudadera_cordones_colores','Sudadera con cordones de color',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);
  [-1,1].forEach(function(s){var o=mesh(new T.CylinderGeometry(.018,.018,.3,6),b,s*.08,.95,-.52);g.add(o);g.add(mesh(new T.SphereGeometry(.035,6,5),M(0xffffff),s*.08,.8,-.52));});
  canguro(g,a,.5,.22,.42);});
R('sudadera_puno_grueso','Sudadera con puño grueso',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);banda(g,b,.15,.61,.14);punio(g,b,-1,.44,.17,.04);punio(g,b,1,.44,.17,.04);});
R('sudadera_cintura_cordon','Sudadera con cordón en la cintura',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);aro(g,b,.58,.02,0,.2,0);
  cordon(g,b,-.06,.2,-.05);cordon(g,b,.06,.2,-.05);});
R('sudadera_doble_capa','Sudadera de doble capa',function(g,c,a,b){g.add(torso(b,.06,1.1,.46,.59));g.add(torso(a,.3,1.12,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);cuello(g,b,.3,.06);});
R('sudadera_deportiva','Sudadera deportiva',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));
  [-1,1].forEach(function(s){g.add(mesh(new T.BoxGeometry(.08,.9,.5),b,s*.55,.6,0));});
  mangas(g,a,.62,.17);aro(g,a,.36,.13,0,1.18,.12);cremallera(g,M(0xcccccc),.15,1.12,0);
  g.add(mesh(new T.BoxGeometry(.5,.06,.02),M(0xeeeeee),0,.55,-.56));
  [-1,1].forEach(function(s){aro(g,b,.17,.02,s*.52,.9,0);});});
R('sudadera_parches','Sudadera con parches',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);
  g.add(mesh(new T.BoxGeometry(.12,.12,.02),b,.2,.92,-.56));
  g.add(mesh(new T.BoxGeometry(.1,.1,.02),M(0xffffff),-.2,.8,-.56));
  g.add(mesh(new T.BoxGeometry(.12,.1,.02),b,-.52,.8,-.17));canguro(g,a,.5,.22,.42);});
R('sudadera_vintage','Sudadera vintage',function(g,c,a,b){g.add(torso(a,.08,1.12,.45,.585));mangas(g,a,.58,.16);
  cuello(g,b,.3,.07);
  [-1,1].forEach(function(s){g.add(mesh(new T.BoxGeometry(.14,.12,.04),b,s*.52,.72,-.17));});
  g.add(mesh(new T.BoxGeometry(.2,.16,.05),b,-.18,.85,-.53));banda(g,b,.14,.6,.07);});
R('sudadera_trabajo','Sudadera de trabajo',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);
  g.add(mesh(new T.BoxGeometry(.2,.18,.05),b,.18,.88,-.53));
  g.add(mesh(new T.BoxGeometry(.02,.12,.02),M(0x222222),.24,.9,-.56));
  g.add(mesh(new T.BoxGeometry(.5,.06,.02),M(0xeeeeee),0,.55,-.56));canguro(g,b,.5,.22,.42);});
R('sudadera_reflectante','Sudadera reflectante',function(g,c,a,b){var r=M(0xe8e8e8,{roughness:.3});g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  aro(g,a,.36,.13,0,1.18,.12);
  g.add(mesh(new T.BoxGeometry(.5,.07,.02),r,0,.95,-.56));
  g.add(mesh(new T.BoxGeometry(.5,.07,.02),r,0,.55,-.56));
  [-1,1].forEach(function(s){aro(g,r,.17,.025,s*.52,.8,0);});});

window.CATALOGO_SUDADERAS=L;
})();
