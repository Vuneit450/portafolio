(function(){
var T=THREE;
function M(col,o){var m=new T.MeshStandardMaterial({color:col,roughness:.8,flatShading:true});if(o)for(var k in o)m[k]=o[k];return m;}
function mesh(g,geo,mat,x,y,z){var o=new T.Mesh(geo,mat);o.position.set(x||0,y||0,z||0);g.add(o);return o;}
function tex(w,h,draw){var cv=document.createElement('canvas');cv.width=w;cv.height=h;var x=cv.getContext('2d');draw(x,w,h);var t=new T.CanvasTexture(cv);t.magFilter=T.NearestFilter;return t;}
function hex(c){return '#'+('000000'+c.toString(16)).slice(-6);}
function G(){return new T.Group();}
var L=[];
function F(id,nom,fn){L.push({id:id,nom:nom,cat:'falda',ancla:'persona',build:function(c){var g=G();fn(g,c,M(c.ropa),M(c.ropa2));return g;}});}
/* Marco de la parte inferior (igual que la prenda de ropa.js, ancla persona):
   cintura y≈0.14 · cadera y≈0 · rodilla y≈-0.35 · tobillo y≈-0.68 · suelo y≈-0.8.
   La falda cubre de la cintura al ruedo; debajo van piernas de piel + zapatos. */
function cono(g,mat,yT,yH,rT,rB,seg){return mesh(g,new T.CylinderGeometry(rT,rB,yT-yH,seg||12),mat,0,(yT+yH)/2,0);}
function cintura(g,mat,y,r,h){return mesh(g,new T.CylinderGeometry(r||.52,(r||.52)+.02,h||.1,12),mat,0,y,0);}
function cinturon(g,a,b,y){mesh(g,new T.CylinderGeometry(.54,.56,.09,12),a,0,y,0);mesh(g,new T.BoxGeometry(.12,.07,.04),b,0,y,-.55);}
function pliegues(g,mat,yT,yH,rT,rB,n){for(var i=0;i<n;i++){var an=i/n*Math.PI*2,r=(rT+rB)/2+.015;var m=mesh(g,new T.BoxGeometry(.1,yT-yH,.03),mat,Math.cos(an)*r,(yT+yH)/2,Math.sin(an)*r);m.rotation.y=Math.PI/2-an;}}
function volante(g,mat,y,r,gr){var t=mesh(g,new T.TorusGeometry(r,gr||.06,6,18),mat,0,y,0);t.rotation.x=Math.PI/2;return t;}
function bolsillo(g,mat,x,y){mesh(g,new T.BoxGeometry(.24,.28,.06),mat,x,y,-.57);mesh(g,new T.BoxGeometry(.24,.07,.065),mat,x,y+.14,-.57);}
function botones(g,mat,yT,yH,n){for(var i=0;i<n;i++){var y=yT-(yT-yH)*i/Math.max(1,n-1);mesh(g,new T.SphereGeometry(.035,6,5),mat,0,y,-.56);}}
function piernas(g,c,y0){if(y0<=-.68)return;var s=M(c.piel||0xf1c27d);[-1,1].forEach(function(x){mesh(g,new T.CylinderGeometry(.15,.12,y0+0.7,10),s,x*.21,(y0-0.7)/2,0);});}
function zapato(g,mat,x,est){
  if(est==='bota'){mesh(g,new T.CylinderGeometry(.16,.18,.42,10),mat,x,-.5,0);mesh(g,new T.BoxGeometry(.24,.11,.42),mat,x,-.75,-.04);var p=mesh(g,new T.SphereGeometry(.12,8,6),mat,x,-.75,-.2);p.scale.set(1,.5,1.3);return;}
  if(est==='tacon'){mesh(g,new T.BoxGeometry(.22,.09,.38),mat,x,-.75,-.02);mesh(g,new T.BoxGeometry(.07,.08,.07),mat,x,-.76,.12);return;}
  if(est==='tenis'){mesh(g,new T.BoxGeometry(.24,.06,.42),M(0xffffff),x,-.77,-.02);mesh(g,new T.BoxGeometry(.22,.12,.38),mat,x,-.7,-.02);return;}
  if(est==='sandalia'){mesh(g,new T.BoxGeometry(.24,.05,.4),mat,x,-.775,-.02);mesh(g,new T.BoxGeometry(.22,.03,.08),mat,x,-.74,-.12);mesh(g,new T.BoxGeometry(.22,.03,.08),mat,x,-.74,.08);return;}
  mesh(g,new T.BoxGeometry(.24,.11,.4),mat,x,-.75,-.02);var p2=mesh(g,new T.SphereGeometry(.12,8,6),mat,x,-.75,-.2);p2.scale.set(1,.5,1.3);}
function zapatos(g,mat,est){[-1,1].forEach(function(x){zapato(g,mat,x*.21,est);});}
function conoRajo(g,mat,yT,yH,rT,rB,th0,thL){var mt=mat.clone?mat.clone():mat;mt.side=T.DoubleSide;return mesh(g,new T.CylinderGeometry(rT,rB,yT-yH,12,1,true,th0,thL),mt,0,(yT+yH)/2,0);}
function texCuadros(c){var t=tex(64,32,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.globalAlpha=.55;x.fillStyle=hex(c.ropa2);for(var i=0;i<w;i+=8)x.fillRect(i,0,3,h);for(var j=0;j<h;j+=8)x.fillRect(0,j,w,3);});t.wrapS=t.wrapT=T.RepeatWrapping;return t;}
function texFlores(c){return tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);var cols=[hex(c.ropa2),'#fff','#ffd23c'];for(var i=0;i<14;i++){var px=(i*37)%w,py=(i*23)%h;x.fillStyle=cols[i%3];for(var p=0;p<5;p++){x.beginPath();x.arc(px+5*Math.cos(p*1.26),py+5*Math.sin(p*1.26),4,0,7);x.fill();}x.fillStyle='#2a8a3a';x.fillRect(px+6,py+4,5,3);}});}
function texPuntos(c){return tex(64,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var i=0;i<4;i++)for(var j=0;j<4;j++){x.beginPath();x.arc(8+i*16,8+j*16,4,0,7);x.fill();}});}
function texRayas(c){return tex(64,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var j=0;j<h;j+=16)x.fillRect(0,j,w,6);});}
function texDegradado(c){return tex(64,64,function(x,w,h){var gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,hex(c.ropa));gr.addColorStop(1,hex(c.ropa2));x.fillStyle=gr;x.fillRect(0,0,w,h);});}
function texAnimal(c){return tex(128,64,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);x.lineWidth=2;for(var i=0;i<16;i++){var px=(i*53)%w,py=(i*29)%h;x.beginPath();x.ellipse(px,py,7,4,i,0,7);x.stroke();}});}
function texLentejuelas(c){return tex(64,64,function(x,w,h){x.fillStyle='#222226';x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var i=0;i<6;i++)for(var j=0;j<6;j++){x.beginPath();x.arc(5+i*11,5+j*11,3,0,7);x.fill();}});}
function texCrochet(c){return tex(64,64,function(x,w,h){x.fillStyle=hex(c.ropa2);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa);for(var i=0;i<8;i++)for(var j=0;j<8;j++){if((i+j)%2)x.fillRect(i*8+1,j*8+1,6,6);}});}
var DENIM=0x4a6fa5;

