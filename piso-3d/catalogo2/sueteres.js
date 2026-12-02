// Catálogo de SUÉTERES para personalizar asesores (piso 3D, Three.js procedural).
// Mismo patrón que piso-3d/catalogo/ropa.js: IIFE, helpers M/mesh/tex/torso/mangas,
// R('id','Nombre',fn) con build(c) que recibe la paleta (c.ropa, c.ropa2, c.piel).
// Registra window.CATALOGO_SUETERES con cat:'ropa' para que el editor lo lea
// como prendas (catDe('ropa')) al fusionar. Geometría ORIGINAL, low-poly.
// NOTA DE FUSIÓN: el código AV2- guarda el índice de prenda en UN carácter
// base36 (0-35); al sumar estos 50+ a las 22 prendas existentes el índice
// puede pasar de 35 y el código dejaría de leerse — la fusión debe ampliar
// el codec AV2- (o un campo 'sueter' propio) antes de integrar.
(function(){
var T=THREE;
function M(col,o){var m=new T.MeshStandardMaterial({color:col,roughness:.85,flatShading:true});if(o)for(var k in o)m[k]=o[k];return m;}
function mesh(g,m,x,y,z){var o=new T.Mesh(g,m);o.position.set(x||0,y||0,z||0);return o;}
function tex(w,h,draw){var cv=document.createElement('canvas');cv.width=w;cv.height=h;var x=cv.getContext('2d');draw(x,w,h);var t=new T.CanvasTexture(cv);t.magFilter=T.NearestFilter;return t;}
function hex(c){return '#'+('000000'+c.toString(16)).slice(-6);}
// torso shell: y0..y1, ligeramente mayor que el cilindro del cuerpo
function torso(mat,y0,y1,rt,rb){y0=y0==null?.08:y0;y1=y1==null?1.12:y1;
  var h=y1-y0, rTop=rt||.45, rBot=rb||.585;
  return mesh(new T.CylinderGeometry(rTop,rBot,h,12),mat,0,(y0+y1)/2,0);}
// casco parcial (cárdigan abierto): thetaStart/thetaLength en radianes
function casco(mat,y0,y1,rt,rb,ts,tl){var h=y1-y0;
  return mesh(new T.CylinderGeometry(rt||.45,rb||.585,h,12,1,false,ts,tl),mat,0,(y0+y1)/2,0);}
function mangas(g,mat,len,r){len=len||.32;r=r||.15;
  [-1,1].forEach(function(s){var m=mesh(new T.CylinderGeometry(r,r*1.1,len,8),mat,s*.52,1.02-len/2+.04,0);m.userData.manga=true;g.add(m);});}
function mangaCampana(g,mat,len){[-1,1].forEach(function(s){var m=mesh(new T.CylinderGeometry(.13,.36,len,8),mat,s*.52,1.02-len/2+.04,0);m.userData.manga=true;g.add(m);});}
function hombros(g,mat,r){r=r||.17;[-1,1].forEach(function(s){var m=mesh(new T.SphereGeometry(r,8,6),mat,s*.48,1.04,0);m.userData.manga=true;g.add(m);});}
function cuello(g,mat,r,h){g.add(mesh(new T.CylinderGeometry(r||.3,r?r+.04:.36,h||.1,12),mat,0,1.14,0));}
// panel frontal (mira a -z)
function frente(mat,w,h,y,z){var m=mesh(new T.PlaneGeometry(w,h),mat,0,y,z);m.rotation.y=Math.PI;return m;}
function banda(g,mat,y,r){g.add(mesh(new T.CylinderGeometry(r,r,.09,12),mat,0,y,0));} // banda acanalada (puño/bajo)
function aro(g,mat,x,y,z,r,tb){var o=mesh(new T.TorusGeometry(r,tb||.03,6,14),mat,x,y,z);o.rotation.x=Math.PI/2;g.add(o);return o;} // anillo horizontal
function boton(g,mat,x,y,z){g.add(mesh(new T.SphereGeometry(.035,6,4),mat,x,y,z));}
function bolsillo(g,mat,x,y,z,w,h){g.add(mesh(new T.BoxGeometry(w||.18,h||.2,.05),mat,x,y,z));}
function G(){return new T.Group();}
function corazon(x,px,py,s){x.beginPath();x.moveTo(px,py+s*.9);x.bezierCurveTo(px-s*1.1,py,px-s*.6,py-s*.9,px,py-s*.25);x.bezierCurveTo(px+s*.6,py-s*.9,px+s*1.1,py,px,py+s*.9);x.fill();}
function estrella(x,px,py,r){x.beginPath();for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;x[i?'lineTo':'moveTo'](px+rr*Math.cos(a),py+rr*Math.sin(a));}x.closePath();x.fill();}

var L=[];
function R(id,nom,fn){L.push({id:id,nom:nom,cat:'ropa',ancla:'persona',build:function(c){var g=G();fn(g,c,M(c.ropa),M(c.ropa2));return g;}});}

// ---------- CUELLOS ----------
R('sueter_cuello_alto','Suéter de cuello alto',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);cuello(g,a,.32,.28);banda(g,a,.14,.6);});
R('sueter_cuello_v','Suéter de cuello en V',function(g,c,a,b){g.add(torso(a));mangas(g,a,.6,.16);
  [-1,1].forEach(function(s){var v=mesh(new T.BoxGeometry(.07,.36,.02),b,s*.09,.97,-.5);v.rotation.z=-s*.45;g.add(v);});
  cuello(g,b,.3,.06);});
