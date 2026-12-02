/* Catálogo de TELÉFONOS de escritorio — piso 3D simulador (Three.js procedural).
   Patrón: igual que piso-3d/catalogo/accesorios.js (IIFE, THREE global, low-poly,
   flatShading). Cada entrada: {id, nom, cat:'telefono', ancla:'escritorio', build(c)}.
   ANCLAJE: el grupo devuelto tiene su base en y=0 (superficie del escritorio),
   centrado en x=0, z=0, con +z hacia el asesor (la cara mira a -z, como el monitor
   del simulador). Huella típica: 0.35–0.6 u de ancho × 0.25–0.4 u de fondo,
   altura 0.05–0.35 u. El consumidor (ponerObjetos) lo coloca sobre la superficie
   del escritorio (y≈1.15 en coords del grupo del agente). `c` es la paleta del
   asesor {ropa, ropa2, pelo, piel}. Geometría 100 % original. */
(function(){
var T=THREE;
function M(c,o){var m=new T.MeshStandardMaterial({color:c,roughness:.8});if(o)for(var k in o)m[k]=o[k];return m;}
function G(){return new T.Group();}
function mesh(g,geo,c,x,y,z,rx,ry,rz){var m=new T.Mesh(geo,c.isMaterial?c:M(c));m.position.set(x||0,y||0,z||0);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;}
function box(g,w,h,d,c,x,y,z,rx,ry,rz){return mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);}
function cyl(g,rt,rb,h,s,c,x,y,z,rx,ry,rz){return mesh(g,new T.CylinderGeometry(rt,rb,h,s),c,x,y,z,rx,ry,rz);}
function tor(g,r,t,c,x,y,z,rx,ry,rz,arc,seg){return mesh(g,new T.TorusGeometry(r,t,6,seg||16,arc||Math.PI*2),c,x,y,z,rx,ry,rz);}
function sph(g,r,c,x,y,z,ws,hs){return mesh(g,new T.SphereGeometry(r,ws||8,hs||6),c,x,y,z);}
function cable(g,x0,y0,z0,x1,y1,z1,c,amp){var pts=[],n=14;amp=amp||.02;
  for(var i=0;i<=n;i++){var t=i/n;pts.push(new T.Vector3(x0+(x1-x0)*t,y0+(y1-y0)*t+Math.sin(t*Math.PI*6)*amp,z0+(z1-z0)*t+Math.cos(t*Math.PI*6)*amp));}
  var m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),32,.012,5),M(c||0x222222));g.add(m);return m;}
function baseCaja(g,w,h,d,c){return box(g,w,h,d,c,0,h/2,0);}
function baseCuna(g,w,h,d,c){var m=box(g,w,h,d,c,0,h/2,0);m.rotation.x=-.12;return m;}
function baseDomo(g,w,d,c){var s=sph(g,1,c,0,0,0,12,8);s.scale.set(w/2,.16,d/2);return s;}
/* auricular horizontal sobre su cuna: barra + dos copas */
function auricular(g,x,y,z,c,ry){var h=G();h.position.set(x,y,z);h.rotation.y=ry||0;
  box(h,.36,.05,.1,c,0,0,0);cyl(h,.06,.06,.06,10,c,-.15,.045,0);cyl(h,.06,.06,.06,10,c,.15,.045,0);
  box(h,.05,.03,.12,c,-.15,-.01,0);box(h,.05,.03,.12,c,.15,-.01,0);g.add(h);return h;}
/* auricular vertical (en cuna de carga): barra alta + copa arriba + micrófono abajo */
function auricularV(g,x,y,z,c,ry){var h=G();h.position.set(x,y,z);h.rotation.y=ry||0;
  box(h,.1,.34,.07,c,0,.17,0);cyl(h,.055,.055,.05,10,c,0,.34,0);box(h,.07,.1,.05,c,0,.05,0);
  g.add(h);return h;}
