# Insignias por puntos + medallas por categoría — Piso 3D INTER ATC

Gamificación del piso (pedido de Jonathan, 2026-11-30 22:50): insignias
mientras ganan puntos y medallas individuales, como un videojuego para
motivar. La ropa variada de los avatares NO se toca: las insignias van
ENCIMA (sprites flotando sobre la cabeza), sin tapar pelo, ropa ni diadema.

Todo es determinista desde el JSON en vivo (`inter-atc.json`): nada se
inventa y nada depende del rendimiento ni del refresco de la página.

## Insignias por puntos (semana en curso)

- Puntos = misiones semanales cumplidas, 1 punto por misión (reúso de
  `misionesAsesor` / `puntosAsesor`, que ya usaban la ficha y la
  proyección; no se reescribieron). 7 misiones: NS ≥ 90 %, TMO ≤ 10 min,
  ASA ≤ 20 s, FCR ≥ 50 %, NPS ≥ 0, encuestas ≥ 10/sem, atendidas ≥ 35/sem
  (umbrales en `~/workspace/piso-3d-proyeccion-misiones/MISIONES.md`).
- Niveles: **3–4 puntos Bronce, 5–6 Plata, 7 Oro**. Solo 3 niveles: con 7
  misiones, un cuarto nivel no discriminaba nada (no se añadió).
- Sin fila semanal no hay insignia: la mensual NUNCA se usa como semanal
  (regla de degradación de MISIONES.md). El asesor sin dato semanal no
  muestra medallón.
- El lunes la semana lleva 1 día: las dos misiones de volumen (encuestas,
  atendidas) son inalcanzables y el techo real es **5 puntos** (ver
  `~/workspace/misiones-evaluacion/INFORME.md`). Ese lunes el Oro es
  imposible y la Plata es el máximo; a partir del viernes el Oro se abre.
  No es un error: es el calendario.
- Dónde se ve: medallón flotando sobre la cabeza en el piso 3D (círculo
  con el número de puntos, color del nivel), círculo con el número en el
  plano 2D, fila con medallón + barra de progreso al siguiente nivel en
  la ficha (dentro de "Misiones de la semana", sin secciones nuevas), y
  una línea en la ficha grande de proyección.

## Medallas individuales por categoría

Top 3 por categoría, sobre la **semana en curso** (61 asesores con fila
semanal en la publicación 2026-11-30 22:46). 1º oro, 2º plata, 3º bronce.

| Categoría | Métrica | Mejor es |
|-----------|---------|----------|
| Mejor TMO | `tmo_seg` | menor |
| Mejor NS | `ns` | mayor |
| Mejor ASA | `asa_seg` | menor |
| Mejor FCR | `fcr` | mayor |
| Mejor NPS | `nps` | mayor (menos detractores: el NPS es el saldo promotores − detractores; el JSON no trae detractores por asesor) |
| Más encuestas | `encuestas` | mayor |
| Más atendidas | `atendidas` | mayor |

- **Guardas de actividad mínima** (que un asesor de 1 llamada no gane
  todo): `atendidas ≥ 20` en todas las categorías, como el modo Apoyo.
  - FCR: además `fcrN ≥ 3`. Con 1–2 casos el FCR solo puede ser 0/50/100:
    puro azar. Con `fcrN ≥ 3` el lunes solo hay 2 con base (MELANIE
    CASIO BUENROSTRO 66,7 % y NOEMI GARDUNO SANCHEZ 50 %): el bronce
    queda **vacante** hasta que un tercer asesor llegue a 3 casos. No es
    un error: es la guarda funcionando.
  - NPS: además `encuestas ≥ 5`, el piso de validez del propio JSON (con
    menos de 5 encuestas el NPS es null). No se exige `atendidas ≥ 20`
    aquí: el NPS es una tasa y su base son las encuestas.
  - Más atendidas: solo `atendidas` no null (la guarda ≥ 20 es trivial
    para el top 3 por volumen).
  - Métrica null = sin dato: no compite en esa categoría.
