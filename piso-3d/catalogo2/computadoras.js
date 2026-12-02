/* Catálogo de COMPUTADORAS para personalizar los escritorios del piso 3D.
   Estilo del catálogo existente (catalogo/accesorios.js): IIFE, THREE global,
   low-poly, MeshStandardMaterial flatShading, geometría 100% original.
   Ideas de variedad tomadas de juegos de gestión/oficina (Roblox "Build an
   Office", The Sims, Animal Crossing, Office Simulator): escritorios gamer
   de varios monitores, PC con pantalla personalizable, upgrades de equipo.
   NUNCA se copió código ni assets de ningún juego.

   API DE ANCLAJE (igual que los 13 objetos desbloqueables tipo 'esc' del
   simulador, ver ponerObjetos en piso-3d/index.html):
   - Cada entrada es {id, nom, b:function(c){ return THREE.Group }}.
   - `c` es la paleta del asesor {ropa, ropa2, pelo, piel}.
   - El grupo devuelto tiene su ORIGEN EN LA SUPERFICIE DEL ESCRITORIO
     (y=0 = tapa del escritorio), la pantalla mira hacia +z (hacia el
     asesor, que está en z=+0.45 local) y ocupa como máximo ~1.3 de ancho,
     ~0.7 de fondo y ~1.2 de alto.
   - La integración lo coloca como: add(grupoAsesor, obj.build(col), x, 1.2, z)
     (1.2 = altura de la tapa del escritorio en el simulador).
   - Registro: window.CATALOGO_COMPUTADORAS = [{id, nom, cat:'computadora',
     ancla:'escritorio', build}]  (mismo patrón que window.CATALOGO_ACC). */
