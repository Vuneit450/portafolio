// Catálogo de HEADSETS (audífonos con micrófono de call center) para el piso 3D.
// Patrón de piso-3d/catalogo/accesorios.js: IIFE, THREE global, low-poly, flatShading.
// Geometría 100% original. Coordenadas de cabeza: esfera r~.65, coronilla y~.62,
// ojos y=.02 z=-.68 (la cara mira a -z), orejas en x=±.67, boca y~-.38 z~-.55.
// Cada entrada: {id, nom, cat:'headset', ancla:'cabeza', build(c)} con c={ropa,ropa2,pelo,piel}.
(function(){
var T=THREE;
function M(c){return new T.MeshStandardMaterial({color:c,roughness:.8});}
function ME(c){return new T.MeshStandardMaterial({color:c,roughness:.3,emissive:c});}
function MT(c){return new T.MeshStandardMaterial({color:c,roughness:.2,transparent:true,opacity:.55});}
function G(){return new T.Group();}
function mesh(g,geo,c,x,y,z,rx,ry,rz){var m=new T.Mesh(geo,c.isMaterial?c:M(c));m.position.set(x||0,y||0,z||0);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;}
function box(g,w,h,d,c,x,y,z,rx,ry,rz){return mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);}
function cyl(g,rt,rb,h,s,c,x,y,z,rx,ry,rz){return mesh(g,new T.CylinderGeometry(rt,rb,h,s),c,x,y,z,rx,ry,rz);}
function tor(g,r,t,c,x,y,z,rx,ry,rz,arc,seg){return mesh(g,new T.TorusGeometry(r,t,6,seg||16,arc||Math.PI*2),c,x,y,z,rx,ry,rz);}
function sph(g,r,c,x,y,z,ws,hs){return mesh(g,new T.SphereGeometry(r,ws||8,hs||6),c,x,y,z);}
function tube(g,ax,ay,az,bx,by,bz,r,c){var a=new T.Vector3(ax,ay,az),b=new T.Vector3(bx,by,bz);var d=new T.Vector3().subVectors(b,a);var len=d.length();var m=new T.Mesh(new T.CylinderGeometry(r,r,len,6),c.isMaterial?c:M(c));m.position.set((ax+bx)/2,(ay+by)/2,(az+bz)/2);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());g.add(m);return m;}
// diadema sobre la cabeza (arco superior); acol = material de la almohadilla superior
function banda(g,mat,tubo,acol){tor(g,.68,tubo,mat,0,0,0,0,0,0,Math.PI);if(acol)box(g,.34,.09,.18,acol,0,.72,0);}
// doble diadema (dos arcos paralelos)
function bandaDoble(g,mat,tubo){tor(g,.68,tubo,mat,0,0,-.07,0,0,0,Math.PI);tor(g,.68,tubo,mat,0,0,.07,0,0,0,Math.PI);}
// diadema trasera (por la nuca)
function bandaNuca(g,mat,tubo){tor(g,.68,tubo,mat,0,-.02,0,Math.PI,0,0,Math.PI);}
// copa (auricular) en la oreja s=-1 izq, +1 der; alm = material de la almohadilla
function copa(g,s,r,h,mat,alm){cyl(g,r,r,h,12,mat,s*.67,0,0,0,0,Math.PI/2);if(alm)tor(g,r*.82,.045,alm,s*.60,0,0,0,Math.PI/2,0);}
// disco decorativo en la cara externa de la copa
function disco(g,s,r,mat){cyl(g,r,r,.02,12,mat,s*.76,0,0,0,0,Math.PI/2);}
// micrófono flexible (2 tramos) desde la copa s hasta la boca
function micFlex(g,s,mat,punta){tube(g,s*.67,-.12,-.08,s*.45,-.30,-.40,.02,mat);sph(g,.028,mat,s*.45,-.30,-.40);tube(g,s*.45,-.30,-.40,s*.28,-.38,-.55,.018,mat);sph(g,punta||.06,0x333333,s*.28,-.38,-.55);}
// micrófono rígido recto
function micRig(g,s,mat,punta){tube(g,s*.67,-.12,-.08,s*.30,-.38,-.55,.022,mat);sph(g,punta||.055,0x333333,s*.30,-.38,-.55);}
// micrófono corto
function micCorto(g,s,mat){tube(g,s*.67,-.12,-.08,s*.48,-.26,-.38,.02,mat);sph(g,.05,0x333333,s*.48,-.26,-.38);}
// cable recto colgando
function cable(g,s,mat){var pts=[new T.Vector3(s*.67,-.12,-.02),new T.Vector3(s*.72,-.5,.05),new T.Vector3(s*.62,-.88,.08)];var cur=new T.CatmullRomCurve3(pts);g.add(new T.Mesh(new T.TubeGeometry(cur,12,.015,5),M(mat)));}
// cable rizado (espiral)
function cableRiz(g,s,mat){for(var i=0;i<6;i++)tor(g,.055,.012,mat,s*.68,-.28-i*.07,.02,Math.PI/2,0,0);}
// luz LED pequeña (material emisivo)
function led(g,x,y,z,col){sph(g,.04,ME(col),x,y,z,6,5);}
// base mono (diadema + 1 copa derecha) y base duo (diadema + 2 copas)
function mono(g,mat,alm){banda(g,mat,.045);copa(g,1,.2,.14,mat,alm);}
function duo(g,mat,alm){banda(g,mat,.045);copa(g,-1,.2,.14,mat,alm);copa(g,1,.2,.14,mat,alm);}
var H=[
// ---- MONO (una oreja) ----
{id:'headset_mono_basico',nom:'Headset mono básico',b:function(c){var g=G();mono(g,0x222222,0x444444);micFlex(g,1,0x222222);cable(g,1,0x222222);return g;}},
{id:'headset_mono_mic_rigido',nom:'Headset mono con micrófono rígido',b:function(c){var g=G();banda(g,c.ropa,.045);copa(g,1,.19,.13,c.ropa,0x333333);micRig(g,1,c.ropa2);cable(g,1,c.ropa);return g;}},
{id:'headset_mono_inalambrico',nom:'Headset mono inalámbrico',b:function(c){var g=G();banda(g,0x333333,.04);copa(g,1,.2,.15,0x333333,0x555555);micFlex(g,1,0x333333);led(g,.78,.1,0,0x00ff00);return g;}},
{id:'headset_mono_gancho',nom:'Headset mono de gancho (sin diadema)',b:function(c){var g=G();tor(g,.22,.02,c.ropa,.67,0,0,0,Math.PI/2,0,Math.PI);copa(g,1,.17,.12,c.ropa,0x333333);micFlex(g,1,c.ropa);return g;}},
{id:'headset_mono_almohadilla_grande',nom:'Headset mono almohadilla grande',b:function(c){var g=G();banda(g,0x222222,.05);copa(g,1,.26,.2,0x222222,0x888888);micFlex(g,1,0x222222,.08);cable(g,1,0x222222);return g;}},
{id:'headset_mono_ejecutivo',nom:'Headset mono ejecutivo',b:function(c){var g=G();banda(g,0x111111,.03);copa(g,1,.16,.1,0x111111,0x333333);micRig(g,1,0x111111,.045);return g;}},
{id:'headset_mono_led',nom:'Headset mono con luz LED',b:function(c){var g=G();banda(g,c.ropa2,.045);copa(g,1,.2,.14,c.ropa2,0x444444);disco(g,1,.12,ME(0x00ccff));micFlex(g,1,c.ropa2);cable(g,1,c.ropa2);return g;}},
{id:'headset_mono_retro',nom:'Headset mono retro',b:function(c){var g=G();banda(g,0x8b5a2b,.06);box(g,.3,.3,.12,0x8b5a2b,.67,0,0);micRig(g,1,0x8b5a2b);cable(g,1,0x8b5a2b);return g;}},
{id:'headset_mono_base_carga',nom:'Headset mono con base de carga',b:function(c){var g=G();banda(g,0x333333,.045);copa(g,1,.2,.14,0x333333,0x555555);sph(g,.03,0xd4af37,.78,-.08,0);sph(g,.03,0xd4af37,.78,-.14,0);micFlex(g,1,0x333333);return g;}},
{id:'headset_mono_deportivo',nom:'Headset mono deportivo (nuca)',b:function(c){var g=G();bandaNuca(g,0x2266cc,.04);copa(g,1,.15,.1,0x2266cc,0x333333);micCorto(g,1,0x2266cc);return g;}},
// ---- DUO (dos orejas) ----
{id:'headset_duo_basico',nom:'Headset duo básico',b:function(c){var g=G();duo(g,0x222222,0x444444);micFlex(g,1,0x222222);cable(g,-1,0x222222);return g;}},
{id:'headset_duo_mic_flexible',nom:'Headset duo con micrófono flexible',b:function(c){var g=G();duo(g,c.ropa,0x333333);micFlex(g,1,c.ropa,.07);cable(g,-1,c.ropa);return g;}},
{id:'headset_duo_mic_rigido',nom:'Headset duo con micrófono rígido',b:function(c){var g=G();duo(g,0x333333,0x555555);micRig(g,1,0x333333);cable(g,-1,0x333333);return g;}},
{id:'headset_duo_inalambrico',nom:'Headset duo inalámbrico',b:function(c){var g=G();duo(g,0x222222,0x444444);micFlex(g,1,0x222222);led(g,.78,.1,0,0x00ff00);led(g,-.78,.1,0,0x00ff00);return g;}},
{id:'headset_duo_cancelacion',nom:'Headset duo con cancelación de ruido',b:function(c){var g=G();banda(g,0x111111,.06,0x333333);copa(g,-1,.28,.22,0x111111,0x555555);copa(g,1,.28,.22,0x111111,0x555555);micFlex(g,1,0x111111);cable(g,-1,0x111111);return g;}},
{id:'headset_duo_gamer_rgb',nom:'Headset duo gamer RGB',b:function(c){var g=G();duo(g,0x111111,0x333333);tor(g,.2,.02,ME(0xff0000),.76,0,0,0,Math.PI/2,0);tor(g,.2,.02,ME(0x00ff00),-.76,0,0,0,Math.PI/2,0);box(g,.1,.03,.03,ME(0xff00ff),0,.72,0);box(g,.1,.03,.03,ME(0x00ccff),-.3,.66,0);box(g,.1,.03,.03,ME(0xffcc00),.3,.66,0);micFlex(g,1,0x111111);return g;}},
{id:'headset_duo_cuero',nom:'Headset duo de cuero',b:function(c){var g=G();banda(g,0x8b5a2b,.05);copa(g,-1,.21,.15,0x8b5a2b,0x5a3a22);copa(g,1,.21,.15,0x8b5a2b,0x5a3a22);micRig(g,1,0x8b5a2b);cable(g,-1,0x8b5a2b);return g;}},
{id:'headset_duo_diadema_acolchada',nom:'Headset duo con diadema acolchada',b:function(c){var g=G();banda(g,0x222222,.05,0x555555);box(g,.4,.1,.2,0x666666,0,.74,0);copa(g,-1,.2,.14,0x222222,0x444444);copa(g,1,.2,.14,0x222222,0x444444);micFlex(g,1,0x222222);cable(g,-1,0x222222);return g;}},
{id:'headset_duo_diadema_metal',nom:'Headset duo con diadema de metal',b:function(c){var g=G();banda(g,0xcccccc,.025);copa(g,-1,.2,.14,0xcccccc,0x888888);copa(g,1,.2,.14,0xcccccc,0x888888);micFlex(g,1,0xcccccc);cable(g,-1,0xcccccc);return g;}},
{id:'headset_duo_cable_rizado',nom:'Headset duo con cable rizado',b:function(c){var g=G();duo(g,0x222222,0x444444);micFlex(g,1,0x222222);cableRiz(g,-1,0x222222);return g;}},
{id:'headset_duo_plegable',nom:'Headset duo plegable',b:function(c){var g=G();banda(g,0x222222,.045);cyl(g,.2,.2,.14,12,0x222222,-.67,0,0,-.25,0,Math.PI/2);cyl(g,.2,.2,.14,12,0x222222,.67,0,0,.25,0,Math.PI/2);micFlex(g,1,0x222222);cable(g,-1,0x222222);return g;}},
{id:'headset_duo_ligero',nom:'Headset duo ligero',b:function(c){var g=G();banda(g,0x333333,.025);copa(g,-1,.15,.1,0x333333,0x555555);copa(g,1,.15,.1,0x333333,0x555555);micCorto(g,1,0x333333);return g;}},
// ---- VARIANTES DE MICRÓFONO ----
{id:'headset_mic_largo',nom:'Headset con micrófono largo',b:function(c){var g=G();duo(g,0x222222,0x444444);tube(g,.67,-.12,-.08,.40,-.34,-.48,.02,0x222222);tube(g,.40,-.34,-.48,.12,-.40,-.62,.018,0x222222);sph(g,.06,0x333333,.12,-.40,-.62);cable(g,-1,0x222222);return g;}},
{id:'headset_mic_corto',nom:'Headset con micrófono corto',b:function(c){var g=G();duo(g,c.ropa,0x333333);micCorto(g,1,c.ropa);cable(g,-1,c.ropa);return g;}},
{id:'headset_mic_retractil',nom:'Headset con micrófono retráctil',b:function(c){var g=G();duo(g,0x333333,0x555555);tube(g,.67,-.12,-.08,.55,-.20,-.30,.02,0x333333);box(g,.06,.08,.04,0x222222,.55,-.20,-.30);cable(g,-1,0x333333);return g;}},
{id:'headset_mic_esponja_grande',nom:'Headset con micrófono de esponja grande',b:function(c){var g=G();duo(g,0x222222,0x444444);micFlex(g,1,0x222222,.11);cable(g,-1,0x222222);return g;}},
{id:'headset_mic_doble',nom:'Headset con micrófono doble',b:function(c){var g=G();duo(g,0x222222,0x444444);micFlex(g,1,0x222222);micCorto(g,-1,0x222222);cable(g,-1,0x222222);return g;}},
{id:'headset_mic_izquierdo',nom:'Headset con micrófono a la izquierda',b:function(c){var g=G();duo(g,c.ropa2,0x333333);micFlex(g,-1,c.ropa2);cable(g,1,c.ropa2);return g;}},
{id:'headset_mic_filtro_pop',nom:'Headset con micrófono y filtro pop',b:function(c){var g=G();duo(g,0x222222,0x444444);micFlex(g,1,0x222222);cyl(g,.09,.09,.015,12,0x111111,.28,-.38,-.60,Math.PI/2,0,0);cable(g,-1,0x222222);return g;}},
{id:'headset_mic_plegable',nom:'Headset con micrófono plegable',b:function(c){var g=G();duo(g,0x333333,0x555555);tube(g,.67,-.12,-.08,.72,.15,-.05,.02,0x333333);sph(g,.05,0x222222,.72,.15,-.05);cable(g,-1,0x333333);return g;}},
// ---- COLORES Y ESTILOS ----
{id:'headset_blanco',nom:'Headset blanco',b:function(c){var g=G();duo(g,0xffffff,0xdddddd);micFlex(g,1,0xffffff);cable(g,-1,0xffffff);return g;}},
{id:'headset_rojo',nom:'Headset rojo',b:function(c){var g=G();duo(g,0xcc2222,0x881111);micFlex(g,1,0xcc2222);cable(g,-1,0xcc2222);return g;}},
{id:'headset_azul',nom:'Headset azul',b:function(c){var g=G();duo(g,0x2266cc,0x113366);micFlex(g,1,0x2266cc);cable(g,-1,0x2266cc);return g;}},
{id:'headset_rosa',nom:'Headset rosa',b:function(c){var g=G();duo(g,0xff88bb,0xcc5599);micFlex(g,1,0xff88bb);cable(g,-1,0xff88bb);return g;}},
{id:'headset_dorado',nom:'Headset dorado',b:function(c){var g=G();duo(g,0xd4af37,0x8a6d1f);micFlex(g,1,0xd4af37);cable(g,-1,0xd4af37);return g;}},
{id:'headset_transparente',nom:'Headset transparente',b:function(c){var g=G();banda(g,0x88ccff,.04);cyl(g,.2,.2,.14,12,MT(0x88ccff),-.67,0,0,0,0,Math.PI/2);cyl(g,.2,.2,.14,12,MT(0x88ccff),.67,0,0,0,0,Math.PI/2);micFlex(g,1,0x88ccff);return g;}},
{id:'headset_retro_80',nom:'Headset retro años 80',b:function(c){var g=G();banda(g,0xff00ff,.06);box(g,.32,.32,.12,0xff00ff,-.67,0,0);box(g,.32,.32,.12,0x00ccff,.67,0,0);micRig(g,1,0xff00ff);cable(g,-1,0xff00ff);return g;}},
{id:'headset_futurista',nom:'Headset futurista',b:function(c){var g=G();banda(g,0xcccccc,.03);cyl(g,.2,.2,.14,6,0xcccccc,-.67,0,0,0,0,Math.PI/2);cyl(g,.2,.2,.14,6,0xcccccc,.67,0,0,0,0,Math.PI/2);box(g,.1,.02,.02,ME(0x00ccff),-.76,.12,0);box(g,.1,.02,.02,ME(0x00ccff),.76,.12,0);micFlex(g,1,0xcccccc);return g;}},
{id:'headset_gato',nom:'Headset con orejas de gato',b:function(c){var g=G();duo(g,0x111111,0x333333);cyl(g,0,.12,.24,4,0x111111,-.30,.78,0,0,0,.35);cyl(g,0,.12,.24,4,0x111111,.30,.78,0,0,0,-.35);cyl(g,0,.07,.14,4,0xff88bb,-.30,.78,-.05,0,0,.35);cyl(g,0,.07,.14,4,0xff88bb,.30,.78,-.05,0,0,-.35);micFlex(g,1,0x111111);return g;}},
{id:'headset_cuernos',nom:'Headset con cuernos',b:function(c){var g=G();duo(g,0x222222,0x444444);cyl(g,0,.07,.22,6,0xd4af37,-.35,.76,0,.2,0,.3);cyl(g,0,.07,.22,6,0xd4af37,.35,.76,0,.2,0,-.3);micFlex(g,1,0x222222);return g;}},
{id:'headset_deportivo',nom:'Headset deportivo (nuca)',b:function(c){var g=G();bandaNuca(g,0x2266cc,.045);copa(g,-1,.15,.1,0x2266cc,0x333333);copa(g,1,.15,.1,0x2266cc,0x333333);micCorto(g,1,0x2266cc);return g;}},
{id:'headset_infantil',nom:'Headset infantil',b:function(c){var g=G();duo(g,0xff88bb,0xcc5599);micFlex(g,1,0xff88bb);g.scale.set(.8,.8,.8);return g;}},
{id:'headset_lujo',nom:'Headset de lujo',b:function(c){var g=G();banda(g,0xd4af37,.05,0x8b5a2b);copa(g,-1,.21,.15,0xd4af37,0x8b5a2b);copa(g,1,.21,.15,0xd4af37,0x8b5a2b);micRig(g,1,0xd4af37,.05);return g;}},
{id:'headset_camuflaje',nom:'Headset de camuflaje',b:function(c){var g=G();banda(g,0x2a8a3a,.05);copa(g,-1,.2,.14,0x2a8a3a,0x3a5a2a);copa(g,1,.2,.14,0x3a5a2a,0x2a8a3a);micFlex(g,1,0x2a8a3a);cable(g,-1,0x2a8a3a);return g;}},
{id:'headset_arcoiris',nom:'Headset arcoíris',b:function(c){var g=G();duo(g,0xffffff,0xdddddd);sph(g,.045,ME(0xff0000),-.59,.34,0,6,5);sph(g,.045,ME(0xffcc00),-.34,.59,0,6,5);sph(g,.045,ME(0x00ff00),0,.68,0,6,5);sph(g,.045,ME(0x0066ff),.34,.59,0,6,5);sph(g,.045,ME(0xaa00ff),.59,.34,0,6,5);micFlex(g,1,0xffffff);return g;}},
// ---- TECNOLOGÍA ----
{id:'headset_bluetooth',nom:'Headset bluetooth',b:function(c){var g=G();duo(g,0x222222,0x444444);box(g,.08,.12,.04,0x2266cc,.78,-.15,0);led(g,.78,.14,0,0x0066ff);micFlex(g,1,0x222222);return g;}},
{id:'headset_dect',nom:'Headset DECT con antena',b:function(c){var g=G();duo(g,0x333333,0x555555);cyl(g,.012,.012,.25,6,0x333333,-.72,.32,0);sph(g,.025,0x333333,-.72,.45,0);micFlex(g,1,0x333333);return g;}},
{id:'headset_usb_c',nom:'Headset USB-C',b:function(c){var g=G();duo(g,0x222222,0x444444);micFlex(g,1,0x222222);cable(g,-1,0x222222);box(g,.06,.04,.12,0xcccccc,-.62,-.95,.08);return g;}},
{id:'headset_boton_silencio',nom:'Headset con botón de silencio',b:function(c){var g=G();duo(g,0x222222,0x444444);box(g,.07,.05,.03,0xcc2222,.78,.1,0);led(g,.78,.16,0,0xff0000);micFlex(g,1,0x222222);cable(g,-1,0x222222);return g;}},
{id:'headset_luz_ocupado',nom:'Headset con luz de ocupado',b:function(c){var g=G();duo(g,0x222222,0x444444);tor(g,.14,.02,ME(0xff0000),.78,0,0,0,Math.PI/2,0);micFlex(g,1,0x222222);cable(g,-1,0x222222);return g;}},
{id:'headset_dongle',nom:'Headset con dongle USB',b:function(c){var g=G();duo(g,0x222222,0x444444);micFlex(g,1,0x222222);cable(g,-1,0x222222);box(g,.05,.1,.03,0x2266cc,-.7,-.95,.08);return g;}},
{id:'headset_panel_cable',nom:'Headset con panel en el cable',b:function(c){var g=G();duo(g,0x222222,0x444444);micFlex(g,1,0x222222);cable(g,-1,0x222222);box(g,.09,.16,.04,0x333333,-.68,-.55,.06);box(g,.03,.03,.02,0x00ff00,-.68,-.5,.09);box(g,.03,.03,.02,0xcc2222,-.68,-.58,.09);return g;}},
{id:'headset_bateria',nom:'Headset con indicador de batería',b:function(c){var g=G();duo(g,0x222222,0x444444);box(g,.04,.02,.02,ME(0x00ff00),.78,.14,0);box(g,.04,.02,.02,ME(0xffff00),.78,.1,0);box(g,.04,.02,.02,ME(0xff0000),.78,.06,0);micFlex(g,1,0x222222);return g;}},
{id:'headset_interno',nom:'Headset de audífonos internos',b:function(c){var g=G();tor(g,.68,.02,0x333333,0,0,0,0,0,0,Math.PI);sph(g,.06,0x333333,-.62,-.05,0);sph(g,.06,0x333333,.62,-.05,0);tube(g,.62,-.05,0,.35,-.32,-.42,.012,0x333333);sph(g,.04,0x333333,.35,-.32,-.42);return g;}},
{id:'headset_conduccion_osea',nom:'Headset de conducción ósea',b:function(c){var g=G();banda(g,0x444444,.035);box(g,.08,.14,.1,0x444444,-.6,-.05,-.18);box(g,.08,.14,.1,0x444444,.6,-.05,-.18);micFlex(g,1,0x444444);return g;}},
// ---- EXTRAS ----
{id:'headset_baquelita',nom:'Headset vintage de baquelita',b:function(c){var g=G();banda(g,0x5a3a22,.055);copa(g,-1,.24,.18,0x5a3a22,0x3a2414);copa(g,1,.24,.18,0x5a3a22,0x3a2414);micRig(g,1,0x5a3a22);cable(g,-1,0x5a3a22);return g;}},
{id:'headset_militar',nom:'Headset militar',b:function(c){var g=G();banda(g,0x4a5a2a,.05);copa(g,-1,.21,.15,0x4a5a2a,0x333322);copa(g,1,.21,.15,0x4a5a2a,0x333322);tube(g,.67,-.12,-.08,.30,-.38,-.55,.03,0x4a5a2a);sph(g,.06,0x333322,.30,-.38,-.55);cyl(g,.012,.012,.22,6,0x4a5a2a,-.72,.3,0);cable(g,-1,0x4a5a2a);return g;}},
{id:'headset_espacial',nom:'Headset espacial',b:function(c){var g=G();banda(g,0xffffff,.05,0xff7722);copa(g,-1,.22,.16,0xffffff,0xff7722);copa(g,1,.22,.16,0xffffff,0xff7722);tube(g,.67,-.12,-.08,.30,-.38,-.55,.03,0xffffff);sph(g,.07,0xff7722,.30,-.38,-.55);return g;}},
{id:'headset_doble_diadema',nom:'Headset de doble diadema',b:function(c){var g=G();bandaDoble(g,0x222222,.04);copa(g,-1,.2,.14,0x222222,0x444444);copa(g,1,.2,.14,0x222222,0x444444);micFlex(g,1,0x222222);cable(g,-1,0x222222);return g;}},
{id:'headset_corona_luces',nom:'Headset corona de luces',b:function(c){var g=G();duo(g,0x111111,0x333333);sph(g,.045,ME(0xff0000),-.59,.34,0,6,5);sph(g,.045,ME(0x00ff00),0,.68,0,6,5);sph(g,.045,ME(0x0066ff),.59,.34,0,6,5);tor(g,.2,.02,ME(0x00ccff),.76,0,0,0,Math.PI/2,0);tor(g,.2,.02,ME(0xff00ff),-.76,0,0,0,Math.PI/2,0);micFlex(g,1,0x111111);return g;}}
];
var out=[];
H.forEach(function(o){out.push({id:o.id,nom:o.nom,cat:'headset',ancla:'cabeza',build:o.b});});
window.CATALOGO_HEADSETS=out;
})();
