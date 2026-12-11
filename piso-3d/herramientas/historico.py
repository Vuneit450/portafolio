#!/usr/bin/env python3
"""Genera historico.json (detalle diario por asesor) para el filtro de fechas del Piso 3D.

Lee la fuente embebida CALL_SOLO_SERVICE_NAME del libro TABLERO INTER con la
VizQL Data Service API, usando las MISMAS fórmulas del libro:
  atendidas = COUNTD(Call Id|Start Time) con Estatus="Atendida" y sin "default bridge scenario"
  demoradas = atendidas con [espera] > 20
  tmoS / espS = suma de [TMO por llamada] / [espera] de las atendidas (para promediar exacto)

Seudónimos (2026-12-11): el archivo emite 'seudonimos': ["asesor-NN", ...] y
las filas indexan esa lista. El NN es el del JSON vivo de INTER ATC (nombre
"Asesor NN" + logins fnv8 → mapa fnv8→asesor-NN, mismo patrón de cruce que
plantilla.py). Los logins del histórico que ya no están en el vivo salen como
"asesor-xNN", numerados por orden del hash (determinista, sin filtrar el orden
alfabético de los logins). El fnv8 se sigue usando SOLO internamente para
cruzar: nunca se emite (un hash FNV-1a de 32 bits es reversible por fuerza
bruta contra un diccionario de logins). Si el JSON vivo no responde —o no trae
ningún "Asesor NN" cruzable— el script falla SIN escribir: jamás emite hashes
como respaldo.

Uso:  TABLEAU_SERVER=… TABLEAU_SITE=… TABLEAU_PAT_NAME=… TABLEAU_PAT_SECRET=… \
      python3 historico.py 2026-08-01 2026-12-31 salida/historico.json
"""
import json, os, re, sys, urllib.request

def fnv8(login):
    """Hash FNV-1a 32-bit del prefijo del login en minúsculas (parte antes de @),
    en hex minúsculas con ceros a 8. SOLO para cruzar contra el JSON vivo;
    nunca se escribe en la salida."""
    p = (login or '').lower().split('@', 1)[0]
    h = 2166136261
    for c in p:
        h = (h ^ ord(c)) & 0xFFFFFFFF
        h = (h * 16777619) & 0xFFFFFFFF
    return format(h, '08x')

DS = '5ef1d827-c23c-4b03-94c1-8c6b259625e8'  # CALL_SOLO_SERVICE_NAME (embebida en TABLERO INTER)
A = '[Estatus]="Atendida" AND [Scenario Name]<>"default bridge scenario"'
K = '[Call Id] + "|" + [Start Time]'
VIVO = 'https://biblioteca.jesusjonathan171.workers.dev/api/inter-atc.json'
RE_NOMBRE = re.compile(r'^Asesor (\d+)$')
RE_HASH = re.compile(r'^[0-9a-f]{8}$')

def post(url, body, token=None):
    h = {'Content-Type': 'application/json', 'Accept': 'application/json'}
    if token: h['X-Tableau-Auth'] = token
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers=h, method='POST')
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.load(r)

def clave(login):
    """Normaliza un login del JSON vivo a su fnv8: si ya es hash 8-hex se deja,
    si es login real se hashea por el prefijo (mismo criterio que plantilla.py
    y que claveLogin() del piso)."""
    k = (login or '').lower().split('@', 1)[0]
    return k if RE_HASH.match(k) else fnv8(k)

def mapa_seudonimos(viva):
    """fnv8 → 'asesor-NN' desde el JSON vivo: nombre "Asesor NN" + logins.
    Incluye por_asesor y por_asesor_semana (como plantilla.py). Un mismo fnv8
    con dos NN distintos es inconsistencia del vivo: se falla sin escribir."""
    mapa = {}
    for a in (viva.get('por_asesor') or []) + (viva.get('por_asesor_semana') or []):
        m = RE_NOMBRE.match((a.get('nombre') or '').strip())
        if not m:
            continue
        seud = 'asesor-%02d' % int(m.group(1))
        for l in (a.get('logins') or [a.get('login')]):
            if not l:
                continue
            h = clave(l)
            if h in mapa and mapa[h] != seud:
                raise ValueError(f'JSON vivo inconsistente: un login aparece como {mapa[h]} y como {seud}; no se escribe nada')
            mapa[h] = seud
    if not mapa:
        raise ValueError('El JSON vivo no trae ningún "Asesor NN" cruzable; no se escribe nada (nunca hashes como respaldo)')
    return mapa