/* ---- 1-13 ---- */
F('falda_plisada','Falda plisada',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.25,.5,.6);pliegues(g,a,.12,-.25,.5,.6,12);piernas(g,c,-.25);zapatos(g,b);});
F('falda_plisada_larga','Falda plisada larga',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.58,.5,.68);pliegues(g,a,.12,-.58,.5,.68,14);piernas(g,c,-.58);zapatos(g,b);});
F('falda_tubo','Falda tubo',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.45,.5,.52);piernas(g,c,-.45);zapatos(g,b);});
F('falda_tubo_larga','Falda tubo larga',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.6,.5,.53);piernas(g,c,-.6);zapatos(g,b);});
F('falda_acampanada','Falda acampanada',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.45,.5,.75);piernas(g,c,-.45);zapatos(g,b);});
F('falda_acampanada_larga','Falda acampanada larga',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.6,.5,.85);piernas(g,c,-.6);zapatos(g,b,'bota');});
F('falda_corta','Falda corta',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.22,.5,.58);piernas(g,c,-.22);zapatos(g,b,'tenis');});
F('falda_larga','Falda larga',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.76,.5,.62);piernas(g,c,-.76);zapatos(g,b);});
F('falda_volantes','Falda con volantes',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.3,.5,.6);volante(g,b,-.05,.58);volante(g,b,-.18,.62);volante(g,b,-.3,.66);piernas(g,c,-.3);zapatos(g,b);});
F('falda_volantes_larga','Falda con volantes larga',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.58,.5,.66);volante(g,b,-.1,.6);volante(g,b,-.28,.66);volante(g,b,-.45,.7);volante(g,b,-.58,.74);piernas(g,c,-.58);zapatos(g,b);});
F('falda_mezclilla','Falda de mezclilla',function(g,c,a,b){var d=M(DENIM);cintura(g,d,.12);cono(g,d,.12,-.45,.5,.6);mesh(g,new T.CylinderGeometry(.6,.61,.03,12),M(0x6a8fc5),0,-.44,0);piernas(g,c,-.45);zapatos(g,b,'tenis');});
F('falda_mezclilla_botonada','Falda de mezclilla con botones',function(g,c,a,b){var d=M(DENIM);cintura(g,d,.12);cono(g,d,.12,-.5,.5,.58);botones(g,M(0xd4af37),.08,-.46,5);piernas(g,c,-.5);zapatos(g,b);});
F('falda_escocesa','Falda escocesa',function(g,c,a,b){var m=M(0xffffff,{map:texCuadros(c)});cintura(g,a,.12);cono(g,m,.12,-.45,.5,.62);pliegues(g,m,.12,-.45,.5,.62,10);cinturon(g,a,b,.12);piernas(g,c,-.45);zapatos(g,b);});

