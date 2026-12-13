#!/usr/bin/env python3
"""Genera datos/auxiliares.json: minutos y veces por DÍA (hora CDMX) y asesor en cada
estado de Agent Activity, para que las salas (baño, comedor, capacitación) y los
cuadrantes de auxiliares respondan al PERIODO elegido, no solo al día cargado.

  L[asesor-NN][dia] = [bano_min, bano_n, comida_min, comida_n, pausa_min, pausa_n,
                   cap_min, cap_n, llamada_min, libre_min, trabajo_min]
  H[asesor-NN][dia] = [entrada_min, salida_min]   (minuto del día; para el kárdex)

  fnv8 = FNV-1a 32-bit del prefijo del login en minúsculas (parte antes de @),
  en hex minúsculas con ceros a 8 — el mismo esquema que plantilla.json y que
  el JSON vivo de INTER ATC. El login NUNCA se guarda como clave.

Uso: TABLEAU_* en el entorno →  python3 auxiliares.py datos/auxiliares.json
"""
import json, os, sys, urllib.request, datetime as dt
sys.path.insert(0, os.path.dirname(__file__))
from actividad import post, estado, DS, fnv8, mapa_nn, clave_nn

def main(salida):
    srv = os.environ['TABLEAU_SERVER'].rstrip('/');  srv = srv if srv.startswith('http') else 'https://' + srv
    tok = post(srv + '/api/3.21/auth/signin', {'credentials': {'personalAccessTokenName': os.environ['TABLEAU_PAT_NAME'],
          'personalAccessTokenSecret': os.environ['TABLEAU_PAT_SECRET'], 'site': {'contentUrl': os.environ['TABLEAU_SITE']}}})['credentials']['token']
    q = {'datasource': {'datasourceLuid': DS}, 'options': {'interpretFieldCaptionsAsFieldNames': True}, 'query': {'fields': [
        {'fieldCaption': 'login_id'},
        {'fieldCaption': 'dia', 'calculation': "STR(DATE(DATEADD('hour',-6,DATETIME(LEFT([start_time],19)))))"},
        {'fieldCaption': 'activity'}, {'fieldCaption': 'detail'},
        {'fieldCaption': 'seg', 'calculation': 'SUM(FLOAT([duration]))'}, {'fieldCaption': 'n', 'calculation': 'COUNT([duration])'}],
        'filters': [{'field': {'fieldCaption': 'activity'}, 'filterType': 'SET', 'values': ['NOT_READY', 'INBOUND_CALL', 'OUTBOUND_CALL', 'READY']}]}}
    filas = post(srv + '/api/v1/vizql-data-service/query-datasource', q, tok).get('data', [])
    viva = json.load(urllib.request.urlopen(urllib.request.Request('https://biblioteca.jesusjonathan171.workers.dev/api/inter-atc.json', headers={'User-Agent': 'Mozilla/5.0 (piso-3d)'}), timeout=60))
    piso = {l.lower() for a in viva.get('por_asesor', []) + viva.get('por_asesor_semana', []) for l in (a.get('logins') or [a.get('login')]) if l}
    mapa = mapa_nn(viva)
    POS = {'bano': 0, 'comida': 2, 'pausa': 4, 'cap': 6}
    L, dias = {}, set()
    for r in filas:
        lg = (r.get('login_id') or '').lower()
        # el JSON vivo trae el login crudo o ya el seudónimo fnv8: aceptar ambas
        if lg not in piso and fnv8(lg) not in piso: continue
        e = estado(r['activity'], r.get('detail') or '')
        if not e: continue
        try: d = dt.datetime.strptime(r['dia'], '%b %d %Y %I:%M%p').date().isoformat()
        except ValueError: d = r['dia'][:10]
        dias.add(d)
        nn = clave_nn(lg, mapa)
        if not nn: continue
        v = L.setdefault(nn, {}).setdefault(d, [0] * 11)
        m = float(r['seg'] or 0) / 60
        if e in POS: v[POS[e]] += m; v[POS[e] + 1] += int(r['n'] or 0)
        elif e == 'llamada': v[8] += m
        elif e == 'libre': v[9] += m
        elif e == 'trabajo': v[10] += m
    # entrada y salida del día (minuto del día, hora CDMX) para el kárdex de asistencia
    T = "DATEADD('hour',-6,DATETIME(LEFT([start_time],19)))"
    q2 = {'datasource': {'datasourceLuid': DS}, 'options': {'interpretFieldCaptionsAsFieldNames': True}, 'query': {'fields': [
        {'fieldCaption': 'login_id'}, {'fieldCaption': 'dia', 'calculation': 'STR(DATE(' + T + '))'},
        {'fieldCaption': 'ini', 'calculation': "MIN(DATEPART('hour'," + T + ")*60+DATEPART('minute'," + T + "))"},
        {'fieldCaption': 'fin', 'calculation': "MAX(DATEPART('hour'," + T + ")*60+DATEPART('minute'," + T + ")+FLOAT([duration])/60)"}],
        'filters': q['query']['filters']}}
    H = {}
    for r in post(srv + '/api/v1/vizql-data-service/query-datasource', q2, tok).get('data', []):
        lg = (r.get('login_id') or '').lower()
        if (lg not in piso and fnv8(lg) not in piso) or r.get('ini') is None: continue
        try: d = dt.datetime.strptime(r['dia'], '%b %d %Y %I:%M%p').date().isoformat()
        except ValueError: d = r['dia'][:10]
        nn = clave_nn(lg, mapa)
        if not nn: continue
        H.setdefault(nn, {})[d] = [int(r['ini']), int(round(min(float(r['fin']), 1440)))]
    for lg in L:
        for d in L[lg]: L[lg][d] = [round(x, 1) if i not in (1, 3, 5, 7) else x for i, x in enumerate(L[lg][d])]
    json.dump({'fuente': 'Agent Activity (inter_agent_activity)', 'zona': 'America/Mexico_City (UTC-6)',
               'campos': ['bano_min', 'bano_n', 'comida_min', 'comida_n', 'pausa_min', 'pausa_n', 'cap_min', 'cap_n', 'llamada_min', 'libre_min', 'trabajo_min'],
               'dias': sorted(dias), 'L': L, 'H': H}, open(salida, 'w'), separators=(',', ':'))
    print(f'{len(L)} asesores · {len(dias)} días ({min(dias)} → {max(dias)})')

if __name__ == '__main__':
    main(sys.argv[1])
