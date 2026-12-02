// Catálogo de LENTES extra — piso 3D simulador (Inter)
// Patrón de piso-3d/catalogo/accesorios.js: IIFE, THREE global, low-poly,
// MeshStandardMaterial, helpers M/G/mesh/box/cyl/tor/sph. Geometría 100 % original.
// Ojos en x=±.2, y=EY=.02, z=EZ=-.68 (frente en -z). 83 lentes, cat:'lentes', ancla:'cabeza'.
(function(){
var T=THREE;
function M(c){return new T.MeshStandardMaterial({color:c,roughness:.8});}
function G(){return new T.Group();}
function mesh(g,geo,c,x,y,z,rx,ry,rz){var m=new T.Mesh(geo,c.isMaterial?c:M(c));m.position.set(x||0,y||0,z||0);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;}
function box(g,w,h,d,c,x,y,z,rx,ry,rz){return mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);}
function cyl(g,rt,rb,h,s,c,x,y,z,rx,ry,rz){return mesh(g,new T.CylinderGeometry(rt,rb,h,s),c,x,y,z,rx,ry,rz);}
function tor(g,r,t,c,x,y,z,rx,ry,rz,arc,seg){return mesh(g,new T.TorusGeometry(r,t,6,seg||16,arc||Math.PI*2),c,x,y,z,rx,ry,rz);}
function sph(g,r,c,x,y,z,ws,hs){return mesh(g,new T.SphereGeometry(r,ws||8,hs||6),c,x,y,z);}
function cono(g,r,h,c,x,y,z,rx,ry,rz){return mesh(g,new T.ConeGeometry(r,h,6),c,x,y,z,rx,ry,rz);}
function octa(g,r,c,x,y,z){return mesh(g,new T.OctahedronGeometry(r,0),c,x,y,z);}
var EY=.02,EZ=-.68;
function lenteMat(col,op,rough){return new T.MeshStandardMaterial({color:col,roughness:rough==null?.25:rough,transparent:true,opacity:op==null?.75:op});}
function espejoMat(col){return new T.MeshStandardMaterial({color:col,roughness:.12,metalness:.7,transparent:true,opacity:.85});}
function puente(g,m){box(g,.1,.025,.025,m,0,EY+.03,EZ);}
function patillas(g,m){box(g,.03,.03,.5,m,-.37,EY+.03,EZ+.25);box(g,.03,.03,.5,m,.37,EY+.03,EZ+.25);}
// aros: dos monturas + puente + patillas. lens = color (número) o material.
function aros(c,mk,col,lens){var g=G(),m=M(col);
 var lm=null;
 if(lens){lm=(lens&&lens.isMaterial)?lens:new T.MeshStandardMaterial({color:lens,roughness:.3,transparent:true,opacity:.75});}
 [-.2,.2].forEach(function(x){mk(g,m,x,lm);});
 puente(g,m);patillas(g,m);
 return g;}
function redondo(r,t){return function(g,m,x,lm){tor(g,r,t,m,x,EY,EZ);if(lm)mesh(g,new T.CircleGeometry(r,12),lm,x,EY,EZ+.005,0,Math.PI);};}
function cuadro(w,h,t){return function(g,m,x,lm){var s=new T.Shape();s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);s.lineTo(w/2,h/2);s.lineTo(-w/2,h/2);var hl=new T.Path();hl.moveTo(-w/2+t,-h/2+t);hl.lineTo(-w/2+t,h/2-t);hl.lineTo(w/2-t,h/2-t);hl.lineTo(w/2-t,-h/2+t);s.holes.push(hl);
 mesh(g,new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:false}),m,x,EY,EZ-.015);if(lm)box(g,w-t,h-t,.005,lm,x,EY,EZ+.02);};}
