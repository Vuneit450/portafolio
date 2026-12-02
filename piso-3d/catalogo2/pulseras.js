// Pulseras para personalizar asesores — catálogo procedural Three.js (low-poly, flatShading).
// Patrón del catálogo existente (piso-3d/catalogo/accesorios.js). Ancla: 'persona' (grupo P).
// Muñeca izquierda en (-.5,.32,0) — misma referencia que el 'reloj' del catálogo existente
// (el brazo cuelga del hombro en (±.5,1.02,0)). Las entradas *_doble van en AMBAS muñecas.
// Nota: como el 'reloj' existente, van ancladas al grupo persona, no al brazo: quedan en su
// sitio con los brazos colgando; no siguen el balanceo del brazo.
// Inspiración de variedad: Sims/Zepeto (pulseras de amistad, cuentas, kandi, cuero, brazaletes),
// Roblox (charms, cadenas, relojes). Geometría ORIGINAL — nada copiado de juegos.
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
// anillo alrededor de la muñeca (x = -.5 izquierda, +.5 derecha)
function anillo(g,col,tubo,x){return tor(g,.08,tubo||.025,col,x,.32,0,PI/2,0,0);}
// cuentas alrededor del anillo: n esferas en el plano XZ centradas en (x,.32,0)
function cuentas(g,n,cols,x,r){for(var i=0;i<n;i++){var a=i/n*PI*2;sph(g,r||.032,cols[i%cols.length],x+Math.cos(a)*.08,.32,Math.sin(a)*.08,6,5);}}
// corazón simple: dos esferas + cono invertido
function corazon(g,x,y,z,col,esc){esc=esc||1;sph(g,.035*esc,col,x-.03*esc,y+.01*esc,z,6,5);sph(g,.035*esc,col,x+.03*esc,y+.01*esc,z,6,5);cono(g,.05*esc,.08*esc,4,col,x,y-.03*esc,z,0,0,PI);}
var L=[
{id:'pulsera_cuentas',nom:'Pulsera de cuentas',b:function(c){var g=G();cuentas(g,10,[c.ropa,c.ropa2],-.5,.032);return g;}},
{id:'pulsera_cuentas_colores',nom:'Pulsera de cuentas de colores',b:function(c){var g=G();cuentas(g,10,[0xff0000,0xffa500,0xffd700,0x00aa00,0x0066ff,0x8a2be2],-.5,.032);return g;}},
{id:'pulsera_cuentas_madera',nom:'Pulsera de cuentas de madera',b:function(c){var g=G();cuentas(g,10,[0x8b5a2b,0x6b4423],-.5,.035);return g;}},
{id:'pulsera_cuero',nom:'Pulsera de cuero',b:function(c){var g=G();anillo(g,0x6b4423,.045,-.5);return g;}},
{id:'pulsera_cuero_trenzada',nom:'Pulsera de cuero trenzado',b:function(c){var g=G();anillo(g,0x6b4423,.02,-.5);tor(g,.085,.015,0x8b5a2b,-.5,.30,0,PI/2);tor(g,.085,.015,0x4a2f18,-.5,.34,0,PI/2);return g;}},
{id:'pulsera_cuero_tachuelas',nom:'Pulsera de cuero con tachuelas',b:function(c){var g=G();anillo(g,0x3a2414,.04,-.5);for(var i=0;i<6;i++){var a=i/6*PI*2;cono(g,.015,.05,4,0xd4af37,-.5+Math.cos(a)*.08,.32,Math.sin(a)*.08,0,0,0);}return g;}},
{id:'pulsera_metalica',nom:'Pulsera metálica dorada',b:function(c){var g=G();anillo(g,0xd4af37,.03,-.5);return g;}},
{id:'pulsera_plata',nom:'Pulsera metálica plateada',b:function(c){var g=G();anillo(g,0xc0c0c0,.03,-.5);return g;}},
{id:'pulsera_cobre',nom:'Pulsera de cobre',b:function(c){var g=G();anillo(g,0xb87333,.03,-.5);return g;}},
{id:'pulsera_dije_corazon',nom:'Pulsera con dije de corazón',b:function(c){var g=G();anillo(g,0xd4af37,.022,-.5);corazon(g,-.5,.2,-.02,0xcc1133,1);return g;}},
{id:'pulsera_dije_estrella',nom:'Pulsera con dije de estrella',b:function(c){var g=G();anillo(g,0xc0c0c0,.022,-.5);estrella(g,.05,0xffd700,-.5,.19,-.02);return g;}},
{id:'pulsera_dije_luna',nom:'Pulsera con dije de luna',b:function(c){var g=G();anillo(g,0xd4af37,.022,-.5);tor(g,.05,.015,0xfff8dc,-.5,.19,-.02,0,0,0,PI*1.4);return g;}},
{id:'pulsera_dije_llave',nom:'Pulsera con dije de llave',b:function(c){var g=G();anillo(g,0x8b7355,.025,-.5);cyl(g,.012,.012,.1,6,0xd4af37,-.5,.2,-.02);tor(g,.025,.01,0xd4af37,-.5,.26,-.02);box(g,.03,.015,.015,0xd4af37,-.47,.16,-.02);return g;}},
{id:'pulsera_dije_candado',nom:'Pulsera con dije de candado',b:function(c){var g=G();anillo(g,0x333333,.022,-.5);box(g,.05,.06,.02,0xd4af37,-.5,.19,-.02);tor(g,.02,.008,0xd4af37,-.5,.23,-.02,0,0,0,PI);return g;}},
{id:'pulsera_hilo_rojo',nom:'Pulsera de hilo rojo',b:function(c){var g=G();anillo(g,0xcc2222,.012,-.5);return g;}},
{id:'pulsera_hilo_azul',nom:'Pulsera de hilo azul',b:function(c){var g=G();anillo(g,0x2266cc,.012,-.5);sph(g,.025,0x2266cc,-.5,.32,-.08,6,5);return g;}},
{id:'pulsera_amistad',nom:'Pulsera de la amistad',b:function(c){var g=G();anillo(g,0xff69b4,.014,-.5);sph(g,.028,0xffd700,-.5,.32,-.08,6,5);sph(g,.028,0x00bfff,-.42,.32,-.04,6,5);sph(g,.028,0xff6347,-.58,.32,-.04,6,5);return g;}},
{id:'pulsera_trenzada',nom:'Pulsera trenzada',b:function(c){var g=G();tor(g,.075,.013,c.ropa,-.5,.32,0,PI/2);tor(g,.08,.013,c.ropa2,-.5,.32,0,PI/2);tor(g,.085,.013,0xffffff,-.5,.32,0,PI/2);return g;}},
{id:'pulsera_reloj',nom:'Pulsera reloj clásico',b:function(c){var g=G();anillo(g,0x6b4423,.03,-.5);cyl(g,.06,.06,.04,12,0xdddddd,-.5,.32,-.09,PI/2);box(g,.008,.04,.005,0x222222,-.5,.34,-.115);box(g,.03,.008,.005,0x222222,-.5,.32,-.115);return g;}},
{id:'pulsera_reloj_digital',nom:'Pulsera reloj digital',b:function(c){var g=G();anillo(g,0x222222,.035,-.5);box(g,.11,.07,.03,0x111111,-.5,.32,-.1);box(g,.07,.03,.005,0x00ff66,-.5,.32,-.118);return g;}},
{id:'pulsera_smartwatch',nom:'Pulsera smartwatch',b:function(c){var g=G();anillo(g,0x111111,.03,-.5);box(g,.1,.09,.035,0x111111,-.5,.32,-.1);box(g,.07,.05,.005,0x3399ff,-.5,.32,-.12);box(g,.015,.03,.01,0x888888,-.44,.32,-.1);return g;}},
{id:'pulsera_fitness',nom:'Pulsera fitness',b:function(c){var g=G();anillo(g,0x222222,.055,-.5);box(g,.05,.05,.02,0x00cc66,-.5,.32,-.09);return g;}},
{id:'pulsera_goma',nom:'Pulsera de goma',b:function(c){var g=G();anillo(g,c.ropa,.055,-.5);return g;}},
{id:'pulsera_goma_neon',nom:'Pulsera de goma neón',b:function(c){var g=G();anillo(g,0xff2fd6,.05,-.5);return g;}},
{id:'pulsera_charms',nom:'Pulsera con charms',b:function(c){var g=G();anillo(g,0xd4af37,.02,-.5);corazon(g,-.5,.19,-.03,0xcc1133,.8);estrella(g,.035,0x00bfff,-.44,.21,-.02);sph(g,.03,0xff69b4,-.56,.21,-.02,6,5);return g;}},
{id:'pulsera_perlas',nom:'Pulsera de perlas',b:function(c){var g=G();cuentas(g,10,[0xffffff],-.5,.03);return g;}},
{id:'pulsera_conchas',nom:'Pulsera de conchas',b:function(c){var g=G();for(var i=0;i<8;i++){var a=i/8*PI*2;var s=sph(g,.035,0xffe4c4,-.5+Math.cos(a)*.08,.32,Math.sin(a)*.08,6,5);s.scale.set(1,.6,1);}return g;}},
{id:'pulsera_piedras',nom:'Pulsera de piedras',b:function(c){var g=G();for(var i=0;i<8;i++){var a=i/8*PI*2;ico(g,.035,[0x708090,0x556b2f,0x8b4513,0x4682b4][i%4],-.5+Math.cos(a)*.08,.32,Math.sin(a)*.08);}return g;}},
{id:'pulsera_cristal',nom:'Pulsera de cristal',b:function(c){var g=G();var mt=new T.MeshStandardMaterial({color:0x99ddff,roughness:.2,transparent:true,opacity:.7});cuentas(g,9,[mt],-.5,.032);return g;}},
{id:'pulsera_oro_gruesa',nom:'Pulsera brazalete de oro',b:function(c){var g=G();anillo(g,0xd4af37,.05,-.5);return g;}},
{id:'pulsera_argollas',nom:'Pulsera de tres argollas',b:function(c){var g=G();tor(g,.08,.014,0xd4af37,-.5,.295,0,PI/2);tor(g,.08,.014,0xd4af37,-.5,.32,0,PI/2);tor(g,.08,.014,0xd4af37,-.5,.345,0,PI/2);return g;}},
{id:'pulsera_cadena',nom:'Pulsera de cadena',b:function(c){var g=G();for(var i=0;i<8;i++){var a=i/8*PI*2;tor(g,.028,.009,0xd4af37,-.5+Math.cos(a)*.08,.32,Math.sin(a)*.08,PI/2,0,a);}return g;}},
{id:'pulsera_eslabones',nom:'Pulsera de eslabones',b:function(c){var g=G();for(var i=0;i<6;i++){var a=i/6*PI*2;tor(g,.04,.011,0xc0c0c0,-.5+Math.cos(a)*.08,.32,Math.sin(a)*.08,PI/2,0,a);}return g;}},
{id:'pulsera_tela',nom:'Pulsera de tela',b:function(c){var g=G();anillo(g,c.ropa2,.06,-.5);return g;}},
{id:'pulsera_pano',nom:'Pulsera pañuelo',b:function(c){var g=G();anillo(g,c.ropa,.06,-.5);box(g,.06,.08,.04,c.ropa2,-.5,.24,-.05,0,0,.3);box(g,.05,.14,.02,c.ropa,-.46,.18,-.05,0,0,-.3);return g;}},
{id:'pulsera_deportiva',nom:'Pulsera deportiva',b:function(c){var g=G();anillo(g,0xffffff,.075,-.5);return g;}},
{id:'pulsera_luces',nom:'Pulsera con luces LED',b:function(c){var g=G();anillo(g,0x222222,.03,-.5);for(var i=0;i<6;i++){var a=i/6*PI*2;sph(g,.014,[0xff0000,0x00ff00,0x0066ff][i%3],-.5+Math.cos(a)*.085,.32,Math.sin(a)*.085,6,5);}return g;}},
{id:'pulsera_campanitas',nom:'Pulsera con campanitas',b:function(c){var g=G();anillo(g,0x8b7355,.025,-.5);for(var i=0;i<3;i++){var a=i/3*PI*2+.5;cono(g,.025,.04,8,0xffd700,-.5+Math.cos(a)*.08,.24,Math.sin(a)*.08,0,0,PI);sph(g,.012,0xffd700,-.5+Math.cos(a)*.08,.215,Math.sin(a)*.08,6,5);}return g;}},
{id:'pulsera_cascabeles',nom:'Pulsera con cascabeles',b:function(c){var g=G();anillo(g,0xcc2222,.03,-.5);for(var i=0;i<5;i++){var a=i/5*PI*2;sph(g,.025,0xd4af37,-.5+Math.cos(a)*.08,.22,Math.sin(a)*.08,6,5);}return g;}},
{id:'pulsera_flores',nom:'Pulsera con flores',b:function(c){var g=G();anillo(g,0x2e7d32,.025,-.5);for(var i=0;i<4;i++){var a=i/4*PI*2+.4;var x=-.5+Math.cos(a)*.08,z=Math.sin(a)*.08;for(var k=0;k<5;k++){var b=k/5*PI*2;sph(g,.018,[0xff69b4,0xffd700,0xffffff,0xff6347][i],x+Math.cos(b)*.03,.32,z+Math.sin(b)*.03,6,5);}sph(g,.014,0xffd700,x,.32,z,6,5);}return g;}},
{id:'pulsera_mariposa',nom:'Pulsera con mariposa',b:function(c){var g=G();anillo(g,c.ropa,.025,-.5);box(g,.06,.045,.01,0xff69b4,-.44,.22,-.03,0,0,.4);box(g,.06,.045,.01,0xff69b4,-.56,.22,-.03,0,0,-.4);cyl(g,.008,.008,.05,6,0x333333,-.5,.22,-.03);return g;}},
{id:'pulsera_pez',nom:'Pulsera con pez',b:function(c){var g=G();anillo(g,0x0066cc,.025,-.5);cono(g,.025,.07,6,0xffa500,-.5,.2,-.02,0,0,PI/2);box(g,.03,.04,.01,0xffa500,-.46,.2,-.02,0,0,.5);return g;}},
{id:'pulsera_estrella_mar',nom:'Pulsera con estrella de mar',b:function(c){var g=G();anillo(g,0x2e7d32,.025,-.5);for(var i=0;i<5;i++){var a=i/5*PI*2;cono(g,.012,.05,4,0xff8c00,-.5+Math.cos(a)*.02,.19+Math.sin(a)*.02,-.02,0,0,a);}sph(g,.02,0xff8c00,-.5,.19,-.02,6,5);return g;}},
{id:'pulsera_ancla',nom:'Pulsera con ancla',b:function(c){var g=G();anillo(g,0x1a3a5c,.025,-.5);cyl(g,.01,.01,.09,6,0xd4af37,-.5,.19,-.02);box(g,.05,.012,.012,0xd4af37,-.5,.15,-.02);tor(g,.02,.007,0xd4af37,-.5,.15,-.02,0,0,0,PI);return g;}},
{id:'pulsera_corona',nom:'Pulsera con coronita',b:function(c){var g=G();anillo(g,0x8b7355,.025,-.5);cyl(g,.03,.035,.04,8,0xffd700,-.5,.2,-.02);cono(g,.012,.03,4,0xffd700,-.52,.23,-.02);cono(g,.012,.03,4,0xffd700,-.5,.24,-.02);cono(g,.012,.03,4,0xffd700,-.48,.23,-.02);return g;}},
{id:'pulsera_pluma',nom:'Pulsera con pluma',b:function(c){var g=G();anillo(g,0x6b4423,.025,-.5);var f=box(g,.03,.09,.01,0x00bfff,-.5,.2,-.02,0,0,.3);return g;}},
{id:'pulsera_hoja',nom:'Pulsera con hoja',b:function(c){var g=G();anillo(g,0x8b7355,.025,-.5);var h=sph(g,.035,0x2e7d32,-.5,.2,-.02,6,5);h.scale.set(.7,1.4,.3);return g;}},
{id:'pulsera_sol',nom:'Pulsera con sol',b:function(c){var g=G();anillo(g,0xff8c00,.025,-.5);sph(g,.035,0xffd700,-.5,.19,-.02,8,6);for(var i=0;i<6;i++){var a=i/6*PI*2;cono(g,.008,.03,4,0xffd700,-.5+Math.cos(a)*.045,.19+Math.sin(a)*.045,-.02,0,0,a+PI);}return g;}},
{id:'pulsera_arcoiris',nom:'Pulsera arcoíris',b:function(c){var g=G();cuentas(g,12,[0xff0000,0xffa500,0xffd700,0x00aa00,0x0066ff,0x8a2be2],-.5,.03);return g;}},
{id:'pulsera_nudos',nom:'Pulsera de nudos',b:function(c){var g=G();anillo(g,0x8b4513,.028,-.5);for(var i=0;i<4;i++){var a=i/4*PI*2+.3;sph(g,.032,0x6b4423,-.5+Math.cos(a)*.08,.32,Math.sin(a)*.08,6,5);}return g;}},
{id:'pulsera_puas',nom:'Pulsera con púas',b:function(c){var g=G();anillo(g,0x222222,.03,-.5);for(var i=0;i<8;i++){var a=i/8*PI*2;cono(g,.015,.05,4,0xdddddd,-.5+Math.cos(a)*.08,.38,Math.sin(a)*.08);}return g;}},
{id:'pulsera_doble',nom:'Pulsera doble (ambas muñecas)',b:function(c){var g=G();anillo(g,c.ropa,.03,-.5);anillo(g,c.ropa,.03,.5);return g;}},
{id:'pulsera_doble_cuero',nom:'Pulsera doble de cuero',b:function(c){var g=G();anillo(g,0x6b4423,.045,-.5);anillo(g,0x6b4423,.045,.5);return g;}},
{id:'pulsera_doble_cuentas',nom:'Pulsera doble de cuentas',b:function(c){var g=G();cuentas(g,10,[c.ropa,c.ropa2],-.5,.032);cuentas(g,10,[c.ropa,c.ropa2],.5,.032);return g;}},
{id:'pulsera_doble_metal',nom:'Pulsera doble metálica',b:function(c){var g=G();anillo(g,0xd4af37,.03,-.5);anillo(g,0xd4af37,.03,.5);return g;}},
{id:'pulsera_cuerda',nom:'Pulsera de cuerda',b:function(c){var g=G();anillo(g,0xc2a878,.04,-.5);for(var i=0;i<8;i++){var a=i/8*PI*2;box(g,.015,.05,.015,0x8b7355,-.5+Math.cos(a)*.08,.32,Math.sin(a)*.08,0,a,0);}return g;}},
{id:'pulsera_tatuaje',nom:'Pulsera estilo tatuaje',b:function(c){var g=G();anillo(g,0x222222,.014,-.5);for(var i=0;i<6;i++){var a=i/6*PI*2;sph(g,.01,0x222222,-.5+Math.cos(a)*.08,.345,Math.sin(a)*.08,6,5);}return g;}},
{id:'pulsera_espinas',nom:'Pulsera de espinas',b:function(c){var g=G();anillo(g,0x2e7d32,.025,-.5);for(var i=0;i<7;i++){var a=i/7*PI*2;cono(g,.012,.05,4,0x1a5c1a,-.5+Math.cos(a)*.085,.32,Math.sin(a)*.085,0,0,a);}return g;}}
];
var out=[];
L.forEach(function(o){out.push({id:o.id,nom:o.nom,cat:'pulsera',ancla:'persona',build:o.b});});
window.CATALOGO_PULSERAS=out;
})();
