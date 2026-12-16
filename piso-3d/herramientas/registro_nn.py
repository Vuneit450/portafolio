#!/usr/bin/env python3
"""Pasada 10: registro congelado de seudónimos NN (sin nombres ni logins).

Diseño (frente B, 2026-12-15: altas no secuenciales ni reversibles):
- La clave del registro es HMAC-SHA256(secreto, "campaña|prefijo-login").
  El registro persistido NO contiene logins ni nombres: solo huellas HMAC
  (irreversibles sin el secreto) -> NN entero.
- Espacio NN disperso y único para inicial y altas: 100..999 (900 por
  campaña, siempre 3 dígitos). NO hay contador ``siguiente`` ni bloque
  denso 1..N: un NN nuevo es indistinguible de uno inicial, no delata
  orden de alta, antigüedad ni tamaño del roster, y nunca se reutiliza
  (una baja deja su NN ocupado en el registro para siempre).
- Candidato NN = 100 + HMAC(secreto, "nn-v2|campaña|huella|k") mod 900,
  con k=0,1,2... solo si el candidato ya está ocupado por otra persona
  (colisión: rehash con k, sin correlativo ni +1). Sin el secreto el NN
  no es derivable del login ni el login del NN; con el secreto, la misma
  alta en dos corridas/repositorios converge al mismo NN (idempotente).
  El orden de alta solo puede influir en qué k toca cuando dos candidatos
  colisionan; nunca produce una secuencia. La asignación inicial procesa
  los grupos ordenados por huella (no por login ni por orden del roster),
  así que el mismo roster+secreto regenera el mismo registro byte a byte
  y el orden alfabético/de captura no filtra nada.
- Una vez asignado, el NN queda CONGELADO en el registro: la única fuente
  es el registro persistido (R2 privado); el candidato HMAC solo se usa
  para asignar, nunca para recalcular un NN ya registrado. Regenerar el
  inicial sobre un roster ya crecido SÍ podría mover colisiones: por eso
  crear_registro_nn.py no sobrescribe un registro existente.
- Una persona con varios logins (fusión) comparte NN: varias huellas pueden
  apuntar al mismo NN (alias). ``inicial_aleatorio`` acepta grupos de logins
  por persona; un NN repetido fuera de un grupo es error de construcción y
  los publicadores lo detectan al fusionar (dos NN en una fila = falla).
- Alta nueva: solo con allow_new=True y persistiendo el registro actualizado
  en R2 privado ANTES de publicar el JSON; si no se puede persistir, la
  corrida debe fallar (fail-closed), nunca publicar con un NN provisional
  ni renumerar. Si el espacio se agota (900 personas distintas), el alta
  falla cerrada: no se ensancha el espacio en silencio (un NN de 4 dígitos
  delataría que es posterior) ni se reusa un NN de baja.
- El JSON público no lleva login/logins reales ni fnv8: la única clave por
  persona es "asesor-NN" / "Gestor NN" (ver validar_json_publico).

Ruta 2 (Claude, 2026-12-15): el registro vive en R2 PRIVADO
(bucket sin acceso público, objeto registro-<campana>.json) y el secreto
HMAC solo como secreto de Actions NN_SECRETO, mismo valor en biblioteca y
portafolio, con copia en Bóveda. Nunca en repo, JSON público ni logs.
Variables de entorno:

  NN_SECRETO                  secreto HMAC (Actions, ambos repos)
  NN_R2_API_TOKEN             token Cloudflare acotado a R2 (Actions)
  NN_R2_ACCOUNT_ID            cuenta Cloudflare (Actions, secreto o var)
  NN_R2_BUCKET                bucket privado (def. pasada10-registro-nn)
  NN_PERMITIR_ALTAS=1         permite asignar NN a logins nuevos; el
                              registro se persiste y verifica en R2
                              ANTES de publicar, si no, falla cerrada
                              (los workflows de publicación lo fijan)
  NN_REGISTRO_LOCAL=1         SOLO pruebas/operador fuera de Actions:
                              permite leer NN_REGISTRO_<CAMPANA> del
                              entorno en vez de R2. En GitHub Actions
                              se ignora: sin R2 no se publica.
  NN_REGISTRO_SALIDA          solo con NN_REGISTRO_LOCAL: ruta FUERA
                              del repo para dejar el registro con
                              altas (nunca en rutas servibles/repo)

Concurrencia (NO APTO Claude 2026-12-15 14:37, doble escritor):
UN SOLO ESCRITOR por registro, en código (ESCRITOR_UNICO), no solo
en el workflow. inter/inter-jefe/inter-coordinador los escribe
SOLO portafolio (piso-3d-datos.yml, NN_ESCRITOR=portafolio);
gmf/tiktok/totalplay SOLO biblioteca. desde_env apaga las altas
si NN_ESCRITOR no es el dueño aunque NN_PERMITIR_ALTAS=1, y
cerrar_altas falla cerrada si un no-dueño intenta persistir:
biblioteca vivo Inter lee registro-inter con altas apagadas y un
login desconocido falla cerrado hasta que portafolio lo dé de
alta. Dentro del repo dueño, `concurrency` serializa y
cerrar_altas re-lee/fusiona/verifica (la REST de R2 ignora
If-Match/If-None-Match, probado 2026-12-15 con desechable: ya no
hay ventana entre repos porque no hay segundo escritor).

Guardia (NO APTO Claude 2026-12-15 14:37, etiquetas
autodeclaradas): el vocabulario de dimensiones es un CATÁLOGO
ESTÁTICO en este módulo (CATALOGO_DIMENSIONES/CAMPOS_ESQUEMA),
nunca derivado del JSON que se valida. Un valor de dimensión,
clave de contenedor, tipificación de T o campo de esquema fuera
del catálogo tumba la corrida fail-closed hasta agregarlo al
catálogo en código revisado. `id` nunca acepta etiquetas.
"""
import hashlib
import hmac
import json
import math
import os
import re
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

RE_FNV8 = re.compile(r"^[0-9a-f]{8}$")
RE_SHA256 = re.compile(r"^[0-9a-f]{64}$")
# Espacio NN disperso (frente B): 100..999 para inicial y altas por igual.
NN_MIN, NN_MAX = 100, 999
NN_ESPACIO = NN_MAX - NN_MIN + 1  # 900 por campaña
# NN canónico: exactamente 3 dígitos en el espacio; "Asesor 07" (denso
# secuencial de la regla anterior), "Asesor 0" y "Asesor 1000" no valen.
RE_NOMBRE_NN = re.compile(r"^(Asesor|Gestor|Jefe|Coordinador) [1-9]\d\d$")
RE_CLAVE_NN = re.compile(r"^(asesor|gestor)-(x)?[1-9]\d\d$")  # xNNN: baja historica dispersa
# Un solo escritor por registro (NO APTO Claude 2026-12-15 14:37):
# el workflow dueño fija NN_ESCRITOR; cualquier otro proceso lee
# con altas apagadas aunque pida NN_PERMITIR_ALTAS=1.
ESCRITOR_UNICO = {"inter": "portafolio", "inter-jefe": "portafolio",
                  "inter-coordinador": "portafolio", "gmf": "biblioteca",
                  "tiktok": "biblioteca", "totalplay": "biblioteca"}
