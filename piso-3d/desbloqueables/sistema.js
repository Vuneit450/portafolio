/* SISTEMA DE OBJETOS DESBLOQUEABLES POR CAMPAÑA — piso 3D simulador.
   Idea de Jonathan (2026-12-02): que se vea VISUALMENTE qué campaña va mejor.
   La isla de la campaña líder se ve más rica: más objetos, más grandes (escala),
   más brillantes (oro) y con animación. La 2ª y 3ª se ven bien pero menos; del
   4º lugar en adelante la isla queda pelada, solo con lo que gane por umbral.
   Diseño (de los tycoon: el nivel cambia el ASPECTO, no solo un número):
   - NIVEL por RANK (relativo): 1º → Oro (3), 2º → Plata (2), 3º → Bronce (1),
     4º+ → 0. Con TOPE por puntaje: si el líder va flojo (puntaje < 0,7) su nivel
     se capa a Plata, y si < 0,5 a Bronce. El oro de verdad se gana, no se regala.
   - UMBRALES por KPI (absoluto, se suman a cualquier nivel): KPI en meta →
     letrero #1 flotante; todas las misiones → cofre del tesoro; FCR ≥ 90 → faro;
     NPS ≥ +50 → árbol dorado; abandono ≤ 5 % → planta dorada; TMO en meta →
     campana. Cada uno con su motivo, visible en el Centro de mando.
   - SLOTS: las islas del piso tienen escritorios en casi todo el interior
     (rejilla desde z=-d/2+2,6); solo las franjas delantera y trasera están
     libres. Por eso los objetos van en 8 anclas base (F1, FC, F4, B1, B2, BC,
     B3, B4) + suelo (alfombra/podio) + aire (globos, letrero, banderines) +
     REPISA: los objetos por umbral van en una repisa fuera del borde derecho
     de la isla (el hueco de 1,5 u entre islas), en fila, para no tapar escritorios.
   Uso:
     var zonas = DESBLOQUEABLES_CAMPANA.adaptadorInter(DATA); // o TikTok/TP/GMF
     var plan  = DESBLOQUEABLES_CAMPANA.planIslas(zonas);
     DESBLOQUEABLES_CAMPANA.instanciar(plan, islas, {THREE:THREE, mundo:mundo,
       ANIM:ANIM, catalogo:CATALOGO_DESBLOQUEABLES});
   `islas` es el arreglo que construye el layout del piso: cada isla
   {k, w, d, cx, cz, color}. `plan` se casa con él por `clave` (isla.k).
   NO toca el código AV2- de personaje: los desbloqueos se calculan del KPI en
   vivo en cada carga, no se guardan por asesor. */
