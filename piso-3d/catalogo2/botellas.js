// Catálogo de BOTELLAS para el piso 3D (objetos de escritorio).
// Patrón: igual que piso-3d/catalogo/accesorios.js (IIFE, THREE global,
// low-poly, MeshStandardMaterial). Cada build devuelve un THREE.Group con
// base en y=0 (superficie del escritorio), centrado en x/z, +z hacia el asesor.
// Altura típica 0.3–0.55 u; el consumidor (ponerObjetos) los coloca a la
// altura de la superficie del escritorio (sup) de cada escritorio.
(function(){
var T=THREE;
function M(c){return new T.MeshStandardMaterial({color:c,roughness:.8});}
function G(){return new T.Group();}
function mesh(g,geo,c,x,y,z,rx,ry,rz){var m=new T.Mesh(geo,c&&c.isMaterial?c:M(c));m.position.set(x||0,y||0,z||0);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;}
function box(g,w,h,d,c,x,y,z,rx,ry,rz){return mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);}
function cyl(g,rt,rb,h,s,c,x,y,z,rx,ry,rz){return mesh(g,new T.CylinderGeometry(rt,rb,h,s),c,x,y,z,rx,ry,rz);}
function tor(g,r,t,c,x,y,z,rx,ry,rz,arc,seg){return mesh(g,new T.TorusGeometry(r,t,6,seg||16,arc||Math.PI*2),c,x,y,z,rx,ry,rz);}
function sph(g,r,c,x,y,z,ws,hs){return mesh(g,new T.SphereGeometry(r,ws||10,hs||8),c,x,y,z);}
function con(g,r,h,c,x,y,z,rx){return mesh(g,new T.ConeGeometry(r,h,10),c,x,y,z,rx||0,0,0);}
function vid(c){return new T.MeshStandardMaterial({color:c,roughness:.15,transparent:true,opacity:.55});}
function met(c){return new T.MeshStandardMaterial({color:c,roughness:.3,metalness:.75});}
function led(c){return new T.MeshStandardMaterial({color:c,roughness:.4,emissive:c,emissiveIntensity:.8});}
// cuerpo de botella: cilindro + hombro cónico + cuello + tapa de rosca
function botella(g,rt,rb,h,matCu,matTa){cyl(g,rt,rb,h,16,matCu,0,h/2,0);con(g,rt,.09,matCu,0,h+.045,0);cyl(g,rt*.35,rt*.35,.08,10,matCu,0,h+.12,0);cyl(g,rt*.38,rt*.38,.04,10,matTa,0,h+.17,0);}
// cuerpo simple sin cuello (para variantes cuadradas/redondas)
function cuerpoB(g,rt,rb,h,col){return cyl(g,rt,rb,h,16,col,0,h/2,0);}
// tapa de rosca suelta
function tapaB(g,col,r,y){cyl(g,r,r,.04,12,col,0,y,0);}
// popote inclinado
function popoteB(g,col,x,y,h){return cyl(g,.012,.012,h||.16,6,col,x,y,0,0,0,.25);}
// etiqueta frontal
function etiqB(g,col,w,h,x,y){box(g,w,h,.012,col,x,y,.105);}
// asa lateral de aro
function asaB(g,col,x,y,r){return tor(g,r||.07,.016,col,x,y,0);}
// mosquetón
function mosqB(g,col,x,y){return tor(g,.05,.012,col,x,y,0,0,0,0,Math.PI*1.5);}
// cubos de hielo
function hieloB(g,x,y){box(g,.05,.05,.05,vid(0xffffff),x,y,0,0,0,.4);}
// burbujas dentro del líquido
function burbujas(g,r,y,n){for(var i=0;i<n;i++){sph(g,.012,vid(0xffffff),Math.sin(i*2.3)*r*.5,y+i*.05,Math.cos(i*1.7)*r*.5,6,5);}}
// anillos de agarre/medida
function anillosB(g,col,r,ys){ys.forEach(function(y){tor(g,r,.01,col,0,y,0,Math.PI/2,0,0);});}
var L=[
{id:'botella_agua_clasica',nom:'Botella de agua clásica',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);cyl(g,.085,.085,.28,16,0x9fd8ff,0,.16,0);return g;}},
{id:'botella_agua_grande',nom:'Botella de agua grande',b:function(c){var g=G();botella(g,.13,.13,.42,vid(0xcfe8ff),0x3a86ff);cyl(g,.11,.11,.36,16,0x9fd8ff,0,.21,0);return g;}},
{id:'botella_agua_pequena',nom:'Botella de agua pequeña',b:function(c){var g=G();botella(g,.08,.08,.22,vid(0xcfe8ff),0x3a86ff);cyl(g,.065,.065,.18,16,0x9fd8ff,0,.11,0);return g;}},
{id:'botella_deportiva',nom:'Botella deportiva',b:function(c){var g=G();botella(g,.1,.09,.34,vid(0xcfe8ff),0xff6d00);popoteB(g,0x222222,.04,.5,.16);return g;}},
{id:'botella_vidrio',nom:'Botella de vidrio verde',b:function(c){var g=G();botella(g,.1,.1,.34,vid(0x7bc47f),0x2a6b35);cyl(g,.085,.085,.28,16,0xa8d8a0,0,.18,0);return g;}},
{id:'botella_vidrio_azul',nom:'Botella de vidrio azul',b:function(c){var g=G();botella(g,.1,.1,.34,vid(0x6aa9e8),0x1d4e9e);cyl(g,.085,.085,.28,16,0x9fd8ff,0,.18,0);return g;}},
{id:'botella_plastico',nom:'Botella de plástico con estrías',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xdfe8f2),0x3a86ff);anillosB(g,vid(0xffffff),.101,[.1,.16,.22,.28]);return g;}},
{id:'botella_con_asa',nom:'Botella con asa',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);asaB(g,vid(0xcfe8ff),.11,.18);return g;}},
{id:'botella_con_correa',nom:'Botella con correa',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);tor(g,.1,.014,0x222222,0,.52,0,0,0,0,Math.PI);return g;}},
{id:'botella_con_mosqueton',nom:'Botella con mosquetón',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);mosqB(g,met(0x999999),.13,.42);return g;}},
{id:'botella_con_filtro',nom:'Botella con filtro',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);cyl(g,.05,.05,.12,10,met(0x999999),0,.46,0);return g;}},
{id:'botella_con_infusor',nom:'Botella con infusor de frutas',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);sph(g,.03,0xff8c00,0,.14,0,8,6);sph(g,.025,0x7bc47f,.03,.2,0,8,6);sph(g,.025,0xff70a6,-.03,.1,0,8,6);return g;}},
{id:'botella_con_hielo',nom:'Botella con hielo',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);hieloB(g,-.03,.16);hieloB(g,.03,.24);return g;}},
{id:'botella_con_popote',nom:'Botella con popote',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);popoteB(g,0xff70a6,.03,.5,.18);return g;}},
{id:'botella_con_tapa_rosca',nom:'Botella con tapa de rosca',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x222222);cyl(g,.045,.045,.03,12,0x222222,0,.47,0);cyl(g,.042,.042,.03,12,0x444444,0,.5,0);return g;}},
{id:'botella_con_tapa_flip',nom:'Botella con tapa abatible',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);box(g,.1,.03,.1,0x222222,0,.5,0,0,0,.25);return g;}},
{id:'botella_con_tapa_deportiva',nom:'Botella con tapa deportiva',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0xff6d00);con(g,.035,.07,0xff6d00,0,.5,0);popoteB(g,0x222222,.02,.55,.1);return g;}},
{id:'botella_con_etiqueta',nom:'Botella con etiqueta',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);etiqB(g,0xffffff,.11,.16,0,.2);return g;}},
{id:'botella_con_etiqueta_color',nom:'Botella con etiqueta de color',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);etiqB(g,0xff70a6,.11,.16,0,.2);return g;}},
{id:'botella_cuadrada',nom:'Botella cuadrada',b:function(c){var g=G();box(g,.18,.34,.18,vid(0xcfe8ff),0,.17,0);box(g,.08,.08,.08,vid(0xcfe8ff),0,.38,0);tapaB(g,0x3a86ff,.05,.43);return g;}},
{id:'botella_redonda',nom:'Botella redonda',b:function(c){var g=G();var s=sph(g,.13,vid(0xcfe8ff),0,.15,0,12,10);s.scale.set(1,.9,1);cyl(g,.04,.04,.08,10,vid(0xcfe8ff),0,.3,0);tapaB(g,0x3a86ff,.045,.35);return g;}},
{id:'botella_conica',nom:'Botella cónica',b:function(c){var g=G();con(g,.13,.34,vid(0xcfe8ff),0,.17,0);cyl(g,.04,.04,.08,10,vid(0xcfe8ff),0,.38,0);tapaB(g,0x3a86ff,.045,.43);return g;}},
{id:'botella_alta',nom:'Botella alta',b:function(c){var g=G();botella(g,.09,.09,.42,vid(0xcfe8ff),0x3a86ff);return g;}},
{id:'botella_baja',nom:'Botella baja',b:function(c){var g=G();botella(g,.11,.11,.2,vid(0xcfe8ff),0x3a86ff);return g;}},
{id:'botella_ancha',nom:'Botella ancha',b:function(c){var g=G();botella(g,.14,.14,.3,vid(0xcfe8ff),0x3a86ff);return g;}},
{id:'botella_estrecha',nom:'Botella estrecha',b:function(c){var g=G();botella(g,.07,.07,.4,vid(0xcfe8ff),0x3a86ff);return g;}},
{id:'botella_con_base',nom:'Botella con base',b:function(c){var g=G();cyl(g,.13,.11,.03,16,0x222222,0,.015,0);cyl(g,.1,.1,.32,16,vid(0xcfe8ff),0,.19,0);con(g,.1,.09,vid(0xcfe8ff),0,.37,0);cyl(g,.035,.035,.08,10,vid(0xcfe8ff),0,.44,0);tapaB(g,0x3a86ff,.038,.49);return g;}},
{id:'botella_con_pico',nom:'Botella con pico',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);con(g,.025,.1,vid(0xcfe8ff),-.11,.42,0,0,0,1.1);return g;}},
{id:'botella_con_dispensador',nom:'Botella con dispensador',b:function(c){var g=G();botella(g,.11,.11,.3,vid(0xcfe8ff),0x222222);cyl(g,.03,.03,.1,10,0x222222,0,.48,0);box(g,.12,.03,.03,0x222222,-.04,.53,0);return g;}},
{id:'botella_con_atomizador',nom:'Botella con atomizador',b:function(c){var g=G();botella(g,.1,.1,.3,vid(0xcfe8ff),0x222222);cyl(g,.025,.025,.08,10,0x222222,0,.45,0);con(g,.03,.05,0x222222,-.05,.5,0,0,0,1.2);return g;}},
{id:'botella_con_gotero',nom:'Botella con gotero',b:function(c){var g=G();botella(g,.09,.09,.26,vid(0x8b5a2b),0x111111);cyl(g,.02,.02,.12,8,0x111111,0,.42,0);sph(g,.025,0x111111,0,.49,0,8,6);return g;}},
{id:'botella_con_tapon_corcho',nom:'Botella con tapón de corcho',b:function(c){var g=G();botella(g,.1,.1,.34,vid(0x7bc47f),0x8b5a2b);cyl(g,.04,.045,.07,10,0xd9b380,0,.5,0);return g;}},
{id:'botella_con_tapon_metal',nom:'Botella con tapón de metal',b:function(c){var g=G();botella(g,.1,.1,.34,vid(0xcfe8ff),met(0xffd700));cyl(g,.045,.045,.04,12,met(0xffd700),0,.5,0);return g;}},
{id:'botella_con_tapon_plastico',nom:'Botella con tapón de plástico',b:function(c){var g=G();botella(g,.1,.1,.34,vid(0xcfe8ff),0xcc2222);cyl(g,.045,.045,.05,12,0xcc2222,0,.5,0);return g;}},
{id:'botella_con_asa_superior',nom:'Botella con asa superior',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);tor(g,.08,.014,vid(0xcfe8ff),0,.52,0,0,0,0,Math.PI);return g;}},
{id:'botella_con_asa_lateral',nom:'Botella con asa lateral',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);asaB(g,vid(0xcfe8ff),.11,.18);return g;}},
{id:'botella_con_correa_hombro',nom:'Botella con correa de hombro',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);tor(g,.16,.014,0x222222,0,.52,0,0,0,0,Math.PI);return g;}},
{id:'botella_con_funda',nom:'Botella con funda de neopreno',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);cyl(g,.108,.108,.2,16,0x222222,0,.1,0);return g;}},
{id:'botella_con_manga',nom:'Botella con manga de silicona',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);cyl(g,.108,.108,.16,16,0x06d6a0,0,.18,0);return g;}},
{id:'botella_con_luz',nom:'Botella con luz LED',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);sph(g,.025,led(0x00ffcc),0,.2,.1,8,6);return g;}},
{id:'botella_con_medidor',nom:'Botella con medidor',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);anillosB(g,0x222222,.101,[.08,.14,.2,.26]);return g;}},
{id:'botella_con_ventana',nom:'Botella con ventana de nivel',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);box(g,.03,.2,.012,vid(0x9fd8ff),0,.18,.1);return g;}},
{id:'botella_con_termometro',nom:'Botella con termómetro',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);box(g,.06,.09,.01,0x111111,0,.22,.105);sph(g,.012,led(0xff6d00),0,.22,.112,6,5);return g;}},
{id:'botella_con_cargador',nom:'Botella con base de carga',b:function(c){var g=G();cyl(g,.14,.14,.03,16,0x222222,0,.015,0);cyl(g,.1,.1,.32,16,vid(0xcfe8ff),0,.19,0);con(g,.1,.09,vid(0xcfe8ff),0,.39,0);cyl(g,.035,.035,.08,10,vid(0xcfe8ff),0,.46,0);tapaB(g,0x3a86ff,.038,.51);return g;}},
{id:'botella_con_altavoz',nom:'Botella con altavoz',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);cyl(g,.06,.06,.04,14,0x111111,0,.2,.1,Math.PI/2);tor(g,.045,.008,met(0x999999),0,.2,.12,0,0,0);return g;}},
{id:'botella_con_lampara',nom:'Botella con lámpara',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);sph(g,.05,led(0xffe9a8),0,.5,0,10,8);return g;}},
{id:'botella_con_reloj',nom:'Botella con reloj',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);cyl(g,.045,.045,.02,12,0xffffff,0,.22,.105,Math.PI/2);box(g,.035,.008,.005,0x111111,0,.22,.117);return g;}},
{id:'botella_con_brujula',nom:'Botella con brújula',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0x8b5a2b),0x5d3a1a);cyl(g,.045,.045,.02,12,0xffffff,0,.22,.105,Math.PI/2);box(g,.06,.01,.005,0xcc2222,0,.22,.117,0,0,.6);return g;}},
{id:'botella_con_cubiertos',nom:'Botella con cubiertos',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);cyl(g,.012,.012,.16,6,met(0x999999),.12,.34,0,0,0,.2);cyl(g,.012,.012,.16,6,met(0x999999),-.12,.34,0,0,0,-.2);return g;}},
{id:'botella_con_vaso',nom:'Botella con vaso',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);cyl(g,.08,.07,.08,14,0xffffff,0,.5,0);return g;}},
{id:'botella_con_tapa_taza',nom:'Botella con tapa-taza',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);cyl(g,.09,.07,.08,14,0xffffff,0,.5,0);cyl(g,.09,.09,.015,14,0xffffff,0,.54,0);return g;}},
{id:'botella_con_asa_plegable',nom:'Botella con asa plegable',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x3a86ff);box(g,.02,.12,.03,vid(0xcfe8ff),.115,.2,0);return g;}},
{id:'botella_con_mosqueton_grande',nom:'Botella con mosquetón grande',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0x3c9a4c),0x2a6b35);mosqB(g,met(0xcccccc),.14,.42);return g;}},
{id:'botella_con_cuerda',nom:'Botella con cuerda',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0x8b5a2b),0x5d3a1a);tor(g,.09,.012,0xd9b380,0,.5,0,0,0,0,Math.PI);return g;}},
{id:'botella_con_portavasos',nom:'Botella con portavasos',b:function(c){var g=G();cyl(g,.15,.13,.03,16,0x222222,0,.015,0);cyl(g,.1,.1,.32,16,vid(0xcfe8ff),0,.19,0);con(g,.1,.09,vid(0xcfe8ff),0,.39,0);cyl(g,.035,.035,.08,10,vid(0xcfe8ff),0,.46,0);tapaB(g,0x3a86ff,.038,.51);return g;}},
{id:'botella_jugo_naranja',nom:'Botella de jugo de naranja',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0xff8c00);cyl(g,.085,.085,.28,16,0xff8c00,0,.16,0);sph(g,.025,0xffb347,-.03,.14,0,8,6);sph(g,.02,0xffb347,.04,.22,0,8,6);return g;}},
{id:'botella_refresco',nom:'Botella de refresco',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0xcc2222);cyl(g,.085,.085,.28,16,0x7a1f1f,0,.16,0);burbujas(g,.08,.1,4);return g;}},
{id:'botella_leche',nom:'Botella de leche',b:function(c){var g=G();botella(g,.1,.1,.32,0xffffff,0x3a86ff);cyl(g,.085,.085,.28,16,0xffffff,0,.16,0);etiqB(g,0x3a86ff,.1,.12,0,.2);return g;}},
{id:'botella_te',nom:'Botella de té',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x8b5a2b);cyl(g,.085,.085,.28,16,0xb5762e,0,.16,0);return g;}},
{id:'botella_cafe_frio',nom:'Botella de café frío',b:function(c){var g=G();botella(g,.1,.1,.32,vid(0xcfe8ff),0x222222);cyl(g,.085,.085,.28,16,0x2a1608,0,.16,0);hieloB(g,0,.2);return g;}}
];
var out=[];
L.forEach(function(o){out.push({id:o.id,nom:o.nom,cat:'botella',ancla:'escritorio',build:o.b});});
window.CATALOGO_BOTELLAS=out;
})();
