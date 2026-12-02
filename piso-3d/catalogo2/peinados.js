// CATALOGO_PEINADOS — peinados extra + barbas extra para el piso 3D.
// Mismo patrón que catalogo/pelo.js: IIFE, THREE global, low-poly flatShading,
// geometría 100 % original. Registro: window.CATALOGO_PEINADOS.
// Fusión: sumar a catDe() en piso-3d/index.html (junto a CATALOGO_PELO).
// NOTA codec AV2-: cada índice va en UN carácter base36 (0-35); con 90
// registros aquí + 25 de pelo.js el índice de pelo llega a 114: la fusión
// DEBE ampliar el codec (índice de 2 caracteres o campo propio).
(function(){
var T=THREE, PI=Math.PI;
function M(c){return new T.MeshStandardMaterial({color:c,roughness:.8,flatShading:true});}
function G(){return new T.Group();}
function X(geo,x,y,z,rx,ry,rz,sx,sy,sz){var m=new T.Matrix4(),q=new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0));
 m.compose(new T.Vector3(x||0,y||0,z||0),q,new T.Vector3(sx||1,sy||sx||1,sz||sx||1));geo.applyMatrix4(m);return geo;}
function merge(list){var pos=[],nor=[];list.forEach(function(g){g=g.index?g.toNonIndexed():g;pos.push.apply(pos,g.attributes.position.array);nor.push.apply(nor,g.attributes.normal.array);});
 var b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(pos,3));b.setAttribute('normal',new T.Float32BufferAttribute(nor,3));return b;}
function mesh(g,geo,c){var m=new T.Mesh(geo,M(c));g.add(m);return m;}
function capG(r,th){return new T.SphereGeometry(r||.67,14,6,0,2*PI,0,th||1.0);}
function backG(r,th,e){e=e||0.35;return new T.SphereGeometry(r||.67,12,7,-e,PI+2*e,0,th||2.2);}
function ballG(r,x,y,z){return X(new T.SphereGeometry(r,6,4),x,y,z);}
function base(c,th,bt){var g=G();mesh(g,capG(.67,th||1.0),c.pelo);mesh(g,backG(.66,bt||2.0),c.pelo);return g;}
function strand(r1,r2,len){return new T.CylinderGeometry(r1,r2,len,6);}
function curls(r,n,rad,thMax,inc){var a=[];for(var i=0;i<n;i++){var th=Math.acos(1-2*(i+.5)/n),ph=i*2.39996;var x=Math.sin(th)*Math.cos(ph),y=Math.cos(th),z=Math.sin(th)*Math.sin(ph);
 if(th>thMax)continue; if(z<-.2&&y<.5&&!inc)continue; a.push(ballG(r,x*rad,y*rad,z*rad));}return merge(a);}
// --- helpers nuevos ---
function braid(x,z,n,step,r){var a=[];for(var k=0;k<n;k++)a.push(ballG(r*(1-k*.02),x+(k%2?.07:-.07),-.05-k*step,z));return merge(a);}
function tail(x,y,z,len,r,rx){return merge([X(new T.CylinderGeometry(r,r*.7,len,8),x,y-len/2,z,rx||0),X(new T.ConeGeometry(r*1.3,len*.5,8),x,y-len-len*.25,z,rx||0)]);}
function bunAt(x,y,z,r){return X(new T.SphereGeometry(r,10,7),x,y,z);}
function waveRow(y,z,n,r){var a=[];for(var i=0;i<n;i++){var ph=-.3+i*(PI+.6)/(n-1),x=Math.cos(ph)*.62,zz=Math.sin(ph)*.62+z;
 if(zz<-.05&&Math.abs(x)<.45)continue;a.push(ballG(r,x,y,zz));}return merge(a);}