# Campos cuyo valor, si es texto, debe ser un seudónimo NN (o centinela).
CAMPOS_PERSONA = ("nombre", "jefe", "asesor", "gestor", "supervisor",
                  "agente", "empleado", "jefe_directo", "coordinador")
CENTINELAS = {"", "Sin definir", "No considerar", "-", "sin dato", "s/d"}
# Claves estructurales seguras: vocabulario de forma del JSON, también
# las únicas que pueden aparecer en rutas de error.
CLAVES_SEGURAS = {
    "por_asesor", "por_asesor_semana", "por_canal", "por_canal_semana",
    "por_tipificacion", "por_servicio", "por_campana", "por_producto",
    "por_estado", "por_motivo", "por_cuadrante", "por_equipo",
    "serie_diaria", "serie_diaria_asesor", "serie_mensual", "serie_semanal",
    "asesores", "gestores", "jefes", "coordinadores", "supervisores",
    "responsables", "empleados", "agentes", "colaboradores", "equipos",
    "filas", "registros", "dias", "semanas", "meses", "horas", "franjas",
    "T", "L", "H", "P", "kpis", "extras", "semana", "mes", "dia", "hora",
    "periodo", "desde", "hasta", "fecha", "actualizado", "version",
    "totales", "total", "resumen", "detalle", "desglose", "datos", "meta",
    "nombre", "id", "login", "logins", "indice", "etiqueta", "campana",
    "servicio", "producto", "canal", "estado", "motivo", "tipificacion",
    "tipificaciones", "servicios", "campanas", "productos", "canales",
    "estados", "motivos", "turno", "horario", "cuadrante", "equipo",
    "grupo", "area", "zona", "region", "sucursal", "proyecto", "cliente",
    "campana_dominante", "reparto_por_servicio", "seudonimos",
    "actividad", "auxiliares", "plantilla", "historico", "metricas",
    "nivel", "color", "icono", "avatar", "mascota", "personaje",
    "orden", "posicion", "rango", "semaforo", "meta_pct", "avance",
    "fuente", "moneda", "generado", "titulo", "formato", "valor",
    "actualizadoISO", "actualizado_iso", "cadenciaMinutos",
    "maxMinutos", "ventana", "campos", "franjas_campos", "bandas",
}
# Métricas de call center (clave de un token o token dentro de snake_case).
METRICAS = {
    "atendidas", "contestadas", "abandonadas", "llamadas", "ventas",
    "promesas", "pagos", "conversion", "contacto", "efectivo", "intentos",
    "localizados", "gestiones", "monto", "ticket", "promedio", "nivel",
    "servicio", "espera", "velocidad", "respuesta", "ocupacion",
    "adherencia", "auxiliares", "repeticiones", "transferencias",
    "encuestas", "satisfaccion", "calidad", "tmo", "aht", "asa", "sla",
    "ns", "fcr", "nps", "csat", "aux", "cola", "duracion", "tiempo",
    "horas", "minutos", "segundos", "seg", "min", "pct", "porcentaje",
    "tasa", "indice", "cantidad", "numero", "conteo", "total", "suma",
    "maximo", "minimo", "maxima", "minima", "primer", "primera",
    "resolucion", "escalaciones", "reclamos", "altas", "bajas", "activos",
    "inactivos", "conectados", "desconectados", "entrantes", "salientes",
    "cerradas", "cerrados", "abiertas", "abiertos", "pendientes",
    "completadas", "canceladas", "realizadas", "programadas", "meta",
    "objetivo", "avance", "cumplimiento", "productividad", "eficiencia",
    "puntualidad", "asistencia", "faltas", "retardos", "tardanzas",
    "presentes", "ausentes", "programados", "requeridos", "disponibles",
    "ocupados", "descanso", "capacitacion", "comida", "reunion",
    "tipificadas", "sin", "con", "por", "de", "del", "en", "al", "a",
    "dia", "dias", "semana", "semanal", "mes", "mensual", "diario",
    "diaria", "hora", "horario", "turno", "canal", "campana", "producto",
    "cuadrante", "equipo", "grupo", "estado", "motivo", "tipificacion",
    "reparto", "dominante", "serie", "franja", "periodo", "fecha",
    "20s", "30s", "60s", "xp", "puntos", "racha", "proyeccion",
    "estimado", "real", "anterior", "actual", "variacion", "diferencia",
    "inicio", "fin", "corte", "rango", "ventana", "anio", "ultima",
    "ultimo", "generado", "generacion", "actualizacion", "linea",
    "activo", "inactivo", "presente", "ausente", "disponible",
    "ocupado", "conectado", "desconectado", "desde", "hasta",
}
# Etiquetas no personales conocidas (normalizadas: minúsculas sin acento,
# guion bajo = espacio). Lo demás se declara por publicador.
ETIQUETAS_SEGURAS = {
    "matutino", "vespertino", "nocturno", "inter", "tiktok", "gmf",
    "total play", "inter atc", "ventas", "cobranza", "soporte",
    "atencion al cliente", "servicio al cliente", "retencion",
    "activaciones", "portabilidad", "facturacion", "tecnico",
    "disponible", "ocupado", "en llamada", "descanso", "capacitacion",
    "comida", "reunion", "desconectado", "conectado", "ausente",
    "presente", "tardanza", "falta", "vacaciones", "incapacidad",
    "sin tipificar", "sin asunto", "no contesta", "buzon de voz",
    "numero equivocado", "contacto efectivo", "sin contacto",
    "promesa de pago", "venta cerrada", "interesado", "no interesado",
    "volver a llamar", "colgo", "fuera de servicio", "activo",
    "inactivo", "pendiente", "completado", "cancelado", "abierto",
    "cerrado", "en curso", "alto", "medio", "bajo", "verde", "amarillo",
    "rojo", "hoy", "ayer", "semana", "mes", "dia", "lunes", "martes",
    "miercoles", "jueves", "viernes", "sabado", "domingo", "enero",
    "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
    "septiembre", "octubre", "noviembre", "diciembre", "sin definir",
    "no considerar", "sin dato", "s/d", "total", "promedio",
    "mxn", "usd", "pesos", "true", "false", "si", "no", "n/a", "na",
}
# Tokens de clave que delatan identidad, por familia.
TOK_LOGIN = {"login", "logins", "usuario", "usuarios", "user", "users",
             "username", "cuenta", "account", "signin", "credencial",
             "credenciales", "password", "contrasena", "claveacceso"}
TOK_CORREO = {"correo", "correos", "email", "emails", "mail", "mails",
              "arroba"}
TOK_NOMBRE = {"nombre", "nombres", "apellido", "apellidos", "name",
              "fullname", "persona", "personas", "titular", "firma"}
