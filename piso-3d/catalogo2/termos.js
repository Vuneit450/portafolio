// Catálogo de TERMOS para el piso 3D (objetos de escritorio).
// Patrón: igual que piso-3d/catalogo/accesorios.js (IIFE, THREE global,
// low-poly, MeshStandardMaterial). Cada build devuelve un THREE.Group con
// base en y=0 (superficie del escritorio), centrado en x/z, +z hacia el asesor.
// Altura típica 0.25–0.6 u; el consumidor (ponerObjetos) los coloca a la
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
// cuerpo alto de termo con base en y=0
function cuerpoT(g,rt,rb,h,col){return cyl(g,rt,rb,h,16,col,0,h/2,0);}
// tapa de rosca: 3 anillos apilados
function tapaR(g,col,r,y){cyl(g,r,r,.02,16,col,0,y,0);cyl(g,r*.98,r*.98,.02,16,col,0,y+.025,0);cyl(g,r*.96,r*.96,.02,16,col,0,y+.05,0);}
// tapa que es una taza (cilindro invertido encima)
function tapaTaza(g,col,r,y){cyl(g,r*.85,r,.09,16,col,0,y+.045,0);cyl(g,r*.85,r*.85,.015,16,col,0,y+.09,0);}
// asa lateral de aro
function asaL(g,col,x,y,r){return tor(g,r||.07,.016,col,x,y,0);}
// correa superior (medio aro)
function correa(g,col,r,y){return tor(g,r,.014,col,0,y,0,0,0,0,Math.PI);}
// popote inclinado
function popote(g,col,x,y,h){return cyl(g,.012,.012,h||.16,6,col,x,y,0,0,0,.25);}
// botón superior
function boton(g,col,x,y){return cyl(g,.03,.03,.02,10,col,x,y,0);}
// pantalla digital
function pantalla(g,x,y){box(g,.09,.05,.01,0x111111,x,y,.105);sph(g,.012,led(0x00ffcc),x,y,.112,6,5);}
// ventana de nivel (vidrio)
function ventana(g,x,y){box(g,.03,.16,.012,vid(0x9fd8ff),x,y,.105);}
// base de goma
function baseG(g,col,r){cyl(g,r,r*.95,.025,16,col,0,.013,0);}
// mosquetón
function mosq(g,col,x,y){return tor(g,.05,.012,col,x,y,0,0,0,0,Math.PI*1.5);}
// manga de silicona
function mangaT(g,col,r,y){cyl(g,r+.008,r+.008,.16,16,col,0,y,0);}
// etiqueta frontal
function etiq(g,col,w,h,x,y){box(g,w,h,.012,col,x,y,.105);}
// anillos de agarre
function anillos(g,col,r,ys){ys.forEach(function(y){tor(g,r,.012,col,0,y,0,Math.PI/2,0,0);});}
var L=[
{id:'termo_acero_clasico',nom:'Termo de acero clásico',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_acero_negro',nom:'Termo de acero negro',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0x222222));tapaR(g,met(0x111111),.11,.46);return g;}},
{id:'termo_acero_rojo',nom:'Termo de acero rojo',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcc2222));tapaR(g,met(0x8b1a1a),.11,.46);return g;}},
{id:'termo_acero_azul',nom:'Termo de acero azul',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0x3a86ff));tapaR(g,met(0x1d4e9e),.11,.46);return g;}},
{id:'termo_acero_verde',nom:'Termo de acero verde',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0x3c9a4c));tapaR(g,met(0x2a6b35),.11,.46);return g;}},
{id:'termo_acero_dorado',nom:'Termo de acero dorado',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xffd700));tapaR(g,met(0xb8860b),.11,.46);return g;}},
{id:'termo_acero_rosa',nom:'Termo de acero rosa',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xff70a6));tapaR(g,met(0xc2185b),.11,.46);return g;}},
{id:'termo_con_taza',nom:'Termo con taza',b:function(c){var g=G();cuerpoT(g,.11,.1,.4,met(0xcccccc));tapaTaza(g,0xffffff,.11,.41);return g;}},
{id:'termo_con_asa',nom:'Termo con asa',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));asaL(g,met(0x999999),.12,.22);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_correa',nom:'Termo con correa',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0x3a86ff));correa(g,0x222222,.1,.48);tapaR(g,met(0x1d4e9e),.11,.46);return g;}},
{id:'termo_deportivo',nom:'Termo deportivo',b:function(c){var g=G();cuerpoT(g,.1,.09,.45,0xff6d00);popote(g,0x222222,.04,.52,.16);tapaR(g,0x222222,.1,.46);return g;}},
{id:'termo_con_boton',nom:'Termo con botón',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));tapaR(g,met(0x999999),.11,.46);boton(g,0xcc2222,0,.5);return g;}},
{id:'termo_con_pantalla',nom:'Termo con pantalla digital',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0x222222));pantalla(g,0,.3);tapaR(g,met(0x111111),.11,.46);return g;}},
{id:'termo_con_ventana',nom:'Termo con ventana de nivel',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));ventana(g,0,.22);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_doble_pared',nom:'Termo de doble pared',b:function(c){var g=G();cuerpoT(g,.12,.11,.45,met(0xcccccc));anillos(g,met(0x999999),.121,[.12,.22,.32]);tapaR(g,met(0x999999),.12,.46);return g;}},
{id:'termo_mate',nom:'Termo para mate',b:function(c){var g=G();cuerpoT(g,.1,.09,.42,met(0x8b5a2b));cyl(g,.008,.008,.22,6,met(0xcccccc),.05,.5,0,0,0,.35);sph(g,.02,met(0xcccccc),.09,.58,0,6,5);tapaR(g,met(0x5d3a1a),.1,.43);return g;}},
{id:'termo_camping',nom:'Termo de camping',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0x3c9a4c));mosq(g,met(0x999999),.14,.4);tapaR(g,met(0x2a6b35),.11,.46);return g;}},
{id:'termo_infantil',nom:'Termo infantil',b:function(c){var g=G();cuerpoT(g,.09,.08,.3,0xff70a6);sph(g,.03,0xffd166,-.05,.2,.085,6,5);sph(g,.03,0xffd166,.05,.2,.085,6,5);tapaR(g,0xffd166,.09,.31);return g;}},
{id:'termo_gigante',nom:'Termo gigante',b:function(c){var g=G();cuerpoT(g,.13,.12,.6,met(0xcccccc));tapaR(g,met(0x999999),.13,.61);return g;}},
{id:'termo_mini',nom:'Termo mini',b:function(c){var g=G();cuerpoT(g,.08,.07,.25,met(0xcccccc));tapaR(g,met(0x999999),.08,.26);return g;}},
{id:'termo_cuadrado',nom:'Termo cuadrado',b:function(c){var g=G();box(g,.2,.45,.2,met(0xcccccc),0,.225,0);tapaR(g,met(0x999999),.1,.46);return g;}},
{id:'termo_ancho',nom:'Termo ancho',b:function(c){var g=G();cuerpoT(g,.14,.13,.4,met(0xcccccc));tapaR(g,met(0x999999),.14,.41);return g;}},
{id:'termo_estrecho',nom:'Termo estrecho',b:function(c){var g=G();cuerpoT(g,.08,.07,.48,met(0xcccccc));tapaR(g,met(0x999999),.08,.49);return g;}},
{id:'termo_con_base',nom:'Termo con base de goma',b:function(c){var g=G();baseG(g,0x222222,.11);cyl(g,.11,.1,.44,16,met(0xcccccc),0,.245,0);tapaR(g,met(0x999999),.11,.485);return g;}},
{id:'termo_con_pico',nom:'Termo con pico vertedor',b:function(c){var g=G();cuerpoT(g,.11,.1,.42,met(0xcccccc));con(g,.03,.12,met(0x999999),-.13,.44,0,0,0,1.2);tapaR(g,met(0x999999),.11,.43);return g;}},
{id:'termo_vidrio',nom:'Termo de vidrio',b:function(c){var g=G();cyl(g,.11,.1,.45,16,vid(0xcfe8ff),0,.225,0);cyl(g,.09,.09,.4,16,0xb5762e,0,.22,0);tapaR(g,0x8b5a2b,.11,.46);return g;}},
{id:'termo_con_manga',nom:'Termo con manga de silicona',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));mangaT(g,0x06d6a0,.11,.22);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_textura',nom:'Termo con agarre texturizado',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0x222222));anillos(g,0x444444,.111,[.1,.16,.22,.28,.34]);tapaR(g,met(0x111111),.11,.46);return g;}},
{id:'termo_con_gancho',nom:'Termo con gancho',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));mosq(g,met(0x999999),0,.52);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_etiqueta',nom:'Termo con etiqueta',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));etiq(g,0xffffff,.1,.16,0,.25);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_luz',nom:'Termo con luz LED',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0x222222));sph(g,.025,led(0x00ffcc),0,.3,.105,8,6);tapaR(g,met(0x111111),.11,.46);return g;}},
{id:'termo_con_temporizador',nom:'Termo con temporizador',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));pantalla(g,0,.3);boton(g,0x3a86ff,-.04,.48);boton(g,0xcc2222,.04,.48);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_filtro',nom:'Termo con filtro de té',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));cyl(g,.06,.06,.1,12,met(0x999999),0,.5,0);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_cuchara',nom:'Termo con cuchara',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));cyl(g,.012,.012,.2,6,met(0x999999),.12,.2,0,0,0,.3);var s=sph(g,.03,met(0x999999),.15,.3,0,8,6);s.scale.set(1,.5,1);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_tapa_doble',nom:'Termo con tapa doble',b:function(c){var g=G();cuerpoT(g,.11,.1,.42,met(0xcccccc));tapaR(g,met(0x999999),.11,.43);cyl(g,.09,.09,.05,16,met(0x777777),0,.485,0);return g;}},
{id:'termo_con_tapa_rosca',nom:'Termo con tapa de rosca',b:function(c){var g=G();cuerpoT(g,.11,.1,.42,met(0xcccccc));cyl(g,.11,.11,.03,16,met(0x999999),0,.435,0);cyl(g,.105,.105,.03,16,met(0x888888),0,.465,0);cyl(g,.1,.1,.03,16,met(0x999999),0,.495,0);return g;}},
{id:'termo_con_tapa_flip',nom:'Termo con tapa abatible',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));box(g,.14,.03,.14,0x222222,0,.47,0,0,0,.25);boton(g,0xcc2222,0,.49);return g;}},
{id:'termo_con_asa_superior',nom:'Termo con asa superior',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));correa(g,met(0x999999),.09,.48);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_asa_lateral',nom:'Termo con asa lateral',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));asaL(g,met(0x999999),.12,.22,.09);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_correa_hombro',nom:'Termo con correa de hombro',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0x3a86ff));tor(g,.16,.014,0x222222,0,.5,0,0,0,0,Math.PI);tapaR(g,met(0x1d4e9e),.11,.46);return g;}},
{id:'termo_con_funda',nom:'Termo con funda de tela',b:function(c){var g=G();cuerpoT(g,.12,.11,.45,0x8b5a2b);cyl(g,.11,.1,.4,16,met(0xcccccc),0,.24,0);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_bolsillo',nom:'Termo con bolsillo',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));box(g,.08,.12,.02,0x222222,0,.2,.105);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_iman',nom:'Termo con imán',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));box(g,.06,.06,.015,met(0x777777),0,.25,.108);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_ventosa',nom:'Termo con ventosa',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));cyl(g,.13,.11,.02,16,0x222222,0,.01,0);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_cargador',nom:'Termo con base de carga',b:function(c){var g=G();cyl(g,.14,.14,.03,16,0x222222,0,.015,0);cyl(g,.11,.1,.44,16,met(0xcccccc),0,.25,0);tapaR(g,met(0x999999),.11,.48);return g;}},
{id:'termo_con_altavoz',nom:'Termo con altavoz',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0x222222));cyl(g,.07,.07,.05,16,0x111111,0,.3,.1,Math.PI/2);tor(g,.05,.01,met(0x999999),0,.3,.13,0,0,0);tapaR(g,met(0x111111),.11,.46);return g;}},
{id:'termo_con_lampara',nom:'Termo con lámpara',b:function(c){var g=G();cuerpoT(g,.11,.1,.4,met(0xcccccc));sph(g,.06,led(0xffe9a8),0,.48,0,10,8);tapaR(g,met(0x999999),.11,.41);return g;}},
{id:'termo_con_reloj',nom:'Termo con reloj',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));cyl(g,.05,.05,.02,12,0xffffff,0,.32,.105,Math.PI/2);box(g,.04,.008,.005,0x111111,0,.32,.117);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_brujula',nom:'Termo con brújula',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0x8b5a2b));cyl(g,.05,.05,.02,12,0xffffff,0,.32,.105,Math.PI/2);box(g,.07,.01,.005,0xcc2222,0,.32,.117,0,0,.6);tapaR(g,met(0x5d3a1a),.11,.46);return g;}},
{id:'termo_con_termometro',nom:'Termo con termómetro digital',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));box(g,.07,.1,.01,0x111111,0,.28,.105);sph(g,.012,led(0xff6d00),0,.28,.112,6,5);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_calentador',nom:'Termo con base calentadora',b:function(c){var g=G();cyl(g,.13,.13,.04,16,0x222222,0,.02,0);sph(g,.02,led(0xff6d00),0,.045,.12,6,5);cyl(g,.11,.1,.42,16,met(0xcccccc),0,.25,0);tapaR(g,met(0x999999),.11,.47);return g;}},
{id:'termo_con_enfriador',nom:'Termo con anillo enfriador',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));tor(g,.112,.02,0x9fd8ff,0,.15,0,Math.PI/2,0,0);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_mezclador',nom:'Termo con mezclador',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));sph(g,.05,met(0x999999),0,.52,0,8,6);cyl(g,.015,.015,.1,6,met(0x999999),0,.46,0);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_cubiertos',nom:'Termo con cubiertos',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));cyl(g,.012,.012,.16,6,met(0x999999),.12,.3,0,0,0,.2);cyl(g,.012,.012,.16,6,met(0x999999),-.12,.3,0,0,0,-.2);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_vaso',nom:'Termo con vaso plegable',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));cyl(g,.09,.08,.04,14,0xffffff,0,.48,0);cyl(g,.07,.06,.04,14,0xffffff,0,.52,0);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_tapa_taza_doble',nom:'Termo con doble tapa-taza',b:function(c){var g=G();cuerpoT(g,.11,.1,.4,met(0xcccccc));tapaTaza(g,0xffffff,.11,.41);tapaTaza(g,0x3a86ff,.09,.5);return g;}},
{id:'termo_con_asa_plegable',nom:'Termo con asa plegable',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0xcccccc));box(g,.02,.12,.03,met(0x999999),.115,.22,0);tapaR(g,met(0x999999),.11,.46);return g;}},
{id:'termo_con_mosqueton_grande',nom:'Termo con mosquetón grande',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0x3c9a4c));mosq(g,met(0xcccccc),.15,.38);tapaR(g,met(0x2a6b35),.11,.46);return g;}},
{id:'termo_con_cuerda',nom:'Termo con cuerda',b:function(c){var g=G();cuerpoT(g,.11,.1,.45,met(0x8b5a2b));tor(g,.1,.012,0xd9b380,0,.5,0,0,0,0,Math.PI);tapaR(g,met(0x5d3a1a),.11,.46);return g;}},
{id:'termo_con_portavasos',nom:'Termo con portavasos',b:function(c){var g=G();cyl(g,.15,.13,.03,16,0x222222,0,.015,0);cyl(g,.11,.1,.44,16,met(0xcccccc),0,.25,0);tapaR(g,met(0x999999),.11,.48);return g;}}
];
var out=[];
L.forEach(function(o){out.push({id:o.id,nom:o.nom,cat:'termo',ancla:'escritorio',build:o.b});});
window.CATALOGO_TERMOS=out;
})();