/* ---- 14-30 ---- */
F('falda_bolsillos','Falda con bolsillos',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.4,.5,.62);bolsillo(g,a,-.2,-.15);bolsillo(g,a,.2,-.15);piernas(g,c,-.4);zapatos(g,b);});
F('falda_cinturon','Falda con cinturón',function(g,c,a,b){cono(g,a,.12,-.45,.5,.62);cinturon(g,a,b,.12);piernas(g,c,-.45);zapatos(g,b);});
F('falda_botones','Falda con botones',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.58,.5,.55);botones(g,b,.08,-.54,6);piernas(g,c,-.58);zapatos(g,b);});
F('falda_cuero','Falda de cuero',function(g,c,a,b){var k=M(0x222226,{roughness:.35,metalness:.2});cintura(g,k,.12);cono(g,k,.12,-.42,.5,.56);piernas(g,c,-.42);zapatos(g,b,'bota');});
F('falda_tul','Falda de tul',function(g,c,a,b){var t1=M(c.ropa,{transparent:true,opacity:.45}),t2=M(c.ropa2,{transparent:true,opacity:.35});cintura(g,a,.12);cono(g,t1,.12,-.5,.5,.7);cono(g,t2,.12,-.58,.5,.78);piernas(g,c,-.58);zapatos(g,b);});
F('falda_globo','Falda globo',function(g,c,a,b){cintura(g,a,.12);var s=mesh(g,new T.SphereGeometry(.55,12,10),a,0,-.15,0);s.scale.set(1,.78,1);piernas(g,c,-.5);zapatos(g,b);});
F('falda_sirena','Falda sirena',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.35,.5,.52);cono(g,a,-.35,-.58,.52,.8);piernas(g,c,-.58);zapatos(g,b,'tacon');});
F('falda_asimetrica','Falda asimétrica',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.35,.5,.68);var p=mesh(g,new T.BoxGeometry(.34,.34,.04),a,.3,-.48,-.2);p.rotation.z=-.2;piernas(g,c,-.35);zapatos(g,b);});
F('falda_abertura','Falda con abertura',function(g,c,a,b){var s=M(c.piel||0xf1c27d);cintura(g,a,.12);cono(g,s,.12,-.5,.46,.56);conoRajo(g,a,.12,-.5,.5,.6,Math.PI+.35,Math.PI*2-.7);piernas(g,c,-.5);zapatos(g,b,'tacon');});
F('falda_flores','Falda de flores',function(g,c,a,b){var m=M(0xffffff,{map:texFlores(c)});cintura(g,a,.12);cono(g,m,.12,-.45,.5,.7);piernas(g,c,-.45);zapatos(g,b);});
F('falda_puntos','Falda de puntos',function(g,c,a,b){var m=M(0xffffff,{map:texPuntos(c)});cintura(g,a,.12);cono(g,m,.12,-.4,.5,.64);piernas(g,c,-.4);zapatos(g,b);});
F('falda_rayas','Falda a rayas',function(g,c,a,b){var m=M(0xffffff,{map:texRayas(c)});cintura(g,a,.12);cono(g,m,.12,-.45,.5,.68);piernas(g,c,-.45);zapatos(g,b);});
F('falda_cuadros','Falda a cuadros',function(g,c,a,b){var m=M(0xffffff,{map:texCuadros(c)});cintura(g,a,.12);cono(g,m,.12,-.45,.5,.62);pliegues(g,m,.12,-.45,.5,.62,8);piernas(g,c,-.45);zapatos(g,b);});
F('falda_lapiz','Falda lápiz',function(g,c,a,b){var s=M(c.piel||0xf1c27d);cintura(g,a,.12);cono(g,s,.12,-.5,.46,.5);conoRajo(g,a,.12,-.5,.5,.52,.35,Math.PI*2-.7);piernas(g,c,-.5);zapatos(g,b,'tacon');});
F('falda_campana','Falda campana',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.5,.5,.95);piernas(g,c,-.5);zapatos(g,b);});
F('falda_pantalon','Falda pantalón',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.3,.5,.66);[-1,1].forEach(function(x){mesh(g,new T.CylinderGeometry(.24,.26,.35,10),a,x*.22,-.47,0);});piernas(g,c,-.6);zapatos(g,b);});
F('falda_skater','Falda skater',function(g,c,a,b){cintura(g,b,.12);cono(g,a,.12,-.28,.5,.72);piernas(g,c,-.28);zapatos(g,b,'tenis');});