// ---- generadores de contorno (puntos [x,y]) ----
function ptsToShape(pts){var s=new T.Shape();s.moveTo(pts[0][0],pts[0][1]);for(var i=1;i<pts.length;i++)s.lineTo(pts[i][0],pts[i][1]);s.closePath();return s;}
function ptsToPath(pts){var s=new T.Path();s.moveTo(pts[0][0],pts[0][1]);for(var i=1;i<pts.length;i++)s.lineTo(pts[i][0],pts[i][1]);s.closePath();return s;}
function esc(pts,f,dx,dy){return pts.map(function(p){return [p[0]*f+(dx||0),p[1]*f+(dy||0)];});}
function anillo(ptsO,ptsI,depth,rot){return function(g,m,x,lm){
 var s=ptsToShape(ptsO);s.holes.push(ptsToPath(ptsI));
 var mm=mesh(g,new T.ExtrudeGeometry(s,{depth:depth||.03,bevelEnabled:false}),m,x,EY,EZ-.015);
 if(rot)mm.rotation.z=rot;
 if(lm){var l2=mesh(g,new T.ShapeGeometry(ptsToShape(ptsI)),lm,x,EY,EZ+.02,0,Math.PI);if(rot)l2.rotation.z=rot;}
};}
function anilloDe(pts,f,depth,rot){return anillo(pts,esc(pts,f),depth,rot);}
function elipsePts(rx,ry,n){var p=[];n=n||18;for(var i=0;i<n;i++){var a=i/n*Math.PI*2;p.push([Math.cos(a)*rx,Math.sin(a)*ry]);}return p;}
function rectPts(w,h,r){var p=[],hw=w/2,hh=h/2,seg=4;
 var cs=[[hw-r,hh-r,0],[-(hw-r),hh-r,Math.PI/2],[-(hw-r),-(hh-r),Math.PI],[hw-r,-(hh-r),Math.PI*1.5]];
 for(var k=0;k<4;k++){var cx=cs[k][0],cy=cs[k][1],a0=cs[k][2];
  for(var i=0;i<=seg;i++){var a=a0+i/seg*Math.PI/2;p.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);}}
 return p;}
function poliPts(n,r,rot){var p=[];for(var i=0;i<n;i++){var a=(rot||0)+i/n*Math.PI*2;p.push([Math.cos(a)*r,Math.sin(a)*r]);}return p;}
function corazonPts(w,h){var p=[];for(var i=0;i<24;i++){var t=i/24*Math.PI*2;
 var x=16*Math.pow(Math.sin(t),3),y=13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t);
 p.push([x/16*w/2,(y/17)*h/2+0.05*h]);}return p;}
function estrellaPts(rO,rI,n){var p=[];for(var i=0;i<n*2;i++){var r=i%2?rI:rO,a=i/(n*2)*Math.PI*2-Math.PI/2;p.push([Math.cos(a)*r,Math.sin(a)*r]);}return p;}
function gotaPts(rx,ry){var p=[];for(var i=0;i<20;i++){var a=i/20*Math.PI*2;
 var x=Math.sin(a)*rx,y=Math.cos(a)*ry;if(y>0)x*=1-y/ry*.45;p.push([x,y]);}return p;}
function rectR(w,h,r,t){var f=1-2*t/Math.min(w,h);return anilloDe(rectPts(w,h,r),f,.03);}
function elip(w,h,t){var f=1-2*t/Math.min(w,h);return anilloDe(elipsePts(w/2,h/2,18),f,.03);}
function poli(n,r,t,rot){var f=1-2*t/r;return anilloDe(poliPts(n,r,rot),f,.03);}
function corazonM(w,h,t){var f=1-2*t/Math.min(w,h);return anilloDe(corazonPts(w,h),f,.03);}
function estrellaM(r,t){var f=1-2*t/r;return anilloDe(estrellaPts(r,r*.45,5),f,.03);}
function gotaM(w,h,t){var f=1-2*t/Math.min(w,h);return anilloDe(gotaPts(w/2,h/2),f,.03);}
function lunaM(r){return function(g,m,x,lm){
 var out=elipsePts(r,r,20),inn=elipsePts(r*.62,r*.62,20).map(function(p){return [p[0]+.03,p[1]+.015];});
 var s=ptsToShape(out);s.holes.push(ptsToPath(inn));
 mesh(g,new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:false}),m,x,EY,EZ-.015);
 if(lm)mesh(g,new T.ShapeGeometry(ptsToShape(inn)),lm,x,EY,EZ+.02,0,Math.PI);
};}
function mariposaM(w,h,t){var mk=anillo(elipsePts(w/2,h/2,18),esc(elipsePts(w/2,h/2,18),1-2*t/Math.min(w,h)),.03,.3);
 return function(g,m,x,lm){mk(g,m,x,lm);box(g,.09,.045,.03,m,x+(x<0?-.17:.17),EY+.1,EZ,0,0,x<0?.45:-.45);};}
function gatoM(w,h,t){var mk=rectR(w,h,.05,t);
 return function(g,m,x,lm){mk(g,m,x,lm);box(g,.1,.05,.03,m,x+(x<0?-.15:.15),EY+.1,EZ,0,0,x<0?.5:-.5);};}
