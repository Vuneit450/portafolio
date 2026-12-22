#!/usr/bin/env python3
"""Genera historico.json (detalle diario por asesor) para el filtro de fechas del Piso 3D.

Lee la fuente embebida CALL_SOLO_SERVICE_NAME del libro TABLERO INTER con la
VizQL Data Service API, usando las MISMAS fórmulas del libro:
  atendidas = COUNTD(Call Id|Start Time) con Estatus="Atendida" y sin "default bridge scenario"
  demoradas = atendidas con [espera] > 20
  tmoS / espS = suma de [TMO por llamada] / [espera] de las atendidas (para promediar exacto)

Seudónimos (Pasada 10): el archivo emite 'seudonimos':
["asesor-NN", ...] y las filas indexan esa lista. El NN sale
del registro congelado (registro_nn.py; NN_SECRETO /
registro en R2 privado), ya no del JSON vivo. Quien no está hoy
en el piso (bajas) sale como "asesor-xNNN" disperso HMAC 100..999
(no secuencial, estable entre corridas).
Sin secreto/registro en el entorno se falla SIN escribir.

Uso:  TABLEAU_SERVER=… TABLEAU_SITE=… TABLEAU_PAT_NAME=… TABLEAU_PAT_SECRET=… \
      python3 historico.py 2026-08-01 2026-12-31 salida/historico.json
"""
import json, os, sys, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from actividad import ids_piso
from registro_nn import (candidato_nn, desde_env,
                         exigir_publicable, huella)

DS = '5ef1d827-c23c-4b03-94c1-8c6b259625e8'  # CALL_SOLO_SERVICE_NAME (embebida en TABLERO INTER)
A = '[Estatus]="Atendida" AND [Scenario Name]<>"default bridge scenario"'
K = '[Call Id] + "|" + [Start Time]'

def post(url, body, token=None):
    h = {'Content-Type': 'application/json', 'Accept': 'application/json'}
    if token: h['X-Tableau-Auth'] = token
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers=h, method='POST')
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.load(r)

def construir(filas, registro, secreto, piso=None):
    """Salida historico.json desde filas crudas de Tableau + registro NN.
    ``piso``: ids vigentes; quien no esté ahí sale como baja. Función
    pura (sin red): la verificación la corre con filas falsas."""
    if not filas:
        raise ValueError("sin filas: no se escribe historico vacio")
    logins = sorted({r['login'] for r in filas if r.get('login')})
    seud_de, desconocidos = {}, []
    for lg in logins:
        try:
            clave = registro.clave(secreto, lg)
        except KeyError:
            clave = None
        if clave is None or (piso is not None and clave not in piso):
            desconocidos.append(lg)
        else:
            seud_de[lg] = clave
    # bajas: asesor-xNNN disperso HMAC 100..999
    # (mismo espacio que las altas; no secuencial ni dependiente del
    # conjunto: la misma baja conserva su xNNN entre corridas)
    usados = set()
    for lg in sorted(desconocidos,
                     key=lambda l: huella(secreto, "inter", l)):
        h = huella(secreto, "inter", lg)
        k = 0
        while candidato_nn(secreto, "inter-baja", h, k) in usados:
            k += 1
        n = candidato_nn(secreto, "inter-baja", h, k)
        usados.add(n)
        seud_de[lg] = 'asesor-x%03d' % n
    # lista única (un asesor con 2 logins comparte NN y sus filas se suman al
    # agregar), ordenada: asesor-NN por número, luego asesor-xNN por número
    def orden(s):
        return (1, int(s[8:])) if s.startswith('asesor-x') else (0, int(s[7:]))
    seudonimos = sorted(set(seud_de.values()), key=orden)
    si = {s: i for i, s in enumerate(seudonimos)}
    dias = sorted({r['dia'][:10] for r in filas})
    di = {d: i for i, d in enumerate(dias)}
    out = {'fuente': 'TABLERO INTER · CALL_SOLO_SERVICE_NAME',
           'desde': dias[0], 'hasta': dias[-1],
           'campos': ['dia', 'seudonimo', 'atendidas', 'demoradas', 'tmo_suma_seg', 'espera_suma_seg'],
           'dias': dias, 'seudonimos': seudonimos,
           'filas': [[di[r['dia'][:10]], si[seud_de[r['login']]], r['at'], r['dem'],
                      round(r['tmoS'] or 0), round(r['espS'] or 0)] for r in filas]}
    return out


def main(desde, hasta, salida):
    # Primero el registro: sin secreto/registro se falla sin escribir
    # (y sin gastar la consulta a Tableau).
    registro, secreto = desde_env("inter")[:2]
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
    out = construir(filas, registro, secreto, ids_piso(srv, cred['token']))
    exigir_publicable(out, etiquetas_permitidas=(
        [
            'TABLERO INTER \u00b7 CALL_SOLO_SERVICE_NAME']))
    with open(salida, 'w') as f: json.dump(out, f, separators=(',', ':'))
    nx = sum(1 for s in out['seudonimos'] if s.startswith('asesor-x'))
    print(f"{len(filas)} filas · {len(out['seudonimos'])} seudónimos "
          f"({len(out['seudonimos']) - nx} del piso + {nx} ex-asesores) · {out['desde']} → {out['hasta']}")

if __name__ == '__main__':
    main(*sys.argv[1:4])
