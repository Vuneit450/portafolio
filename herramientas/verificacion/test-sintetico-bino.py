"""Prueba sintética del publicador TikTok con seudónimo (J2 real),
corte Bino al 80%, renumeración 2026-12-09 (orden aleatorio con semilla fija).

Reproduce la forma del vivo nuevo (COBRANZA TIK TOK, libro
4cebc0db-fc50-4f70-a43f-44bd7c13772f, 19 asesores, 1 día por asesor,
cumplimiento = valor vivo) y verifica:
- el JSON emitido NO trae ni un solo login CRM ni nombre real
  (ni en por_asesor, ni en por_asesor_semana, ni en
  extras.agentes_sin_datos, ni en ningún otro campo). La lista de
  valores prohibidos se derivan en tiempo de ejecución del .twb
  viejo ([Calc_Asesor]) + el login 22.º del mapa y nunca se imprimen:
  este archivo
  solo trae seudónimos asesor-NN.
- la numeración es la PERMUTACIÓN CON SEMILLA FIJA sobre TODO el
  roster vivo (22 claves asesor-NN): el mapeo esperado se calcula
  aquí de forma independiente (random.Random(semilla) sobre la unión
  ordenada) y debe coincidir con el que emite el publicador. La
  permutación NO es la identidad (nadie conserva su número viejo) y
  es biyectiva sobre 01-22. Los 3 sin filas son 05, 11 y 16 (antes
  02, 08 y 21). El asesor sin entrada en la plantilla es asesor-09
  (antes asesor-10): NO está en el roster (sin jefe en Padron) pero
  SÍ tiene datos en el vivo: el publicador lo incluye por la unión
  (caso sin ELSE) con cumplimiento 0.0.
- cada asesor conserva sus métricas (llamadas, cumplimiento) bajo su
  seudónimo; los KPIs no cambian (63.9, 584.415 llamadas en vivo;
  aquí la suma sintética de 1 día)
- mes y semana usan el mismo número para el mismo asesor
- validar() ACEPTA el JSON nuevo y RECHAZA un JSON con login/nombre
  no seudónimo (sintético, sin valores reales: el vivo viejo con PII
  ya no existe como archivo; el endpoint sirve seudónimos desde J2)
- META DEL EQUIPO 80% (Jonathan 06 dic 2026): kpis.meta == 80, y
  estado_meta corta en 80% (UMBRAL_CERCA = 0.80, como el libro):
  2 cerca / 17 bajo con los datos de ejemplo
- Fixture: endpoint público de tiktok.json (sin secretos ni PAT);
  si no hay red, copia fijada en
  ~/workspace/tiktok-tests-actualizar/tiktok-vivo-fixture.json.
  Roster: plantilla.json de este mismo lote (P, 21 entradas).
- §6 (alias() del piso, renumerado): el piso ya NO deriva números
  del orden: respeta el nombre «Asesor NN» que emite el JSON. Aquí
  se verifica que un alias() que derivara del orden (comprimir los
  19 emitidos a 01-19) NO coincidiría con los nombres emitidos, y que
  los 3 que faltan entre los 19 emitidos son exactamente
  agentes_sin_datos.
- La semilla NUNCA va en este archivo: se lee de TIKTOK_RENUM_SEED
  (o del archivo local maps/seed.local, fuera del repo). Sin ella el
  publicador falla ruidoso y el test reporta FALLO.
"""
import importlib.util, json, os, random, re, sys, urllib.request

BASE = os.path.dirname(os.path.abspath(__file__))
if not os.environ.get("TIKTOK_RENUM_SEED"):
    try:
        with open("/home/hatch/workspace/tiktok-renumeracion/maps/seed.local") as _f:
            os.environ["TIKTOK_RENUM_SEED"] = _f.read().strip()
    except OSError:
        pass  # el publicador fallará ruidoso con el mensaje de la semilla
SEMILLA = os.environ.get("TIKTOK_RENUM_SEED", "")

spec = importlib.util.spec_from_file_location(
    "pub", os.path.join(BASE, "publicador-tiktok.py"))
pub = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pub)

ENDPOINT_VIVO = "https://biblioteca.jesusjonathan171.workers.dev/api/tiktok.json"
FIXTURE_VIVO = "/home/hatch/workspace/tiktok-tests-actualizar/tiktok-vivo-fixture.json"
PLANTILLA = os.path.join(BASE, "plantilla.json")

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

