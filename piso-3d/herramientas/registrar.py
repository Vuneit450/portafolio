#!/usr/bin/env python3
"""Da de alta en el registro privado a los asesores de Inter ATC.

Corre primero en piso-3d-datos.yml: es el único paso que escribe en el
registro `inter` (los generadores solo lo leen, y el publicador de
biblioteca también). Una persona con dos usuarios recibe un solo número;
se reconoce por el nombre en Agent Activity, igual que en el tablero.

Además deja, fuera del repo, la lista de usuarios y nombres reales con la
que comprobar.py revisa los JSON antes de publicarlos. En el log solo
salen conteos: los de este repo son públicos.

Uso: TABLEAU_* y NN_* en el entorno → python3 registrar.py RUTA_PRIVADA
"""
import json, os, sys, datetime as dt
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from actividad import HC, entrar, fuente, logins_con_llamadas, post
from registro_nn import RegistroNN, cerrar_altas, desde_env, subir_registro_inicial

DESDE = '2026-08-01'                                   # mismo inicio que historico.json
DETALLE = '6d610b03-4fdb-40c9-9355-f056fe9106ec'       # Call_Detail (publicada): la que usa inter-atc.json
ACTIVIDAD = '7245aa3a-0625-4a6d-b772-ab9d3fc582c9'     # Agent Activity (publicada)


def normaliza(nombre):
    return ' '.join(str(nombre or '').upper().split())


def nombre_por_login(filas):
    """{login: nombre con más segundos}: hay usuarios con nombre recapturado."""
    seg = {}
    for r in filas:
        lg, nom = (r.get('login') or '').lower(), normaliza(r.get('nombre'))
        if lg and nom:
            d = seg.setdefault(lg, {})
            d[nom] = d.get(nom, 0) + float(r.get('seg') or 0)
    return {lg: max(d.items(), key=lambda kv: (kv[1], kv[0]))[0] for lg, d in seg.items()}


def agrupar(logins, nombres):
    """Grupos de logins de la misma persona; sin nombre, cada uno por su lado."""
    grupos = {}
    for lg in logins:
        grupos.setdefault(nombres.get(lg) or '\0' + lg, []).append(lg)
    return sorted(grupos.values())


def abrir(campana):
    """desde_env, creando el registro vacío si en R2 todavía no existe
    (404). Cualquier otra respuesta de R2 sigue tumbando la corrida."""
    try:
        return desde_env(campana)
    except RuntimeError as e:
        if 'HTTP 404' not in str(e):
            raise
    subir_registro_inicial(RegistroNN(campana))
    print(f'registro {campana}: creado')
    return desde_env(campana)


def main(ruta_privada):
    repo = os.path.realpath(os.path.join(os.path.dirname(__file__), '..', '..'))
    if os.path.realpath(ruta_privada).startswith(repo + os.sep):
        raise SystemExit('la lista privada no puede quedar dentro del repo')
    registro, secreto, permitir = abrir('inter')
    for campana in ('inter-jefe', 'inter-coordinador'):    # los llena plantilla.py
        abrir(campana)
    srv, tok = entrar()
    url = srv + '/api/v1/vizql-data-service/query-datasource'
    hoy = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=6)).date().isoformat()
    logins = set(logins_con_llamadas(srv, tok, DESDE, hoy))
    detalle = post(url, {'datasource': {'datasourceLuid': DETALLE}, 'query': {'fields': [
        {'fieldCaption': 'Callee Login Id', 'fieldAlias': 'login'},
        {'fieldCaption': 'n', 'calculation': 'COUNT([Call Id])'}],
        'filters': [{'field': {'calculation': f"[Start Time]>='{DESDE}'"}, 'filterType': 'SET', 'values': [True]}]}}, tok).get('data', [])
    logins |= {r['login'].strip().lower() for r in detalle if (r.get('login') or '').strip()}
    if not logins:
        raise SystemExit('Tableau no devolvió asesores: no se toca el registro')
    logins = sorted(logins)
    actividad = post(url, {'datasource': {'datasourceLuid': ACTIVIDAD}, 'query': {'fields': [
        {'fieldCaption': 'Login Id', 'fieldAlias': 'login'},
        {'fieldCaption': 'nombre', 'calculation': "TRIM([First Name] + ' ' + [Last Name])"},
        {'fieldCaption': 'seg', 'calculation': 'SUM(INT([Duration]))'}]}}, tok).get('data', [])
    grupos = agrupar(logins, nombre_por_login(actividad))
    antes = len(registro.entradas)
    nuevos = sum(registro.nn_grupo(secreto, g, permitir) for g in grupos)
    cerrar_altas(registro)
    # nombre, jefe directo y coordinador también son personas
    hc = post(url, {'datasource': {'datasourceLuid': fuente(srv, tok, HC)}, 'options': {'interpretFieldCaptionsAsFieldNames': True}, 'query': {
        'fields': [{'fieldCaption': c} for c in ('login', 'nombre', 'jefe directo', 'coordinador')]}}, tok).get('data', [])
    usuarios = {str(r.get('login') or '').lower() for r in actividad + hc} | set(logins)
    nombres = {normaliza(r.get(c)) for r in actividad + hc for c in ('nombre', 'jefe directo', 'coordinador')}
    with open(ruta_privada, 'w', encoding='utf-8') as f:
        json.dump({'usuarios': sorted(usuarios - {''}), 'nombres': sorted(n for n in nombres if ' ' in n)}, f)
    print(f'{len(logins)} usuarios con llamadas desde {DESDE} · {len(grupos)} personas · '
          f'registro {antes} → {len(registro.entradas)} ({nuevos} altas)')


if __name__ == '__main__':
    main(sys.argv[1])
