#!/usr/bin/env python3
"""Genera datos/plantilla.json: datos generales de cada asesor del piso,
tomados de la plantilla (HC, embebida en el libro TABLERO INTER).

  P[asesor-NN] = [no_empleado, puesto, turno, cartera, jefe_directo, coordinador]

  fnv8 = FNV-1a 32-bit del prefijo del login en minúsculas (parte antes de @),
  en hex minúsculas con ceros a 8 — el mismo esquema que el JSON vivo de INTER ATC.
  El login NUNCA se guarda como clave (las claves ya salen así desde 2026-12-08).

Solo se guardan asesores activos que aparecen en el piso (mismo filtro que los demás
datos). No se guardan teléfonos, correos personales, CURP, RFC, sueldos ni direcciones.

SEUDONIMIZACIÓN (desde 2026-12-10; los valores HC llegan en crudo y NO deben
publicarse tal cual):
  - jefe directo  -> "Jefe NN"          (NN = número estable por persona)
  - coordinador   -> "Coordinador NN"
  - no_empleado   -> "-" siempre (decisión de Jonathan 2026-12-09: no reponer
    los números; el piso muestra "-").
  - Centinelas ("Sin definir", "No considerar", vacío) pasan TAL CUAL: no son
    personas y el piso ya los trata como "sin jefe" / sin coordinador.

MECANISMO DE MAPEO (determinista, inyectivo, estable ante cambios del conjunto):
  El mapeo nombre -> NN vive en datos/plantilla-mapeo.json, junto a la salida,
  y guarda SOLO el sha256 del nombre normalizado (minúsculas, espacios
  colapsados) -> NN. Nunca guarda el nombre: el archivo es un almacén
  opaco de huellas, no una lista de personas.
  - Misma persona -> mismo NN en cada regeneración (la huella no cambia).
  - Si el conjunto cambia, la numeración NO baila: los NN ya asignados se
    conservan (también los de personas que ya no aparecen: nunca se reutiliza
    un NN liberado) y un nombre nuevo recibe max(NN existentes) + 1.
  - Los nombres nuevos de una misma corrida se numeran en orden alfabético
    (por nombre normalizado), para que el resultado no dependa del orden en
    que Tableau devuelva las filas.
  - Si el archivo de mapeo no existe o está corrupto, se siembra desde cero
    con los nombres presentes, en orden alfabético (Jefe 1..N, Coordinador
    1..M). Es la vía de recuperación documentada, no el caso normal: el
    archivo se commitea junto a plantilla.json (el paso Publicar del workflow
    hace `git add piso-3d/datos`), así que sobrevive de una corrida a la otra.
  - Alternativas descartadas: numerar por orden alfabético en cada corrida
    (un alta/baja en medio del alfabeto renumera a todos los posteriores);
    numerar por orden de aparición en la respuesta de Tableau (el orden de
    filas no está garantizado); derivar el NN del hash del nombre (con 2
    dígitos las colisiones son probables y romperían la inyectividad).
  - El sha256 de un nombre es reversible por diccionario si alguien conoce la
    lista de candidatos (igual que las claves fnv8 del login, que ya viven en
    el repo); es un compromiso aceptado y documentado: el archivo no contiene
    ningún nombre legible.

QUIRK DEL WORKFLOW: plantilla.py corre como `... || echo "plantilla: sin cambios"`,
así que un fallo del generador NO falla el job y la plantilla vieja seguiría en
vivo. Tras desplegar este arreglo, vigilar el log de la primera corrida :23 y
confirmar que el commit del bot trae la plantilla seudonimizada.

Uso: TABLEAU_* en el entorno →  python3 plantilla.py datos/plantilla.json
"""
import hashlib, json, os, sys, urllib.request
sys.path.insert(0, os.path.dirname(__file__))
from actividad import post, fnv8, mapa_nn, clave_nn

HC = '3222f9cb-5883-40c2-8d2c-5e0a3835ad26'   # HC (venta.hc_tablero), embebida en TABLERO INTER
CAMPOS = ['no. empleado', 'puesto', 'turno', 'cartera', 'jefe directo', 'coordinador']
CENTINELAS = {'sin definir', 'no considerar', ''}
MAPEO_ARCHIVO = 'plantilla-mapeo.json'


def normaliza(nombre):
    """Nombre canónico para la huella: minúsculas, espacios colapsados."""
    return ' '.join((nombre or '').split()).casefold()


def huella(nombre):
    return hashlib.sha256(normaliza(nombre).encode('utf-8')).hexdigest()


