#!/usr/bin/env python3
"""Genera datos/plantilla.json: datos generales de cada asesor del piso,
tomados de la plantilla (HC, embebida en el libro TABLERO INTER).

  P[asesor-NN] = [no_empleado, puesto, turno, cartera, jefe_directo, coordinador]

  La clave es 'asesor-NN' del registro congelado NN (Pasada 10,
  registro_nn.py; NN_SECRETO de Actions, registro en R2 privado).
  El login NUNCA se guarda como clave.

Solo se guardan asesores activos que aparecen en el piso (mismo filtro que los demás
datos). No se guardan teléfonos, correos personales, CURP, RFC, sueldos ni direcciones.

SEUDONIMIZACIÓN (desde 2026-12-10; los valores HC llegan en crudo y NO deben
publicarse tal cual):
  - jefe directo  -> "Jefe NN"          (NN = número estable por persona)
  - coordinador   -> "Coordinador NN"
  - no_empleado   -> "-" siempre (decisión de Jonathan 2026-12-09: no reponer
    los números; el piso muestra "-").
  - Centinelas ("Sin definir", "No considerar", vacío) pasan TAL CUAL: no son
    personas y el piso ya los trata como "sin jefe" / sin coordinador.

MECANISMO DE MAPEO (Pasada 10): jefe/coordinador salen de sus
registros congelados en R2 privado (inter-jefe /
inter-coordinador, huellas HMAC con NN_SECRETO).
Ya NO existe datos/plantilla-mapeo.json en Pages: un sha256 de
nombre era reversible por diccionario de candidatos. Un nombre
nuevo es alta fail-closed (NN_PERMITIR_ALTAS + persistir en R2 actualizado y repetir); un NN nunca se reusa. La
migración inicial puede conservar los NN actuales construyendo
el registro en privado desde los nombres (ver INFORME Pasada 10);
si no, jefe/coordinador renumeran en la misma ventana.

QUIRK DEL WORKFLOW: plantilla.py corre como `... || echo "plantilla: sin cambios"`,
así que un fallo del generador NO falla el job y la plantilla vieja seguiría en
vivo. Tras desplegar este arreglo, vigilar el log de la primera corrida :23 y
confirmar que el commit del bot trae la plantilla seudonimizada.

Uso: TABLEAU_* en el entorno →  python3 plantilla.py datos/plantilla.json
"""
import json, os, sys, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from actividad import post, clave_nn, ids_vivo, cerrar_altas_inter
from registro_nn import cerrar_altas, desde_env, exigir_publicable

HC = '3222f9cb-5883-40c2-8d2c-5e0a3835ad26'   # HC (venta.hc_tablero), embebida en TABLERO INTER
CAMPOS = ['no. empleado', 'puesto', 'turno', 'cartera', 'jefe directo', 'coordinador']
CENTINELAS = {'sin definir', 'no considerar', ''}


def normaliza(nombre):
    """Nombre canónico para la huella: minúsculas, espacios colapsados."""
    return ' '.join((nombre or '').split()).casefold()


def seudonimo(registro, secreto, permitir_altas, etiqueta, valor):
    """'Jefe NN' / 'Coordinador NN' del registro congelado; los
    centinelas pasan tal cual (no son personas)."""
    if normaliza(valor) in CENTINELAS:
        return (valor or '').strip()
    nn = registro.nn(secreto, normaliza(valor), permitir_altas)
    return '%s %d' % (etiqueta, nn)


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
    piso = ids_vivo(viva)
    crudo = {}
    for r in filas:
        lg = (r.get('login') or '').lower()
        nn = clave_nn(lg)
        if nn in piso:
            crudo[nn] = [(r.get(c) or '').strip() for c in CAMPOS]
    reg_jefe, sec_jefe, alt_jefe = desde_env("inter-jefe")
    reg_coord, sec_coord, alt_coord = desde_env("inter-coordinador")
    P = {}
    for clave, v in crudo.items():
        P[clave] = ['-', v[1], v[2], v[3],
                    seudonimo(reg_jefe, sec_jefe, alt_jefe, 'Jefe', v[4]),
                    seudonimo(reg_coord, sec_coord, alt_coord,
                              'Coordinador', v[5])]
    cerrar_altas_inter()
    cerrar_altas(reg_jefe)
    cerrar_altas(reg_coord)
    datos_out = {'fuente': 'HC (plantilla) · TABLERO INTER', 'campos': ['no_empleado', 'puesto', 'turno', 'cartera', 'jefe_directo', 'coordinador'],
               'P': P}
    exigir_publicable(datos_out, etiquetas_permitidas=(
        [
            'HC (plantilla) \u00b7 TABLERO INTER']))
    json.dump(datos_out, open(salida, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(P)} asesores del piso con plantilla (de {len(piso)} en el piso)')

if __name__ == '__main__':
    main(sys.argv[1])