function aviadorM(lensMat){return function(g,m,x,lm){
 var t=tor(g,.13,.014,m,x,EY-.01,EZ);t.scale.set(1.1,.9,1);
 var l=mesh(g,new T.CircleGeometry(.13,12),lensMat,x,EY-.01,EZ+.005,0,Math.PI);l.scale.set(1.1,.9,1);
};}
function browlineM(w,h){return function(g,m,x,lm){
 box(g,w,.055,.03,m,x,EY+h/2,EZ);
 box(g,w,.012,.02,m,x,EY-h/2,EZ);
 box(g,.02,h,.02,m,x-w/2,EY,EZ);box(g,.02,h,.02,m,x+w/2,EY,EZ);
 if(lm)box(g,w-.03,h-.06,.005,lm,x,EY,EZ+.005);
};}
function mediaMonturaM(w,h){return function(g,m,x,lm){
 tor(g,Math.min(w,h)/2,.018,m,x,EY,EZ,0,0,0,Math.PI);
 box(g,w,.01,.015,m,x,EY-h/2,EZ);
 box(g,.02,.05,.02,m,x-w/2,EY,EZ);box(g,.02,.05,.02,m,x+w/2,EY,EZ);
 if(lm)box(g,w-.03,h-.03,.005,lm,x,EY,EZ+.005);
};}
function sinMonturaM(w,h){return function(g,m,x,lm){
 if(lm)box(g,w,h,.006,lm,x,EY,EZ+.005);
 box(g,.035,.035,.02,m,x-w/2,EY+.03,EZ);box(g,.035,.035,.02,m,x+w/2,EY+.03,EZ);
};}
function bifocalM(w,h){return function(g,m,x,lm){
 cuadro(w,h,.03)(g,m,x,null);
 box(g,w-.04,(h-.04)/2,.005,lenteMat(0xffffff,.4,.15),x,EY+(h-.04)/4,EZ+.01);
 box(g,w-.04,(h-.04)/2,.005,lenteMat(0x88aaff,.75,.25),x,EY-(h-.04)/4,EZ+.01);
 box(g,w-.04,.012,.006,m,x,EY,EZ+.012);
};}
function progresivoM(w,h){return function(g,m,x,lm){
 cuadro(w,h,.03)(g,m,x,null);
 box(g,w-.04,h-.04,.005,lenteMat(0xffffff,.45,.15),x,EY,EZ+.01);
 mesh(g,new T.CircleGeometry(.07,12),lenteMat(0x88aaff,.8,.25),x,EY-.05,EZ+.015,0,Math.PI);
};}
// ---- constructores especiales (visor / máscara / novedad) ----
function bandaCil(g,mat,y,h,r){return mesh(g,new T.CylinderGeometry(r||.66,r||.66,h,20,1,true,Math.PI*.7,Math.PI*.6),mat,0,y,0);}
function visorBand(col,lensCol){return function(c){var g=G();
 var lm=lenteMat(lensCol,.8,.2);
 bandaCil(g,lm,EY,.22);
 bandaCil(g,M(col),EY+.12,.05,.68);bandaCil(g,M(col),EY-.12,.05,.68);
 box(g,.06,.26,.06,0x444444,-.5,EY,-.42,0,.9);box(g,.06,.26,.06,0x444444,.5,EY,-.42,0,-.9);
 return g;};}
function deportivo(col,lensCol){return function(c){var g=G();
 var lm=lenteMat(lensCol,.85,.2);
 mesh(g,new T.CylinderGeometry(.6,.6,.16,20,1,true,Math.PI*.72,Math.PI*.56),lm,0,EY,0);
 mesh(g,new T.CylinderGeometry(.62,.62,.03,20,1,true,Math.PI*.72,Math.PI*.56),M(col),0,EY+.09,0);
 mesh(g,new T.CylinderGeometry(.62,.62,.03,20,1,true,Math.PI*.72,Math.PI*.56),M(col),0,EY-.09,0);
 box(g,.03,.03,.45,M(col),-.4,EY+.02,EZ+.28,0,0,.15);box(g,.03,.03,.45,M(col),.4,EY+.02,EZ+.28,0,0,-.15);
 return g;};}
function vrBox(led){return function(c){var g=G();
 box(g,.85,.3,.28,0x222222,0,EY,-.5);
 box(g,.78,.2,.02,lenteMat(0x66ccff,.9,.15),0,EY,-.66);
 box(g,.9,.05,.05,0x444444,0,EY+.16,-.5);
 box(g,.05,.12,.7,0x333333,-.62,EY,-.1);box(g,.05,.12,.7,0x333333,.62,EY,-.1);
 box(g,.3,.06,.02,0x888888,0,EY-.12,-.64);
 if(led){box(g,.8,.03,.02,new T.MeshStandardMaterial({color:0x00ffcc,roughness:.3}),0,EY+.13,-.65);
  box(g,.03,.03,.02,new T.MeshStandardMaterial({color:0xff2266,roughness:.3}),-.3,EY,-.65);}
 return g;};}
