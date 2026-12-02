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
// radio de la superficie del torso a la altura y (para apoyar botones/bolsillos)
function rz(y){return .45+.135*(1.12-y)/1.04;}
function botones(g,mat,n,y0,y1){for(var i=0;i<n;i++){var y=n===1?y0:y0-(y0-y1)*i/(n-1);g.add(mesh(new T.SphereGeometry(.035,6,4),mat,0,y,-(rz(y)+.02)));}}
function bolsillo(g,mat,x,y,w,h,flap){w=w||.16;h=h||.2;g.add(mesh(new T.BoxGeometry(w,h,.04),mat,x,y,-(rz(y)+.02)));if(flap!==false)g.add(mesh(new T.BoxGeometry(w,.06,.045),mat,x,y+h/2+.02,-(rz(y)+.02)));}
function corbata(g,mat,ancha){var w=ancha||.09;var cb=mesh(new T.ConeGeometry(w,.75,4),mat,0,.74,-.52);cb.rotation.z=Math.PI;cb.rotation.y=Math.PI/4;cb.scale.z=.4;g.add(cb);g.add(mesh(new T.BoxGeometry(.1,.08,.06),mat,0,1.1,-.46));}
function mono(g,mat){var m=mesh(new T.OctahedronGeometry(.08),mat,0,1.08,-.47);m.scale.x=2;g.add(m);}
function charretera(g,mat,s){g.add(mesh(new T.BoxGeometry(.22,.06,.2),mat,s*.5,1.16,0));g.add(mesh(new T.SphereGeometry(.03,6,4),mat,s*.5,1.16,-.12));}
function puno(g,mat,len,r){var y=1.02-len+.04;[-1,1].forEach(function(s){g.add(mesh(new T.CylinderGeometry((r||.15)+.02,(r||.15)+.02,.09,8),mat,s*.52,y,0));});}
function solapa(g,mat){[-1,1].forEach(function(s){var f=mesh(new T.BoxGeometry(.16,.16,.03),mat,s*.13,1.12,-.5);f.rotation.z=s*.5;f.rotation.x=-.3;g.add(f);});}

var L=[];
function R(id,nom,fn){L.push({id:id,nom:nom,cat:'ropa',ancla:'persona',build:function(c){var g=G();fn(g,c,M(c.ropa),M(c.ropa2));return g;}});}

R('camisa_lisa_manga_larga','Camisa lisa manga larga',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);cuello(g,b,.3,.1);g.add(frente(b,.12,.95,.6,-.56));botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_rayas_verticales','Camisa a rayas verticales',function(g,c,a,b){
  var t=tex(64,32,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var i=0;i<w;i+=8)x.fillRect(i,0,4,h);});
  t.wrapS=T.RepeatWrapping;t.repeat.set(2,1);var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.5,.14);cuello(g,M(c.ropa2),.3,.1);botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_rayas_horizontales','Camisa a rayas horizontales',function(g,c,a,b){
  var t=tex(32,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var j=0;j<h;j+=10)x.fillRect(0,j,w,4);});
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,1);var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.28,.15);cuello(g,M(c.ropa2),.3,.08);botones(g,M(0xffffff),4,1.0,.35);});
R('camisa_lunares','Camisa de lunares',function(g,c,a,b){
  var t=tex(64,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var i=0;i<4;i++)for(var j=0;j<4;j++){x.beginPath();x.arc(8+i*16,8+j*16,4,0,7);x.fill();}});
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,1);var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.62,.16);cuello(g,m,.32,.06);botones(g,M(c.ropa2),5,1.02,.3);});
R('camisa_mezclilla','Camisa de mezclilla',function(g,c,a,b){var d=M(0x4a6fa5);g.add(torso(d));mangas(g,d,.5,.15);cuello(g,M(0x3a5a8c),.3,.1);
  bolsillo(g,M(0x3a5a8c),-.18,.78);bolsillo(g,M(0x3a5a8c),.18,.78);botones(g,M(0xdddddd),5,1.02,.3);});
R('camisa_vestir_blanca','Camisa de vestir blanca',function(g,c,a,b){var w=M(0xf4f4f0);g.add(torso(w));mangas(g,w,.62,.15);cuello(g,w,.3,.12);
  puno(g,w,.62,.15);g.add(frente(M(0xeeeeee),.12,.95,.6,-.56));botones(g,M(0xffffff),6,1.05,.25);});