function beardGeo(thL,sc){var s=new T.SphereGeometry(.67,12,5,PI*1.08,PI*0.84,1.95,thL||.75);if(sc)X(s,0,0,0,0,0,0,1,sc,1);return s;}
function bow(g,x,y,z,s,col){mesh(g,merge([X(new T.OctahedronGeometry(.12),x-s*.13,y,z,0,0,0,s*1.2,s*.7,s*.35),X(new T.OctahedronGeometry(.12),x+s*.13,y,z,0,0,0,s*1.2,s*.7,s*.35),X(new T.SphereGeometry(.05,6,4),x,y,z)]),col);return g;}
function flower(g,x,y,z,s,col){var a=[];for(var k=0;k<5;k++){var an=k*2*PI/5;a.push(X(new T.SphereGeometry(.05,6,4),x+Math.cos(an)*.07*s,y+Math.sin(an)*.07*s,z));}a.push(X(new T.SphereGeometry(.04,6,4),x,y,z+.02));mesh(g,merge(a),col);return g;}
function curtain(y0,len,rT,rB){return X(new T.CylinderGeometry(rT||.66,rB||.62,len,14,1,true,PI*1.3,PI*1.4),0,y0,.02);}
var L=[];
function add(id,nom,b){L.push({id:id,nom:nom,cat:'pelo',ancla:'cabeza',build:b});}

// ===== FLEQUILLOS (10) =====
add('peinado_fleco_cortina','Fleco cortina',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([X(new T.BoxGeometry(.42,.14,.2),-.24,.42,-.48,-.3,0,.35),X(new T.BoxGeometry(.42,.14,.2),.24,.42,-.48,-.3,0,-.35)]),c.pelo);return g;});
add('peinado_fleco_largo_lado','Fleco largo de lado',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([X(new T.BoxGeometry(.85,.34,.2),-.12,.28,-.48,-.25,0,.28),X(strand(.09,.07,.55),.52,-.05,-.3)]),c.pelo);return g;});
add('peinado_fleco_bebe','Fleco bebé',function(c){var g=base(c,1.0,2.0);
 mesh(g,X(new T.BoxGeometry(.8,.08,.18),0,.52,-.5,-.2),c.pelo);return g;});
add('peinado_fleco_despuntado','Fleco despuntado',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([X(new T.BoxGeometry(.3,.16,.18),-.28,.44,-.48,-.3,0,.15),X(new T.BoxGeometry(.26,.12,.18),0,.38,-.5,-.35),X(new T.BoxGeometry(.3,.18,.18),.28,.46,-.48,-.3,0,-.15)]),c.pelo);return g;});
add('peinado_fleco_rizado','Fleco rizado',function(c){var g=base(c,1.0,2.0);
 mesh(g,X(curls(.09,10,.5,1.2),0,.42,-.3),c.pelo);return g;});
add('peinado_fleco_asimetrico','Fleco asimétrico',function(c){var g=base(c,1.0,2.0);
 mesh(g,X(new T.BoxGeometry(.95,.16,.2),-.05,.35,-.5,-.3,0,.45),c.pelo);return g;});
add('peinado_fleco_abierto','Fleco abierto',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([X(new T.BoxGeometry(.3,.2,.18),-.3,.4,-.48,-.25,0,.2),X(new T.BoxGeometry(.3,.2,.18),.3,.4,-.48,-.25,0,-.2)]),c.pelo);return g;});
add('peinado_fleco_puntas','Fleco en puntas',function(c){var g=base(c,1.0,2.0);var a=[];
 for(var i=0;i<5;i++){var cg=new T.ConeGeometry(.06,.22,4);X(cg,-.36+i*.18,.3,-.52,PI,0,0);a.push(cg);}mesh(g,merge(a),c.pelo);return g;});
add('peinado_fleco_recto_largo','Fleco recto largo',function(c){var g=base(c,1.0,2.2);
 mesh(g,merge([X(new T.BoxGeometry(.85,.3,.2),0,.3,-.5,-.15),X(strand(.09,.07,.5),-.5,-.05,-.3),X(strand(.09,.07,.5),.5,-.05,-.3)]),c.pelo);return g;});
add('peinado_fleco_ladeado','Fleco ladeado',function(c){var g=base(c,1.0,2.0);
 mesh(g,X(new T.SphereGeometry(.4,8,5),-.3,.45,-.35,0,0,.4,1.1,.5,.8),c.pelo);return g;});