function esqui(col,lensCol){return function(c){var g=G(),m=M(col);
 box(g,.95,.32,.1,m,0,EY,-.58);
 box(g,.85,.22,.02,lenteMat(lensCol,.85,.15),0,EY,-.64);
 box(g,.06,.2,.7,m,-.55,EY,-.2);box(g,.06,.2,.7,m,.55,EY,-.2);
 box(g,.95,.05,.11,0xffffff,0,EY+.17,-.58);
 return g;};}
function buceo(col,lensCol){return function(c){var g=G(),m=M(col);
 var s=ptsToShape(rectPts(1.0,.42,.12));s.holes.push(ptsToPath(esc(rectPts(1.0,.42,.12),.82)));
 mesh(g,new T.ExtrudeGeometry(s,{depth:.06,bevelEnabled:false}),m,0,EY,-.62);
 mesh(g,new T.ShapeGeometry(ptsToShape(esc(rectPts(1.0,.42,.12),.82))),lenteMat(lensCol,.8,.2),0,EY,-.585,0,Math.PI);
 box(g,.1,.12,.06,m,0,EY-.22,-.6);
 box(g,.06,.18,.7,m,-.58,EY,-.2);box(g,.06,.18,.7,m,.58,EY,-.2);
 return g;};}
function natacion(col){return function(c){var g=G(),m=M(col);
 [-.2,.2].forEach(function(x){
  cyl(g,.1,.1,.07,12,m,x,EY,EZ,Math.PI/2);
  mesh(g,new T.CircleGeometry(.085,12),lenteMat(0x66ccff,.8,.2),x,EY,EZ-.04,0,Math.PI);
 });
 bandaCil(g,m,EY,.04);
 puente(g,m);
 return g;};}
function soldador(){return function(c){var g=G(),m=M(0x555555);
 [-.2,.2].forEach(function(x){
  cyl(g,.13,.13,.09,12,m,x,EY,EZ,Math.PI/2);
  mesh(g,new T.CircleGeometry(.11,12),lenteMat(0x111111,.95,.4),x,EY,EZ-.05,0,Math.PI);
  mesh(g,new T.CircleGeometry(.11,12),lenteMat(0x333333,.9,.3),x,EY+.16,EZ-.02,-1.1,0,0);
 });
 bandaCil(g,m,EY,.05);
 return g;};}
function seguridad(){return function(c){var g=aros(c,cuadro(.3,.2,.03),0xdddddd,lenteMat(0xffffff,.35,.1));
 var m=M(0xdddddd);
 box(g,.02,.16,.25,m,-.38,EY,EZ+.05,0,0,.3);box(g,.02,.16,.25,m,.38,EY,EZ+.05,0,0,-.3);
 return g;};}
function laboratorio(){return function(c){var g=G(),m=M(0xeeeeee);
 [-.2,.2].forEach(function(x){
  tor(g,.11,.03,m,x,EY,EZ);
  mesh(g,new T.CircleGeometry(.1,12),lenteMat(0xffffff,.4,.1),x,EY,EZ+.005,0,Math.PI);
 });
 bandaCil(g,m,EY,.05);
 puente(g,m);patillas(g,m);
 return g;};}
function pixel(col){return function(c){var g=G(),m=M(col);
 var pat=[[1,1,1,1,1],[1,0,0,0,1],[1,1,1,1,1]];
 [-.2,.2].forEach(function(x){
  for(var r=0;r<3;r++)for(var q=0;q<5;q++){if(pat[r][q])box(g,.06,.06,.03,m,x+(q-2)*.06,EY+.06-r*.06,EZ);}
 });
 puente(g,m);patillas(g,m);
 return g;};}
function anaglifo(){return function(c){var g=G(),m=M(0x222222);
 [-1,1].forEach(function(s){
  var x=s*.2;
  tor(g,.13,.018,m,x,EY,EZ);
  var col=s<0?0xff2222:0x2266ff;
  mesh(g,new T.CircleGeometry(.12,12),lenteMat(col,.8,.2),x,EY,EZ+.005,0,Math.PI);
 });
 puente(g,m);patillas(g,m);
 return g;};}
function parche(){return function(c){var g=G(),m=M(0x333333);
 redondo(.13,.018)(g,m,-.2,lenteMat(0x88aaff,.7,.25));
 mesh(g,new T.CircleGeometry(.13,12),M(0x111111),.2,EY,EZ+.005,0,Math.PI);
 sph(g,.02,0xffffff,.2,EY+.05,EZ-.01);sph(g,.015,0xffffff,.17,EY+.02,EZ-.01);sph(g,.015,0xffffff,.23,EY+.02,EZ-.01);
 box(g,.5,.02,.02,m,0,EY+.09,EZ+.08,0,0,.12);
 puente(g,m);patillas(g,m);
 return g;};}