R('camisa_guayabera','Guayabera',function(g,c,a,b){g.add(torso(a));mangas(g,a,.28,.16);cuello(g,b,.34,.05);
  bolsillo(g,a,-.2,.8,.15,.16);bolsillo(g,a,.2,.8,.15,.16);bolsillo(g,a,-.2,.35,.15,.16);bolsillo(g,a,.2,.35,.15,.16);
  g.add(frente(b,.03,.9,.6,-.57));var f2=frente(b,.03,.9,.6,-.57);f2.position.x=.2;g.add(f2);var f3=frente(b,.03,.9,.6,-.57);f3.position.x=-.2;g.add(f3);});
R('camisa_franela','Camisa de franela',function(g,c,a,b){
  var t=tex(64,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.globalAlpha=.5;x.fillStyle=hex(c.ropa2);for(var i=0;i<w;i+=16)x.fillRect(i,0,6,h);for(var j=0;j<h;j+=16)x.fillRect(0,j,w,6);x.globalAlpha=.35;x.fillStyle='#fff';for(var k=0;k<w;k+=16)x.fillRect(k+6,0,2,h);});
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,1);var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.62,.16);cuello(g,M(c.ropa2),.3,.1);
  bolsillo(g,m,-.18,.78);bolsillo(g,m,.18,.78);botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_boton_oculto','Camisa de botón oculto',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);cuello(g,b,.3,.1);
  g.add(frente(a,.14,.95,.6,-.56));g.add(frente(M(0x222222),.02,.9,.6,-.565));});
R('camisa_cuello_mao','Camisa de cuello mao',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.15);cuello(g,b,.32,.14);
  [-1,1].forEach(function(s){g.add(mesh(new T.SphereGeometry(.03,6,4),M(0xffffff),s*.05,.95,-.55));});
  botones(g,M(0xffffff),3,.85,.4);});
R('camisa_punos_dobles','Camisa de puños dobles',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.15);cuello(g,b,.3,.1);
  puno(g,b,.62,.15);[-1,1].forEach(function(s){g.add(mesh(new T.BoxGeometry(.05,.05,.05),M(0xd4af37),s*.52,.44,-.16));});
  g.add(frente(b,.12,.95,.6,-.56));botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_hombreras','Camisa con hombreras',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);cuello(g,b,.3,.1);
  [-1,1].forEach(function(s){var h=mesh(new T.SphereGeometry(.16,8,6),b,s*.48,1.12,0);h.scale.set(1,.5,1);g.add(h);});
  botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_charretera','Camisa con charreteras',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);cuello(g,b,.3,.1);
  charretera(g,b,-1);charretera(g,b,1);bolsillo(g,a,-.18,.78);bolsillo(g,a,.18,.78);botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_militar','Camisa militar',function(g,c,a,b){var v=M(0x5a6b3f);g.add(torso(v));mangas(g,v,.62,.16);cuello(g,M(0x4a5a33),.34,.12);
  charretera(g,M(0x4a5a33),-1);charretera(g,M(0x4a5a33),1);
  bolsillo(g,v,-.18,.8,.17,.18);bolsillo(g,v,.18,.8,.17,.18);bolsillo(g,v,-.18,.32,.17,.18);bolsillo(g,v,.18,.32,.17,.18);
  botones(g,M(0xdddddd),5,1.02,.3);});
R('camisa_safari','Camisa safari',function(g,c,a,b){var k=M(0xc2a878);g.add(torso(k));mangas(g,k,.28,.16);cuello(g,M(0xa8895a),.3,.1);
  [-1,1].forEach(function(s){g.add(mesh(new T.BoxGeometry(.18,.2,.07),k,s*.2,.78,-.56));g.add(mesh(new T.BoxGeometry(.18,.2,.07),k,s*.2,.35,-.56));});
  g.add(mesh(new T.CylinderGeometry(.6,.6,.08,12),M(0x8a6d43),0,.25,0));botones(g,M(0xffffff),4,1.0,.35);});
R('camisa_vaquera','Camisa vaquera con canesú',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.15);solapa(g,b);
  g.add(frente(b,.72,.3,.95,-.55));g.add(frente(b,.72,.08,.78,-.56));
  botones(g,M(0xffffff),6,1.05,.25);});
R('camisa_bowling','Camisa bowling',function(g,c,a,b){g.add(torso(a));mangas(g,b,.28,.16);
  g.add(frente(b,.5,.3,.95,-.55));solapa(g,b);botones(g,M(0xffffff),4,1.0,.35);});