def construir(filas, mapa):
    """Salida historico.json desde filas crudas de Tableau + mapa fnv8→asesor-NN.
    Función pura (sin red): la verificación la corre con filas y vivo falsos."""
    if not filas:
        raise ValueError('Sin filas en el rango; no se escribe nada')
    hashes = sorted({fnv8(r['login']) for r in filas})
    # conocidos: su asesor-NN del vivo; desconocidos: asesor-xNN por orden del hash
    seud_de = {}
    x = 0
    for h in hashes:
        if h in mapa:
            seud_de[h] = mapa[h]
        else:
            x += 1
            seud_de[h] = 'asesor-x%02d' % x
    # lista única (un asesor con 2 logins comparte NN y sus filas se suman al
    # agregar), ordenada: asesor-NN por número, luego asesor-xNN por número
    def orden(s):
        return (1, int(s[8:])) if s.startswith('asesor-x') else (0, int(s[7:]))
    seudonimos = sorted(set(seud_de.values()), key=orden)
    si = {s: i for i, s in enumerate(seudonimos)}
    dias = sorted({r['dia'][:10] for r in filas})
    di = {d: i for i, d in enumerate(dias)}
    out = {'fuente': 'TABLERO INTER · CALL_SOLO_SERVICE_NAME', 'desde': dias[0], 'hasta': dias[-1],
           'campos': ['dia', 'seudonimo', 'atendidas', 'demoradas', 'tmo_suma_seg', 'espera_suma_seg'],
           'dias': dias, 'seudonimos': seudonimos,
           'filas': [[di[r['dia'][:10]], si[seud_de[fnv8(r['login'])]], r['at'], r['dem'],
                      round(r['tmoS'] or 0), round(r['espS'] or 0)] for r in filas]}
    return out

def descargar_vivo(intentos=3):
    # Reintentos ante cortes de red (IncompleteRead observado 2026-12-11);
    # agotados, la excepción sube y main() falla sin escribir.
    ultimo = None
    for _ in range(intentos):
        try:
            req = urllib.request.Request(VIVO, headers={'User-Agent': 'Mozilla/5.0 (piso-3d)'})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except Exception as e:
            ultimo = e
    raise ultimo

def main(desde, hasta, salida):
    # Primero el vivo: si no responde se falla sin escribir (y sin gastar la
    # consulta a Tableau). Nunca se emiten hashes como respaldo.
    mapa = mapa_seudonimos(descargar_vivo())
    srv = os.environ['TABLEAU_SERVER'].rstrip('/')
    if not srv.startswith('http'): srv = 'https://' + srv
    cred = post(srv + '/api/3.21/auth/signin', {'credentials': {
        'personalAccessTokenName': os.environ['TABLEAU_PAT_NAME'],
        'personalAccessTokenSecret': os.environ['TABLEAU_PAT_SECRET'],
        'site': {'contentUrl': os.environ['TABLEAU_SITE']}}})['credentials']
    q = {'datasource': {'datasourceLuid': DS}, 'query': {'fields': [
        {'fieldCaption': 'Fecha CST (ATC)', 'function': 'TRUNC_DAY', 'fieldAlias': 'dia'},
        {'fieldCaption': 'Callee Login Id', 'fieldAlias': 'login'},
        {'fieldCaption': 'at', 'calculation': f'COUNTD(IF {A} THEN {K} END)'},
        {'fieldCaption': 'dem', 'calculation': f'COUNTD(IF {A} AND [espera]>20 THEN {K} END)'},
        {'fieldCaption': 'tmoS', 'calculation': f'SUM(IF {A} THEN [TMO por llamada] END)', 'maxDecimalPlaces': 0},
        {'fieldCaption': 'espS', 'calculation': f'SUM(IF {A} THEN [espera] END)', 'maxDecimalPlaces': 0}],
        'filters': [
        {'field': {'fieldCaption': 'Fecha CST (ATC)'}, 'filterType': 'QUANTITATIVE_DATE', 'quantitativeFilterType': 'RANGE', 'minDate': desde, 'maxDate': hasta},
        {'field': {'fieldCaption': 'Callee Login Id'}, 'filterType': 'MATCH', 'contains': '@'}]}}
    filas = [r for r in post(srv + '/api/v1/vizql-data-service/query-datasource', q, cred['token'])['data'] if r.get('at')]
    out = construir(filas, mapa)
    with open(salida, 'w') as f: json.dump(out, f, separators=(',', ':'))
    nx = sum(1 for s in out['seudonimos'] if s.startswith('asesor-x'))
    print(f"{len(filas)} filas · {len(out['seudonimos'])} seudónimos "
          f"({len(out['seudonimos']) - nx} del vivo + {nx} ex-asesores) · {out['desde']} → {out['hasta']}")

if __name__ == '__main__':
    main(*sys.argv[1:4])