def cargar_mapeo(ruta):
    """Lee el almacén {rol: {huella: NN}}; vacío si no existe o está corrupto."""
    try:
        with open(ruta) as f:
            m = json.load(f)
        if isinstance(m, dict) and isinstance(m.get('jefe'), dict) and isinstance(m.get('coordinador'), dict):
            return {rol: {str(k): int(v) for k, v in m[rol].items()} for rol in ('jefe', 'coordinador')}
    except (OSError, ValueError):
        pass
    return {'jefe': {}, 'coordinador': {}}


def guardar_mapeo(ruta, mapeo):
    with open(ruta, 'w') as f:
        json.dump({'version': 1, 'jefe': mapeo['jefe'], 'coordinador': mapeo['coordinador']},
                  f, sort_keys=True, separators=(',', ':'))


def asignar_numeros(mapeo, rol, nombres):
    """Asigna NN a los nombres nuevos (orden alfabético); los existentes se conservan.
    Devuelve True si el mapeo cambió."""
    nuevos = sorted({n for n in nombres if normaliza(n) not in CENTINELAS},
                    key=normaliza)
    cambiado = False
    siguiente = max(mapeo[rol].values(), default=0)
    for nombre in nuevos:
        h = huella(nombre)
        if h not in mapeo[rol]:
            siguiente += 1
            mapeo[rol][h] = siguiente
            cambiado = True
    return cambiado


def seudonimo(mapeo, rol, etiqueta, valor):
    """'Jefe NN' / 'Coordinador NN' para un valor real; centinelas tal cual."""
    if normaliza(valor) in CENTINELAS:
        return (valor or '').strip()
    return '%s %d' % (etiqueta, mapeo[rol][huella(valor)])


def main(salida):
    srv = os.environ['TABLEAU_SERVER'].rstrip('/');  srv = srv if srv.startswith('http') else 'https://' + srv
    tok = post(srv + '/api/3.21/auth/signin', {'credentials': {'personalAccessTokenName': os.environ['TABLEAU_PAT_NAME'],
          'personalAccessTokenSecret': os.environ['TABLEAU_PAT_SECRET'], 'site': {'contentUrl': os.environ['TABLEAU_SITE']}}})['credentials']['token']
    q = {'datasource': {'datasourceLuid': HC}, 'options': {'interpretFieldCaptionsAsFieldNames': True}, 'query': {
        'fields': [{'fieldCaption': 'login'}] + [{'fieldCaption': c} for c in CAMPOS],
        'filters': [{'field': {'fieldCaption': 'estatus'}, 'filterType': 'SET', 'values': ['Activo']}]}}
    filas = post(srv + '/api/v1/vizql-data-service/query-datasource', q, tok).get('data', [])
    viva = json.load(urllib.request.urlopen(urllib.request.Request('https://biblioteca.jesusjonathan171.workers.dev/api/inter-atc.json',
                     headers={'User-Agent': 'Mozilla/5.0 (piso-3d)'}), timeout=60))
    piso = {l.lower() for a in viva.get('por_asesor', []) + viva.get('por_asesor_semana', []) for l in (a.get('logins') or [a.get('login')]) if l}
    mapa = mapa_nn(viva)
    crudo = {}
    for r in filas:
        lg = (r.get('login') or '').lower()
        # el JSON vivo trae el login crudo o ya el seudónimo fnv8: aceptar ambas
        if lg in piso or fnv8(lg) in piso:
            nn = clave_nn(lg, mapa)
            if nn: crudo[nn] = [(r.get(c) or '').strip() for c in CAMPOS]
    # Mapeo estable: se lee el almacén junto a la salida y solo se crean NN nuevos.
    ruta_mapeo = os.path.join(os.path.dirname(os.path.abspath(salida)), MAPEO_ARCHIVO)
    mapeo = cargar_mapeo(ruta_mapeo)
    cambiado = asignar_numeros(mapeo, 'jefe', [v[4] for v in crudo.values()])
    cambiado = asignar_numeros(mapeo, 'coordinador', [v[5] for v in crudo.values()]) or cambiado
    if cambiado:
        guardar_mapeo(ruta_mapeo, mapeo)
    P = {}
    for clave_fnv, v in crudo.items():
        P[clave_fnv] = ['-', v[1], v[2], v[3],
                        seudonimo(mapeo, 'jefe', 'Jefe', v[4]),
                        seudonimo(mapeo, 'coordinador', 'Coordinador', v[5])]
    json.dump({'fuente': 'HC (plantilla) · TABLERO INTER', 'campos': ['no_empleado', 'puesto', 'turno', 'cartera', 'jefe_directo', 'coordinador'],
               'P': P}, open(salida, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(P)} asesores del piso con plantilla (de {len(piso)} en el piso)')

if __name__ == '__main__':
    main(sys.argv[1])