/* teclado de teclas cuadradas sobre la base (y = altura de la superficie) */
function teclado(g,x,y,z,cols,rows,bw,c,sep){sep=sep||.018;
  for(var r=0;r<rows;r++)for(var q=0;q<cols;q++)box(g,bw,.014,bw,c,x+(q-(cols-1)/2)*(bw+sep),y,z+(r-(rows-1)/2)*(bw+sep));}
/* pantalla: marco oscuro + cristal con luz propia */
function pantalla(g,x,y,z,w,h,col,rx){box(g,w+.02,h+.02,.015,0x222222,x,y,z,rx||0,0,0);
  var s=new T.MeshStandardMaterial({color:col||0x9fd8ff,roughness:.3,emissive:col||0x9fd8ff,emissiveIntensity:.55});
  mesh(g,new T.BoxGeometry(w,h,.012),s,x,y,z+.002,rx||0,0,0);}
/* disco rotatorio de teléfono antiguo */
function disco(g,x,y,z,c){cyl(g,.11,.11,.02,16,0xeeeeee,x,y,z);tor(g,.085,.012,0x333333,x,y+.012,z,Math.PI/2);
  for(var i=0;i<10;i++){var a=i/10*Math.PI*2;cyl(g,.014,.014,.012,6,0x222222,x+Math.cos(a)*.068,y+.014,z+Math.sin(a)*.068);}
  cyl(g,.028,.028,.03,10,c,x,y+.016,z);}
/* antena fina con punta */
function antena(g,x,y,z,c){cyl(g,.008,.008,.22,6,c||0x222222,x,y+.11,z);sph(g,.016,c||0x222222,x,y+.22,z,6,4);}
/* rejilla de altavoz: círculo + agujeros */
function rejilla(g,x,y,z,r){cyl(g,r,r,.012,16,0x222222,x,y,z);
  for(var i=0;i<7;i++){var a=i/7*Math.PI*2;sph(g,.011,0x111111,x+Math.cos(a)*r*.55,y+.008,z+Math.sin(a)*r*.55,5,4);}
  sph(g,.012,0x111111,x,y+.008,z,5,4);}
/* cuna para auricular: dos postes */
function cuna(g,x,z,c){box(g,.05,.07,.12,c,x,.115,z-.1);box(g,.05,.07,.12,c,x,.115,z+.1);}