(function(){
var T=THREE;
function M(c){return new T.MeshStandardMaterial({color:c,roughness:.8,flatShading:true});}
function MB(c){return new T.MeshBasicMaterial({color:c});}
function G(){return new T.Group();}
function mesh(g,geo,c,x,y,z,rx,ry,rz){var m=new T.Mesh(geo,c&&c.isMaterial?c:M(c));m.position.set(x||0,y||0,z||0);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;}
function box(g,w,h,d,c,x,y,z,rx,ry,rz){return mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);}
function cyl(g,rt,rb,h,s,c,x,y,z,rx,ry,rz){return mesh(g,new T.CylinderGeometry(rt,rb,h,s),c,x,y,z,rx,ry,rz);}
function tor(g,r,t,c,x,y,z,rx,ry,rz,arc,seg){return mesh(g,new T.TorusGeometry(r,t,6,seg||16,arc||Math.PI*2),c,x,y,z,rx,ry,rz);}
function sph(g,r,c,x,y,z,ws,hs){return mesh(g,new T.SphereGeometry(r,ws||8,hs||6),c,x,y,z);}
function scr(g,w,h,c,x,y,z){var m=new T.Mesh(new T.PlaneGeometry(w,h),MB(c));m.position.set(x,y,z);g.add(m);return m;}
function acc(c,d){return (c&&c.ropa!=null)?c.ropa:d;}
function acc2(c,d){return (c&&c.ropa2!=null)?c.ropa2:d;}

/* Contenido dibujado sobre una pantalla (cajitas finas delante del plano). */
function contenido(g,w,h,tipo,x,y,z){
  if(!tipo)return;
  if(tipo==='barras'){var hs=[.3,.55,.4,.7,.5],cc=[0x3fb56b,0x3d8bfd,0xf2b632,0xe5534b,0x8e44ad];for(var i=0;i<5;i++)box(g,w*.11,h*hs[i],.004,cc[i],x-w/2+w*.13+i*w*.185,y-h/2+.04+h*hs[i]/2,z);}
  else if(tipo==='codigo'){var cc2=[0x9fd8ff,0xffd166,0x7bd389,0xff8a9a];for(var i=0;i<6;i++){var lw=w*(.5+((i*37)%35)/100);box(g,lw,.022,.004,cc2[i%4],x-w/2+.06+lw/2,y+h/2-.07-i*.075,z);}}
  else if(tipo==='chat'){var cc3=[0x3d8bfd,0x9fd8ff,0x3fb56b];for(var i=0;i<3;i++)box(g,w*.5,.07,.004,cc3[i],x+(i%2?-.12:.12)*w,y+h/2-.1-i*.13,z);}
  else if(tipo==='video'){for(var i=0;i<4;i++)box(g,w*.4,h*.32,.004,[0xff8a9a,0x7bd389,0xffd166,0x9fd8ff][i],x-w/2+w*.24+(i%2)*w*.5,y+h/2-.12-Math.floor(i/2)*h*.36,z);}
  else if(tipo==='juego'){var cc4=[0xff2222,0xffd166,0x33ff66,0x3388ff,0xcc66ff,0xff8a3d];for(var i=0;i<6;i++)box(g,w*.16,h*.2,.004,cc4[i],x-w/2+w*.12+(i%3)*w*.36,y+h/2-.12-Math.floor(i/3)*h*.34,z);}
  else if(tipo==='tabla'){box(g,w*.9,.07,.004,0x3d8bfd,x,y+h/2-.08,z);for(var i=0;i<4;i++)box(g,w*.9,.03,.004,i%2?0xdde4ee:0xffffff,x,y+h/2-.2-i*.09,z);}
}
/* Monitor de escritorio: marco + pantalla (+z) + soporte ('pie'|'brazo'|'ninguno').
   x,y,z = centro de la pantalla. */
function monitor(g,w,h,marco,pant,x,y,z,cont,soporte){
  var mg=G();mg.position.set(x,y,z);g.add(mg);
  box(mg,w+.06,h+.06,.05,marco,0,0,0);
  scr(mg,w,h,pant,0,0,.028);
  contenido(mg,w,h,cont,0,0,.03);
  if(soporte==='pie'){
    var ch=Math.max(.05,(y-h/2)-.06);
    box(mg,.07,ch,.04,marco,0,.06+ch/2-y,-.02);
    box(mg,.36,.03,.24,marco,0,.015-y,-.02);
  } else if(soporte==='brazo'){
    cyl(mg,.035,.035,.7,10,marco,.45,.35-y,-.25);
    box(mg,.45,.05,.05,marco,.22,.55-y,-.2);
  }
  return mg;
}
/* Monitor curvo: segmento de cilindro (cara cóncava hacia +z) + soporte. */
function monitorCurvo(g,marco,pant,x,y,z){
  var mg=G();mg.position.set(x,y,z);g.add(mg);
  var r=2.0,arc=.55;
  var geo=new T.CylinderGeometry(r,r,.5,24,1,true,Math.PI-arc/2,arc);
  var m=new T.Mesh(geo,new T.MeshBasicMaterial({color:pant,side:T.DoubleSide}));m.position.set(0,0,r);mg.add(m);
  var geo2=new T.CylinderGeometry(r+.02,r+.02,.56,24,1,true,Math.PI-arc/2,arc);
  var m2=new T.Mesh(geo2,new T.MeshStandardMaterial({color:marco,roughness:.8,side:T.DoubleSide}));m2.position.set(0,0,r);mg.add(m2);
  box(mg,.08,.3,.05,marco,0,-.4,-.05);
  box(mg,.4,.03,.24,marco,0,.015-y,-.05);
  return mg;
}
/* Monitor CRT: caja profunda + pantalla abultada (esfera achatada) + botones. */
function crt(g,w,h,d,cuerpo,pant,x,y,z,cont){
  var mg=G();mg.position.set(x,y,z);g.add(mg);
  box(mg,w,h,d,cuerpo,0,h/2,0);
  box(mg,w*.9,.05,.02,0x222222,0,h*.1,d/2+.005);
  var s=new T.Mesh(new T.SphereGeometry(Math.min(w,h)*.44,14,10),MB(pant));s.position.set(0,h*.58,d/2-.04);s.scale.set(1,1,.3);mg.add(s);
  box(mg,.05,.05,.02,0x333333,w*.32,h*.2,d/2+.005);
  box(mg,.05,.05,.02,0x33ff66,w*.32,h*.32,d/2+.005);
  contenido(mg,w*.7,h*.5,cont,0,h*.58,d/2+.03);
  return mg;
}
/* Teclado con filas de teclas + barra espaciadora. rgb=true: teclas de colores. */
function teclado(g,w,c,x,y,z,rgb){
  box(g,w,.035,.22,c,x,y,z);
  var cols=[0xff2222,0xffaa00,0x33ff66,0x3388ff,0xcc66ff];
  for(var r=0;r<3;r++)for(var k=0;k<7;k++){
    box(g,w/9,.012,.045,rgb?cols[(r*7+k)%5]:0x222222,x-w/2+w/16+k*(w/8.4),y+.022,z-.06+r*.055);
  }
  box(g,w*.3,.012,.045,rgb?0x888888:0x333333,x,y+.022,z+.085);
  return g;
}
/* Mouse con ruedita. */
function raton(g,c,x,y,z){box(g,.075,.03,.11,c,x,y,z);box(g,.02,.014,.025,0xdddddd,x,y+.02,z+.025);return g;}
/* Torre de escritorio con bahías, LED y extras opcionales. */
function torre(g,w,h,d,c,x,y,z,o){
  o=o||{};
  box(g,w,h,d,c,x,y+h/2,z);
  box(g,w*.72,.05,.012,0x222222,x,y+h-.1,z+d/2+.004);
  box(g,w*.72,.05,.012,0x333333,x,y+h-.18,z+d/2+.004);
  box(g,.035,.035,.012,0x33ff66,x+w/2-.05,y+h-.06,z+d/2+.004);
  if(o.ventilador){tor(g,.09,.018,0x111111,x,y+h*.45,z+d/2+.006);for(var k=0;k<3;k++)box(g,.13,.03,.01,0x666666,x,y+h*.45,z+d/2+.008,0,0,k*1.05);}
  if(o.rgb){var cols=[0xff2222,0x33ff66,0x3388ff];for(var i=0;i<3;i++)box(g,.02,.12,.012,cols[i],x-w/2+.02,y+.15+i*.16,z+d/2+.004);}
  if(o.tubos){cyl(g,.02,.02,h*.7,8,MB(0x22d3ee),x-w*.2,y+h/2,z+d/2+.01);cyl(g,.02,.02,h*.7,8,MB(0xff66cc),x+w*.2,y+h/2,z+d/2+.01);}
  return g;
}
/* Laptop: base + teclado + pantalla con bisagra (ángulo negativo = inclinada atrás). */
function laptop(g,base,pant,x,y,z,ang,cont,teclas,gruesa){
  box(g,.56,gruesa?.07:.04,.38,base,x,y+.02,z);
  for(var r=0;r<2;r++)for(var k=0;k<8;k++)box(g,.05,.012,.04,teclas||0x222222,x-.245+k*.07,y+.045,z-.03+r*.07);
  box(g,.2,.012,.04,teclas||0x333333,x,y+.045,z+.12);
  var bis=new T.Group();bis.position.set(x,y+.04,z-.19);bis.rotation.x=(ang==null?-.3:ang);g.add(bis);
  box(bis,.56,.38,.025,base,0,.19,0);
  scr(bis,.5,.32,pant,0,.19,.015);
  contenido(bis,.5,.32,cont,0,.19,.017);
  return g;
}
/* Todo-en-uno: cuerpo con barbilla + soporte ('pie'|'redonda'). */
function aio(g,w,h,cuerpo,pant,x,y,z,cont,soporte){
  var by=.24;
  box(g,w,h+.12,.05,cuerpo,x,by+(h+.12)/2,z);
  scr(g,w-.08,h,pant,x,by+.06+h/2,z+.028);
  contenido(g,w-.08,h,cont,x,by+.06+h/2,z+.03);
  if(soporte==='redonda'){cyl(g,.17,.19,.03,20,cuerpo,x,.015,z);box(g,.07,.22,.04,cuerpo,x,.13,z);}
  else{box(g,.07,.22,.04,cuerpo,x,.13,z-.02);box(g,.36,.03,.24,cuerpo,x,.015,z-.02);}
  return g;
}

var L=[
/* ---------- MONITORES DE ESCRITORIO ---------- */
{id:'computadora_monitor_clasico',nom:'Monitor clásico beige',b:function(c){var g=G();
  torre(g,.26,.62,.45,0xd8cdb4,-.55,0,-.12);
  monitor(g,.95,.6,0xd8cdb4,0x9fd8ff,.1,.62,-.15,'tabla','pie');
  teclado(g,.62,0xd8cdb4,.1,.02,.28);raton(g,0xd8cdb4,.55,.02,.28);return g;}},
{id:'computadora_monitor_negro',nom:'Monitor negro',b:function(c){var g=G();
  torre(g,.26,.62,.45,0x1c1c22,.62,0,-.12);
  monitor(g,1,.62,0x1c1c22,0x1e2a38,0,.6,-.15,'codigo','pie');
  teclado(g,.62,0x1c1c22,0,.02,.28);raton(g,0x1c1c22,.5,.02,.28);return g;}},
{id:'computadora_monitor_blanco',nom:'Monitor blanco',b:function(c){var g=G();
  torre(g,.26,.62,.45,0xf2f2f2,-.62,0,-.12);
  monitor(g,1,.62,0xf2f2f2,0xf5f7fa,0,.6,-.15,'barras','pie');
  teclado(g,.62,0xf2f2f2,0,.02,.28);raton(g,0xf2f2f2,.5,.02,.28);return g;}},
{id:'computadora_monitor_curvo',nom:'Monitor curvo gamer',b:function(c){var g=G();
  monitorCurvo(g,0x1c1c22,0x1a1a2e,0,.55,-.15);
  teclado(g,.62,0x1c1c22,0,.02,.3,true);raton(g,0x1c1c22,.52,.02,.3);return g;}},
{id:'computadora_monitor_ultrawide',nom:'Monitor ultrapanorámico',b:function(c){var g=G();
  monitor(g,1.25,.5,0x1c1c22,0x2b3a55,0,.55,-.15,'video','pie');
  teclado(g,.62,0x1c1c22,0,.02,.28);raton(g,0x1c1c22,.52,.02,.28);return g;}},
{id:'computadora_monitor_vertical',nom:'Monitor vertical',b:function(c){var g=G();
  box(g,.66,1.02,.05,0x1c1c22,0,.68,-.15);
  scr(g,.6,.96,0x1e2a38,0,.68,-.12);
  contenido(g,.6,.96,'codigo',0,.68,-.11);
  box(g,.07,.16,.04,0x1c1c22,0,.1,-.17);box(g,.4,.03,.26,0x1c1c22,0,.015,-.17);
  torre(g,.24,.5,.4,0x1c1c22,.62,0,-.12);
  teclado(g,.62,0x1c1c22,0,.02,.3);raton(g,0x1c1c22,.52,.02,.3);return g;}},
{id:'computadora_monitor_doble',nom:'Dos monitores',b:function(c){var g=G();
  var m1=monitor(g,.8,.55,0x1c1c22,0x9fd8ff,-.42,.58,-.15,'tabla','pie');m1.rotation.y=.22;
  var m2=monitor(g,.8,.55,0x1c1c22,0x1e2a38,.42,.58,-.15,'codigo','pie');m2.rotation.y=-.22;
  teclado(g,.62,0x1c1c22,0,.02,.3);raton(g,0x1c1c22,.52,.02,.3);return g;}},
{id:'computadora_monitor_triple',nom:'Tres monitores',b:function(c){var g=G();
  monitor(g,.62,.5,0x1c1c22,0x9fd8ff,0,.56,-.18,'tabla','pie');
  var a=monitor(g,.62,.5,0x1c1c22,0x2b3a55,-.58,.56,-.12,'video','pie');a.rotation.y=.4;
  var b=monitor(g,.62,.5,0x1c1c22,0x1e2a38,.58,.56,-.12,'codigo','pie');b.rotation.y=-.4;
  teclado(g,.62,0x1c1c22,0,.02,.3);return g;}},
{id:'computadora_monitor_gamer_rgb',nom:'Monitor gamer con luces RGB',b:function(c){var g=G();
  monitor(g,1.05,.65,0x111118,0x1a1a2e,0,.62,-.15,'juego','pie');
  box(g,1.05,.03,.012,0xff2222,0,.28,-.12);box(g,1.05,.03,.012,0x33ff66,0,.24,-.12);box(g,1.05,.03,.012,0x3388ff,0,.2,-.12);
  torre(g,.28,.68,.46,0x111118,.62,0,-.12,{ventilador:true,rgb:true});
  teclado(g,.62,0x111118,0,.02,.28,true);raton(g,0x111118,.52,.02,.28);return g;}},
{id:'computadora_monitor_rosa',nom:'Monitor rosa',b:function(c){var g=G();
  torre(g,.26,.62,.45,0xff9ecf,-.62,0,-.12);
  monitor(g,1,.62,0xff9ecf,0xffe3f0,0,.6,-.15,'chat','pie');
  teclado(g,.62,0xff9ecf,0,.02,.28);raton(g,0xff9ecf,.5,.02,.28);return g;}},
{id:'computadora_monitor_madera',nom:'Monitor de madera',b:function(c){var g=G();
  torre(g,.26,.62,.45,0x8b5a2b,.62,0,-.12);
  monitor(g,1,.62,0x8b5a2b,0x9fd8ff,0,.6,-.15,'barras','pie');
  teclado(g,.62,0x8b5a2b,0,.02,.28);raton(g,0x8b5a2b,.5,.02,.28);return g;}},
{id:'computadora_monitor_crt',nom:'Monitor CRT retro',b:function(c){var g=G();
  crt(g,.62,.55,.6,0xd8cdb4,0x9fd8ff,0,.02,-.15,'tabla');
  torre(g,.26,.62,.45,0xd8cdb4,.62,0,-.12);
  teclado(g,.62,0xd8cdb4,0,.02,.3);raton(g,0xd8cdb4,.52,.02,.3);return g;}},
/* ---------- LAPTOPS ---------- */
{id:'computadora_laptop_negra',nom:'Laptop negra',b:function(c){var g=G();
  laptop(g,0x1c1c22,0x1e2a38,0,0,0,-.3,'codigo');raton(g,0x1c1c22,.5,.02,.28);return g;}},
{id:'computadora_laptop_plata',nom:'Laptop plateada ultrabook',b:function(c){var g=G();
  laptop(g,0xc9ccd1,0xf5f7fa,0,0,0,-.25,'tabla');raton(g,0xc9ccd1,.5,.02,.28);return g;}},
{id:'computadora_laptop_rosa',nom:'Laptop rosa',b:function(c){var g=G();
  laptop(g,0xff9ecf,0xffe3f0,0,0,0,-.3,'chat');raton(g,0xff9ecf,.5,.02,.28);return g;}},
{id:'computadora_laptop_gamer',nom:'Laptop gamer RGB',b:function(c){var g=G();
  laptop(g,0x111118,0x1a1a2e,0,0,0,-.35,'juego',null,true);
  box(g,.5,.02,.012,0xff2222,0,.06,.19);box(g,.5,.02,.012,0x33ff66,0,.06,.185);box(g,.5,.02,.012,0x3388ff,0,.06,.18);
  box(g,.02,.02,.3,0x222222,-.28,.05,0);box(g,.02,.02,.3,0x222222,.28,.05,0);
  raton(g,0x111118,.5,.02,.28);return g;}},
{id:'computadora_laptop_plegable',nom:'Laptop plegable en modo tienda',b:function(c){var g=G();
  var p1=new T.Group();p1.position.set(0,.26,0);p1.rotation.x=.95;g.add(p1);
  box(p1,.56,.4,.025,0x1c1c22,0,0,0);
  for(var r=0;r<2;r++)for(var k=0;k<8;k++)box(p1,.05,.012,.04,0x333333,-.245+k*.07,.05,-.03+r*.07);
  var p2=new T.Group();p2.position.set(0,.26,0);p2.rotation.x=-.95;g.add(p2);
  box(p2,.56,.4,.025,0x1c1c22,0,0,0);
  scr(p2,.5,.34,0x9fd8ff,0,0,.016);
  contenido(p2,.5,.34,'tabla',0,0,.018);
  raton(g,0x1c1c22,.5,.02,.28);return g;}},
{id:'computadora_laptop_retro',nom:'Laptop retro de los 90',b:function(c){var g=G();
  laptop(g,0xd8cdb4,0x0a3d1a,0,0,0,-.22,'codigo',null,true);
  box(g,.5,.02,.02,0x8a7a5a,0,.02,-.19);
  raton(g,0xd8cdb4,.5,.02,.28);return g;}},
{id:'computadora_laptop_doble_pantalla',nom:'Laptop de doble pantalla',b:function(c){var g=G();
  laptop(g,0x1c1c22,0x9fd8ff,0,0,0,-.3,'tabla');
  var bis=new T.Group();bis.position.set(0,.04,-.19);bis.rotation.x=-.55;g.add(bis);
  box(bis,.5,.2,.02,0x1c1c22,0,.1,0);
  scr(bis,.46,.16,0x1e2a38,0,.1,.012);
  contenido(bis,.46,.16,'codigo',0,.1,.014);
  raton(g,0x1c1c22,.5,.02,.28);return g;}},
{id:'computadora_laptop_con_base',nom:'Laptop en base con teclado externo',b:function(c){var g=G();
  box(g,.56,.1,.38,0x3a3a40,0,.05,-.05,-.18,0,0);
  laptop(g,0xc9ccd1,0xf5f7fa,0,.1,-.05,-.25,'barras');
  teclado(g,.62,0x1c1c22,0,.02,.3);raton(g,0x1c1c22,.52,.02,.3);return g;}},
{id:'computadora_laptop_mini',nom:'Mini laptop / netbook',b:function(c){var g=G();
  box(g,.4,.03,.28,0x3d8bfd,0,.015,0);
  for(var r=0;r<2;r++)for(var k=0;k<6;k++)box(g,.04,.01,.03,0x222222,-.16+k*.064,.032,-.02+r*.06);
  var bis=new T.Group();bis.position.set(0,.03,-.14);bis.rotation.x=-.3;g.add(bis);
  box(bis,.4,.26,.02,0x3d8bfd,0,.13,0);
  scr(bis,.35,.21,0x9fd8ff,0,.13,.012);
  contenido(bis,.35,.21,'chat',0,.13,.014);
  raton(g,0x3d8bfd,.45,.02,.25);return g;}},
{id:'computadora_laptop_tactil',nom:'Laptop táctil con lápiz',b:function(c){var g=G();
  laptop(g,0xf2f2f2,0xf5f7fa,0,0,0,-.12,'tabla');
  cyl(g,.012,.012,.22,6,0xff8a3d,.32,.03,.1,0,0,Math.PI/2-.3);
  raton(g,0xf2f2f2,.5,.02,.28);return g;}},
/* ---------- TODO-EN-UNO ---------- */
{id:'computadora_aio_blanca',nom:'Todo-en-uno blanco',b:function(c){var g=G();
  aio(g,.95,.6,0xf2f2f2,0xf5f7fa,0,0,-.12,'barras','pie');
  teclado(g,.62,0xf2f2f2,0,.02,.28);raton(g,0xf2f2f2,.5,.02,.28);return g;}},
{id:'computadora_aio_negra',nom:'Todo-en-uno negro',b:function(c){var g=G();
  aio(g,.95,.6,0x1c1c22,0x1e2a38,0,0,-.12,'codigo','pie');
  teclado(g,.62,0x1c1c22,0,.02,.28);raton(g,0x1c1c22,.5,.02,.28);return g;}},
{id:'computadora_aio_color',nom:'Todo-en-uno de color',b:function(c){var g=G();
  aio(g,.95,.6,acc(c,0x3d8bfd),0x9fd8ff,0,0,-.12,'video','redonda');
  teclado(g,.62,acc(c,0x3d8bfd),0,.02,.28);raton(g,acc(c,0x3d8bfd),.5,.02,.28);return g;}},
{id:'computadora_aio_tactil',nom:'Todo-en-uno táctil articulado',b:function(c){var g=G();
  var gr=new T.Group();gr.position.set(0,.24,-.12);gr.rotation.x=-.35;g.add(gr);
  box(gr,.9,.62,.05,0xf2f2f2,0,.31,0);
  scr(gr,.82,.54,0xf5f7fa,0,.31,.028);
  contenido(gr,.82,.54,'chat',0,.31,.03);
  box(g,.07,.24,.04,0x888888,0,.12,-.14);
  cyl(g,.17,.19,.03,20,0x888888,0,.015,-.14);
  cyl(g,.012,.012,.22,6,0x222222,.45,.03,.1,0,0,Math.PI/2-.3);
  teclado(g,.62,0xf2f2f2,0,.02,.3);return g;}},
{id:'computadora_aio_mini',nom:'Todo-en-uno mini',b:function(c){var g=G();
  aio(g,.6,.42,0x1c1c22,0x9fd8ff,0,0,-.12,'tabla','redonda');
  teclado(g,.5,0x1c1c22,0,.02,.28);raton(g,0x1c1c22,.42,.02,.28);return g;}},
/* ---------- MINI PC ---------- */
{id:'computadora_mini_pc',nom:'Mini PC en cubo',b:function(c){var g=G();
  box(g,.2,.2,.2,0x1c1c22,-.55,.1,-.12);
  box(g,.03,.03,.012,0x33ff66,-.47,.16,-.015);
  cyl(g,.05,.05,.012,16,0x222222,-.55,.1,-.015,Math.PI/2);
  monitor(g,.9,.58,0x1c1c22,0x9fd8ff,.08,.6,-.15,'tabla','pie');
  teclado(g,.62,0x1c1c22,.08,.02,.28);raton(g,0x1c1c22,.55,.02,.28);return g;}},
{id:'computadora_mini_pc_stick',nom:'Mini PC de bolsillo (stick)',b:function(c){var g=G();
  monitor(g,.9,.58,0xf2f2f2,0xf5f7fa,0,.6,-.15,'barras','pie');
  box(g,.3,.04,.1,0x1c1c22,0,.42,-.2);
  box(g,.02,.02,.012,0x3388ff,.12,.42,-.145);
  teclado(g,.56,0xf2f2f2,0,.02,.28);raton(g,0xf2f2f2,.48,.02,.28);return g;}},
{id:'computadora_nuc',nom:'Mini PC NUC',b:function(c){var g=G();
  box(g,.22,.08,.22,0x1c1c22,-.55,.04,-.12);
  tor(g,.09,.012,0x3388ff,-.55,.085,-.12,Math.PI/2);
  box(g,.03,.02,.012,0x3388ff,-.47,.05,-.015);
  monitor(g,.9,.58,0x1c1c22,0x9fd8ff,.08,.6,-.15,'codigo','pie');
  teclado(g,.62,0x1c1c22,.08,.02,.28);raton(g,0x1c1c22,.55,.02,.28);return g;}},
{id:'computadora_mac_mini',nom:'Mini PC plateada',b:function(c){var g=G();
  box(g,.36,.1,.36,0xc9ccd1,-.55,.05,-.12);
  box(g,.36,.012,.012,0x222222,-.55,.05,-.12+.18);
  monitor(g,.9,.58,0xc9ccd1,0xf5f7fa,.08,.6,-.15,'tabla','pie');
  teclado(g,.62,0xf2f2f2,.08,.02,.28);raton(g,0xf2f2f2,.55,.02,.28);return g;}},
{id:'computadora_consola_pc',nom:'PC estilo consola con control',b:function(c){var g=G();
  box(g,.5,.12,.35,0x1c1c22,-.5,.06,-.12);
  box(g,.5,.02,.012,0x33ff66,-.5,.06,-.12+.18);
  box(g,.22,.05,.14,0x222222,.35,.025,.28);
  cyl(g,.025,.025,.03,8,0x888888,.29,.055,.28);cyl(g,.025,.025,.03,8,0x888888,.41,.055,.28);
  monitor(g,.9,.58,0x1c1c22,0x1a1a2e,.05,.6,-.15,'juego','pie');
  teclado(g,.5,0x1c1c22,.05,.02,.3);return g;}},
/* ---------- ESTACIONES DE TRABAJO ---------- */
{id:'computadora_estacion_doble_torre',nom:'Estación con dos torres',b:function(c){var g=G();
  torre(g,.24,.62,.44,0x1c1c22,-.62,0,-.12,{ventilador:true});
  torre(g,.24,.62,.44,0xf2f2f2,.62,0,-.12);
  monitor(g,.95,.6,0x1c1c22,0x9fd8ff,0,.62,-.15,'tabla','pie');
  teclado(g,.62,0x1c1c22,0,.02,.28);raton(g,0x1c1c22,.52,.02,.28);return g;}},
{id:'computadora_estacion_diseno',nom:'Estación de diseño con tableta gráfica',b:function(c){var g=G();
  monitor(g,1,.62,0x1c1c22,0x2a1e3f,0,.6,-.15,'video','pie');
  box(g,.42,.02,.3,0x333333,-.45,.01,.15);
  box(g,.34,.005,.22,0x66ccff,-.45,.022,.15);
  cyl(g,.012,.012,.22,6,0x222222,-.2,.03,.15,0,0,Math.PI/2-.3);
  teclado(g,.5,0x1c1c22,.25,.02,.3);raton(g,0x1c1c22,.55,.02,.3);return g;}},
{id:'computadora_estacion_video',nom:'Estación de video con bocinas',b:function(c){var g=G();
  monitor(g,.95,.6,0x1c1c22,0x1a1a2e,0,.62,-.15,'video','pie');
  [-1,1].forEach(function(s){
    box(g,.16,.32,.16,0x222222,s*.62,.16,-.15);
    cyl(g,.06,.06,.02,12,0x444444,s*.62,.22,-.06,Math.PI/2);
    cyl(g,.035,.035,.02,12,0x666666,s*.62,.08,-.06,Math.PI/2);
  });
  box(g,.34,.08,.2,0x333333,0,.04,.28);
  for(var k=0;k<4;k++)cyl(g,.02,.02,.05,8,[0xff2222,0xffd166,0x33ff66,0x3388ff][k],-.12+k*.08,.1,.28);
  teclado(g,.5,0x1c1c22,0,.02,.32);return g;}},
{id:'computadora_estacion_finanzas',nom:'Estación de finanzas con teclado numérico',b:function(c){var g=G();
  var m1=monitor(g,.8,.55,0x1c1c22,0x1e2a38,-.42,.58,-.15,'tabla','pie');m1.rotation.y=.2;
  var m2=monitor(g,.8,.55,0x1c1c22,0x0a3d1a,.42,.58,-.15,'barras','pie');m2.rotation.y=-.2;
  teclado(g,.56,0x1c1c22,-.06,.02,.3);
  box(g,.14,.03,.18,0x1c1c22,.42,.015,.3);
  for(var r=0;r<3;r++)for(var k=0;k<3;k++)box(g,.035,.012,.04,0x333333,.385+k*.04,.032,.245+r*.05);
  raton(g,0x1c1c22,.6,.02,.3);return g;}},
{id:'computadora_estacion_servidor',nom:'Estación con mini servidor',b:function(c){var g=G();
  box(g,.38,.78,.42,0x222222,-.55,.39,-.12);
  for(var b=0;b<4;b++){box(g,.3,.1,.012,0x333333,-.55,.14+b*.17,-.12+.215);box(g,.03,.03,.012,b%2?0xff2222:0x33ff66,-.42,.14+b*.17,-.12+.222);}
  box(g,.03,.03,.012,0x33ff66,-.68,.72,-.12+.222);
  monitor(g,.85,.55,0x1c1c22,0x1e2a38,.12,.58,-.15,'codigo','pie');
  teclado(g,.56,0x1c1c22,.12,.02,.3);raton(g,0x1c1c22,.55,.02,.3);return g;}},
{id:'computadora_estacion_brazo',nom:'Monitor en brazo articulado',b:function(c){var g=G();
  monitor(g,1,.62,0x1c1c22,0x9fd8ff,0,.6,-.15,'tabla','brazo');
  teclado(g,.62,0x1c1c22,0,.02,.28);raton(g,0x1c1c22,.52,.02,.28);return g;}},
{id:'computadora_terminal_venta',nom:'Terminal de punto de venta',b:function(c){var g=G();
  cyl(g,.04,.06,.5,10,0x888888,-.3,.25,-.12);
  var gr=new T.Group();gr.position.set(-.3,.5,-.12);gr.rotation.x=-.45;g.add(gr);
  box(gr,.5,.34,.04,0x1c1c22,0,0,0);
  scr(gr,.44,.28,0xf5f7fa,0,0,.022);
  contenido(gr,.44,.28,'tabla',0,0,.024);
  box(g,.22,.18,.22,0xf2f2f2,.35,.09,-.12);
  box(g,.18,.14,.02,0xffffff,.35,.22,-.12,-.15);
  box(g,.12,.03,.18,0x1c1c22,.35,.02,.22);
  for(var k=0;k<6;k++)box(g,.03,.012,.03,0x333333,.31+k*.016,.038,.22);
  return g;}},
{id:'computadora_kiosco',nom:'Kiosco táctil de autoatención',b:function(c){var g=G();
  box(g,.5,.04,.4,0x333333,0,.02,-.05);
  box(g,.26,.6,.08,0x1c1c22,0,.34,-.1);
  var gr=new T.Group();gr.position.set(0,.78,-.1);gr.rotation.x=-.12;g.add(gr);
  box(gr,.5,.62,.05,0x1c1c22,0,0,0);
  scr(gr,.44,.56,0x2b3a55,0,0,.028);
  contenido(gr,.44,.56,'chat',0,0,.03);
  box(g,.12,.02,.02,0x3388ff,0,.5,-.06);
  return g;}},
/* ---------- RETRO / VINTAGE ---------- */
{id:'computadora_retro_crt_verde',nom:'CRT de fósforo verde',b:function(c){var g=G();
  crt(g,.62,.55,.6,0xd8cdb4,0x0a3d1a,0,.02,-.15,'codigo');
  torre(g,.26,.62,.45,0xd8cdb4,.62,0,-.12);
  teclado(g,.62,0xd8cdb4,0,.02,.3);raton(g,0xd8cdb4,.52,.02,.3);return g;}},
{id:'computadora_retro_ambar',nom:'CRT ámbar',b:function(c){var g=G();
  crt(g,.62,.55,.6,0xd8cdb4,0xffaa00,0,.02,-.15,'codigo');
  torre(g,.26,.62,.45,0xd8cdb4,-.62,0,-.12);
  teclado(g,.62,0xd8cdb4,0,.02,.3);raton(g,0xd8cdb4,.52,.02,.3);return g;}},
{id:'computadora_retro_80s',nom:'PC de los 80 con disquetera',b:function(c){var g=G();
  box(g,.32,.72,.5,0xd8cdb4,-.62,.36,-.12);
  box(g,.24,.05,.012,0x222222,-.62,.6,-.12+.255);
  box(g,.24,.05,.012,0x333333,-.62,.52,-.12+.255);
  box(g,.1,.02,.012,0x8a7a5a,-.62,.42,-.12+.255);
  crt(g,.6,.52,.55,0xd8cdb4,0x9fd8ff,.12,.02,-.15,'tabla');
  box(g,.62,.06,.22,0xd8cdb4,.12,.03,.3);
  for(var k=0;k<7;k++)box(g,.06,.014,.05,0x222222,-.12+k*.08,.065,.3);
  return g;}},
{id:'computadora_retro_lisa',nom:'Todo-en-uno retro con asa',b:function(c){var g=G();
  box(g,.62,.55,.45,0xf2f2f2,0,.32,-.12);
  scr(g,.5,.38,0x9fd8ff,0,.38,-.12+.23);
  contenido(g,.5,.38,'tabla',0,.38,-.12+.232);
  tor(g,.14,.03,0xf2f2f2,0,.66,-.12,0,0,0,Math.PI);
  box(g,.2,.04,.02,0x333333,.18,.12,-.12+.23);
  box(g,.2,.04,.02,0x33ff66,-.18,.12,-.12+.23);
  teclado(g,.56,0xf2f2f2,0,.02,.3);raton(g,0xf2f2f2,.5,.02,.3);return g;}},
{id:'computadora_retro_portatil_ladrillo',nom:'Portátil ladrillo con asa',b:function(c){var g=G();
  box(g,.52,.36,.26,0xd8cdb4,0,.18,-.05);
  tor(g,.12,.025,0x8a7a5a,0,.42,-.05,0,0,0,Math.PI);
  scr(g,.3,.2,0x0a3d1a,0,.22,-.05+.135);
  contenido(g,.3,.2,'codigo',0,.22,-.05+.137);
  for(var k=0;k<5;k++)box(g,.07,.012,.03,0x222222,-.16+k*.08,.045,-.05+.135);
  box(g,.06,.04,.02,0x333333,.2,.1,-.05+.135);
  return g;}},
/* ---------- ESPECIALES / TEMÁTICAS ---------- */
{id:'computadora_gamer_liquida',nom:'PC gamer con refrigeración líquida',b:function(c){var g=G();
  torre(g,.28,.68,.46,0x111118,.62,0,-.12,{ventilador:true,rgb:true,tubos:true});
  monitor(g,1.05,.65,0x111118,0x1a1a2e,-.05,.62,-.15,'juego','pie');
  box(g,1.05,.03,.012,0xff2222,-.05,.28,-.12);box(g,1.05,.03,.012,0x3388ff,-.05,.24,-.12);
  teclado(g,.62,0x111118,-.05,.02,.28,true);raton(g,0x111118,.45,.02,.28);return g;}},
{id:'computadora_torre_transparente',nom:'Torre transparente con interior',b:function(c){var g=G();
  var x=-.55;
  box(g,.28,.06,.46,0x222222,x,.03,-.12);box(g,.28,.06,.46,0x222222,x,.65,-.12);
  [-1,1].forEach(function(s){box(g,.03,.68,.03,0x222222,x+s*.125,.34,-.12+.21);box(g,.03,.68,.03,0x222222,x+s*.125,.34,-.12-.21);});
  var vid=box(g,.012,.6,.4,MB(0x88ccff),x+.145,.34,-.12);vid.material.transparent=true;vid.material.opacity=.25;
  box(g,.2,.4,.03,0x1a6b2a,x-.02,.34,-.12);
  tor(g,.08,.015,0x333333,x-.02,.5,-.1);tor(g,.08,.015,0x33ff66,x-.02,.2,-.1);
  box(g,.03,.3,.02,0x33ff66,x+.08,.34,-.1);box(g,.03,.3,.02,0xffd166,x+.11,.34,-.1);
  box(g,.02,.02,.012,0xff2222,x+.1,.62,-.12+.2);
  monitor(g,.95,.6,0x1c1c22,0x1a1a2e,.1,.62,-.15,'juego','pie');
  teclado(g,.62,0x1c1c22,.1,.02,.28,true);raton(g,0x1c1c22,.58,.02,.28);return g;}},
{id:'computadora_monitor_4k',nom:'Monitor 4K gigante',b:function(c){var g=G();
  monitor(g,1.3,.72,0x1c1c22,0x2b3a55,0,.62,-.15,'video','pie');
  teclado(g,.62,0x1c1c22,0,.02,.3);raton(g,0x1c1c22,.52,.02,.3);return g;}},
{id:'computadora_tableta_teclado',nom:'Tableta con teclado acoplable',b:function(c){var g=G();
  var gr=new T.Group();gr.position.set(0,.05,-.12);gr.rotation.x=-.5;g.add(gr);
  box(gr,.52,.36,.03,0x1c1c22,0,.18,0);
  scr(gr,.46,.3,0xf5f7fa,0,.18,.017);
  contenido(gr,.46,.3,'chat',0,.18,.019);
  box(g,.08,.16,.02,0x333333,0,.08,-.28,-.5);
  teclado(g,.5,0xf2f2f2,0,.02,.28);raton(g,0xf2f2f2,.45,.02,.28);return g;}},
{id:'computadora_estacion_stream',nom:'Estación de streaming',b:function(c){var g=G();
  monitor(g,1,.62,0x1c1c22,0x1a1a2e,0,.6,-.15,'video','pie');
  box(g,.08,.05,.04,0x111111,0,.95,-.13);
  cyl(g,.015,.015,.02,8,0x222222,0,.98,-.11,Math.PI/2);
  box(g,.03,.03,.012,0x3388ff,0,.95,-.1);
  tor(g,.26,.03,MB(0xffffff),.62,.75,-.12);
  cyl(g,.02,.02,.4,8,0x333333,.62,.45,-.12);
  box(g,.2,.03,.2,0x333333,.62,.02,-.12);
  cyl(g,.03,.05,.14,8,0x222222,-.5,.3,.15,-.6);
  sph(g,.05,0x444444,-.5,.38,.12,8,6);
  teclado(g,.62,0x1c1c22,0,.02,.3);raton(g,0x1c1c22,.52,.02,.3);return g;}},
{id:'computadora_doble_vertical',nom:'Dos monitores verticales',b:function(c){var g=G();
  [-1,1].forEach(function(s){
    box(g,.6,.9,.05,0x1c1c22,s*.34,.62,-.15);
    scr(g,.54,.84,0x1e2a38,s*.34,.62,-.12);
    box(g,.07,.14,.04,0x1c1c22,s*.34,.1,-.17);box(g,.36,.03,.24,0x1c1c22,s*.34,.015,-.17);
  });
  contenido(g,.54,.84,'codigo',-.34,.62,-.11);
  contenido(g,.54,.84,'tabla',.34,.62,-.11);
  teclado(g,.62,0x1c1c22,0,.02,.3);raton(g,0x1c1c22,.52,.02,.3);return g;}},
{id:'computadora_laptop_rosa_gamer',nom:'Laptop rosa gamer',b:function(c){var g=G();
  var cols=[0xff2222,0xffaa00,0x33ff66,0x3388ff,0xcc66ff];
  box(g,.56,.05,.38,0xff9ecf,0,.025,0);
  for(var r=0;r<2;r++)for(var k=0;k<8;k++)box(g,.05,.012,.04,cols[(r*8+k)%5],-.245+k*.07,.055,-.03+r*.07);
  box(g,.2,.012,.04,0x888888,0,.055,.12);
  var bis=new T.Group();bis.position.set(0,.05,-.19);bis.rotation.x=-.3;g.add(bis);
  box(bis,.56,.38,.025,0xff9ecf,0,.19,0);
  scr(bis,.5,.32,0x1a1a2e,0,.19,.015);
  contenido(bis,.5,.32,'juego',0,.19,.017);
  box(g,.5,.015,.012,0xff66cc,0,.05,.19);
  raton(g,0xff9ecf,.5,.02,.28);return g;}},
{id:'computadora_aio_gamer',nom:'Todo-en-uno gamer',b:function(c){var g=G();
  aio(g,.95,.6,0x111118,0x1a1a2e,0,0,-.12,'juego','pie');
  box(g,.95,.025,.012,0xff2222,0,.22,-.1);box(g,.95,.025,.012,0x3388ff,0,.19,-.1);
  teclado(g,.62,0x111118,0,.02,.28,true);raton(g,0x111118,.5,.02,.28);return g;}}
];
window.CATALOGO_COMPUTADORAS=L.map(function(o){return {id:o.id,nom:o.nom,cat:'computadora',ancla:'escritorio',build:o.b};});
})();
