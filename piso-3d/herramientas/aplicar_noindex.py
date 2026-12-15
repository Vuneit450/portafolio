#!/usr/bin/env python3
"""Inserta <meta name="robots" content="noindex,nofollow"> tras <head>
en todo HTML público que aún no lo tenga (Pasada 10).

Uso: python3 aplicar_noindex.py <raíz-del-repo> [--dry-run]
En stage solo se aplicó a raíz, piso Inter (ambas copias),
vista-personaje y portada Inter; el resto (galerías y demás pisos,
~640 archivos) se aplica con esto en el mismo push que lo autorice,
para no mezclar un diff mecánico gigante con el cambio de claves.
"""
import pathlib
import re
import sys

META = '<meta name="robots" content="noindex,nofollow">\n'


def main(argv):
    if not argv:
        print(__doc__, file=sys.stderr)
        return 2
    raiz = pathlib.Path(argv[0])
    dry = "--dry-run" in argv[1:]
    cambiados = sin_head = ya = 0
    for f in sorted(raiz.rglob("*.html")):
        if ".git" in f.parts:
            continue
        t = f.read_text(encoding="utf-8", errors="replace")
        if "noindex" in t:
            ya += 1
            continue
        nuevo, n = re.subn(r"(<head[^>]*>\n)", r"\1" + META, t, count=1,
                           flags=re.I)
        if not n:
            sin_head += 1
            continue
        cambiados += 1
        if not dry:
            f.write_text(nuevo, encoding="utf-8")
    print("noindex: %d %s, %d ya tenían, %d sin <head>"
          % (cambiados, "por cambiar" if dry else "cambiados", ya, sin_head))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
