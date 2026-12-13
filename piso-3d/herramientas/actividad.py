#!/usr/bin/env python3
"""Genera datos/actividad-AAAA-MM-DD.json: la línea de tiempo REAL de cada asesor en
un día (hora de Ciudad de México), desde Agent Activity (inter_agent_activity).

Cada registro: [asesor-NN, inicio_seg_del_dia, duracion_seg, estado]
  estado: llamada | libre | bano | comida | cap | trabajo | pausa
  (SUPERVISION se omite: es del supervisor, no del asesor)
  El login NUNCA se guarda: se emite su seudónimo fnv8 = FNV-1a 32-bit del
  prefijo del login en minúsculas (parte antes de @), en hex minúsculas con
  ceros a 8 — el mismo esquema que plantilla.json y que el JSON vivo de INTER ATC.

Uso: TABLEAU_* en el entorno →  python3 actividad.py 2026-12-01 datos/actividad-2026-12-01.json
"""
import json, os, sys, urllib.request, datetime as dt

DS = '0fdea3b6-16ed-42df-8888-38e5d9213db5'   # Agent Activity (embebida en el libro INTER ATC de Pruebas)
OFFSET = -6                                    # start_time viene en UTC; CDMX = UTC-6
MOTIVO = {'Bano': 'bano', 'Comida': 'comida', 'Capacitacion': 'cap', 'Coaching supervisor': 'cap', 'Coaching calidad': 'cap',
          'Clima y Cultura': 'cap', 'Emision': 'trabajo', 'WhatsApp - Correo': 'trabajo', 'Llamada de Seguimiento': 'trabajo'}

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

def mapa_nn(viva):
    """Mapa fnv8/login -> 'asesor-NN' desde el JSON vivo (nombre 'Asesor NN'
    + login fnv8). Pasada 9: los datos/ ya no emiten fnv8 (reversible por
    diccionario); el fnv8 solo se usa internamente para cruzar. Si el vivo
    no trae ningún 'Asesor NN' cruzable, se falla SIN escribir."""
    import re as _re
    m = {}
    for a in viva.get('por_asesor', []) + viva.get('por_asesor_semana', []):
        mm = _re.match(r'Asesor (\d+)', str(a.get('nombre') or ''))
        if not mm:
            continue
        nn = 'asesor-' + mm.group(1).zfill(2)
        for l in (a.get('logins') or [a.get('login')]):
            if l:
                m[l.lower()] = nn
                m[fnv8(l)] = nn
    if not m:
        raise SystemExit('mapa_nn: el JSON vivo no trae Asesor NN cruzable; no se escribe')
    return m

def clave_nn(login, mapa):
    lg = (login or '').lower()
    return mapa.get(lg) or mapa.get(fnv8(lg))

def post(url, body, token=None):
    h = {'Content-Type': 'application/json', 'Accept': 'application/json'}
    if token: h['X-Tableau-Auth'] = token
    with urllib.request.urlopen(urllib.request.Request(url, json.dumps(body).encode(), h, method='POST'), timeout=300) as r:
        return json.load(r)

def estado(act, det):
    if act in ('INBOUND_CALL', 'OUTBOUND_CALL'): return 'llamada'
    if act == 'READY': return 'libre'
    if act == 'NOT_READY': return MOTIVO.get(det, 'pausa')
    return None

