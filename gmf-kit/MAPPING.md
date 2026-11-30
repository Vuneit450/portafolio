# Kit GMF por tipo de gráfico — MAPPING.md (ítem 17)

Fecha: 2026-11-30. Libro: COBRANZA GMF DAILY Y GESTIONES (proyecto GMF).
Kit en `portafolio/gmf-kit/` (este directorio). Estado general:
**kit construido; aplicación por vista pendiente de confirmar composición.**

## Qué está confirmado y qué no

| Vista | ¿Existe en el libro? | Composición (qué gráficos trae) | Estado |
|---|---|---|---|
| Dirección | Confirmada (captura 30 nov 2026) | Confirmada en la captura: tarjetas KPI, Sankey, reloj radial, líneas, treemap | Fuera de este ítem (ítems 1–13) |
| Operación | Confirmada | **No confirmada.** Se sabe que trae la tabla «GESTORES: PROMESAS Y CUMPLIMIENTO» (verificada 25 nov 2026, 38 filas, orden por pagado) y que el piso GMF la espeja. No se sabe qué otros gráficos (barras/líneas) trae. | Kit listo; aplicar según lo que confirme el navegador |
| Gestores | Confirmada (pestaña de la extensión y vista del libro; fichas de muestra de Gestor 04, Gestor 10 y Gestor 36 leídas 25 nov 2026) | **No confirmada.** Se conocen sus campos por gestor (velocidad de pago, % parciales, ticket, recuperación, evolución mensual), no el tipo de gráfico de cada uno. | Kit listo; aplicar según lo que confirme el navegador |
| Análisis | Confirmada (vista de la extensión) | **No confirmada.** Se conocen las zonas Pareto (A 9 / B 9 / C 20, Gini 0,69) pero no los tipos de gráfico. | Kit listo; aplicar según lo que confirme el navegador |
| Daily | Confirmada (nombre de vista en el libro; video del proyecto la lista) | **No confirmada.** Sin evidencia de sus gráficos. | Kit listo; aplicar según lo que confirme el navegador |
| Bot | No encontrada en ninguna evidencia del workspace | **No confirmada.** No aparece en los informes ni en el video del proyecto revisados. Puede no existir con ese nombre en este libro. | Sin plantilla asignable hasta confirmar que existe |
| Gestiones | Confirmada | **Confirmada como tabla.** Vista GESTIONES GMF = extracto espejo con filtro de últimos días (23.001 filas 23–25 nov; INFORME.md de `gmf-gestiones-errores/`). En tabla nativa no hay efecto directo. | Solo aplica `tabla-entrada.html` si se reconstruye como data-app |

Evidencia buscada (30 nov 2026): `~/workspace/gmf-gestiones-errores/INFORME.md`,
`~/workspace/gestores-gmf-lista-vivo-38.md`,
`~/workspace/binatsa-fixes-gmf/TABLEROS/CLIENTES/gmf/daily/video/ajustes.md`
(vistas: Dirección, Operación, Daily, Gestiones, Glosario),
`~/workspace/animaciones-dashboards/PROPUESTA.md` (tabla de inventario).
Ninguna de estas fuentes lista los tipos de gráfico por vista; por eso la
composición solo se puede confirmar en el libro con navegador.

## Regla de aplicación (de la propuesta)

- Un gráfico **nativo de Tableau no admite LifeFX**. Cada gráfico confirmado
  como nativo se anima reconstruyéndolo como data-app HTML (objeto web en un
  dashboard nuevo, patrón "tablero desde cero").
- La variedad sale de asignar **efectos distintos por gráfico** (`data-fx`
  por panel). Dos gráficos del mismo tipo pueden llevar efectos diferentes.
- Gestiones, al ser tabla, no lleva efecto en nativo; si se reconstruye
  como data-app, sus filas entran con el global Entrada
  (`tabla-entrada.html`).

## Plantillas del kit y a qué vista van cuando se confirme