- **Desempate determinista**: métrica, luego más atendidas, luego login
  ascendente. Sin empates compartidos: el login rompe el último empate.
- **Sin dato semanal**: si el JSON no trae semana en absoluto, las
  medallas se calculan sobre el **mes** y la ficha lo etiqueta como mes
  ("Medallas del mes de noviembre"). Si el JSON SÍ trae semana, un asesor
  sin fila semanal no tiene medalla esa semana (no se mezcla mensual con
  semanal por asesor: sería comparar muestras incomparables).
- Dónde se ve: en el piso 3D, UNA estrella junto al medallón con el color
  de la **mejor** medalla del asesor (oro > plata > bronce); si tiene
  medalla pero no insignia, solo la estrella, centrada. Un asesor puede
  ganar en varias categorías: en el piso solo se ve la mejor (si no, se
  taparía el avatar con estrellas); en la ficha se listan TODAS con su
  categoría y rango (🥇/🥈/🥉 + nombre). En 2D, estrella ★ a la izquierda
  del escritorio. En proyección, una línea con insignia y medallas.

## Plaquita con primer nombre

(Pedido de Jonathan, 2026-11-30 23:14, con foto de su teléfono donde ya
se ven los medallones: identificar al asesor sin picarlo.)

- **Regla del primer nombre**: primera palabra de `por_asesor[].nombre`
  (`KAREN` de «KAREN FERNANDA CARRIZOSA PALACIOS», `JUAN` de «JUAN JOSÉ
  RAMOS MORALES»). Sin desambiguación: hay varias KAREN y sus placas
  dicen lo mismo; la ficha y el buscador ya desambiguan. **Sin nombre
  no hay placa** (`primerNombre` devuelve null).
- **3D**: píldora blanca con texto oscuro en negrita (Archivo,
  mayúsculas), sprite canvas como el medallón, a la DERECHA del medallón
  a la misma altura (y=2.55), con un pequeño hueco. Si hay medallón y
  estrella, va a la derecha de la estrella (el icono más a la derecha);
  si solo hay estrella, a la derecha de la estrella; si no hay ni
  medallón ni estrella, centrada en x=0. Altura 0.58 unidades de mundo;
  ancho según el texto medido en canvas, con tope para que el borde
  derecho no pase de ~3.2 unidades del centro del asesor. El medallón
  y la estrella no se mueven. No tapa pelo, ropa, diadema ni medallón.
  Se actualiza por el mismo camino que el medallón
  (`refrescarSpriteInsignia`, llamado también en `actualizarInsignias3D`
  al refrescar el JSON) y su material va en `o.mats`, así que el
  atenuado (filtro / Apoyo) lo afecta como al resto.
- **2D: RESUELTA 2026-12-01 (decisión de Jonathan: «acomoda la placa
  para que quepan las medallas»)**. La píldora NO va bajo el punto
  (mz+23 cae sobre el medallón/estrella de la fila de abajo: filas a
  37,8 px; 17/78 nombres quedaban truncados) ni a la derecha del
  medallón (tapa la estrella del vecino: escritorios a 47,3 px).
  Va en la banda entre los iconos y el escritorio: el medallón y la
  estrella suben 12 px (centro mz-25) y la placa va centrada en
  (mx, mz-11,5), alto 10 px, fuente 8 px (baja a 7 y a 6 si el nombre
  no cabe), ancho tope 46 px. La estrella va 3 px a la derecha
  (mx-14) porque su tinta (13 px, medida en canvas) rozaba 1,25 px
  el medallón del vecino; con mx-14 la holgura es 1,75 px. Los
  rótulos de zona/área suben 2 px (base +14) y fijan
  `textBaseline='alphabetic'` (el bucle de escritorios deja 'middle'
  y un segundo draw2D los bajaría 4,5 px hasta rozar los medallones
  de la fila 1). Holguras mínimas medidas con el JSON 2026-12-01
  07:11 (78 asesores, 42 medallones, 11 estrellas): placa↔medallón
  0,5 px, placa↔escritorio 0,5 px, medallón↔escritorio de arriba
  1,06 px, medallón↔título 2,87 px. Verificación headless
  (`test-placa2d.py` en `~/workspace/piso-3d-placas-2d/`): 19/19
  a 1920 y 390 px, 78/78 placas con el nombre correcto, 0 solapes
  (cajas + tinta + píxeles del canvas real), 0 errores de consola;
  la 3D quedó intacta (42 medallones y 11 estrellas iguales en 2D
  y 3D). `?v=20261201-0003`.
