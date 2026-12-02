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
var WX=-.5, WY=.32; /* centro de la muñeca izquierda, coords de persona (igual que 'reloj' en accesorios.js) */
var ORO=0xd4af37, PLATA=0xdddddd, NEGRO=0x1a1a1a, BLANCO=0xffffff;
function cv(v,c){return v==='ropa'?c.ropa:v==='ropa2'?c.ropa2:v;}

/* ---------- caja ---------- */
function caja(g, forma, R, h, col){
  var z=-.075;
  if(forma==='cuadrada') return box(g,R*2,R*2,h,col,WX,WY,z);
  if(forma==='rect') return box(g,R*1.7,R*2.2,h,col,WX,WY,z);
  if(forma==='oct') return cyl(g,R,R,h,8,col,WX,WY,z,Math.PI/2);
  if(forma==='hex') return cyl(g,R,R,h,6,col,WX,WY,z,Math.PI/2);
  if(forma==='tri') return cyl(g,R,R,h,3,col,WX,WY,z,Math.PI/2);
  if(forma==='oval'){var s=new T.Shape();s.absellipse(0,0,R*.85,R*1.15,0,Math.PI*2);return mesh(g,new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false}),col,WX,WY,z-h/2);}
  if(forma==='tonel'){var m=cyl(g,R,R,h,8,col,WX,WY,z,Math.PI/2);m.scale.set(1,1,1.35);return m;}
  return cyl(g,R,R,h,20,col,WX,WY,z,Math.PI/2); /* redonda */
}

