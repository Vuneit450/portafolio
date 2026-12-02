# Piso 3D · INTER ATC

Piso de operación de INTER ATC como simulador de gestión isométrico (Three.js r128,
una sola página). Lo muestra el libro **INTER ATC** (proyecto Pruebas) en la pestaña
"Piso 3D" mediante un objeto web que apunta a `https://vuneit450.github.io/portafolio/piso-3d/`.

- **Datos:** `inter-atc.json` en vivo (mismo extracto que el libro). Se actualiza
  sola cada `cadenciaMinutos`. Estados animados, bromas y caminatas son simulados.
- **Para asesores:** insignias, misiones, bromas, tips del coach y modo proyección en la TV.
- **Para el supervisor:** selector de campaña con fila ordenada y 🆘 apoyo, y el
  🧭 Centro de mando (qué le duele, en quién confiar, quién necesita apoyo,
  misiones del mes y KPIs en riesgo) con nivel y XP.
- **Calidad:** adaptativa según los fps; se fuerza con `?calidad=alta|media|baja`.
- **Pruebas:** `pruebas/estres.js <json>` (14 escenarios) y `pruebas/fps.js`, con Playwright.
- **Versión anterior** (piso por zonas con insignias semanales): `anterior/`.
