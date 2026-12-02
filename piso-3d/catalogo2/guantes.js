// Catálogo de GUANTES — 54 pares para personalizar asesores (piso 3D, Three.js procedural).
// Estilo de catalogo/ropa.js y catalogo/accesorios.js: low-poly, flatShading, paleta c.ropa/c.ropa2.
// Ancla 'persona': las manos en reposo están en (±.5, .26, 0) del grupo persona
// (brazo pivote en y=1.02, mano esfera r=.15 a y=-.76 del pivote). Igual que el
// 'reloj' existente, el guante queda en la posición de reposo de la mano.
(function(){
var T=THREE;
function M(c){return new T.MeshStandardMaterial({color:c,roughness:.8,flatShading:true});}
function Mt(c){return new T.MeshStandardMaterial({color:c,roughness:.3,metalness:.75,flatShading:true});}
function Me(c){return new T.MeshStandardMaterial({color:c,roughness:.4,emissive:c,emissiveIntensity:.6,flatShading:true});}
function G(){return new T.Group();}
function mesh(g,geo,c,x,y,z,rx,ry,rz){var m=new T.Mesh(geo,c.isMaterial?c:M(c));m.position.set(x||0,y||0,z||0);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;}
function box(g,w,h,d,c,x,y,z,rx,ry,rz){return mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);}
function cyl(g,rt,rb,h,s,c,x,y,z,rx,ry,rz){return mesh(g,new T.CylinderGeometry(rt,rb,h,s),c,x,y,z,rx,ry,rz);}
function tor(g,r,t,c,x,y,z,rx,ry,rz,arc,seg){return mesh(g,new T.TorusGeometry(r,t,6,seg||16,arc||Math.PI*2),c,x,y,z,rx,ry,rz);}
function sph(g,r,c,x,y,z,ws,hs){return mesh(g,new T.SphereGeometry(r,ws||8,hs||6),c,x,y,z);}
var MX=.5, MY=.26; // centro de la mano en reposo (espacio persona)
// helpers por mano: s=-1 izquierda, s=+1 derecha; x=s*.5
function lados(fn){[-1,1].forEach(function(s){fn(s,s*MX);});}
function palma(g,m,s,x,r){sph(g,r||.17,m,x,MY,0,10,8);}
function puno(g,m,s,x,h){cyl(g,.15,.165,h||.22,10,m,x,.38,0);}
function dedos(g,m,s,x,n){n=n||4;for(var i=0;i<n;i++){cyl(g,.033,.03,.14,6,m,x+(i-(n-1)/2)*.075,.15,0);}}
function pulgar(g,m,s,x){sph(g,.062,m,x-s*.14,.31,-.05,6,5);}
function garra(g,m,s,x){for(var i=0;i<4;i++){var c=mesh(g,new T.ConeGeometry(.035,.18,6),m,x+(i-1.5)*.07,.1,0);c.rotation.x=Math.PI;}}
function aroPuno(g,m,s,x,y){tor(g,.16,.03,m,x,y||.47,0,Math.PI/2);}
var L=[];
function Gu(id,nom,fn){L.push({id:id,nom:nom,cat:'guante',ancla:'persona',build:function(c){var g=G();fn(g,c);return g;}});}
Gu('guante_cuero','Guantes de cuero',function(g,c){var m=M(0x6b4226);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);puno(g,m,s,x,.3);});});
Gu('guante_lana','Guantes de lana',function(g,c){var m=M(c.ropa);lados(function(s,x){var p=sph(g,.17,m,x,MY,0,10,8);p.scale.set(1,1.15,.85);puno(g,m,s,x,.24);aroPuno(g,M(c.ropa2),s,x,.44);aroPuno(g,M(c.ropa2),s,x,.5);});});
Gu('guante_sin_dedos','Guantes sin dedos',function(g,c){var m=M(c.ropa);lados(function(s,x){cyl(g,.16,.16,.12,10,m,x,MY,0);for(var i=0;i<3;i++){cyl(g,.032,.03,.06,6,m,x+(i-1)*.07,.2,0);}pulgar(g,m,s,x);puno(g,m,s,x,.18);});});
Gu('guante_boxeo','Guantes de boxeo',function(g,c){var m=M(0xc1272d);lados(function(s,x){sph(g,.24,m,x,.22,0,10,8);puno(g,M(0xffffff),s,x,.2);aroPuno(g,m,s,x,.45);});});
Gu('guante_portero','Guantes de portero',function(g,c){var m=M(c.ropa);lados(function(s,x){var p=sph(g,.17,m,x,MY,0,10,8);p.scale.set(1,.85,1.25);box(g,.24,.2,.04,M(0xffffff),x,.26,-.16);dedos(g,m,s,x);pulgar(g,m,s,x);puno(g,m,s,x,.26);});});
Gu('guante_elegante','Guantes elegantes',function(g,c){var m=M(0x1a1a1a);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);puno(g,m,s,x,.36);aroPuno(g,Mt(0xd4af37),s,x,.52);});});
Gu('guante_trabajo','Guantes de trabajo',function(g,c){var m=M(0xd9a521);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x,4);box(g,.2,.14,.05,M(0x8a5a12),x,.28,-.14);pulgar(g,m,s,x);puno(g,m,s,x,.2);});});
Gu('guante_invierno','Guantes de invierno',function(g,c){var m=M(c.ropa);lados(function(s,x){var p=sph(g,.18,m,x,MY,0,10,8);p.scale.set(1,1.2,.9);puno(g,M(0xffffff),s,x,.24);tor(g,.17,.05,M(0xffffff),x,.48,0,Math.PI/2);});});
Gu('guante_ciclista','Guantes de ciclista',function(g,c){var m=M(c.ropa2);lados(function(s,x){cyl(g,.16,.16,.12,10,m,x,MY,0);box(g,.18,.1,.05,M(0x333333),x,.26,-.15);pulgar(g,m,s,x);puno(g,m,s,x,.16);});});
Gu('guante_beisbol','Guantes de béisbol',function(g,c){var m=M(0xf4f4f0);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);puno(g,m,s,x,.2);box(g,.2,.06,.03,M(c.ropa),x,.44,-.15);});});
Gu('guante_arquero','Guantes de arquero',function(g,c){var m=M(0x7a4a21);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x,3);pulgar(g,m,s,x);box(g,.1,.3,.06,m,x,.42,-.12);puno(g,m,s,x,.2);});});
Gu('guante_medico','Guantes médicos',function(g,c){var m=M(0x7fb8e8);lados(function(s,x){sph(g,.155,m,x,MY,0,10,8);dedos(g,m,s,x);pulgar(g,m,s,x);puno(g,m,s,x,.16);});});
Gu('guante_cocina','Guantes de cocina',function(g,c){var m=M(0xc1272d);lados(function(s,x){var p=sph(g,.18,m,x,MY,0,10,8);p.scale.set(1,1.25,.8);puno(g,M(0xffffff),s,x,.26);aroPuno(g,M(c.ropa2),s,x,.46);});});
Gu('guante_jardin','Guantes de jardín',function(g,c){var m=M(0x3a7d44);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);puno(g,M(0x6b4226),s,x,.2);});});
Gu('guante_esqui','Guantes de esquí',function(g,c){var m=M(c.ropa);lados(function(s,x){var p=sph(g,.19,m,x,MY,0,10,8);p.scale.set(1,1.15,.95);puno(g,M(c.ropa2),s,x,.32);aroPuno(g,M(0xffffff),s,x,.5);});});
Gu('guante_moto','Guantes de moto',function(g,c){var m=M(0x1a1a1a);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);for(var i=0;i<4;i++){box(g,.05,.05,.04,Mt(0x888888),x+(i-1.5)*.07,.33,-.15);}puno(g,m,s,x,.24);});});
Gu('guante_piel','Guantes de piel',function(g,c){var m=M(0x8a5a2b);lados(function(s,x){var p=sph(g,.18,m,x,MY,0,10,8);p.scale.set(1,1.15,.9);tor(g,.17,.05,M(0xd9b380),x,.48,0,Math.PI/2);puno(g,m,s,x,.2);});});
Gu('guante_seda','Guantes de seda',function(g,c){var m=M(0xfaf6ee);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);puno(g,m,s,x,.38);sph(g,.03,Mt(0xd4af37),x,.52,-.15,6,5);});});
Gu('guante_encaje','Guantes de encaje',function(g,c){var m=M(0xffffff);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);aroPuno(g,M(0xffffff),s,x,.4);aroPuno(g,M(0xffffff),s,x,.46);aroPuno(g,M(0xffffff),s,x,.52);});});
Gu('guante_oro','Guantes dorados',function(g,c){var m=Mt(0xffc83d);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);puno(g,m,s,x,.26);});});
Gu('guante_plata','Guantes plateados',function(g,c){var m=Mt(0xc0c0c0);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);puno(g,m,s,x,.26);});});
Gu('guante_neon','Guantes neón',function(g,c){var m=Me(0x39ff14);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);puno(g,Me(0x39ff14),s,x,.2);});});
Gu('guante_gamer','Guantes gamer',function(g,c){var m=M(0x111111);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);[0xff006e,0x3a86ff,0x06d6a0].forEach(function(col,i){box(g,.05,.03,.02,Me(col),x+(i-1)*.06,.34,-.16);});puno(g,m,s,x,.2);});});
Gu('guante_robot','Guantes robot',function(g,c){var m=Mt(0x9aa0a6);lados(function(s,x){box(g,.3,.24,.2,m,x,MY,0);for(var i=0;i<4;i++){box(g,.06,.14,.06,m,x+(i-1.5)*.07,.12,0);}box(g,.08,.1,.08,m,x-s*.14,.3,-.02);box(g,.24,.2,.22,Mt(0x555a60),x,.42,0);});});
Gu('guante_garra','Guantes con garras',function(g,c){var m=M(0x1a1a1a);lados(function(s,x){palma(g,m,s,x);garra(g,Mt(0xd8d8d8),s,x);pulgar(g,m,s,x);puno(g,m,s,x,.24);});});
Gu('guante_ninja','Guantes ninja',function(g,c){var m=M(0x222222);lados(function(s,x){cyl(g,.16,.16,.12,10,m,x,MY,0);for(var i=0;i<3;i++){cyl(g,.032,.03,.06,6,m,x+(i-1)*.07,.2,0);}pulgar(g,m,s,x);aroPuno(g,M(0x8a1a1a),s,x,.4);puno(g,m,s,x,.2);});});
Gu('guante_gancho','Mano de gancho',function(g,c){var m=Mt(0xb0b0b0);lados(function(s,x){cyl(g,.13,.15,.2,10,m,x,.34,0);var h=tor(g,.12,.035,m,x,.16,0,0,0,0,Math.PI*1.3);h.rotation.z=Math.PI/2;});});
Gu('guante_mago','Guantes de mago',function(g,c){var m=M(0x5b2a86);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);sph(g,.035,Me(0xffd700),x,.36,-.16,6,5);sph(g,.025,Me(0xffd700),x+.08,.3,-.16,6,5);puno(g,m,s,x,.3);});});
Gu('guante_superheroe','Guantes de superhéroe',function(g,c){var m=M(0xd62828);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);puno(g,M(0x1d3557),s,x,.26);});});
Gu('guante_caballero','Guanteletes de caballero',function(g,c){var m=Mt(0xb8bec6);lados(function(s,x){box(g,.28,.22,.2,m,x,MY,0);for(var i=0;i<4;i++){box(g,.06,.13,.06,m,x+(i-1.5)*.07,.13,0);}box(g,.08,.1,.08,m,x-s*.14,.3,-.02);cyl(g,.16,.18,.45,10,m,x,.55,0);});});
Gu('guante_bombero','Guantes de bombero',function(g,c){var m=M(0xd9a521);lados(function(s,x){var p=sph(g,.18,m,x,MY,0,10,8);p.scale.set(1,1.1,.9);dedos(g,m,s,x);pulgar(g,m,s,x);box(g,.22,.05,.03,M(0x1a1a1a),x,.44,-.15);puno(g,m,s,x,.3);});});
Gu('guante_vaquero','Guantes vaqueros',function(g,c){var m=M(0x8a5a2b);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);for(var i=0;i<4;i++){var f=mesh(g,new T.ConeGeometry(.02,.12,5),M(0xd9b380),x+(i-1.5)*.07,.44,0);f.rotation.x=Math.PI;}puno(g,m,s,x,.24);});});
Gu('guante_pesca','Guantes de pesca',function(g,c){var m=M(0x2e6b34);lados(function(s,x){cyl(g,.16,.16,.12,10,m,x,MY,0);box(g,.18,.1,.05,M(0x555555),x,.26,-.15);pulgar(g,m,s,x);puno(g,m,s,x,.16);});});
Gu('guante_golf','Guantes de golf',function(g,c){var m=M(0xfafafa);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);puno(g,m,s,x,.18);box(g,.2,.06,.03,M(c.ropa),x,.42,-.15);});});
Gu('guante_tenis','Guantes de tenis',function(g,c){var m=M(0xffffff);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);tor(g,.165,.045,M(c.ropa),x,.44,0,Math.PI/2);puno(g,m,s,x,.18);});});
Gu('guante_futbol','Guantes de fútbol',function(g,c){var m=M(c.ropa);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);box(g,.24,.2,.03,M(0xeeeeee),x,.26,-.16);puno(g,m,s,x,.24);});});
Gu('guante_hockey','Guantes de hockey',function(g,c){var m=M(0x222222);lados(function(s,x){var p=sph(g,.2,m,x,MY,0,10,8);p.scale.set(1,1.1,.95);puno(g,M(c.ropa),s,x,.3);});});
Gu('guante_pintor','Guantes de pintor',function(g,c){var m=M(0xf4f4f0);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);[0xff006e,0x3a86ff,0xffd700].forEach(function(col,i){sph(g,.025,M(col),x+(i-1)*.07,.36,-.15,6,5);});puno(g,m,s,x,.2);});});
Gu('guante_musico','Guantes de músico',function(g,c){var m=M(0x1a1a1a);lados(function(s,x){cyl(g,.16,.16,.12,10,m,x,MY,0);for(var i=0;i<3;i++){cyl(g,.032,.03,.06,6,m,x+(i-1)*.07,.2,0);}pulgar(g,m,s,x);var pk=mesh(g,new T.ConeGeometry(.05,.09,3),M(c.ropa2),x,.2,-.16);pk.rotation.x=Math.PI/2;pk.rotation.z=Math.PI;puno(g,m,s,x,.16);});});
Gu('guante_chef','Guantes de chef',function(g,c){var m=M(0xffffff);lados(function(s,x){var p=sph(g,.18,m,x,MY,0,10,8);p.scale.set(1,1.2,.85);aroPuno(g,M(0x222222),s,x,.44);aroPuno(g,M(0xffffff),s,x,.5);puno(g,m,s,x,.24);});});
Gu('guante_enfermera','Guantes de enfermera',function(g,c){var m=M(0xf8a5c2);lados(function(s,x){sph(g,.155,m,x,MY,0,10,8);dedos(g,m,s,x);pulgar(g,m,s,x);puno(g,m,s,x,.16);});});
Gu('guante_polar','Guantes polares',function(g,c){var m=M(0xf4f4f4);lados(function(s,x){var p=sph(g,.19,m,x,MY,0,10,8);p.scale.set(1,1.2,.95);tor(g,.17,.05,M(0xffffff),x,.48,0,Math.PI/2);puno(g,m,s,x,.2);});});
Gu('guante_camo','Guantes camuflaje',function(g,c){var m=M(0x4a6b2a);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);box(g,.1,.08,.03,M(0x6b4a21),x+.05,.32,-.15);box(g,.08,.06,.03,M(0x2e4a1a),x-.06,.26,-.15);puno(g,m,s,x,.22);});});
Gu('guante_rayas','Guantes a rayas',function(g,c){var m=M(c.ropa);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);aroPuno(g,M(c.ropa2),s,x,.4);aroPuno(g,M(c.ropa2),s,x,.5);puno(g,m,s,x,.2);});});
Gu('guante_lunares','Guantes de lunares',function(g,c){var m=M(c.ropa);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);[[-.06,.34],[.05,.3],[0,.38]].forEach(function(p){sph(g,.028,M(c.ropa2),x+p[0],p[1],-.15,6,5);});puno(g,m,s,x,.2);});});
Gu('guante_corazon','Guantes con corazón',function(g,c){var m=M(0xd62828);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);sph(g,.05,M(0xff4d6d),x-.03,.34,-.16,6,5);sph(g,.05,M(0xff4d6d),x+.03,.34,-.16,6,5);var h=mesh(g,new T.ConeGeometry(.07,.09,4),M(0xff4d6d),x,.28,-.16);h.rotation.x=Math.PI;h.rotation.y=Math.PI/4;puno(g,m,s,x,.2);});});
Gu('guante_estrella','Guantes con estrella',function(g,c){var m=M(c.ropa);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);mesh(g,new T.OctahedronGeometry(.06),Me(0xffd700),x,.35,-.16);puno(g,m,s,x,.2);});});
Gu('guante_lluvia','Guantes de lluvia',function(g,c){var m=M(0xffd700);lados(function(s,x){var p=sph(g,.18,m,x,MY,0,10,8);p.scale.set(1,1.2,.85);puno(g,m,s,x,.26);});});
Gu('guante_vampiro','Guantes de vampiro',function(g,c){var m=M(0x1a1a1a);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);tor(g,.155,.03,M(0x8a1a1a),x,.46,0,Math.PI/2);puno(g,m,s,x,.3);});});
Gu('guante_espacial','Guantes espaciales',function(g,c){var m=M(0xf4f4f4);lados(function(s,x){var p=sph(g,.19,m,x,MY,0,10,8);p.scale.set(1,1.1,.95);puno(g,Mt(0xc0c0c0),s,x,.26);aroPuno(g,M(0x3a86ff),s,x,.48);});});
Gu('guante_dino','Guantes de dinosaurio',function(g,c){var m=M(0x3a7d44);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);for(var i=0;i<3;i++){var sp=mesh(g,new T.ConeGeometry(.04,.12,5),M(0x2e5b34),x+(i-1)*.08,.4,-.05);sp.rotation.x=-.5;}puno(g,m,s,x,.22);});});
Gu('guante_oso','Guantes de oso',function(g,c){var m=M(0x8a5a2b);lados(function(s,x){var p=sph(g,.18,m,x,MY,0,10,8);p.scale.set(1,1.05,.95);for(var i=0;i<3;i++){sph(g,.035,M(0x3a2414),x+(i-1)*.07,.16,-.14,6,5);}puno(g,m,s,x,.2);});});
Gu('guante_gato','Guantes de gato',function(g,c){var m=M(0x9a9a9a);lados(function(s,x){palma(g,m,s,x);garra(g,M(0xf8a5c2),s,x);sph(g,.04,M(0xf8a5c2),x,.2,-.15,6,5);puno(g,m,s,x,.2);});});
Gu('guante_tigre','Guantes de tigre',function(g,c){var m=M(0xe67e22);lados(function(s,x){palma(g,m,s,x);dedos(g,m,s,x);pulgar(g,m,s,x);aroPuno(g,M(0x1a1a1a),s,x,.4);aroPuno(g,M(0x1a1a1a),s,x,.5);puno(g,m,s,x,.2);});});
window.CATALOGO_GUANTES=L;
})();