R('sueter_cuello_redondo','Suéter de cuello redondo',function(g,c,a,b){g.add(torso(a));mangas(g,a,.6,.16);
  aro(g,b,0,1.14,0,.3,.035);banda(g,b,.14,.6);});
R('sueter_cuello_caido','Suéter de cuello caído',function(g,c,a,b){g.add(torso(a));mangas(g,a,.6,.16);
  g.add(mesh(new T.CylinderGeometry(.34,.52,.22,12,1,true),M(c.ropa2,{side:T.DoubleSide}),0,1.18,0));});
R('sueter_cuello_corto','Suéter de cuello corto',function(g,c,a,b){g.add(torso(a));mangas(g,a,.6,.16);cuello(g,a,.3,.12);banda(g,b,.14,.6);});
R('sueter_cuello_polo','Suéter con cuello polo',function(g,c,a,b){g.add(torso(a));mangas(g,a,.5,.16);
  g.add(mesh(new T.CylinderGeometry(.3,.4,.14,12,1,true),M(c.ropa2,{side:T.DoubleSide}),0,1.15,0));
  g.add(frente(b,.1,.28,.98,-.5));boton(g,M(0xf5f5f5),0,1.06,-.52);boton(g,M(0xf5f5f5),0,.94,-.52);});
R('sueter_hombros_caidos','Suéter de hombros caídos',function(g,c,a,b){g.add(torso(a,0,.95,.5,.62));mangas(g,a,.2,.19);
  hombros(g,M(c.piel));aro(g,a,0,.98,0,.46,.05);});
R('sueter_capucha','Suéter con capucha',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  var cap=mesh(new T.TorusGeometry(.36,.13,6,12),a,0,1.18,.12);cap.rotation.x=Math.PI/2;g.add(cap);
  bolsillo(g,a,0,.42,-.56,.5,.22);
  [-1,1].forEach(function(s){g.add(mesh(new T.CylinderGeometry(.015,.015,.28,4),b,s*.08,.95,-.55));
    g.add(mesh(new T.SphereGeometry(.03,6,4),b,s*.08,.8,-.55));});});
R('sueter_henley','Suéter tipo henley',function(g,c,a,b){g.add(torso(a));mangas(g,a,.6,.16);
  g.add(frente(b,.12,.42,.95,-.5));boton(g,M(0xf5f5f5),0,1.08,-.53);boton(g,M(0xf5f5f5),0,.98,-.53);boton(g,M(0xf5f5f5),0,.88,-.53);
  cuello(g,a,.3,.08);});
R('sueter_cuello_chal','Suéter de cuello chal',function(g,c,a,b){g.add(torso(a));mangas(g,a,.6,.16);
  [-1,1].forEach(function(s){var p=mesh(new T.BoxGeometry(.18,.55,.03),b,-s*.08,.92,-.52);p.rotation.z=s*.35;g.add(p);});
  aro(g,b,0,1.13,0,.31,.04);});

