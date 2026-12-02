// Diademas para personalizar asesores — catálogo procedural Three.js (low-poly, flatShading).
// Patrón del catálogo existente (piso-3d/catalogo/accesorios.js). Ancla: 'cabeza' (grupo cab).
// Coordenadas cab: cabeza radio ~0.64-0.67, parte superior y≈0.62; cara hacia -z.
// La banda es un semitoro (arco PI) en el plano XY: va de oreja a oreja por encima de la cabeza.
// Inspiración de variedad: Roblox (lazos, clips, coronas, orejas, perlas, estrellas),
// Animal Crossing (coronas de flores por tipo, tiaras, halos), Zepeto/Gacha (cuernos, antenas).
// Geometría ORIGINAL — nada copiado de juegos.
(function(){
var T=THREE, PI=Math.PI;
function M(c){return new T.MeshStandardMaterial({color:c,roughness:.8,flatShading:true});}
function G(){return new T.Group();}
function mesh(g,geo,c,x,y,z,rx,ry,rz){var m=new T.Mesh(geo,c.isMaterial?c:M(c));m.position.set(x||0,y||0,z||0);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;}
function box(g,w,h,d,c,x,y,z,rx,ry,rz){return mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);}
function cyl(g,rt,rb,h,s,c,x,y,z,rx,ry,rz){return mesh(g,new T.CylinderGeometry(rt,rb,h,s),c,x,y,z,rx,ry,rz);}
function tor(g,r,t,c,x,y,z,rx,ry,rz,arc,seg){return mesh(g,new T.TorusGeometry(r,t,6,seg||16,arc||PI*2),c,x,y,z,rx,ry,rz);}
function sph(g,r,c,x,y,z,ws,hs){return mesh(g,new T.SphereGeometry(r,ws||8,hs||6),c,x,y,z);}
function cono(g,r,h,s,c,x,y,z,rx,ry,rz){return mesh(g,new T.ConeGeometry(r,h,s),c,x,y,z,rx,ry,rz);}
function oct(g,r,c,x,y,z){return mesh(g,new T.OctahedronGeometry(r,0),c,x,y,z);}
function ico(g,r,c,x,y,z){return mesh(g,new T.IcosahedronGeometry(r,0),c,x,y,z);}
function estrella(g,r,c,x,y,z,rx,ry,rz){var s=new T.Shape();for(var i=0;i<10;i++){var a=i/10*PI*2-PI/2,rr=i%2?r*.45:r,px=Math.cos(a)*rr,py=Math.sin(a)*rr;i?s.lineTo(px,py):s.moveTo(px,py);}s.closePath();return mesh(g,new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:false}),c,x,y,z,rx,ry,rz);}
// banda base sobre la cabeza (semitoro, arco superior)
function banda(g,col,tubo){return tor(g,.64,tubo||.035,col,0,0,.05,0,0,0,PI);}
// punto sobre la banda en el ángulo t (0..PI): t=PI/2 arriba, t=0/PI a los lados
function pt(t){return [Math.cos(t)*.64,Math.sin(t)*.64,.05];}
// flor vista desde arriba (pétalos en plano XZ)
function florTop(g,x,y,z,pet,cent){for(var i=0;i<5;i++){var a=i/5*PI*2;sph(g,.05,pet,x+Math.cos(a)*.09,y,z+Math.sin(a)*.09,6,5);}sph(g,.05,cent||0xffd700,x,y,z,6,5);}
// flor vista de frente (pétalos en plano XY)
function florFrente(g,x,y,z,pet,cent){for(var i=0;i<5;i++){var a=i/5*PI*2;sph(g,.05,pet,x+Math.cos(a)*.09,y+Math.sin(a)*.09,z,6,5);}sph(g,.05,cent||0xffd700,x,y,z,6,5);}
// lazo / moño: dos conos aplanados + nudo central
function lazo(g,x,y,z,col,esc,rz){esc=esc||1;cono(g,.09*esc,.16*esc,4,col,x-.09*esc,y,z,0,0,rz||.9);cono(g,.09*esc,.16*esc,4,col,x+.09*esc,y,z,0,0,-(rz||.9));sph(g,.045*esc,col,x,y,z,6,5);}
// oreja puntiaguda de gato/zorro: cono + interior rosado/blanco
function orejaPico(g,s,col,inner,alto,ancho){cono(g,ancho||.11,alto||.3,4,col,s*.33,.62,0,0,0,-s*.35);cono(g,(ancho||.11)*.55,(alto||.3)*.6,4,inner,s*.33,.6,-.05,0,0,-s*.35);}
var L=[
{id:'diadema_tela',nom:'Diadema de tela',b:function(c){var g=G();banda(g,c.ropa,.05);return g;}},
{id:'diadema_tela_gruesa',nom:'Diadema de tela gruesa',b:function(c){var g=G();banda(g,c.ropa2,.08);return g;}},
{id:'diadema_nudo',nom:'Diadema con nudo',b:function(c){var g=G();banda(g,c.ropa,.045);box(g,.14,.08,.1,c.ropa,0,.68,.05,0,0,.4);return g;}},
{id:'diadema_lazo',nom:'Diadema con lazo',b:function(c){var g=G();banda(g,c.ropa,.04);lazo(g,0,.72,.05,c.ropa2,1.2);return g;}},
{id:'diadema_lazo_lateral',nom:'Diadema con lazo lateral',b:function(c){var g=G();banda(g,c.ropa,.04);var p=pt(PI/4);lazo(g,p[0],p[1],p[2],c.ropa2,1,0);return g;}},
{id:'diadema_doble_lazo',nom:'Diadema con dos lazos',b:function(c){var g=G();banda(g,c.ropa,.04);lazo(g,0,.72,.05,c.ropa2,1);var p=pt(PI/5);lazo(g,-p[0],p[1],p[2],c.ropa,.8,0);return g;}},
{id:'diadema_orejas_gato',nom:'Diadema orejas de gato',b:function(c){var g=G();banda(g,0x222222,.035);[-1,1].forEach(function(s){orejaPico(g,s,c.ropa,0xffb6c1,.3,.11);});return g;}},
{id:'diadema_orejas_conejo',nom:'Diadema orejas de conejo',b:function(c){var g=G();banda(g,0xffffff,.035);[-1,1].forEach(function(s){var e=sph(g,.11,0xffffff,s*.3,.78,0,8,6);e.scale.set(.7,1.8,.5);var i=sph(g,.06,0xffb6c1,s*.3,.76,-.06,6,5);i.scale.set(.6,1.6,.4);});return g;}},
{id:'diadema_orejas_oso',nom:'Diadema orejas de oso',b:function(c){var g=G();banda(g,0x8b5a2b,.04);[-1,1].forEach(function(s){var e=sph(g,.13,0x8b5a2b,s*.42,.6,0,8,6);e.scale.set(1,.9,.5);sph(g,.07,0xd2a679,s*.42,.58,-.06,6,5);});return g;}},
{id:'diadema_orejas_zorro',nom:'Diadema orejas de zorro',b:function(c){var g=G();banda(g,0xd2691e,.035);[-1,1].forEach(function(s){orejaPico(g,s,0xd2691e,0xffffff,.42,.12);});return g;}},
{id:'diadema_orejas_raton',nom:'Diadema orejas de ratón',b:function(c){var g=G();banda(g,0x333333,.035);[-1,1].forEach(function(s){sph(g,.16,0x333333,s*.4,.62,0,10,7);sph(g,.1,0xffb6c1,s*.4,.6,-.07,8,6);});return g;}},
{id:'diadema_orejas_perro',nom:'Diadema orejas de perro caídas',b:function(c){var g=G();banda(g,0x6b4423,.04);[-1,1].forEach(function(s){var e=box(g,.12,.3,.04,0x6b4423,s*.5,.42,0,0,0,s*.25);});return g;}},
{id:'diadema_cuernos_diablo',nom:'Diadema cuernos de diablo',b:function(c){var g=G();banda(g,0xcc2222,.035);[-1,1].forEach(function(s){cono(g,.09,.34,6,0xcc2222,s*.32,.72,0,0,0,-s*.5);});return g;}},
{id:'diadema_cuernos_vikingo',nom:'Diadema cuernos de vikingo',b:function(c){var g=G();banda(g,0x8b7355,.04);[-1,1].forEach(function(s){cono(g,.08,.4,8,0xf5f5dc,s*.5,.55,0,0,0,-s*1.35);});return g;}},
{id:'diadema_cuerno_unicornio',nom:'Diadema cuerno de unicornio',b:function(c){var g=G();banda(g,0xffffff,.035);cono(g,.09,.42,8,0xffd700,0,.85,-.05,0,0,0);estrella(g,.05,0xffd700,-.35,.6,.05);estrella(g,.05,0xffd700,.35,.6,.05);return g;}},
{id:'diadema_cuernos_cabra',nom:'Diadema cuernos de cabra',b:function(c){var g=G();banda(g,0x5a4632,.04);[-1,1].forEach(function(s){var h=tor(g,.16,.045,0xd2b48c,s*.4,.6,0,0,0,0,PI*1.2);h.rotation.y=s*.5;});return g;}},
{id:'diadema_antenas',nom:'Diadema con antenas',b:function(c){var g=G();banda(g,c.ropa,.035);[-1,1].forEach(function(s){cyl(g,.015,.015,.3,6,c.ropa,s*.25,.78,0,0,0,-s*.25);sph(g,.05,c.ropa2,s*.32,.95,0,6,5);});return g;}},
{id:'diadema_antenas_luces',nom:'Diadema antenas con luces',b:function(c){var g=G();banda(g,0x222222,.03);[-1,1].forEach(function(s){cyl(g,.012,.012,.32,6,0x888888,s*.25,.8,0,0,0,-s*.25);sph(g,.06,s<0?0xff2fd6:0x00e5ff,s*.33,.98,0,8,6);});return g;}},
{id:'diadema_antenas_mariposa',nom:'Diadema antenas de mariposa',b:function(c){var g=G();banda(g,0x333333,.03);[-1,1].forEach(function(s){cyl(g,.012,.012,.3,6,0x333333,s*.22,.78,0,0,0,-s*.2);var w=box(g,.16,.1,.02,0xff69b4,s*.3,.98,0,0,0,s*.5);});return g;}},
{id:'diadema_flores',nom:'Corona de flores',b:function(c){var g=G();tor(g,.55,.04,0x3a8a3a,0,.38,0,PI/2);var cols=[0xff69b4,0xffd700,0xffffff,0xff6347,0xdda0dd,0xffa500];for(var i=0;i<6;i++){var a=i/6*PI*2;florTop(g,Math.cos(a)*.55,.42,Math.sin(a)*.55,cols[i],0xffd700);}return g;}},
{id:'diadema_flor_grande',nom:'Diadema con flor grande',b:function(c){var g=G();banda(g,0x2e7d32,.035);florFrente(g,0,.62,-.1,0xff69b4,0xffd700);return g;}},
{id:'diadema_rosas',nom:'Diadema de rosas',b:function(c){var g=G();banda(g,0x2e7d32,.035);[-.45,0,.45].forEach(function(x){sph(g,.09,0xcc1133,x,.62,-.05,8,6);sph(g,.05,0xcc1133,x,.7,-.05,6,5);});return g;}},
{id:'diadema_girasol',nom:'Diadema de girasol',b:function(c){var g=G();banda(g,0x2e7d32,.035);sph(g,.1,0x6b4423,0,.62,-.12,8,6);for(var i=0;i<8;i++){var a=i/8*PI*2;box(g,.05,.12,.02,0xffd700,Math.cos(a)*.14,.62+Math.sin(a)*.14,-.12,0,0,a);}return g;}},
{id:'diadema_margaritas',nom:'Diadema de margaritas',b:function(c){var g=G();banda(g,0x2e7d32,.03);for(var i=0;i<5;i++){var t=PI/6+i*PI/12,p=pt(t);florFrente(g,p[0],p[1],p[2]-.12,0xffffff,0xffd700);}return g;}},
{id:'diadema_lavanda',nom:'Diadema de lavanda',b:function(c){var g=G();banda(g,0x2e7d32,.03);[-1,1].forEach(function(s){cyl(g,.015,.015,.3,6,0x2e7d32,s*.3,.72,0,0,0,-s*.3);for(var k=0;k<4;k++)sph(g,.035,0x9370db,s*.3+(k%2?.02:-.02),.62+k*.06,0,6,5);});return g;}},
{id:'diadema_perlas',nom:'Diadema de perlas',b:function(c){var g=G();banda(g,0xdddddd,.02);for(var i=0;i<9;i++){var t=PI/8+i*PI*3/32,p=pt(t);sph(g,.045,0xffffff,p[0],p[1],p[2],8,6);}return g;}},
{id:'diadema_perla_central',nom:'Diadema con perla central',b:function(c){var g=G();banda(g,0xdddddd,.025);sph(g,.09,0xffffff,0,.7,.05,10,8);return g;}},
{id:'diadema_estrellas',nom:'Diadema de estrellas',b:function(c){var g=G();banda(g,0x1a1a4e,.03);for(var i=0;i<5;i++){var t=PI/5+i*PI*3/15,p=pt(t);estrella(g,.06,0xffd700,p[0],p[1],p[2]);}return g;}},
{id:'diadema_estrella_grande',nom:'Diadema con estrella grande',b:function(c){var g=G();banda(g,0x1a1a4e,.03);estrella(g,.13,0xffd700,0,.68,-.05);return g;}},
{id:'diadema_luna',nom:'Diadema con luna',b:function(c){var g=G();banda(g,0x1a1a4e,.03);var m=tor(g,.12,.04,0xfff8dc,0,.72,-.05,0,0,0,PI*1.4);estrella(g,.04,0xfff8dc,.18,.6,-.05);return g;}},
{id:'diadema_sol',nom:'Diadema con sol',b:function(c){var g=G();banda(g,0xff8c00,.035);sph(g,.09,0xffd700,0,.7,-.05,8,6);for(var i=0;i<8;i++){var a=i/8*PI*2;cono(g,.02,.09,4,0xffd700,Math.cos(a)*.13,.7+Math.sin(a)*.13,-.05,0,0,a+PI);}return g;}},
{id:'diadema_metalica',nom:'Diadema metálica dorada',b:function(c){var g=G();banda(g,0xd4af37,.02);return g;}},
{id:'diadema_metalica_doble',nom:'Diadema metálica doble',b:function(c){var g=G();tor(g,.64,.018,0xd4af37,0,0,.05,0,0,0,PI);tor(g,.58,.018,0xd4af37,0,0,.12,0,0,0,PI);return g;}},
{id:'diadema_cadena',nom:'Diadema de cadena',b:function(c){var g=G();banda(g,0x888888,.015);for(var i=0;i<7;i++){var t=PI/7+i*PI*5/35,p=pt(t);tor(g,.05,.012,0xd4af37,p[0],p[1],p[2],0,0,t);}return g;}},
{id:'diadema_deportiva',nom:'Diadema deportiva',b:function(c){var g=G();banda(g,c.ropa,.09);return g;}},
{id:'diadema_deportiva_rayas',nom:'Diadema deportiva con rayas',b:function(c){var g=G();banda(g,c.ropa,.09);tor(g,.66,.015,0xffffff,0,0,.05,0,0,0,PI);tor(g,.62,.015,0xffffff,0,0,.05,0,0,0,PI);return g;}},
{id:'diadema_trenzada',nom:'Diadema trenzada',b:function(c){var g=G();for(var i=0;i<13;i++){var t=i/12*PI,p=pt(t);sph(g,.042,i%2?c.ropa:c.ropa2,p[0],p[1],p[2],6,5);}return g;}},
{id:'diadema_turbante',nom:'Diadema turbante',b:function(c){var g=G();banda(g,c.ropa,.1);sph(g,.1,c.ropa2,0,.62,-.15,8,6);box(g,.1,.14,.08,c.ropa2,0,.6,-.2,0,0,.3);return g;}},
{id:'diadema_panuelo',nom:'Diadema pañuelo con colas',b:function(c){var g=G();banda(g,c.ropa,.06);var p=pt(PI/6);box(g,.1,.3,.03,c.ropa2,p[0],p[1]-.15,p[2],0,0,.4);box(g,.1,.22,.03,c.ropa,p[0]+.08,p[1]-.12,p[2],0,0,-.3);return g;}},
{id:'diadema_tiara',nom:'Diadema tiara',b:function(c){var g=G();banda(g,0xd4af37,.025);cono(g,.05,.2,4,0xd4af37,0,.78,-.02);cono(g,.04,.14,4,0xd4af37,-.25,.7,-.02);cono(g,.04,.14,4,0xd4af37,.25,.7,-.02);sph(g,.035,0xff0000,0,.72,-.06,6,5);return g;}},
{id:'diadema_corona_picos',nom:'Diadema corona de picos',b:function(c){var g=G();banda(g,0xd4af37,.03);for(var i=0;i<5;i++){var t=PI/6+i*PI/12,p=pt(t);cono(g,.045,.18,4,0xd4af37,p[0],p[1]+.06,p[2]);}return g;}},
{id:'diadema_halo',nom:'Diadema halo flotante',b:function(c){var g=G();tor(g,.4,.03,0xffe98a,0,.92,0,PI/2);return g;}},
{id:'diadema_plumas',nom:'Diadema de plumas',b:function(c){var g=G();banda(g,0x333333,.035);[-.3,0,.3].forEach(function(x,i){var f=box(g,.09,.3,.02,[0xff69b4,0x00bfff,0xffd700][i],x,.8,0,0,0,(x)*.8);});return g;}},
{id:'diadema_pluma_india',nom:'Diadema pluma india',b:function(c){var g=G();banda(g,0x8b4513,.035);[-.2,0,.2].forEach(function(x,i){cono(g,.05,.42,4,[0xff0000,0xffffff,0x0000ff][i],x,.85,0,0,0,x*1.2);});return g;}},
{id:'diadema_mariposa',nom:'Diadema con mariposa',b:function(c){var g=G();banda(g,c.ropa,.035);box(g,.16,.12,.02,0xff69b4,.18,.78,-.05,0,0,.5);box(g,.16,.12,.02,0xff69b4,-.18,.78,-.05,0,0,-.5);cyl(g,.02,.02,.12,6,0x333333,0,.78,-.05,0,0,PI/2);return g;}},
{id:'diadema_abeja',nom:'Diadema con abeja',b:function(c){var g=G();banda(g,c.ropa,.035);sph(g,.08,0xffd700,.2,.72,-.08,8,6);box(g,.16,.02,.02,0x222222,.2,.74,-.14,0,0,.3);box(g,.16,.02,.02,0x222222,.2,.7,-.14,0,0,-.3);box(g,.08,.1,.01,0xffffff,.28,.78,-.02,0,0,.4);return g;}},
{id:'diadema_cerezas',nom:'Diadema con cerezas',b:function(c){var g=G();banda(g,0x2e7d32,.035);sph(g,.07,0xcc1133,-.15,.66,-.1,8,6);sph(g,.07,0xcc1133,.15,.66,-.1,8,6);cyl(g,.012,.012,.14,6,0x2e7d32,0,.78,-.1,0,0,.5);return g;}},
{id:'diadema_fresas',nom:'Diadema con fresas',b:function(c){var g=G();banda(g,0x2e7d32,.035);[-.25,0,.25].forEach(function(x){cono(g,.07,.12,8,0xcc1133,x,.64,-.08,0,0,0);sph(g,.03,0x2e7d32,x,.72,-.08,6,5);});return g;}},
{id:'diadema_lazos_mini',nom:'Diadema con mini lazos',b:function(c){var g=G();banda(g,c.ropa,.035);for(var i=0;i<4;i++){var t=PI/5+i*PI*3/15,p=pt(t);lazo(g,p[0],p[1],p[2],i%2?c.ropa2:0xff69b4,.55,0);}return g;}},
{id:'diadema_cristales',nom:'Diadema de cristales',b:function(c){var g=G();banda(g,0x888888,.02);var mt=new T.MeshStandardMaterial({color:0x99ddff,roughness:.2,transparent:true,opacity:.7});for(var i=0;i<5;i++){var t=PI/6+i*PI/12,p=pt(t);oct(g,.06,mt,p[0],p[1]+.04,p[2]);}return g;}},
{id:'diadema_brillos',nom:'Diadema con brillos',b:function(c){var g=G();banda(g,0x222222,.03);for(var i=0;i<8;i++){var t=PI/9+i*PI*7/63,p=pt(t);sph(g,.03,i%2?0xffd700:0xffffff,p[0],p[1],p[2],6,5);}return g;}},
{id:'diadema_neon',nom:'Diadema neón',b:function(c){var g=G();banda(g,0xff2fd6,.045);sph(g,.04,0x00e5ff,.3,.6,.05,6,5);sph(g,.04,0x00e5ff,-.3,.6,.05,6,5);sph(g,.04,0x00e5ff,0,.72,.05,6,5);return g;}},
{id:'diadema_arcoiris',nom:'Diadema arcoíris',b:function(c){var g=G();banda(g,0xffffff,.035);var cols=[0xff0000,0xffa500,0xffd700,0x00aa00,0x0066ff,0x8a2be2];for(var i=0;i<6;i++){var t=PI/7+i*PI*5/35,p=pt(t);sph(g,.05,cols[i],p[0],p[1],p[2],8,6);}return g;}},
{id:'diadema_copos_nieve',nom:'Diadema con copos de nieve',b:function(c){var g=G();banda(g,0xdddddd,.035);[-.35,0,.35].forEach(function(x){box(g,.14,.03,.02,0xffffff,x,.66,-.05);box(g,.03,.14,.02,0xffffff,x,.66,-.05);box(g,.14,.03,.02,0xffffff,x,.66,-.05,0,0,PI/4);});return g;}},
{id:'diadema_calabaza',nom:'Diadema con calabaza',b:function(c){var g=G();banda(g,0x2e7d32,.035);sph(g,.1,0xff8c00,0,.68,-.08,8,6);cyl(g,.02,.02,.1,6,0x2e7d32,0,.8,-.08);return g;}},
{id:'diadema_fantasma',nom:'Diadema con fantasmita',b:function(c){var g=G();banda(g,0xffffff,.035);sph(g,.07,0xffffff,.2,.72,-.05,8,6);cono(g,.07,.12,8,0xffffff,.2,.62,-.05,0,0,PI);sph(g,.015,0x222222,.17,.74,-.12,6,5);sph(g,.015,0x222222,.23,.74,-.12,6,5);return g;}},
{id:'diadema_navidad',nom:'Diadema navideña',b:function(c){var g=G();banda(g,0xcc2222,.04);box(g,.16,.08,.03,0x2e7d32,-.2,.68,-.05,0,0,.5);box(g,.16,.08,.03,0x2e7d32,.2,.68,-.05,0,0,-.5);sph(g,.04,0xcc2222,-.12,.7,-.1,6,5);sph(g,.04,0xcc2222,.12,.7,-.1,6,5);sph(g,.04,0xffd700,0,.74,-.05,6,5);return g;}},
{id:'diadema_campanita',nom:'Diadema con campanita',b:function(c){var g=G();banda(g,0x8b0000,.04);cono(g,.06,.1,8,0xffd700,0,.72,-.05);sph(g,.03,0xffd700,0,.65,-.05,6,5);return g;}}
];
var out=[];
L.forEach(function(o){out.push({id:o.id,nom:o.nom,cat:'diadema',ancla:'cabeza',build:o.b});});
window.CATALOGO_DIADEMAS=out;
})();