TOK_PERSONA = {"asesor", "gestor", "jefe", "supervisor", "coordinador",
               "responsable", "agente", "empleado", "colaborador",
               "operador", "vendedor", "ejecutivo", "lider", "manager",
               "encargado", "autor", "creador", "owner", "representante",
               "trabajador", "director", "gerente", "coach", "analista",
               "consultor", "reclutador", "entrevistador", "evaluador"}
TOK_IDENTIDAD = {"matricula", "rfc", "curp", "imss", "nss", "telefono",
                 "telefonos", "celular", "phone", "whatsapp", "domicilio",
                 "direccion", "nacimiento", "huella", "fingerprint",
                 "hash", "fnv8", "sha256", "md5", "uuid", "guid",
                 "alfabetico", "alfabetica", "alphabetical", "secuencial",
                 "sequential", "seudonimo", "pseudonym", "nn", "siguiente"}
TOK_CODIGO = {"id", "codigo", "clave", "numero", "num", "folio",
              "identificador", "identifier", "key"}

_RE_FECHA = re.compile(r"^\d{4}-\d{2}(-\d{2})?$")
_RE_SEMANA = re.compile(r"^\d{4}-W\d{2}$")
_RE_HORA = re.compile(r"^\d{1,2}:\d{2}(:\d{2})?$")
_RE_RANGO_HORA = re.compile(r"^\d{1,2}-\d{1,2}$")
_RE_NUM_CORTO = re.compile(r"^-?\d{1,5}(\.\d{1,4})?%?$")
_RE_MONEDA = re.compile(r"^-?\$?\d{1,3}(,\d{3})+(\.\d{2})?$")
_RE_VERSION = re.compile(r"^v?\d+(\.\d+){1,3}$")
_RE_COLOR = re.compile(r"^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$")
_RE_ASSET = re.compile(r"^(avatar|icono|mascota|personaje)-\d{1,4}$")
_RE_CUADRANTE = re.compile(r"^[A-E]\d?$")
_RE_SEMANA_CORTA = re.compile(r"^W\d{2}$")
_RE_NN_PARECIDO = re.compile(
    r"^(?i:asesor|gestor|jefe|coordinador)[\s_-]*\d+.*$", re.S)
_RE_CORREO = re.compile(r"[^\s@]+@[^\s@]+")
_RE_CORREO_OCULTO = re.compile(
    r"\S+\s*(\[at\]|\(at\)|\barroba\b)\s*\S+\.\S+", re.I)
_RE_HEX_LARGO = re.compile(r"[0-9a-fA-F]{8,}")
_RE_HEX_AGRUPADO = re.compile(r"(?:[0-9a-fA-F]{4}[-_]){1,}[0-9a-fA-F]{4}")
_RE_CURP = re.compile(r"\b[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d\b")
_RE_RFC = re.compile(r"\b[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}\b")
_RE_TOKEN_LARGO = re.compile(r"[A-Za-z0-9+/=_-]{24,}")
_RE_INVISIBLE = re.compile(r"[\u200b-\u200f\u202a-\u202e\ufeff\x00-\x1f\x7f]")
_RE_OTRO_ALFABETO = re.compile(r"[\u0370-\u04ff\u0590-\u05ff\u4e00-\u9fff]")


def _sin_acentos(t):
    return "".join(c for c in unicodedata.normalize("NFKD", t)
                   if not unicodedata.combining(c))


def _tokens(clave):
    """Tokens de una clave: camelCase/snake/espacios, sin acentos."""
    t = _sin_acentos(str(clave))
    t = re.sub(r"(?<=[a-z0-9])(?=[A-Z])", " ", t)
    t = re.sub(r"(?<=[A-Z])(?=[A-Z][a-z])", " ", t)
    return [x for x in re.split(r"[^a-zA-Z0-9]+", t.lower()) if x]


def _norm_etiqueta(t):
    return re.sub(r"\s+", " ",
                  _sin_acentos(str(t)).lower().replace("_", " ")).strip()




def _norm(login):
    return str(login or "").strip().lower().split("@")[0]


def huella(secreto, campana, login):
    """HMAC hex del login; irreversible sin el secreto."""
    if not secreto:
        raise ValueError("secreto vacío: fail-closed")
    msg = ("%s|%s" % (campana, _norm(login))).encode("utf-8")
    return hmac.new(secreto.encode("utf-8"), msg, hashlib.sha256).hexdigest()


def candidato_nn(secreto, campana, huella_hex, k=0):
    """Candidato NN (100..999) de una huella; k rehashea en colisión.

    Dominio separado de ``huella`` ("nn-v2|..."): conocer el NN público no
    da la huella ni el login, y sin el secreto no se puede calcular el
    candidato de un login candidato (no hay oráculo de diccionario).
    """
    if not secreto:
        raise ValueError("secreto vacío: fail-closed")
    msg = ("nn-v2|%s|%s|%d" % (campana, huella_hex, k)).encode("utf-8")
    d = hmac.new(secreto.encode("utf-8"), msg, hashlib.sha256).digest()
    return NN_MIN + int.from_bytes(d[:8], "big") % NN_ESPACIO