// ===== VOLUMEN Y ONDAS (8) =====
add('peinado_ondas_suaves','Ondas suaves',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([waveRow(-.1,.05,7,.17),waveRow(-.45,.1,7,.19)]),c.pelo);return g;});
add('peinado_ondas_playa','Ondas de playa',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([waveRow(-.05,.05,8,.16),waveRow(-.35,.08,8,.18),waveRow(-.65,.12,6,.17)]),c.pelo);return g;});
add('peinado_volumen_alto','Volumen alto',function(c){var g=G();
 mesh(g,capG(.78,1.3),c.pelo);mesh(g,backG(.76,2.1),c.pelo);mesh(g,curls(.2,20,.8,1.6),c.pelo);return g;});
add('peinado_ondas_grandes','Ondas grandes',function(c){var g=base(c,1.0,2.0);var a=[];
 for(var i=0;i<6;i++){var ph=-.3+i*(PI+.6)/5;a.push(ballG(.26,Math.cos(ph)*.6,-.3,Math.sin(ph)*.6+.05));}mesh(g,merge(a),c.pelo);return g;});
add('peinado_rulos_grandes','Rulos grandes',function(c){var g=base(c,1.0,2.0);
 mesh(g,curls(.24,24,.72,2.0),c.pelo);return g;});
add('peinado_ondas_agua','Ondas al agua',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([waveRow(.2,.02,8,.12),waveRow(-.1,.05,8,.13),waveRow(-.4,.08,8,.13)]),c.pelo);return g;});
add('peinado_pelo_esponjado','Pelo esponjado',function(c){var g=G();
 mesh(g,capG(.75,1.2),c.pelo);mesh(g,backG(.74,2.2),c.pelo);mesh(g,ballG(.2,0,.5,.3),c.pelo);return g;});
add('peinado_ondas_vintage','Ondas vintage',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([X(new T.SphereGeometry(.35,8,5),-.45,.3,-.2,0,0,.3,1,.6,1),X(new T.SphereGeometry(.3,8,5),.45,.25,-.2,0,0,-.3,1,.6,1)]),c.pelo);return g;});

// ===== RECOGIDOS (12) =====
add('peinado_coleta_baja_lateral','Coleta baja lateral',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([tail(.55,-.3,.35,.8,.12,.3),X(new T.SphereGeometry(.13,8,5),.55,-.25,.38)]),c.pelo);return g;});
add('peinado_coleta_burbuja','Coleta burbuja',function(c){var g=base(c,1.05,1.9);
 mesh(g,merge([X(new T.CylinderGeometry(.11,.11,.3,8),0,.5,.45,1.0),ballG(.16,0,.42,.6),ballG(.2,0,.08,.68),ballG(.16,0,-.3,.7)]),c.pelo);return g;});
add('peinado_coleta_doble','Coleta doble',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([tail(-.5,.4,.2,.7,.1,.2),tail(.5,.4,.2,.7,.1,-.2)]),c.pelo);return g;});
add('peinado_coleta_trenzada','Coleta trenzada',function(c){var g=base(c,1.05,1.9);
 mesh(g,merge([tail(0,.5,.45,.35,.11,0),braid(0,.62,4,.16,.08)]),c.pelo);return g;});
add('peinado_mono_alto','Moño alto',function(c){var g=base(c,1.05,1.9);
 mesh(g,merge([bunAt(0,.78,.3,.28),X(strand(.06,.05,.5),-.45,-.1,-.2),X(strand(.06,.05,.5),.45,-.1,-.2)]),c.pelo);return g;});
add('peinado_mono_bajo','Moño bajo',function(c){var g=base(c,1.05,2.0);
 mesh(g,bunAt(0,-.35,.6,.26),c.pelo);return g;});
add('peinado_mono_despeinado','Moño despeinado',function(c){var g=base(c,1.05,1.9);var a=[bunAt(0,.7,.25,.26)];
 for(var i=0;i<3;i++){var cg=new T.ConeGeometry(.07,.25,4);X(cg,-.15+i*.15,.95,.25,0,0,(i-1)*.5);a.push(cg);}mesh(g,merge(a),c.pelo);return g;});