R('camisa_cubana','Camisa de cuello cubano',function(g,c,a,b){g.add(torso(a));mangas(g,a,.28,.17);solapa(g,b);
  bolsillo(g,a,-.18,.75,.15,.16,false);botones(g,M(0xffffff),4,1.0,.35);});
R('camisa_bordada','Camisa bordada',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var i=0;i<8;i++){var px=20+(i*13)%90,py=8+(i*11)%22;x.beginPath();x.arc(px,py,3,0,7);x.fill();x.fillStyle='#2a8a3a';x.fillRect(px+2,py+2,4,2);x.fillStyle=hex(c.ropa2);}});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.62,.16);cuello(g,M(c.ropa2),.3,.1);botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_encaje','Camisa con encaje',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);
  var enc=M(0xffffff);var an=mesh(new T.TorusGeometry(.3,.06,6,12),enc,0,1.16,0);an.rotation.x=Math.PI/2;g.add(an);
  puno(g,enc,.62,.16);botones(g,enc,5,1.02,.3);});
R('camisa_volados','Camisa con volados',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);cuello(g,b,.32,.06);
  for(var i=0;i<5;i++){var v=mesh(new T.BoxGeometry(.2,.09,.05),b,0,.95-i*.16,-.56);v.rotation.z=(i%2?1:-1)*.12;g.add(v);}});
R('camisa_peplum','Camisa peplum',function(g,c,a,b){g.add(torso(a,.35,1.12,.45,.52));mangas(g,a,.28,.16);cuello(g,b,.3,.08);
  g.add(mesh(new T.CylinderGeometry(.58,.78,.22,12),a,0,.24,0));g.add(mesh(new T.CylinderGeometry(.6,.6,.05,12),b,0,.36,0));});
R('camisa_cruzada','Camisa cruzada',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);cuello(g,b,.3,.08);
  var p1=frente(b,.3,.7,.75,-.56);p1.rotation.z=.45;g.add(p1);var p2=frente(b,.3,.7,.75,-.565);p2.rotation.z=-.45;g.add(p2);
  g.add(mesh(new T.BoxGeometry(.3,.08,.05),b,.3,.3,-.56));});
R('camisa_asimetrica','Camisa asimétrica',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);
  var m2=mesh(new T.CylinderGeometry(.15,.17,.62,8),a,-.52,.75,0);m2.userData.manga=true;g.add(m2);
  var m3=mesh(new T.CylinderGeometry(.15,.17,.28,8),a,.52,.92,0);m3.userData.manga=true;g.add(m3);
  g.add(frente(a,.3,.5,.35,-.56));var dg=frente(b,.04,.9,.6,-.565);dg.rotation.z=.35;g.add(dg);cuello(g,b,.3,.08);});
R('camisa_pespunte','Camisa con pespunte',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);cuello(g,b,.3,.1);
  g.add(frente(b,.02,.95,.6,-.565));var l2=frente(b,.02,.95,.6,-.565);l2.position.x=.13;g.add(l2);var l3=frente(b,.02,.95,.6,-.565);l3.position.x=-.13;g.add(l3);
  bolsillo(g,a,-.18,.78);botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_doble_cuello','Camisa de doble cuello',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);
  cuello(g,a,.3,.1);g.add(mesh(new T.CylinderGeometry(.26,.3,.08,12),b,0,1.2,0));botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_chambray','Camisa chambray',function(g,c,a,b){var ch=M(0x9db8d6);g.add(torso(ch));mangas(g,ch,.28,.15);cuello(g,M(0x7a9cc0),.3,.08);
  bolsillo(g,ch,-.18,.75,.15,.16,false);
  [-1,1].forEach(function(s){g.add(mesh(new T.SphereGeometry(.025,6,4),M(0xffffff),s*.2,1.1,-.48));});botones(g,M(0xffffff),4,1.0,.35);});
R('camisa_pana','Camisa de pana',function(g,c,a,b){
  var t=tex(64,32,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.globalAlpha=.25;x.fillStyle='#000';for(var i=0;i<w;i+=4)x.fillRect(i,0,1,h);});
  t.wrapS=T.RepeatWrapping;t.repeat.set(3,1);var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.62,.16);cuello(g,M(c.ropa2),.3,.1);
  [-1,1].forEach(function(s){g.add(mesh(new T.BoxGeometry(.1,.12,.03),M(c.ropa2),s*.52,.72,-.15));});botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_terciopelo','Camisa de terciopelo',function(g,c,a,b){var v=M(c.ropa,{roughness:.5,metalness:.15});g.add(torso(v));mangas(g,v,.62,.16);
  var ch=mesh(new T.TorusGeometry(.34,.07,6,12),v,0,1.14,0);ch.rotation.x=Math.PI/2;g.add(ch);botones(g,M(0xdddddd),5,1.02,.3);});