/* ---------- carátula ---------- */
function disco(g, r, col, z){return cyl(g,r,r,.012,20,col,WX,WY,z,Math.PI/2);}
function marcas(g, r, col, z){
  for(var k=0;k<12;k++){var a=k/12*Math.PI*2;
    box(g,.008,(k%3===0)?.03:.018,.004,col,WX+Math.sin(a)*(r-.012),WY+Math.cos(a)*(r-.012),z);}
}
function manecilla(g, ang, len, w, col, z){
  var mx=WX+Math.sin(ang)*len/2, my=WY+Math.cos(ang)*len/2;
  box(g,w,len,.004,col,mx,my,z,0,0,-ang);
}
function caraAnalogica(g, r, colCara, colMarc, h1, h2){
  disco(g, r, colCara, -.098);
  marcas(g, r, colMarc, -.105);
  manecilla(g, h1==null?1.8:h1, r*.5, .01, NEGRO, -.108);
  manecilla(g, h2==null?4.2:h2, r*.75, .007, NEGRO, -.108);
  sph(g,.008,NEGRO,WX,WY,-.11,6,4);
}
function caraDigital(g, r, colPant, colDig){
  box(g,r*1.5,r*.9,.012,colPant,WX,WY,-.104);
  for(var k=0;k<4;k++) box(g,.05,.09,.004,colDig,WX+(k-1.5)*.075,WY,-.112);
  box(g,.012,.012,.004,colDig,WX-.01,WY,-.112);
}
function caraSmart(g, r, colPant){
  box(g,r*1.5,r*2,.015,colPant,WX,WY,-.104);
  box(g,r*1.1,r*1.6,.004,0x223344,WX,WY,-.113);
  box(g,.06,.06,.004,0x66ccff,WX,WY+r*.4,-.115);
  box(g,.05,.05,.004,0xff5566,WX-r*.35,WY-r*.6,-.115);
  box(g,.05,.05,.004,0x66ff99,WX+r*.35,WY-r*.6,-.115);
}
function caraEsqueleto(g, r){
  var vid=new T.MeshStandardMaterial({color:0x88aaff,roughness:.2,transparent:true,opacity:.45});
  cyl(g,r,r,.01,20,vid,WX,WY,-.098,Math.PI/2);
  tor(g,r*.45,.012,ORO,WX,WY,-.102);
  for(var k=0;k<4;k++){var a=k/4*Math.PI*2+.4;box(g,.01,r*.7,.006,ORO,WX+Math.sin(a)*r*.2,WY+Math.cos(a)*r*.2,-.102,0,0,-a);}
  sph(g,.012,ORO,WX,WY,-.104,6,4);
  marcas(g, r, ORO, -.105);
}
function caraCrono(g, r, colCara, colMarc){
  caraAnalogica(g, r, colCara, colMarc, 1.8, 4.2);
  [[0,.45],[-.42,-.3],[.42,-.3]].forEach(function(p){
    cyl(g,r*.2,r*.2,.008,12,0xeeeeee,WX+p[0]*r,WY+p[1]*r,-.104,Math.PI/2);
    box(g,.006,r*.16,.003,NEGRO,WX+p[0]*r,WY+p[1]*r,-.108,0,0,.7);
  });
}
function caraLunar(g, r, colCara, colMarc){
  caraAnalogica(g, r, colCara, colMarc, 2.5, 5.1);
  cyl(g,r*.28,r*.28,.008,16,0x0a0a2a,WX,WY+r*.5,-.104,Math.PI/2);
  sph(g,r*.12,0xfff8dc,WX+r*.1,WY+r*.55,-.108,8,6);
  sph(g,.006,0xffffff,WX-r*.12,WY+r*.6,-.108,6,4);
  sph(g,.006,0xffffff,WX-r*.05,WY+r*.42,-.108,6,4);
}
function caraGMT(g, r, colCara, colMarc){
  caraAnalogica(g, r, colCara, colMarc, 1.2, 3.9);
  tor(g,r+.008,.008,0x2244aa,WX,WY,-.1,0,0,0,Math.PI);
  tor(g,r+.008,.008,0xcc2222,WX,WY,-.1,0,0,Math.PI,Math.PI);
  manecilla(g, 5.5, r*.9, .005, 0xcc2222, -.109);
}
function caraBuceo(g, r, colCara){
  disco(g, r, colCara, -.098);
  [[0,1],[1,0],[0,-1],[-1,0]].forEach(function(p){box(g,.02,.04,.005,0xccff66,WX+p[0]*(r-.02),WY+p[1]*(r-.02),-.105);});
  for(var k=1;k<12;k++){if(k%3===0)continue;var a=k/12*Math.PI*2;sph(g,.008,0xccff66,WX+Math.sin(a)*(r-.015),WY+Math.cos(a)*(r-.015),-.105,6,4);}
  manecilla(g, 1.2, r*.5, .012, 0xccff66, -.108);
  manecilla(g, 3.9, r*.8, .009, 0xccff66, -.108);
  tor(g,r+.006,.01,NEGRO,WX,WY,-.097);
  for(var j=0;j<12;j++){var b=j/12*Math.PI*2;box(g,.008,.012,.01,PLATA,WX+Math.sin(b)*(r+.006),WY+Math.cos(b)*(r+.006),-.097);}
}
function caraPiloto(g, r, colCara, colMarc){
  caraAnalogica(g, r, colCara, colMarc, 2.2, 4.8);
  mesh(g,new T.ConeGeometry(.02,.035,3),0xffd700,WX,WY+r*.75,-.106);
}
function caraCampo(g, r, colCara){
  disco(g, r, colCara, -.098);
  for(var k=0;k<12;k++){var a=k/12*Math.PI*2;box(g,.01,.02,.004,NEGRO,WX+Math.sin(a)*(r-.012),WY+Math.cos(a)*(r-.012),-.105);}
  for(var k=0;k<12;k++){var a=k/12*Math.PI*2;box(g,.006,.012,.003,0x666666,WX+Math.sin(a)*(r*.68),WY+Math.cos(a)*(r*.68),-.105);}
  manecilla(g, 2.0, r*.5, .01, NEGRO, -.108);
  manecilla(g, 4.5, r*.78, .007, NEGRO, -.108);
}
function caraVestir(g, r, colCara){
  disco(g, r, colCara, -.098);
  [[0,1],[1,0],[0,-1],[-1,0]].forEach(function(p){sph(g,.007,NEGRO,WX+p[0]*(r-.015),WY+p[1]*(r-.015),-.105,6,4);});
  manecilla(g, 1.5, r*.55, .006, NEGRO, -.108);
  manecilla(g, 3.5, r*.8, .005, NEGRO, -.108);
}
function caraModa(g, r, colCara){
  disco(g, r, colCara, -.098);
  for(var k=0;k<8;k++){var a=k/8*Math.PI*2;oct(g,.012,0xffffff,WX+Math.sin(a)*(r-.015),WY+Math.cos(a)*(r-.015),-.105);}
  manecilla(g, 2.8, r*.5, .008, 0xcc2277, -.108);
  manecilla(g, 5.2, r*.75, .006, 0xcc2277, -.108);
}
function caraSolar(g, r, colCara){
  disco(g, r, colCara, -.098);
  for(var k=0;k<8;k++){var a=k/8*Math.PI*2;box(g,.006,r*.75,.003,0x999999,WX+Math.sin(a)*r*.4,WY+Math.cos(a)*r*.4,-.1,0,0,-a);}
  marcas(g, r, NEGRO, -.105);
  manecilla(g, 1.9, r*.5, .01, NEGRO, -.108);
  manecilla(g, 4.1, r*.78, .007, NEGRO, -.108);
}
function caraAlarma(g, r){
  caraDigital(g, r, NEGRO, 0x66ff99);
  mesh(g,new T.ConeGeometry(.02,.03,8),0xffd700,WX+r*.55,WY+r*.55,-.1,0,0,-.6);
}
function caraBrujula(g, r){
  disco(g, r, 0x1a2f1a, -.098);
  [[0,1,0xcc2222,0],[1,0,0xffffff,-Math.PI/2],[0,-1,0xffffff,Math.PI],[-1,0,0xffffff,Math.PI/2]].forEach(function(p){
    mesh(g,new T.ConeGeometry(.018,.05,4),p[2],WX+p[0]*r*.45,WY+p[1]*r*.45,-.106,0,0,p[3]);
  });
  sph(g,.01,ORO,WX,WY,-.108,6,4);
}
function caraAltimetro(g, r){
  disco(g, r, 0x111122, -.098);
  manecilla(g, 5.0, r*.85, .008, 0xff5533, -.108);
  cyl(g,r*.25,r*.25,.008,12,0x333344,WX,WY-r*.35,-.104,Math.PI/2);
  box(g,.005,r*.2,.003,0xffffff,WX,WY-r*.35,-.108,0,0,.5);
  marcas(g, r, 0xffffff, -.105);
}
function caraHibrido(g, r, colCara, colMarc){
  caraAnalogica(g, r, colCara, colMarc, 2.0, 4.4);
  box(g,r*.5,r*.28,.004,NEGRO,WX,WY-r*.45,-.106);
  box(g,r*.3,r*.14,.004,0x66ff99,WX,WY-r*.45,-.108);
}
function caraCalc(g, r){
  box(g,r*1.5,r*.9,.012,NEGRO,WX,WY+r*.3,-.104);
  for(var k=0;k<4;k++) box(g,.05,.08,.004,0x66ff99,WX+(k-1.5)*.075,WY+r*.3,-.112);
  for(var i=0;i<3;i++)for(var j=0;j<3;j++) box(g,.07,.05,.004,0xcccccc,WX+(j-1)*.09,WY-r*.35-i*.09,-.112);
}
function caraLED(g, r){
  box(g,r*1.5,r*.9,.012,0x0a0a0a,WX,WY,-.104);
  for(var k=0;k<4;k++){var x=WX+(k-1.5)*.075;box(g,.05,.03,.004,0xff2222,x,WY+.03,-.112);box(g,.05,.03,.004,0xff2222,x,WY-.03,-.112);}
}
var CARAS={
  analogica:function(g,r,cc,cm){caraAnalogica(g,r,cc,cm);},
  digital:function(g,r,cc,cm){caraDigital(g,r,NEGRO,0x66ff99);},
  smart:function(g,r,cc,cm){caraSmart(g,r,NEGRO);},
  esqueleto:function(g,r,cc,cm){caraEsqueleto(g,r);},
  crono:function(g,r,cc,cm){caraCrono(g,r,cc,cm);},
  lunar:function(g,r,cc,cm){caraLunar(g,r,cc,cm);},
  gmt:function(g,r,cc,cm){caraGMT(g,r,cc,cm);},
  buceo:function(g,r,cc,cm){caraBuceo(g,r,cc);},
  piloto:function(g,r,cc,cm){caraPiloto(g,r,cc,cm);},
  campo:function(g,r,cc,cm){caraCampo(g,r,cc);},
  vestir:function(g,r,cc,cm){caraVestir(g,r,cc);},
  moda:function(g,r,cc,cm){caraModa(g,r,cc);},
  solar:function(g,r,cc,cm){caraSolar(g,r,cc);},
  alarma:function(g,r,cc,cm){caraAlarma(g,r);},
  brujula:function(g,r,cc,cm){caraBrujula(g,r);},
  altimetro:function(g,r,cc,cm){caraAltimetro(g,r);},
  hibrido:function(g,r,cc,cm){caraHibrido(g,r,cc,cm);},
  calc:function(g,r,cc,cm){caraCalc(g,r);},
  led:function(g,r,cc,cm){caraLED(g,r);}
};

