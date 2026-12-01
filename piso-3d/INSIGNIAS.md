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