add('peinado_chongo_trenzado','Chongo trenzado',function(c){var g=base(c,1.05,1.9);
 mesh(g,merge([bunAt(0,.7,.3,.24),X(new T.TorusGeometry(.24,.05,6,12),0,.7,.3,PI/2,0,0)]),c.pelo);return g;});
add('peinado_dos_coletas_bajas','Dos coletas bajas',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([tail(-.55,-.35,.3,.6,.09,.15),tail(.55,-.35,.3,.6,.09,-.15)]),c.pelo);return g;});
add('peinado_media_coleta','Media coleta',function(c){var g=base(c,1.0,2.0);
 mesh(g,tail(0,.45,.5,.5,.1,.4),c.pelo);return g;});
add('peinado_coleta_lazo','Coleta con lazo',function(c){var g=base(c,1.05,1.9);
 mesh(g,tail(0,.5,.45,.55,.11,.35),c.pelo);bow(g,0,.55,.5,.8,c.ropa2);return g;});
add('peinado_coleta_rizada','Coleta rizada',function(c){var g=base(c,1.05,1.9);
 mesh(g,merge([tail(0,.5,.45,.4,.11,.2),X(curls(.12,12,.3,2.2),0,-.45,.75)]),c.pelo);return g;});

// ===== TRENZAS (10) =====
add('peinado_trenza_francesa','Trenza francesa',function(c){var g=base(c,1.0,2.0);
 mesh(g,braid(0,.68,6,.16,.1),c.pelo);return g;});
add('peinado_trenza_espiga','Trenza de espiga',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([braid(-.08,.68,5,.15,.07),braid(.08,.68,5,.15,.07)]),c.pelo);return g;});
add('peinado_trenza_corona','Trenza corona',function(c){var g=base(c,1.0,2.0);var a=[X(new T.TorusGeometry(.55,.09,6,14,PI),0,.45,0,.4,0,0)];
 for(var k=0;k<5;k++){var an=PI*k/4;a.push(ballG(.09,Math.cos(an)*.55,.5+Math.sin(an)*.15,-.15));}mesh(g,merge(a),c.pelo);return g;});
add('peinado_trenza_lateral','Trenza lateral',function(c){var g=base(c,1.0,2.0);
 mesh(g,braid(.6,.3,5,.16,.09),c.pelo);return g;});
add('peinado_trenza_cascada','Trenza cascada',function(c){var g=base(c,1.0,2.0);var a=[];
 for(var i=0;i<7;i++){var ph=-.3+i*(PI+.6)/6;a.push(ballG(.09,Math.cos(ph)*.62,-.1,Math.sin(ph)*.62+.05));}
 for(var k=0;k<3;k++)a.push(X(strand(.06,.05,.5),-.4+k*.4,-.4,.45));mesh(g,merge(a),c.pelo);return g;});
add('peinado_trenzas_boxer','Trenzas boxer',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([braid(-.3,.6,5,.15,.08),braid(.3,.6,5,.15,.08)]),c.pelo);return g;});
add('peinado_trenza_diadema','Trenza diadema',function(c){var g=base(c,1.0,2.0);var a=[];
 for(var i=0;i<7;i++){var t=i/6;a.push(ballG(.09,-.55+t*1.1,.5-Math.abs(t-.5)*.15,-.25+Math.abs(t-.5)*.1));}mesh(g,merge(a),c.pelo);return g;});
add('peinado_trenza_doble_francesa','Doble trenza francesa',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([braid(-.25,.65,6,.15,.09),braid(.25,.65,6,.15,.09)]),c.pelo);return g;});
add('peinado_trenza_lazo','Trenza con lazo',function(c){var g=base(c,1.0,2.0);
 mesh(g,braid(0,.68,5,.15,.09),c.pelo);bow(g,0,-.85,.68,.7,c.ropa2);return g;});
add('peinado_trenza_africana','Trenzas africanas',function(c){var g=base(c,1.0,1.9);var a=[];
 [-.5,-.25,0,.25,.5].forEach(function(x){a.push(braid(x,.55,4,.14,.05));});mesh(g,merge(a),c.pelo);return g;});