/* ---------- correa ---------- */
var CORREAS={
  cuero:function(g,c1,c2){
    tor(g,.075,.022,c1,WX,WY,0,Math.PI/2);
    box(g,.05,.03,.015,c2,WX,WY,-.082);
    box(g,.035,.12,.012,c1,WX,WY-.13,-.02,0,0,.08);
  },
  metal:function(g,c1,c2){
    for(var k=0;k<10;k++){var a=k/10*Math.PI*2;
      box(g,.032,.05,.014,c1,WX+Math.sin(a)*.078,WY,Math.cos(a)*.078,0,a,0);}
  },
  goma:function(g,c1,c2){tor(g,.078,.03,c1,WX,WY,0,Math.PI/2);},
  nato:function(g,c1,c2){
    tor(g,.075,.02,c1,WX,WY+.022,0,Math.PI/2);
    tor(g,.075,.02,c1,WX,WY-.022,0,Math.PI/2);
    box(g,.03,.1,.01,c2,WX,WY,-.078);
    box(g,.03,.1,.01,c2,WX,WY,.078);
  },
  malla:function(g,c1,c2){
    tor(g,.075,.02,c1,WX,WY,0,Math.PI/2,0,0,0,null,32);
    for(var k=0;k<8;k++){var a=k/8*Math.PI*2;sph(g,.008,PLATA,WX+Math.sin(a)*.075,WY,Math.cos(a)*.075,6,4);}
  },
  brazalete:function(g,c1,c2){
    mesh(g,new T.CylinderGeometry(.082,.082,.06,16,1,true),c1,WX,WY,0);
  },
  cadena:function(g,c1,c2){
    for(var k=0;k<12;k++){var a=k/12*Math.PI*2;sph(g,.014,c1,WX+Math.sin(a)*.078,WY,Math.cos(a)*.078,6,4);}
  },
  tela:function(g,c1,c2){
    tor(g,.075,.024,c1,WX,WY,0,Math.PI/2);
    tor(g,.075,.008,c2,WX,WY+.012,0,Math.PI/2);
    tor(g,.075,.008,c2,WX,WY-.012,0,Math.PI/2);
  },
  silicona:function(g,c1,c2){
    tor(g,.08,.032,c1,WX,WY,0,Math.PI/2);
    for(var k=0;k<6;k++){var a=k/6*Math.PI*2;sph(g,.007,NEGRO,WX+Math.sin(a)*.08,WY,Math.cos(a)*.08,6,4);}
  },
  ninguna:function(g,c1,c2){ /* cadena de bolsillo colgando */
    tor(g,.03,.007,c1,WX,WY-.14,0);
    tor(g,.025,.006,c1,WX,WY-.18,0);
    sph(g,.012,c1,WX,WY-.21,0,6,4);
  }
};

