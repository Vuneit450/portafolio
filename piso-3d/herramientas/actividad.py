#!/usr/bin/env python3
"""Genera datos/actividad-AAAA-MM-DD.json: la línea de tiempo REAL de cada asesor en
un día (hora de Ciudad de México), desde Agent Activity (inter_agent_activity).

Cada registro: [asesor-NN, inicio_seg_del_dia, duracion_seg, estado]
  estado: llamada | libre | bano | comida | cap | trabajo | pausa
  (SUPERVISION se omite: es del supervisor, no del asesor)
  El login NUNCA se guarda: se emite 'asesor-NNN' del registro
  congelado (registro_nn.py; NN_SECRETO de Actions, registro en R2
  privado). Las altas las hace registrar.py, que corre primero; aquí
  y en los demás generadores el registro solo se lee.

Uso: TABLEAU_* y NN_* en el entorno →  python3 actividad.py datos 2026-12-01 [2026-12-02 ...]
"""
import json, os, sys, urllib.error, urllib.request, datetime as dt
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from registro_nn import desde_env, exigir_publicable

LIBRO = '3ab4df3d-818f-4109-b62c-d57996905c2b'  # TABLERO INTER: de sus fuentes embebidas salen todos los datos
ACTIVIDAD, LLAMADAS, HC = 'Agent Activity', 'CALL_SOLO_SERVICE_NAME', 'HC'
OFFSET = -6                                    # start_time viene en UTC; CDMX = UTC-6
MOTIVO = {'Bano': 'bano', 'Comida': 'comida', 'Capacitacion': 'cap', 'Coaching supervisor': 'cap', 'Coaching calidad': 'cap',
          'Clima y Cultura': 'cap', 'Emision': 'trabajo', 'WhatsApp - Correo': 'trabajo', 'Llamada de Seguimiento': 'trabajo'}

_REGISTRO = None


def registro_inter():
    """(registro, secreto) cacheado, desde env Actions."""
    global _REGISTRO
    if _REGISTRO is None:
        _REGISTRO = desde_env("inter")[:2]
    return _REGISTRO


def clave_nn(login):
    """'asesor-NNN' del login según el registro congelado, o None si no
    está (supervisor, otra campaña): el llamador lo omite."""
    registro, secreto = registro_inter()
    try:
        return registro.clave(secreto, login)
    except KeyError:
        return None


def logins_con_llamadas(srv, tok, desde, hasta):
    """Logins con llamadas atendidas de Inter ATC en el rango (CDMX)."""
    at = ('COUNTD(IF [Estatus]="Atendida" AND [Scenario Name]<>"default bridge scenario" '
          'THEN [Call Id] + "|" + [Start Time] END)')
    q = {'datasource': {'datasourceLuid': fuente(srv, tok, LLAMADAS)}, 'query': {'fields': [
        {'fieldCaption': 'Callee Login Id', 'fieldAlias': 'login'}, {'fieldCaption': 'at', 'calculation': at}],
        'filters': [{'field': {'fieldCaption': 'Fecha CST (ATC)'}, 'filterType': 'QUANTITATIVE_DATE', 'quantitativeFilterType': 'RANGE', 'minDate': desde, 'maxDate': hasta},
                    {'field': {'fieldCaption': 'Callee Login Id'}, 'filterType': 'MATCH', 'contains': '@'}]}}
    filas = post(srv + '/api/v1/vizql-data-service/query-datasource', q, tok).get('data', [])
    return sorted({r['login'].lower() for r in filas if r.get('login') and r.get('at')})


def ids_piso(srv, tok, dia=None):
    """Ids del piso en `dia` (hoy por defecto): quien atendió llamadas en
    ese mes o en esa semana, la misma regla que inter-atc.json. Se
    pregunta a Tableau: leer inter-atc.json exige sesión desde el
    2026-12-15 y además ese JSON depende del registro que llena este bot."""
    hoy = dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=OFFSET)
    d = dt.date.fromisoformat(dia) if dia else hoy.date()
    lunes = d - dt.timedelta(days=d.weekday())
    fin_mes = (d.replace(day=28) + dt.timedelta(days=4)).replace(day=1) - dt.timedelta(days=1)
    desde, hasta = min(d.replace(day=1), lunes), max(fin_mes, lunes + dt.timedelta(days=6))
    logins = logins_con_llamadas(srv, tok, desde.isoformat(), hasta.isoformat())
    ids = {clave_nn(l) for l in logins} - {None}
    if not ids:
        raise SystemExit('sin asesores del piso en el registro: correr registrar.py primero')
    return ids


def post(url, body, token=None):
    """JSON de Tableau: POST con cuerpo, GET sin él. Si falla dice el código
    de error de Tableau y nada más: los logs de este repo son públicos."""
    h = {'Content-Type': 'application/json', 'Accept': 'application/json'}
    if token: h['X-Tableau-Auth'] = token
    req = urllib.request.Request(url, body and json.dumps(body).encode(), h, method='POST' if body else 'GET')
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        try: d = json.load(e); codigo = d.get('errorCode') or (d.get('error') or {}).get('code')
        except Exception: codigo = None
        raise RuntimeError(f'Tableau respondió {e.code} (código {codigo})') from None


_FUENTES = {}