var L=[
/* --- 1. fijos con cable clásicos --- */
{id:'telefono_fijo_basico',nom:'Teléfono fijo básico',b:function(c){var g=G();baseCaja(g,.5,.08,.34,0x2a2a33);cuna(g,-.16,0,0x2a2a33);auricular(g,-.16,.16,0,0x111111);teclado(g,.1,.088,0,3,4,.05,0xdddddd);return g;}},
{id:'telefono_fijo_pantalla',nom:'Teléfono fijo con pantalla',b:function(c){var g=G();baseCaja(g,.52,.08,.36,c.ropa);cuna(g,-.17,0,c.ropa);auricular(g,-.17,.16,0,0x222222);pantalla(g,.08,.09,-.1,.2,.07,0x9fd8ff,-.5);teclado(g,.08,.088,.06,3,3,.05,0xeeeeee);return g;}},
{id:'telefono_fijo_altavoz',nom:'Teléfono fijo con altavoz',b:function(c){var g=G();baseCaja(g,.52,.08,.36,0x333333);cuna(g,.18,0,0x333333);auricular(g,.18,.16,0,0x111111);rejilla(g,-.1,.088,-.06,.09);teclado(g,-.1,.088,.08,3,2,.05,0xdddddd);box(g,.08,.02,.03,0x3fb56b,-.1,.09,.14);return g;}},
{id:'telefono_fijo_doble_linea',nom:'Teléfono de dos líneas',b:function(c){var g=G();baseCaja(g,.6,.08,.36,0x2a2a33);cuna(g,-.2,0,0x2a2a33);auricular(g,-.2,.16,0,0x111111);teclado(g,.08,.088,0,3,4,.05,0xdddddd);[0x3fb56b,0xe5534b].forEach(function(col,i){box(g,.06,.02,.03,col,.2,.09,-.12+i*.08);});return g;}},
{id:'telefono_fijo_multilinea',nom:'Teléfono multilínea',b:function(c){var g=G();baseCaja(g,.62,.09,.4,0x222222);cuna(g,-.21,0,0x222222);auricular(g,-.21,.17,0,0x111111);teclado(g,.02,.098,-.02,3,4,.045,0xeeeeee);
  for(var i=0;i<8;i++)box(g,.05,.015,.03,i%2?0x3fb56b:0xf2b632,.2,.098,-.14+i*.04);pantalla(g,.12,.1,-.16,.16,.05,0x9fd8ff,-.5);return g;}},
/* --- 2. VoIP / IP --- */
{id:'telefono_voip_pantalla_color',nom:'Teléfono VoIP con pantalla a color',b:function(c){var g=G();baseCuna(g,.54,.09,.38,0x1f2a44);cuna(g,-.18,0,0x1f2a44);auricular(g,-.18,.17,0,0x111111);pantalla(g,.07,.1,-.1,.22,.1,0x66ccff,-.45);
  for(var i=0;i<4;i++)box(g,.04,.014,.02,0xdddddd,.2,.098,-.12+i*.05);teclado(g,.02,.098,.07,3,2,.05,0xeeeeee);return g;}},
{id:'telefono_voip_tactil',nom:'Teléfono VoIP táctil',b:function(c){var g=G();baseCaja(g,.5,.07,.36,0x111111);cuna(g,-.17,0,0x111111);auricular(g,-.17,.15,0,0x222222);
  var p=box(g,.26,.01,.3,0x000000,.08,.1,-.02);p.rotation.x=-.35;
  var s=new T.MeshStandardMaterial({color:0x66ccff,roughness:.2,emissive:0x3388ff,emissiveIntensity:.6});var m=mesh(g,new T.BoxGeometry(.24,.012,.28),s,.08,.105,-.02);m.rotation.x=-.35;
  box(g,.05,.014,.03,0x3fb56b,.08,.085,.15);return g;}},
{id:'telefono_voip_ejecutivo',nom:'Teléfono VoIP ejecutivo',b:function(c){var g=G();baseCaja(g,.62,.09,.42,0x2a2a33);cuna(g,.22,0,0x2a2a33);auricular(g,.22,.17,0,0x111111);pantalla(g,-.05,.1,-.12,.3,.13,0x88ddff,-.45);
  for(var i=0;i<6;i++)box(g,.045,.015,.025,0xdddddd,-.26,.098,-.14+i*.05);teclado(g,-.05,.098,.08,3,2,.05,0xeeeeee);return g;}},
/* --- 3. inalámbricos DECT --- */
{id:'telefono_inalambrico_dect',nom:'Teléfono inalámbrico DECT',b:function(c){var g=G();baseCaja(g,.3,.05,.22,c.ropa);box(g,.16,.02,.12,0x222222,0,.06,-.02);
  auricularV(g,0,.06,-.02,0x222222);pantalla(g,0,.3,-.06,.07,.05,0x9fd8ff,0);antena(g,-.12,.05,-.08,0x222222);return g;}},
{id:'telefono_inalambrico_doble',nom:'Teléfono inalámbrico doble',b:function(c){var g=G();baseCaja(g,.5,.05,.24,0x333333);
  auricularV(g,-.13,.05,0,0x222222);auricularV(g,.13,.05,0,0x222222);box(g,.08,.014,.05,0x3fb56b,0,.06,-.08);return g;}},
{id:'telefono_inalambrico_altavoz',nom:'Teléfono inalámbrico con altavoz',b:function(c){var g=G();baseCaja(g,.34,.05,.26,c.ropa2);rejilla(g,0,.058,-.07,.07);auricularV(g,.1,.05,.05,0x222222);box(g,.05,.014,.03,0xdddddd,-.12,.058,.08);return g;}},
/* --- 4. retro --- */
{id:'telefono_retro_disco',nom:'Teléfono retro de disco',b:function(c){var g=G();baseDomo(g,.5,.36,0x1a1a1a);disco(g,.08,.17,.02,0xd4af37);cuna(g,-.15,0,0x1a1a1a);auricular(g,-.15,.24,0,0x111111);return g;}},
{id:'telefono_retro_baquela',nom:'Teléfono retro de baquelita',b:function(c){var g=G();baseDomo(g,.48,.34,0x5a2d0c);disco(g,.07,.16,.03,0xd4af37);auricular(g,-.14,.24,-.02,0x2a1608);cyl(g,.03,.03,.05,8,0xd4af37,.16,.17,-.1);return g;}},
{id:'telefono_retro_746',nom:'Teléfono retro 746',b:function(c){var g=G();baseCaja(g,.5,.1,.34,0x8b0000);cuna(g,-.16,0,0x8b0000);auricular(g,-.16,.19,0,0x5a0000);teclado(g,.09,.108,0,3,4,.05,0xf5f5dc);return g;}},
{id:'telefono_retro_carrington',nom:'Teléfono retro Carrington',b:function(c){var g=G();baseCaja(g,.52,.09,.38,0x3a2414);cuna(g,-.17,0,0x3a2414);auricular(g,-.17,.18,0,0x2a1608);
  box(g,.3,.015,.16,0xd4af37,.05,.05,.22);box(g,.26,.01,.12,0xffffff,.05,.06,.22);disco(g,.1,.1,-.08,0xd4af37);return g;}},
{id:'telefono_retro_duque',nom:'Teléfono de vela (candlestick)',b:function(c){var g=G();cyl(g,.16,.19,.03,14,0x1a1a1a,0,.015,0);cyl(g,.03,.05,.3,8,0x1a1a1a,0,.18,0);
  cyl(g,.05,.05,.04,10,0x1a1a1a,0,.35,0);cyl(g,.07,.05,.08,10,0x1a1a1a,-.12,.3,0,0,0,Math.PI/2.4);
  auricular(g,-.16,.34,0,0x111111,Math.PI/2);teclado(g,.12,.04,.12,2,2,.04,0xdddddd);return g;}},
{id:'telefono_retro_pared',nom:'Teléfono de pared en soporte',b:function(c){var g=G();box(g,.3,.5,.08,0x2a2a33,0,.25,0);box(g,.26,.4,.02,0x111111,0,.25,-.05);
  auricularV(g,-.1,.05,0.06,0x222222);disco(g,.08,.12,0.06,0xd4af37);cyl(g,.14,.14,.02,12,0x333333,0,.01,0);return g;}},
/* --- 5. conferencia / contestador --- */
{id:'telefono_conferencia',nom:'Teléfono de conferencia',b:function(c){var g=G();cyl(g,.2,.22,.06,16,0x222222,0,.03,0);rejilla(g,0,.065,0,.1);
  [-1,0,1].forEach(function(i){sph(g,.035,0x444444,i*.13,.08,0,6,4);});box(g,.06,.015,.04,0x3fb56b,0,.065,.16);return g;}},
{id:'telefono_conferencia_pantalla',nom:'Teléfono de conferencia con pantalla',b:function(c){var g=G();cyl(g,.22,.24,.06,16,0x1f2a44,0,.03,0);rejilla(g,0,.065,-.02,.09);pantalla(g,0,.075,.14,.16,.05,0x9fd8ff,-.4);
  [-1,1].forEach(function(s){sph(g,.03,0x444444,s*.16,.08,0,6,4);});return g;}},
{id:'telefono_contestador',nom:'Teléfono con contestador',b:function(c){var g=G();baseCaja(g,.56,.09,.36,0x333333);cuna(g,-.19,0,0x333333);auricular(g,-.19,.17,0,0x111111);
  box(g,.16,.05,.02,0x111111,.1,.1,-.14);box(g,.1,.02,.005,0x9fd8ff,.1,.1,-.155);teclado(g,.1,.098,.05,3,3,.05,0xdddddd);return g;}},
{id:'telefono_contestador_doble',nom:'Contestador de doble casete',b:function(c){var g=G();baseCaja(g,.6,.09,.38,0x2a2a33);cuna(g,-.2,0,0x2a2a33);auricular(g,-.2,.17,0,0x111111);
  box(g,.12,.05,.02,0x111111,.08,.1,-.15);box(g,.12,.05,.02,0x111111,.22,.1,-.15);pantalla(g,.15,.1,-.15,.08,.03,0xffd166,0);teclado(g,.15,.098,.06,3,3,.045,0xdddddd);return g;}},
/* --- 6. accesibles / servicio --- */
{id:'telefono_amplificado',nom:'Teléfono amplificado (botones grandes)',b:function(c){var g=G();baseCaja(g,.52,.09,.38,c.ropa);cuna(g,-.17,0,c.ropa);auricular(g,-.17,.18,0,0x222222);
  teclado(g,.09,.098,0,3,3,.07,0xffffff,.03);box(g,.16,.02,.03,0x3fb56b,.09,.1,-.15);return g;}},
{id:'telefono_botones_foto',nom:'Teléfono con marcación por foto',b:function(c){var g=G();baseCaja(g,.52,.08,.36,0x333333);cuna(g,-.17,0,0x333333);auricular(g,-.17,.16,0,0x111111);
  for(var i=0;i<4;i++){box(g,.09,.02,.09,0xffffff,.08,.09,-.12+i*.09);box(g,.07,.005,.07,[0xff70a6,0x8ecae6,0xffd166,0x90be6d][i],.08,.1,-.12+i*.09);}return g;}},
{id:'telefono_hotel',nom:'Teléfono de hotel',b:function(c){var g=G();baseCaja(g,.5,.08,.34,0xd4af37);cuna(g,-.16,0,0xd4af37);auricular(g,-.16,.16,0,0x5a2d0c);
  [0xe5534b,0x3fb56b,0x3d8bfd,0xf2b632].forEach(function(col,i){box(g,.07,.02,.05,col,.1,.09,-.12+i*.08);});return g;}},
{id:'telefono_recepcion',nom:'Consola de recepción',b:function(c){var g=G();baseCaja(g,.68,.09,.42,0x1f2a44);cuna(g,-.24,0,0x1f2a44);auricular(g,-.24,.17,0,0x111111);
  teclado(g,.02,.098,0,4,6,.04,0xdddddd,.015);pantalla(g,.02,.1,-.17,.2,.05,0x9fd8ff,-.5);box(g,.06,.02,.03,0xe5534b,.24,.098,.12);return g;}},
/* --- 7. cable y auricular --- */
{id:'telefono_cable_risolado',nom:'Teléfono de cable rizado',b:function(c){var g=G();baseCaja(g,.5,.08,.34,0x2a2a33);cuna(g,-.16,0,0x2a2a33);auricular(g,-.16,.16,0,0x111111);teclado(g,.1,.088,0,3,4,.05,0xdddddd);
  cable(g,-.05,.09,.14,.3,.02,.3,0x111111,.05);return g;}},
{id:'telefono_auricular_colgando',nom:'Teléfono con auricular colgando',b:function(c){var g=G();baseCaja(g,.5,.08,.34,0x333333);teclado(g,-.05,.088,0,3,4,.05,0xdddddd);
  var h=auricular(g,.24,.12,.05,0x111111,0);h.rotation.z=.5;h.rotation.x=.2;cable(g,.2,.09,.1,.3,.02,.3,0x111111,.04);return g;}},
{id:'telefono_inalambrico_vertical',nom:'Teléfono inalámbrico vertical',b:function(c){var g=G();cyl(g,.09,.11,.04,12,0x222222,0,.02,0);box(g,.12,.3,.08,0x222222,0,.19,0);auricularV(g,0,.08,.06,0x333333);pantalla(g,0,.26,-.05,.07,.04,0x9fd8ff,0);return g;}},
/* --- 8. smartphone --- */
{id:'telefono_smartphone_soporte',nom:'Smartphone en soporte',b:function(c){var g=G();box(g,.2,.02,.14,0x222222,0,.01,0);var s=box(g,.17,.02,.3,0x111111,0,.16,-.02);s.rotation.x=-.5;
  var sc=new T.MeshStandardMaterial({color:0x66ccff,roughness:.2,emissive:0x3388ff,emissiveIntensity:.6});var m=mesh(g,new T.BoxGeometry(.15,.012,.28),sc,0,.17,-.02);m.rotation.x=-.5;return g;}},
{id:'telefono_smartphone_cargando',nom:'Smartphone en base de carga',b:function(c){var g=G();cyl(g,.12,.12,.015,16,0x222222,0,.008,0);box(g,.16,.012,.3,0x111111,0,.03,0);
  var sc=new T.MeshStandardMaterial({color:0x9fd8ff,roughness:.2,emissive:0x66ccff,emissiveIntensity:.6});mesh(g,new T.BoxGeometry(.14,.008,.28),sc,0,.038,0);cable(g,.08,.02,.14,.28,.01,.28,0x111111,.02);return g;}},
{id:'telefono_smartphone_horizontal',nom:'Smartphone acostado',b:function(c){var g=G();box(g,.18,.015,.32,0x111111,0,.008,0);
  var sc=new T.MeshStandardMaterial({color:0xffd166,roughness:.2,emissive:0xffb703,emissiveIntensity:.5});mesh(g,new T.BoxGeometry(.16,.008,.3),sc,0,.016,0);sph(g,.02,0x111111,0,.02,.12,6,4);return g;}},
/* --- 9. colores --- */
{id:'telefono_fijo_rojo',nom:'Teléfono fijo rojo',b:function(c){var g=G();baseCaja(g,.5,.08,.34,0xcc2222);cuna(g,-.16,0,0xcc2222);auricular(g,-.16,.16,0,0x8b0000);teclado(g,.1,.088,0,3,4,.05,0xffffff);return g;}},
{id:'telefono_fijo_amarillo',nom:'Teléfono fijo amarillo',b:function(c){var g=G();baseCaja(g,.5,.08,.34,0xffd166);cuna(g,-.16,0,0xffd166);auricular(g,-.16,.16,0,0xe0a13d);teclado(g,.1,.088,0,3,4,.05,0x333333);return g;}},
{id:'telefono_fijo_verde',nom:'Teléfono fijo verde',b:function(c){var g=G();baseDomo(g,.5,.36,0x2e7d32);disco(g,.08,.17,.02,0xffd166);cuna(g,-.15,0,0x2e7d32);auricular(g,-.15,.24,0,0x1b5e20);return g;}},
{id:'telefono_fijo_blanco',nom:'Teléfono fijo blanco',b:function(c){var g=G();baseCaja(g,.52,.08,.36,0xf5f5f5);cuna(g,-.17,0,0xf5f5f5);auricular(g,-.17,.16,0,0xdddddd);pantalla(g,.08,.09,-.1,.2,.07,0x9fd8ff,-.5);teclado(g,.08,.088,.06,3,3,.05,0xbbbbbb);return g;}},
{id:'telefono_fijo_negro_brillo',nom:'Teléfono fijo negro brillante',b:function(c){var g=G();baseCaja(g,.52,.08,.36,M(0x111111,{roughness:.15}));cuna(g,-.17,0,0x111111);auricular(g,-.17,.16,0,M(0x111111,{roughness:.15}));pantalla(g,.08,.09,-.1,.2,.07,0x66ccff,-.5);teclado(g,.08,.088,.06,3,3,.05,0x444444);return g;}},
{id:'telefono_fijo_transparente',nom:'Teléfono fijo transparente',b:function(c){var g=G();var tr=M(0x9fd8ff,{transparent:true,opacity:.45,roughness:.2});baseCaja(g,.5,.08,.34,tr);cuna(g,-.16,0,tr);auricular(g,-.16,.16,0,tr);teclado(g,.1,.088,0,3,4,.05,0xffffff);return g;}},
{id:'telefono_fijo_madera',nom:'Teléfono fijo de madera',b:function(c){var g=G();baseCaja(g,.52,.09,.36,0x8b5a2b);cuna(g,-.17,0,0x8b5a2b);auricular(g,-.17,.18,0,0x5a2d0c);disco(g,.09,.1,-.05,0xd4af37);teclado(g,.09,.098,.08,3,2,.05,0xf5f5dc);return g;}},
{id:'telefono_fijo_dorado',nom:'Teléfono fijo dorado',b:function(c){var g=G();baseCaja(g,.54,.09,.38,M(0xd4af37,{metalness:.6,roughness:.35}));cuna(g,-.18,0,0xd4af37);auricular(g,-.18,.17,0,0x8b6914);pantalla(g,.07,.1,-.1,.2,.07,0x66ccff,-.5);teclado(g,.07,.098,.06,3,3,.05,0x222222);return g;}},
/* --- 10. especiales --- */
{id:'telefono_teclado_qwerty',nom:'Teléfono con teclado QWERTY',b:function(c){var g=G();baseCaja(g,.62,.08,.4,0x222222);cuna(g,-.22,0,0x222222);auricular(g,-.22,.16,0,0x111111);
  teclado(g,.06,.088,-.02,8,3,.035,0xdddddd,.012);pantalla(g,.06,.09,-.15,.22,.05,0x9fd8ff,-.5);return g;}},
{id:'telefono_fax',nom:'Teléfono con fax',b:function(c){var g=G();baseCaja(g,.56,.1,.4,0xeeeeee);cuna(g,-.19,0,0xeeeeee);auricular(g,-.19,.18,0,0x333333);
  box(g,.24,.02,.2,0xffffff,.1,.15,-.08);box(g,.2,.14,.005,0xffffff,.1,.22,-.08,-.15);box(g,.16,.01,.05,0x222222,.1,.28,-.1,-.15);teclado(g,.1,.108,.1,3,2,.05,0xbbbbbb);return g;}},
{id:'telefono_bandeja_notas',nom:'Teléfono con bandeja de notas',b:function(c){var g=G();baseCaja(g,.52,.08,.36,0x333333);cuna(g,-.17,0,0x333333);auricular(g,-.17,.16,0,0x111111);
  box(g,.26,.015,.14,0xd4af37,.06,.045,.24);box(g,.22,.008,.1,0xffffff,.06,.055,.24);cyl(g,.008,.008,.16,6,0x2222cc,.16,.07,.24,0,0,Math.PI/2);teclado(g,-.02,.088,-.06,3,3,.05,0xdddddd);return g;}},
{id:'telefono_altavoz_bluetooth',nom:'Altavoz bluetooth con auricular',b:function(c){var g=G();cyl(g,.13,.14,.05,16,0x1f2a44,0,.025,0);rejilla(g,0,.055,0,.07);
  var h=auricular(g,.2,.06,.05,0x111111,0);h.rotation.z=1.2;box(g,.06,.015,.04,0x3fb56b,0,.055,.11);return g;}},
{id:'telefono_auricular_doble',nom:'Teléfono de doble auricular',b:function(c){var g=G();baseCaja(g,.68,.08,.36,0x2a2a33);cuna(g,-.24,0,0x2a2a33);cuna(g,.24,0,0x2a2a33);
  auricular(g,-.24,.16,0,0x111111);auricular(g,.24,.16,0,0x444444);teclado(g,0,.088,0,3,4,.05,0xdddddd);return g;}},
{id:'telefono_llamada_espera',nom:'Teléfono con botón de espera',b:function(c){var g=G();baseCaja(g,.52,.08,.36,0x333333);cuna(g,-.17,0,0x333333);auricular(g,-.17,.16,0,0x111111);teclado(g,.05,.088,0,3,4,.05,0xdddddd);
  var luz=new T.MeshStandardMaterial({color:0xff0000,roughness:.3,emissive:0xff0000,emissiveIntensity:.9});sph(g,.025,luz,.2,.1,-.14,6,4);box(g,.07,.02,.04,0xf2b632,.2,.09,.1);return g;}},
{id:'telefono_luz_llamada',nom:'Teléfono con luz de llamada',b:function(c){var g=G();baseCaja(g,.5,.08,.34,0x2a2a33);cuna(g,-.16,0,0x2a2a33);auricular(g,-.16,.16,0,0x111111);teclado(g,.1,.088,0,3,4,.05,0xdddddd);
  cyl(g,.012,.012,.16,6,0x444444,-.2,.16,-.12);var luz=new T.MeshStandardMaterial({color:0xffcc00,roughness:.3,emissive:0xffcc00,emissiveIntensity:.9});sph(g,.035,luz,-.2,.26,-.12,8,6);return g;}},
{id:'telefono_mini',nom:'Teléfono mini compacto',b:function(c){var g=G();baseCaja(g,.32,.06,.22,0x333333);cuna(g,-.1,0,0x333333);
  var h=auricular(g,-.1,.12,0,0x111111);h.scale.setScalar(.7);teclado(g,.07,.068,0,3,3,.035,0xdddddd);return g;}},
{id:'telefono_gigante',nom:'Teléfono gigante de juguete',b:function(c){var g=G();baseCaja(g,.6,.12,.42,0xff70a6);cuna(g,-.2,0,0xff70a6);
  var h=auricular(g,-.2,.21,0,0xd6336c);h.scale.set(1.25,1.1,1.25);teclado(g,.09,.13,0,3,3,.07,0xffffff,.03);return g;}},
{id:'telefono_oreja_gato',nom:'Teléfono con orejas de gato',b:function(c){var g=G();baseCaja(g,.5,.08,.34,0xffb6c1);cuna(g,-.16,0,0xffb6c1);
  var h=auricular(g,-.16,.16,0,0xff70a6);
  [-1,1].forEach(function(s){var e=cyl(g,0,.05,.1,4,0xff70a6,-.16+s*.12,.24,0,0,0,-s*.4);});teclado(g,.1,.088,0,3,4,.05,0xffffff);return g;}},
{id:'telefono_casco_base',nom:'Diadema en base (headset)',b:function(c){var g=G();baseCaja(g,.34,.05,.24,0x222222);box(g,.2,.02,.14,0x333333,0,.06,-.02);
  tor(g,.11,.02,0x111111,0,.2,-.02,0,0,0,Math.PI);cyl(g,.05,.05,.04,10,0x111111,-.1,.14,-.02,0,0,Math.PI/2);cyl(g,.05,.05,.04,10,0x111111,.1,.14,-.02,0,0,Math.PI/2);
  cyl(g,.008,.008,.12,6,0x111111,-.1,.08,.04,0,0,.6);sph(g,.015,0x111111,-.13,.02,.08,6,4);return g;}},
{id:'telefono_fijo_antena',nom:'Teléfono fijo con antena',b:function(c){var g=G();baseCaja(g,.5,.08,.34,0x333333);cuna(g,-.16,0,0x333333);auricular(g,-.16,.16,0,0x111111);teclado(g,.08,.088,0,3,4,.05,0xdddddd);antena(g,.22,.08,-.12,0x222222);return g;}},
{id:'telefono_soporte_papel',nom:'Teléfono con portapapeles',b:function(c){var g=G();baseCaja(g,.52,.08,.36,0x2a2a33);cuna(g,-.17,0,0x2a2a33);auricular(g,-.17,.16,0,0x111111);teclado(g,-.02,.088,-.08,3,3,.05,0xdddddd);
  box(g,.16,.02,.2,0x8b5a2b,.16,.09,.06);box(g,.13,.005,.16,0xffffff,.16,.1,.06);box(g,.1,.01,.02,0x444444,.16,.1,-.05);return g;}}
];
var out=[];
L.forEach(function(o){out.push({id:o.id,nom:o.nom,cat:'telefono',ancla:'escritorio',build:o.b});});
window.CATALOGO_TELEFONOS=out;
})();