class RegistroNN:
    """Registro congelado {huella HMAC: NN} de una campaña."""

    def __init__(self, campana, entradas=None):
        self.campana = campana
        self.entradas = dict(entradas or {})
        self.modificado = False
        # Altas de esta corrida {huella: NN}: lo que cerrar_altas debe
        # fusionar/persistir en R2 sin pisar altas ajenas concurrentes.
        self._altas = {}
        self._originales = dict(self.entradas)
        self._r2_original = None
        self._validar()

    def _validar(self):
        # NN repetido = alias de la misma persona (varios logins); se
        # permite, pero el publicador exige un solo NN por fila fusionada.
        # Todo NN debe vivir en el espacio disperso: un NN fuera (p. ej.
        # el denso 1..N anterior) se rechaza fail-closed al cargar.
        if any(not isinstance(n, int) or isinstance(n, bool)
               or not NN_MIN <= n <= NN_MAX
               for n in self.entradas.values()):
            raise ValueError("NN fuera del espacio 100..999 en el registro")
        for h in self.entradas:
            if not RE_SHA256.match(h):
                raise ValueError("clave del registro no es huella HMAC")

    def _asignar(self, secreto, huellas_grupo):
        """NN libre para un grupo de huellas (alias) por candidato HMAC.

        La huella que manda es la menor del grupo (determinista, no depende
        del orden del roster). Colisión con otra persona: k=1,2... rehash,
        nunca +1. Sin hueco en el espacio: error genérico fail-closed
        (sin login, huella ni candidato en el mensaje).
        """
        ocupados = set(self.entradas.values())
        if len(ocupados) >= NN_ESPACIO:
            raise ValueError("espacio NN agotado en %s: no se publica "
                             "(fail-closed)" % self.campana)
        h0 = min(huellas_grupo)
        k = 0
        while True:
            n = candidato_nn(secreto, self.campana, h0, k)
            if n not in ocupados:
                return n
            k += 1

    @classmethod
    def inicial_aleatorio(cls, campana, secreto, logins):
        """Primera asignación en el espacio disperso, luego congelada.

        ``logins`` es una lista de logins o de grupos (lista/tupla/set de
        logins de la misma persona, que comparten NN). Determinista dado
        roster+secreto e independiente del orden del roster (los grupos se
        procesan por su huella menor): regenerar el inicial con el MISMO
        roster da el mismo registro; con un roster distinto no debe
        usarse para renumerar (el registro en R2 es la única fuente).
        """
        grupos = []
        vistos = set()
        for item in logins:
            if isinstance(item, (list, tuple, set)):
                grupo = sorted({_norm(l) for l in item if _norm(l)})
            else:
                grupo = [_norm(item)] if _norm(item) else []
            grupo = [l for l in grupo if l not in vistos]
            vistos.update(grupo)
            if grupo:
                grupos.append([huella(secreto, campana, l) for l in grupo])
        if len(grupos) > NN_ESPACIO:
            raise ValueError("roster inicial mayor que el espacio NN en "
                             "%s: no se crea (fail-closed)" % campana)
        registro = cls(campana)
        for huellas_grupo in sorted(grupos, key=min):
            n = registro._asignar(secreto, huellas_grupo)
            for h in huellas_grupo:
                registro.entradas[h] = n
        registro._validar()
        return registro

    def nn(self, secreto, login, allow_new=False):
        """NN congelado del login. Desconocido -> error salvo allow_new.

        Con allow_new asigna el candidato HMAC del login en el espacio
        disperso (colisión: rehash k=1,2...; nunca el correlativo ni
        max+1, nunca reusa un NN de baja) y marca el registro como
        modificado: el llamador DEBE persistirlo en R2 antes de publicar;
        si la persistencia falla, debe abortar la publicación. Repetir la
        misma alta sobre el mismo registro es idempotente (ya está).
        """
        h = huella(secreto, self.campana, login)
        if h in self.entradas:
            return self.entradas[h]
        if not allow_new:
            raise KeyError("login fuera del registro congelado: alta "
                           "requiere allow_new + persistir antes de publicar")
        n = self._asignar(secreto, [h])
        self.entradas[h] = n
        self._altas[h] = n
        self.modificado = True
        return n

    def clave(self, secreto, login, allow_new=False, prefijo="asesor"):
        """'asesor-NNN' (3 dígitos) del login según el registro."""
        return "%s-%03d" % (prefijo, self.nn(secreto, login, allow_new))

    def a_json(self):
        """Serialización para R2 privado (sin logins, nombres ni contador)."""
        return json.dumps({"version": 2, "campana": self.campana,
                           "espacio": [NN_MIN, NN_MAX],
                           "entradas": self.entradas},
                          sort_keys=True)

    @classmethod
    def de_json(cls, texto, campana):
        d = json.loads(texto)
        # version=2: espacio disperso sin contador. Un registro v1
        # (denso 1..N + siguiente secuencial) se rechaza fail-closed:
        # todavía no hay registro inicial en R2, no hay nada que migrar.
        if not isinstance(d, dict) or d.get("version") != 2:
            raise ValueError("registro sin version=2")
        if set(d) != {"version", "campana", "espacio", "entradas"}:
            raise ValueError("registro con claves no esperadas")
        if d.get("campana") != campana:
            raise ValueError("registro de otra campaña")
        if d.get("espacio") != [NN_MIN, NN_MAX]:
            raise ValueError("registro con espacio NN distinto")
        if not isinstance(d.get("entradas"), dict):
            raise ValueError("registro sin entradas válidas")
        return cls(campana, d["entradas"])


def _env_registro(campana):
    return "NN_REGISTRO_" + campana.upper().replace("-", "_")


def _r2_config(env):
    token = env.get("NN_R2_API_TOKEN") or ""
    cuenta = env.get("NN_R2_ACCOUNT_ID") or ""
    if bool(token) != bool(cuenta):
        raise RuntimeError("config R2 incompleta: no se publica (fail-closed)")
    if not token:
        return None
    bucket = env.get("NN_R2_BUCKET") or "pasada10-registro-nn"
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{1,61}[a-z0-9]", bucket):
        raise RuntimeError("bucket R2 inválido: no se publica (fail-closed)")
    return token, cuenta, bucket


def _r2_url(cuenta, bucket, campana):
    clave = urllib.parse.quote("registro-%s.json" % campana, safe="")
    return ("https://api.cloudflare.com/client/v4/accounts/%s/r2/buckets/%s"
            "/objects/%s" % (urllib.parse.quote(cuenta, safe=""), bucket, clave))