/* ---------- extras ---------- */
function corona(g, R, col, grande){
  var r=grande?.022:.014;
  cyl(g,r,r,.02,10,col,WX+R+.012,WY,-.075,0,0,Math.PI/2);
}
function pulsadores(g, R, col){
  cyl(g,.008,.008,.015,8,col,WX+R+.008,WY+.035,-.075,0,0,Math.PI/2);
  cyl(g,.008,.008,.015,8,col,WX+R+.008,WY-.035,-.075,0,0,Math.PI/2);
}
function bisel(g, R, col){tor(g,R+.004,.009,col,WX,WY,-.096);}
function gemas(g, R){
  for(var k=0;k<8;k++){var a=k/8*Math.PI*2;oct(g,.011,0xffffff,WX+Math.sin(a)*(R+.004),WY+Math.cos(a)*(R+.004),-.098);}
}
function asas(g, R, col){
  box(g,.025,.03,.05,col,WX-.035,WY+R+.005,-.04);
  box(g,.025,.03,.05,col,WX+.035,WY+R+.005,-.04);
  box(g,.025,.03,.05,col,WX-.035,WY-R-.005,-.04);
  box(g,.025,.03,.05,col,WX+.035,WY-R-.005,-.04);
}
function tacometro(g, R){
  tor(g,R+.012,.006,NEGRO,WX,WY,-.097);
  for(var k=0;k<12;k++){var a=k/12*Math.PI*2;box(g,.006,.012,.006,PLATA,WX+Math.sin(a)*(R+.012),WY+Math.cos(a)*(R+.012),-.097);}
}

