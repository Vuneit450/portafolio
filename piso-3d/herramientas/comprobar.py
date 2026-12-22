#!/usr/bin/env python3
"""Última revisión antes de publicar: ningún usuario ni nombre real en los JSON.

Compara cada texto y cada clave contra la lista privada de registrar.py.
Es independiente de registro_nn.exigir_publicable, que revisa la forma de
los datos pero no conoce a las personas. Sin lista, falla. En el log solo
salen conteos: los de este repo son públicos.

Uso: python3 comprobar.py RUTA_PRIVADA archivo.json [archivo.json ...]
"""
import json, os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from registro_nn import CAMPOS_ESQUEMA, CATALOGO_DIMENSIONES, CLAVES_SEGURAS


def plano(t):
    t = unicodedata.normalize('NFKD', str(t))
    return ' '.join(''.join(c for c in t if not unicodedata.combining(c)).upper().split())


def textos(x):
    if isinstance(x, dict):
        for k, v in x.items():
            yield str(k)
            yield from textos(v)
    elif isinstance(x, list):
        for v in x:
            yield from textos(v)
    elif isinstance(x, str):
        yield x


def vocabulario():
    """Textos fijos del catálogo: 'PRUEBAS' puede ser también un usuario."""
    return {plano(v) for vs in CATALOGO_DIMENSIONES.values() for v in vs} | {plano(c) for c in CAMPOS_ESQUEMA | CLAVES_SEGURAS}


def hallazgos(datos, privada):
    """(usuarios, nombres, correos) encontrados, en conteos."""
    fijos = vocabulario()
    palabras = {p for t in fijos for p in re.findall(r'[\w.@+-]+', t)}
    unicos = {plano(t) for t in textos(datos)}
    usuarios = {plano(u) for u in privada['usuarios']}
    usuarios |= {u.split('@')[0] for u in usuarios}
    usuarios = {u for u in usuarios if len(u) >= 4} - palabras
    nombres = {n for n in (plano(n) for n in privada['nombres']) if n and not any(n in t for t in fijos)}
    piezas = {p for t in unicos for p in re.findall(r'[\w.@+-]+', t)}
    return (len(piezas & usuarios), sum(any(n in t for t in unicos) for n in nombres),
            sum('@' in t for t in unicos))


def main(ruta_privada, rutas):
    with open(ruta_privada, encoding='utf-8') as f:
        privada = json.load(f)
    if len(privada['usuarios']) < 20 or len(privada['nombres']) < 20:
        raise SystemExit('lista privada vacía o incompleta: no se publica')
    malos = 0
    for ruta in rutas:
        with open(ruta, encoding='utf-8') as f:
            u, n, c = hallazgos(json.load(f), privada)
        if u or n or c:
            malos += 1
            print(f'ERROR {ruta}: {u} usuarios, {n} nombres, {c} correos')
    if malos:
        raise SystemExit(f'{malos} archivos con datos de personas: no se publica')
    print(f"sin datos de personas: {len(rutas)} archivos contra {len(privada['usuarios'])} usuarios y {len(privada['nombres'])} nombres")


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:])
