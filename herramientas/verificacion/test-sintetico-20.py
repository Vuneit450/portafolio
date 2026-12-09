"""Prueba sintética del publicador TikTok editado (renumeración
2026-12-09): reproduce la forma del vivo nuevo (COBRANZA TIK TOK,
libro 4cebc0db-fc50-4f70-a43f-44bd7c13772f, 19 asesores, 1 día por
asesor, cumplimiento = valor vivo) y verifica:
- estado_meta al 80 %: 2 cerca / 17 bajo
- cumplimiento_equipo 63.9 (asesor sin días, 0 días, fuera del promedio)
- el asesor sin días sigue en por_asesor con cumplimiento 0.0 y estado
  «Bajo meta (menos de 80%)»
- semana y canales sin cambios de forma (no se tocan)
Este test solo agrega (pub.agregar, sin seudónimos): la clave del
asesor sin días pasa tal cual viene del vivo. Era vieja (fixture o
vivo pre-publicación): «asesor-18». Era nueva (vivo publicado con la
renumeración): «asesor-10». Era nueva (2026-12-09): «asesor-09». El test acepta ambas y fija que no sea
ninguna otra (la renumeración queda fijada por la semilla).
Fixture: endpoint público de tiktok.json (sin secretos ni PAT); si no
hay red, copia fijada en
~/workspace/tiktok-tests-actualizar/tiktok-vivo-fixture.json
(2026-12-08, actualizadoISO 2026-12-08T09:29:14-06:00).
"""
import importlib.util, json, os, re, sys, urllib.request
spec = importlib.util.spec_from_file_location(
    "pub", os.path.join(os.path.dirname(os.path.abspath(__file__)),
                        "publicador-tiktok.py"))
pub = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pub)

ENDPOINT_VIVO = "https://biblioteca.jesusjonathan171.workers.dev/api/tiktok.json"
FIXTURE_VIVO = "/home/hatch/workspace/tiktok-tests-actualizar/tiktok-vivo-fixture.json"

TWB_VIEJO = "/home/hatch/workspace/modelo-inter-x3/tiktok-datos/TIK TOK Comite v23.twb"
MAP_LOGIN_NUEVO = "/home/hatch/workspace/tiktok-renumeracion/maps/login-a-nuevo.json"

def cargar_prohibidos():
    """Logins y nombres reales del roster (43 valores), derivados en
    tiempo de ejecución del .twb viejo ([Calc_Asesor]) + el login 22.º
    del mapa login-a-nuevo.json. Solo se usan para verificar que lo
    emitido no los contiene; nunca se imprimen (solo el conteo)."""
    t = open(TWB_VIEJO, encoding="utf-8", errors="ignore").read()
    m = re.search(r"name='\[Calc_Asesor\]'[^>]*>.*?<calculation[^>]*formula='(.*?)' />", t, re.S)
    pares = re.findall(r"WHEN &apos;([^&]+)&apos; THEN &apos;([^&]+)&apos;", m.group(1))
    vals = {v for par in pares for v in par}
    mapa = json.load(open(MAP_LOGIN_NUEVO, encoding="utf-8"))
    for lg in mapa:
        if lg not in {p[0] for p in pares}:
            vals.add(lg)
    assert len(vals) == 43, len(vals)
    return sorted(vals)

def cargar_vivo():
    try:
        req = urllib.request.Request(ENDPOINT_VIVO, headers={
            "User-Agent": ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                           "AppleWebKit/537.36 (KHTML, like Gecko) "
                           "Chrome/120.0 Safari/537.36")})
        with urllib.request.urlopen(req, timeout=20) as r:
            return json.load(r)
    except Exception:
        return json.load(open(FIXTURE_VIVO))

vivo = cargar_vivo()
filas = []
for a in vivo["por_asesor"]:
    # 1 día con llamadas = cumplimiento vivo; asesor sin días: fila con 0 llamadas
    llamadas = int(round(a["cumplimiento_meta"] / 100.0 * 4000)) if a["dias_con_llamadas"] else 0
    filas.append({
        "agente": a["login"],
        "fecha_dt": "2026-10-19",
        "grupo": "MX_BNPL_G_M1_G1",
        "llamadas_salientes_dia": llamadas,
        "llamadas_contestadas_dia": int(llamadas * 0.5),
        "pago_dia": 0, "monto_cobranza_dia": 0,
        "cantidad_ptp_dia": 0, "monto_ptp_dia": 0, "monto_kp_dia": 0,
        "horas_trabajadas_dia": 8,
        "fecha_ingreso_agente": "2025-01-01",
    })
# el asesor sin días necesita filas para aparecer en por_asesor (ya tiene 1 con 0 llamadas)
(equipo, cump_eq, por_asesor, por_canal, serie, fechas, semana,
 por_asesor_semana, por_canal_semana, serie_mensual) = pub.agregar(filas)
from collections import Counter
estados = Counter(a["estado_meta"] for a in por_asesor)
osc = [a for a in por_asesor if a["dias_con_llamadas"] == 0][0]
cero_in = [a for a in vivo["por_asesor"] if a["dias_con_llamadas"] == 0][0]["login"]
print("cumplimiento_equipo:", cump_eq, "(esperado 63.9)")
print("estado_meta:", dict(estados), "(esperado 2 cerca / 17 bajo al 80 %)")
print("asesor sin días:", osc["login"], osc["cumplimiento_meta"], osc["estado_meta"],
      "dias:", osc["dias_con_llamadas"], "(esperado", cero_in, "0.0 Bajo meta (menos de 80%) 0)")
print("mediana por_asesor (no se toca en el publicador):",
      sorted(a["cumplimiento_meta"] for a in por_asesor)[9])
prohibidos = cargar_prohibidos()
texto_salida = json.dumps({"por_asesor": por_asesor,
                           "por_asesor_semana": por_asesor_semana}, ensure_ascii=False)
filtrados = [r for r in prohibidos if r and r in texto_salida]
print("sin PII en la salida (0 de %d valores reales): %s"
      % (len(prohibidos), "OK" if not filtrados else "FALLO %d" % len(filtrados)))
ok = (not filtrados and cump_eq == 63.9 and estados.get("Cerca o en meta (80% o más)") == 2
      and estados.get("Bajo meta (menos de 80%)") == 17
      and osc["login"] == cero_in and cero_in in ("asesor-18", "asesor-10", "asesor-09")
      and osc["cumplimiento_meta"] == 0.0 and osc["estado_meta"] == "Bajo meta (menos de 80%)"
      and osc["dias_con_llamadas"] == 0 and len(por_asesor) == 19)
print("RESULTADO:", "APTO" if ok else "FALLO")
sys.exit(0 if ok else 1)