(function(){
var NIVELES={
  3:{nom:'Oro',color:'#ffc83d',escala:1.25},
  2:{nom:'Plata',color:'#dfe6ee',escala:1.0},
  1:{nom:'Bronce',color:'#c47b3a',escala:0.8},
  0:{nom:'Sin nivel',color:null,escala:1}
};
/* Sets por nivel: {id del catálogo, slot}. Los slots base son 8; el suelo y el
   aire son capas aparte (no chocan con la base). */
var SETS={
  3:[{id:'desbloqueable_arco_triunfo',slot:'FC'},
     {id:'desbloqueable_trofeo_oro',slot:'F1'},
     {id:'desbloqueable_copa_oro',slot:'F4'},
     {id:'desbloqueable_bandera_oro',slot:'B1'},
     {id:'desbloqueable_corona_isla',slot:'B2'},
     {id:'desbloqueable_estrella_dorada',slot:'BC'},
     {id:'desbloqueable_fuente_dorada',slot:'B3'},
     {id:'desbloqueable_estandarte_oro',slot:'B4'},
     {id:'desbloqueable_alfombra_roja',slot:'SUELO_FC'}],
  2:[{id:'desbloqueable_medalla_gigante',slot:'FC'},
     {id:'desbloqueable_trofeo_plata',slot:'F1'},
     {id:'desbloqueable_copa_plata',slot:'F4'},
     {id:'desbloqueable_bandera_plata',slot:'B1'},
     {id:'desbloqueable_planta_plateada',slot:'B2'},
     {id:'desbloqueable_medalla_plata',slot:'BC'},
     {id:'desbloqueable_cofre_plata',slot:'B3'},
     {id:'desbloqueable_estandarte_plata',slot:'B4'},
     {id:'desbloqueable_alfombra_azul',slot:'SUELO_FC'}],
  1:[{id:'desbloqueable_trofeo_bronce',slot:'F1'},
     {id:'desbloqueable_copa_bronce',slot:'F4'},
     {id:'desbloqueable_bandera_bronce',slot:'B1'},
     {id:'desbloqueable_planta_bronce',slot:'B2'},
     {id:'desbloqueable_medalla_bronce',slot:'BC'},
     {id:'desbloqueable_cofre_bronce',slot:'B3'}],
  0:[]
};
/* Reglas por umbral. `slot` fijo o 'REPISA' (fila fuera del borde derecho).
   `cuando(z)` recibe la zona normalizada (ver planIslas). */
var UMBRALES=[
  {id:'desbloqueable_globo_dorado',slot:'AIRE1',
   cuando:function(z){return z.rank===0&&z.nivel===3;},motivo:'1er lugar del tablero con nivel Oro'},
  {id:'desbloqueable_globo_plata',slot:'AIRE1',
   cuando:function(z){return z.rank===1&&z.nivel===2;},motivo:'2º lugar del tablero con nivel Plata'},
  {id:'desbloqueable_letrero_lider',slot:'AIRE2',
   cuando:function(z){return z.kpi!=null&&z.kpiMeta!=null&&z.kpi>=z.kpiMeta;},motivo:'KPI principal en meta o más'},
  {id:'desbloqueable_banderin_cadena',slot:'AIRE_FRENTE',
   cuando:function(z){return z.nivel>=1;},motivo:'Isla con nivel (top 3)'},
  {id:'desbloqueable_podium',slot:'SUELO_FC',
   cuando:function(z){return z.rank===0;},motivo:'1er lugar del tablero'},
  {id:'desbloqueable_cofre_tesoro',slot:'REPISA',
   cuando:function(z){return z.misionesOk!=null&&z.misionesTotales>0&&z.misionesOk>=z.misionesTotales;},motivo:'Todas las misiones de equipo cumplidas'},
  {id:'desbloqueable_corona_laurel',slot:'REPISA',
   cuando:function(z){return z.rank===0&&z.misionesOk!=null&&z.misionesTotales>0&&z.misionesOk>=z.misionesTotales;},motivo:'Líder con todas las misiones'},
  {id:'desbloqueable_escudo_campeon',slot:'REPISA',
   cuando:function(z){return z.rank===0&&z.kpi!=null&&z.kpiMeta!=null&&z.kpi>=z.kpiMeta;},motivo:'Líder en meta'},
  {id:'desbloqueable_llama_victoria',slot:'REPISA',
   cuando:function(z){return z.rank===0;},motivo:'1er lugar del tablero'},
  {id:'desbloqueable_faro_dorado',slot:'REPISA',
   cuando:function(z){return z.secundarios.fcr!=null&&z.secundarios.fcr>=90;},motivo:'FCR ≥ 90 %'},
  {id:'desbloqueable_arbol_dorado',slot:'REPISA',
   cuando:function(z){return z.secundarios.nps!=null&&z.secundarios.nps>=50;},motivo:'NPS ≥ +50'},
  {id:'desbloqueable_planta_dorada',slot:'REPISA',
   cuando:function(z){return z.secundarios.abandono!=null&&z.secundarios.abandono<=5;},motivo:'Abandono ≤ 5 %'},
  {id:'desbloqueable_campana_victoria',slot:'REPISA',
   cuando:function(z){return z.secundarios.tmo!=null&&z.secundarios.tmoMeta!=null&&z.secundarios.tmo<=z.secundarios.tmoMeta;},motivo:'TMO en meta'}
];
/* ---------- REGLA DE ISLAS (2026-12-05, Jonathan 19:47) ----------
   «Cada objeto va en el grupo/isla que más se le acerque por tipo (ropa
   con ropa, tecnología con tecnología, decoración con decoración, etc.),
   para que lo comprado se vea en el piso».
   - La ISLA la decide la cartera (campana_dominante): una por cartera,
     como siempre. El GRUPO es la zona dentro de la isla.
   - El grupo lo decide el TIPO del objeto, nunca `cat` solo (A1: cat=ropa
     lo comparten 5 tipos; A2: peinados mezclaba pelo+barba — resuelto
     #11: barba_ es tipo 'barbas', subzona de Accesorios; A10: cat=lentes
     va en plural). El tipo sale del prefijo del id (o del global
     CATALOGO_*); los 38 originales no tienen tipo y NO entran aquí.
   - Opcionales #11 (Jonathan 21:41): barbas subzona de Accesorios;
     telefono_casco_base como headset (TIPO_POR_ID); 6ª zona 'disfraces'
     para los 13 de disfraz/juguete (GRUPO_POR_ID, sin cambiar su tipo).
   - Los 38 originales NO se tocan: ya salen por SETS/UMBRALES y su
     comportamiento queda byte-idéntico (mismos slots, mismas posiciones).
     La vitrina solo añade los 1.760 del catálogo ampliado, con slot
     REPISA continuando el contador `rep` de los umbrales.
   - Solo se INSTANCIAN los comprados: montarDesbloqueables (index.html)
     filtra z.objetos por las compras 'c:' del equipo; el resto del plan
     queda en z.disponibles y la tienda «Para tu campaña» los ofrece sola.
   - Escala de vitrina: los builds son a escala persona/escritorio (~1u);
     en la repisa se escalan a ~0,9u. Medida real (THREE r128 + Box3,
     muestra de 3 por tipo, mediana; ver medicion-escalas.json en staging):
     escala = 0,9 / mediana. instanciar la multiplica por el nivel. */
var GRUPO_POR_TIPO={
  camisas:'ropa',chalecos:'ropa',chaquetas:'ropa',sudaderas:'ropa',sueteres:'ropa',
  pantalones:'ropa',faldas:'ropa',zapatos:'ropa',bufandas:'ropa',guantes:'ropa',cinturones:'ropa',
  anillos:'accesorios',aretes:'accesorios',collares:'accesorios',pulseras:'accesorios',
  relojes:'accesorios',lentes:'accesorios',diademas:'accesorios',peinados:'accesorios',barbas:'accesorios',mochilas:'accesorios',
  computadoras:'tecnologia',teclados:'tecnologia',mouse:'tecnologia',headsets:'tecnologia',telefonos:'tecnologia',
  escritorios:'muebles',sillas:'muebles',
  tazas:'hogar',botellas:'hogar',termos:'hogar'
};
var GRUPOS_ORDEN=['ropa','accesorios','tecnologia','muebles','hogar','disfraces'];
var GRUPO_NOM={ropa:'Ropa',accesorios:'Accesorios',tecnologia:'Tecnología',muebles:'Muebles',hogar:'Hogar',disfraces:'Disfraces'};
/* OPCIONALES DE ISLAS (2026-12-05, Jonathan 21:41, decisión #11):
   1) barba_* es su propia subzona dentro de Accesorios (tipo 'barbas',
      escala medida 0,75 — ver medicion-escalas-opc.json en staging).
   2) telefono_casco_base («Diadema en base (headset)») se vende como
      headset: TIPO_POR_ID lo fuerza a tipo 'headsets' (sigue en tecnologia).
   3) 6ª zona 'disfraces' para los 13 de disfraz/juguete: GRUPO_POR_ID los
      manda al grupo 'disfraces' sin cambiar su tipo (la escala sigue siendo
      la de su tipo: zapatos 1,32, mouse 3,27, headsets 0,56). */
var TIPO_POR_ID={'telefono_casco_base':'headsets'};
var GRUPO_POR_ID={
  zapato_payaso:'disfraces',zapato_elfo:'disfraces',zapato_ortopedico:'disfraces',
  mouse_gato:'disfraces',mouse_coche:'disfraces',mouse_huevo:'disfraces',
  mouse_piedra:'disfraces',mouse_anillo:'disfraces',
  headset_gato:'disfraces',headset_cuernos:'disfraces',headset_corona_luces:'disfraces',
  headset_militar:'disfraces',headset_espacial:'disfraces'};
var SUBZONA_NOM={barbas:'Barbas'};
/* Prefijo del id (singular) -> tipo. barba_ es su propio tipo 'barbas'
   (subzona de Accesorios, #11); telefono_casco_base va por TIPO_POR_ID. */
var TIPO_POR_PREFIJO={anillo:'anillos',arete:'aretes',botella:'botellas',
  bufanda:'bufandas',camisa:'camisas',chaleco:'chalecos',chaqueta:'chaquetas',
  cinturon:'cinturones',collar:'collares',computadora:'computadoras',
  diadema:'diademas',escritorio:'escritorios',falda:'faldas',guante:'guantes',
  headset:'headsets',lente:'lentes',mochila:'mochilas',mouse:'mouse',
  pantalon:'pantalones',peinado:'peinados',barba:'barbas',pulsera:'pulseras',
  reloj:'relojes',silla:'sillas',sudadera:'sudaderas',sueter:'sueteres',
  taza:'tazas',teclado:'teclados',telefono:'telefonos',termo:'termos',zapato:'zapatos'};
function tipoDeId(id){return TIPO_POR_ID[id]||TIPO_POR_PREFIJO[(id||'').split('_')[0]]||null;}
function grupoDeId(id){if(GRUPO_POR_ID[id])return GRUPO_POR_ID[id];var t=tipoDeId(id);return t?GRUPO_POR_TIPO[t]:null;}
var ESCALA_POR_TIPO={anillos:4.29,aretes:0.67,barbas:0.75,botellas:1.76,bufandas:0.88,
  camisas:0.66,chalecos:0.69,chaquetas:0.64,cinturones:0.73,collares:1.08,
  computadoras:0.7,diademas:0.65,escritorios:0.37,faldas:0.75,guantes:0.67,
  headsets:0.56,lentes:1.17,mochilas:0.72,mouse:3.27,pantalones:0.78,
  peinados:0.69,pulseras:4.07,relojes:3.27,sillas:0.55,sudaderas:0.62,
  sueteres:0.65,tazas:2.61,teclados:0.74,telefonos:1.41,termos:1.73,zapatos:1.32};
/* Vitrina del catálogo, ordenada por (grupo, id) para que cada grupo quede
   junto en la repisa. Excluye los desbloqueable_* (ya van por SETS/UMBRALES)
   y cualquier id sin grupo. Con caché: el catálogo no cambia tras la carga
   y planIslas se llama en cada refresco de datos. */
var _vitrinaCache=null;
function vitrinaCatalogo(){
  var cat=window.CATALOGO_DESBLOQUEABLES||[];
  var primero=cat[0]&&cat[0].id, ultimo=cat.length?cat[cat.length-1].id:null;
  if(_vitrinaCache&&_vitrinaCache.n===cat.length&&_vitrinaCache.primero===primero&&_vitrinaCache.ultimo===ultimo)return _vitrinaCache.lista;
  var lista=[];
  cat.forEach(function(o){
    if(!o||!o.id||o.id.indexOf('desbloqueable_')===0)return;
    var tipo=tipoDeId(o.id), grupo=grupoDeId(o.id);
    if(!grupo)return;
    lista.push({id:o.id,nom:o.nom||o.id,grupo:grupo,tipo:tipo,escala:ESCALA_POR_TIPO[tipo]||1});
  });
  lista.sort(function(a,b){
    var ga=GRUPOS_ORDEN.indexOf(a.grupo), gb=GRUPOS_ORDEN.indexOf(b.grupo);
    if(ga!==gb)return ga-gb;
    return a.id<b.id?-1:a.id>b.id?1:0;
  });
  _vitrinaCache={n:cat.length,primero:primero,ultimo:ultimo,lista:lista};
  return lista;
}
function puntajeDe(z){
  if(z.kpi==null||z.kpiMeta==null||z.kpiMeta<=0)return 0;
  /* Sin tope en 1: un NS 100 debe rankear por encima de un NS 97,4 aunque
     ambos estén por encima de la meta (antes el tope los empataba y el
     desempate por volumen decidía mal). >1 = por encima de meta. */
  return Math.max(0,z.kpi/z.kpiMeta);
}
function nivelDe(rank,puntaje){
  var n=rank===0?3:rank===1?2:rank===2?1:0;
  if(puntaje<0.5)n=Math.min(n,1);
  else if(puntaje<0.7)n=Math.min(n,2);
  return n;
}
/* Anclas de una isla. isla: {cx,cz,w,d}. Los escritorios ocupan el interior
   (primera fila en z=-d/2+2,6; última en z=+d/2-3,6; columnas desde x=-w/2+1,6),
   así que las anclas base van en las franjas delantera (z=-d/2+1,0) y trasera
   (z=+d/2-1,2). La repisa va fuera del borde derecho (hueco de 1,5 u entre islas). */
function slotsDe(isla){
  var cx=isla.cx,cz=isla.cz,w=isla.w,d=isla.d;
  var zF=cz-d/2+1.0, zB=cz+d/2-1.2, xL=cx-w/2+1.2, xR=cx+w/2-1.2;
  return {
    F1:[xL,0,zF], FC:[cx,0,zF], F4:[xR,0,zF],
    B1:[xL,0,zB], B2:[cx-w/6,0,zB], BC:[cx,0,zB], B3:[cx+w/6,0,zB], B4:[xR,0,zB],
    SUELO_FC:[cx,0.06,zF], AIRE1:[cx,6.5,cz], AIRE2:[cx+2.5,5.0,cz],
    AIRE_FRENTE:[cx,3.6,zF]
  };
}
function repisaPos(isla,i){
  var x=isla.cx+isla.w/2+0.75, z=isla.cz+isla.d/2-1.2-i*1.5;
  if(i>=5){x=isla.cx-isla.w/2-0.75; z=isla.cz+isla.d/2-1.2-(i-5)*1.5;}
  return [x,0,z];
}

/* Zona normalizada de entrada a planIslas:
   {clave, nombre, kpi, kpiMeta, secundarios:{tmo,tmoMeta,abandono,nps,fcr,...},
    volumen, misionesOk, misionesTotales} */
function planIslas(zonas,opts){
  opts=opts||{};
  var zs=zonas.map(function(z){
    var c={clave:z.clave,nombre:z.nombre||z.clave,kpi:z.kpi,kpiMeta:z.kpiMeta,
      secundarios:z.secundarios||{},volumen:z.volumen||0,
      misionesOk:(z.misionesOk!=null?z.misionesOk:(opts.misiones&&opts.misiones[z.clave]?opts.misiones[z.clave].ok:null)),
      misionesTotales:(z.misionesTotales!=null?z.misionesTotales:(opts.misiones&&opts.misiones[z.clave]?opts.misiones[z.clave].total:null))};
    c.puntaje=puntajeDe(c); return c;
  });
  zs.sort(function(a,b){
    if(b.puntaje!==a.puntaje)return b.puntaje-a.puntaje;
    if((b.secundarios.desempate||0)!==(a.secundarios.desempate||0))return (b.secundarios.desempate||0)-(a.secundarios.desempate||0);
    return b.volumen-a.volumen;
  });
  return zs.map(function(z,i){
    z.rank=i; z.lugar=i+1; z.nivel=nivelDe(i,z.puntaje); z.nivelNom=NIVELES[z.nivel].nom;
    var cat=window.CATALOGO_DESBLOQUEABLES||[];
    function nom(id){var o=null;cat.forEach(function(x){if(x.id===id)o=x;});return o?o.nom:id;}
    z.objetos=[]; z.desbloqueos=[];
    SETS[z.nivel].forEach(function(p){
      z.objetos.push({id:p.id,nom:nom(p.id),slot:p.slot,origen:'nivel '+z.nivelNom,motivo:'Nivel '+z.nivelNom+' ('+z.lugar+'º lugar)'});
    });
    var rep=0;
    UMBRALES.forEach(function(u){
      var ok=false; try{ok=!!u.cuando(z);}catch(e){ok=false;}
      if(!ok)return;
      var slot=u.slot;
      if(slot==='REPISA'){slot='REPISA_'+(rep++);}
      z.objetos.push({id:u.id,nom:nom(u.id),slot:slot,origen:'umbral',motivo:u.motivo});
      z.desbloqueos.push({id:u.id,nom:nom(u.id),motivo:u.motivo});
    });
    /* REGLA DE ISLAS: la vitrina del catálogo entra al plan con slot
       REPISA y su grupo, ordenada por (grupo, id). Los REPISA_n continúan
       el contador `rep` de los umbrales: son la clave de orden estable del
       plan. La POSICIÓN visible la pone instanciar con un contador corrido
       entre los REPISA que realmente se colocan (ver colocar): con 1.760
       entradas, usar el REPISA_n como posición mandaría lo comprado a
       miles de unidades de su isla. Solo se instancian los comprados (el
       filtro vive en montarDesbloqueables); el resto queda en z.disponibles
       para la tienda. */
    var vit=vitrinaCatalogo();
    vit.forEach(function(v){
      z.objetos.push({id:v.id,nom:v.nom,slot:'REPISA_'+(rep++),origen:'vitrina',
        motivo:'Vitrina · '+GRUPO_NOM[v.grupo]+(SUBZONA_NOM[v.tipo]?' · '+SUBZONA_NOM[v.tipo]:''),grupo:v.grupo,tipo:v.tipo,escala:v.escala});
    });
    z.vitrina=vit.length;
    z.total=z.objetos.length;
    return z;
  });
}
/* Coloca los objetos de un plan en el mundo 3D. ctx: {THREE, mundo, ANIM,
   catalogo, colorIsla(clave)->color}. Devuelve {grupos, anims} y deja un
   registro en window.__DESBLOQ (para depurar: qué hay en cada isla). */
function instanciar(plan,islas,ctx){
  var T=ctx.THREE, mundo=ctx.mundo, ANIM=ctx.ANIM||[], cat=ctx.catalogo||[];
  var porId={}; cat.forEach(function(o){porId[o.id]=o;});
  var out={grupos:[],anims:0,porIsla:{}};
  plan.forEach(function(z){
    var isla=null;
    islas.forEach(function(s){if(s.k===z.clave)isla=s;});
    if(!isla)return;
    var sl=slotsDe(isla), rep=0, gruposIsla=[];
    var pal={ropa:0xff8a3d,ropa2:0x4aa3ff,pelo:0x2b1d16,piel:0xf6d2b0,isla:isla.color};
    function colocar(obj,slotKey,escala){
      var pos;
      /* REPISA densa: la posición visible es el índice corrido entre los
         objetos REPISA que REALMENTE se colocan (los comprados, en orden
         del plan), no el REPISA_n del plan. El plan trae 1.760 entradas de
         vitrina y su REPISA_n es solo la clave de orden estable; usarlo
         como posición mandaría un objeto comprado a miles de unidades de
         su isla (n=1.580 → z≈-2.300). Para los 38 originales el contador
         corrido coincide con su REPISA_n (mismo orden relativo, sin
         huecos), así que sus posiciones quedan byte-idénticas. */
      if(slotKey.indexOf('REPISA_')===0){pos=repisaPos(isla,rep++);}
      else{pos=sl[slotKey]; if(!pos)return null;}
      var def=porId[obj.id]; if(!def)return null;
      var g=def.build(pal);
      /* REGLA DE ISLAS: la entrada del plan puede traer su propia escala
         (vitrina por tipo); los 38 originales no la traen y quedan igual. */
      var esc=((obj&&obj.escala)||escala||1)*(NIVELES[z.nivel].escala||1);
      if(obj.slot==='AIRE_FRENTE'){esc=Math.min(esc,(isla.w-2)/7);}
      g.scale.set(esc,esc,esc);
      g.position.set(pos[0],pos[1]||0,pos[2]);
      mundo.add(g); gruposIsla.push(g); out.grupos.push(g);
      if(def.anim)registrarAnim(g,def,ANIM);
      return g;
    }
    z.objetos.forEach(function(o){
      if(o.slot==='SUELO_FC'&&o.id==='desbloqueable_podium'){colocar(o,'SUELO_FC',1);}
      else colocar(o,o.slot,1);
    });
    if(z.nivel===3){ /* círculo dorado de ganador alrededor de la isla */
      var halo=new T.Mesh(new T.TorusGeometry(Math.min(isla.w,isla.d)/2+0.6,.09,6,40),
        new T.MeshStandardMaterial({color:0xffc83d,roughness:.3,metalness:.6,emissive:0xffc83d,emissiveIntensity:.35}));
      halo.rotation.x=Math.PI/2; halo.position.set(isla.cx,.06,isla.cz);
      mundo.add(halo); gruposIsla.push(halo); out.grupos.push(halo);
    }
    out.porIsla[z.clave]={nivel:z.nivel,total:z.total,grupos:gruposIsla.length};
  });
  try{window.__DESBLOQ=out.porIsla;}catch(e){}
  return out;
}
function registrarAnim(g,def,ANIM){
  var t0=Math.random()*6;
  if(def.anim==='ondear'&&g.userData.onda){
    var f=g.userData.onda, r0=f.rotation.z;
    ANIM.push(function(t){f.rotation.z=r0+Math.sin(t*2+t0)*.12;});
  }else if(def.anim==='flotar'){
    var y0=g.position.y;
    ANIM.push(function(t){g.position.y=y0+Math.sin(t*1.1+t0)*.3;});
  }else if(def.anim==='girar'&&g.userData.gira){
    var gr=g.userData.gira;
    ANIM.push(function(t){gr.rotation.y=t*.6+t0;});
  }else if(def.anim==='brillo'){
    var mats=[]; g.traverse(function(m){if(m.material&&m.material.emissive)mats.push(m.material);});
    ANIM.push(function(t){var v=.35+Math.sin(t*2.2+t0)*.25;mats.forEach(function(mt){mt.emissiveIntensity=v;});});
  }else if(def.anim==='agua'&&g.userData.agua){
    var ag=g.userData.agua;
    ANIM.push(function(t){ag.scale.set(1+Math.sin(t*1.5+t0)*.04,1,1+Math.cos(t*1.5+t0)*.04);});
  }else if(def.anim==='caer'&&g.userData.piezas){
    var pz=g.userData.piezas;
    ANIM.push(function(t){pz.forEach(function(p){var ph=((t*.35+p.ph)%1.6);p.m.position.y=p.y0-ph;});});
  }
}
/* Confeti de celebración: se lanza cuando una isla SUBE de nivel (no es un
   objeto permanente). El integrador lo llama al detectar el cambio. */
function lanzarConfeti(islaRect,ctx){
  var def=null;(ctx.catalogo||[]).forEach(function(o){if(o.id==='desbloqueable_confeti')def=o;});
  if(!def)return null;
  var g=def.build({ropa:0xff8a3d,ropa2:0x4aa3ff,pelo:0x2b1d16,piel:0xf6d2b0,isla:0xffc83d});
  g.position.set(islaRect.cx,5,islaRect.cz);
  ctx.mundo.add(g); registrarAnim(g,def,ctx.ANIM||[]);
  return g;
}
/* ---------- ADAPTADORES: JSON en vivo -> zonas normalizadas ---------- */
function _nps(v){
  if(v==null)return null;
  if(typeof v==='number')return v;
  var s=String(v).replace(',','.').replace('+','');
  var n=parseFloat(s); return isNaN(n)?null:n;
}
function adaptadorInter(data){
  return (data.por_cartera||[]).map(function(c){
    var rec=Math.max(1,c.recibidas||0);
    return {clave:c.cartera,nombre:c.cartera,kpi:c.ns,kpiMeta:90,
      secundarios:{tmo:c.tmo_segundos,tmoMeta:600,
        abandono:(c.abandonadas||0)/rec*100,nps:_nps(c.nps),fcr:c.fcr,
        encuestas:c.encuestas||0,desempate:c.atendidas||0},
      volumen:c.atendidas||0,misionesOk:null,misionesTotales:null};
  });
}
function adaptadorTikTok(data){
  return (data.por_canal||[]).map(function(c){
    return {clave:c.canal,nombre:c.canal,kpi:c.cumplimiento_meta,kpiMeta:70,
      secundarios:{conexion:c.conexion,efectividad_promesas:c.efectividad_promesas,
        tasa_recuperacion:c.tasa_recuperacion,monto_recuperado:c.monto_recuperado,
        desempate:c.llamadas||0},
      volumen:c.llamadas||0,misionesOk:null,misionesTotales:null};
  });
}
function adaptadorTotalPlay(data){
  /* Meta OFICIAL 90 (decisión de Jonathan 2026-12-02 12:51): el KPI es
     TP_C21 con meta 90 %, igual que en los KPIs del piso. Con valores de
     ~12-15 % el líder queda en Bronce — así lo decidió él, nada de meta
     visual 30. */
  return (data.por_segmento||[]).map(function(c){
    return {clave:c.segmento,nombre:'Segmento '+c.segmento,
      kpi:c.contacto_con_titular,kpiMeta:90,
      secundarios:{contacto:c.contacto,promesas:c.promesas,pagos:c.pagos,
        monto_recuperado:c.monto_recuperado,desempate:c.cuentas||0},
      volumen:c.cuentas||0,misionesOk:null,misionesTotales:null};
  });
}
function adaptadorGMF(data){
  /* GMF no trae agregados por zona: se agregan los gestores por clase Pareto
     (A: top 9 por promesas, B: siguientes 9, C: resto), igual que el piso. */
  var gs=(data.gestores||[]).slice().sort(function(a,b){return (b.promesas||0)-(a.promesas||0);});
  var zonas=[{id:'A',nombre:'Zona A (Pareto)',gs:gs.slice(0,9)},
             {id:'B',nombre:'Zona B (Pareto)',gs:gs.slice(9,18)},
             {id:'C',nombre:'Zona C (Pareto)',gs:gs.slice(18)}];
  return zonas.map(function(z){
    var pr=0,cu=0,pg=0,pm=0,pa=0,pp=0,v03=0,vt=0;
    z.gs.forEach(function(g){
      pr+=g.promesas||0; cu+=g.cumplidas||0; pg+=g.pagado||0; pm+=g.prometido||0;
      pa+=g.parciales||0; pp+=g.pagos||0;
      var v=g.velocidad||{}; v03+=v.pago03||0; vt+=(v.pago03||0)+(v.pago47||0)+(v.pago815||0)+(v.pago16p||0);
    });
    var ok=0, tot=5;
    if(pr>0&&cu/pr*100>=80)ok++;
    if(pm>0&&pg/pm*100>=75)ok++;
    if(vt>0&&v03/vt*100>=78.5)ok++;
    if(pr>0&&pa/pr*100<=8.3)ok++;
    if(pp>0)ok++; /* 5ª misión (vencido ≤ 20 %) no se agrega por zona sin el campo */
    return {clave:z.id,nombre:z.nombre,kpi:pr>0?cu/pr*100:null,kpiMeta:80,
      secundarios:{recuperacion:pm>0?pg/pm*100:null,velocidad03:vt>0?v03/vt*100:null,
        parciales:pr>0?pa/pr*100:null,pagos:pp,desempate:pr},
      volumen:pr,misionesOk:ok,misionesTotales:tot};
  });
}
function resumenHtml(plan){
  var h='<div class="desbloq"><h4>🏆 Objetos desbloqueados por campaña</h4>';
  plan.forEach(function(z){
    /* W5b-C01: la medalla es del NIVEL (Oro/Plata/Bronce), no del lugar:
       una isla Bronce en 1er lugar llevaba 🥇. Sin nivel, el lugar. */
    var med=z.nivel>=3?'🥇':z.nivel===2?'🥈':z.nivel===1?'🥉':(z.lugar+'.º'),niv=/^sin/i.test(z.nivelNom||'')?'sin nivel':'nivel '+z.nivelNom,
      kp=z.kpi!=null?(Math.round(z.kpi*10)/10).toString().replace('.',',')+' %':'sin dato',ob=z.total===1?'1 objeto':z.total+' objetos';
    h+='<div><b>'+med+' '+z.nombre+'</b> · '+kp+' · '+niv+' · '+ob+
      (z.objetos.length?'<br><small>'+z.objetos.map(function(o){return o.nom;}).join(' · ')+'</small>':'')+'</div>';
  });
  return h+'</div>';
}
window.DESBLOQUEABLES_CAMPANA={
  NIVELES:NIVELES,SETS:SETS,UMBRALES:UMBRALES,
  GRUPO_POR_TIPO:GRUPO_POR_TIPO,GRUPOS_ORDEN:GRUPOS_ORDEN,GRUPO_NOM:GRUPO_NOM,
  TIPO_POR_PREFIJO:TIPO_POR_PREFIJO,TIPO_POR_ID:TIPO_POR_ID,GRUPO_POR_ID:GRUPO_POR_ID,
  SUBZONA_NOM:SUBZONA_NOM,tipoDeId:tipoDeId,grupoDeId:grupoDeId,
  ESCALA_POR_TIPO:ESCALA_POR_TIPO,vitrinaCatalogo:vitrinaCatalogo,
  puntajeDe:puntajeDe,nivelDe:nivelDe,slotsDe:slotsDe,repisaPos:repisaPos,
  planIslas:planIslas,instanciar:instanciar,lanzarConfeti:lanzarConfeti,
  adaptadorInter:adaptadorInter,adaptadorTikTok:adaptadorTikTok,
  adaptadorTotalPlay:adaptadorTotalPlay,adaptadorGMF:adaptadorGMF,
  resumenHtml:resumenHtml
};
})();
