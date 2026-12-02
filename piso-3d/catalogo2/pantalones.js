(function(){
var T=THREE;
function M(col,o){var m=new T.MeshStandardMaterial({color:col,roughness:.8,flatShading:true});if(o)for(var k in o)m[k]=o[k];return m;}
function mesh(g,geo,mat,x,y,z){var o=new T.Mesh(geo,mat);o.position.set(x||0,y||0,z||0);g.add(o);return o;}
function tex(w,h,draw){var cv=document.createElement('canvas');cv.width=w;cv.height=h;var x=cv.getContext('2d');draw(x,w,h);var t=new T.CanvasTexture(cv);t.magFilter=T.NearestFilter;return t;}
function hex(c){return '#'+('000000'+c.toString(16)).slice(-6);}
function G(){return new T.Group();}
var L=[];
function P(id,nom,fn){L.push({id:id,nom:nom,cat:'pantalon',ancla:'persona',build:function(c){var g=G();fn(g,c,M(c.ropa),M(c.ropa2));return g;}});}
/* Marco de la parte inferior (igual que la prenda de ropa.js, ancla persona):
   cintura y≈0.14 · cadera y≈0 · rodilla y≈-0.35 · tobillo y≈-0.68 · suelo y≈-0.8.
   El pantalón cubre cintura, cadera y perneras; los zapatos van incluidos. */
function cintura(g,mat,y,r,h){return mesh(g,new T.CylinderGeometry(r||.52,(r||.52)+.02,h||.1,12),mat,0,y,0);}
function cadera(g,mat){return mesh(g,new T.CylinderGeometry(.52,.58,.27,12),mat,0,-.015,0);}
function cinturon(g,a,b,y){mesh(g,new T.CylinderGeometry(.54,.56,.09,12),a,0,y,0);mesh(g,new T.BoxGeometry(.12,.07,.04),b,0,y,-.55);}
function pernera(g,mat,x,yT,yB,rT,rB){return mesh(g,new T.CylinderGeometry(rT,rB,yT-yB,10),mat,x,(yT+yB)/2,0);}
function perneras(g,mat,yT,yB,rT,rB){pernera(g,mat,-.21,yT,yB,rT,rB);pernera(g,mat,.21,yT,yB,rT,rB);}
function bolsilloDel(g,mat,x,y){mesh(g,new T.BoxGeometry(.2,.24,.05),mat,x,y,-.55);mesh(g,new T.BoxGeometry(.2,.05,.055),mat,x,y+.12,-.55);}
function bolsilloCargo(g,mat,x,y){mesh(g,new T.BoxGeometry(.09,.28,.3),mat,x,y,0);mesh(g,new T.BoxGeometry(.1,.08,.31),mat,x,y+.15,0);mesh(g,new T.BoxGeometry(.03,.03,.03),mat,x+.06,y+.12,-.16);}
function raya(g,mat,x,yT,yB){mesh(g,new T.BoxGeometry(.04,yT-yB,.02),mat,x,(yT+yB)/2,-.2);}
function franja(g,mat,x,yT,yB){mesh(g,new T.BoxGeometry(.03,yT-yB,.07),mat,x+Math.sign(x)*.2,(yT+yB)/2,0);}
function puno(g,mat,x,y){mesh(g,new T.CylinderGeometry(.2,.21,.08,10),mat,x,y,0);}
function cremallera(g,mat){mesh(g,new T.BoxGeometry(.04,.18,.02),mat,0,.02,-.53);}
function pinza(g,mat,x){mesh(g,new T.BoxGeometry(.05,.3,.03),mat,x,-.02,-.52);mesh(g,new T.BoxGeometry(.05,.3,.03),mat,x+.07,-.02,-.52);}
function parche(g,mat,x,y){mesh(g,new T.BoxGeometry(.24,.3,.03),mat,x,y,-.21);}
function roto(g,c,x,y){var s=M(c.piel||0xf1c27d);mesh(g,new T.BoxGeometry(.2,.26,.03),s,x,y,-.21);mesh(g,new T.BoxGeometry(.24,.03,.03),M(c.ropa),x,y+.13,-.21);}
function tirante(g,mat,s){mesh(g,new T.BoxGeometry(.09,.85,.03),mat,s*.2,.55,-.56);}
function piernasPiel(g,c,y0){var s=M(c.piel||0xf1c27d);[-1,1].forEach(function(x){mesh(g,new T.CylinderGeometry(.15,.12,y0+0.7,10),s,x*.21,(y0-0.7)/2,0);});}
function zapato(g,mat,x,est){
  if(est==='bota'){mesh(g,new T.CylinderGeometry(.16,.18,.42,10),mat,x,-.5,0);mesh(g,new T.BoxGeometry(.24,.11,.42),mat,x,-.75,-.04);var p=mesh(g,new T.SphereGeometry(.12,8,6),mat,x,-.75,-.2);p.scale.set(1,.5,1.3);return;}
  if(est==='tacon'){mesh(g,new T.BoxGeometry(.22,.09,.38),mat,x,-.75,-.02);mesh(g,new T.BoxGeometry(.07,.08,.07),mat,x,-.76,.12);return;}
  if(est==='tenis'){mesh(g,new T.BoxGeometry(.24,.06,.42),M(0xffffff),x,-.77,-.02);mesh(g,new T.BoxGeometry(.22,.12,.38),mat,x,-.7,-.02);return;}
  if(est==='sandalia'){mesh(g,new T.BoxGeometry(.24,.05,.4),mat,x,-.775,-.02);mesh(g,new T.BoxGeometry(.22,.03,.08),mat,x,-.74,-.12);mesh(g,new T.BoxGeometry(.22,.03,.08),mat,x,-.74,.08);return;}
  mesh(g,new T.BoxGeometry(.24,.11,.4),mat,x,-.75,-.02);var p2=mesh(g,new T.SphereGeometry(.12,8,6),mat,x,-.75,-.2);p2.scale.set(1,.5,1.3);}
function zapatos(g,mat,est){[-1,1].forEach(function(x){zapato(g,mat,x*.21,est);});}
function texCuadros(c){var t=tex(64,32,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.globalAlpha=.55;x.fillStyle=hex(c.ropa2);for(var i=0;i<w;i+=8)x.fillRect(i,0,3,h);for(var j=0;j<h;j+=8)x.fillRect(0,j,w,3);});t.wrapS=t.wrapT=T.RepeatWrapping;return t;}
function texFlores(c){return tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);var cols=[hex(c.ropa2),'#fff','#ffd23c'];for(var i=0;i<14;i++){var px=(i*37)%w,py=(i*23)%h;x.fillStyle=cols[i%3];for(var p=0;p<5;p++){x.beginPath();x.arc(px+5*Math.cos(p*1.26),py+5*Math.sin(p*1.26),4,0,7);x.fill();}x.fillStyle='#2a8a3a';x.fillRect(px+6,py+4,5,3);}});}
function texRayasV(c){return tex(64,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var i=0;i<w;i+=16)x.fillRect(i,0,6,h);});}
function texCamo(c){return tex(128,64,function(x,w,h){x.fillStyle='#5a6b3f';x.fillRect(0,0,w,h);var cols=['#3a4a2a','#8a7a4a','#2a2a1a'];for(var i=0;i<18;i++){x.fillStyle=cols[i%3];x.beginPath();x.ellipse((i*47)%w,(i*31)%h,12,7,i,0,7);x.fill();}});}
function texLentejuelas(c){return tex(64,64,function(x,w,h){x.fillStyle='#222226';x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var i=0;i<6;i++)for(var j=0;j<6;j++){x.beginPath();x.arc(5+i*11,5+j*11,3,0,7);x.fill();}});}
var DENIM=0x4a6fa5, CUERO={roughness:.35,metalness:.2};

