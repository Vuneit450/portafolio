/* Catálogo de MOUSE de escritorio — piso 3D simulador (Three.js procedural).
   Patrón: igual que piso-3d/catalogo/accesorios.js (IIFE, THREE global, low-poly,
   flatShading). Cada entrada: {id, nom, cat:'mouse', ancla:'escritorio', build(c)}.
   ANCLAJE: el grupo devuelto tiene su base en y=0 (superficie del escritorio),
   centrado en x=0, z=0, con +z hacia el asesor (la rueda queda al frente, -z).
   Huella típica: 0.16–0.3 u de ancho × 0.22–0.35 u de largo, altura 0.04–0.35 u
   (el vertical es la excepción alta). El consumidor (ponerObjetos) lo coloca
   sobre la superficie del escritorio (y≈1.15 en coords del grupo del agente),
   normalmente a la derecha del teclado. `c` es la paleta {ropa, ropa2, pelo, piel}.
   Geometría 100 % original. */
(function(){
var T=THREE;
function M(c,o){var m=new T.MeshStandardMaterial({color:c,roughness:.8});if(o)for(var k in o)m[k]=o[k];return m;}
function G(){return new T.Group();}
function mesh(g,geo,c,x,y,z,rx,ry,rz){var m=new T.Mesh(geo,c.isMaterial?c:M(c));m.position.set(x||0,y||0,z||0);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;}
function box(g,w,h,d,c,x,y,z,rx,ry,rz){return mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);}
function cyl(g,rt,rb,h,s,c,x,y,z,rx,ry,rz){return mesh(g,new T.CylinderGeometry(rt,rb,h,s),c,x,y,z,rx,ry,rz);}
function tor(g,r,t,c,x,y,z,rx,ry,rz,arc,seg){return mesh(g,new T.TorusGeometry(r,t,6,seg||16,arc||Math.PI*2),c,x,y,z,rx,ry,rz);}
function sph(g,r,c,x,y,z,ws,hs){return mesh(g,new T.SphereGeometry(r,ws||8,hs||6),c,x,y,z);}
function cable(g,x0,y0,z0,x1,y1,z1,c,amp,rad){var pts=[],n=14;amp=amp||.015;
  for(var i=0;i<=n;i++){var t=i/n;pts.push(new T.Vector3(x0+(x1-x0)*t,y0+(y1-y0)*t+Math.sin(t*Math.PI*5)*amp,z0+(z1-z0)*t));}
  var m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),32,rad||.008,5),M(c||0x222222));g.add(m);return m;}
/* cuerpo clásico: media esfera achatada (domo) */
function cuerpoDomo(g,w,l,h,c){var s=sph(g,1,c,0,0,0,12,8);s.scale.set(w/2,h,l/2);return s;}
/* cuerpo cuña: caja inclinada, frente bajo */
function cuerpoCuna(g,w,l,h,c){var m=box(g,w,h,l,c,0,h/2,0);m.rotation.x=.14;return m;}
/* rueda de scroll: cilindro acostado sobre el eje x, al frente (-z) */
function rueda(g,x,y,z,r,c){return cyl(g,r,r,.05,10,c||0x222222,x,y,z,0,0,Math.PI/2);}
/* línea de separación entre botones */
function ranura(g,x,y,z,len,c){return box(g,.012,.006,len,c||0x111111,x,y,z);}
/* tira RGB: caja fina con luz propia */
function rgb(g,w,d,c0){var s=new T.MeshStandardMaterial({color:c0||0xff006e,roughness:.3,emissive:c0||0xff006e,emissiveIntensity:.8});
  return mesh(g,new T.BoxGeometry(w,.008,d),s,0,.012,0);}
/* botón lateral */
function botonLado(g,sx,y,z,c){return box(g,.015,.03,.07,c||0x222222,sx,.05,z);}

