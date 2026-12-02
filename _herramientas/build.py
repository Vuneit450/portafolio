#!/usr/bin/env python3
"""Ensamblador GENERICO de Portada (INTER ATC -> campana).

Patron extraido de las 3 copias por campana (GMF / TikTok / Total Play,
~/workspace/modelo-inter-x3/*-construccion/portada-*/work/build.py,
273-356 lineas c/u). Las copias comparten el mismo pipeline de ensamblaje
sobre base/portada-inter.html + piezas en parts/ y difieren solo en el
contenido de campana (nombres, claves del JSON de datos, piezas, modulo
de examen, alertas/anclas del puente).

Uso:
    python3 build.py --campana GMF --titulo "Portada · GMF — Cobranza" \
        --base base/portada-inter.html --datos base/gmf.json \
        --parts work/parts --out gmf-portada/index.html \
        --inyeccion GESTORES_JSON:gestores \
        --examen-src ../examen-gmf/examen-gmf.js

Parametros:
    --campana      nombre corto de la campana (GMF, TikTok, Total Play).
    --titulo       titulo nuevo de la portada (reemplaza al de INTER ATC).
    --base         plantilla base/portada-inter.html.
    --datos        JSON de datos de la campana (foto fija + vivo).
    --parts        directorio con las piezas (nombres fijos por rol, ver abajo).
    --out          salida.
    --inyeccion    PLACEHOLDER:clave-json, repetible. Inyecta
                   datos[clave] (JSON compacto) en cada /*__PLACEHOLDER__*/
                   de la plantilla. Ej: ASESORES_JSON:por_asesor.
    --examen-src   ruta (relativa a la salida) del modulo de examen de la
                   campana; si se omite, no se agrega el <script> de examen.
    --examen-nota  comentario que acompana al <script> de examen.
    --anillo       VIEJO:NUEVO, opcional. Reemplaza el id de anillo del
                   puente (p. ej. ns-ring:cumplidas-ring).
    --residuo      cadena que NO debe quedar en la salida, repetible
                   (por defecto: api/inter-atc.json y el titulo INTER ATC).

Piezas en --parts (nombres fijos; la campana renombra las suyas a estos):
    part-css.css, part-hero.html, part-data.js, part-bino-head.js,
    part-bino-datos.js, part-bino-responder.js, part-bino-chat.js,
    part-examen.js, part-selftest.js
Opcionales (si existen, se inyectan en la seccion del puente):
    part-puente-alertas.js  (reemplaza function calcularAlertas(){...})
    part-puente-anclas.js   (reemplaza function anclasVivas(){...})

Cada reemplazo exige su marcador exactamente 1 vez; si falta o se repite,
el build falla en vez de producir un archivo a medias (igual que las
copias por campana).

Quedo FUERA del generico (especifico de cada campana, vive en su
construccion): el ajuste de formato "dinero" en animarPanelGrafico (GMF),
las funciones de comite con figuras SVG (Total Play) y las alertas/anclas
concretas (ahora piezas opcionales part-puente-*.js).
"""
import argparse
import json
import sys
from pathlib import Path

# Marcadores de la plantilla INTER ATC (comunes a las 3 copias).
TITULO_INTER = "<title>Portada · INTER ATC — Control operativo</title>"
SUBTITULO_BINO_INTER = "Asistente del proyecto INTER ATC"
BINO_JS_TAG = ('<script defer src="https://biblioteca.jesusjonathan171.workers.dev'
               '/js/bino/bino.js"></script>')
DATA_SCRIPT_START = ('<script>\n(function(){\n  "use strict";\n  var API = '
                     '"https://biblioteca.jesusjonathan171.workers.dev/api/inter-atc.json";')
DATA_SCRIPT_END = "<!-- Bino v2: burbuja, bocadillo, flecha, panel de chat y examen -->"
BINO_HEAD_START = "/* ================= Bino v2 (integrado en la Portada INTER ATC) ================= */"
BINO_HEAD_END = "/* ---------- datos en vivo ---------- */"
BINO_DATOS_END = "function responder(pregunta){"
BINO_RESPONDER_END = "/* ---------- interfaz del chat ---------- */"
BINO_CHAT_END = "/* ================= Examen individual ================= */"
EXAMEN_END = "/* ================= Bino con los 4 personajes (módulo de biblioteca) ================="
PUENTE_END = "/* ---------- Comité animado (2026-12-01) ---------- */"
MODULO_INIT_END = "/* ================= PUENTE v2 — comportamientos de Bino recuperados ================="
SELFTEST_START = "/* ---------- self-test (?selftest=1) ---------- */"