/* ---- 1-13 ---- */
P('pantalon_mezclilla_recto','Pantalón de mezclilla recto',function(g,c,a,b){var d=M(DENIM);cintura(g,d,.12);cadera(g,d);perneras(g,d,-.05,-.72,.2,.18);bolsilloDel(g,d,-.21,-.05);bolsilloDel(g,d,.21,-.05);cremallera(g,b);zapatos(g,b,'tenis');});
P('pantalon_mezclilla_ajustado','Pantalón de mezclilla ajustado',function(g,c,a,b){var d=M(DENIM);cintura(g,d,.12);cadera(g,d);perneras(g,d,-.05,-.72,.17,.13);bolsilloDel(g,d,-.21,-.05);bolsilloDel(g,d,.21,-.05);zapatos(g,b,'tenis');});
P('pantalon_mezclilla_acampanado','Pantalón de mezclilla acampanado',function(g,c,a,b){var d=M(DENIM);cintura(g,d,.12);cadera(g,d);perneras(g,d,-.05,-.72,.19,.32);zapatos(g,b);});
P('pantalon_mezclilla_roto','Pantalón de mezclilla roto',function(g,c,a,b){var d=M(DENIM);cintura(g,d,.12);cadera(g,d);perneras(g,d,-.05,-.72,.2,.18);roto(g,c,-.21,-.35);roto(g,c,.21,-.45);zapatos(g,b,'tenis');});
P('pantalon_mezclilla_parches','Pantalón de mezclilla con parches',function(g,c,a,b){var d=M(DENIM);cintura(g,d,.12);cadera(g,d);perneras(g,d,-.05,-.72,.2,.18);parche(g,b,-.21,-.3);parche(g,M(0xffd23c),.21,-.5);parche(g,M(0xffffff),-.21,-.55);zapatos(g,b,'tenis');});
P('pantalon_vestir','Pantalón de vestir',function(g,c,a,b){var v=M(0x333338);cintura(g,v,.12);cadera(g,v);perneras(g,v,-.05,-.72,.2,.18);raya(g,b,-.21,-.05,-.72);raya(g,b,.21,-.05,-.72);cinturon(g,v,b,.12);zapatos(g,b);});
P('pantalon_vestir_pinzas','Pantalón de vestir con pinzas',function(g,c,a,b){var v=M(0x333338);cintura(g,v,.12);cadera(g,v);perneras(g,v,-.05,-.72,.21,.18);pinza(g,b,-.21);pinza(g,b,.14);raya(g,b,-.21,-.05,-.72);raya(g,b,.21,-.05,-.72);cinturon(g,v,b,.12);zapatos(g,b);});
P('pantalon_vestir_rayas','Pantalón de vestir a rayas',function(g,c,a,b){var m=M(0xffffff,{map:texRayasV(c)});cintura(g,m,.12);cadera(g,m);perneras(g,m,-.05,-.72,.2,.18);cinturon(g,m,b,.12);zapatos(g,b);});
P('pantalon_cargo','Pantalón cargo',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.72,.22,.2);bolsilloCargo(g,a,-.44,-.25);bolsilloCargo(g,a,.44,-.25);bolsilloCargo(g,a,-.44,-.55);bolsilloCargo(g,a,.44,-.55);cinturon(g,a,b,.12);zapatos(g,b,'bota');});
P('pantalon_cargo_corto','Pantalón cargo corto',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.32,.23,.22);bolsilloCargo(g,a,-.44,-.18);bolsilloCargo(g,a,.44,-.18);piernasPiel(g,c,-.32);zapatos(g,b,'tenis');});
P('pantalon_corto','Pantalón corto',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.3,.24,.22);piernasPiel(g,c,-.3);zapatos(g,b,'tenis');});
P('pantalon_bermuda','Bermuda',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.38,.26,.25);piernasPiel(g,c,-.38);zapatos(g,b,'sandalia');});
P('pantalon_jogger','Pantalón jogger',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.68,.21,.15);puno(g,b,-.21,-.68);puno(g,b,.21,-.68);zapatos(g,b,'tenis');});