R('camisa_satin','Camisa de satín',function(g,c,a,b){var s=M(c.ropa,{roughness:.25,metalness:.1});g.add(torso(s));mangas(g,s,.62,.16);cuello(g,M(c.ropa2),.36,.07);
  botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_lino','Camisa de lino',function(g,c,a,b){
  var t=tex(64,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);for(var i=0;i<200;i++){x.fillStyle=Math.random()<.5?'rgba(255,255,255,.25)':'rgba(0,0,0,.12)';x.fillRect((i*37)%w,(i*53)%h,2,1);}});
  t.wrapS=t.wrapT=T.RepeatWrapping;var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.28,.16);cuello(g,M(c.ropa2),.34,.05);
  bolsillo(g,m,-.18,.75,.15,.16,false);botones(g,M(0xffffff),4,1.0,.35);});
R('camisa_esmoquin','Camisa de esmoquin',function(g,c,a,b){var w=M(0xfafafa);g.add(torso(w));mangas(g,w,.62,.15);
  for(var i=0;i<5;i++){g.add(frente(M(0xe8e8e8),.04,.85,.62,-.56));var pl=frente(M(0xe8e8e8),.04,.85,.62,-.56);pl.position.x=-.1+i*.05;g.add(pl);}
  mono(g,M(0x111111));solapa(g,w);});
R('camisa_moño','Camisa con moño',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);cuello(g,b,.3,.1);mono(g,b);botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_corbata_delgada','Camisa con corbata delgada',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);cuello(g,b,.3,.1);
  corbata(g,M(c.ropa2),.05);g.add(frente(b,.12,.95,.6,-.56));botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_corbata_ancha','Camisa con corbata ancha',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);cuello(g,b,.3,.1);
  corbata(g,M(c.ropa2),.14);g.add(frente(b,.12,.95,.6,-.56));botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_chaleco','Camisa con chaleco integrado',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);cuello(g,b,.3,.1);
  g.add(frente(b,.2,.9,.62,-.56));var p2=frente(b,.2,.9,.62,-.56);p2.position.x=.22;g.add(p2);var p3=frente(b,.2,.9,.62,-.56);p3.position.x=-.22;g.add(p3);
  botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_bolsillo','Camisa con bolsillo',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);cuello(g,b,.3,.1);
  bolsillo(g,b,.18,.75);g.add(frente(b,.12,.95,.6,-.56));botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_dos_bolsillos','Camisa con dos bolsillos',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);cuello(g,b,.3,.1);
  bolsillo(g,a,-.18,.78);bolsillo(g,a,.18,.78);g.add(frente(b,.12,.95,.6,-.56));botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_pañuelo','Camisa con pañuelo',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);cuello(g,b,.3,.1);
  bolsillo(g,a,-.18,.75);var pa=mesh(new T.BoxGeometry(.09,.09,.02),M(0xffffff),-.18,.88,-.57);pa.rotation.z=Math.PI/4;g.add(pa);
  g.add(frente(b,.12,.95,.6,-.56));botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_remangada','Camisa remangada',function(g,c,a,b){g.add(torso(a));mangas(g,a,.4,.17);cuello(g,b,.3,.1);
  [-1,1].forEach(function(s){g.add(mesh(new T.CylinderGeometry(.19,.19,.12,8),b,s*.52,.66,0));});
  g.add(frente(b,.12,.95,.6,-.56));botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_manga_corta','Camisa manga corta con botones',function(g,c,a,b){g.add(torso(a));mangas(g,a,.28,.15);cuello(g,b,.3,.08);
  bolsillo(g,a,-.18,.75,.15,.16,false);botones(g,M(0xffffff),4,1.0,.35);});