def main(dia, salida):
    srv = os.environ['TABLEAU_SERVER'].rstrip('/');  srv = srv if srv.startswith('http') else 'https://' + srv
    tok = post(srv + '/api/3.21/auth/signin', {'credentials': {'personalAccessTokenName': os.environ['TABLEAU_PAT_NAME'],
          'personalAccessTokenSecret': os.environ['TABLEAU_PAT_SECRET'], 'site': {'contentUrl': os.environ['TABLEAU_SITE']}}})['credentials']['token']
    d0 = dt.datetime.fromisoformat(dia) - dt.timedelta(hours=OFFSET)          # 00:00 local en UTC
    dias_utc = sorted({(d0 + dt.timedelta(hours=h)).strftime('%Y-%m-%d') for h in (0, 23)})
    filas = []
    for du in dias_utc:
        q = {'datasource': {'datasourceLuid': DS}, 'options': {'interpretFieldCaptionsAsFieldNames': True}, 'query': {'fields': [
            {'fieldCaption': 'login_id'}, {'fieldCaption': 'start_time'},
            {'fieldCaption': 'duration'}, {'fieldCaption': 'activity'}, {'fieldCaption': 'detail'},
            {'fieldCaption': 'id', 'function': 'MIN'}],
            'filters': [{'field': {'fieldCaption': 'start_time'}, 'filterType': 'MATCH', 'startsWith': du},
                        {'field': {'fieldCaption': 'activity'}, 'filterType': 'SET', 'values': ['SUPERVISION'], 'exclude': True}]}}
        filas += post(srv + '/api/v1/vizql-data-service/query-datasource', q, tok).get('data', [])
    # solo los asesores del piso (los del JSON en vivo de INTER ATC)
    viva = json.load(urllib.request.urlopen(urllib.request.Request('https://biblioteca.jesusjonathan171.workers.dev/api/inter-atc.json', headers={'User-Agent': 'Mozilla/5.0 (piso-3d)'}), timeout=60))
    piso = {l.lower() for a in viva.get('por_asesor', []) + viva.get('por_asesor_semana', []) for l in (a.get('logins') or [a.get('login')]) if l}
    mapa = mapa_nn(viva)
    out = []
    for r in filas:
        lg = (r.get('login_id') or '').lower()
        # el JSON vivo trae el login crudo o ya el seudónimo fnv8: aceptar ambas
        if lg not in piso and fnv8(lg) not in piso: continue
        e = estado(r['activity'], r.get('detail') or '')
        if not e or not lg: continue
        t = dt.datetime.fromisoformat(r['start_time']) - d0
        seg = int(t.total_seconds())
        nn = clave_nn(lg, mapa)
        if nn and 0 <= seg < 86400: out.append([nn, seg, int(float(r['duration'] or 0)), e])
    out.sort(key=lambda x: (x[0], x[1]))
    # Llamadas por franja de 30 min (hora CDMX) con las fórmulas de TABLERO INTER:
    # recibidas = atendidas + abandonadas; demoradas = atendidas con espera > 20 s.
    A = '[Scenario Name]<>"default bridge scenario"'; K = '[Call Id] + "|" + [Start Time]'
    qf = {'datasource': {'datasourceLuid': '5ef1d827-c23c-4b03-94c1-8c6b259625e8'}, 'query': {'fields': [
          {'fieldCaption': 'franja', 'calculation': "DATEPART('hour',[Hora CST (ATC)])*2 + IF DATEPART('minute',[Hora CST (ATC)])>=30 THEN 1 ELSE 0 END"},
          {'fieldCaption': 'rec', 'calculation': f'COUNTD(IF [Estatus]<>"0" AND {A} THEN {K} END)'},
          {'fieldCaption': 'at', 'calculation': f'COUNTD(IF [Estatus]="Atendida" AND {A} THEN {K} END)'},
          {'fieldCaption': 'dem', 'calculation': f'COUNTD(IF [Estatus]="Atendida" AND [espera]>20 AND {A} THEN {K} END)'}],
          'filters': [{'field': {'fieldCaption': 'Fecha CST (ATC)'}, 'filterType': 'QUANTITATIVE_DATE', 'quantitativeFilterType': 'RANGE', 'minDate': dia, 'maxDate': dia}]}}
    try:
        fr = post(srv + '/api/v1/vizql-data-service/query-datasource', qf, tok).get('data', [])
        franjas = sorted([[int(x['franja']), x['rec'], x['at'], x['dem']] for x in fr if x.get('franja') is not None])
    except Exception as e:
        print('franjas: sin datos', e); franjas = []
    json.dump({'fuente': 'Agent Activity (inter_agent_activity)', 'dia': dia, 'zona': 'America/Mexico_City (UTC-6)',
               'campos': ['seudonimo', 'inicio_seg', 'duracion_seg', 'estado'], 'registros': out,
               'franjas_campos': ['franja_30min', 'recibidas', 'atendidas', 'demoradas'], 'franjas': franjas}, open(salida, 'w'), separators=(',', ':'))
    print(f'{len(out)} registros · {len({x[0] for x in out})} seudónimos · {dia}')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