// ---------- CORTES ----------
R('sueter_oversize','Suéter oversize',function(g,c,a,b){g.add(torso(a,.06,1.1,.58,.72));mangas(g,a,.6,.2);
  hombros(g,a,.24);cuello(g,a,.34,.1);banda(g,a,.12,.74);});
R('sueter_corto','Suéter corto',function(g,c,a,b){g.add(torso(a,.45,1.12,.45,.55));mangas(g,a,.5,.16);
  banda(g,b,.5,.57);cuello(g,a,.3,.07);});
R('sueter_largo','Suéter largo tipo túnica',function(g,c,a,b){g.add(torso(a,-.35,1.12,.46,.6));mangas(g,a,.62,.16);
  banda(g,b,-.3,.62);cuello(g,a,.3,.08);});
R('sueter_entallado','Suéter entallado',function(g,c,a,b){g.add(torso(a,.08,1.12,.4,.5));mangas(g,a,.6,.15);
  aro(g,b,0,.5,0,.52,.04);cuello(g,a,.28,.07);});
R('sueter_acampanado','Suéter acampanado',function(g,c,a,b){g.add(torso(a,.08,1.12,.42,.78));mangas(g,a,.3,.17);
  banda(g,a,.14,.8);cuello(g,a,.3,.07);});
R('sueter_asimetrico','Suéter asimétrico',function(g,c,a,b){g.add(torso(a));
  [-1,1].forEach(function(s){var len=s<0?.6:.35;var m=mesh(new T.CylinderGeometry(.15,.165,len,8),a,s*.52,1.02-len/2+.04,0);m.userData.manga=true;g.add(m);});
  var hb=mesh(new T.BoxGeometry(.9,.08,.04),b,0,.3,-.56);hb.rotation.z=.25;g.add(hb);cuello(g,a,.3,.07);});
R('sueter_cinturon','Suéter con cinturón',function(g,c,a,b){g.add(torso(a));mangas(g,a,.6,.16);
  aro(g,b,0,.5,0,.6,.045);g.add(mesh(new T.BoxGeometry(.12,.08,.03),M(0xd8b13a),0,.5,-.6));cuello(g,a,.3,.07);});
R('sueter_abierto','Cárdigan abierto',function(g,c,a,b){g.add(torso(b));
  g.add(casco(a,.08,1.12,.46,.59,Math.PI+.85,2*Math.PI-1.7));
  mangas(g,a,.6,.16);aro(g,a,0,1.14,0,.3,.04);});
R('sueter_chaleco','Chaleco de punto',function(g,c,a,b){g.add(torso(a));mangas(g,b,.5,.14);
  [-1,1].forEach(function(s){var v=mesh(new T.BoxGeometry(.07,.36,.02),b,s*.09,.97,-.5);v.rotation.z=-s*.45;g.add(v);});
  cuello(g,b,.3,.07);});
R('sueter_poncho','Poncho de punto',function(g,c,a,b){
  g.add(mesh(new T.CylinderGeometry(.5,.95,.85,12,1,true),M(c.ropa,{side:T.DoubleSide}),0,.55,0));
  aro(g,a,0,1.0,0,.3,.05);
  for(var i=0;i<10;i++){var an=i/10*Math.PI*2;var f=mesh(new T.BoxGeometry(.09,.18,.04),b,Math.cos(an)*.92,.18,Math.sin(an)*.92);f.rotation.y=-an;g.add(f);}});

// ---------- PUNTOS Y ESTAMPADOS ----------
R('sueter_trenzado','Suéter trenzado',function(g,c,a,b){
  var t=tex(64,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.strokeStyle=hex(c.ropa2);x.globalAlpha=.85;x.lineWidth=3;
    for(var cx=8;cx<w;cx+=16){x.beginPath();x.moveTo(cx,0);for(var y=0;y<=h;y+=8){x.lineTo(cx+(y/8%2?4:-4),y);}x.stroke();}
    x.globalAlpha=.35;x.strokeStyle='#fff';for(var cx2=12;cx2<w;cx2+=16){x.beginPath();x.moveTo(cx2,0);x.lineTo(cx2,h);x.stroke();}});
  t.wrapS=T.RepeatWrapping;t.repeat.set(2,1);var m=M(0xffffff,{map:t});
  g.add(torso(m));mangas(g,m,.62,.16);cuello(g,a,.32,.14);});
