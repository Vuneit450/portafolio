#!/usr/bin/env python3
"""Pruebas del bot de datos del piso, con gente inventada (sin red).

  python3 piso-3d/pruebas/prueba_datos.py
"""
import os, re, sys, unittest
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'herramientas'))
import actividad, comprobar, historico, registrar
from registro_nn import OTRA_TIPIFICACION, RegistroNN, etiqueta_publica, validar_json_publico

S = 'secreto-de-prueba'


def registro(*personas):
    r = RegistroNN('inter')
    for p in personas:
        r.nn_grupo(S, p, True)
    return r


class Alta(unittest.TestCase):
    def test_agrupa_por_nombre_y_deja_solo_al_que_no_tiene(self):
        nombres = registrar.nombre_por_login([
            {'login': 'ANA@x.mx', 'nombre': 'Ana  Prueba', 'seg': 90},
            {'login': 'ana2@x.mx', 'nombre': 'ANA PRUEBA', 'seg': 10},
            {'login': 'ana2@x.mx', 'nombre': 'OTRA CAPTURA', 'seg': 5}])
        self.assertEqual(registrar.agrupar(['ana2@x.mx', 'ana@x.mx', 'n1@x.mx', 'n2@x.mx'], nombres),
                         [['ana2@x.mx', 'ana@x.mx'], ['n1@x.mx'], ['n2@x.mx']])

    def test_la_lista_privada_no_puede_quedar_en_el_repo(self):
        with self.assertRaises(SystemExit):
            registrar.main(os.path.join(os.path.dirname(__file__), 'personas.json'))


class Registro(unittest.TestCase):
    def _abrir(self, error):
        subidos, estado = [], {'n': 0}
        def falso(c):
            estado['n'] += 1
            if estado['n'] == 1: raise RuntimeError(error)
            return RegistroNN(c), S, True
        antes = registrar.desde_env, registrar.subir_registro_inicial
        registrar.desde_env, registrar.subir_registro_inicial = falso, lambda r: subidos.append(r.campana)
        try:
            return registrar.abrir('inter'), subidos
        finally:
            registrar.desde_env, registrar.subir_registro_inicial = antes

    def test_crea_el_registro_solo_si_no_existe(self):
        self.assertEqual(self._abrir('registro R2 privado no legible (inter, HTTP 404)')[1], ['inter'])
        with self.assertRaises(RuntimeError):
            self._abrir('registro R2 privado no legible (inter, HTTP 500)')


class Control(unittest.TestCase):
    """El catálogo deja pasar motivos de llamada, no textos libres."""
    ET = ['Call_Detail (inter_call_detail_encuestan)']

    def errores(self, d):
        return validar_json_publico(d, etiquetas_permitidas=self.ET)

    def test_tipificacion_del_catalogo_y_nueva(self):
        self.assertEqual(self.errores({'T': {'asesor-123': {'2026-12-01': {'Cita Otro Asesor': [1, 2, 3, 0]}}}}), [])
        self.assertEqual(etiqueta_publica('tipificacion', 'Ana Prueba pide baja', OTRA_TIPIFICACION), OTRA_TIPIFICACION)
        self.assertEqual(self.errores({'T': {'asesor-123': {'2026-12-01': {OTRA_TIPIFICACION: [1, 2, 3, 0]}}}}), [])

    def test_nombre_en_tipificacion_o_plantilla_se_rechaza(self):
        self.assertTrue(self.errores({'T': {'asesor-123': {'2026-12-01': {'Ana Prueba': [1, 2, 3, 0]}}}}))
        self.assertTrue(self.errores({'T': {'asesor-123': {'2026-12-01': {'Cita Otro Asesor': ['Ana Prueba']}}}}))
        self.assertTrue(self.errores({'P': {'asesor-123': ['-', 'Ana Prueba', 'Matutino', 'Bimbo', 'Jefe 101', 'Coordinador 102']}}))
        self.assertTrue(self.errores({'T': {'ana.prueba': {}}}))

    def test_bloque_de_notas_no_admite_texto_nuevo(self):
        self.assertTrue(self.errores({'extras': {'calendario': {'asesor_mes': 'Ana Prueba'}}}))
        self.assertTrue(self.errores({'extras': {'calendario': {'otra': 1}}}))
        self.assertEqual(self.errores({'extras': {'calendario': {'suma_asesor_atendidas': 5}}}), [])


class Piso(unittest.TestCase):
    def test_rango_mes_y_semana(self):
        pedido = {}
        def falso(srv, tok, desde, hasta):
            pedido.update(desde=desde, hasta=hasta); return ['ana@x.mx', 'fuera@x.mx']
        r = registro(['ana@x.mx'])
        antes = actividad.logins_con_llamadas, actividad._REGISTRO
        actividad.logins_con_llamadas, actividad._REGISTRO = falso, (r, S)
        try:
            # martes 1 de diciembre: la semana empieza el 30 de noviembre
            self.assertEqual(actividad.ids_piso('', '', '2026-12-01'), {r.clave(S, 'ana@x.mx')})
            self.assertEqual(pedido, {'desde': '2026-11-30', 'hasta': '2026-12-31'})
            actividad._REGISTRO = (registro(['otra@x.mx']), S)
            with self.assertRaises(SystemExit):
                actividad.ids_piso('', '', '2026-12-01')
        finally:
            actividad.logins_con_llamadas, actividad._REGISTRO = antes


class Comprobar(unittest.TestCase):
    PRIVADA = {'usuarios': ['ana.prueba@x.mx', 'leo@x.mx'], 'nombres': ['ANA PRUEBA LÓPEZ', 'SIN DEFINIR']}

    def test_limpio(self):
        d = {'personas': {'asesor-123': ['Asesor 123', 'SIN DEFINIR']}, 'fuente': 'Leonor en Agent Activity'}
        self.assertEqual(comprobar.hallazgos(d, self.PRIVADA), (0, 0, 0))

    def test_detecta_usuario_nombre_y_correo(self):
        self.assertEqual(comprobar.hallazgos({'ana.prueba': 1}, self.PRIVADA), (1, 0, 0))
        self.assertEqual(comprobar.hallazgos(['Jefa: Ana Prueba Lopez'], self.PRIVADA), (0, 1, 0))
        self.assertEqual(comprobar.hallazgos(['otro@y.mx'], self.PRIVADA), (0, 0, 1))

    def test_lista_vacia_no_deja_publicar(self):
        import json, tempfile
        with tempfile.NamedTemporaryFile('w', suffix='.json') as f:
            json.dump({'usuarios': [], 'nombres': []}, f); f.flush()
            with self.assertRaises(SystemExit):
                comprobar.main(f.name, [])


class SinJsonConSesion(unittest.TestCase):
    def test_nadie_lee_el_json_cerrado(self):
        carpeta = os.path.dirname(historico.__file__)
        for f in os.listdir(carpeta):
            if f.endswith('.py'):
                with open(os.path.join(carpeta, f), encoding='utf-8') as h:
                    self.assertIsNone(re.search(r'workers\.dev/api/', h.read()), f)


if __name__ == '__main__':
    unittest.main()