/* ---------- constructor ---------- */
function reloj(c, o){
  var g=G();
  var R=o.R||.075, h=o.h||.04;
  caja(g, o.caja, R, h, cv(o.colCaja,c));
  CARAS[o.cara](g, R, cv(o.colCara,c), o.colMarc==null?NEGRO:o.colMarc);
  CORREAS[o.correa](g, cv(o.colCorrea,c), o.colCorrea2==null?ORO:cv(o.colCorrea2,c));
  if(o.corona) corona(g, R, PLATA, o.corona==='grande');
  if(o.pulsadores) pulsadores(g, R, PLATA);
  if(o.bisel) bisel(g, R, o.colBisel==null?PLATA:o.colBisel);
  if(o.gemas) gemas(g, R);
  if(o.asas) asas(g, R, cv(o.colCaja,c));
  if(o.tacometro) tacometro(g, R);
  return g;
}

/* ---------- catálogo: 50 relojes ---------- */
var R=[
{id:'reloj_analogico_clasico',nom:'Reloj analógico clásico',o:{caja:'redonda',cara:'analogica',correa:'cuero',colCaja:0x8b5a2b,colCara:0xffffff,colCorrea:0x6b4423,colCorrea2:ORO,corona:1,asas:1}},
{id:'reloj_digital_retro',nom:'Reloj digital retro',o:{caja:'cuadrada',cara:'digital',correa:'goma',colCaja:NEGRO,colCara:NEGRO,colCorrea:NEGRO,pulsadores:1}},
{id:'reloj_inteligente',nom:'Reloj inteligente',o:{caja:'rect',cara:'smart',correa:'silicona',colCaja:NEGRO,colCara:NEGRO,colCorrea:NEGRO,corona:1}},
{id:'reloj_cronografo_deportivo',nom:'Cronógrafo deportivo',o:{caja:'redonda',cara:'crono',correa:'metal',colCaja:PLATA,colCara:0xffffff,colCorrea:PLATA,pulsadores:1,tacometro:1}},
{id:'reloj_buceo',nom:'Reloj de buceo',o:{caja:'redonda',cara:'buceo',correa:'goma',colCaja:PLATA,colCara:0x0a2a5a,colCorrea:NEGRO,bisel:1,corona:1}},
{id:'reloj_vestir_oro',nom:'Reloj de vestir dorado',o:{caja:'redonda',cara:'vestir',correa:'cuero',colCaja:ORO,colCara:0xfff8dc,colCorrea:NEGRO,colCorrea2:ORO,corona:1,h:.025}},
{id:'reloj_piloto',nom:'Reloj de piloto',o:{caja:'redonda',cara:'piloto',correa:'cuero',colCaja:PLATA,colCara:NEGRO,colCorrea:0x6b4423,corona:'grande'}},
{id:'reloj_campo',nom:'Reloj de campo',o:{caja:'redonda',cara:'campo',correa:'tela',colCaja:0x556b2f,colCara:0xfff8dc,colCorrea:0x556b2f,colCorrea2:0x8b9a5b}},
{id:'reloj_lujo_diamantes',nom:'Reloj de lujo con diamantes',o:{caja:'oct',cara:'moda',correa:'metal',colCaja:ORO,colCara:0xffffff,colCorrea:ORO,gemas:1,corona:1}},
{id:'reloj_esqueleto',nom:'Reloj esqueleto',o:{caja:'redonda',cara:'esqueleto',correa:'cuero',colCaja:PLATA,colCara:0xffffff,colCorrea:NEGRO,corona:1}},
{id:'reloj_fase_lunar',nom:'Reloj fase lunar',o:{caja:'redonda',cara:'lunar',correa:'cuero',colCaja:0x2244aa,colCara:0x0a0a2a,colCorrea:0x2244aa,corona:1}},
{id:'reloj_gmt',nom:'Reloj GMT',o:{caja:'redonda',cara:'gmt',correa:'nato',colCaja:PLATA,colCara:NEGRO,colCorrea:0x2244aa,colCorrea2:0xcc2222,corona:1}},
{id:'reloj_carreras',nom:'Reloj de carreras',o:{caja:'redonda',cara:'crono',correa:'goma',colCaja:0xcc2222,colCara:0xffffff,colCorrea:0xcc2222,pulsadores:1,tacometro:1}},
{id:'reloj_tourbillon',nom:'Reloj tourbillon',o:{caja:'oct',cara:'esqueleto',correa:'metal',colCaja:ORO,colCara:0xffffff,colCorrea:ORO,corona:1}},
{id:'reloj_solar',nom:'Reloj solar',o:{caja:'redonda',cara:'solar',correa:'tela',colCaja:PLATA,colCara:0x2a5a2a,colCorrea:0x8b8b6b,colCorrea2:0x556b2f}},
{id:'reloj_alarma_digital',nom:'Reloj digital con alarma',o:{caja:'cuadrada',cara:'alarma',correa:'goma',colCaja:NEGRO,colCara:NEGRO,colCorrea:0x333333,pulsadores:1}},
{id:'reloj_brujula',nom:'Reloj brújula',o:{caja:'redonda',cara:'brujula',correa:'cuero',colCaja:0x8b6b3a,colCara:0x1a2f1a,colCorrea:0x6b4423,corona:'grande'}},
{id:'reloj_altimetro',nom:'Reloj altímetro',o:{caja:'redonda',cara:'altimetro',correa:'goma',colCaja:NEGRO,colCara:0x111122,colCorrea:0x333333,corona:1}},
{id:'reloj_calculadora',nom:'Reloj calculadora',o:{caja:'rect',cara:'calc',correa:'goma',colCaja:0x888888,colCara:NEGRO,colCorrea:NEGRO,pulsadores:1}},
{id:'reloj_led_rojo',nom:'Reloj LED rojo',o:{caja:'cuadrada',cara:'led',correa:'metal',colCaja:NEGRO,colCara:0x0a0a0a,colCorrea:PLATA}},
{id:'reloj_brazalete_oro',nom:'Reloj brazalete dorado',o:{caja:'redonda',cara:'analogica',correa:'brazalete',colCaja:ORO,colCara:0xfff8dc,colCorrea:ORO,corona:1}},
{id:'reloj_malla_milanesa',nom:'Reloj de malla milanesa',o:{caja:'redonda',cara:'analogica',correa:'malla',colCaja:PLATA,colCara:0xffffff,colCorrea:PLATA,corona:1}},
{id:'reloj_cadena_plata',nom:'Reloj de cadena de plata',o:{caja:'redonda',cara:'analogica',correa:'cadena',colCaja:PLATA,colCara:0xffffff,colCorrea:PLATA}},
{id:'reloj_nato_rayas',nom:'Reloj NATO a rayas',o:{caja:'redonda',cara:'analogica',correa:'nato',colCaja:PLATA,colCara:0xffffff,colCorrea:0x2244aa,colCorrea2:0xffffff,corona:1}},
{id:'reloj_silicona_deportiva',nom:'Reloj de silicona deportiva',o:{caja:'redonda',cara:'analogica',correa:'silicona',colCaja:NEGRO,colCara:0xffffff,colCorrea:0x2266cc}},
{id:'reloj_tela_casual',nom:'Reloj de tela casual',o:{caja:'redonda',cara:'analogica',correa:'tela',colCaja:PLATA,colCara:0xffffff,colCorrea:0x888888,colCorrea2:0xcc2222,corona:1}},
{id:'reloj_acero_clasico',nom:'Reloj clásico de acero',o:{caja:'redonda',cara:'analogica',correa:'metal',colCaja:PLATA,colCara:0xffffff,colCorrea:PLATA,corona:1,asas:1}},
{id:'reloj_goma_negra',nom:'Reloj de goma negra',o:{caja:'redonda',cara:'analogica',correa:'goma',colCaja:NEGRO,colCara:0xffffff,colCorrea:NEGRO}},
{id:'reloj_cuadrado_acero',nom:'Reloj cuadrado de acero',o:{caja:'cuadrada',cara:'analogica',correa:'metal',colCaja:PLATA,colCara:0xffffff,colCorrea:PLATA,corona:1}},
{id:'reloj_rectangular_vestir',nom:'Reloj rectangular de vestir',o:{caja:'rect',cara:'vestir',correa:'cuero',colCaja:ORO,colCara:0xfff8dc,colCorrea:0x3a2414,corona:1,h:.025}},
{id:'reloj_octagonal_acero',nom:'Reloj octagonal de acero',o:{caja:'oct',cara:'analogica',correa:'metal',colCaja:PLATA,colCara:0xffffff,colCorrea:PLATA,corona:1}},
{id:'reloj_hexagonal',nom:'Reloj hexagonal',o:{caja:'hex',cara:'analogica',correa:'goma',colCaja:NEGRO,colCara:0xffffff,colCorrea:0x333333,corona:1}},
{id:'reloj_triangular',nom:'Reloj triangular',o:{caja:'tri',cara:'analogica',correa:'cuero',colCaja:PLATA,colCara:0xffffff,colCorrea:0x6b4423}},
{id:'reloj_ovalado',nom:'Reloj ovalado',o:{caja:'oval',cara:'analogica',correa:'cuero',colCaja:ORO,colCara:0xfff8dc,colCorrea:0x6b4423,corona:1}},
{id:'reloj_tonel',nom:'Reloj caja tonel',o:{caja:'tonel',cara:'analogica',correa:'metal',colCaja:PLATA,colCara:0xffffff,colCorrea:PLATA,corona:1}},
{id:'reloj_digital_deportivo',nom:'Reloj digital deportivo',o:{caja:'rect',cara:'digital',correa:'silicona',colCaja:NEGRO,colCara:NEGRO,colCorrea:0x2266cc,pulsadores:1}},
{id:'reloj_smart_deportivo',nom:'Reloj smart deportivo',o:{caja:'rect',cara:'smart',correa:'goma',colCaja:NEGRO,colCara:NEGRO,colCorrea:0xcc2222,corona:1}},
{id:'reloj_crono_cuadrado',nom:'Reloj cronógrafo cuadrado',o:{caja:'cuadrada',cara:'crono',correa:'metal',colCaja:PLATA,colCara:0xffffff,colCorrea:PLATA,pulsadores:1}},
{id:'reloj_buceo_profundo',nom:'Reloj de buceo profundo',o:{caja:'redonda',cara:'buceo',correa:'nato',colCaja:NEGRO,colCara:0x0a2a5a,colCorrea:NEGRO,colCorrea2:0xffd700,bisel:1,corona:1}},
{id:'reloj_gmt_acero',nom:'Reloj GMT de acero',o:{caja:'redonda',cara:'gmt',correa:'metal',colCaja:PLATA,colCara:NEGRO,colCorrea:PLATA,corona:1}},
{id:'reloj_lunar_oro',nom:'Reloj lunar dorado',o:{caja:'redonda',cara:'lunar',correa:'metal',colCaja:ORO,colCara:0x0a0a2a,colCorrea:ORO,corona:1}},
{id:'reloj_esqueleto_deportivo',nom:'Reloj esqueleto deportivo',o:{caja:'redonda',cara:'esqueleto',correa:'goma',colCaja:NEGRO,colCara:0xffffff,colCorrea:0xcc2222,corona:1}},
{id:'reloj_moda_rosa',nom:'Reloj de moda rosa',o:{caja:'redonda',cara:'moda',correa:'silicona',colCaja:0xff88bb,colCara:0xfff0f5,colCorrea:0xff88bb,gemas:1}},
{id:'reloj_digital_neon',nom:'Reloj digital neón',o:{caja:'redonda',cara:'digital',correa:'silicona',colCaja:NEGRO,colCara:NEGRO,colCorrea:0x33ff66}},
{id:'reloj_solar_campo',nom:'Reloj solar de campo',o:{caja:'redonda',cara:'solar',correa:'nato',colCaja:0x556b2f,colCara:0x2a5a2a,colCorrea:0x556b2f,colCorrea2:0x8b8b6b}},
{id:'reloj_bolsillo_cadena',nom:'Reloj de bolsillo con cadena',o:{caja:'redonda',cara:'analogica',correa:'ninguna',colCaja:ORO,colCara:0xfff8dc,colCorrea:ORO,R:.09,corona:'grande'}},
{id:'reloj_doble_hora',nom:'Reloj de doble hora',o:{caja:'redonda',cara:'gmt',correa:'cuero',colCaja:PLATA,colCara:0xffffff,colCorrea:0x3a2414,corona:1}},
{id:'reloj_minimalista',nom:'Reloj minimalista',o:{caja:'redonda',cara:'vestir',correa:'malla',colCaja:PLATA,colCara:0xffffff,colCorrea:PLATA,h:.025}},
{id:'reloj_tactico',nom:'Reloj táctico',o:{caja:'redonda',cara:'campo',correa:'goma',colCaja:NEGRO,colCara:0x1a2f1a,colCorrea:NEGRO,corona:'grande'}},
{id:'reloj_hibrido',nom:'Reloj híbrido',o:{caja:'redonda',cara:'hibrido',correa:'metal',colCaja:PLATA,colCara:0xffffff,colCorrea:PLATA,corona:1}}
];
var out=[];
R.forEach(function(e){out.push({id:e.id,nom:e.nom,cat:'reloj',ancla:'persona',build:function(c){return reloj(c,e.o);}});});
window.CATALOGO_RELOJES=out;
})();