R('sueter_rayas','Suéter de rayas',function(g,c,a,b){
  var t=tex(64,32,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var j=0;j<h;j+=12)x.fillRect(0,j,w,5);});
  t.wrapS=t.wrapT=T.RepeatWrapping;var m=M(0xffffff,{map:t});
  g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.3,.07);});
R('sueter_rayas_verticales','Suéter de rayas verticales',function(g,c,a,b){
  var t=tex(64,32,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var i=0;i<w;i+=12)x.fillRect(i,0,5,h);});
  t.wrapS=T.RepeatWrapping;t.repeat.set(2,1);var m=M(0xffffff,{map:t});
  g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.3,.07);});
R('sueter_fair_isle','Suéter fair isle',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);
    x.beginPath();for(var px=0;px<=w;px+=8){x[px?'lineTo':'moveTo'](px,8+(px/8%2?8:0));}for(var qx=w;qx>=0;qx-=8){x.lineTo(qx,24+(qx/8%2?0:8));}x.closePath();x.fill();
    for(var dx=8;dx<w;dx+=16){x.beginPath();x.arc(dx,40,4,0,7);x.fill();x.beginPath();x.moveTo(dx,48);x.lineTo(dx+5,58);x.lineTo(dx-5,58);x.fill();}});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.62,.16);cuello(g,a,.32,.12);});
R('sueter_argyle','Suéter argyle',function(g,c,a,b){
  var t=tex(64,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.globalAlpha=.7;x.strokeStyle=hex(c.ropa2);x.lineWidth=2;
    for(var i=-h;i<w+h;i+=16){x.beginPath();x.moveTo(i,0);x.lineTo(i+h,h);x.stroke();x.beginPath();x.moveTo(i+h,0);x.lineTo(i,h);x.stroke();}
    x.globalAlpha=1;x.fillStyle='#fff';for(var dx=16;dx<w;dx+=32)for(var dy=16;dy<h;dy+=32){x.beginPath();x.arc(dx,dy,2.5,0,7);x.fill();}});
  t.wrapS=t.wrapT=T.RepeatWrapping;var m=M(0xffffff,{map:t});
  g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.3,.07);});
R('sueter_acanalado','Suéter acanalado',function(g,c,a,b){
  var t=tex(64,32,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);x.globalAlpha=.5;for(var i=0;i<w;i+=4)x.fillRect(i,0,2,h);});
  t.wrapS=T.RepeatWrapping;t.repeat.set(2,1);var m=M(0xffffff,{map:t});
  g.add(torso(m));mangas(g,m,.62,.16);aro(g,b,0,1.14,0,.3,.03);banda(g,b,.14,.6);});
R('sueter_waffle','Suéter punto waffle',function(g,c,a,b){
  var t=tex(64,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.strokeStyle=hex(c.ropa2);x.globalAlpha=.6;x.lineWidth=2;
    for(var i=0;i<=w;i+=8){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke();x.beginPath();x.moveTo(0,i);x.lineTo(w,i);x.stroke();}});
  t.wrapS=t.wrapT=T.RepeatWrapping;var m=M(0xffffff,{map:t});
  g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.3,.07);});
R('sueter_pata_gallo','Suéter pata de gallo',function(g,c,a,b){
  var t=tex(64,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);
    for(var i=0;i<4;i++)for(var j=0;j<4;j++){var px=i*16+4,py=j*16+4;
      x.fillRect(px,py,8,8);x.fillRect(px+8,py+8,4,4);x.fillRect(px+4,py-2,4,4);}});
  t.wrapS=t.wrapT=T.RepeatWrapping;var m=M(0xffffff,{map:t});
  g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.3,.07);});
R('sueter_lunares','Suéter de lunares',function(g,c,a,b){
  var t=tex(64,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);
    for(var i=0;i<4;i++)for(var j=0;j<4;j++){x.beginPath();x.arc(i*16+8+(j%2?8:0),j*16+8,4,0,7);x.fill();}});
  t.wrapS=t.wrapT=T.RepeatWrapping;var m=M(0xffffff,{map:t});
  g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.3,.07);});