/* ---- 31-45 ---- */
F('falda_plisada_corta','Falda plisada corta con cinturón',function(g,c,a,b){cono(g,a,.12,-.22,.5,.58);pliegues(g,a,.12,-.22,.5,.58,12);cinturon(g,a,b,.12);piernas(g,c,-.22);zapatos(g,b);});
F('falda_jeans_corta','Falda jeans corta',function(g,c,a,b){var d=M(DENIM);cintura(g,d,.12);cono(g,d,.12,-.28,.5,.6);volante(g,M(0x6a8fc5),-.27,.6,.03);piernas(g,c,-.28);zapatos(g,b,'tenis');});
F('falda_saten','Falda de satén',function(g,c,a,b){var s=M(c.ropa,{roughness:.3});cintura(g,s,.12);cono(g,s,.12,-.55,.5,.66);piernas(g,c,-.55);zapatos(g,b,'tacon');});
F('falda_terciopelo','Falda de terciopelo',function(g,c,a,b){var v=M(c.ropa,{roughness:1});cintura(g,v,.12);cono(g,v,.12,-.6,.5,.64);piernas(g,c,-.6);zapatos(g,b);});
F('falda_lentejuelas','Falda de lentejuelas',function(g,c,a,b){var m=M(0xffffff,{map:texLentejuelas(c),metalness:.4,roughness:.4});cintura(g,a,.12);cono(g,m,.12,-.45,.5,.62);piernas(g,c,-.45);zapatos(g,b,'tacon');});
F('falda_papel','Falda de cintura fruncida',function(g,c,a,b){volante(g,a,.14,.52,.05);cinturon(g,a,b,.14);cono(g,a,.1,-.45,.55,.7);piernas(g,c,-.45);zapatos(g,b);});
F('falda_cintura_alta','Falda de cintura alta',function(g,c,a,b){cintura(g,a,.16,.53,.18);cono(g,a,.1,-.45,.5,.62);cinturon(g,a,b,.2);piernas(g,c,-.45);zapatos(g,b);});
F('falda_cintura_baja','Falda de cintura baja',function(g,c,a,b){cintura(g,a,0,.53,.08);cono(g,a,.1,-.4,.52,.62);piernas(g,c,-.4);zapatos(g,b);});
F('falda_petalos','Falda de pétalos',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.35,.5,.58);for(var i=0;i<8;i++){var an=i/8*Math.PI*2;var p=mesh(g,new T.ConeGeometry(.17,.34,6),i%2?a:b,Math.cos(an)*.5,-.18,Math.sin(an)*.5);p.rotation.z=Math.cos(an)*.5;p.rotation.x=-Math.sin(an)*.5;}piernas(g,c,-.4);zapatos(g,b);});
F('falda_capas','Falda de capas',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.12,.5,.6);cono(g,b,-.12,-.32,.6,.68);cono(g,a,-.32,-.5,.68,.78);piernas(g,c,-.5);zapatos(g,b);});
F('falda_burbuja','Falda burbuja',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.35,.5,.75);cono(g,a,-.35,-.55,.75,.55);mesh(g,new T.CylinderGeometry(.56,.58,.08,12),b,0,-.52,0);piernas(g,c,-.5);zapatos(g,b);});
F('falda_trapecio','Falda trapecio',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.5,.48,.78);piernas(g,c,-.5);zapatos(g,b);});
F('falda_recta_abierta','Falda recta con aberturas laterales',function(g,c,a,b){var s=M(c.piel||0xf1c27d);cintura(g,a,.12);cono(g,s,.12,-.5,.46,.5);conoRajo(g,a,.12,-.5,.5,.52,Math.PI-.9,1.8);conoRajo(g,a,.12,-.5,.5,.52,-.9,1.8);piernas(g,c,-.5);zapatos(g,b);});
F('falda_deportiva','Falda deportiva',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.32,.5,.6);[-1,1].forEach(function(x){mesh(g,new T.BoxGeometry(.05,.4,.03),b,x*.55,-.1,0);});var t=mesh(g,new T.TorusGeometry(.4,.02,4,14),b,0,.12,0);t.rotation.x=Math.PI/2;mesh(g,new T.BoxGeometry(.03,.16,.02),b,.06,.02,-.53);mesh(g,new T.BoxGeometry(.03,.16,.02),b,-.06,.02,-.53);piernas(g,c,-.32);zapatos(g,b,'tenis');});
F('falda_cargo','Falda cargo',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.45,.5,.62);[-1,1].forEach(function(x){mesh(g,new T.BoxGeometry(.1,.28,.3),a,x*.56,-.2,0);mesh(g,new T.BoxGeometry(.11,.07,.31),b,x*.56,-.07,0);});piernas(g,c,-.45);zapatos(g,b,'bota');});