def read(p):
    return Path(p).read_text(encoding="utf-8")


def span_replace(text, start, end, new, name):
    i = text.find(start)
    if i < 0:
        sys.exit(f"BUILD FAIL [{name}]: no se encontró el inicio: {start[:80]!r}")
    if text.find(start, i + 1) >= 0:
        sys.exit(f"BUILD FAIL [{name}]: inicio repetido: {start[:80]!r}")
    j = text.find(end, i + len(start))
    if j < 0:
        sys.exit(f"BUILD FAIL [{name}]: no se encontró el fin: {end[:80]!r}")
    return text[:i] + new + text[j:]


def extract(text, start, end, name):
    i = text.find(start)
    if i < 0:
        sys.exit(f"BUILD FAIL [extract {name}]: no se encontró el inicio: {start[:80]!r}")
    j = text.find(end, i + len(start))
    if j < 0:
        sys.exit(f"BUILD FAIL [extract {name}]: no se encontró el fin: {end[:80]!r}")
    return text[i:j]


def replace_once(text, old, new, name):
    if text.count(old) != 1:
        sys.exit(f"BUILD FAIL [{name}]: ocurrencias={text.count(old)} (esperada 1) de: {old[:80]!r}")
    return text.replace(old, new)


def parse_inyeccion(spec):
    if ":" not in spec:
        sys.exit(f"BUILD FAIL: --inyeccion debe ser PLACEHOLDER:clave-json, llegó: {spec!r}")
    placeholder, clave = spec.split(":", 1)
    return placeholder.strip(), clave.strip()