// ===== CORTOS (10) =====
add('peinado_pixie','Pixie',function(c){var g=base(c,.95,1.7);
 mesh(g,X(new T.SphereGeometry(.3,8,5),-.25,.5,-.35,0,0,.5,1.1,.5,.85),c.pelo);return g;});
add('peinado_pixie_largo','Pixie largo',function(c){var g=base(c,1.0,1.9);
 mesh(g,merge([X(new T.SphereGeometry(.32,8,5),-.28,.5,-.35,0,0,.5,1.1,.5,.85),X(strand(.08,.06,.45),.55,-.05,-.15)]),c.pelo);return g;});
add('peinado_undercut','Undercut',function(c){var g=G();
 mesh(g,capG(.64,1.0),c.pelo);mesh(g,backG(.6,1.4,.1),c.pelo);
 mesh(g,X(new T.SphereGeometry(.35,8,5),0,.6,-.2,0,0,0,1.2,.6,1),c.pelo);return g;});
add('peinado_fade','Fade',function(c){var g=G();
 mesh(g,capG(.63,1.05),c.pelo);mesh(g,backG(.62,1.7,.15),c.pelo);
 mesh(g,X(new T.BoxGeometry(.34,.12,.5),0,.62,-.1,-.15),c.pelo);return g;});
add('peinado_corte_tazon','Corte tazón',function(c){var g=G();
 mesh(g,capG(.7,1.5),c.pelo);mesh(g,backG(.7,1.9),c.pelo);return g;});
add('peinado_corte_hongo','Corte hongo',function(c){var g=G();
 mesh(g,capG(.72,1.6),c.pelo);
 mesh(g,X(new T.CylinderGeometry(.7,.72,.3,14,1,true),0,-.15,0),c.pelo).material.side=T.DoubleSide;
 mesh(g,X(new T.BoxGeometry(.8,.12,.18),0,.42,-.5,-.3),c.pelo);return g;});
add('peinado_corto_despuntado','Corto despuntado',function(c){var g=base(c,1.0,1.8);var a=[];
 [[-.3,.55,-.2,.4],[.05,.6,-.3,-.2],[.3,.52,-.25,.3],[0,.45,-.45,0]].forEach(function(p){a.push(X(new T.BoxGeometry(.22,.12,.2),p[0],p[1],p[2],0,0,p[3]));});
 mesh(g,merge(a),c.pelo);return g;});
add('peinado_rapado_lados','Rapado a los lados',function(c){var g=G();
 mesh(g,capG(.64,1.0),c.pelo);mesh(g,backG(.6,1.5,.1),c.pelo);
 mesh(g,X(new T.BoxGeometry(.3,.15,.7),0,.6,0),c.pelo);return g;});
add('peinado_corto_puntas','Corto en puntas',function(c){var g=base(c,1.0,1.8);var a=[];
 for(var i=0;i<6;i++){var th=.2+i*.25,ph=i*2.4;var cg=new T.ConeGeometry(.08,.28,4);
  X(cg,Math.sin(th)*Math.cos(ph)*.55,Math.cos(th)*.55+.15,Math.sin(th)*Math.sin(ph)*.55,th,0,0);a.push(cg);}mesh(g,merge(a),c.pelo);return g;});
add('peinado_buzz_textura','Buzz con textura',function(c){var g=G();
 mesh(g,capG(.635,1.15),c.pelo);mesh(g,backG(.63,1.8,.15),c.pelo);
 mesh(g,curls(.06,20,.66,1.8),c.pelo);return g;});