var L=[
/* --- 1. ópticos / cable / inalámbricos --- */
{id:'mouse_optico_basico',nom:'Mouse óptico básico',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,0x2a2a33);ranura(g,0,.068,-.06,.16);rueda(g,0,.07,-.1,.025,0x111111);sph(g,.012,0xe5534b,0,.008,.12,6,4);return g;}},
{id:'mouse_optico_cable',nom:'Mouse óptico con cable',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,0x333333);ranura(g,0,.068,-.06,.16);rueda(g,0,.07,-.1,.025,0x111111);cable(g,0,.02,-.13,.05,.01,-.3,0x111111);return g;}},
{id:'mouse_inalambrico_receptor',nom:'Mouse inalámbrico con receptor',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,c.ropa);ranura(g,0,.068,-.06,.16);rueda(g,0,.07,-.1,.025,0x111111);
  box(g,.05,.012,.02,0x222222,.16,.006,-.1);box(g,.02,.014,.012,0x888888,.16,.007,-.12);return g;}},
{id:'mouse_bluetooth',nom:'Mouse bluetooth',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,0x3d8bfd);ranura(g,0,.068,-.06,.16);rueda(g,0,.07,-.1,.025,0x111111);
  var led=new T.MeshStandardMaterial({color:0x66ccff,roughness:.3,emissive:0x3388ff,emissiveIntensity:.9});sph(g,.012,led,.06,.07,.05,6,4);return g;}},
/* --- 2. gamer --- */
{id:'mouse_gamer_rgb',nom:'Mouse gamer RGB',b:function(c){var g=G();cuerpoCuna(g,.18,.29,.08,0x111111);ranura(g,0,.082,-.06,.18);rueda(g,0,.085,-.11,.028,M(0x111111,{roughness:.3}));
  rgb(g,.19,.3,0xff006e);botonLado(g,-.095,.05,0,0x222222);botonLado(g,-.095,.05,.08,0x222222);return g;}},
{id:'mouse_gamer_botones',nom:'Mouse gamer de muchos botones',b:function(c){var g=G();cuerpoCuna(g,.19,.3,.085,0x1a1a1a);ranura(g,0,.086,-.05,.18);rueda(g,0,.09,-.11,.028,0x444444);
  for(var i=0;i<4;i++)box(g,.02,.02,.04,0x666666,-.1,.05,-.04+i*.06);box(g,.05,.015,.03,0x3fb56b,.05,.09,-.02);box(g,.05,.015,.03,0xe5534b,-.05,.09,-.02);return g;}},
{id:'mouse_gamer_panal',nom:'Mouse gamer tipo panal',b:function(c){var g=G();cuerpoCuna(g,.18,.29,.08,0x222222);ranura(g,0,.082,-.06,.18);rueda(g,0,.085,-.11,.028,0x111111);
  for(var r=0;r<3;r++)for(var q=0;q<4;q++)cyl(g,.014,.014,.006,6,0x111111,(q-1.5)*.035,.083,(r-.5)*.05);rgb(g,.19,.3,0x06d6a0);return g;}},
{id:'mouse_gamer_peso',nom:'Mouse gamer con peso ajustable',b:function(c){var g=G();cuerpoCuna(g,.18,.29,.08,0x333333);ranura(g,0,.082,-.06,.18);rueda(g,0,.085,-.11,.028,0x111111);
  box(g,.08,.01,.06,M(0x888888,{metalness:.7,roughness:.3}),0,.05,.08);cyl(g,.02,.02,.02,10,0x222222,0,.06,.08);return g;}},
{id:'mouse_gamer_inalambrico',nom:'Mouse gamer inalámbrico con base',b:function(c){var g=G();cyl(g,.14,.15,.015,16,0x111111,0,.008,0);cuerpoDomo(g,.17,.27,.07,0x1a1a1a);g.children[g.children.length-1].position.y=.015;
  ranura(g,0,.083,-.06,.16);rueda(g,0,.085,-.1,.025,0x444444);rgb(g,.18,.28,0xffbe0b);return g;}},