/* ---- 14-30 ---- */
P('pantalon_chandal','Pantalón de chándal',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.68,.21,.16);franja(g,b,-.21,-.05,-.68);franja(g,b,.21,-.05,-.68);puno(g,b,-.21,-.68);puno(g,b,.21,-.68);zapatos(g,b,'tenis');});
P('pantalon_deportivo','Pantalón deportivo',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.7,.2,.17);franja(g,b,-.21,-.05,-.7);franja(g,b,.21,-.05,-.7);var t=mesh(g,new T.TorusGeometry(.4,.02,4,14),b,0,.12,0);t.rotation.x=Math.PI/2;zapatos(g,b,'tenis');});
P('pantalon_acampanado','Pantalón acampanado',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.72,.18,.36);zapatos(g,b);});
P('pantalon_recto','Pantalón recto',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.72,.2,.19);cinturon(g,a,b,.12);zapatos(g,b);});
P('pantalon_pinzas','Pantalón con pinzas',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.72,.21,.18);pinza(g,b,-.21);pinza(g,b,.14);cinturon(g,a,b,.12);zapatos(g,b);});
P('pantalon_cuero','Pantalón de cuero',function(g,c,a,b){var k=M(0x222226,CUERO);cintura(g,k,.12);cadera(g,k);perneras(g,k,-.05,-.72,.19,.16);zapatos(g,b,'bota');});
P('pantalon_vinilo','Pantalón de vinilo',function(g,c,a,b){var v=M(c.ropa,{roughness:.15,metalness:.3});cintura(g,v,.12);cadera(g,v);perneras(g,v,-.05,-.72,.19,.16);zapatos(g,b,'bota');});
P('pantalon_palazzo','Pantalón palazzo',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.74,.28,.42);zapatos(g,b,'sandalia');});
P('pantalon_capri','Pantalón capri',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.5,.2,.18);piernasPiel(g,c,-.5);zapatos(g,b,'sandalia');});
P('pantalon_leggings','Leggings',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.72,.16,.13);zapatos(g,b,'tenis');});
P('pantalon_mallas','Mallas deportivas',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.72,.16,.13);franja(g,b,-.21,-.05,-.72);franja(g,b,.21,-.05,-.72);zapatos(g,b,'tenis');});
P('pantalon_bombacho','Pantalón bombacho',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.66,.26,.16);puno(g,b,-.21,-.66);puno(g,b,.21,-.66);zapatos(g,b,'bota');});
P('pantalon_pijama','Pantalón de pijama',function(g,c,a,b){var m=M(0xffffff,{map:texCuadros(c)});cintura(g,m,.12);cadera(g,m);perneras(g,m,-.05,-.7,.23,.21);zapatos(g,b,'sandalia');});
P('pantalon_bano','Pantalón de baño',function(g,c,a,b){cintura(g,b,.12);cadera(g,a);perneras(g,a,-.05,-.32,.25,.24);piernasPiel(g,c,-.32);zapatos(g,b,'sandalia');});
P('pantalon_surf','Pantalón de surf',function(g,c,a,b){var m=M(0xffffff,{map:texFlores(c)});cintura(g,a,.12);cadera(g,m);perneras(g,m,-.05,-.38,.26,.25);piernasPiel(g,c,-.38);zapatos(g,b,'sandalia');});
P('pantalon_ciclista','Pantalón de ciclista',function(g,c,a,b){var n=M(0x1a1a1a);cintura(g,n,.12);cadera(g,n);perneras(g,n,-.05,-.35,.16,.15);piernasPiel(g,c,-.35);zapatos(g,b,'tenis');});
P('pantalon_baloncesto','Pantalón de baloncesto',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.42,.27,.26);franja(g,b,-.21,-.05,-.42);franja(g,b,.21,-.05,-.42);piernasPiel(g,c,-.42);zapatos(g,b,'tenis');});

