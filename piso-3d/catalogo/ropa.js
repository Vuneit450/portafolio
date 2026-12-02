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
function frontTex(texture){ // cylinder material array approach: use texture wrapped on torso
  return M(0xffffff,{map:texture});}
function G(){return new T.Group();}

var L=[];
// cuerpos
[['cuerpo_delgado','Delgado',{x:.8,y:1,z:.8},1],['cuerpo_estandar','Estándar',{x:1,y:1,z:1},1],
 ['cuerpo_robusto','Robusto',{x:1.25,y:.97,z:1.2},1.03],['cuerpo_alto','Alto',{x:.92,y:1.25,z:.92},.97],
 ['cuerpo_bajito','Bajito',{x:1,y:.78,z:1},1.05],['cuerpo_atletico','Atlético',{x:1.15,y:1.08,z:1}, .98]
].forEach(function(a){L.push({id:a[0],nom:a[1],cat:'cuerpo',ancla:'persona',build:function(){var g=G();g.userData.escala=a[2];g.userData.cabeza=a[3];return g;}});});

function R(id,nom,fn){L.push({id:id,nom:nom,cat:'ropa',ancla:'persona',build:function(c){var g=G();fn(g,c,M(c.ropa),M(c.ropa2));return g;}});}

R('playera_basica','Playera básica',function(g,c,a,b){g.add(torso(a));mangas(g,a,.28);cuello(g,b,.3,.06);});
R('playera_estampado','Playera con estampado',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);x.beginPath();x.arc(64,30,16,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.moveTo(64,16);x.lineTo(76,40);x.lineTo(52,40);x.fill();});
  // texture wraps cylinder; u=.75 faces -z on three cylinder (theta start +z)
  g.add(torso(M(0xffffff,{map:t})));mangas(g,a,.28);cuello(g,b,.3,.06);});
R('polo','Polo',function(g,c,a,b){g.add(torso(a));mangas(g,a,.28);
  var cl=mesh(new T.CylinderGeometry(.3,.4,.14,12,1,true),b,0,1.15,0);cl.material.side=T.DoubleSide;g.add(cl);
  g.add(frente(b,.1,.28,.98,-.5));});
R('camisa_corbata','Camisa de vestir con corbata',function(g,c,a,b){var w=M(0xf4f4f0);g.add(torso(w));mangas(g,w,.5,.14);cuello(g,w,.3,.12);
  var cb=mesh(new T.ConeGeometry(.09,.75,4),M(c.ropa),0,.74,-.5);cb.rotation.z=Math.PI;cb.rotation.y=Math.PI/4;cb.scale.z=.4;g.add(cb);
  g.add(mesh(new T.BoxGeometry(.1,.08,.06),M(c.ropa),0,1.1,-.46));});
R('camisa_cuadros','Camisa a cuadros',function(g,c,a,b){
  var t=tex(64,32,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.globalAlpha=.55;x.fillStyle=hex(c.ropa2);for(var i=0;i<w;i+=8)x.fillRect(i,0,3,h);for(var j=0;j<h;j+=8)x.fillRect(0,j,w,3);});
  t.wrapS=t.wrapT=T.RepeatWrapping;var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.5,.14);cuello(g,M(c.ropa2),.3,.1);});
R('sudadera_capucha','Sudadera con capucha',function(g,c,a,b){g.add(torso(a,.06,1.14,.47,.6));mangas(g,a,.62,.17);
  var cap=mesh(new T.TorusGeometry(.36,.13,6,12),a,0,1.18,.12);cap.rotation.x=Math.PI/2;g.add(cap);
  g.add(mesh(new T.BoxGeometry(.5,.22,.08),b,0,.42,-.55));});
R('sueter_rombos','Suéter de rombos',function(g,c,a,b){
  var t=tex(64,32,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var i=0;i<w;i+=16){x.beginPath();x.moveTo(i+8,4);x.lineTo(i+15,16);x.lineTo(i+8,28);x.lineTo(i+1,16);x.fill();}});
  t.wrapS=T.RepeatWrapping;t.repeat.set(2,1);var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,a,.6,.16);cuello(g,a,.28,.08);});
R('blazer','Saco / blazer',function(g,c,a,b){g.add(torso(M(0xffffff),.5,1.1,.43,.5));g.add(torso(a,.08,1.12,.455,.59));
  g.children[1].scale.set(1,1,1);mangas(g,a,.62,.16);
  var sh=frente(M(0xffffff),.22,.42,.92,-.53);g.add(sh);g.add(frente(b,.08,.3,.88,-.535));});
R('chaleco','Chaleco',function(g,c,a,b){g.add(torso(M(c.ropa2)));mangas(g,M(c.ropa2),.28);
  g.add(torso(a,.12,1.06,.48,.6));g.add(frente(M(c.ropa2),.16,.94,.6,-.565));});
R('uniforme_callcenter','Uniforme call center con gafete',function(g,c,a,b){g.add(torso(a));mangas(g,a,.3);cuello(g,b,.3,.08);
  var t=tex(32,48,function(x){x.fillStyle='#fff';x.fillRect(0,0,32,48);x.fillStyle=hex(c.ropa2);x.fillRect(0,0,32,12);x.fillStyle='#e8b';x.fillRect(9,16,14,14);x.fillStyle='#333';x.fillRect(5,34,22,3);x.fillRect(5,40,16,3);});
  var gf=frente(new T.MeshBasicMaterial({map:t}),.2,.28,.78,-.56);gf.position.x=.18;g.add(gf);
  var cord=mesh(new T.TorusGeometry(.2,.015,4,12,Math.PI),b,.1,.98,-.5);cord.rotation.z=Math.PI;g.add(cord);});