function steampunk(lat){return function(c){var g=G(),m=M(lat);
 [-.2,.2].forEach(function(x){
  tor(g,.13,.025,m,x,EY,EZ);
  mesh(g,new T.CircleGeometry(.12,12),lenteMat(0x5a4a2a,.85,.3),x,EY,EZ+.005,0,Math.PI);
  for(var i=0;i<6;i++){var a=i/6*Math.PI*2;sph(g,.015,0x8a6d3b,x+Math.cos(a)*.13,EY+Math.sin(a)*.13,EZ);}
  var gx=x+(x<0?-.17:.17);
  tor(g,.06,.012,m,gx,EY,EZ+.02);
  box(g,.11,.015,.015,m,gx,EY,EZ+.02);box(g,.015,.11,.015,m,gx,EY,EZ+.02);
 });
 bandaCil(g,M(0x6b4f2a),EY,.04);
 puente(g,m);patillas(g,m);
 return g;};}
// ---- decorados sobre una base de lentes ----
function baseRedondo(col,lens){return function(c){return aros(c,redondo(.13,.018),col,lens);};}
function baseRect(col,lens){return function(c){return aros(c,rectR(.3,.2,.06,.03),col,lens);};}
function conCadena(base){return function(c){var g=base(c);
 [-1,1].forEach(function(s){
  for(var i=0;i<5;i++){
   var t=tor(g,.028,.008,0xd4af37,s*.37,EY+.03-i*.045,EZ+.25+i*.05,0,0,0,Math.PI*2,8);
   if(i%2)t.rotation.x=Math.PI/2;
  }
 });
 return g;};}
function conCordon(base){return function(c){var g=base(c);
 [-1,1].forEach(function(s){
  cyl(g,.012,.012,.5,6,0x222222,s*.37,EY-.12,EZ+.42,.5,0,s*.35);
 });
 return g;};}
function flipUp(){return function(c){var g=aros(c,rectR(.3,.2,.06,.03),0x333333,lenteMat(0x88aaff,.7,.25));
 [-.2,.2].forEach(function(x){
  box(g,.05,.02,.02,0x888888,x,EY+.11,EZ);
  mesh(g,new T.CircleGeometry(.12,12),lenteMat(0x222222,.9,.3),x,EY+.2,EZ-.03,-1.1,0,0);
 });
 return g;};}
function clipOn(){return function(c){var g=aros(c,rectR(.3,.2,.06,.03),0x333333,lenteMat(0xffffff,.5,.2));
 [-.2,.2].forEach(function(x){
  mesh(g,new T.CircleGeometry(.13,12),lenteMat(0x111111,.85,.25),x,EY,EZ-.03,0,Math.PI);
  box(g,.04,.03,.02,0x888888,x,EY+.11,EZ-.02);
 });
 return g;};}
function conGemas(base){return function(c){var g=base(c);
 [-1,1].forEach(function(s){
  octa(g,.035,0xffd700,s*.33,EY+.12,EZ-.02);
  sph(g,.02,0xff3366,s*.28,EY+.13,EZ-.02);
  sph(g,.02,0x3366ff,s*.36,EY+.1,EZ-.02);
 });
 return g;};}
function conPuas(base){return function(c){var g=base(c);
 [-1,1].forEach(function(s){
  cono(g,.03,.12,0xcccccc,s*.3,EY+.16,EZ,0,0,0);
  cono(g,.025,.1,0xcccccc,s*.22,EY+.14,EZ,0,0,0);
 });
 return g;};}
function conFlores(base){return function(c){var g=base(c);
 [-1,1].forEach(function(s){
  sph(g,.03,0xffd700,s*.32,EY+.12,EZ-.02);
  for(var i=0;i<5;i++){var a=i/5*Math.PI*2;sph(g,.02,0xff88bb,s*.32+Math.cos(a)*.045,EY+.12+Math.sin(a)*.045,EZ-.02);}
 });
 return g;};}
function conEstrellas(base){return function(c){var g=base(c);
 [-1,1].forEach(function(s){
  octa(g,.04,0xffd700,s*.32,EY+.12,EZ-.02);
  octa(g,.03,0xffffff,s*.26,EY+.1,EZ-.02);
 });
 return g;};}