- Funciones nuevas: `primerNombre`, `texturaPlaca` (caché por nombre,
  como `_texMedallon`); tercer sprite `placa` en el grupo de
  `crearSpriteInsignia`; `window.__spritesInsignia` incluye ahora
  `placa`, `placaTexto`, `placaX` y `placaAncho`.
- Verificación headless (`test-placas.py` en `~/workspace/piso-3d-placas/`):
  3D escritorio y móvil (390 px) 18/18, sin-datos y fixture con un
  asesor sin nombre (sin placa) 5/5, 0 errores de consola; 78/78 placas
  con el nombre correcto contra el JSON en vivo 2026-11-30 22:46
  (KAREN ×2, JUAN ×4 en esa publicación); medallones 36 y estrellas 9
  intactos; borde derecho máximo de placa 3,09 (tope 3,2). La 2D con
  placa se verificó aparte y FALLÓ solo el chequeo de cajas (17
  solapes con el vecino de la fila de abajo, ver arriba); por eso no
  se pusheó entonces. La posición nueva (banda entre iconos y
  escritorio, ver arriba) se verificó aparte con `test-placa2d.py`
  (`~/workspace/piso-3d-placas-2d/`): 19/19, 0 solapes.

## Resultados con el JSON 2026-11-30 22:46 (verificación)

(La publicación 22:46 trae las mismas filas por asesor que la 22:06:
0 cambios en `por_asesor` y `por_asesor_semana`; solo se movió el sello.)

- Insignias: **36** (0 Oro, 2 Plata, 34 Bronce). Máximo: 5 puntos —
  DANIEL SANCHEZ PEREZ (CREDIAUTO) y MARIA ELENA GARNICA GONZALEZ
  (BRADESCARD ASISTENCIAS), Plata.
- Medallas: **20** (3 por categoría, salvo FCR con 2 por la guarda
  `fcrN ≥ 3`). 9 asesores con al menos una medalla.
- Más medallas: **NOEMI GARDUNO SANCHEZ, 6** (🥇 NS, 🥇 Más atendidas,
  🥈 TMO, 🥈 ASA, 🥈 FCR, 🥉 Más encuestas) + insignia Bronce (4 puntos).
  MELANIE CASIO BUENROSTRO tiene 4 (🥇 FCR, 🥇 Más encuestas, 🥈 Más
  atendidas, 🥉 TMO).
- Esperados calculados de forma independiente en
  `esperado-insignias.py` → `esperado-insignias.json`; la verificación
  headless (`test-insignias.py`) compara lo que pinta la página contra
  ese archivo, no a ojo (3D 35/35, 2D 30/30, respaldo mensual 9/9,
  0 errores de consola).

## Archivos

- `piso-3d/index.html` (este repo, main): único cambio de producción.
  Funciones nuevas: `insigniaDe`, `calcularMedallas`, `medallasDe`,
  `mejorMedalla`, `contenidoInsignias`, `contenidoMedallasMes`,
  `texturaMedallon`, `texturaEstrella`, `crearSpriteInsignia`,
  `refrescarSpriteInsignia`, `actualizarInsignias3D`,
  `window.__gamificacion` y `window.__spritesInsignia` (lectura para pruebas).
- Este documento: `piso-3d/INSIGNIAS.md`. Los scripts de verificación
  (`esperado-insignias.py`, `test-insignias.py`) y las capturas quedan en
  `~/workspace/piso-3d-insignias/`.