def fuente(srv, tok, nombre):
    """Id de una fuente embebida en TABLERO INTER, buscada por su nombre:
    el id cambia cada vez que el libro se vuelve a publicar."""
    if not _FUENTES:
        nuevas = {}
        for c in post(f'{srv}/api/3.21/sites/{_SITIO[srv]}/workbooks/{LIBRO}/connections', None, tok)['connections']['connection']:
            d = c.get('datasource') or {}
            if d.get('id'): nuevas.setdefault(d.get('name') or '', d['id'])
        _FUENTES.update(nuevas)               # de un golpe: actividad.py consulta en 4 hilos
    for n, luid in _FUENTES.items():
        if n == nombre or n.startswith(nombre + ' ('): return luid
    raise SystemExit(f'TABLERO INTER ya no trae la fuente {nombre}')

def estado(act, det):
    if act in ('INBOUND_CALL', 'OUTBOUND_CALL'): return 'llamada'
    if act == 'READY': return 'libre'
    if act == 'NOT_READY': return MOTIVO.get(det, 'pausa')
    return None

_SITIO = {}


def entrar():
    """(servidor, token) de Tableau. Cada inicio de sesión con el mismo
    PAT tumba al anterior: uno por corrida, no uno por día."""
    srv = os.environ['TABLEAU_SERVER'].rstrip('/');  srv = srv if srv.startswith('http') else 'https://' + srv
    cred = post(srv + '/api/3.21/auth/signin', {'credentials': {'personalAccessTokenName': os.environ['TABLEAU_PAT_NAME'],
          'personalAccessTokenSecret': os.environ['TABLEAU_PAT_SECRET'], 'site': {'contentUrl': os.environ['TABLEAU_SITE']}}})['credentials']
    _SITIO[srv] = cred['site']['id']
    return srv, cred['token']

def generar(srv, tok, dia, salida):
    d0 = dt.datetime.fromisoformat(dia) - dt.timedelta(hours=OFFSET)          # 00:00 local en UTC
    dias_utc = sorted({(d0 + dt.timedelta(hours=h)).strftime('%Y-%m-%d') for h in (0, 23)})
    filas = []
    for du in dias_utc:
        q = {'datasource': {'datasourceLuid': fuente(srv, tok, ACTIVIDAD)}, 'options': {'interpretFieldCaptionsAsFieldNames': True}, 'query': {'fields': [
            {'fieldCaption': 'login_id'}, {'fieldCaption': 'start_time'},
            {'fieldCaption': 'duration'}, {'fieldCaption': 'activity'}, {'fieldCaption': 'detail'},
            {'fieldCaption': 'id', 'function': 'MIN'}],
            'filters': [{'field': {'fieldCaption': 'start_time'}, 'filterType': 'MATCH', 'startsWith': du},
                        {'field': {'fieldCaption': 'activity'}, 'filterType': 'SET', 'values': ['SUPERVISION'], 'exclude': True}]}}
        filas += post(srv + '/api/v1/vizql-data-service/query-datasource', q, tok).get('data', [])
    piso = ids_piso(srv, tok, dia)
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
    qf = {'datasource': {'datasourceLuid': fuente(srv, tok, LLAMADAS)}, 'query': {'fields': [
          {'fieldCaption': 'franja', 'calculation': "DATEPART('hour',[Hora CST (ATC)])*2 + IF DATEPART('minute',[Hora CST (ATC)])>=30 THEN 1 ELSE 0 END"},
          {'fieldCaption': 'rec', 'calculation': f'COUNTD(IF [Estatus]<>"0" AND {A} THEN {K} END)'},
          {'fieldCaption': 'at', 'calculation': f'COUNTD(IF [Estatus]="Atendida" AND {A} THEN {K} END)'},
          {'fieldCaption': 'dem', 'calculation': f'COUNTD(IF [Estatus]="Atendida" AND [espera]>20 AND {A} THEN {K} END)'}],
          'filters': [{'field': {'fieldCaption': 'Fecha CST (ATC)'}, 'filterType': 'QUANTITATIVE_DATE', 'quantitativeFilterType': 'RANGE', 'minDate': dia, 'maxDate': dia}]}}
    try:
        fr = post(srv + '/api/v1/vizql-data-service/query-datasource', qf, tok).get('data', [])
        franjas = sorted([[int(x['franja']), x['rec'], x['at'], x['dem']] for x in fr if x.get('franja') is not None])
    except Exception as e:
        print('franjas: sin datos', type(e).__name__); franjas = []
    if not out and not franjas:
        # Domingo, festivo o fuente sin cargar: un archivo vacío dejaría
        # el piso en blanco, porque abre en el último día del índice.
        print(f'{dia}: sin datos en Tableau, no se escribe'); return
    datos_out = {'fuente': 'Agent Activity (inter_agent_activity)', 'dia': dia, 'zona': 'America/Mexico_City (UTC-6)',
               'campos': ['seudonimo', 'inicio_seg', 'duracion_seg', 'estado'], 'registros': out,
               'franjas_campos': ['franja_30min', 'recibidas', 'atendidas', 'demoradas'], 'franjas': franjas}
    exigir_publicable(datos_out, etiquetas_permitidas=(
        [
            'Agent Activity (inter_agent_activity)',
            'America/Mexico_City (UTC-6)']))
    with open(salida, 'w') as f: json.dump(datos_out, f, separators=(',', ':'))
    print(f'{len(out)} registros · {len({x[0] for x in out})} seudónimos · {dia}')

def main(carpeta, dias):
    registro_inter()                       # sin registro se falla antes de consultar
    srv, tok = entrar()
    with ThreadPoolExecutor(4) as ex:
        for f in [ex.submit(generar, srv, tok, d, os.path.join(carpeta, f'actividad-{d}.json')) for d in dias]:
            f.result()

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:])
