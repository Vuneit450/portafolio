(function(){
var T=THREE;
function M(col,o){var m=new T.MeshStandardMaterial({color:col,roughness:.8,flatShading:true});if(o)for(var k in o)m[k]=o[k];return m;}
function mesh(g,m,x,y,z){var o=new T.Mesh(g,m);o.position.set(x||0,y||0,z||0);return o;}
function G(){return new T.Group();}
function hex(c){return '#'+('000000'+c.toString(16)).slice(-6);}
function tex(w,h,draw){var cv=document.createElement('canvas');cv.width=w;cv.height=h;var x=cv.getContext('2d');draw(x,w,h);var t=new T.CanvasTexture(cv);t.magFilter=T.NearestFilter;return t;}
var L=[];
var ORO=0xd4af37, NEGRO=0x1a1a1a;
// aro alrededor del cuello (cuello en y≈1.08-1.18, radio ~.35)
function aro(g,mat,y,r,tube){var m=mesh(new T.TorusGeometry(r||.4,tube||.1,6,16),mat,0,y,0);m.rotation.x=Math.PI/2;g.add(m);return m;}
// cola colgando al frente (-z)
function cola(g,mat,w,h,x,y,z,rx,rz){var m=mesh(new T.BoxGeometry(w,h,.07),mat,x,y,z);m.rotation.set(rx||0,0,rz||0);g.add(m);return m;}
// flecos al final de una cola
function fleco(g,mat,x,y,z,n){for(var i=0;i<n;i++){g.add(mesh(new T.BoxGeometry(.03,.12,.03),mat,x-.08+i*(.16/Math.max(1,n-1)),y,z));}}
// nudo al frente
function nudo(g,mat,x,y,z){g.add(mesh(new T.SphereGeometry(.09,8,6),mat,x,y,z));}
// lazo / moño
function lazo(g,mat,x,y,z){[-1,1].forEach(function(s){var m=mesh(new T.ConeGeometry(.09,.22,4),mat,x+s*.11,y,z);g.add(m);m.rotation.z=s*Math.PI/2;m.rotation.y=Math.PI/4;});g.add(mesh(new T.SphereGeometry(.05,8,6),mat,x,y,z));}
// textura de rayas verticales
function texRayas(c1,c2){var t=tex(64,16,function(x,w,h){x.fillStyle=hex(c1);x.fillRect(0,0,w,h);x.fillStyle=hex(c2);for(var i=0;i<w;i+=12)x.fillRect(i,0,5,h);});t.wrapS=T.RepeatWrapping;t.repeat.set(2,1);return t;}
// textura de cuadros
function texCuadros(c1,c2){var t=tex(32,16,function(x,w,h){x.fillStyle=hex(c1);x.fillRect(0,0,w,h);x.globalAlpha=.6;x.fillStyle=hex(c2);for(var i=0;i<w;i+=8)x.fillRect(i,0,3,h);for(var j=0;j<h;j+=8)x.fillRect(0,j,w,3);});t.wrapS=T.RepeatWrapping;t.repeat.set(2,1);return t;}
function B(id,nom,fn){L.push({id:id,nom:nom,cat:'bufanda',ancla:'persona',build:function(c){var g=G();fn(g,c,M(c.ropa),M(c.ropa2));return g;}});}

B('bufanda_lana','Bufanda de lana',function(g,c,a,b){aro(g,a,1.1,.4,.11);cola(g,a,.2,.5,.18,.82,-.47);fleco(g,b,.18,.55,-.47,5);});
B('bufanda_lana_larga','Bufanda larga',function(g,c,a,b){aro(g,a,1.1,.4,.11);cola(g,a,.2,.85,.18,.62,-.47);fleco(g,b,.18,.18,-.47,5);});
B('bufanda_lana_corta','Bufanda corta',function(g,c,a,b){aro(g,a,1.1,.4,.11);cola(g,a,.2,.28,.18,.95,-.47);});
B('bufanda_flecos','Bufanda con flecos',function(g,c,a,b){aro(g,a,1.1,.4,.11);cola(g,a,.22,.55,.18,.8,-.47);fleco(g,b,.18,.5,-.47,7);fleco(g,b,-.18,.5,-.47,0);});
B('bufanda_rayas','Bufanda a rayas',function(g,c,a,b){var t=texRayas(c.ropa,c.ropa2);aro(g,M(0xffffff,{map:t}),1.1,.4,.11);cola(g,M(0xffffff,{map:t}),.2,.55,.18,.8,-.47);fleco(g,b,.18,.5,-.47,5);});
B('bufanda_cuadros','Bufanda a cuadros',function(g,c,a,b){var t=texCuadros(c.ropa,c.ropa2);aro(g,M(0xffffff,{map:t}),1.1,.4,.11);cola(g,M(0xffffff,{map:t}),.2,.55,.18,.8,-.47);});
B('bufanda_infinita','Bufanda infinita',function(g,c,a,b){aro(g,a,1.06,.42,.13);aro(g,b,1.18,.38,.07);});
B('bufanda_doble_vuelta','Doble vuelta',function(g,c,a,b){aro(g,a,1.04,.42,.1);aro(g,a,1.18,.36,.09);cola(g,b,.16,.4,.18,.85,-.47);});
B('bufanda_nudo','Bufanda con nudo',function(g,c,a,b){aro(g,a,1.1,.4,.11);nudo(g,a,0,1.02,-.48);cola(g,a,.18,.35,.1,.82,-.47,-.1,.12);cola(g,a,.18,.3,-.08,.85,-.47,.08,-.1);});
B('bufanda_lazo','Bufanda con lazo',function(g,c,a,b){aro(g,a,1.1,.4,.11);lazo(g,b,0,1.0,-.48);cola(g,a,.16,.35,.12,.82,-.47,0,.15);});
B('bufanda_un_lado','Bufanda de un lado',function(g,c,a,b){aro(g,a,1.1,.4,.11);cola(g,a,.2,.6,.32,.78,-.42,0,.25);});
B('bufanda_dos_colas','Bufanda de dos colas',function(g,c,a,b){aro(g,a,1.1,.4,.11);cola(g,a,.16,.5,.2,.82,-.47,0,.12);cola(g,a,.16,.45,-.2,.84,-.47,0,-.12);fleco(g,b,.2,.55,-.47,4);fleco(g,b,-.2,.6,-.47,4);});
B('bufanda_pompones','Bufanda con pompones',function(g,c,a,b){aro(g,a,1.1,.4,.11);cola(g,a,.2,.5,.18,.82,-.47);g.add(mesh(new T.SphereGeometry(.07,8,6),b,.18,.55,-.47));g.add(mesh(new T.SphereGeometry(.06,8,6),b,-.18,.6,-.47));});
B('bufanda_borlas','Bufanda con borlas',function(g,c,a,b){aro(g,a,1.1,.4,.11);cola(g,a,.2,.5,.18,.82,-.47);for(var i=-2;i<=2;i++){g.add(mesh(new T.CylinderGeometry(.015,.03,.14,6),b,.18+i*.05,.42,-.47));}});
B('bufanda_capucha','Bufanda con capucha',function(g,c,a,b){aro(g,a,1.1,.4,.11);var h=mesh(new T.SphereGeometry(.72,14,7,0,Math.PI*2,0,Math.PI*.55),a,0,1.65,0);g.add(h);cola(g,a,.18,.45,.18,.82,-.47);});
B('bufanda_chal','Chal sobre hombros',function(g,c,a,b){var s=mesh(new T.CylinderGeometry(.42,.72,.5,12,1,true),a,0,.95,0);g.add(s);s.material.side=T.DoubleSide;aro(g,b,1.16,.4,.07);});
B('bufanda_panuelo','Pañuelo al cuello',function(g,c,a,b){var t=mesh(new T.ConeGeometry(.3,.5,4),a,0,.82,-.4);g.add(t);t.rotation.x=Math.PI;t.rotation.y=Math.PI/4;t.scale.z=.4;nudo(g,b,0,1.08,-.46);});
B('bufanda_panuelo_lazo','Pañuelo con lazo',function(g,c,a,b){var t=mesh(new T.ConeGeometry(.28,.45,4),a,0,.85,-.4);g.add(t);t.rotation.x=Math.PI;t.rotation.y=Math.PI/4;t.scale.z=.4;lazo(g,b,0,1.06,-.46);});
B('bufanda_cuello_alto','Cuello alto grueso',function(g,c,a,b){aro(g,a,1.05,.42,.17);aro(g,a,1.22,.38,.1);});
B('bufanda_trenzada','Trenzada',function(g,c,a,b){for(var i=0;i<3;i++){var t=mesh(new T.TorusGeometry(.4,.05,6,18),i%2?a:b,0,1.08+i*.06,0);g.add(t);t.rotation.x=Math.PI/2;t.rotation.y=i*.5;}cola(g,a,.18,.5,.18,.82,-.47);});
B('bufanda_punto_grueso','De punto grueso',function(g,c,a,b){aro(g,a,1.08,.44,.16);cola(g,a,.26,.55,.18,.78,-.47);fleco(g,b,.18,.48,-.47,5);});
B('bufanda_punto_fino','De punto fino',function(g,c,a,b){aro(g,a,1.1,.38,.06);cola(g,a,.14,.45,.18,.85,-.47);});
B('bufanda_arcoiris','Arcoíris',function(g,c,a,b){var cols=[0xe63946,0xf4842c,0xffd23c,0x2a9d3a,0x3a86ff,0x9b5de5];for(var i=0;i<12;i++){var an=i/12*Math.PI*2;var m=mesh(new T.BoxGeometry(.22,.16,.1),M(cols[i%6]),Math.cos(an)*.4,1.1,Math.sin(an)*.4);g.add(m);m.rotation.y=-an;}cola(g,M(cols[0]),.18,.5,.18,.82,-.47);});
B('bufanda_brillante','Brillante dorada',function(g,c,a,b){aro(g,M(ORO,{metalness:.7,roughness:.25}),1.1,.4,.1);cola(g,M(ORO,{metalness:.7,roughness:.25}),.18,.5,.18,.82,-.47);});
B('bufanda_piel','De piel',function(g,c,a,b){aro(g,M(0xf0ead8),1.1,.42,.13);for(var i=0;i<12;i++){var an=i/12*Math.PI*2;g.add(mesh(new T.SphereGeometry(.05,6,5),M(0xffffff),Math.cos(an)*.42,1.22,Math.sin(an)*.42));}cola(g,M(0xf0ead8),.22,.5,.18,.8,-.47);});
B('bufanda_plumas','De plumas',function(g,c,a,b){aro(g,a,1.1,.4,.11);for(var i=0;i<10;i++){var an=i/10*Math.PI*2;var m=mesh(new T.BoxGeometry(.04,.22,.02),b,Math.cos(an)*.48,1.18,Math.sin(an)*.48);g.add(m);m.rotation.z=.4;m.rotation.y=-an;}});
B('bufanda_perlas','De perlas',function(g,c,a,b){for(var i=0;i<16;i++){var an=i/16*Math.PI*2;g.add(mesh(new T.SphereGeometry(.045,8,6),M(0xffffff,{roughness:.3}),Math.cos(an)*.42,1.1,Math.sin(an)*.42));}cola(g,a,.14,.4,.18,.85,-.47);});
B('bufanda_estrellas','Con estrellas',function(g,c,a,b){aro(g,a,1.1,.4,.11);for(var i=0;i<6;i++){var an=i/6*Math.PI*2;var s=mesh(new T.OctahedronGeometry(.05),M(ORO),Math.cos(an)*.48,1.0,Math.sin(an)*.48);g.add(s);}});
B('bufanda_corazones','Con corazones',function(g,c,a,b){aro(g,a,1.1,.4,.11);for(var i=0;i<5;i++){var an=i/5*Math.PI*2;g.add(mesh(new T.SphereGeometry(.05,8,6),M(0xe63946),Math.cos(an)*.48,1.02,Math.sin(an)*.48));}});
B('bufanda_deportiva','Deportiva',function(g,c,a,b){aro(g,a,1.1,.38,.07);cola(g,a,.16,.5,.18,.82,-.47);g.add(mesh(new T.BoxGeometry(.16,.05,.08),b,.18,.62,-.47));g.add(mesh(new T.BoxGeometry(.16,.05,.08),b,.18,.55,-.47));});
B('bufanda_viento','Ondeando al viento',function(g,c,a,b){aro(g,a,1.1,.4,.11);cola(g,a,.2,.6,.35,.85,-.3,.5,.5);});
B('bufanda_corta_cuello','Banda corta al cuello',function(g,c,a,b){aro(g,a,1.12,.38,.09);});
B('bufanda_asimetrica','Asimétrica',function(g,c,a,b){aro(g,a,1.1,.4,.11);cola(g,a,.18,.7,.2,.72,-.47);cola(g,a,.16,.3,-.18,.92,-.47);});
B('bufanda_bolsillo','Con bolsillo',function(g,c,a,b){aro(g,a,1.1,.4,.11);cola(g,a,.2,.5,.18,.82,-.47);g.add(mesh(new T.BoxGeometry(.14,.12,.09),b,.18,.68,-.5));});
B('bufanda_capucha_orejas','Capucha con orejas',function(g,c,a,b){aro(g,a,1.1,.4,.11);g.add(mesh(new T.SphereGeometry(.72,14,7,0,Math.PI*2,0,Math.PI*.55),a,0,1.65,0));[-1,1].forEach(function(s){var m=mesh(new T.ConeGeometry(.12,.3,4),a,s*.3,2.25,0);g.add(m);m.rotation.z=-s*.3;});cola(g,a,.18,.45,.18,.82,-.47);});
B('bufanda_manta','Manta grande',function(g,c,a,b){aro(g,a,1.08,.46,.14);cola(g,a,.3,.7,.18,.72,-.47);fleco(g,b,.18,.35,-.47,7);});
B('bufanda_seda','De seda',function(g,c,a,b){aro(g,M(c.ropa,{roughness:.25,metalness:.15}),1.1,.4,.1);cola(g,M(c.ropa,{roughness:.25,metalness:.15}),.2,.55,.18,.8,-.47);});
B('bufanda_lino','De lino',function(g,c,a,b){aro(g,M(0xf5f0e1),1.1,.38,.08);cola(g,M(0xf5f0e1),.18,.5,.18,.82,-.47);});
B('bufanda_dije','Con dije',function(g,c,a,b){aro(g,a,1.1,.4,.11);var d=mesh(new T.OctahedronGeometry(.07),M(ORO),0,.88,-.5);g.add(d);});
B('bufanda_cascabel','Con cascabeles',function(g,c,a,b){aro(g,a,1.1,.4,.11);for(var i=0;i<6;i++){var an=i/6*Math.PI*2;g.add(mesh(new T.SphereGeometry(.04,8,6),M(ORO),Math.cos(an)*.46,1.0,Math.sin(an)*.46));}});
B('bufanda_rayas_gruesas','Rayas gruesas',function(g,c,a,b){var t=tex(64,16,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var i=0;i<w;i+=24)x.fillRect(i,0,11,h);});t.wrapS=T.RepeatWrapping;t.repeat.set(2,1);aro(g,M(0xffffff,{map:t}),1.1,.4,.11);cola(g,M(0xffffff,{map:t}),.2,.55,.18,.8,-.47);});
B('bufanda_rayas_finas','Rayas finas',function(g,c,a,b){var t=tex(64,16,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var i=0;i<w;i+=6)x.fillRect(i,0,2,h);});t.wrapS=T.RepeatWrapping;t.repeat.set(2,1);aro(g,M(0xffffff,{map:t}),1.1,.4,.11);cola(g,M(0xffffff,{map:t}),.2,.55,.18,.8,-.47);});
B('bufanda_cuadros_grandes','Cuadros grandes',function(g,c,a,b){var t=tex(32,16,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.globalAlpha=.6;x.fillStyle=hex(c.ropa2);for(var i=0;i<w;i+=16)x.fillRect(i,0,6,h);for(var j=0;j<h;j+=16)x.fillRect(0,j,w,6);});t.wrapS=T.RepeatWrapping;t.repeat.set(2,1);aro(g,M(0xffffff,{map:t}),1.1,.4,.11);cola(g,M(0xffffff,{map:t}),.2,.55,.18,.8,-.47);});
B('bufanda_degradado','Degradado',function(g,c,a,b){var t=tex(64,16,function(x,w,h){var gr=x.createLinearGradient(0,0,w,0);gr.addColorStop(0,hex(c.ropa));gr.addColorStop(1,hex(c.ropa2));x.fillStyle=gr;x.fillRect(0,0,w,h);});aro(g,M(0xffffff,{map:t}),1.1,.4,.11);cola(g,M(0xffffff,{map:t}),.2,.55,.18,.8,-.47);});
B('bufanda_flores','Con flores',function(g,c,a,b){aro(g,a,1.1,.4,.11);for(var i=0;i<6;i++){var an=i/6*Math.PI*2;g.add(mesh(new T.IcosahedronGeometry(.05,0),i%2?b:M(0xffd700),Math.cos(an)*.48,1.12,Math.sin(an)*.48));}cola(g,a,.18,.5,.18,.82,-.47);});
B('bufanda_lunares','De lunares',function(g,c,a,b){var t=tex(64,32,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.fillStyle=hex(c.ropa2);for(var i=0;i<8;i++)for(var j=0;j<4;j++){x.beginPath();x.arc(8+i*8,8+j*8,3,0,7);x.fill();}});t.wrapS=T.RepeatWrapping;t.repeat.set(2,1);aro(g,M(0xffffff,{map:t}),1.1,.4,.11);cola(g,M(0xffffff,{map:t}),.2,.55,.18,.8,-.47);});
B('bufanda_zigzag','Zigzag',function(g,c,a,b){var t=tex(64,16,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.strokeStyle=hex(c.ropa2);x.lineWidth=3;x.beginPath();for(var i=0;i<=w;i+=8){x.lineTo(i,(i/8)%2?2:14);}x.stroke();});t.wrapS=T.RepeatWrapping;t.repeat.set(2,1);aro(g,M(0xffffff,{map:t}),1.1,.4,.11);cola(g,M(0xffffff,{map:t}),.2,.55,.18,.8,-.47);});
B('bufanda_volantes','Con volantes',function(g,c,a,b){aro(g,a,1.1,.4,.11);for(var i=0;i<12;i++){var an=i/12*Math.PI*2;g.add(mesh(new T.SphereGeometry(.045,6,5),b,Math.cos(an)*.48,1.0,Math.sin(an)*.48));}cola(g,a,.2,.5,.18,.82,-.47);});
B('bufanda_torzal','Torzal',function(g,c,a,b){for(var i=0;i<2;i++){var t=mesh(new T.TorusGeometry(.4,.07,6,18),i?a:b,0,1.08+i*.07,0);g.add(t);t.rotation.x=Math.PI/2;t.rotation.y=i*1.2;}cola(g,a,.18,.5,.18,.82,-.47);});
B('bufanda_gorro','Con gorro integrado',function(g,c,a,b){aro(g,a,1.1,.4,.11);g.add(mesh(new T.SphereGeometry(.68,14,7,0,Math.PI*2,0,Math.PI*.42),a,0,1.7,0));g.add(mesh(new T.CylinderGeometry(.63,.65,.14,16),b,0,1.98,0));g.add(mesh(new T.SphereGeometry(.13,8,6),b,0,2.42,0));});
B('bufanda_doble_color','Doble color',function(g,c,a,b){aro(g,a,1.1,.4,.11);cola(g,b,.2,.55,.18,.8,-.47);fleco(g,a,.18,.5,-.47,5);});
B('bufanda_broche','Con broche',function(g,c,a,b){aro(g,a,1.1,.4,.11);g.add(mesh(new T.CylinderGeometry(.08,.08,.03,10),M(ORO),-.2,.95,-.45,Math.PI/2+.12));g.add(mesh(new T.SphereGeometry(.035,8,6),M(0xe63946),-.2,.95,-.48));cola(g,a,.2,.5,.18,.82,-.47);});
B('bufanda_invierno','De invierno gruesa',function(g,c,a,b){aro(g,a,1.06,.46,.17);aro(g,a,1.24,.4,.1);cola(g,a,.26,.7,.18,.72,-.47);g.add(mesh(new T.SphereGeometry(.08,8,6),b,.18,.35,-.47));});
B('bufanda_primavera','Primavera ligera',function(g,c,a,b){aro(g,M(0xfff2f2),1.1,.38,.06);cola(g,M(0xffe3f0),.14,.4,.18,.88,-.47);});
B('bufanda_rayas_diagonal','Rayas diagonales',function(g,c,a,b){var t=tex(64,16,function(x,w,h){x.fillStyle=hex(c.ropa);x.fillRect(0,0,w,h);x.strokeStyle=hex(c.ropa2);x.lineWidth=4;x.beginPath();for(var i=-h;i<w+h;i+=12){x.moveTo(i,0);x.lineTo(i+12,h);}x.stroke();});t.wrapS=T.RepeatWrapping;t.repeat.set(2,1);aro(g,M(0xffffff,{map:t}),1.1,.4,.11);cola(g,M(0xffffff,{map:t}),.2,.55,.18,.8,-.47);});
window.CATALOGO_BUFANDAS=L;
})();