def main():
    ap = argparse.ArgumentParser(description="Ensamblador genérico de Portada.")
    ap.add_argument("--campana", required=True)
    ap.add_argument("--titulo", required=True)
    ap.add_argument("--base", required=True)
    ap.add_argument("--datos", required=True)
    ap.add_argument("--parts", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--inyeccion", action="append", default=[])
    ap.add_argument("--examen-src", default=None)
    ap.add_argument("--examen-nota", default=None)
    ap.add_argument("--anillo", default=None, help="VIEJO:NUEVO (id de anillo del puente)")
    ap.add_argument("--residuo", action="append", default=[])
    a = ap.parse_args()

    parts = Path(a.parts)
    src = read(a.base)
    datos = json.loads(read(a.datos))
    campana = a.campana

    def part(nombre, obligatorio=True):
        p = parts / nombre
        if not p.exists():
            if obligatorio:
                sys.exit(f"BUILD FAIL: falta la pieza: {p}")
            return None
        return read(p)

    # ---- HEAD: título + CSS ----
    src = replace_once(src, TITULO_INTER, f"<title>{a.titulo}</title>", "titulo")
    css = part("part-css.css")
    src = replace_once(src, "</style>", css + "\n</style>", "css")

    # ---- HERO: topbar + hero + nav + Lo primero + Misiones + pie ----
    hero = part("part-hero.html")
    src = span_replace(src, "<!-- Barra superior -->",
                       "<!-- Capa del comité animado", hero, "hero")

    # ---- Primer script (datos): foto fija + vivo + sello ----
    data_js = part("part-data.js")
    src = span_replace(src, DATA_SCRIPT_START, DATA_SCRIPT_END,
                       data_js + "\n", "data-script")

    # ---- Shell HTML de Bino: subtítulo + script del módulo de examen ----
    src = replace_once(src, SUBTITULO_BINO_INTER,
                       f"Asistente del proyecto {campana}", "bino-subtitulo")
    if a.examen_src:
        nota = a.examen_nota or f"Examen {campana} (módulo aparte)."
        tag = (BINO_JS_TAG + "\n<!-- " + nota + " -->\n"
               + f'<script defer src="{a.examen_src}"></script>')
        src = replace_once(src, BINO_JS_TAG, tag, "bino-examen-tag")

    # ---- IIFE Bino: cabeza / datos / responder / chat ----
    head_js = part("part-bino-head.js")
    assert head_js.startswith("<script>\n")
    head_js = head_js[len("<script>\n"):]
    src = span_replace(src, BINO_HEAD_START, BINO_HEAD_END, head_js, "bino-head")
    src = span_replace(src, BINO_HEAD_END, BINO_DATOS_END,
                       part("part-bino-datos.js") + "\n", "bino-datos")
    src = span_replace(src, BINO_DATOS_END, BINO_RESPONDER_END,
                       part("part-bino-responder.js") + "\n", "responder")
    src = span_replace(src, BINO_RESPONDER_END, BINO_CHAT_END,
                       part("part-bino-chat.js") + "\n", "chat")

    # ---- Examen: extraer animarPanelGrafico y estadoExamen de INTER ----
    animar = extract(src, "function animarPanelGrafico(panel, vista){",
                     "/* Gráfico de una pregunta del examen", "animarPanelGrafico")
    estado = extract(src, "function estadoExamen(clave){",
                     "/* Ronda en curso persistida", "estadoExamen")
    examen_js = part("part-examen.js")
    assert "/*__ANIMAR_PANEL_GRAFICO__*/" in examen_js
    assert "/*__ESTADO_EXAMEN__*/" in examen_js
    examen_js = examen_js.replace("/*__ANIMAR_PANEL_GRAFICO__*/", animar.rstrip())
    examen_js = examen_js.replace("/*__ESTADO_EXAMEN__*/", estado.rstrip())
    src = span_replace(src, BINO_CHAT_END, EXAMEN_END, examen_js + "\n", "examen")

    # ---- Módulo Bino: init con apiUrl (nunca pide inter-atc.json) ----
    init_span = extract(src, EXAMEN_END, MODULO_INIT_END, "modulo-init")
    assert '      ancla: "#bino",\n      burbuja: "#bino-bocadillo",' in init_span
    init_span = init_span.replace(
        '      ancla: "#bino",\n      burbuja: "#bino-bocadillo",',
        '      ancla: "#bino",\n      burbuja: "#bino-bocadillo",\n'
        f'      apiUrl: API_URL, /* {campana}: el módulo nunca pide inter-atc.json. */',
    )
    assert "(generarPreguntas, refrescarDatosExamen, lanzarExamen)" in init_span
    init_span = init_span.replace(
        "(generarPreguntas, refrescarDatosExamen, lanzarExamen)",
        f"(generarPreguntas → {campana.upper()}_EXAMEN, refrescarDatosExamen, lanzarExamen)",
    )
    src = span_replace(src, EXAMEN_END, MODULO_INIT_END, init_span, "modulo-init")

    # ---- Puente v2: alertas y anclas (piezas opcionales de la campaña) ----
    puente = extract(src, MODULO_INIT_END, PUENTE_END, "puente")
    alertas = part("part-puente-alertas.js", obligatorio=False)
    if alertas is not None:
        puente = span_replace(puente, "function calcularAlertas(){",
                              "/* Anclas vivas (9cfcba36, verbatim)", alertas,
                              "puente-alertas")
    anclas = part("part-puente-anclas.js", obligatorio=False)
    if anclas is not None:
        puente = span_replace(puente, "function anclasVivas(){",
                              "/* Elegir una aparición sin repetir", anclas,
                              "puente-anclas")
    if a.anillo:
        viejo, nuevo = a.anillo.split(":", 1)
        puente = puente.replace(f'"{viejo}"', f'"{nuevo}"')
    src = span_replace(src, MODULO_INIT_END, PUENTE_END, puente, "puente")

    # ---- Self-test + ganchos + puerta + inicio ----
    selftest_js = part("part-selftest.js")
    src = span_replace(src, SELFTEST_START, "</html>", selftest_js, "selftest")

    # ---- Datos de la foto fija (placeholders /*__..._JSON__*/) ----
    for spec in a.inyeccion:
        placeholder, clave = parse_inyeccion(spec)
        if clave not in datos:
            sys.exit(f"BUILD FAIL: clave {clave!r} no está en {a.datos}")
        marcador = f"/*__{placeholder}__*/"
        n = src.count(marcador)
        if n < 1:
            sys.exit(f"BUILD FAIL [{placeholder}]: marcador ausente: {marcador}")
        valor = json.dumps(datos[clave], ensure_ascii=False, separators=(",", ":"))
        src = src.replace(marcador, valor)
        print(f"  inyección {placeholder}: {n} ocurrencia(s), clave {clave}")

    # ---- Residuos de INTER que no deben quedar ----
    residuos = a.residuo or ["api/inter-atc.json", "INTER ATC — Control operativo"]
    for bad in residuos:
        assert bad not in src, f"residuo INTER: {bad}"

    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(src, encoding="utf-8")
    print(f"OK {out} ({out.stat().st_size} B)")
    print("sin residuos INTER en URLs/título")


if __name__ == "__main__":
    main()