/* ---- 31-45 ---- */
P('pantalon_trabajo','Pantalón de trabajo',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.72,.21,.19);[-1,1].forEach(function(x){mesh(g,new T.BoxGeometry(.3,.22,.06),b,x*.21,-.35,-.2);});cinturon(g,a,b,.12);zapatos(g,b,'bota');});
P('pantalon_mecanico','Pantalón de mecánico',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.72,.21,.19);tirante(g,a,-1);tirante(g,a,1);bolsilloDel(g,b,-.21,-.05);bolsilloDel(g,b,.21,-.05);zapatos(g,b,'bota');});
P('pantalon_chef','Pantalón de chef',function(g,c,a,b){var m=M(0xffffff,{map:texCuadros(c)});cintura(g,m,.12);cadera(g,m);perneras(g,m,-.05,-.72,.21,.19);zapatos(g,b);});
P('pantalon_jardinero','Pantalón de jardinero',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.35,.24,.23);bolsilloDel(g,b,-.21,-.1);bolsilloDel(g,b,.21,-.1);cinturon(g,a,b,.12);piernasPiel(g,c,-.35);zapatos(g,b,'sandalia');});
P('pantalon_kimono','Pantalón hakama',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.74,.3,.45);zapatos(g,b,'sandalia');});
P('pantalon_cuadros','Pantalón a cuadros',function(g,c,a,b){var m=M(0xffffff,{map:texCuadros(c)});cintura(g,m,.12);cadera(g,m);perneras(g,m,-.05,-.72,.2,.18);zapatos(g,b);});
P('pantalon_flores','Pantalón de flores',function(g,c,a,b){var m=M(0xffffff,{map:texFlores(c)});cintura(g,m,.12);cadera(g,m);perneras(g,m,-.05,-.72,.2,.18);zapatos(g,b,'sandalia');});
P('pantalon_rayas','Pantalón a rayas',function(g,c,a,b){var m=M(0xffffff,{map:texRayasV(c)});cintura(g,m,.12);cadera(g,m);perneras(g,m,-.05,-.72,.2,.18);zapatos(g,b);});
P('pantalon_lentejuelas','Pantalón de lentejuelas',function(g,c,a,b){var m=M(0xffffff,{map:texLentejuelas(c),metalness:.4,roughness:.4});cintura(g,m,.12);cadera(g,m);perneras(g,m,-.05,-.72,.19,.16);zapatos(g,b,'tacon');});
P('pantalon_terciopelo','Pantalón de terciopelo',function(g,c,a,b){var v=M(c.ropa,{roughness:1});cintura(g,v,.12);cadera(g,v);perneras(g,v,-.05,-.72,.2,.18);zapatos(g,b);});
P('pantalon_saten','Pantalón de satén',function(g,c,a,b){var s=M(c.ropa,{roughness:.3});cintura(g,s,.12);cadera(g,s);perneras(g,s,-.05,-.72,.2,.18);zapatos(g,b,'tacon');});
P('pantalon_mezclilla_bordado','Pantalón de mezclilla bordado',function(g,c,a,b){var d=M(DENIM);cintura(g,d,.12);cadera(g,d);perneras(g,d,-.05,-.72,.2,.18);mesh(g,new T.CylinderGeometry(.18,.19,.1,10),M(0xffffff,{map:texFlores(c)}),-.21,-.68,0);mesh(g,new T.CylinderGeometry(.18,.19,.1,10),M(0xffffff,{map:texFlores(c)}),.21,-.68,0);zapatos(g,b,'tenis');});
P('pantalon_cinturon_ancho','Pantalón con cinturón ancho',function(g,c,a,b){mesh(g,new T.CylinderGeometry(.54,.56,.16,12),a,0,.14,0);mesh(g,new T.BoxGeometry(.14,.1,.04),b,0,.14,-.55);cadera(g,a);perneras(g,a,-.05,-.72,.2,.18);zapatos(g,b);});
P('pantalon_tirantes','Pantalón con tirantes',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.72,.2,.18);tirante(g,b,-1);tirante(g,b,1);zapatos(g,b);});
P('pantalon_cintura_alta','Pantalón de cintura alta',function(g,c,a,b){cintura(g,a,.18,.53,.18);cadera(g,a);perneras(g,a,-.05,-.72,.2,.18);cinturon(g,a,b,.2);zapatos(g,b);});