/* --- 3. ergonomía --- */
{id:'mouse_vertical',nom:'Mouse vertical',b:function(c){var g=G();var m=box(g,.09,.3,.2,0x333333,0,.15,0);m.rotation.x=-.5;
  box(g,.07,.02,.06,0x111111,0,.3,-.08);rueda(g,0,.26,-.12,.025,0x111111);botonLado(g,-.05,.18,0,0x222222);return g;}},
{id:'mouse_vertical_inalambrico',nom:'Mouse vertical inalámbrico',b:function(c){var g=G();var m=box(g,.09,.3,.2,c.ropa,0,.15,0);m.rotation.x=-.5;
  box(g,.07,.02,.06,0x111111,0,.3,-.08);rueda(g,0,.26,-.12,.025,0x111111);box(g,.04,.012,.02,0x222222,.14,.006,-.1);return g;}},
{id:'mouse_ergonomico_contorneado',nom:'Mouse ergonómico contorneado',b:function(c){var g=G();var s=sph(g,1,0x2a2a33,0,0,0,12,8);s.scale.set(.1,.075,.16);s.position.x=-.02;
  var a=sph(g,1,0x333333,.05,0,.02,10,6);a.scale.set(.06,.05,.12);ranura(g,-.02,.075,-.08,.14);rueda(g,-.02,.078,-.11,.025,0x111111);
  box(g,.02,.025,.1,0x222222,-.1,.04,.02);return g;}},
/* --- 4. trackball --- */
{id:'mouse_trackball_pulgar',nom:'Mouse trackball de pulgar',b:function(c){var g=G();cuerpoDomo(g,.19,.28,.075,0x222222);sph(g,.05,0xe5534b,-.06,.075,-.02,10,8);ranura(g,.02,.076,-.06,.14);rueda(g,.02,.078,-.11,.022,0x111111);
  box(g,.03,.015,.05,0x444444,.07,.05,.06);return g;}},
{id:'mouse_trackball_dedos',nom:'Mouse trackball de dedos',b:function(c){var g=G();cuerpoDomo(g,.2,.26,.07,0x333333);sph(g,.065,0x3d8bfd,0,.09,0,12,10);tor(g,.07,.012,0x111111,0,.075,0,Math.PI/2);
  box(g,.05,.015,.04,0x444444,-.07,.05,-.1);box(g,.05,.015,.04,0x444444,.07,.05,-.1);return g;}},
{id:'mouse_trackball_centro',nom:'Mouse trackball central',b:function(c){var g=G();box(g,.2,.06,.26,0x222222,0,.03,0);sph(g,.055,0xffd166,0,.1,-.02,12,10);ranura(g,-.07,.062,-.08,.12);ranura(g,.07,.062,-.08,.12);return g;}},
{id:'mouse_bola_mecanica',nom:'Mouse mecánico de bola (retro)',b:function(c){var g=G();cuerpoDomo(g,.18,.27,.075,0xf5f5dc);ranura(g,0,.076,-.06,.16);rueda(g,0,.078,-.1,.022,0x8b5a2b);
  sph(g,.035,0x333333,0,-.005,.1,8,6);cable(g,0,.02,-.13,.05,.01,-.3,0x8b5a2b);return g;}},
/* --- 5. viaje / especiales --- */
{id:'mouse_silencioso',nom:'Mouse silencioso',b:function(c){var g=G();cuerpoDomo(g,.16,.25,.06,0x444444);box(g,.05,.008,.12,0x222222,0,.062,-.06);
  sph(g,.01,0x3fb56b,0,.006,.1,6,4);return g;}},
{id:'mouse_viaje_plegable',nom:'Mouse de viaje plegable',b:function(c){var g=G();box(g,.15,.05,.13,0x333333,0,.025,-.06);box(g,.15,.04,.12,0x444444,0,.02,.07);ranura(g,0,.052,-.1,.08);rueda(g,0,.055,-.12,.02,0x111111);
  box(g,.03,.01,.02,0x888888,.1,.006,.12);return g;}},
{id:'mouse_viaje_mini',nom:'Mouse de viaje mini',b:function(c){var g=G();var d=cuerpoDomo(g,.13,.19,.055,0x2a2a33);d.scale.setScalar(.85);ranura(g,0,.05,-.04,.1);rueda(g,0,.052,-.07,.02,0x111111);return g;}},
{id:'mouse_pluma',nom:'Mouse tipo pluma',b:function(c){var g=G();var p=cyl(g,.02,.012,.3,8,0x333333,0,.02,0,Math.PI/2,0,0);p.rotation.x=Math.PI/2;
  sph(g,.02,0x222222,0,.02,-.15,6,4);box(g,.02,.01,.04,0x3fb56b,0,.035,.08);cable(g,0,.02,.15,.05,.01,.28,0x111111);return g;}},
{id:'mouse_3d',nom:'Mouse 3D (navegador)',b:function(c){var g=G();cyl(g,.13,.15,.05,16,0x222222,0,.025,0);cyl(g,.05,.06,.09,10,0x444444,0,.09,0);
  sph(g,.04,0x111111,0,.14,0,8,6);box(g,.04,.012,.03,0x3fb56b,0,.055,.11);return g;}},
{id:'mouse_touchpad',nom:'Mouse de superficie táctil',b:function(c){var g=G();box(g,.18,.03,.28,0x111111,0,.015,0);box(g,.15,.006,.2,0x222222,0,.032,0);
  var led=new T.MeshStandardMaterial({color:0x66ccff,roughness:.3,emissive:0x3388ff,emissiveIntensity:.7});sph(g,.01,led,.06,.036,-.11,6,4);return g;}},