/* ---- 46-52 ---- */
F('falda_crochet','Falda de crochet',function(g,c,a,b){var m=M(0xffffff,{map:texCrochet(c)});cintura(g,a,.12);cono(g,m,.12,-.45,.5,.64);volante(g,b,-.44,.64,.04);piernas(g,c,-.45);zapatos(g,b,'sandalia');});
F('falda_animal_print','Falda animal print',function(g,c,a,b){var m=M(0xffffff,{map:texAnimal(c)});cintura(g,a,.12);cono(g,m,.12,-.45,.5,.66);piernas(g,c,-.45);zapatos(g,b);});
F('falda_degradado','Falda degradado',function(g,c,a,b){var m=M(0xffffff,{map:texDegradado(c)});cintura(g,a,.12);cono(g,m,.12,-.5,.5,.66);piernas(g,c,-.5);zapatos(g,b);});
F('falda_bordada','Falda bordada',function(g,c,a,b){var m=M(0xffffff,{map:texFlores(c)});cintura(g,b,.12);cono(g,m,.12,-.45,.5,.64);mesh(g,new T.CylinderGeometry(.64,.65,.08,12),M(0xffffff,{map:texFlores(c)}),0,-.42,0);piernas(g,c,-.45);zapatos(g,b);});
F('falda_kilt','Falda kilt',function(g,c,a,b){var m=M(0xffffff,{map:texCuadros(c)});cintura(g,a,.12);cono(g,m,.12,-.45,.5,.62);pliegues(g,m,.12,-.45,.5,.62,10);[-.1,-.3].forEach(function(y){mesh(g,new T.BoxGeometry(.7,.05,.03),M(0x222226),0,y,-.55);mesh(g,new T.BoxGeometry(.07,.09,.04),M(0xd4af37),.18,y,-.56);});piernas(g,c,-.45);zapatos(g,b);});
F('falda_hawaiana','Falda hawaiana',function(g,c,a,b){var m=M(0xffffff,{map:texFlores(c)});cintura(g,a,.12);cono(g,m,.12,-.4,.5,.72);volante(g,b,-.38,.72,.05);piernas(g,c,-.4);zapatos(g,b,'sandalia');});
F('falda_oficina','Falda de oficina',function(g,c,a,b){cintura(g,a,.12);cono(g,a,.12,-.5,.5,.52);cinturon(g,a,b,.12);bolsillo(g,a,-.2,-.2);bolsillo(g,a,.2,-.2);piernas(g,c,-.5);zapatos(g,b,'tacon');});
window.CATALOGO_FALDAS=L;
})();