def cargar_roster():
    """Roster del lote: 21 entradas asesor-NN (01-22 sin asesor-09)."""
    return dict(json.load(open(PLANTILLA))["P"])

def permutacion_esperada(universo):
    """Mapeo esperado, calculado aquí de forma independiente del
    publicador: misma semilla, mismo algoritmo (shuffle de la unión
    ordenada con random.Random)."""
    orden = sorted(universo)
    random.Random(SEMILLA).shuffle(orden)
    return {lg: ("asesor-%02d" % (i + 1), "Asesor %02d" % (i + 1))
            for i, lg in enumerate(orden)}

vivo = cargar_vivo()
roster = cargar_roster()
filas = []
for a in vivo["por_asesor"]:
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

datos = pub.construir_json(filas, vivo["actualizadoISO"], roster,
                           vivo["extras"]["fuentes"])
fallos = []
def t(nombre, cond, extra=""):
    print(("OK  " if cond else "FALLO ") + nombre + ((" :: " + str(extra)) if (extra and not cond) else ""))
    if not cond:
        fallos.append(nombre)

# Valores prohibidos: logins y nombres reales del roster del publicador.
# Se leen en tiempo de ejecución y NUNCA se imprimen (solo el conteo).
prohibidos = cargar_prohibidos()

# 1. Ningún login CRM ni nombre real en todo el JSON emitido
texto = json.dumps(datos, ensure_ascii=False)
filtrados = [r for r in prohibidos if r and r in texto]
t("sin PII en el JSON emitido (0 de %d valores reales)" % len(prohibidos),
  not filtrados, "%d filtrados" % len(filtrados))
t("logins emitidos con forma asesor-NN",
  all(re.match(r"^asesor-\d{2}$", a.get("login") or "")
      for a in datos["por_asesor"] + datos["por_asesor_semana"]))
t("nombres emitidos con forma Asesor NN",
  all(re.match(r"^Asesor \d{2}$", a.get("nombre") or "")
      for a in datos["por_asesor"] + datos["por_asesor_semana"]))

# 2. Numeración = permutación con semilla fija sobre la unión (22)
con = sorted(a["login"] for a in vivo["por_asesor"])
todos = sorted(set(con) | set(roster))
esperado = permutacion_esperada(todos)
t("semilla presente (sin ella no hay numeración)", bool(SEMILLA))
t("unión roster+datos = 22 claves", len(todos) == 22, len(todos))
t("mapeo emitido = permutación esperada (independiente)",
  set(a["login"] for a in datos["por_asesor"]) ==
  set(esperado[lg][0] for lg in con),
  sorted(a["login"] for a in datos["por_asesor"]))
t("permutación biyectiva sobre 01-22",
  set(v[0] for v in esperado.values()) ==
  set("asesor-%02d" % i for i in range(1, 23)))
t("permutación no es la identidad (nadie conserva su número)",
  any(k != v[0] for k, v in esperado.items()))
sin = sorted(set(roster) - set(con))
t("3 sin datos en el roster", len(sin) == 3, sin)
t("agentes_sin_datos = permutación de los 3 sin datos",
  datos["extras"]["agentes_sin_datos"] == [esperado[lg][0] for lg in sin],
  datos["extras"]["agentes_sin_datos"])
t("roster del lote tiene 21 entradas (01-22 sin asesor-09)",
  len(roster) == 21 and "asesor-09" not in roster
  and sorted(set("asesor-%02d" % i for i in range(1, 23)) - set(roster)) == ["asesor-09"],
  len(roster))
cero_in = [a for a in vivo["por_asesor"] if a["dias_con_llamadas"] == 0]
t("asesor-09 ausente del roster pero con datos (caso sin ELSE)",
  "asesor-09" not in roster and len(cero_in) == 1
  and any(a["login"] == esperado[cero_in[0]["login"]][0] for a in datos["por_asesor"]))

# 3. Métricas intactas bajo el seudónimo + KPIs sin cambio
por_login_vivo = {a["login"]: a for a in vivo["por_asesor"]}
ok_met = True
for a in datos["por_asesor"]:
    lg = [k for k, v in esperado.items() if v[0] == a["login"]][0]
    v = por_login_vivo[lg]
    if a["cumplimiento_meta"] != v["cumplimiento_meta"]:
        ok_met = False