/* --- 6. botones --- */
{id:'mouse_un_boton',nom:'Mouse de un botón',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,0xeeeeee);box(g,.12,.008,.1,0xdddddd,0,.07,-.06);rueda(g,0,.072,-.1,.02,0xbbbbbb);return g;}},
{id:'mouse_dos_botones',nom:'Mouse de dos botones',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,0x2a2a33);ranura(g,0,.068,-.06,.16);rueda(g,0,.07,-.1,.025,0x111111);return g;}},
{id:'mouse_tres_botones',nom:'Mouse de tres botones',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,0x333333);ranura(g,0,.068,-.06,.16);ranura(g,0,.068,.02,.08);rueda(g,0,.07,-.1,.025,0x111111);
  box(g,.05,.015,.04,0x444444,0,.07,-.02);return g;}},
/* --- 7. ruedas --- */
{id:'mouse_rueda_goma',nom:'Mouse de rueda de goma',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,0x2a2a33);ranura(g,0,.068,-.06,.16);
  var r=tor(g,.028,.014,0x111111,0,.07,-.1,0,Math.PI/2);return g;}},
{id:'mouse_rueda_metal',nom:'Mouse de rueda metálica',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,0x222222);ranura(g,0,.068,-.06,.16);
  rueda(g,0,.07,-.1,.026,M(0xcccccc,{metalness:.8,roughness:.25}));return g;}},
{id:'mouse_doble_rueda',nom:'Mouse de doble rueda',b:function(c){var g=G();cuerpoDomo(g,.18,.29,.075,0x333333);ranura(g,0,.076,-.06,.18);rueda(g,0,.078,-.11,.024,0x111111);rueda(g,0,.078,-.05,.024,0x444444);
  box(g,.04,.012,.03,0x888888,0,.078,.02);return g;}},
{id:'mouse_rueda_lateral',nom:'Mouse con rueda lateral',b:function(c){var g=G();cuerpoDomo(g,.18,.28,.075,0x2a2a33);ranura(g,0,.076,-.06,.16);rueda(g,0,.078,-.11,.024,0x111111);
  var r=cyl(g,.02,.02,.03,10,0x111111,-.09,.05,.02,0,0,Math.PI/2);return g;}},
/* --- 8. forma / mano --- */
{id:'mouse_ambidiestro',nom:'Mouse ambidiestro',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,c.ropa);ranura(g,0,.068,-.06,.16);rueda(g,0,.07,-.1,.025,0x111111);
  botonLado(g,-.09,.05,0,0x222222);botonLado(g,.09,.05,0,0x222222);return g;}},
{id:'mouse_zurdo',nom:'Mouse para zurdos',b:function(c){var g=G();var s=sph(g,1,0x2a2a33,0,0,0,12,8);s.scale.set(.1,.075,.16);s.position.x=.02;
  ranura(g,.02,.075,-.08,.14);rueda(g,.02,.078,-.11,.025,0x111111);box(g,.02,.025,.1,0x222222,.1,.04,.02);return g;}},
