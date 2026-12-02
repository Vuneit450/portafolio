(function(){
var T=THREE, PI=Math.PI;
function M(c){return new T.MeshStandardMaterial({color:c,roughness:.8,flatShading:true});}
function G(){return new T.Group();}
function at(g,x,y,z,rx,ry,rz,s){if(s!==undefined)g.scale.set(s[0],s[1],s[2]);g.translate?0:0;return g;}
// geometry transform helper
function X(geo,x,y,z,rx,ry,rz,sx,sy,sz){var m=new T.Matrix4(),q=new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0));
 m.compose(new T.Vector3(x||0,y||0,z||0),q,new T.Vector3(sx||1,sy||sx||1,sz||sx||1));geo.applyMatrix4(m);return geo;}
function merge(list){var pos=[],nor=[];list.forEach(function(g){g=g.index?g.toNonIndexed():g;pos.push.apply(pos,g.attributes.position.array);nor.push.apply(nor,g.attributes.normal.array);});
 var b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(pos,3));b.setAttribute('normal',new T.Float32BufferAttribute(nor,3));return b;}
function mesh(g,geo,c){var m=new T.Mesh(geo,M(c));g.add(m);return m;}
// pieces
function capG(r,th){return new T.SphereGeometry(r||.67,14,6,0,2*PI,0,th||1.0);}          // top cap, bottom edge y=r*cos(th)
function backG(r,th,e){e=e||0.35;return new T.SphereGeometry(r||.67,12,7,-e,PI+2*e,0,th||2.2);} // back/side shell (z>0 side)
function ballG(r,x,y,z){return X(new T.SphereGeometry(r,6,4),x,y,z);}

function base(c,th,bt){var g=G();mesh(g,capG(.67,th||1.0),c.pelo);mesh(g,backG(.66,bt||2.0),c.pelo);return g;}
function fringe(c,g,h,tilt){mesh(g,X(new T.SphereGeometry(.69,12,3,PI*1.2,PI*0.6,0.85,0.35)),c.pelo);return g;}
function strand(r1,r2,len){return new T.CylinderGeometry(r1,r2,len,6);}
var L=[];
function add(id,nom,b){L.push({id:id,nom:nom,cat:'pelo',ancla:'cabeza',build:b});}

add('rapado','Rapado',function(c){var g=G();mesh(g,capG(.635,1.1),c.pelo);mesh(g,backG(.633,1.9,.2),c.pelo);return g;});
add('corto_clasico','Corto clásico',function(c){return base(c,1.05,1.9);});
add('copete','Copete',function(c){var g=base(c,1.0,1.9);mesh(g,X(new T.SphereGeometry(.3,8,5),0,.62,-.25,-.5,0,0,1,.7,1.3),c.pelo);return g;});
add('fleco_recto','Fleco recto',function(c){var g=base(c,1.0,2.1);mesh(g,X(new T.BoxGeometry(.9,.16,.22),0,.38,-.5,-.35),c.pelo);return g;});
add('de_lado','Peinado de lado',function(c){var g=base(c,1.0,2.0);mesh(g,X(new T.SphereGeometry(.34,8,5),-.22,.5,-.38,0,0,.5,1.2,.55,.9),c.pelo);mesh(g,X(new T.BoxGeometry(.18,.2,.18),.48,.32,-.38),c.pelo);return g;});
add('raya_medio','Raya en medio',function(c){var g=base(c,1.0,2.2);
 mesh(g,merge([X(new T.SphereGeometry(.3,8,5),-.28,.46,-.36,0,0,-.6,1.1,.55,.8),X(new T.SphereGeometry(.3,8,5),.28,.46,-.36,0,0,.6,1.1,.55,.8)]),c.pelo);
 mesh(g,merge([X(strand(.14,.1,.7),-.6,-.05,-.1),X(strand(.14,.1,.7),.6,-.05,-.1)]),c.pelo);return g;});
function curls(r,n,rad,thMax,inc){var a=[];for(var i=0;i<n;i++){var th=Math.acos(1-2*(i+.5)/n),ph=i*2.39996;var x=Math.sin(th)*Math.cos(ph),y=Math.cos(th),z=Math.sin(th)*Math.sin(ph);
 if(th>thMax)continue; if(z<-.2&&y<.5&&!inc)continue; a.push(ballG(r,x*rad,y*rad,z*rad));}return merge(a);}
add('rizado','Chino / rizado',function(c){var g=G();mesh(g,capG(.64,1.1),c.pelo);mesh(g,backG(.63,1.9),c.pelo);mesh(g,curls(.17,40,.68,2.0),c.pelo);return g;});
add('afro','Afro',function(c){var g=G();mesh(g,capG(.7,1.1),c.pelo);mesh(g,backG(.7,2.1),c.pelo);var q=curls(.32,30,.82,2.1);X(q,0,.12,.08);mesh(g,q,c.pelo);return g;});
add('rastas','Rastas',function(c){var g=base(c,1.05,1.9);var a=[];for(var i=0;i<11;i++){var ph=-.25+i*(PI+.5)/10;var x=Math.cos(ph)*.62,z=Math.sin(ph)*.62;
 if(z<-.1&&Math.abs(x)<.5)continue;a.push(X(strand(.07,.06,.9),x*1.05,-.35,z*1.05+.05,z*.25,0,-x*.25));}mesh(g,merge(a),c.pelo);return g;});
