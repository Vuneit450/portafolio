(function(){
var T=THREE;
function M(col,o){var m=new T.MeshStandardMaterial({color:col,roughness:.8,flatShading:true});if(o)for(var k in o)m[k]=o[k];return m;}
function mesh(g,m,x,y,z){var o=new T.Mesh(g,m);o.position.set(x||0,y||0,z||0);return o;}
function G(){return new T.Group();}
function hex(c){return '#'+('000000'+c.toString(16)).slice(-6);}
function tex(w,h,draw){var cv=document.createElement('canvas');cv.width=w;cv.height=h;var x=cv.getContext('2d');draw(x,w,h);var t=new T.CanvasTexture(cv);t.magFilter=T.NearestFilter;return t;}
var L=[];
var ORO=0xd4af37, PLATA=0xcccccc, NEGRO=0x1a1a1a, CAFE=0x6b4226, CUERO=0x7a4a21;
// banda: cilindro abierto alrededor de la cintura (radio .6, centro y .16)
function banda(g,mat,y,h,r){var m=mesh(new T.CylinderGeometry(r||.6,r||.6,h||.1,16,1,true),mat,0,y,0);m.material.side=T.DoubleSide;g.add(m);return m;}
// marco rectangular de hebilla al frente (-z)
function marco(g,mat,w,h,t,y,z){var d=.03;z=z||-.62;y=y==null?.16:y;
  g.add(mesh(new T.BoxGeometry(w,t,d),mat,0,y+h/2,z));g.add(mesh(new T.BoxGeometry(w,t,d),mat,0,y-h/2,z));
  g.add(mesh(new T.BoxGeometry(t,h,d),mat,-w/2,y,z));g.add(mesh(new T.BoxGeometry(t,h,d),mat,w/2,y,z));}
// tachuelas alrededor de la banda (geo reutilizable)
function tachas(g,mat,n,y,r,geo){for(var i=0;i<n;i++){var a=i/n*Math.PI*2;g.add(mesh(geo,mat,Math.cos(a)*r,y,Math.sin(a)*r));}}
// cono apuntando hacia afuera (púas)
function punta(g,mat,x,y,z,dx,dz){var m=mesh(new T.ConeGeometry(.035,.12,6),mat,x,y,z);g.add(m);var d=new T.Vector3(dx,0,dz).normalize();m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d);return m;}
// estrella extruida (placa)
function estrella(g,mat,x,y,z,s){var sh=new T.Shape();for(var i=0;i<10;i++){var a=i/10*Math.PI*2-Math.PI/2,r=i%2?.06*s:.15*s;var px=Math.cos(a)*r,py=Math.sin(a)*r;if(i)sh.lineTo(px,py);else sh.moveTo(px,py);}sh.closePath();var mm=M(mat,{side:T.DoubleSide});var m=mesh(new T.ExtrudeGeometry(sh,{depth:.03,bevelEnabled:false}),mm,x,y,z);g.add(m);return m;}
// corazón (dos esferas + cono invertido)
function corazon(g,mat,x,y,z,s){s=s||1;g.add(mesh(new T.SphereGeometry(.07*s,8,6),mat,x-.05*s,y+.02,z));g.add(mesh(new T.SphereGeometry(.07*s,8,6),mat,x+.05*s,y+.02,z));var c=mesh(new T.ConeGeometry(.1*s,.16*s,4),mat,x,y-.08*s,z);g.add(c);c.rotation.x=Math.PI;c.rotation.y=Math.PI/4;}
// calavera (esfera + ojos + mandíbula)
function calavera(g,mat,x,y,z,s){s=s||1;g.add(mesh(new T.SphereGeometry(.09*s,10,8),mat,x,y,z));g.add(mesh(new T.BoxGeometry(.07*s,.06*s,.04),mat,x,y-.09*s,z-.02));g.add(mesh(new T.BoxGeometry(.025,.03,.02),M(NEGRO),x-.035*s,y+.01,z-.085));g.add(mesh(new T.BoxGeometry(.025,.03,.02),M(NEGRO),x+.035*s,y+.01,z-.085));}
// eslabones de cadena alrededor de la cintura
function cadena(g,mat,y,r,n){for(var i=0;i<n;i++){var a=i/n*Math.PI*2;var m=mesh(new T.TorusGeometry(.055,.018,6,10),mat,Math.cos(a)*r,y,Math.sin(a)*r);g.add(m);m.rotation.x=Math.PI/2;m.rotation.y=-a;}}
// placas metálicas alrededor
function placas(g,mat,n,y,r,w,h){for(var i=0;i<n;i++){var a=i/n*Math.PI*2;var m=mesh(new T.BoxGeometry(w,h,.03),mat,Math.cos(a)*r,y,Math.sin(a)*r);g.add(m);m.rotation.y=-a;}}
function C(id,nom,fn){L.push({id:id,nom:nom,cat:'cinturon',ancla:'persona',build:function(c){var g=G();fn(g,c,M(c.ropa),M(c.ropa2));return g;}});}

C('cinturon_cuero','Cinturón de cuero',function(g,c,a,b){banda(g,M(CUERO),.16,.1);marco(g,M(PLATA),.16,.14,.03);});
C('cinturon_cuero_hebilla_grande','Hebilla grande',function(g,c,a,b){banda(g,M(CUERO),.16,.12);marco(g,M(ORO),.26,.22,.045);});
C('cinturon_cuero_hebilla_redonda','Hebilla redonda',function(g,c,a,b){banda(g,M(CUERO),.16,.1);var t=mesh(new T.TorusGeometry(.09,.02,6,14),M(PLATA),0,.16,-.62);g.add(t);});
C('cinturon_cuero_hebilla_cuadrada','Hebilla cuadrada',function(g,c,a,b){banda(g,M(CUERO),.16,.1);marco(g,M(PLATA),.18,.18,.035);});
C('cinturon_cuero_hebilla_ovalada','Hebilla ovalada',function(g,c,a,b){banda(g,M(CUERO),.16,.1);var t=mesh(new T.TorusGeometry(.09,.02,6,14),M(PLATA),0,.16,-.62);g.add(t);t.scale.set(1.3,1,1);});
C('cinturon_cuero_hebilla_triangular','Hebilla triangular',function(g,c,a,b){banda(g,M(CUERO),.16,.1);var t=mesh(new T.ConeGeometry(.12,.1,3),M(PLATA),0,.16,-.62);g.add(t);t.rotation.x=Math.PI/2;t.scale.z=.3;});
C('cinturon_cuero_doble_hebilla','Doble hebilla',function(g,c,a,b){banda(g,M(CUERO),.16,.1);marco(g,M(PLATA),.24,.13,.03,.16,-.62);g.add(mesh(new T.BoxGeometry(.02,.13,.03),M(PLATA),0,.16,-.62));});
C('cinturon_cuero_sin_hebilla','Sin hebilla (nudo)',function(g,c,a,b){banda(g,M(CUERO),.16,.1);g.add(mesh(new T.SphereGeometry(.07,8,6),M(CUERO),0,.16,-.62));g.add(mesh(new T.SphereGeometry(.05,8,6),M(CUERO),.08,.13,-.62));});
C('cinturon_cuero_tachuelas','Con tachuelas',function(g,c,a,b){banda(g,M(CUERO),.16,.1);marco(g,M(PLATA),.16,.14,.03);tachas(g,M(PLATA),12,.16,.62,new T.OctahedronGeometry(.03));});
C('cinturon_cuero_remaches','Con remaches',function(g,c,a,b){banda(g,M(CUERO),.16,.1);marco(g,M(PLATA),.16,.14,.03);tachas(g,M(ORO),12,.16,.62,new T.SphereGeometry(.03,8,6));});
C('cinturon_cuero_puas','Con púas',function(g,c,a,b){banda(g,M(NEGRO),.16,.1);for(var i=0;i<10;i++){var an=i/10*Math.PI*2;punta(g,M(PLATA),Math.cos(an)*.62,.16,Math.sin(an)*.62,Math.cos(an),Math.sin(an));}});
C('cinturon_cuero_trenzado','Trenzado',function(g,c,a,b){banda(g,M(CUERO),.16,.09);for(var i=0;i<16;i++){var an=i/16*Math.PI*2;var m=mesh(new T.BoxGeometry(.07,.05,.02),M(0x8b5a2b),Math.cos(an)*.61,.16,Math.sin(an)*.61);g.add(m);m.rotation.y=-an;m.rotation.z=.5;}});
C('cinturon_cuero_placa_estrella','Placa de estrella',function(g,c,a,b){banda(g,M(CUERO),.16,.1);estrella(g,ORO,0,.16,-.62,1);});
C('cinturon_cuero_placa_corazon','Placa de corazón',function(g,c,a,b){banda(g,M(CUERO),.16,.1);corazon(g,M(0xe63946),0,.16,-.62,1.1);});
C('cinturon_cuero_placa_calavera','Placa de calavera',function(g,c,a,b){banda(g,M(NEGRO),.16,.1);calavera(g,M(0xf0ead8),0,.16,-.62,1.1);});
C('cinturon_cuero_western','Western',function(g,c,a,b){banda(g,M(CUERO),.16,.11);marco(g,M(ORO),.24,.2,.04);tachas(g,M(ORO),8,.16,.62,new T.CylinderGeometry(.04,.04,.02,10));});
C('cinturon_cuero_colgante_llave','Con llave colgante',function(g,c,a,b){banda(g,M(CUERO),.16,.1);marco(g,M(PLATA),.16,.14,.03);var t=mesh(new T.TorusGeometry(.04,.012,6,10),M(ORO),.2,.02,-.6);g.add(t);g.add(mesh(new T.BoxGeometry(.02,.12,.02),M(ORO),.2,-.06,-.6));g.add(mesh(new T.BoxGeometry(.05,.02,.02),M(ORO),.2,-.12,-.6));});
C('cinturon_cuero_funda','Con funda',function(g,c,a,b){banda(g,M(CUERO),.16,.1);marco(g,M(PLATA),.16,.14,.03);g.add(mesh(new T.BoxGeometry(.16,.22,.1),M(0x3a2414),.55,.08,-.15));g.add(mesh(new T.BoxGeometry(.16,.06,.11),M(CUERO),.55,.2,-.15));});
C('cinturon_cuero_bolsillito','Con bolsillito',function(g,c,a,b){banda(g,M(CUERO),.16,.1);g.add(mesh(new T.BoxGeometry(.14,.12,.06),M(0x3a2414),0,.1,-.64));g.add(mesh(new T.BoxGeometry(.14,.04,.07),M(CUERO),0,.17,-.64));});
C('cinturon_cuero_cascabel','Con cascabeles',function(g,c,a,b){banda(g,M(CUERO),.16,.1);tachas(g,M(ORO),8,.1,.62,new T.SphereGeometry(.035,8,6));});
C('cinturon_cuero_borlas','Con borlas',function(g,c,a,b){banda(g,M(CUERO),.16,.1);for(var i=-2;i<=2;i++){g.add(mesh(new T.CylinderGeometry(.015,.03,.16,6),b,i*.09,-.02,-.6));g.add(mesh(new T.SphereGeometry(.03,6,5),b,i*.09,.06,-.6));}});
C('cinturon_cuero_pespunte','Con pespunte',function(g,c,a,b){banda(g,M(CUERO),.16,.1);marco(g,M(PLATA),.16,.14,.03);for(var i=0;i<16;i++){var an=i/16*Math.PI*2;g.add(mesh(new T.BoxGeometry(.02,.015,.01),M(0xf0ead8),Math.cos(an)*.605,.2,Math.sin(an)*.605));}});
C('cinturon_cuero_perforado','Perforado',function(g,c,a,b){banda(g,M(CUERO),.16,.1);marco(g,M(PLATA),.16,.14,.03);tachas(g,M(NEGRO),10,.16,.605,new T.CylinderGeometry(.02,.02,.02,8));});
C('cinturon_cuero_doble_capa','Doble capa',function(g,c,a,b){banda(g,a,.12,.06);banda(g,b,.21,.06);marco(g,M(PLATA),.16,.15,.03,.16,-.62);});
C('cinturon_cuero_cocodrilo','Cocodrilo',function(g,c,a,b){banda(g,M(0x2e4d2a),.16,.11);for(var i=0;i<14;i++){var an=i/14*Math.PI*2;var s=mesh(new T.SphereGeometry(.05,6,4),M(0x3a6b35),Math.cos(an)*.6,.16,Math.sin(an)*.6);g.add(s);s.scale.set(1,.6,1);}});
C('cinturon_cuero_serpiente','Serpiente',function(g,c,a,b){banda(g,M(0x4a6741),.16,.1);for(var i=0;i<16;i++){var an=i/16*Math.PI*2;var m=mesh(new T.BoxGeometry(.08,.04,.02),M(0x2e4d2a),Math.cos(an)*.61,.16+(i%2?.03:-.03),Math.sin(an)*.61);g.add(m);m.rotation.y=-an;}});
C('cinturon_tela_rayas','De tela a rayas',function(g,c,a,b){var t=tex(64,16,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var i=0;i<w;i+=12)x.fillRect(i,0,5,h);});t.wrapS=T.RepeatWrapping;t.repeat.set(3,1);banda(g,M(0xffffff,{map:t}),.16,.1);marco(g,M(PLATA),.14,.13,.03);});
C('cinturon_tela_liso','De tela liso',function(g,c,a,b){banda(g,a,.16,.1);marco(g,b,.14,.13,.03);});
C('cinturon_tela_nudo','De tela con nudo',function(g,c,a,b){banda(g,a,.16,.1);g.add(mesh(new T.SphereGeometry(.07,8,6),a,0,.16,-.62));g.add(mesh(new T.SphereGeometry(.05,8,6),a,.07,.12,-.62));});
C('cinturon_tela_lazo','De tela con lazo',function(g,c,a,b){banda(g,a,.16,.1);[-1,1].forEach(function(s){var m=mesh(new T.ConeGeometry(.07,.18,4),b,s*.09,.16,-.62);g.add(m);m.rotation.z=s*Math.PI/2;m.rotation.y=Math.PI/4;});g.add(mesh(new T.SphereGeometry(.04,8,6),b,0,.16,-.62));});
C('cinturon_tela_cuerda','De cuerda',function(g,c,a,b){var t1=mesh(new T.TorusGeometry(.6,.025,6,20),M(0xc9a86a),0,.13,0);g.add(t1);t1.rotation.x=Math.PI/2;var t2=mesh(new T.TorusGeometry(.6,.025,6,20),M(0xb08d4f),0,.19,0);g.add(t2);t2.rotation.x=Math.PI/2;g.add(mesh(new T.SphereGeometry(.07,8,6),M(0xc9a86a),0,.16,-.62));});
C('cinturon_tela_elastico','Elástico',function(g,c,a,b){banda(g,a,.16,.08);var t1=mesh(new T.TorusGeometry(.6,.015,6,20),b,0,.11,0);g.add(t1);t1.rotation.x=Math.PI/2;var t2=mesh(new T.TorusGeometry(.6,.015,6,20),b,0,.21,0);g.add(t2);t2.rotation.x=Math.PI/2;});
C('cinturon_tela_cuadros','De tela a cuadros',function(g,c,a,b){var t=tex(32,16,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.globalAlpha=.6;x.fillStyle=hex(c.ropa2);for(var i=0;i<w;i+=8)x.fillRect(i,0,3,h);for(var j=0;j<h;j+=8)x.fillRect(0,j,w,3);});t.wrapS=T.RepeatWrapping;t.repeat.set(3,1);banda(g,M(0xffffff,{map:t}),.16,.1);marco(g,M(PLATA),.14,.13,.03);});
C('cinturon_tela_faja','Faja ancha',function(g,c,a,b){banda(g,a,.16,.3);g.add(mesh(new T.SphereGeometry(.08,8,6),b,.3,.16,-.6));g.add(mesh(new T.SphereGeometry(.06,8,6),b,.38,.12,-.58));});
C('cinturon_faja_lazo','Faja con lazo',function(g,c,a,b){banda(g,a,.16,.3);[-1,1].forEach(function(s){var m=mesh(new T.ConeGeometry(.09,.22,4),b,.35+s*.1,.2,-.55);g.add(m);m.rotation.z=s*Math.PI/2;m.rotation.y=Math.PI/4;});g.add(mesh(new T.SphereGeometry(.05,8,6),b,.35,.2,-.55));});
C('cinturon_cadena','De cadena',function(g,c,a,b){cadena(g,M(PLATA),.16,.6,14);});
C('cinturon_cadena_doble','De cadena doble',function(g,c,a,b){cadena(g,M(PLATA),.12,.6,14);cadena(g,M(ORO),.2,.6,14);});
C('cinturon_cadena_colgante','Cadena con colgante',function(g,c,a,b){cadena(g,M(PLATA),.16,.6,14);estrella(g,ORO,0,-.02,-.62,.8);});
C('cinturon_cadena_cintura','Cadena de cintura con dijes',function(g,c,a,b){cadena(g,M(ORO),.16,.6,14);for(var i=0;i<5;i++){var an=i/5*Math.PI*2;g.add(mesh(new T.SphereGeometry(.03,8,6),b,Math.cos(an)*.62,.08,Math.sin(an)*.62));}});
C('cinturon_metalico','Metálico de placas',function(g,c,a,b){placas(g,M(PLATA,{metalness:.5,roughness:.4}),10,.16,.6,.32,.09);});
C('cinturon_metalico_eslabones','Eslabones metálicos',function(g,c,a,b){placas(g,M(0x888888,{metalness:.6,roughness:.35}),12,.16,.6,.24,.08);marco(g,M(ORO),.16,.14,.03);});
C('cinturon_delgado','Delgado',function(g,c,a,b){banda(g,a,.16,.05);marco(g,M(PLATA),.1,.09,.02);});
C('cinturon_ancho','Ancho',function(g,c,a,b){banda(g,a,.16,.2);marco(g,b,.18,.16,.03);});
C('cinturon_ancho_faja','Faja con cordones',function(g,c,a,b){banda(g,a,.16,.34);for(var i=0;i<4;i++){var m=mesh(new T.BoxGeometry(.3,.02,.02),b,0,.02+i*.09,-.61);g.add(m);m.rotation.z=.4;var n=mesh(new T.BoxGeometry(.3,.02,.02),b,0,.02+i*.09,-.61);g.add(n);n.rotation.z=-.4;}});
C('cinturon_utilitario','Utilitario',function(g,c,a,b){banda(g,M(NEGRO),.16,.11);g.add(mesh(new T.BoxGeometry(.16,.14,.08),M(CUERO),-.45,.12,.35));g.add(mesh(new T.BoxGeometry(.16,.14,.08),M(CUERO),0,.12,.6));g.add(mesh(new T.BoxGeometry(.16,.14,.08),M(CUERO),.45,.12,.35));});
C('cinturon_utilitario_herramientas','Con herramientas',function(g,c,a,b){banda(g,M(NEGRO),.16,.11);g.add(mesh(new T.CylinderGeometry(.02,.02,.2,6),M(PLATA),-.45,.2,.3));g.add(mesh(new T.BoxGeometry(.05,.16,.03),M(ORO),.45,.2,.3));g.add(mesh(new T.BoxGeometry(.14,.1,.06),M(CUERO),0,.12,.6));});
C('cinturon_cartuchera','Cartuchera',function(g,c,a,b){banda(g,M(CUERO),.16,.1);for(var i=-3;i<=3;i++){g.add(mesh(new T.CylinderGeometry(.02,.02,.09,6),M(ORO),i*.07,.16,-.61));}});
C('cinturon_llavero','Con llavero',function(g,c,a,b){banda(g,M(CUERO),.16,.1);marco(g,M(PLATA),.16,.14,.03);var t=mesh(new T.TorusGeometry(.05,.012,6,12),M(ORO),.25,.05,-.6);g.add(t);g.add(mesh(new T.BoxGeometry(.02,.1,.015),M(PLATA),.25,-.03,-.6));g.add(mesh(new T.BoxGeometry(.04,.02,.015),M(PLATA),.25,-.08,-.6));});
C('cinturon_brillante','Brillante dorado',function(g,c,a,b){banda(g,M(ORO,{metalness:.7,roughness:.25}),.16,.1);marco(g,M(ORO,{metalness:.7,roughness:.25}),.2,.16,.04);});
C('cinturon_plateado','Plateado',function(g,c,a,b){banda(g,M(PLATA,{metalness:.7,roughness:.25}),.16,.1);marco(g,M(PLATA,{metalness:.7,roughness:.25}),.18,.15,.035);});
C('cinturon_arcoiris','Arcoíris',function(g,c,a,b){var cols=[0xe63946,0xf4842c,0xffd23c,0x2a9d3a,0x3a86ff,0x9b5de5];for(var i=0;i<12;i++){var an=i/12*Math.PI*2;var m=mesh(new T.BoxGeometry(.3,.09,.02),M(cols[i%6]),Math.cos(an)*.6,.16,Math.sin(an)*.6);g.add(m);m.rotation.y=-an;}});
C('cinturon_cola','Con tira colgante',function(g,c,a,b){banda(g,M(CUERO),.16,.1);marco(g,M(PLATA),.16,.14,.03);g.add(mesh(new T.BoxGeometry(.09,.5,.02),M(CUERO),.12,-.12,-.6));});
C('cinturon_piel','De piel',function(g,c,a,b){banda(g,M(0xf0ead8),.16,.12);for(var i=0;i<14;i++){var an=i/14*Math.PI*2;g.add(mesh(new T.SphereGeometry(.035,6,5),M(0xffffff),Math.cos(an)*.6,.2,Math.sin(an)*.6));}});
C('cinturon_campeon','De campeón',function(g,c,a,b){banda(g,M(NEGRO),.16,.16);g.add(mesh(new T.BoxGeometry(.26,.2,.04),M(ORO,{metalness:.7,roughness:.25}),0,.16,-.62));estrella(g,0xe63946,0,.16,-.65,.7);});
C('cinturon_cuentas','De cuentas',function(g,c,a,b){for(var i=0;i<18;i++){var an=i/18*Math.PI*2;g.add(mesh(new T.SphereGeometry(.045,8,6),i%2?b:a,Math.cos(an)*.6,.16,Math.sin(an)*.6));}});
window.CATALOGO_CINTURONES=L;
})();