/* --- 9. colores (cada uno con un detalle geométrico propio) --- */
{id:'mouse_rojo',nom:'Mouse rojo',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,0xcc2222);ranura(g,0,.068,-.06,.16);rueda(g,0,.07,-.1,.025,0x111111);cable(g,0,.02,-.13,.05,.01,-.3,0x8b0000);return g;}},
{id:'mouse_azul',nom:'Mouse azul',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,0x3d8bfd);ranura(g,0,.068,-.06,.16);rueda(g,0,.07,-.1,.026,M(0xcccccc,{metalness:.8,roughness:.25}));return g;}},
{id:'mouse_verde',nom:'Mouse verde',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,0x2e7d32);ranura(g,0,.068,-.06,.16);rueda(g,0,.07,-.1,.025,0x111111);botonLado(g,-.09,.05,0,0x1b5e20);botonLado(g,-.09,.05,.08,0x1b5e20);return g;}},
{id:'mouse_rosa',nom:'Mouse rosa',b:function(c){var g=G();cuerpoDomo(g,.16,.26,.07,0xffb6c1);ranura(g,0,.068,-.06,.15);rueda(g,0,.07,-.1,.025,0xff70a6);
  sph(g,.02,0xff70a6,0,.075,.08,6,4);return g;}},
{id:'mouse_blanco',nom:'Mouse blanco',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,0xf5f5f5);ranura(g,0,.068,-.06,.16);rueda(g,0,.07,-.1,.025,0xbbbbbb);
  var led=new T.MeshStandardMaterial({color:0x66ccff,roughness:.3,emissive:0x3388ff,emissiveIntensity:.8});sph(g,.011,led,-.06,.07,.05,6,4);return g;}},
{id:'mouse_negro_mate',nom:'Mouse negro mate',b:function(c){var g=G();cuerpoDomo(g,.18,.28,.075,M(0x111111,{roughness:.95}));ranura(g,0,.076,-.06,.17);
  var r=tor(g,.03,.015,M(0x111111,{roughness:.95}),0,.078,-.1,0,Math.PI/2);return g;}},
{id:'mouse_transparente',nom:'Mouse transparente',b:function(c){var g=G();var tr=M(0x9fd8ff,{transparent:true,opacity:.45,roughness:.2});cuerpoDomo(g,.17,.27,.07,tr);
  box(g,.08,.02,.14,0x222222,0,.03,0);ranura(g,0,.068,-.06,.16);rueda(g,0,.07,-.1,.025,0x111111);return g;}},
{id:'mouse_dorado',nom:'Mouse dorado',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,M(0xd4af37,{metalness:.6,roughness:.35}));ranura(g,0,.068,-.06,.16);rueda(g,0,.07,-.1,.025,0x8b6914);
  tor(g,.075,.008,0x8b6914,0,.02,0,Math.PI/2);return g;}},
{id:'mouse_madera',nom:'Mouse de madera',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,0x8b5a2b);ranura(g,0,.068,-.06,.16);rueda(g,0,.07,-.1,.026,M(0xd4af37,{metalness:.6,roughness:.35}));
  box(g,.05,.01,.1,0x5a2d0c,0,.075,.04);return g;}},