R('sueter_cuadros','Suéter de cuadros escoceses',function(g,c,a,b){
  var t=tex(64,32,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.globalAlpha=.55;x.fillStyle=hex(c.ropa2);for(var i=0;i<w;i+=10)x.fillRect(i,0,4,h);for(var j=0;j<h;j+=10)x.fillRect(0,j,w,4);});
  t.wrapS=t.wrapT=T.RepeatWrapping;var m=M(0xffffff,{map:t});
  g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.32,.2);});
R('sueter_chevron','Suéter chevron',function(g,c,a,b){
  var t=tex(64,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.strokeStyle=hex(c.ropa2);x.lineWidth=3;
    for(var y=6;y<h;y+=14){x.beginPath();for(var px=0;px<=w;px+=8){x[px?'lineTo':'moveTo'](px,y+(px/8%2?5:-5));}x.stroke();}});
  t.wrapS=t.wrapT=T.RepeatWrapping;var m=M(0xffffff,{map:t});
  g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.3,.07);});
R('sueter_corazones','Suéter de corazones',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);
    for(var i=0;i<4;i++)for(var j=0;j<2;j++){corazon(x,i*32+16+(j%2?16:0),j*32+16,7);}});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.3,.07);});
R('sueter_estrellas','Suéter de estrellas',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle='#ffd23c';
    for(var i=0;i<4;i++)for(var j=0;j<2;j++){estrella(x,i*32+16+(j%2?16:0),j*32+16,8);}});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.3,.07);});
R('sueter_leopardo','Suéter de leopardo',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);
    var pts=[[14,14],[40,10],[70,18],[100,12],[24,40],[58,36],[92,44],[36,56],[76,58],[112,52]];
    pts.forEach(function(p){x.fillStyle=hex(c.ropa2);x.beginPath();x.ellipse(p[0],p[1],8,5,.4,0,7);x.fill();
      x.fillStyle='#2a2a2a';x.beginPath();x.ellipse(p[0],p[1],4,2.5,.4,0,7);x.fill();});});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.3,.07);});
R('sueter_camuflaje','Suéter de camuflaje',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);
    var blobs=[[20,16,18,9],[60,10,14,8],[100,20,20,10],[34,44,18,9],[78,42,16,8],[112,50,14,8]];
    blobs.forEach(function(p,i){x.fillStyle=i%2?hex(c.ropa2):'#5a6b4a';x.beginPath();x.ellipse(p[0],p[1],p[2],p[3],.3,0,7);x.fill();});});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.3,.07);});
R('sueter_degradado','Suéter degradado',function(g,c,a,b){
  var t=tex(64,64,function(x,w,h){var gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,hex(c.ropa));gr.addColorStop(1,hex(c.ropa2));x.fillStyle=gr;x.fillRect(0,0,w,h);});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.3,.07);});
R('sueter_bicolor','Suéter bicolor',function(g,c,a,b){g.add(torso(a,.6,1.12,.45,.52));g.add(torso(b,.08,.6,.52,.59));
  mangas(g,a,.6,.16);cuello(g,b,.3,.07);});
R('sueter_nordico','Suéter de banda nórdica',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle='#f5f0e6';x.fillRect(0,22,w,20);
    x.fillStyle=hex(c.ropa2);x.beginPath();for(var px=0;px<=w;px+=8){x[px?'lineTo':'moveTo'](px,26+(px/8%2?8:0));}for(var qx=w;qx>=0;qx-=8){x.lineTo(qx,38+(qx/8%2?0:8));}x.closePath();x.fill();
    for(var dx=10;dx<w;dx+=20){x.beginPath();x.arc(dx,52,2.5,0,7);x.fill();}});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.62,.16);cuello(g,a,.32,.12);});
R('sueter_flores','Suéter de flores tejidas',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);
    for(var i=0;i<14;i++){var px=(i*37)%w,py=(i*23)%h;x.fillStyle=i%2?hex(c.ropa2):'#fff';
      for(var p=0;p<5;p++){x.beginPath();x.arc(px+5*Math.cos(p*1.26),py+5*Math.sin(p*1.26),4,0,7);x.fill();}
      x.fillStyle='#2a8a3a';x.fillRect(px+6,py+4,5,3);}});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.3,.07);});