| Plantilla | Efecto LifeFX (registro en `galeria-lifefx/anim.js`) | Costo | Aplica cuando la vista trae… |
|---|---|---|---|
| `barras-llenado.html` | Llenado (`efectos/llenado.js`, barras-v) | bajo | barras verticales |
| `barras-resorte.html` | Resorte (`efectos/resorte-barra.js`, barras-v) | bajo | barras verticales |
| `barras-escaner.html` | Escáner (`efectos/escaner.js`, barras-v/h) | bajo | barras (v u h) |
| `lineas-trazo-vivo.html` | Trazo vivo (`efectos/trazo-vivo.js`, lineas) | muy bajo | líneas / series |
| `lineas-cometa.html` | Cometa (`efectos/cometa.js`, lineas) | bajo | líneas / series |
| `cifras-contador.html` | Contador (`efectos/entrada.js` countUp, cifras) | muy bajo | cifras / KPIs |
| `cifras-odometro.html` | Odómetro (`efectos/odometro.js`, cifras) | muy bajo | cifras / KPIs |
| `cifras-semaforo.html` | Semáforo (`efectos/semaforo.js`, cifras) | muy bajo | cifras con meta |
| `treemap-ola-mosaico.html` | Ola de mosaico (treemap) | bajo | treemap |
| `treemap-crece.html` | Crece por tamaño (`efectos/crece-bloque.js`, treemap) | bajo | treemap |
| `calor-fiebre.html` | Fiebre de calor (`efectos/fiebre-calor.js`, calor) | bajo | mapa de calor |
| `tabla-entrada.html` | Entrada, global (`transicion-vista.js` / `entrada.js`) | muy bajo | tabla reconstruida como data-app |
| `index.html` | Índice del kit (no es plantilla de gráfico) | — | — |

Datos de ejemplo de cada plantilla (reales, con su fuente citada en el
archivo): totales en vivo GMF 25 nov 2026 17:35 (`api/gmf.json`: 5.488
promesas, $111.004.365,73 prometido, $85.912.333,41 pagado,
$21.283.819,72 vencido); top por pagado y top por % cumplidas del mismo
JSON; pagado mensual del gestor Gestor 04 de la ficha de muestra (25 nov
2026, 15:29–15:31 CST); buckets del treemap de Dirección (captura
30 nov 2026: 2.022 · 1.957 · 1.802 · 474 · 347); mediana del equipo
70,0% vs meta 80% y conteo 4 · 28 · 6 (captura 25 nov 2026).

## Chequeo exacto por navegador (hilo principal)

Abrir el libro COBRANZA GMF DAILY Y GESTIONES en Tableau (sesión de
Jonathan) y, vista por vista, anotar para cada gráfico: tipo
(barras/líneas/cifras/treemap/calor/tabla/otro), título y si es nativo
o ya es objeto web. No basta el nombre de la vista: hay que ver el
gráfico.

1. **Operación**: abrir la vista. Anotar cada gráfico visible (título +
   tipo). Confirmar si además de la tabla «GESTORES: PROMESAS Y
   CUMPLIMIENTO» hay barras o líneas, y de qué (eje x, métrica).
2. **Gestores**: abrir la vista. Anotar cada gráfico visible (título +
   tipo) y qué campo muestra (velocidad, parciales, ticket,
   recuperación, evolución mensual).
3. **Análisis**: abrir la vista. Anotar cada gráfico visible (título +
   tipo). Confirmar si las zonas Pareto son gráfico o solo texto.
4. **Daily**: abrir la vista. Anotar cada gráfico visible (título +
   tipo) y su grano (día/semana/mes).
5. **Bot**: buscar una vista con ese nombre en el libro. Si no existe,
   anotar "no existe en este libro" y de dónde salió el nombre.
6. **Gestiones**: abrir la vista y confirmar que es la tabla del
   extracto espejo (filtros de últimos días visibles). No requiere
   más chequeo: su única vía es la reconstrucción como data-app.

Con esa lista, para cada gráfico confirmado se elige su plantilla de
la tabla de arriba (una por gráfico, efecto distinto por gráfico) y
recién entonces el ítem 17 se da por aplicado vista por vista.