/* --- 10. funciones --- */
{id:'mouse_dpi',nom:'Mouse con botón DPI',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,0x222222);ranura(g,0,.068,-.06,.16);rueda(g,0,.07,-.1,.025,0x111111);
  box(g,.04,.015,.03,0x888888,0,.072,-.03);for(var i=0;i<3;i++)sph(g,.008,i?0x333333:0x3fb56b,-.05+i*.05,.072,.05,5,4);return g;}},
{id:'mouse_descanso_pulgar',nom:'Mouse con descanso para pulgar',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,0x2a2a33);ranura(g,0,.068,-.06,.16);rueda(g,0,.07,-.1,.025,0x111111);
  var w=box(g,.05,.02,.14,0x333333,-.1,.03,.02);w.rotation.z=.15;return g;}},
{id:'mouse_alas',nom:'Mouse con alas laterales',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,0x333333);ranura(g,0,.068,-.06,.16);rueda(g,0,.07,-.1,.025,0x111111);
  box(g,.04,.015,.12,0x444444,-.1,.02,.02);box(g,.04,.015,.12,0x444444,.1,.02,.02);return g;}},
{id:'mouse_delgado',nom:'Mouse delgado',b:function(c){var g=G();cuerpoDomo(g,.18,.28,.045,0x444444);ranura(g,0,.046,-.06,.16);rueda(g,0,.048,-.1,.02,0x111111);return g;}},
{id:'mouse_alto',nom:'Mouse alto de palma',b:function(c){var g=G();var s=sph(g,1,0x2a2a33,0,0,0,12,8);s.scale.set(.085,.11,.15);ranura(g,0,.108,-.08,.14);rueda(g,0,.11,-.11,.025,0x111111);return g;}},
{id:'mouse_cable_trenzado',nom:'Mouse de cable trenzado',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,0x111111);ranura(g,0,.068,-.06,.16);rueda(g,0,.07,-.1,.025,0x444444);
  cable(g,0,.02,-.13,.06,.01,-.32,0x333333,.03,.014);
  for(var i=0;i<4;i++)tor(g,.02,.005,0x666666,.03+i*.015,.01,-.2-i*.03,0,Math.PI/2,0,Math.PI);return g;}},
{id:'mouse_carga_inalambrica',nom:'Mouse en base de carga',b:function(c){var g=G();cyl(g,.13,.14,.012,16,0x222222,0,.006,0);var d=cuerpoDomo(g,.17,.27,.07,0x1a1a1a);d.position.y=.012;
  ranura(g,0,.08,-.06,.16);rueda(g,0,.082,-.1,.025,0x111111);
  var led=new T.MeshStandardMaterial({color:0x7bd389,roughness:.3,emissive:0x3fb56b,emissiveIntensity:.8});sph(g,.01,led,.1,.014,-.08,6,4);return g;}},
/* --- 11. divertidos --- */
{id:'mouse_gato',nom:'Mouse con orejas de gato',b:function(c){var g=G();cuerpoDomo(g,.17,.27,.07,0xffb6c1);ranura(g,0,.068,-.06,.16);rueda(g,0,.07,-.1,.025,0xff70a6);
  [-1,1].forEach(function(s){var e=cyl(g,0,.04,.09,4,0xff70a6,s*.05,.09,-.1,0,0,-s*.35);});cable(g,0,.02,.13,.05,.01,.3,0xff70a6,.012,.008);return g;}},
{id:'mouse_coche',nom:'Mouse con forma de coche',b:function(c){var g=G();box(g,.16,.05,.28,0xcc2222,0,.03,0);box(g,.12,.04,.14,0x8b0000,0,.07,-.02);
  var vw=new T.MeshStandardMaterial({color:0x9fd8ff,roughness:.2});box(g,.11,.03,.12,vw,0,.075,-.02);
  [[-.08,-.1],[.08,-.1],[-.08,.1],[.08,.1]].forEach(function(p){cyl(g,.025,.025,.02,8,0x111111,p[0],.025,p[1],0,0,Math.PI/2);});
  box(g,.14,.015,.03,0xf2b632,0,.055,-.15);return g;}},
{id:'mouse_huevo',nom:'Mouse huevo',b:function(c){var g=G();var s=sph(g,1,0xeeeeee,0,0,0,12,10);s.scale.set(.085,.09,.13);s.position.y=.02;
  ranura(g,0,.1,-.05,.1);rueda(g,0,.1,-.09,.02,0xbbbbbb);return g;}},
{id:'mouse_piedra',nom:'Mouse piedra pulida',b:function(c){var g=G();var s=sph(g,1,M(0x888888,{roughness:.3}),0,0,0,12,8);s.scale.set(.1,.045,.15);
  box(g,.06,.008,.1,0x666666,0,.05,-.06);return g;}},
{id:'mouse_anillo',nom:'Mouse de anillo',b:function(c){var g=G();tor(g,.05,.015,0x333333,0,.05,0,Math.PI/2);box(g,.07,.03,.09,0x222222,0,.06,-.06);
  box(g,.03,.01,.03,0x3fb56b,0,.08,-.08);return g;}}
];
var out=[];
L.forEach(function(o){out.push({id:o.id,nom:o.nom,cat:'mouse',ancla:'escritorio',build:o.b});});
window.CATALOGO_MOUSE=out;
})();