R('camisa_manga_tres_cuartos','Camisa manga tres cuartos',function(g,c,a,b){g.add(torso(a));mangas(g,a,.45,.15);cuello(g,b,.3,.1);
  puno(g,b,.45,.15);g.add(frente(b,.12,.95,.6,-.56));botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_sin_mangas','Camisa sin mangas con cuello',function(g,c,a,b){g.add(torso(a));hombros(g,M(c.piel||0xf1c27d));cuello(g,b,.3,.1);
  g.add(frente(b,.12,.95,.6,-.56));botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_hombro_caido','Camisa de hombro caído',function(g,c,a,b){g.add(torso(a,0,1.05,.47,.6));mangas(g,a,.25,.17);
  var an=mesh(new T.TorusGeometry(.38,.05,6,12),b,0,1.08,0);an.rotation.x=Math.PI/2;g.add(an);botones(g,M(0xffffff),3,.9,.4);});
R('camisa_henley','Camisa Henley',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);cuello(g,b,.28,.05);
  g.add(frente(b,.12,.3,.98,-.55));botones(g,M(0xffffff),3,1.08,.85);});
R('camisa_polo_manga_larga','Polo manga larga',function(g,c,a,b){g.add(torso(a));mangas(g,a,.6,.16);
  var cl=mesh(new T.CylinderGeometry(.3,.4,.14,12,1,true),b,0,1.15,0);cl.material.side=T.DoubleSide;g.add(cl);
  g.add(frente(b,.1,.28,.98,-.5));});
R('camisa_deportiva','Camisa deportiva',function(g,c,a,b){
  var t=tex(32,32,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle='rgba(0,0,0,.18)';for(var i=0;i<4;i++)for(var j=0;j<4;j++){x.beginPath();x.arc(4+i*8,4+j*8,1.5,0,7);x.fill();}});
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,2);var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.28,.16);
  [-1,1].forEach(function(s){g.add(mesh(new T.BoxGeometry(.05,.9,.05),M(c.ropa2),s*.5,.6,-.1));});cuello(g,M(c.ropa2),.3,.06);});
R('camisa_ciclismo','Camisa de ciclismo',function(g,c,a,b){g.add(torso(a,.08,1.12,.42,.52));mangas(g,a,.28,.15);cuello(g,b,.28,.06);
  g.add(mesh(new T.BoxGeometry(.03,.95,.02),M(0x333333),0,.6,-.5));
  g.add(mesh(new T.BoxGeometry(.3,.14,.05),b,0,.5,.52));});
R('camisa_pijama','Camisa de pijama',function(g,c,a,b){g.add(torso(a));mangas(g,a,.62,.16);cuello(g,b,.3,.08);
  g.add(frente(b,.02,.95,.6,-.565));var l2=frente(b,.02,.95,.6,-.565);l2.position.x=.13;g.add(l2);var l3=frente(b,.02,.95,.6,-.565);l3.position.x=-.13;g.add(l3);
  bolsillo(g,a,-.18,.75,.15,.16,false);botones(g,M(0xffffff),5,1.02,.3);});
R('camisa_bata_corta','Camisa tipo bata',function(g,c,a,b){g.add(torso(a,.0,1.12,.46,.62));cuello(g,b,.3,.06);
  var p1=frente(b,.34,.8,.7,-.55);p1.rotation.z=.3;g.add(p1);var p2=frente(b,.34,.8,.7,-.555);p2.rotation.z=-.3;g.add(p2);
  var cint=mesh(new T.TorusGeometry(.6,.04,6,12),b,0,.3,0);cint.rotation.x=Math.PI/2;g.add(cint);
  [-1,1].forEach(function(s){var m2=mesh(new T.CylinderGeometry(.16,.22,.3,8),a,s*.55,.85,0);m2.userData.manga=true;g.add(m2);});});
R('camisa_grafica','Camisa con estampado gráfico',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);x.beginPath();x.moveTo(64,14);x.lineTo(76,42);x.lineTo(52,42);x.fill();x.fillStyle='#fff';x.fillRect(58,30,12,6);});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.28,.15);cuello(g,M(c.ropa),.3,.08);});
R('camisa_flores','Camisa de flores',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);var cols=[hex(c.ropa2),'#fff','#ffd23c'];for(var i=0;i<14;i++){var px=(i*37)%w,py=(i*23)%h;x.fillStyle=cols[i%3];for(var p=0;p<5;p++){x.beginPath();x.arc(px+5*Math.cos(p*1.26),py+5*Math.sin(p*1.26),4,0,7);x.fill();}x.fillStyle='#2a8a3a';x.fillRect(px+6,py+4,5,3);}});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.62,.16);cuello(g,M(c.ropa),.3,.08);botones(g,M(0xffffff),5,1.02,.3);});

window.CATALOGO_CAMISAS=L;
})();