R('sueter_tie_dye','Suéter tie-dye',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);
    [[32,20],[96,16],[64,44],[16,52],[110,48]].forEach(function(p,i){var gr=x.createRadialGradient(p[0],p[1],2,p[0],p[1],22);
      gr.addColorStop(0,i%2?hex(c.ropa2):'#ffffff');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,w,h);});});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.3,.07);});

// ---------- DETALLES ----------
R('sueter_bolsillos','Suéter con bolsillos',function(g,c,a,b){g.add(torso(a));mangas(g,a,.6,.16);
  bolsillo(g,a,-.2,.45,-.56);bolsillo(g,a,.2,.45,-.56);cuello(g,a,.3,.07);});
R('sueter_canguro','Suéter con bolsillo canguro',function(g,c,a,b){g.add(torso(a));mangas(g,a,.6,.16);
  bolsillo(g,a,0,.4,-.57,.5,.22);banda(g,b,.14,.6);cuello(g,a,.3,.07);});
R('sueter_coderas','Suéter con coderas',function(g,c,a,b){g.add(torso(a));mangas(g,a,.6,.16);
  [-1,1].forEach(function(s){g.add(mesh(new T.BoxGeometry(.14,.18,.03),b,s*.52,.72,-.17));});
  cuello(g,a,.3,.07);});
R('sueter_botones','Cárdigan con botones',function(g,c,a,b){g.add(torso(a));mangas(g,a,.6,.16);
  g.add(frente(b,.1,1.0,.6,-.55));
  [.45,.6,.75,.9,1.05].forEach(function(y){boton(g,M(0xf5f5f5),0,y,-.56);});
  cuello(g,b,.3,.07);});
R('sueter_cremallera','Suéter con cremallera',function(g,c,a,b){g.add(torso(a));mangas(g,a,.6,.16);
  g.add(mesh(new T.BoxGeometry(.04,.85,.02),M(0xcccccc),0,.65,-.56));
  g.add(mesh(new T.BoxGeometry(.06,.09,.03),M(0x888888),0,.5,-.57));
  cuello(g,a,.3,.14);});
R('sueter_pompones','Suéter con pompones',function(g,c,a,b){g.add(torso(a));mangas(g,a,.6,.16);
  [[-.15,1.0],[0,1.06],[.15,1.0]].forEach(function(p){g.add(mesh(new T.SphereGeometry(.06,8,6),b,p[0],p[1],-.52));});
  aro(g,b,0,1.13,0,.3,.03);});
R('sueter_pelo_falso','Suéter con ribete de pelo',function(g,c,a,b){var f=M(0xf5f0e6);g.add(torso(a));mangas(g,a,.62,.17);
  aro(g,f,0,1.15,0,.33,.06);
  [-1,1].forEach(function(s){aro(g,f,s*.52,.46,0,.18,.04);});});
R('sueter_bufanda','Suéter con bufanda',function(g,c,a,b){g.add(torso(a));mangas(g,a,.6,.16);
  aro(g,b,0,1.12,0,.34,.07);
  g.add(mesh(new T.BoxGeometry(.16,.5,.05),b,.12,.75,-.55));});
R('sueter_flecos','Suéter con flecos',function(g,c,a,b){g.add(torso(a));mangas(g,a,.6,.16);
  for(var i=0;i<9;i++){var t=-.6+i*.15;g.add(mesh(new T.BoxGeometry(.07,.16,.03),b,.58*Math.sin(t),.14,-.58*Math.cos(t)));}
  cuello(g,a,.3,.07);});
R('sueter_hombreras','Suéter con hombreras',function(g,c,a,b){g.add(torso(a));mangas(g,a,.6,.16);
  [-1,1].forEach(function(s){g.add(mesh(new T.BoxGeometry(.2,.05,.16),b,s*.48,1.14,0));
    g.add(mesh(new T.SphereGeometry(.03,6,4),M(0xd8b13a),s*.48,1.17,-.1));});});
