(function(){
var T=THREE;
function M(c){return new T.MeshStandardMaterial({color:c,roughness:.8});}
function G(){return new T.Group();}
function mesh(g,geo,c,x,y,z,rx,ry,rz){var m=new T.Mesh(geo,c.isMaterial?c:M(c));m.position.set(x||0,y||0,z||0);m.rotation.set(rx||0,ry||0,rz||0);g.add(m);return m;}
function box(g,w,h,d,c,x,y,z,rx,ry,rz){return mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);}
function cyl(g,rt,rb,h,s,c,x,y,z,rx,ry,rz){return mesh(g,new T.CylinderGeometry(rt,rb,h,s),c,x,y,z,rx,ry,rz);}
function tor(g,r,t,c,x,y,z,rx,ry,rz,arc,seg){return mesh(g,new T.TorusGeometry(r,t,6,seg||16,arc||Math.PI*2),c,x,y,z,rx,ry,rz);}
function sph(g,r,c,x,y,z,ws,hs){return mesh(g,new T.SphereGeometry(r,ws||8,hs||6),c,x,y,z);}
var EY=.02,EZ=-.68;
// lentes: dos aros + puente
function aros(c,mk,col,lens){var g=G(),m=M(col);var lm=lens?new T.MeshStandardMaterial({color:lens,roughness:.3,transparent:true,opacity:.75}):null;
 [-.2,.2].forEach(function(x){mk(g,m,x,lm);});box(g,.1,.025,.025,m,0,EY+.03,EZ);
 box(g,.03,.03,.5,m,-.37,EY+.03,EZ+.25);box(g,.03,.03,.5,m,.37,EY+.03,EZ+.25);return g;}
function redondo(r,t){return function(g,m,x,lm){tor(g,r,t,m,x,EY,EZ);if(lm)mesh(g,new T.CircleGeometry(r,12),lm,x,EY,EZ+.005,0,Math.PI);};}
function cuadro(w,h,t){return function(g,m,x,lm){var s=new T.Shape();s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);s.lineTo(w/2,h/2);s.lineTo(-w/2,h/2);var hl=new T.Path();hl.moveTo(-w/2+t,-h/2+t);hl.lineTo(-w/2+t,h/2-t);hl.lineTo(w/2-t,h/2-t);hl.lineTo(w/2-t,-h/2+t);s.holes.push(hl);
 mesh(g,new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:false}),m,x,EY,EZ-.015);if(lm)box(g,w-t,h-t,.005,lm,x,EY,EZ+.02);};}