R('jersey_numero','Jersey deportivo con número',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);x.fillRect(0,0,w,6);x.fillStyle='#fff';x.font='bold 34px sans-serif';x.textAlign='center';x.fillText("10",64,46);x.fillText("10",0,46);x.fillText("10",128,46);});
  g.add(torso(M(0xffffff,{map:t})));mangas(g,b,.22,.16);cuello(g,b,.3,.07);});
R('vestido','Vestido',function(g,c,a,b){g.add(torso(a,.6,1.12,.45,.5));
  g.add(mesh(new T.CylinderGeometry(.5,.78,.62,12),a,0,.33,0));g.add(mesh(new T.CylinderGeometry(.52,.52,.07,12),b,0,.62,0));
  hombros(g,a);});
R('blusa_olanes','Blusa con olanes',function(g,c,a,b){g.add(torso(a));
  g.add(mesh(new T.CylinderGeometry(.42,.66,.18,12),b,0,1.02,0));g.add(mesh(new T.CylinderGeometry(.58,.68,.1,12),b,0,.5,0));
  mangas(g,b,.2,.19);});
R('overol','Overol',function(g,c,a,b){g.add(torso(M(c.ropa2)));mangas(g,M(c.ropa2),.28);
  g.add(torso(a,.06,.55,.57,.6));g.add(frente(a,.5,.38,.72,-.545));
  [-1,1].forEach(function(s){g.add(mesh(new T.BoxGeometry(.08,.5,.95),a,s*.2,.95,0));});});
R('chamarra_mezclilla','Chamarra de mezclilla',function(g,c,a,b){var d=M(0x4a6fa5);g.add(torso(a));
  g.add(torso(d,.2,1.12,.465,.585));mangas(g,d,.62,.17);
  g.add(frente(a,.24,.9,.67,-.555));g.add(mesh(new T.CylinderGeometry(.6,.6,.12,12),M(0x3a5a8c),0,.22,0));});
R('kimono','Kimono / bata',function(g,c,a,b){g.add(torso(a,.0,1.12,.46,.66));
  var t=mesh(new T.CylinderGeometry(.6,.62,.18,12),b,0,.58,0);g.add(t);
  [-1,1].forEach(function(s){var m=mesh(new T.CylinderGeometry(.16,.3,.6,8),a,s*.55,.76,0);m.userData.manga=true;g.add(m);});
  var cr=mesh(new T.BoxGeometry(.1,.55,.04),b,-.06,.88,-.54);cr.rotation.z=.5;g.add(cr);});
R('chamarra_cuero','Chamarra de cuero',function(g,c,a,b){var k=M(0x222226,{roughness:.35,metalness:.2});g.add(torso(a));
  g.add(torso(k,.14,1.13,.47,.59));mangas(g,k,.64,.17);g.add(frente(a,.2,.8,.66,-.56));
  var z=frente(M(0xcccccc),.03,.8,.66,-.565);z.position.x=.13;g.add(z);});
R('hawaiana','Playera hawaiana con flores',function(g,c,a,b){
  var t=tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);var cols=[hex(c.ropa2),'#fff','#ffd23c'];for(var i=0;i<14;i++){var px=(i*37)%w,py=(i*23)%h;x.fillStyle=cols[i%3];for(var p=0;p<5;p++){x.beginPath();x.arc(px+5*Math.cos(p*1.26),py+5*Math.sin(p*1.26),4,0,7);x.fill();}x.fillStyle='#2a8a3a';x.fillRect(px+6,py+4,5,3);}});
  var m=M(0xffffff,{map:t});g.add(torso(m));mangas(g,m,.3,.17);cuello(g,M(c.ropa),.3,.08);});
R('bata_doctor','Bata de laboratorio',function(g,c,a,b){var w=M(0xfafafa);g.add(torso(a));g.add(torso(w,.0,1.12,.465,.62));
  mangas(g,w,.62,.16);g.add(frente(a,.2,.6,.85,-.555));
  var bol=frente(M(c.ropa2),.14,.1,.7,-.57);bol.position.x=-.2;g.add(bol);});
R('tirantes','Camisa con tirantes y moño',function(g,c,a,b){g.add(torso(a));mangas(g,a,.5,.14);
  [-1,1].forEach(function(s){g.add(mesh(new T.BoxGeometry(.06,1,1.0),b,s*.2,.6,0));});
  var mo=mesh(new T.OctahedronGeometry(.08),b,0,1.08,-.47);mo.scale.x=2;g.add(mo);});
R('rompevientos','Rompevientos bicolor',function(g,c,a,b){g.add(torso(a,.08,.6,.52,.59));g.add(torso(b,.6,1.12,.45,.52));
  mangas(g,b,.62,.17);cuello(g,a,.3,.14);g.add(frente(M(0xeeeeee),.03,1,.6,-.56));});
R('tank_top','Camiseta sin mangas',function(g,c,a,b){g.add(torso(a));hombros(g,M(c.piel||0xf1c27d));
  g.add(mesh(new T.CylinderGeometry(.6,.6,.08,12),b,0,.3,0));});
window.CATALOGO_ROPA=L;
})();
