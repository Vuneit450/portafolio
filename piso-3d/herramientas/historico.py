#!/usr/bin/env python3
"""Genera historico.json (detalle diario por asesor) para el filtro de fechas del Piso 3D.

Lee la fuente embebida CALL_SOLO_SERVICE_NAME del libro TABLERO INTER con la
VizQL Data Service API, usando las MISMAS fórmulas del libro:
  atendidas = COUNTD(Call Id|Start Time) con Estatus="Atendida" y sin "default bridge scenario"
  demoradas = atendidas con [espera] > 20
  tmoS / espS = suma de [TMO por llamada] / [espera] de las atendidas (para promediar exacto)

Uso:  TABLEAU_SERVER=… TABLEAU_SITE=… TABLEAU_PAT_NAME=… TABLEAU_PAT_SECRET=… \
      python3 historico.py 2026-08-01 2026-12-31 salida/historico.json
"""
import json, os, sys, urllib.request

def fnv8(login):
    """Seudónimo estable del login: FNV-1a 32-bit del prefijo en minúsculas
    (parte antes de @), en hex minúsculas con ceros a 8. Mismo esquema que
    plantilla.json y que el JSON vivo de INTER ATC; el login nunca se guarda."""
    p = (login or '').lower().split('@', 1)[0]
    h = 2166136261
    for c in p:
        h = (h ^ ord(c)) & 0xFFFFFFFF
        h = (h * 16777619) & 0xFFFFFFFF
    return format(h, '08x')

DS = '5ef1d827-c23c-4b03-94c1-8c6b259625e8'  # CALL_SOLO_SERVICE_NAME (embebida en TABLERO INTER)
A = '[Estatus]="Atendida" AND [Scenario Name]<>"default bridge scenario"'
K = '[Call Id] + "|" + [Start Time]'

def post(url, body, token=None):
    h = {'Content-Type': 'application/json', 'Accept': 'application/json'}
    if token: h['X-Tableau-Auth'] = token
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers=h, method='POST')
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.load(r)

def main(desde, hasta, salida):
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
    dias = sorted({r['dia'][:10] for r in filas}); logins = sorted({fnv8(r['login']) for r in filas})
    di = {d: i for i, d in enumerate(dias)}; li = {l: i for i, l in enumerate(logins)}
    out = {'fuente': 'TABLERO INTER · CALL_SOLO_SERVICE_NAME', 'desde': dias[0], 'hasta': dias[-1],
           'campos': ['dia', 'seudonimo', 'atendidas', 'demoradas', 'tmo_suma_seg', 'espera_suma_seg'],
           'dias': dias, 'logins': logins,
           'filas': [[di[r['dia'][:10]], li[fnv8(r['login'])], r['at'], r['dem'], round(r['tmoS'] or 0), round(r['espS'] or 0)] for r in filas]}
    with open(salida, 'w') as f: json.dump(out, f, separators=(',', ':'))
    print(f'{len(filas)} filas · {len(logins)} seudónimos · {dias[0]} → {dias[-1]}')

if __name__ == '__main__':
    main(*sys.argv[1:4])