var L=[
{id:'lentes_redondos',nom:'Lentes redondos',b:function(c){return aros(c,redondo(.13,.018),0x333333);}},
{id:'lentes_cuadrados',nom:'Lentes cuadrados',b:function(c){return aros(c,cuadro(.28,.2,.035),0x222222);}},
{id:'lentes_pasta',nom:'Lentes de pasta gruesa',b:function(c){return aros(c,cuadro(.3,.22,.06),c.ropa);}},
{id:'lentes_sol',nom:'Lentes de sol',b:function(c){return aros(c,cuadro(.3,.2,.03),0x111111,0x111111);}},
{id:'lentes_aviador',nom:'Lentes aviador',b:function(c){return aros(c,function(g,m,x,lm){var t=tor(g,.13,.014,m,x,EY-.01,EZ);t.scale.set(1.1,.9,1);var l=mesh(g,new T.CircleGeometry(.13,12),lm,x,EY-.01,EZ+.005,0,Math.PI);l.scale.set(1.1,.9,1);},0xd4af37,0x5a4a2a);}},
{id:'lentes_gato',nom:'Lentes ojo de gato',b:function(c){var g=aros(c,cuadro(.28,.17,.04),c.ropa2);var m=M(c.ropa2);box(g,.1,.05,.03,m,-.33,EY+.1,EZ,0,0,.5);box(g,.1,.05,.03,m,.33,EY+.1,EZ,0,0,-.5);return g;}},
{id:'monoculo',nom:'Monóculo',b:function(c){var g=G(),m=M(0xd4af37);tor(g,.14,.02,m,.2,EY,EZ);var s=new T.Mesh(new T.CylinderGeometry(.006,.006,.6,4),m);s.position.set(.33,-.27,EZ+.04);s.rotation.z=.4;g.add(s);return g;}},
{id:'goggles',nom:'Goggles / visor',b:function(c){var g=G();var lm=new T.MeshStandardMaterial({color:0x66ccff,roughness:.2,transparent:true,opacity:.6});
 var v=mesh(g,new T.CylinderGeometry(.66,.66,.24,20,1,true,Math.PI*.7,Math.PI*.6),lm,0,EY,0);
 var bd=mesh(g,new T.CylinderGeometry(.64,.64,.1,20,1,true,-Math.PI*.3,Math.PI*1.6),c.ropa,0,EY,0);
 box(g,.06,.26,.06,0x444444,-.5,EY,-.42,0,.9);box(g,.06,.26,.06,0x444444,.5,EY,-.42,0,-.9);return g;}}
];
// sombreros (cab coords; top of head y=.62)
function brim(g,r,c,y){return cyl(g,r,r,.04,16,c,0,y,0);}
var S=[
{id:'gorra',nom:'Gorra',b:function(c){var g=G();mesh(g,new T.SphereGeometry(.65,14,7,0,Math.PI*2,0,Math.PI*.45),c.ropa,0,.05,0);box(g,.6,.03,.35,c.ropa2,0,.43,-.65,-.15);sph(g,.05,c.ropa2,0,.7,0);return g;}},
{id:'gorra_reves',nom:'Gorra al revés',b:function(c){var g=G();mesh(g,new T.SphereGeometry(.65,14,7,0,Math.PI*2,0,Math.PI*.45),c.ropa,0,.05,0);box(g,.6,.03,.35,c.ropa2,0,.43,.65,.15);sph(g,.05,c.ropa2,0,.7,0);return g;}},
{id:'beanie',nom:'Gorro tejido',b:function(c){var g=G();mesh(g,new T.SphereGeometry(.67,14,7,0,Math.PI*2,0,Math.PI*.42),c.ropa,0,.05,0);cyl(g,.63,.65,.14,16,c.ropa2,0,.33,0,-.0);sph(g,.13,c.ropa2,0,.75,0);return g;}},
{id:'vaquero',nom:'Sombrero vaquero',b:function(c){var g=G();var b=brim(g,1.0,0x8b5a2b,.42);b.scale.set(1,1,.85);cyl(g,.42,.5,.4,12,0x8b5a2b,0,.62,0);cyl(g,.5,.5,.07,12,0x3a2414,0,.46,0);var r=tor(g,.75,.05,0x8b5a2b,0,.47,0,Math.PI/2);r.scale.set(1.3,.95,1);return g;}},
{id:'fedora',nom:'Fedora',b:function(c){var g=G();brim(g,.85,c.ropa,.45);cyl(g,.4,.5,.38,12,c.ropa,0,.64,0);cyl(g,.51,.51,.08,12,c.ropa2,0,.49,0);box(g,.25,.05,.15,c.ropa,0,.82,0);return g;}},
{id:'boina',nom:'Boina',b:function(c){var g=G();var s=sph(g,.6,c.ropa,.08,.58,0,14,7);s.scale.set(1.1,.35,1.05);s.rotation.z=-.15;cyl(g,.02,.03,.08,5,c.ropa,.08,.8,0);return g;}},
{id:'copa',nom:'Sombrero de copa',b:function(c){var g=G();brim(g,.75,0x1a1a1a,.47);cyl(g,.42,.42,.75,14,0x1a1a1a,0,.86,0);cyl(g,.43,.43,.12,14,c.ropa,0,.56,0);return g;}},
{id:'casco',nom:'Casco de constructor',b:function(c){var g=G(),y=0xf5c518;mesh(g,new T.SphereGeometry(.68,14,7,0,Math.PI*2,0,Math.PI/2),y,0,.18,0);var b=brim(g,.78,y,.2);b.scale.set(1,1,1.05);box(g,.12,.08,1.2,y,0,.85,0);return g;}},
{id:'chef',nom:'Gorro de chef',b:function(c){var g=G(),w=0xffffff;cyl(g,.55,.6,.4,14,w,0,.55,0);var s=sph(g,.6,w,0,.95,0,12,8);s.scale.set(1.05,.65,1.05);sph(g,.3,w,-.3,1.05,0);sph(g,.3,w,.3,1.05,0);return g;}},
{id:'orejas_gato',nom:'Diadema orejas de gato',b:function(c){var g=G();tor(g,.64,.035,0x222222,0,0,.05,0,0,0,Math.PI);
 [-1,1].forEach(function(s){var e=cyl(g,0,.17,.3,4,c.ropa,s*.33,.6,0,0,Math.PI/4,-s*.45);var i=cyl(g,0,.1,.18,4,0xffb6c1,s*.33,.6,-.06,0,Math.PI/4,-s*.45);});return g;}},
{id:'paja',nom:'Sombrero de paja',b:function(c){var g=G(),p=0xe8c872;brim(g,1.0,p,.43);var s=mesh(g,new T.SphereGeometry(.5,12,6,0,Math.PI*2,0,Math.PI/2),p,0,.43,0);s.scale.y=.85;cyl(g,.51,.51,.08,12,0xcc2222,0,.48,0);return g;}},
{id:'corona_flores',nom:'Corona de flores',b:function(c){var g=G();var r=tor(g,.55,.04,0x3a8a3a,0,.38,0,Math.PI/2);var cols=[c.ropa,c.ropa2,0xffffff,0xffd700];
 var geo=new T.IcosahedronGeometry(.08,0);var ms=cols.map(M);
 // fusionamos flores por color en 4 grupos de mallas instanciadas (InstancedMesh)
 for(var k=0;k<4;k++){var im=new T.InstancedMesh(geo,ms[k],3);var d=new T.Object3D();for(var j=0;j<3;j++){var a=(k*3+j)/12*Math.PI*2;d.position.set(Math.cos(a)*.55,.4,Math.sin(a)*.55);d.updateMatrix();im.setMatrixAt(j,d.matrix);}g.add(im);}return g;}}
];
// accesorios
var A=[
{id:'aretes',nom:'Aretes',a:'cabeza',b:function(c){var g=G(),m=M(0xd4af37);sph(g,.06,m,-.62,-.12,-.05);sph(g,.06,m,.62,-.12,-.05);sph(g,.04,c.ropa,-.62,-.22,-.05);sph(g,.04,c.ropa,.62,-.22,-.05);return g;}},
{id:'bufanda',nom:'Bufanda',a:'persona',b:function(c){var g=G();var t=tor(g,.4,.11,c.ropa,0,1.08,0,Math.PI/2,0,0,null,14);box(g,.2,.5,.08,c.ropa,.18,.85,-.47,-.1,0,.1);box(g,.2,.06,.085,c.ropa2,.18,.66,-.49,-.1,0,.1);return g;}},
{id:'corbata_mono',nom:'Corbata de moño',a:'persona',b:function(c){var g=G();cyl(g,0,.1,.18,4,c.ropa2,-.09,1.0,-.46,0,0,-Math.PI/2);cyl(g,0,.1,.18,4,c.ropa2,.09,1.0,-.46,0,0,Math.PI/2);box(g,.06,.06,.05,c.ropa,0,1.0,-.47);return g;}},
{id:'collar',nom:'Collar',a:'persona',b:function(c){var g=G();var t=tor(g,.36,.025,0xd4af37,0,1.06,-.02,Math.PI/2+.35);var p=sph(g,.06,c.ropa2,0,.93,-.44,6,5);return g;}},
{id:'mochila',nom:'Mochila',a:'persona',b:function(c){var g=G();box(g,.6,.65,.28,c.ropa,0,.65,.6);box(g,.45,.25,.1,c.ropa2,0,.5,.78);box(g,.07,.04,.95,c.ropa2,-.25,1.05,.05);box(g,.07,.04,.95,c.ropa2,.25,1.05,.05);return g;}},
{id:'gafete',nom:'Gafete colgante',a:'persona',b:function(c){var g=G();tor(g,.38,.015,c.ropa,0,1.04,-.07,Math.PI/2+.5);box(g,.02,.2,.02,c.ropa,0,.86,-.49);box(g,.2,.26,.02,0xffffff,0,.66,-.51,-.12);box(g,.16,.05,.025,c.ropa2,0,.74,-.52,-.12);return g;}},
{id:'audifonos',nom:'Audífonos grandes',a:'cabeza',b:function(c){var g=G();tor(g,.68,.05,0x333333,0,0,0,0,0,0,Math.PI);[-1,1].forEach(function(s){cyl(g,.2,.2,.14,12,c.ropa,s*.67,0,0,0,0,Math.PI/2);});return g;}},
{id:'cubrebocas',nom:'Cubrebocas',a:'cabeza',b:function(c){var g=G();var m=new T.MeshStandardMaterial({color:0xbfe3ff,roughness:.8,side:T.DoubleSide});mesh(g,new T.SphereGeometry(.645,12,4,Math.PI*1.2,Math.PI*.6,Math.PI*.53,Math.PI*.22),m);return g;}},
{id:'pin',nom:'Pin / broche',a:'persona',b:function(c){var g=G();cyl(g,.08,.08,.03,10,c.ropa2,.22,.85,-.45,Math.PI/2+.12);sph(g,.035,0xffd700,.22,.85,-.48,6,4);return g;}},
{id:'reloj',nom:'Reloj de pulsera',a:'persona',b:function(c){var g=G();tor(g,.075,.025,c.ropa,-.5,.32,0,Math.PI/2,0,0,null,10);cyl(g,.06,.06,.04,10,0xdddddd,-.5,.32,-.09,Math.PI/2);return g;}},
{id:'bandana',nom:'Bandana',a:'cabeza',b:function(c){var g=G();mesh(g,new T.SphereGeometry(.64,14,6,0,Math.PI*2,0,Math.PI*.38),c.ropa,0,.02,0);var k=sph(g,.08,c.ropa,0,.25,.6);box(g,.12,.22,.03,c.ropa,.06,.08,.66,0,0,.3);return g;}}
];
var out=[];
L.forEach(function(o){out.push({id:o.id,nom:o.nom,cat:'lentes',ancla:'cabeza',build:o.b});});
S.forEach(function(o){out.push({id:o.id,nom:o.nom,cat:'sombrero',ancla:'cabeza',build:o.b});});
A.forEach(function(o){out.push({id:o.id,nom:o.nom,cat:'accesorio',ancla:o.a,build:o.b});});
window.CATALOGO_ACC=out;
})();