// ===== LARGOS (8) =====
add('peinado_largo_capas','Largo en capas',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([curtain(-.45,.9,.66,.6),curtain(-.75,.6,.6,.55)]),c.pelo).material.side=T.DoubleSide;return g;});
add('peinado_largo_escalado','Largo escalado',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([X(new T.BoxGeometry(.5,.5,.22),-.3,-.35,.5,.15),X(new T.BoxGeometry(.5,.7,.22),.3,-.55,.5,.15),X(new T.BoxGeometry(1.1,.35,.22),0,-.15,.55,.1)]),c.pelo);return g;});
add('peinado_largo_super','Súper largo',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([curtain(-.85,1.7,.66,.6),X(new T.BoxGeometry(.16,1.5,.25),-.6,-.7,-.15),X(new T.BoxGeometry(.16,1.5,.25),.6,-.7,-.15)]),c.pelo).material.side=T.DoubleSide;return g;});
add('peinado_largo_fleco','Largo con fleco',function(c){var g=base(c,1.0,2.0);
 mesh(g,curtain(-.55,1.1,.66,.62),c.pelo).material.side=T.DoubleSide;
 mesh(g,X(new T.BoxGeometry(.85,.2,.2),0,.35,-.5,-.25),c.pelo);return g;});
add('peinado_largo_rizado','Largo rizado',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([curtain(-.5,1.0,.66,.62),X(curls(.2,30,.75,2.4),0,-.4,0)]),c.pelo);return g;});
add('peinado_largo_trenzado','Largo trenzado',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([curtain(-.5,1.0,.66,.62),braid(-.4,.5,4,.14,.08),braid(.4,.5,4,.14,.08)]),c.pelo);return g;});
add('peinado_largo_puntas_color','Largo con puntas de color',function(c){var g=base(c,1.0,2.0);
 mesh(g,curtain(-.55,1.1,.66,.62),c.pelo).material.side=T.DoubleSide;var a=[];
 for(var i=0;i<6;i++){var ph=-.3+i*(PI+.6)/5;a.push(ballG(.09,Math.cos(ph)*.6,-1.05,Math.sin(ph)*.6+.02));}
 mesh(g,merge(a),c.ropa2);return g;});
add('peinado_largo_bicolor','Largo bicolor',function(c){var g=base(c,1.0,2.0);
 mesh(g,X(new T.CylinderGeometry(.66,.62,1.1,14,1,true,PI*1.3,PI*.7),0,-.55,.02),c.pelo).material.side=T.DoubleSide;
 mesh(g,X(new T.CylinderGeometry(.66,.62,1.1,14,1,true,PI*2.0,PI*.7),0,-.55,.02),c.ropa2).material.side=T.DoubleSide;return g;});

// ===== ÉPOCA Y ESTILO (10) =====
add('peinado_colmena','Colmena',function(c){var g=base(c,1.0,1.9);
 mesh(g,merge([X(new T.SphereGeometry(.4,10,7),0,.75,0,0,0,0,1,1.3,1),X(new T.CylinderGeometry(.3,.45,.4,10),0,.5,0)]),c.pelo);return g;});
add('peinado_rockabilly','Rockabilly',function(c){var g=base(c,1.0,1.9);
 mesh(g,merge([X(new T.TorusGeometry(.22,.12,8,12),0,.55,-.35,0,0,0),X(new T.BoxGeometry(.5,.3,.3),0,.35,.5,.1)]),c.pelo);return g;});
add('peinado_pompadour','Pompadour',function(c){var g=base(c,1.0,1.9);
 mesh(g,X(new T.SphereGeometry(.38,10,7),0,.62,-.3,0,0,0,1.1,.8,1.1),c.pelo);return g;});
add('peinado_quiff','Quiff',function(c){var g=base(c,1.0,1.9);
 mesh(g,X(new T.BoxGeometry(.4,.3,.5),0,.55,-.3,-.4),c.pelo);return g;});
add('peinado_slick_back','Engominado atrás',function(c){var g=G();
 mesh(g,capG(.66,1.0),c.pelo);mesh(g,backG(.66,2.3),c.pelo);
 mesh(g,merge([X(new T.BoxGeometry(.5,.06,.4),0,.55,-.1,-.1),X(new T.BoxGeometry(.5,.06,.4),0,.62,-.05,-.05)]),c.pelo);return g;});
add('peinado_greaser','Greaser',function(c){var g=base(c,1.0,1.9);
 mesh(g,X(new T.SphereGeometry(.34,8,5),-.3,.5,-.3,0,0,.4,1.2,.5,.9),c.pelo);return g;});