add('trenzas','Trenzas',function(c){var g=base(c,1.0,2.0);var a=[];[-1,1].forEach(function(s){for(var k=0;k<5;k++)a.push(ballG(.11-.008*k,s*.58,-.1-k*.17,.25));a.push(ballG(.07,s*.58,-.95,.25));});mesh(g,merge(a),c.pelo);return g;});
add('coleta_alta','Coleta alta',function(c){var g=base(c,1.05,1.9);mesh(g,merge([X(new T.CylinderGeometry(.1,.1,.12,8),0,.55,.45,1.0),X(new T.ConeGeometry(.2,.8,8),0,.25,.78,PI-.5)]),c.pelo);return g;});
add('chongo','Chongo / bun',function(c){var g=base(c,1.05,1.9);mesh(g,X(new T.SphereGeometry(.26,10,7),0,.62,.32),c.pelo);return g;});
add('dos_chongos','Dos chongos',function(c){var g=base(c,1.05,1.9);mesh(g,merge([X(new T.SphereGeometry(.22,10,7),-.45,.55,.1),X(new T.SphereGeometry(.22,10,7),.45,.55,.1)]),c.pelo);return g;});
add('largo_lacio','Largo lacio',function(c){var g=base(c,1.0,2.0);mesh(g,X(new T.CylinderGeometry(.66,.62,1.1,14,1,true,PI*1.3,PI*1.4),0,-.55,.02),c.pelo).material.side=T.DoubleSide;
 mesh(g,merge([X(new T.BoxGeometry(.16,1.2,.25),-.6,-.4,-.15),X(new T.BoxGeometry(.16,1.2,.25),.6,-.4,-.15)]),c.pelo);return g;});
add('largo_ondulado','Largo ondulado',function(c){var g=base(c,1.0,2.0);var a=[];for(var k=0;k<3;k++){for(var i=0;i<9;i++){var ph=-.3+i*(PI+.6)/8,x=Math.cos(ph)*.62,z=Math.sin(ph)*.62+.05;
 if(z<-.05&&Math.abs(x)<.45)continue;a.push(ballG(.2,x+(k%2?.04:-.04),-.1-k*.3,z));}}mesh(g,merge(a),c.pelo);return g;});
add('bob','Bob',function(c){var g=base(c,1.0,2.0);var cy=new T.CylinderGeometry(.7,.74,.55,14,1,true,PI*1.3,PI*1.4);X(cy,0,-.05,.0);mesh(g,cy,c.pelo).material.side=T.DoubleSide;mesh(g,X(new T.BoxGeometry(.8,.13,.2),0,.4,-.5,-.4),c.pelo);return g;});
add('mohicano','Mohicano',function(c){var g=G();mesh(g,capG(.63,1.1),c.pelo);var a=[];for(var i=0;i<5;i++){var t=-.5+i*.45;a.push(X(new T.ConeGeometry(.1,.4,4),0,Math.cos(t)*.75,Math.sin(t)*.75,t));}mesh(g,merge(a),c.pelo);return g;});
add('puntas','Puntas / spiky',function(c){var g=base(c,1.0,1.9);var a=[];for(var i=0;i<11;i++){var th=.15+(i%3)*.35,ph=i*2.4;var n=new T.Vector3(Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph));
 var cg=new T.ConeGeometry(.12,.38,4);cg.translate(0,.19,0);cg.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),n)));cg.translate(n.x*.6,n.y*.6,n.z*.6);a.push(cg);}mesh(g,merge(a),c.pelo);return g;});
add('media_melena','Media melena',function(c){var g=base(c,1.0,2.1);var cy=new T.CylinderGeometry(.68,.72,.75,14,1,true,PI*1.3,PI*1.4);X(cy,0,-.3,.0);mesh(g,cy,c.pelo).material.side=T.DoubleSide;return g;});
add('mullet','Mullet',function(c){var g=base(c,1.0,1.9);mesh(g,X(new T.BoxGeometry(.6,.6,.25),0,-.5,.55,.2),c.pelo);return g;});
add('cola_baja','Cola de caballo baja',function(c){var g=base(c,1.05,2.0);mesh(g,merge([X(new T.SphereGeometry(.12,8,5),0,-.25,.66),X(new T.CylinderGeometry(.14,.06,.7,8),0,-.65,.72,.15)]),c.pelo);return g;});
add('calvo_barba','Calvo con barba',function(c){var g=G();mesh(g,new T.SphereGeometry(.645,12,4,-.1,PI+.2,1.3,.6),c.pelo);mesh(g,beard(),c.pelo);return g;});
function beard(){var s=new T.SphereGeometry(.67,12,5,PI*1.08,PI*0.84,1.95,.75);return s;} // under face (y<-.35)
add('barba_completa','Barba completa',function(c){var g=G();mesh(g,beard(),c.pelo);mesh(g,merge([X(new T.BoxGeometry(.13,.5,.25),-.6,-.2,-.1),X(new T.BoxGeometry(.13,.5,.25),.6,-.2,-.1)]),c.pelo);return g;});
add('barba_candado','Barba candado',function(c){var g=G();mesh(g,X(new T.SphereGeometry(.67,8,3,PI*1.35,PI*.3,2.05,.6)),c.pelo);return g;});
add('barba_bigote','Bigote',function(c){var g=G();mesh(g,X(new T.BoxGeometry(.34,.07,.08),0,-.2,-.67,0,0,0),c.pelo);return g;});
window.CATALOGO_PELO=L;
})();
