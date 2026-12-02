#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Transformador GENERICO piso-3d: plantilla INTER ATC -> index.html de campana.

Patron extraido de las 3 copias por campana (GMF / TikTok / Total Play,
~/workspace/modelo-inter-x3/*-construccion/piso-3d-*/build/transform.py,
~1.200 lineas c/u). Las copias comparten el motor y difieren solo en el
contenido de campana: cada una es una lista larga de reemplazos literales
sobre la misma plantilla. Este archivo guarda el MOTOR; el contenido de
campana vive en un PERFIL JSON aparte, no aqui.

Uso: python3 transform.py perfil.json

Perfil JSON (rutas relativas al directorio del perfil, o absolutas):
    {
      "base": "inter-base.html",          // plantilla (copia de piso-3d-inter.html)
      "out": "../index.html",             // salida
      "reps": [                            // reemplazo literal exacto
        {"old": "<title>...</title>", "new": "<title>...</title>", "n": 1}
      ],
      "spans": [                           // reemplazo por rango de marcadores
        {"start": "<!-- A -->", "end": "<!-- B -->",
         "new": "...", "include_end": false}
      ]
    }

Reglas (las mismas de las copias por campana, sin excepcion):
- Cada rep exige EXACTAMENTE n ocurrencias (por defecto 1); si no, falla
  y no escribe nada.
- Cada span exige inicio y fin presentes, con el fin despues del inicio;
  si no, falla y no escribe nada.
- La salida solo se escribe si TODOS los reemplazos pasaron.

Convertir una copia por campana a perfil: cada llamada rep(old, new[, n])
pasa a {"old": old, "new": new, "n": n} y cada span(start, end, new[,
include_end]) a {"start": ..., "end": ..., "new": ..., "include_end": ...}.
Los literales van tal cual (json.dumps los escapa); el motor no interpreta
nada del contenido.
"""
import json
import os
import sys


def fail(msg):
    print("FALLO: " + msg, file=sys.stderr)
    sys.exit(1)


def rep(src, old, new, n=1):
    """Reemplazo literal exacto; exige exactamente n ocurrencias."""
    c = src.count(old)
    if c != n:
        fail("rep: ocurrencias=%d (esperadas %d) para:\n%s" % (c, n, old[:160]))
    return src.replace(old, new)


def span(src, start_marker, end_marker, new, include_end_marker=False):
    """Reemplaza src[i_start:i_end] donde i_start es el inicio de
    start_marker e i_end es el inicio de end_marker (o el final de
    end_marker si include_end_marker)."""
    i = src.find(start_marker)
    j = src.find(end_marker)
    if i < 0:
        fail("span: no se hallo inicio:\n%s" % start_marker[:160])
    if j < 0:
        fail("span: no se hallo fin:\n%s" % end_marker[:160])
    if j <= i:
        fail("span: fin antes que inicio:\n%s" % start_marker[:120])
    if include_end_marker:
        j = j + len(end_marker)
    return src[:i] + new + src[j:]


def main(argv):
    if len(argv) != 2:
        print("Uso: python3 transform.py perfil.json", file=sys.stderr)
        return 2
    perfil_path = os.path.abspath(argv[1])
    perfil_dir = os.path.dirname(perfil_path)
    with open(perfil_path, "r", encoding="utf-8") as f:
        perfil = json.load(f)

    def resolve(p):
        return p if os.path.isabs(p) else os.path.join(perfil_dir, p)

    base = resolve(perfil["base"])
    out = resolve(perfil["out"])
    with open(base, "r", encoding="utf-8") as f:
        src = f.read()

    for i, r in enumerate(perfil.get("reps", [])):
        src = rep(src, r["old"], r["new"], r.get("n", 1))
    for i, s in enumerate(perfil.get("spans", [])):
        src = span(src, s["start"], s["end"], s["new"],
                   s.get("include_end", False))

    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        f.write(src)
    print("OK %s (%d B, %d reps, %d spans)"
          % (out, len(src.encode("utf-8")),
             len(perfil.get("reps", [])), len(perfil.get("spans", []))))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