def _r2_http(env, campana, metodo, datos=None, headers_extra=None):
    """(status, cuerpo, etag); error de red -> RuntimeError sin datos.

    Nunca incluye token ni cuerpo de respuesta en errores/logs.
    """
    cfg = _r2_config(env)
    if not cfg:
        raise RuntimeError("R2 no configurado: no se publica (fail-closed)")
    token, cuenta, bucket = cfg
    headers = {"Authorization": "Bearer " + token,
               "Content-Type": "application/json",
               "User-Agent": "pasada10-registro-nn/1"}
    if headers_extra:
        headers.update(headers_extra)
    req = urllib.request.Request(
        _r2_url(cuenta, bucket, campana), data=datos, method=metodo,
        headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read(), r.headers.get("ETag")
    except urllib.error.HTTPError as e:
        try:
            e.read()
        except Exception:
            pass
        return e.code, b"", e.headers.get("ETag") if e.headers else None
    except Exception:
        raise RuntimeError("R2 privado no accesible (%s registro %s): "
                           "no se publica (fail-closed)" % (metodo, campana))


def _r2_pedir(env, campana, metodo, datos=None, headers_extra=None):
    status, cuerpo, _etag = _r2_http(env, campana, metodo, datos,
                                     headers_extra)
    if status < 200 or status >= 300:
        raise RuntimeError("R2 privado respondió %d (%s registro %s): "
                           "no se publica (fail-closed)"
                           % (status, metodo, campana))
    return cuerpo


def _local_permitido(env):
    """Respaldo local solo fuera de Actions y con opt-in explícito."""
    return ((env.get("NN_REGISTRO_LOCAL") or "") == "1"
            and (env.get("GITHUB_ACTIONS") or "").lower() != "true")


def desde_env(campana, environ=None):
    """(registro, secreto, permitir_altas); R2 privado, fail-closed.

    Sin config R2 completa no se publica, aunque exista un
    NN_REGISTRO_<CAMPANA> viejo en el entorno: el respaldo local
    exige NN_REGISTRO_LOCAL=1 y nunca vale en GitHub Actions.
    """
    env = os.environ if environ is None else environ
    secreto = env.get("NN_SECRETO") or ""
    if not secreto:
        raise RuntimeError("falta NN_SECRETO en el entorno (secreto de "
                           "Actions): no se publica sin registro NN")
    original = None
    if _r2_config(env):
        status, cuerpo, _etag = _r2_http(env, campana, "GET")
        if status < 200 or status >= 300:
            raise RuntimeError("registro R2 privado no legible (%s, "
                               "HTTP %d): no se publica (fail-closed)"
                               % (campana, status))
        original = cuerpo
        texto = cuerpo.decode("utf-8")
    elif _local_permitido(env) and (env.get(_env_registro(campana)) or ""):
        texto = env[_env_registro(campana)]
    else:
        raise RuntimeError("falta registro en R2 privado (%s): "
                           "no se publica sin registro NN "
                           "(fail-closed)" % campana)
    try:
        registro = RegistroNN.de_json(texto, campana)
    except Exception:
        raise RuntimeError("registro NN inválido (%s): no se publica "
                           "(fail-closed)" % campana)
    registro._r2_original = original
    permitir = (env.get("NN_PERMITIR_ALTAS") or "") == "1"
    dueno = ESCRITOR_UNICO.get(campana)
    if dueno and (env.get("NN_ESCRITOR") or "") != dueno:
        # Un solo escritor por registro: el no-dueño solo lee;
        # login desconocido = alta fail-closed en el publicador.
        permitir = False
    return registro, secreto, permitir


def _fusionar_altas(registro, actual):
    """Registro a persistir si R2 cambió desde la lectura inicial.

    Fusiona solo nuestras altas sobre el estado actual; conflicto
    de NN, alta ya asignada distinto o renumeración/baja ajena de
    entradas originales -> RuntimeError (fail-closed, sin PUT).
    """
    for h, n in registro._originales.items():
        if actual.entradas.get(h) != n:
            raise RuntimeError("registro %s cambió bajo la corrida "
                               "(renumeración ajena): no se publica "
                               "(fail-closed)" % registro.campana)
    nns_actuales = {}
    for h, n in actual.entradas.items():
        nns_actuales.setdefault(n, set()).add(h)
    for h, n in registro._altas.items():
        if h in actual.entradas and actual.entradas[h] != n:
            raise RuntimeError("alta NN en conflicto en %s: no se "
                               "publica (fail-closed)" % registro.campana)
        if n in nns_actuales and nns_actuales[n] != {h}:
            raise RuntimeError("NN nuevo ya usado por otro escritor "
                               "en %s: no se publica (fail-closed)"
                               % registro.campana)
    entradas = dict(actual.entradas)
    entradas.update(registro._altas)
    return RegistroNN(registro.campana, entradas)


def cerrar_altas(registro, environ=None):
    """Persiste altas en R2 y verifica antes de publicar; fail-closed.

    Protección de concurrencia: relectura previa al PUT, fusión de
    altas ajenas o conflicto fail-closed, If-Match con el ETag
    re-leído si R2 lo da, y verificación por relectura exacta.
    Sin R2 solo vale el modo local explícito fuera de Actions, que
    deja la salida fuera del repo y aun así falla (no publica).
    """
    if not registro.modificado:
        return
    env = os.environ if environ is None else environ
    dueno = ESCRITOR_UNICO.get(registro.campana)
    if (dueno and (env.get("NN_ESCRITOR") or "") != dueno
            and not _local_permitido(env)):  # operador local único
        raise RuntimeError(
            "registro %s solo lo escribe %s (un solo escritor): "
            "altas no persistidas, no se publica (fail-closed)"
            % (registro.campana, dueno))
    if _r2_config(env):
        status, actual_bytes, etag = _r2_http(env, registro.campana,
                                              "GET")
        if status < 200 or status >= 300:
            raise RuntimeError("registro R2 no re-legible (%s, HTTP "
                               "%d): no se publica (fail-closed)"
                               % (registro.campana, status))
        if actual_bytes == registro._r2_original:
            a_persistir = registro
        else:
            try:
                actual = RegistroNN.de_json(
                    actual_bytes.decode("utf-8"), registro.campana)
            except Exception:
                raise RuntimeError("registro NN actual inválido "
                                   "(%s): no se publica (fail-closed)"
                                   % registro.campana)
            a_persistir = _fusionar_altas(registro, actual)
        datos = (a_persistir.a_json() + "\n").encode("utf-8")
        headers = {"If-Match": etag} if etag else None
        _r2_pedir(env, registro.campana, "PUT", datos, headers)
        leido = _r2_pedir(env, registro.campana, "GET")
        if leido != datos:
            raise RuntimeError("R2 no verificó el registro %s: no se "
                               "publica (fail-closed)" % registro.campana)
        registro.entradas = dict(a_persistir.entradas)
        registro._originales = dict(registro.entradas)
        registro._altas = {}
        registro._r2_original = datos
        registro.modificado = False
        return
    if _local_permitido(env):
        salida = env.get("NN_REGISTRO_SALIDA") or ""
        if salida:
            destino = os.path.realpath(salida + "." + registro.campana)
            cwd = os.path.realpath(os.getcwd())
            if destino == cwd or destino.startswith(cwd + os.sep):
                raise RuntimeError(
                    "NN_REGISTRO_SALIDA dentro del repo/ruta servible: "
                    "no se escribe el registro ahí (fail-closed)")
            with open(destino, "w", encoding="utf-8") as f:
                f.write(registro.a_json() + "\n")
    raise RuntimeError(
        "altas NN nuevas en %s sin R2 privado: no se publicó nada; "
        "configura R2 o guarda el registro y repite" % registro.campana)


def subir_registro_inicial(registro, environ=None):
    """Operador: sube el registro inicial a R2 sin sobrescribir.

    Si el objeto ya existe (o R2 no responde claro) falla: crear
    el inicial dos veces renumeraría a todos. PUT con
    If-None-Match: * y verificación por relectura exacta.
    """
    env = os.environ if environ is None else environ
    if not _r2_config(env):
        raise RuntimeError("sin config R2: no se sube el registro "
                           "inicial (fail-closed)")
    status, _cuerpo, _etag = _r2_http(env, registro.campana, "GET")
    if status == 200:
        raise RuntimeError("registro %s ya existe en R2: no se "
                           "sobrescribe (renumeraría)" % registro.campana)
    if status != 404:
        raise RuntimeError("R2 no confirmó ausencia del registro %s "
                           "(HTTP %d): no se sube (fail-closed)"
                           % (registro.campana, status))
    datos = (registro.a_json() + "\n").encode("utf-8")
    _r2_pedir(env, registro.campana, "PUT", datos,
              {"If-None-Match": "*"})
    if _r2_pedir(env, registro.campana, "GET") != datos:
        raise RuntimeError("R2 no verificó el registro inicial %s"
                           % registro.campana)
    return len(registro.entradas)


# Catálogo ESTÁTICO de dimensiones (NO APTO Claude 2026-12-15
# 14:37): valores permitidos por dimensión, en código revisado,
# NUNCA derivados del JSON que se valida. Un valor fuera del
# catálogo tumba la corrida fail-closed hasta agregarlo aquí.
# Normalizados con _norm_etiqueta (minúsculas, sin acento).
CATALOGO_DIMENSIONES = {
    "estado": {
        "activo", "inactivo", "pendiente", "completado", "cancelado",
        "abierto", "cerrado", "en curso", "disponible", "ocupado",
        "en llamada", "descanso", "capacitacion", "comida", "reunion",
        "desconectado", "conectado", "ausente", "presente", "tardanza",
        "falta", "vacaciones", "incapacidad", "parcial", "vigente",
        "incumplida", "cumplida", "pago 0-3 dias", "pago 4-7 dias",
        "pago 8-15 dias", "pago 16+ dias", "available", "not ready",
        "ready", "busy", "wrap", "acw", "login", "logout", "sin dato",
        "s/d", "sin definir", "no considerar", "-",
    },
    "motivo": {
        "bano", "comida", "cap", "trabajo", "pausa", "libre",
        "llamada", "descanso", "capacitacion", "reunion",
        "coaching supervisor", "coaching calidad", "clima y cultura",
        "emision", "whatsapp - correo", "llamada de seguimiento",
        "no disponible", "sin dato", "s/d", "sin definir",
    },
    "canal": {
        "pl m1", "bnpl m1", "bnpl m2", "telefono", "telefonico",
        "whatsapp", "correo", "chat", "presencial", "digital",
        "entrante", "saliente", "inbound", "outbound", "sin dato",
        "s/d", "sin definir",
    },
    "tipificacion": {
        "sin tipificar", "sin asunto", "no contesta", "buzon de voz",
        "numero equivocado", "contacto efectivo", "sin contacto",
        "promesa de pago", "venta cerrada", "venta", "interesado",
        "no interesado", "volver a llamar", "colgo",
        "fuera de servicio", "contacto", "promesa", "pago",
        "abandono", "transferencia", "encuesta", "reclamo",
        "informacion", "soporte", "facturacion", "activacion",
        "portabilidad", "retencion", "cancelacion", "sin dato",
        "s/d", "sin definir",
    },
    "servicio": {
        "ventas", "cobranza", "soporte", "atencion al cliente",
        "servicio al cliente", "retencion", "activaciones",
        "portabilidad", "facturacion", "tecnico", "inter atc",
        "inter", "tiktok", "gmf", "total play", "sin dato", "s/d",
        "sin definir",
    },
    "campana": {
        "inter atc", "inter", "tiktok", "gmf", "total play",
        "cobranza", "ventas", "pl m1", "bnpl m1", "bnpl m2",
        "sin dato", "s/d", "sin definir",
    },
    "producto": {
        "ventas", "cobranza", "soporte", "retencion", "activaciones",
        "portabilidad", "facturacion", "inter", "tiktok", "gmf",
        "total play", "sin dato", "s/d", "sin definir",
    },
    "cuadrante": {"a", "b", "c", "d", "e", "sin dato", "s/d",
                  "sin definir"},
    "turno": {"matutino", "vespertino", "nocturno", "mixto",
              "sin dato", "s/d", "sin definir"},
    "puesto": {
        "asesor", "asesor telefonico", "gestor", "supervisor",
        "coordinador", "gerente", "analista", "ejecutivo",
        "operador", "lider", "lider de equipo", "coach",
        "sin dato", "s/d", "sin definir",
    },
    "cartera": {
        "ventas", "cobranza", "servicio", "soporte", "retencion",
        "inter", "tiktok", "gmf", "total play", "sin dato", "s/d",
        "sin definir",
    },
    "banda": {"pago03", "pago47", "pago815", "pago16p", "alto",
              "medio", "bajo", "sin dato", "s/d"},
    "segmento": {"2 a 9", "13 a 29", "21 a 48", "40 a 60",
                 "sin segmento", "sin dato", "s/d"},
    "semaforo": {"verde", "amarillo", "rojo", "sin dato", "s/d"},
}
# Alias de dimensión -> catálogo (campana_dominante/subcampana usan
# el de campana).
_DIMENSION_A_CATALOGO = {"campana_dominante": "campana",
                         "subcampana": "campana"}
_DIMENSIONES = set(CATALOGO_DIMENSIONES) | set(_DIMENSION_A_CATALOGO)
_CONTENEDOR_A_DIMENSION = {
    "por_tipificacion": "tipificacion", "tipificaciones": "tipificacion",
    "por_servicio": "servicio", "servicios": "servicio",
    "reparto_por_servicio": "servicio",
    "por_campana": "campana", "campanas": "campana",
    "por_producto": "producto", "productos": "producto",
    "por_estado": "estado", "estados": "estado",
    "por_motivo": "motivo", "motivos": "motivo",
    "por_canal": "canal", "canales": "canal",
    "bandas": "banda",
}
# Esquema estático: únicos nombres de campo que `campos`/
# `franjas_campos` pueden listar (forma del JSON, no datos).
CAMPOS_ESQUEMA = {
    "dia", "login", "seudonimo", "id", "nombre", "campana_dominante",
    "atendidas", "demoradas", "recibidas", "abandonadas", "ns",
    "abandono_gt5", "asa_seg", "tmo_seg", "tmo_suma_seg",
    "espera_suma_seg", "espera_media_seg", "pct_espera_mayor_20",
    "tmo_componentes_seg", "nps", "encuestas", "transferidas",
    "pct_transferencias", "fcr", "fcrn", "ocupacion_pct",
    "reparto_por_servicio", "inicio_seg", "duracion_seg", "estado",
    "bano_min", "bano_n", "comida_min", "comida_n", "pausa_min",
    "pausa_n", "cap_min", "cap_n", "llamada_min", "libre_min",
    "trabajo_min", "llamadas", "tmo_total_seg", "tmo_max_seg",
    "atipicas_mas_20min", "no_empleado", "puesto", "turno",
    "cartera", "jefe_directo", "coordinador",
}


def _catalogo_de(dimension):
    return CATALOGO_DIMENSIONES[_DIMENSION_A_CATALOGO.get(
        dimension, dimension)]


_RE_PCT_CODIFICADO = re.compile(r"%[0-9a-fA-F]{2}")
_RE_TOKEN_B64 = re.compile(r"[A-Za-z0-9+/=_-]{16,}")


def _forma_codificada(v):
    """True si el texto trae identidad codificada (NO APTO 14:37):
    %XX, JSON dentro de string, o token base32/base64url de >=16
    con dígito y mezcla de caja/signos (un login codificado)."""
    t = v.strip()
    if t[:1] in ("{", "["):
        return True
    if _RE_PCT_CODIFICADO.search(v):
        return True
    for tok in _RE_TOKEN_B64.findall(v):
        if not any(c.isdigit() for c in tok):
            continue
        if (any(c.isupper() for c in tok)
                and any(c.islower() for c in tok)):
            return True
        if re.fullmatch(r"[A-Z2-7]{16,}={0,6}", tok):
            return True
        if tok.endswith("=") and any(c.isalpha() for c in tok):
            return True
    return False


def validar_json_publico(datos, permitir_login_nn=False,
                         etiquetas_permitidas=None):
    """Guardia fail-closed; ver docstring del módulo. Sin fugas en errores."""
    errores = []
    # Solo vocabulario estático: ETIQUETAS_SEGURAS + catálogo de
    # dimensiones + etiquetas declaradas por el publicador en
    # código (nunca derivadas de `datos`). Una declarada con forma
    # de identidad codificada se rechaza, no se acepta.
    etiquetas = set(ETIQUETAS_SEGURAS)
    for valores in CATALOGO_DIMENSIONES.values():
        etiquetas |= valores
    etiquetas |= {_norm_etiqueta(c) for c in CAMPOS_ESQUEMA}
    for e in (etiquetas_permitidas or ()):
        if not isinstance(e, str) or _forma_codificada(e):
            errores.append("etiqueta declarada no publicable en /")
            continue
        etiquetas.add(_norm_etiqueta(e))

    def ruta_segura(ruta):
        return "".join(ruta) or "/"

    def es_nn(v):
        return isinstance(v, str) and bool(
            RE_CLAVE_NN.match(v) or RE_NOMBRE_NN.match(v))

    def es_centinela(v):
        return v is None or (isinstance(v, str) and v.strip() in CENTINELAS)

    def hojas(v):
        if isinstance(v, list):
            for x in v:
                for y in hojas(x):
                    yield y
        else:
            yield v

    def identidad_en_texto(v):
        """Motivo genérico si el texto trae identidad/hash, o None."""
        if ".pre-nn" in v or "plantilla-mapeo" in v:
            return "respaldo servible"
        if _forma_codificada(v):
            return "texto codificado"
        if _RE_INVISIBLE.search(v) or _RE_OTRO_ALFABETO.search(v):
            return "texto con caracteres de ocultamiento"
        if "@" in v or _RE_CORREO_OCULTO.search(v):
            return "correo"
        if _RE_CURP.search(v) or _RE_RFC.search(v):
            return "identificador oficial"
        if _RE_COLOR.match(v.strip()):
            return None
        if _RE_HEX_LARGO.search(v) or _RE_HEX_AGRUPADO.search(v):
            return "hash o identificador largo"
        for tok in _RE_TOKEN_LARGO.findall(v):
            if (any(c.isdigit() for c in tok)
                    and any(c.isalpha() for c in tok)
                    and tok.lower() not in CLAVES_SEGURAS):
                return "token largo reversible"
        if _RE_NN_PARECIDO.match(v.strip()) and not es_nn(v.strip()):
            return "NN no canónico o secuencial"
        return None

    def valor_texto_ok(v):
        """Forma publicable de un texto suelto (sin clave de identidad)."""
        t = v.strip()
        if es_nn(t) or t in CENTINELAS:
            return True
        if (re.match(r"^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?"
                      r"(\.\d+)?(Z|[+-]\d{2}:?\d{2})?$", t)
                or re.match(r"^(?i:semana) \d{1,2}$", t)
                or _RE_FECHA.match(t) or _RE_SEMANA.match(t) or _RE_HORA.match(t)
                or _RE_RANGO_HORA.match(t) or _RE_SEMANA_CORTA.match(t)
                or _RE_NUM_CORTO.match(t)
                or _RE_MONEDA.match(t) or _RE_VERSION.match(t)
                or _RE_COLOR.match(t) or _RE_ASSET.match(t)
                or _RE_CUADRANTE.match(t)):
            return True
        return _norm_etiqueta(t) in etiquetas

    def metrica_identificador(ks, toks):
        """Clave métrica forma identificador, sin pasar por la
        unión de etiquetas (para contenedores de dimensión)."""
        if not re.fullmatch(r"[a-z][a-z0-9_]*|[a-z]+(?:[A-Z][a-z0-9]*)+",
                            ks):
            return False
        return bool(toks) and all(
            t in METRICAS or t.isdigit() for t in toks) and any(
            t in METRICAS - {"sin", "con", "por", "de", "del", "en",
                             "al", "a"} for t in toks)

    def clave_ok(ks, toks):
        if ks in CLAVES_SEGURAS or es_nn(ks):
            return True
        if (_RE_FECHA.match(ks) or _RE_SEMANA.match(ks)
                or _RE_HORA.match(ks) or _RE_RANGO_HORA.match(ks)
                or _RE_SEMANA_CORTA.match(ks)
                or _RE_CUADRANTE.match(ks) or re.match(r"^\d{1,2}$", ks)):
            return True
        if _norm_etiqueta(ks) in etiquetas:
            return True
        # Métrica: solo forma identificador (snake_case/camelCase
        # minúscula inicial, sin espacios). Una clave con espacios o
        # Title Case formada solo con tokens de METRICAS ("DEL REAL",
        # "Corte Real", "Real") es un apellido posible: no pasa sin
        # declararla en etiquetas_permitidas (baja #5, 2026-12-15).
        return metrica_identificador(ks, toks)

    def revisar_campo_identidad(toks, ks, v, ruta):
        """True si la clave es de identidad (ya revisada aquí)."""
        conj = set(toks)
        unida = "".join(toks)
        if conj & TOK_CORREO or unida in ("correoelectronico",):
            errores.append("campo de correo en %s" % ruta_segura(ruta))
            return True
        if conj & TOK_LOGIN or unida in ("username", "userid"):
            # Pasada 10 bajos: el campo login ya no se publica ni con
            # valor seudonimo; la clave es id=asesor-NNN. El parametro
            # permitir_login_nn queda ignorado por compatibilidad.
            errores.append("campo de login en %s" % ruta_segura(ruta))
            return True
        if conj & TOK_IDENTIDAD:
            # nn/seudonimo solo como NN canónico; el resto, nunca.
            if not (conj <= {"nn", "seudonimo", "pseudonym"}
                    and all(es_nn(h) or es_centinela(h) for h in hojas(v))):
                errores.append("campo de identidad en %s"
                               % ruta_segura(ruta))
            return True
        if conj & TOK_NOMBRE or conj & TOK_PERSONA:
            # Contenedor solo si la clave es de dimensión (por_asesor,
            # asesor, serie_diaria_asesor): se revisa por dentro. Una
            # clave con nombre/apellido u otros tokens envolviendo un
            # objeto es identidad como clave, no contenedor.
            dimension = conj <= (TOK_PERSONA | {
                "por", "serie", "diaria", "semanal", "mensual", "equipo",
                "cuadrante", "semana", "dia", "mes"})
            if dimension and isinstance(v, dict):
                return True
            if dimension and isinstance(v, list) and v and all(
                    isinstance(x, dict) for x in v):
                return True
            if not all(es_centinela(h) or (isinstance(h, str)
                                           and RE_NOMBRE_NN.match(h.strip()))
                       for h in hojas(v)):
                errores.append("nombre no-NN en %s" % ruta_segura(ruta))
            return True
        if conj & TOK_CODIGO:
            # id/codigo/clave/numero: solo NN, centinela o métrica numérica
            # cuando la clave también es métrica (numero_llamadas).
            if conj & METRICAS and not (conj & TOK_PERSONA):
                return False
            # id/codigo/clave: SOLO NN o centinela; nunca una
            # etiqueta declarada (bypass {"estado": L, "id": L}).
            if not all(es_centinela(h) or es_nn(h)
                       for h in hojas(v)):
                errores.append("id no-NN en %s" % ruta_segura(ruta))
            return True
        return False

    def walk(x, ruta, profundidad, en_camino):
        if profundidad > 64:
            errores.append("anidamiento excesivo en %s" % ruta_segura(ruta))
            return
        if isinstance(x, dict):
            if id(x) in en_camino:
                errores.append("ciclo en %s" % ruta_segura(ruta))
                return
            en_camino = en_camino | {id(x)}
            for k, v in x.items():
                if not isinstance(k, str):
                    errores.append("clave no-texto en %s" % ruta_segura(ruta))
                    continue
                ks = k.strip()
                toks = _tokens(ks)
                seg = "/" + ks if ks in CLAVES_SEGURAS else "/<clave>"
                motivo = identidad_en_texto(ks)
                if motivo:
                    errores.append("clave con %s en %s"
                                   % (motivo, ruta_segura(ruta)))
                # Dimensión/contenedor/esquema contra catálogo
                # estático: el valor no se autodeclara.
                kn = _norm_etiqueta(ks).replace(" ", "_")
                if kn in _DIMENSIONES:
                    cat = _catalogo_de(kn)
                    if not all(es_centinela(h) or (isinstance(h, str)
                               and _norm_etiqueta(h) in cat)
                               for h in hojas(v)):
                        errores.append(
                            "valor de dimensión fuera de catálogo en %s"
                            % ruta_segura(ruta + [seg]))
                elif kn in _CONTENEDOR_A_DIMENSION and isinstance(
                        v, (dict, list)):
                    # Dict: claves contra el catálogo de SU dimensión.
                    # Lista (baja #6): items texto contra ese mismo
                    # catálogo (no la unión) y claves de items dict
                    # contra catálogo o esquema/métrica identificador.
                    cat = _catalogo_de(_CONTENEDOR_A_DIMENSION[kn])
                    mal = False
                    if isinstance(v, dict):
                        mal = any(_norm_etiqueta(c) not in cat for c in v)
                    else:
                        def _textos(x):
                            if isinstance(x, dict):
                                for sub in x.values():
                                    yield from _textos(sub)
                            elif isinstance(x, list):
                                for sub in x:
                                    yield from _textos(sub)
                            elif isinstance(x, str):
                                yield x

                        for item in _textos(v):
                            if not (es_centinela(item) or es_nn(item)
                                    or _RE_FECHA.match(item.strip())
                                    or _RE_HORA.match(item.strip())
                                    or _norm_etiqueta(item) in cat):
                                mal = True
                        for item in v:
                            if isinstance(item, dict):
                                for c in item:
                                    if not isinstance(c, str):
                                        continue
                                    cn = _norm_etiqueta(c).replace(
                                        " ", "_")
                                    if (_norm_etiqueta(c) in cat
                                            or c in CLAVES_SEGURAS
                                            or cn in _DIMENSIONES
                                            or metrica_identificador(
                                                c, _tokens(c))):
                                        continue
                                    mal = True
                    if mal:
                        errores.append(
                            "clave de dimensión fuera de catálogo en %s"
                            % ruta_segura(ruta + [seg]))
                elif kn in ("campos", "franjas_campos"):
                    if not all(isinstance(h, str)
                               and _norm_etiqueta(h).replace(" ", "_")
                               in CAMPOS_ESQUEMA for h in hojas(v)):
                        errores.append(
                            "campo de esquema fuera de catálogo en %s"
                            % ruta_segura(ruta + [seg]))
                elif ks in ("T", "L", "H") and isinstance(
                        v, (dict, list)):
                    # Matrices por NN/día (baja #6): T[NN][dia][tip] y
                    # su forma lista validan contra tipificacion;
                    # L[NN][dia]/H[NN][dia] son numéricas (auxiliares/
                    # horario), sin hojas texto de otra dimensión.
                    cat = CATALOGO_DIMENSIONES["tipificacion"]
                    cat_motivo = CATALOGO_DIMENSIONES["motivo"]
                    mal = False

                    def _clave_matriz(c):
                        return (es_nn(c) or _RE_FECHA.match(c)
                                or _RE_HORA.match(c)
                                or re.fullmatch(r"\d{1,2}", c)
                                or c in CLAVES_SEGURAS)

                    def _revisar_matriz(x):
                        nonlocal mal
                        if isinstance(x, dict):
                            for c, sub in x.items():
                                if not isinstance(c, str):
                                    continue
                                if _clave_matriz(c):
                                    pass
                                elif ks == "T" and _norm_etiqueta(
                                        c) in cat:
                                    pass
                                elif ks == "L" and _norm_etiqueta(
                                        c) in cat_motivo:
                                    pass
                                else:
                                    mal = True
                                _revisar_matriz(sub)
                        elif isinstance(x, list):
                            for item in x:
                                _revisar_matriz(item)
                        elif isinstance(x, str):
                            if es_centinela(x) or es_nn(x) or (
                                    _RE_FECHA.match(x.strip())
                                    or _RE_HORA.match(x.strip())):
                                return
                            if ks == "T" and _norm_etiqueta(x) in cat:
                                return
                            mal = True

                    _revisar_matriz(v)
                    if mal:
                        errores.append(
                            "matriz %s fuera de catálogo en %s"
                            % (ks, ruta_segura(ruta + [seg])))
                # Clave NN canónica (asesor-407 / Asesor 407): es el
                # seudónimo mismo envolviendo métricas, no un campo.
                es_identidad = es_nn(ks) or revisar_campo_identidad(
                    toks, ks, v, ruta + [seg])
                if not es_identidad and not motivo and not clave_ok(ks, toks):
                    errores.append("clave desconocida en %s"
                                   % ruta_segura(ruta))
                walk(v, ruta + [seg], profundidad + 1, en_camino)
        elif isinstance(x, list):
            if id(x) in en_camino:
                errores.append("ciclo en %s" % ruta_segura(ruta))
                return
            en_camino = en_camino | {id(x)}
            for i, v in enumerate(x):
                walk(v, ruta + ["[%d]" % i], profundidad + 1, en_camino)
        elif isinstance(x, str):
            motivo = identidad_en_texto(x)
            if motivo:
                errores.append("valor con %s en %s"
                               % (motivo, ruta_segura(ruta)))
            elif not valor_texto_ok(x):
                errores.append("valor texto no declarado en %s"
                               % ruta_segura(ruta))
        elif isinstance(x, bool) or x is None or isinstance(x, int):
            pass  # métrica numérica; en campo identidad ya se rechazó
        elif isinstance(x, float):
            if not math.isfinite(x):
                errores.append("número no finito en %s" % ruta_segura(ruta))
        else:
            errores.append("tipo no publicable en %s" % ruta_segura(ruta))

    if not isinstance(datos, (dict, list)):
        return ["raíz no publicable en /"]
    walk(datos, [], 0, frozenset())
    return errores


def exigir_publicable(datos, permitir_login_nn=False,
                      etiquetas_permitidas=None):
    """Guardia dura antes de escribir: ValueError si no es publicable."""
    errores = validar_json_publico(datos, permitir_login_nn,
                                   etiquetas_permitidas)
    if errores:
        raise ValueError("guardia JSON público: " + "; ".join(errores[:20]))