function conLed(base){return function(c){var g=base(c);
 var led=new T.MeshStandardMaterial({color:0x00ffcc,roughness:.3});
 [-.2,.2].forEach(function(x){box(g,.3,.02,.02,led,x,EY+.11,EZ-.01);});
 return g;};}
function conBigote(base){return function(c){var g=base(c);
 var m=M(0x222222);
 [-1,1].forEach(function(s){
  cyl(g,.02,.02,.14,6,m,s*.06,EY-.13,EZ-.03,0,0,s*.5);
 });
 return g;};}
// ---- catálogo: 83 lentes ----
var L=[
// A. Clásicos y lectura (22)
{id:'lente_sol_clasico',nom:'Lentes de sol clásicos',b:function(c){return aros(c,rectR(.32,.22,.07,.035),0x111111,0x111111);}},
{id:'lente_aviador_plata',nom:'Lentes aviador plateados',b:function(c){return aros(c,aviadorM(espejoMat(0x66aaff)),0xcccccc);}},
{id:'lente_aviador_oro_rosa',nom:'Lentes aviador oro rosa',b:function(c){return aros(c,aviadorM(espejoMat(0xff99aa)),0xe0a387);}},
{id:'lente_redondo_dorado',nom:'Lentes redondos dorados',b:function(c){return aros(c,redondo(.13,.014),0xd4af37,0x88aaff);}},
{id:'lente_redondo_negro',nom:'Lentes redondos negros',b:function(c){return aros(c,redondo(.13,.02),0x111111,0x222222);}},
{id:'lente_redondo_blanco',nom:'Lentes redondos blancos',b:function(c){return aros(c,redondo(.12,.016),0xffffff,0xffffff);}},
{id:'lente_redondo_azul',nom:'Lentes redondos azules',b:function(c){return aros(c,redondo(.13,.018),0x2244aa,0x4488ff);}},
{id:'lente_redondo_rosa',nom:'Lentes redondos rosas',b:function(c){return aros(c,redondo(.13,.018),0xcc5599,0xff99cc);}},
{id:'lente_redondo_verde',nom:'Lentes redondos verdes',b:function(c){return aros(c,redondo(.13,.018),0x228833,0x66dd88);}},
{id:'lente_cuadrado_grande',nom:'Lentes cuadrados grandes',b:function(c){return aros(c,cuadro(.36,.26,.04),0x222222,0x333333);}},
{id:'lente_cuadrado_pequeno',nom:'Lentes cuadrados pequeños',b:function(c){return aros(c,cuadro(.24,.16,.03),0x444444,0xffffff);}},
{id:'lente_rectangular',nom:'Lentes rectangulares',b:function(c){return aros(c,rectR(.36,.18,.05,.03),0x222222,0x88aaff);}},
{id:'lente_rectangular_delgado',nom:'Lentes rectangulares delgados',b:function(c){return aros(c,rectR(.34,.14,.05,.02),0x666666,0xffffff);}},
{id:'lente_ovalado',nom:'Lentes ovalados',b:function(c){return aros(c,elip(.32,.22,.03),0x333333,0x88aaff);}},
{id:'lente_ovalado_grande',nom:'Lentes ovalados grandes',b:function(c){return aros(c,elip(.36,.26,.035),0x111111,0x111111);}},
{id:'lente_lectura',nom:'Lentes de lectura',b:function(c){return aros(c,rectR(.28,.16,.05,.025),0x8b5a2b,lenteMat(0xffffff,.4,.15));}},
{id:'lente_lectura_redondo',nom:'Lentes de lectura redondos',b:function(c){return aros(c,redondo(.11,.014),0x8b5a2b,lenteMat(0xffffff,.4,.15));}},
{id:'lente_bifocal',nom:'Lentes bifocales',b:function(c){return aros(c,bifocalM(.3,.2),0x333333);}},
{id:'lente_progresivo',nom:'Lentes progresivos',b:function(c){return aros(c,progresivoM(.3,.2),0x333333);}},
{id:'lente_sin_montura',nom:'Lentes sin montura',b:function(c){return aros(c,sinMonturaM(.3,.2),0x888888,lenteMat(0xffffff,.45,.15));}},
{id:'lente_media_montura',nom:'Lentes de media montura',b:function(c){return aros(c,mediaMonturaM(.3,.2),0x333333,lenteMat(0xffffff,.45,.15));}},
{id:'lente_browline',nom:'Lentes browline',b:function(c){return aros(c,browlineM(.3,.2),0x222222,lenteMat(0xffffff,.45,.15));}},
// B. Formas (14)
{id:'lente_hexagonal',nom:'Lentes hexagonales',b:function(c){return aros(c,poli(6,.16,.03,0),0x333333,0x88aaff);}},
{id:'lente_octagonal',nom:'Lentes octagonales',b:function(c){return aros(c,poli(8,.16,.03,Math.PI/8),0xd4af37,0xffdd88);}},
{id:'lente_triangular',nom:'Lentes triangulares',b:function(c){return aros(c,poli(3,.17,.03,Math.PI/2),0x222222,0x88aaff);}},
{id:'lente_triangular_invertido',nom:'Lentes triangulares invertidos',b:function(c){return aros(c,poli(3,.17,.03,-Math.PI/2),0xcc2222,0xff5566);}},
{id:'lente_corazon',nom:'Lentes corazón',b:function(c){return aros(c,corazonM(.3,.26,.035),0xcc2222,0xff5566);}},
{id:'lente_corazon_rosa',nom:'Lentes corazón rosas',b:function(c){return aros(c,corazonM(.3,.26,.035),0xff88bb,0xffaacc);}},
{id:'lente_estrella',nom:'Lentes estrella',b:function(c){return aros(c,estrellaM(.17,.03),0xffd700,0x88aaff);}},
{id:'lente_estrella_dorada',nom:'Lentes estrella dorados',b:function(c){return aros(c,estrellaM(.17,.035),0xd4af37,espejoMat(0xffd700));}},
{id:'lente_luna',nom:'Lentes luna creciente',b:function(c){return aros(c,lunaM(.14),0xcccccc,0x99bbff);}},
{id:'lente_gota',nom:'Lentes de gota',b:function(c){return aros(c,gotaM(.28,.32,.03),0x8b5a2b,0x664422);}},
{id:'lente_gota_grande',nom:'Lentes de gota grandes',b:function(c){return aros(c,gotaM(.34,.38,.035),0x222222,0x111111);}},
{id:'lente_mariposa',nom:'Lentes mariposa',b:function(c){return aros(c,mariposaM(.32,.24,.03),0xaa44cc,0xcc88ff);}},
{id:'lente_ojo_gato_grande',nom:'Lentes ojo de gato grandes',b:function(c){return aros(c,gatoM(.34,.2,.035),0x111111,0x111111);}},
{id:'lente_ojo_gato_dorado',nom:'Lentes ojo de gato dorados',b:function(c){return aros(c,gatoM(.3,.18,.03),0xd4af37,0xffdd88);}},
// C. Materiales y colores (9)
{id:'lente_pasta_roja',nom:'Lentes de pasta roja',b:function(c){return aros(c,cuadro(.3,.22,.06),0xcc2222,0xff5566);}},
{id:'lente_pasta_blanca',nom:'Lentes de pasta blanca',b:function(c){return aros(c,cuadro(.3,.22,.06),0xffffff,lenteMat(0xffffff,.4,.15));}},
{id:'lente_pasta_tortuga',nom:'Lentes carey',b:function(c){return aros(c,cuadro(.3,.22,.05),0x8b5a2b,0xcc8833);}},
{id:'lente_madera',nom:'Lentes de madera',b:function(c){return aros(c,rectR(.3,.2,.05,.03),0x7a4a21,0x88aaff);}},
{id:'lente_bambu',nom:'Lentes de bambú',b:function(c){return aros(c,rectR(.3,.2,.05,.03),0xd8b878,lenteMat(0xffffff,.4,.15));}},
{id:'lente_transparente',nom:'Lentes transparentes',b:function(c){return aros(c,rectR(.3,.2,.05,.03),0xdddddd,lenteMat(0xffffff,.35,.1));}},
{id:'lente_neon_rosa',nom:'Lentes neón rosas',b:function(c){return aros(c,rectR(.3,.2,.05,.035),0xff2e88,0xff88bb);}},
{id:'lente_neon_verde',nom:'Lentes neón verdes',b:function(c){return aros(c,rectR(.3,.2,.05,.035),0x22ff66,0x88ffaa);}},
{id:'lente_neon_azul',nom:'Lentes neón azules',b:function(c){return aros(c,rectR(.3,.2,.05,.035),0x2288ff,0x88ccff);}},
// D. Espejo y tintados (9)
{id:'lente_espejo_azul',nom:'Lentes espejo azul',b:function(c){return aros(c,elip(.32,.22,.03),0x222222,espejoMat(0x4488ff));}},
{id:'lente_espejo_verde',nom:'Lentes espejo verde',b:function(c){return aros(c,elip(.32,.22,.03),0x222222,espejoMat(0x33cc66));}},
{id:'lente_espejo_rosa',nom:'Lentes espejo rosa',b:function(c){return aros(c,elip(.32,.22,.03),0x222222,espejoMat(0xff66aa));}},
{id:'lente_espejo_dorado',nom:'Lentes espejo dorado',b:function(c){return aros(c,elip(.32,.22,.03),0x111111,espejoMat(0xffd700));}},
{id:'lente_ahumado',nom:'Lentes ahumados',b:function(c){return aros(c,rectR(.32,.22,.06,.03),0x333333,0x555555);}},
{id:'lente_polarizado',nom:'Lentes polarizados',b:function(c){return aros(c,cuadro(.3,.2,.03),0x111111,0x111111);}},
{id:'lente_amarillo',nom:'Lentes amarillos de noche',b:function(c){return aros(c,rectR(.3,.2,.05,.03),0x333333,0xffdd33);}},
{id:'lente_naranja',nom:'Lentes naranja',b:function(c){return aros(c,rectR(.3,.2,.05,.03),0x333333,0xff8833);}},
{id:'lente_violeta',nom:'Lentes violeta',b:function(c){return aros(c,rectR(.3,.2,.05,.03),0x333333,0xaa66ff);}},
// E. Diversión (6)
{id:'lente_pixel',nom:'Lentes pixel',b:pixel(0x111111)},
{id:'lente_pixel_blanco',nom:'Lentes pixel blancos',b:pixel(0xffffff)},
{id:'lente_3d',nom:'Lentes 3D anaglifo',b:anaglifo()},
{id:'lente_3d_cine',nom:'Lentes 3D de cine',b:function(c){return aros(c,rectR(.3,.2,.06,.03),0x888888,0x444444);}},
{id:'lente_con_bigote',nom:'Lentes con bigote',b:conBigote(baseRect(0x222222,0x88aaff))},
{id:'lente_parche',nom:'Lentes con parche pirata',b:parche()},
// F. Tech y deporte (12)
{id:'lente_vr',nom:'Visor de realidad virtual',b:vrBox(false)},
{id:'lente_vr_led',nom:'Visor VR con luces LED',b:vrBox(true)},
{id:'lente_visor_cyber',nom:'Visor cyber neón',b:visorBand(0x222222,0x00ffcc)},
{id:'lente_visor_espejo',nom:'Visor espejo dorado',b:visorBand(0xd4af37,0xffd700)},
{id:'lente_deportivo',nom:'Lentes deportivos',b:deportivo(0x111111,0x222222)},
{id:'lente_ciclismo',nom:'Lentes de ciclismo',b:deportivo(0x222222,0xffcc00)},
{id:'lente_esqui',nom:'Goggles de esquí',b:esqui(0xcc2222,0x66ccff)},
{id:'lente_buceo',nom:'Máscara de buceo',b:buceo(0x2266aa,0x99ddff)},
{id:'lente_natacion',nom:'Goggles de natación',b:natacion(0x22aaff)},
{id:'lente_soldador',nom:'Goggles de soldador',b:soldador()},
{id:'lente_seguridad',nom:'Lentes de seguridad',b:seguridad()},
{id:'lente_laboratorio',nom:'Goggles de laboratorio',b:laboratorio()},
// G. Con extras (11)
{id:'lente_con_cadena',nom:'Lentes con cadena',b:conCadena(baseRedondo(0x333333,0x88aaff))},
{id:'lente_con_cordon',nom:'Lentes con cordón deportivo',b:conCordon(baseRect(0x222222,0x88aaff))},
{id:'lente_flip',nom:'Lentes abatibles',b:flipUp()},
{id:'lente_clip',nom:'Lentes con clip solar',b:clipOn()},
{id:'lente_con_gemas',nom:'Lentes con gemas',b:conGemas(baseRect(0x333333,0x88aaff))},
{id:'lente_con_puas',nom:'Lentes con púas',b:conPuas(baseRect(0x111111,0x111111))},
{id:'lente_con_flores',nom:'Lentes con flores',b:conFlores(baseRedondo(0x228833,0x88ffaa))},
{id:'lente_con_estrellas',nom:'Lentes con estrellas',b:conEstrellas(baseRect(0x222244,0x88aaff))},
{id:'lente_led',nom:'Lentes con tira LED',b:conLed(baseRect(0x111111,0x111111))},
{id:'lente_steampunk',nom:'Goggles steampunk de latón',b:steampunk(0xb08d57)},
{id:'lente_steampunk_cobre',nom:'Goggles steampunk de cobre',b:steampunk(0xb87333)}
];
var out=[];
L.forEach(function(o){out.push({id:o.id,nom:o.nom,cat:'lentes',ancla:'cabeza',build:o.b});});
window.CATALOGO_LENTES=out;
})();