t("cumplimiento intacto por asesor", ok_met)
t("19 asesores", len(datos["por_asesor"]) == 19)
cero_out = [a for a in datos["por_asesor"] if a["dias_con_llamadas"] == 0]
t("asesor sin días = cumplimiento 0.0, Bajo meta",
  len(cero_out) == 1 and cero_out[0]["cumplimiento_meta"] == 0.0
  and cero_out[0]["estado_meta"] == "Bajo meta (menos de 80%)"
  and cero_out[0]["login"] == esperado[cero_in[0]["login"]][0],
  [(a["login"], a["cumplimiento_meta"]) for a in cero_out])
kpi_cump = next(k["valor"] for k in datos["kpis"] if k["id"] == "cumplimiento_meta")
kpi_llam = next(k["valor"] for k in datos["kpis"] if k["id"] == "llamadas")
t("KPI cumplimiento 63.9", kpi_cump == 63.9, kpi_cump)
t("KPI llamadas = suma por_asesor (sintético 1 día)",
  kpi_llam == sum(a["llamadas"] for a in datos["por_asesor"]), kpi_llam)

# 3b. Meta del equipo 80% (Jonathan 06 dic 2026) y estado_meta en 80%
kpi_meta = next(k["meta"] for k in datos["kpis"] if k["id"] == "cumplimiento_meta")
t("kpis.meta = 80 (meta del equipo)", kpi_meta == 80, kpi_meta)
t("UMBRAL_CERCA en 0.80", pub.UMBRAL_CERCA == 0.80, pub.UMBRAL_CERCA)
from collections import Counter as _Counter
conteo_estado = _Counter(a.get("estado_meta") for a in datos["por_asesor"])
t("estado_meta corta en 80%: 2 cerca / 17 bajo",
  conteo_estado.get("Cerca o en meta (80% o más)") == 2 and conteo_estado.get("Bajo meta (menos de 80%)") == 17,
  dict(conteo_estado))

# 4. Semana usa el mismo número que el mes
mes = {a["login"]: a["nombre"] for a in datos["por_asesor"]}
sem = {a["login"]: a["nombre"] for a in datos["por_asesor_semana"]}
t("semana: mismo seudónimo que el mes",
  all(mes.get(k) == v for k, v in sem.items()) and len(sem) > 0, len(sem))
t("semana sin PII", not any((r in json.dumps(datos["por_asesor_semana"], ensure_ascii=False)) for r in prohibidos))

# 5. validar() acepta el nuevo y rechaza lo no seudónimo
err_nuevo = pub.validar(datos)
t("validar() acepta el JSON nuevo (0 errores)", not err_nuevo, err_nuevo[:3])
sintetico_pii = json.loads(json.dumps(datos))
sintetico_pii["por_asesor"][0]["login"] = "usuario.prueba"
sintetico_pii["por_asesor"][0]["nombre"] = "Persona de Prueba"
err_viejo = pub.validar(sintetico_pii)
t("validar() rechaza JSON con login/nombre no seudónimo", len(err_viejo) > 0, len(err_viejo))

# 6. alias() del piso (renumerado): respeta el nombre emitido; derivar
# del orden ya NO reproduce la numeración (la permutación rompe el
# orden). Los 19 emitidos son 19 de 22: los 3 que faltan son justo
# agentes_sin_datos.
L = sorted(a["login"] for a in datos["por_asesor"])
t("19 emitidos de 22; faltan justo agentes_sin_datos",
  len(L) == 19 and sorted(set("asesor-%02d" % i for i in range(1, 23)) - set(L))
  == sorted(datos["extras"]["agentes_sin_datos"]),
  sorted(set("asesor-%02d" % i for i in range(1, 23)) - set(L)))
alias_comprimido = {lg: "Asesor %02d" % (i + 1) for i, lg in enumerate(L)}
t("alias(piso) que derivara del orden NO coincide con lo emitido",
  any(alias_comprimido[a["login"]] != a["nombre"] for a in datos["por_asesor"]),
  [(a["login"], alias_comprimido[a["login"]], a["nombre"]) for a in datos["por_asesor"]
   if alias_comprimido[a["login"]] != a["nombre"]][:3])
t("alias(piso) respeta el nombre emitido (forma Asesor NN)",
  all(re.match(r"^Asesor \d{2}$", a["nombre"]) for a in datos["por_asesor"]))

print("RESULTADO:", "APTO" if not fallos else "FALLO (%d)" % len(fallos))
sys.exit(0 if not fallos else 1)
