#!/usr/bin/env python3
"""Genera datos/actividad-AAAA-MM-DD.json: la línea de tiempo REAL de cada asesor en
un día (hora de Ciudad de México), desde Agent Activity (inter_agent_activity).

Cada registro: [asesor-NN, inicio_seg_del_dia, duracion_seg, estado]
  estado: llamada | libre | bano | comida | cap | trabajo | pausa
  (SUPERVISION se omite: es del supervisor, no del asesor)
  El login NUNCA se guarda: se emite 'asesor-NN' del registro
  congelado NN (Pasada 10, registro_nn.py; secreto+registro de
  Actions en NN_SECRETO; registro en R2 privado). El NN ya no se
  deriva del JSON vivo.

Uso: TABLEAU_* en el entorno →  python3 actividad.py 2026-12-01 datos/actividad-2026-12-01.json
"""
import json, os, sys, urllib.request, datetime as dt
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from registro_nn import cerrar_altas, desde_env, exigir_publicable

DS = '0fdea3b6-16ed-42df-8888-38e5d9213db5'   # Agent Activity (embebida en el libro INTER ATC de Pruebas)
OFFSET = -6                                    # start_time viene en UTC; CDMX = UTC-6
MOTIVO = {'Bano': 'bano', 'Comida': 'comida', 'Capacitacion': 'cap', 'Coaching supervisor': 'cap', 'Coaching calidad': 'cap',
          'Clima y Cultura': 'cap', 'Emision': 'trabajo', 'WhatsApp - Correo': 'trabajo', 'Llamada de Seguimiento': 'trabajo'}

_REGISTRO = None


def registro_inter():
    """(registro, secreto, permitir_altas) cacheado, desde env Actions."""
    global _REGISTRO
    if _REGISTRO is None:
        _REGISTRO = desde_env("inter")
    return _REGISTRO


def clave_nn(login):
    """'asesor-NN' del login según el registro congelado, o None si el
    login no está en el registro (supervisor, baja, otro tablero: se
    omite como antes se omitía lo que no estaba en el vivo). Con
    NN_PERMITIR_ALTAS=1 un login nuevo recibe NN y cerrar_altas_inter()
    falla la corrida antes de escribir, hasta persistir el secreto."""
    registro, secreto, permitir_altas = registro_inter()
    try:
        return registro.clave(secreto, login, permitir_altas)
    except KeyError:
        return None


def cerrar_altas_inter():
    cerrar_altas(registro_inter()[0])


def ids_vivo(viva):
    """Ids 'asesor-NN' presentes en el JSON vivo (filtro de piso)."""
    ids = {a.get("id") for a in viva.get("por_asesor", [])
           + viva.get("por_asesor_semana", []) if a.get("id")}
    if not ids:
        raise SystemExit("JSON vivo sin id asesor-NN: no se escribe")
    return ids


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
    piso = ids_vivo(viva)
    out = []
    for r in filas:
        lg = (r.get('login_id') or '').lower()
        nn = clave_nn(lg)
        if nn not in piso: continue
        e = estado(r['activity'], r.get('detail') or '')
        if not e or not lg: continue
        t = dt.datetime.fromisoformat(r['start_time']) - d0
        seg = int(t.total_seconds())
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
    cerrar_altas_inter()
    datos_out = {'fuente': 'Agent Activity (inter_agent_activity)', 'dia': dia, 'zona': 'America/Mexico_City (UTC-6)',
               'campos': ['seudonimo', 'inicio_seg', 'duracion_seg', 'estado'], 'registros': out,
               'franjas_campos': ['franja_30min', 'recibidas', 'atendidas', 'demoradas'], 'franjas': franjas}
    exigir_publicable(datos_out, etiquetas_permitidas=(
        [
            'Agent Activity (inter_agent_activity)',
            'America/Mexico_City (UTC-6)']))
    json.dump(datos_out, open(salida, 'w'), separators=(',', ':'))
    print(f'{len(out)} registros · {len({x[0] for x in out})} seudónimos · {dia}')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
