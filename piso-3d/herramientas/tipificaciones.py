#!/usr/bin/env python3
"""Genera datos/tipificaciones.json: TMO por DÍA (hora CDMX), asesor y tipificación
(Agent Disposition Name) desde Call_Detail, para explicar en la ficha DÓNDE se eleva el
TMO de cada asesor (una tipificación específica o pocas llamadas atípicas).

  T[asesor-NN][dia][tipificacion] = [llamadas, tmo_total_seg, tmo_max_seg, atipicas_>20min]

  fnv8 = FNV-1a 32-bit del prefijo del login en minúsculas (parte antes de @),
  en hex minúsculas con ceros a 8 — el mismo esquema que plantilla.json y que
  el JSON vivo de INTER ATC. El login NUNCA se guarda como clave.

Uso: TABLEAU_* en el entorno →  python3 tipificaciones.py datos/tipificaciones.json [desde AAAA-MM-DD]
"""
import json, os, sys, urllib.request, datetime as dt
sys.path.insert(0, os.path.dirname(__file__))
from actividad import post, fnv8, mapa_nn, clave_nn

DS = '6d610b03-4fdb-40c9-9355-f056fe9106ec'   # Call_Detail (inter_call_detail_encuestan)

def main(salida, desde=None):
    srv = os.environ['TABLEAU_SERVER'].rstrip('/');  srv = srv if srv.startswith('http') else 'https://' + srv
    tok = post(srv + '/api/3.21/auth/signin', {'credentials': {'personalAccessTokenName': os.environ['TABLEAU_PAT_NAME'],
          'personalAccessTokenSecret': os.environ['TABLEAU_PAT_SECRET'], 'site': {'contentUrl': os.environ['TABLEAU_SITE']}}})['credentials']['token']
    desde = desde or (dt.date.today().replace(day=1) - dt.timedelta(days=1)).replace(day=1).isoformat()
    meses = sorted({(dt.date.fromisoformat(desde) + dt.timedelta(days=i)).isoformat()[:7] for i in range((dt.date.today() - dt.date.fromisoformat(desde)).days + 2)})
    tmo = "FLOAT(IFNULL([Talk Time],'0'))+FLOAT(IFNULL([Hold Time],'0'))+FLOAT(IFNULL([Acw Time],'0'))"
    q = {'datasource': {'datasourceLuid': DS}, 'options': {'interpretFieldCaptionsAsFieldNames': False}, 'query': {'fields': [
        {'fieldCaption': 'Callee Login Id'},
        {'fieldCaption': 'dia', 'calculation': "STR(DATE(DATEADD('hour',-6,DATETIME(LEFT([Start Time],19)))))"},
        {'fieldCaption': 'Agent Disposition Name'},
        {'fieldCaption': 'n', 'calculation': 'COUNT([Call Id])'},
        {'fieldCaption': 'tot', 'calculation': 'SUM(' + tmo + ')'},
        {'fieldCaption': 'mx', 'calculation': 'MAX(' + tmo + ')'},
        {'fieldCaption': 'at', 'calculation': 'SUM(IIF(' + tmo + '>1200,1,0))'}],
        'filters': [{'field': {'calculation': 'LEFT([Start Time],7)'}, 'filterType': 'SET', 'values': meses},
                    {'field': {'calculation': 'FLOAT(IFNULL([Talk Time],"0"))>0'}, 'filterType': 'SET', 'values': [True]}]}}
    filas = post(srv + '/api/v1/vizql-data-service/query-datasource', q, tok).get('data', [])
    viva = json.load(urllib.request.urlopen(urllib.request.Request('https://biblioteca.jesusjonathan171.workers.dev/api/inter-atc.json', headers={'User-Agent': 'Mozilla/5.0 (piso-3d)'}), timeout=60))
    piso = {l.lower() for a in viva.get('por_asesor', []) + viva.get('por_asesor_semana', []) for l in (a.get('logins') or [a.get('login')]) if l}
    mapa = mapa_nn(viva)
    T, dias = {}, set()
    for r in filas:
        lg = (r.get('Callee Login Id') or '').lower()
        # el JSON vivo trae el login crudo o ya el seudónimo fnv8: aceptar ambas
        if (lg not in piso and fnv8(lg) not in piso) or not r.get('dia'): continue
        try: d = dt.datetime.strptime(r['dia'], '%b %d %Y %I:%M%p').date().isoformat()
        except ValueError: d = r['dia'][:10]
        if d < desde: continue
        dias.add(d); tp = (r.get('Agent Disposition Name') or '').strip() or 'Sin tipificar'
        nn = clave_nn(lg, mapa)
        if not nn: continue
        v = T.setdefault(nn, {}).setdefault(d, {}).setdefault(tp, [0, 0, 0, 0])
        v[0] += int(r['n'] or 0); v[1] += round(float(r['tot'] or 0)); v[2] = max(v[2], round(float(r['mx'] or 0))); v[3] += int(r['at'] or 0)
    json.dump({'fuente': 'Call_Detail (inter_call_detail_encuestan)', 'zona': 'America/Mexico_City (UTC-6)',
               'campos': ['llamadas', 'tmo_total_seg', 'tmo_max_seg', 'atipicas_mas_20min'], 'dias': sorted(dias), 'T': T},
              open(salida, 'w'), separators=(',', ':'), ensure_ascii=False)
    print(f'{len(T)} asesores · {len(dias)} días ({min(dias)} → {max(dias)})')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