R('sueter_volantes','Suéter con cuello de volantes',function(g,c,a,b){g.add(torso(a));mangas(g,a,.6,.16);
  aro(g,b,0,1.12,0,.3,.045);aro(g,b,0,1.2,0,.34,.045);});
R('sueter_mangas_abullonadas','Suéter de mangas abullonadas',function(g,c,a,b){g.add(torso(a));
  hombros(g,a,.24);mangas(g,a,.25,.17);cuello(g,a,.3,.07);});
R('sueter_mangas_campana','Suéter de mangas campana',function(g,c,a,b){g.add(torso(a));mangaCampana(g,a,.62);
  cuello(g,a,.3,.07);banda(g,a,.14,.6);});
R('sueter_mangas_tres_cuartos','Suéter de mangas tres cuartos',function(g,c,a,b){g.add(torso(a));mangas(g,a,.42,.16);
  [-1,1].forEach(function(s){aro(g,b,s*.52,.64,0,.17,.035);});
  cuello(g,a,.3,.07);});
R('sueter_sin_mangas','Suéter sin mangas',function(g,c,a,b){g.add(torso(a));hombros(g,M(c.piel));
  [-1,1].forEach(function(s){var v=mesh(new T.BoxGeometry(.07,.36,.02),b,s*.09,.97,-.5);v.rotation.z=-s*.45;g.add(v);});
  aro(g,a,0,1.13,0,.3,.03);});

// ---------- NAVIDAD Y ESPECIALES ----------
R('sueter_navidad_reno','Suéter de reno navideño',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);
    x.beginPath();x.ellipse(58,40,18,10,0,0,7);x.fill();
    x.beginPath();x.arc(80,26,8,0,7);x.fill();
    x.strokeStyle=hex(c.ropa2);x.lineWidth=2;
    x.beginPath();x.moveTo(76,20);x.lineTo(70,8);x.moveTo(76,20);x.lineTo(74,10);x.moveTo(82,19);x.lineTo(88,8);x.stroke();
    x.fillStyle='#d23c2e';x.beginPath();x.arc(88,26,3,0,7);x.fill();
    x.fillStyle='#fff';for(var i=0;i<10;i++){x.beginPath();x.arc((i*53)%w,(i*29)%h,1.5,0,7);x.fill();}});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.3,.08);});
R('sueter_navidad_arbol','Suéter de árbol navideño',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);
    x.fillStyle='#2e7d32';
    [[64,10,26],[64,24,34],[64,40,42]].forEach(function(p){x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(p[0]-p[2]/2,p[1]+16);x.lineTo(p[0]+p[2]/2,p[1]+16);x.fill();});
    x.fillStyle='#7a4a21';x.fillRect(60,54,8,8);
    estrella(x,64,8,5);x.fillStyle='#f5c542';estrella(x,64,8,5);
    x.fillStyle=hex(c.ropa2);[[52,26],[76,30],[58,42],[72,46]].forEach(function(p){x.beginPath();x.arc(p[0],p[1],2.5,0,7);x.fill();});});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.3,.08);});
R('sueter_navidad_copos','Suéter de copos de nieve',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.strokeStyle='#fff';x.lineWidth=1.5;
    for(var i=0;i<6;i++){var px=16+(i%3)*48,py=16+Math.floor(i/3)*32;
      for(var k=0;k<3;k++){var an=k*Math.PI/3;x.beginPath();x.moveTo(px-7*Math.cos(an),py-7*Math.sin(an));x.lineTo(px+7*Math.cos(an),py+7*Math.sin(an));x.stroke();}}});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.3,.08);});
R('sueter_deportivo','Suéter deportivo con número',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);x.fillRect(0,0,w,6);x.fillRect(0,h-6,w,6);
    x.fillStyle='#fff';x.font='bold 34px sans-serif';x.textAlign='center';x.fillText('7',64,46);x.fillText('7',0,46);x.fillText('7',128,46);});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,b,.6,.16);cuello(g,b,.3,.07);});
R('sueter_universitario','Suéter universitario',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);x.fillRect(0,h-10,w,6);
    x.fillStyle='#fff';x.font='bold 40px sans-serif';x.textAlign='center';x.fillText('U',64,48);});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.6,.16);cuello(g,a,.3,.08);});

window.CATALOGO_SUETERES=L;
})();
