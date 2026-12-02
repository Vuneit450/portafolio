// Catálogo de TAZAS para el piso 3D (objetos de escritorio).
// Patrón: igual que piso-3d/catalogo/accesorios.js (IIFE, THREE global,
// low-poly, MeshStandardMaterial). Cada build devuelve un THREE.Group con
// base en y=0 (superficie del escritorio), centrado en x/z, +z hacia el asesor.
// Altura típica 0.12–0.35 u; el consumidor (ponerObjetos) los coloca a la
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
// cuerpo de taza (cilindro, puede ser cónico) con base en y=0
function cuerpo(g,rt,rb,h,col){return cyl(g,rt,rb,h,14,col,0,h/2,0);}
// asa de aro en el costado +x
function asa(g,col,x,y,r){return tor(g,r||.07,.018,col,x,y,0);}
// asa cuadrada de 3 barras
function asaC(g,col,x,y){box(g,.03,.14,.03,col,x,y+.05,0);box(g,.03,.14,.03,col,x+.06,y,0);box(g,.09,.03,.03,col,x+.03,y+.12,0);box(g,.09,.03,.03,col,x+.03,y-.02,0);}
// tapa plana + pomo
function tapa(g,col,r,y){cyl(g,r,r,.03,14,col,0,y,0);sph(g,.03,col,0,y+.03,0,8,6);}
// líquido dentro
function liq(g,col,r,y){cyl(g,r,r,.015,14,col,0,y,0);}
// vapor: 3 bolitas blancas semitransparentes
function vap(g,x,y){var m=new T.MeshStandardMaterial({color:0xffffff,roughness:.9,transparent:true,opacity:.6});sph(g,.02,m,x-.02,y,0,6,5);sph(g,.025,m,x+.02,y+.05,0,6,5);sph(g,.02,m,x,y+.1,0,6,5);}
// platillo
function plat(g,col){cyl(g,.21,.17,.025,18,col,0,.013,0);}
// cuchara apoyada en el borde
function cuch(g,col){cyl(g,.012,.012,.2,6,col,.16,.14,0,0,0,.5);var s=sph(g,.035,col,.21,.24,0,8,6);s.scale.set(1,.5,1);}
// manga/sleeve de cartón
function manga(g,col,r,y){cyl(g,r+.008,r+.008,.13,14,col,0,y,0);}
// orejas de animal sobre el borde (gato/oso/conejo/rana)
function orejas(g,col,forma){[-1,1].forEach(function(s){if(forma==='gato')con(g,.045,.09,col,s*.07,.3,0);else if(forma==='oso')sph(g,.045,col,s*.08,.28,0,8,6);else if(forma==='conejo')cyl(g,.03,.035,.16,8,col,s*.07,.36,0,0,0,s*-.12);else if(forma==='rana'){sph(g,.04,0xffffff,s*.09,.3,0,8,6);sph(g,.018,0x111111,s*.09,.31,-.035,6,5);}});}
// ojos en el frente (+z)
function ojos(g,col,r,y){sph(g,.018,0x111111,-.05,y,.12,6,5);sph(g,.018,0x111111,.05,y,.12,6,5);}
var L=[
{id:'taza_cafe_clasica',nom:'Taza de café clásica',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffffff);asa(g,0xffffff,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_cafe_vapor',nom:'Taza de café con vapor',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffffff);asa(g,0xffffff,.13,.12);liq(g,0x2a1608,.115,.21);vap(g,0,.3);return g;}},
{id:'taza_expreso',nom:'Taza de expreso',b:function(c){var g=G();cuerpo(g,.09,.08,.14,0xffffff);asa(g,0xffffff,.09,.07);liq(g,0x1a0d05,.08,.12);return g;}},
{id:'taza_capuchino',nom:'Taza de capuchino',b:function(c){var g=G();cuerpo(g,.13,.11,.2,0xffffff);asa(g,0xffffff,.13,.1);liq(g,0xc89b6a,.115,.17);var e=sph(g,.05,0xf5e6c8,0,.19,0,8,6);e.scale.set(1,.4,1);return g;}},
{id:'taza_latte',nom:'Taza de latte',b:function(c){var g=G();cuerpo(g,.11,.09,.3,0xffffff);asa(g,0xffffff,.11,.15);liq(g,0xd9b380,.095,.26);return g;}},
{id:'taza_moka',nom:'Taza de moka',b:function(c){var g=G();cuerpo(g,.1,.08,.28,0x6b3a1f);asa(g,0x6b3a1f,.1,.14);liq(g,0x3a1f0d,.085,.24);return g;}},
{id:'taza_te',nom:'Taza de té',b:function(c){var g=G();cuerpo(g,.14,.1,.16,0xdfe8d8);asa(g,0xdfe8d8,.14,.08);liq(g,0xb5762e,.125,.13);return g;}},
{id:'taza_chocolate',nom:'Taza de chocolate con malvaviscos',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0x7a4a21);asa(g,0x7a4a21,.13,.12);liq(g,0x3b1f0e,.115,.21);box(g,.04,.04,.04,0xffffff,-.04,.23,0,0,0,.3);box(g,.04,.04,.04,0xffffff,.04,.23,.02,0,0,-.2);return g;}},
{id:'taza_sopa',nom:'Tazón de sopa',b:function(c){var g=G();cuerpo(g,.16,.12,.16,0xffd166);liq(g,0xe2725b,.14,.13);cuch(g,0xcccccc);return g;}},
{id:'taza_cuadrada',nom:'Taza cuadrada',b:function(c){var g=G();box(g,.24,.24,.24,0xffffff,0,.12,0);asaC(g,0xffffff,.12,.12);box(g,.2,.015,.2,0x2a1608,0,.21,0);return g;}},
{id:'taza_redonda',nom:'Taza redonda',b:function(c){var g=G();var s=sph(g,.15,0xffffff,0,.13,0,12,10);s.scale.set(1,.75,1);asa(g,0xffffff,.15,.13);liq(g,0x2a1608,.11,.2);return g;}},
{id:'taza_conica',nom:'Taza cónica',b:function(c){var g=G();cuerpo(g,.15,.07,.24,0xffffff);asa(g,0xffffff,.14,.12);liq(g,0x2a1608,.13,.21);return g;}},
{id:'taza_alta',nom:'Taza alta',b:function(c){var g=G();cuerpo(g,.1,.09,.34,0xffffff);asa(g,0xffffff,.1,.17);liq(g,0x2a1608,.085,.3);return g;}},
{id:'taza_baja',nom:'Taza baja',b:function(c){var g=G();cuerpo(g,.15,.12,.12,0xffffff);asa(g,0xffffff,.15,.06);liq(g,0x2a1608,.13,.09);return g;}},
{id:'taza_ancha',nom:'Taza ancha',b:function(c){var g=G();cuerpo(g,.17,.14,.18,0xffffff);asa(g,0xffffff,.17,.09);liq(g,0x2a1608,.15,.15);return g;}},
{id:'taza_estrecha',nom:'Taza estrecha',b:function(c){var g=G();cuerpo(g,.08,.07,.3,0xffffff);asa(g,0xffffff,.08,.15);liq(g,0x2a1608,.065,.26);return g;}},
{id:'taza_con_pie',nom:'Taza con pie',b:function(c){var g=G();cyl(g,.09,.11,.03,12,0xffffff,0,.015,0);cyl(g,.12,.1,.22,14,0xffffff,0,.14,0);asa(g,0xffffff,.12,.14);liq(g,0x2a1608,.105,.22);return g;}},
{id:'taza_con_tapa',nom:'Taza con tapa',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffffff);asa(g,0xffffff,.13,.12);tapa(g,0xffffff,.135,.25);return g;}},
{id:'taza_con_tapa_pajita',nom:'Taza con tapa y popote',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffffff);asa(g,0xffffff,.13,.12);tapa(g,0xffffff,.135,.25);cyl(g,.012,.012,.2,6,0xff70a6,.05,.32,0,0,0,.2);return g;}},
{id:'taza_viajera',nom:'Taza viajera',b:function(c){var g=G();cuerpo(g,.11,.09,.3,0x3a86ff);tapa(g,0x222222,.115,.31);manga(g,0x222222,.11,.16);return g;}},
{id:'taza_sin_asa',nom:'Taza sin asa',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffffff);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_asa_grande',nom:'Taza de asa grande',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffffff);asa(g,0xffffff,.14,.12,.1);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_asa_doble',nom:'Taza de doble asa',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffffff);asa(g,0xffffff,.13,.12);asa(g,0xffffff,-.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_asa_cuadrada',nom:'Taza de asa cuadrada',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffffff);asaC(g,0xffffff,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_orejas_gato',nom:'Taza orejas de gato',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0x333333);orejas(g,0x333333,'gato');asa(g,0x333333,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_oso',nom:'Taza oso',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xc58b5a);orejas(g,0xc58b5a,'oso');ojos(g,0,0,.17);sph(g,.03,0x8b5a2b,0,.12,.125,8,6);asa(g,0xc58b5a,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_gato',nom:'Taza gato',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffb6c1);orejas(g,0xffb6c1,'gato');ojos(g,0,0,.17);sph(g,.02,0xff70a6,0,.12,.13,6,5);asa(g,0xffb6c1,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_conejo',nom:'Taza conejo',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffffff);orejas(g,0xffffff,'conejo');ojos(g,0,0,.17);asa(g,0xffffff,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_cerdo',nom:'Taza cerdito',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffc0cb);sph(g,.03,0xff9ebb,0,.12,.13,8,6);sph(g,.008,0x111111,-.012,.125,.155,6,5);sph(g,.008,0x111111,.012,.125,.155,6,5);ojos(g,0,0,.17);asa(g,0xffc0cb,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_panda',nom:'Taza panda',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffffff);orejas(g,0x111111,'oso');sph(g,.03,0x111111,-.05,.17,.115,8,6);sph(g,.03,0x111111,.05,.17,.115,8,6);ojos(g,0,0,.17);asa(g,0xffffff,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_rana',nom:'Taza rana',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0x7bc47f);orejas(g,0x7bc47f,'rana');asa(g,0x7bc47f,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_monstruo',nom:'Taza monstruo',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0x06d6a0);ojos(g,0,0,.18);con(g,.02,.05,0xffffff,-.05,.1,.125,Math.PI);con(g,.02,.05,0xffffff,.05,.1,.125,Math.PI);asa(g,0x06d6a0,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_calavera',nom:'Taza calavera',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffffff);sph(g,.03,0x111111,-.05,.17,.115,8,6);sph(g,.03,0x111111,.05,.17,.115,8,6);con(g,.015,.03,0x111111,0,.12,.13,Math.PI);asa(g,0xffffff,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_corazon',nom:'Taza corazón',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xff70a6);var h=sph(g,.05,0xcc2222,0,.16,.1,8,6);h.scale.set(1,.9,.5);con(g,.05,.06,0xcc2222,0,.12,.1,Math.PI);asa(g,0xff70a6,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_estrella',nom:'Taza estrella',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0x3a86ff);mesh(g,new T.IcosahedronGeometry(.05,0),0xffd700,0,.3,0);asa(g,0x3a86ff,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_flores',nom:'Taza con flores',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffffff);[0xff70a6,0xffd166,0x3c9a4c].forEach(function(col,i){var a=i*2.1;sph(g,.025,col,Math.sin(a)*.115,.12,Math.cos(a)*.115,6,5);});asa(g,0xffffff,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_rayas',nom:'Taza a rayas',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffffff);cyl(g,.132,.125,.04,14,0xcc2222,0,.08,0);cyl(g,.132,.125,.04,14,0x3a86ff,0,.16,0);asa(g,0xffffff,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_lunares',nom:'Taza de lunares',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0x3a86ff);[0xffffff,0xffd166,0xff70a6,0xffffff].forEach(function(col,i){var a=i*1.7;sph(g,.02,col,Math.sin(a)*.12,.07+i*.05,Math.cos(a)*.12,6,5);});asa(g,0x3a86ff,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_degradado',nom:'Taza degradado',b:function(c){var g=G();cyl(g,.13,.12,.12,14,0x3a86ff,0,.06,0);cyl(g,.13,.11,.12,14,0xff70a6,0,.18,0);asa(g,0xff70a6,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_transparente',nom:'Taza de vidrio',b:function(c){var g=G();cyl(g,.13,.11,.24,14,vid(0xcfe8ff),0,.12,0);asa(g,vid(0xcfe8ff),.13,.12);liq(g,0xb5762e,.115,.21);return g;}},
{id:'taza_metalica',nom:'Taza metálica',b:function(c){var g=G();cuerpo(g,.13,.11,.24,met(0xcccccc));asa(g,met(0xcccccc),.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_dorada',nom:'Taza dorada',b:function(c){var g=G();cuerpo(g,.13,.11,.24,met(0xffd700));asa(g,met(0xffd700),.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_negra',nom:'Taza negra',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0x222222);asa(g,0x222222,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_roja',nom:'Taza roja',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xcc2222);asa(g,0xcc2222,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_azul',nom:'Taza azul',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0x3a86ff);asa(g,0x3a86ff,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_verde',nom:'Taza verde',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0x3c9a4c);asa(g,0x3c9a4c,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_amarilla',nom:'Taza amarilla',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffd166);asa(g,0xffd166,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_rosa',nom:'Taza rosa',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xff70a6);asa(g,0xff70a6,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_morada',nom:'Taza morada',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0x8338ec);asa(g,0x8338ec,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_con_cuchara',nom:'Taza con cuchara',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffffff);asa(g,0xffffff,.13,.12);liq(g,0x2a1608,.115,.21);cuch(g,0xcccccc);return g;}},
{id:'taza_con_platillo',nom:'Taza con platillo',b:function(c){var g=G();plat(g,0xffffff);cyl(g,.13,.11,.24,14,0xffffff,0,.145,0);asa(g,0xffffff,.13,.145);liq(g,0x2a1608,.115,.235);return g;}},
{id:'taza_esmaltada',nom:'Taza esmaltada',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffffff);cyl(g,.132,.132,.03,14,0x3a86ff,0,.225,0);asa(g,0x3a86ff,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_magica',nom:'Taza mágica',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0x8338ec);mesh(g,new T.IcosahedronGeometry(.04,0),0xffd700,-.06,.28,0);mesh(g,new T.IcosahedronGeometry(.03,0),0xffd700,.06,.3,0);asa(g,0x8338ec,.13,.12);liq(g,0x2a1608,.115,.21);vap(g,0,.3);return g;}},
{id:'taza_gigante',nom:'Taza gigante',b:function(c){var g=G();cuerpo(g,.19,.16,.34,0xffffff);asa(g,0xffffff,.19,.17,.1);liq(g,0x2a1608,.17,.3);return g;}},
{id:'taza_mini',nom:'Taza mini',b:function(c){var g=G();cuerpo(g,.08,.07,.14,0xffffff);asa(g,0xffffff,.08,.07,.045);liq(g,0x2a1608,.065,.12);return g;}},
{id:'taza_termica',nom:'Taza térmica de doble pared',b:function(c){var g=G();cuerpo(g,.14,.12,.26,met(0x999999));cyl(g,.12,.1,.24,14,0xffffff,0,.13,0);asa(g,met(0x999999),.14,.13);liq(g,0x2a1608,.105,.22);return g;}},
{id:'taza_con_manga',nom:'Taza con manga de cartón',b:function(c){var g=G();cuerpo(g,.13,.11,.24,0xffffff);manga(g,0xd9825b,.12,.12);asa(g,0xffffff,.13,.12);liq(g,0x2a1608,.115,.21);return g;}},
{id:'taza_frasco',nom:'Taza frasco',b:function(c){var g=G();cuerpo(g,.12,.12,.22,0xffffff);cyl(g,.07,.09,.06,12,0xffffff,0,.25,0);tapa(g,0xffffff,.075,.28);asa(g,0xffffff,.12,.11);liq(g,0x2a1608,.105,.19);return g;}},
{id:'taza_tetera_mini',nom:'Mini tetera',b:function(c){var g=G();var s=sph(g,.13,0xffffff,0,.12,0,12,10);s.scale.set(1,.8,1);con(g,.04,.12,0xffffff,-.15,.14,0,0,0,1.1);asa(g,0xffffff,.14,.12);liq(g,0xb5762e,.1,.2);return g;}},
{id:'taza_con_hielo',nom:'Taza con hielo',b:function(c){var g=G();cyl(g,.13,.11,.24,14,vid(0xcfe8ff),0,.12,0);asa(g,vid(0xcfe8ff),.13,.12);liq(g,0xd9b380,.115,.21);box(g,.05,.05,.05,vid(0xffffff),-.04,.23,0,0,0,.4);box(g,.05,.05,.05,vid(0xffffff),.05,.23,-.02,0,0,-.3);return g;}}
];
var out=[];
L.forEach(function(o){out.push({id:o.id,nom:o.nom,cat:'taza',ancla:'escritorio',build:o.b});});
window.CATALOGO_TAZAS=out;
})();