/* ---- 46-52 ---- */
P('pantalon_cintura_baja','Pantalón de cintura baja',function(g,c,a,b){cintura(g,a,.06,.53,.08);mesh(g,new T.CylinderGeometry(.52,.58,.2,12),a,0,-.04,0);perneras(g,a,-.12,-.72,.2,.18);zapatos(g,b);});
P('pantalon_campana_corto','Pantalón acampanado corto',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.5,.19,.3);piernasPiel(g,c,-.5);zapatos(g,b,'sandalia');});
P('pantalon_ancho','Pantalón ancho',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.72,.26,.3);zapatos(g,b);});
P('pantalon_ajustado_corto','Pantalón ajustado corto',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.5,.16,.12);piernasPiel(g,c,-.5);zapatos(g,b,'tenis');});
P('pantalon_camuflaje','Pantalón de camuflaje',function(g,c,a,b){var m=M(0xffffff,{map:texCamo(c)});cintura(g,m,.12);cadera(g,m);perneras(g,m,-.05,-.72,.21,.19);zapatos(g,b,'bota');});
P('pantalon_reflectante','Pantalón reflectante',function(g,c,a,b){cintura(g,a,.12);cadera(g,a);perneras(g,a,-.05,-.72,.21,.19);[-1,1].forEach(function(x){mesh(g,new T.BoxGeometry(.3,.05,.03),M(0xdddddd),x*.21,-.55,-.2);mesh(g,new T.BoxGeometry(.3,.05,.03),M(0xdddddd),x*.21,-.62,-.2);});zapatos(g,b,'bota');});
P('pantalon_papel','Pantalón de cintura fruncida',function(g,c,a,b){var t=mesh(g,new T.TorusGeometry(.52,.05,6,18),a,0,.14,0);t.rotation.x=Math.PI/2;cinturon(g,a,b,.14);cadera(g,a);perneras(g,a,-.05,-.7,.24,.21);zapatos(g,b,'sandalia');});
window.CATALOGO_PANTALONES=L;
})();