add('peinado_anios_50','Años 50',function(c){var g=base(c,1.0,2.0);
 mesh(g,merge([waveRow(.25,.02,8,.13),waveRow(-.05,.05,8,.14),waveRow(-.35,.08,8,.14)]),c.pelo);return g;});
add('peinado_anios_70','Años 70',function(c){var g=base(c,1.0,2.0);var a=[];
 [[-.55,.35],[.55,.35],[-.6,-.2],[.6,-.2]].forEach(function(p){a.push(X(strand(.12,.08,.8),p[0],-.2,.1,p[0]>.0?-.3:.3));});
 mesh(g,merge(a),c.pelo);return g;});
add('peinado_anios_80','Años 80',function(c){var g=G();
 mesh(g,capG(.78,1.3),c.pelo);mesh(g,backG(.76,2.2),c.pelo);mesh(g,curls(.18,26,.8,2.0),c.pelo);return g;});
add('peinado_mullet_rizado','Mullet rizado',function(c){var g=base(c,1.0,1.9);
 mesh(g,merge([X(new T.BoxGeometry(.6,.6,.25),0,-.5,.55,.2),X(curls(.12,10,.5,2.0),0,-.5,.55)]),c.pelo);return g;});

// ===== COLOR Y ACCESORIOS INTEGRADOS (6) =====
add('peinado_mechas_color','Mechas de color',function(c){var g=base(c,1.0,2.0);var a=[];
 [[-.35,-.1],[0,-.15],[.35,-.1]].forEach(function(p){a.push(X(strand(.05,.04,.6),p[0],-.15,-.45));});
 mesh(g,merge(a),c.ropa2);return g;});
add('peinado_arcoiris','Pelo arcoíris',function(c){var g=base(c,1.0,2.0);var a=[];
 for(var i=0;i<5;i++){var ph=-.3+i*(PI+.6)/4;a.push(X(strand(.08,.06,.9),Math.cos(ph)*.6,-.5,Math.sin(ph)*.6+.05));}
 mesh(g,merge(a),c.ropa2);
 mesh(g,merge([X(strand(.08,.06,.7),-.55,-.4,-.1),X(strand(.08,.06,.7),.55,-.4,-.1)]),c.ropa);return g;});
add('peinado_con_flor','Pelo con flor',function(c){var g=base(c,1.0,2.0);
 flower(g,-.4,.55,-.2,1,c.ropa2);return g;});
add('peinado_con_panuelo','Pelo con pañuelo',function(c){var g=base(c,1.0,2.0);
 mesh(g,X(new T.SphereGeometry(.68,12,6,0,2*PI,0,1.1),0,0,0),c.ropa2);
 mesh(g,X(new T.SphereGeometry(.09,6,4),0,.1,.68),c.ropa2);return g;});
add('peinado_con_pinza','Pelo con pinza',function(c){var g=base(c,1.0,2.0);
 mesh(g,X(new T.BoxGeometry(.16,.06,.1),.4,.55,-.35,0,0,.3),c.ropa2);return g;});
add('peinado_con_lazo_grande','Pelo con lazo grande',function(c){var g=base(c,1.0,2.0);
 bow(g,0,.6,-.3,1.4,c.ropa2);return g;});

// ===== RIZOS EXTRA (4) =====
add('peinado_rizos_definidos','Rizos definidos',function(c){var g=base(c,1.0,2.0);
 mesh(g,curls(.14,44,.7,2.1),c.pelo);return g;});
add('peinado_rizos_sueltos','Rizos sueltos',function(c){var g=base(c,1.0,2.0);
 mesh(g,curls(.2,22,.74,2.1),c.pelo);return g;});
add('peinado_tirabuzones','Tirabuzones',function(c){var g=base(c,1.0,2.0);var a=[];
 for(var i=0;i<8;i++){var ph=-.3+i*(PI+.6)/7;a.push(X(new T.CylinderGeometry(.05,.05,.6,6),Math.cos(ph)*.6,-.45,Math.sin(ph)*.6+.05));
  a.push(ballG(.07,Math.cos(ph)*.6,-.78,Math.sin(ph)*.6+.05));}mesh(g,merge(a),c.pelo);return g;});
