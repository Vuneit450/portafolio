#!/usr/bin/env python3
"""Genera datos/plantilla.json: datos generales NO sensibles de cada asesor del piso,
tomados de la plantilla (HC, embebida en el libro TABLERO INTER).

  P[fnv8(login)] = [no_empleado, puesto, turno, cartera, jefe_directo, coordinador]

  fnv8 = FNV-1a 32-bit del prefijo del login en minúsculas (parte antes de @),
  en hex minúsculas con ceros a 8 — el mismo esquema que el JSON vivo de INTER ATC.
  El login NUNCA se guarda como clave (las claves ya salen así desde 2026-12-08).

Solo se guardan asesores activos que aparecen en el piso (mismo filtro que los demás
datos). No se guardan teléfonos, correos personales, CURP, RFC, sueldos ni direcciones.

Uso: TABLEAU_* en el entorno →  python3 plantilla.py datos/plantilla.json
"""
import json, os, sys, urllib.request
sys.path.insert(0, os.path.dirname(__file__))
from actividad import post, fnv8

HC = '3222f9cb-5883-40c2-8d2c-5e0a3835ad26'   # HC (venta.hc_tablero), embebida en TABLERO INTER
CAMPOS = ['no. empleado', 'puesto', 'turno', 'cartera', 'jefe directo', 'coordinador']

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
    P = {}
    for r in filas:
        lg = (r.get('login') or '').lower()
        # el JSON vivo trae el login crudo o ya el seudónimo fnv8: aceptar ambas
        if lg in piso or fnv8(lg) in piso:
            P[fnv8(lg)] = [(r.get(c) or '').strip() for c in CAMPOS]
    json.dump({'fuente': 'HC (plantilla) · TABLERO INTER', 'campos': ['no_empleado', 'puesto', 'turno', 'cartera', 'jefe_directo', 'coordinador'],
               'P': P}, open(salida, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(P)} asesores del piso con plantilla (de {len(piso)} en el piso)')

if __name__ == '__main__':
    main(sys.argv[1])