add('peinado_pelo_encrespado','Pelo encrespado',function(c){var g=G();
 mesh(g,capG(.72,1.2),c.pelo);mesh(g,backG(.7,2.1),c.pelo);mesh(g,curls(.1,50,.78,2.3),c.pelo);return g;});

// ===== BARBAS EXTRA (12) =====
add('barba_corta','Barba corta',function(c){var g=G();
 mesh(g,beardGeo(.6,1.0),c.pelo);
 mesh(g,X(new T.BoxGeometry(.3,.06,.07),0,-.2,-.66),c.pelo);return g;});
add('barba_larga','Barba larga',function(c){var g=G();
 mesh(g,beardGeo(.75,1.8),c.pelo);
 mesh(g,X(new T.BoxGeometry(.32,.07,.07),0,-.2,-.66),c.pelo);return g;});
add('barba_poblada','Barba poblada',function(c){var g=G();
 mesh(g,merge([beardGeo(.9,1.2),X(new T.BoxGeometry(.13,.5,.25),-.6,-.2,-.1),X(new T.BoxGeometry(.13,.5,.25),.6,-.2,-.1)]),c.pelo);return g;});
add('barba_perilla','Perilla',function(c){var g=G();
 mesh(g,merge([X(new T.SphereGeometry(.2,8,5),0,-.55,-.5,0,0,0,1,1.2,.6),X(new T.BoxGeometry(.2,.05,.06),0,-.22,-.67)]),c.pelo);return g;});
add('barba_patillas','Patillas',function(c){var g=G();
 mesh(g,merge([X(new T.BoxGeometry(.08,.4,.15),-.62,-.1,-.1),X(new T.BoxGeometry(.08,.4,.15),.62,-.1,-.1)]),c.pelo);return g;});
add('barba_sin_bigote','Barba sin bigote',function(c){var g=G();
 mesh(g,beardGeo(.6,1.1),c.pelo);return g;});
add('barba_bigote_dali','Bigote Dalí',function(c){var g=G();var a=[X(new T.BoxGeometry(.3,.06,.07),0,-.2,-.66)];
 [-1,1].forEach(function(s){var cg=new T.ConeGeometry(.04,.2,4);X(cg,s*.2,-.12,-.66,0,0,-s*.8);a.push(cg);});
 mesh(g,merge(a),c.pelo);return g;});
add('barba_bigote_manillar','Bigote manillar',function(c){var g=G();
 mesh(g,merge([X(new T.CylinderGeometry(.04,.04,.3,6),-.18,-.2,-.66,0,0,1.2),X(new T.CylinderGeometry(.04,.04,.3,6),.18,-.2,-.66,0,0,-1.2),
  ballG(.05,-.32,-.1,-.66),ballG(.05,.32,-.1,-.66)]),c.pelo);return g;});
add('barba_bigote_lapiz','Bigote lápiz',function(c){var g=G();
 mesh(g,X(new T.BoxGeometry(.3,.04,.06),0,-.22,-.67),c.pelo);return g;});
add('barba_trenzada','Barba trenzada',function(c){var g=G();
 mesh(g,merge([beardGeo(.7,1.5),braid(0,-.5,3,.14,.07)]),c.pelo);return g;});
add('barba_candado_largo','Candado largo',function(c){var g=G();
 mesh(g,merge([beardGeo(.55,1.3),X(new T.TorusGeometry(.55,.07,6,16,PI),0,-.3,-.05,0,0,PI),X(new T.SphereGeometry(.12,8,5),0,-.75,-.45,0,0,0,1,1.3,.7)]),c.pelo);return g;});
add('barba_anciano','Barba de anciano',function(c){var g=G();
 mesh(g,merge([beardGeo(.75,2.2),X(new T.BoxGeometry(.34,.08,.08),0,-.2,-.66),X(new T.SphereGeometry(.16,8,5),0,-.95,-.4,0,0,0,1,1.4,.7)]),c.pelo);return g;});

window.CATALOGO_PEINADOS=L;
})();
