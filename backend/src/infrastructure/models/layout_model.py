"""
Modelos del módulo de Layout.

Jerarquía: Zona (con autoreferencia) → Estante → Nivel → Ubicación.
Incluye Nodo y Conexión para rutas de navegación.
"""

import uuid
from django.db import models
from src.infrastructure.models.base_model import AuditableBaseModel


class TipoZona(models.Model):
    idtipozona = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    nombre = models.CharField(max_length=50)
    codigo = models.CharField(max_length=20, unique=True)
    descripcion = models.TextField(null=True, blank=True)
    color = models.CharField(max_length=7, default='#3b82f6')
    requiere_almacen = models.BooleanField(default=False)

    class Meta:
        app_label = 'layout'
        db_table = 'tipozona'
        verbose_name = 'Tipo de Zona'
        verbose_name_plural = 'Tipos de Zona'

    def __str__(self):
        return self.nombre


class Zona(AuditableBaseModel):
    """Representa cualquier área física dentro del layout.
    
    Con autoreferencia (idpadre) para jerarquía: sucursal → almacén → área → sub-área.
    Los tipos definen la semántica de cada zona.
    """
    TIPO_CHOICES = [
        ('sucursal', 'Sucursal'),
        ('almacen', 'Almacén'),
        ('recepcion', 'Recepción'),
        ('almacenamiento', 'Almacenamiento'),
        ('despacho', 'Despacho'),
        ('picking', 'Picking'),
        ('devoluciones', 'Devoluciones'),
        ('camino', 'Camino / Pasillo'),
        ('estante_area', 'Área de Estantes'),
    ]
    
    idzona = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    idpadre = models.ForeignKey('self', on_delete=models.CASCADE, null=True, blank=True, db_column='idpadre')
    idsucursal = models.ForeignKey('empresa.Sucursal', on_delete=models.CASCADE, null=True, blank=True, db_column='idsucursal')
    idalmacen = models.ForeignKey('empresa.Almacen', on_delete=models.CASCADE, null=True, blank=True, db_column='idalmacen')
    tipo = models.CharField(max_length=20, choices=TIPO_CHOICES)
    nombre = models.CharField(max_length=100)
    codigo = models.CharField(max_length=20, blank=True, default='')
    x = models.IntegerField(default=0)
    y = models.IntegerField(default=0)
    ancho = models.IntegerField(default=100)
    alto = models.IntegerField(default=100)
    color = models.CharField(max_length=7, null=True, blank=True)
    perimetro = models.JSONField(null=True, blank=True)

    class Meta:
        app_label = 'layout'
        db_table = 'zona'
        verbose_name = 'Zona'
        verbose_name_plural = 'Zonas'

    def __str__(self):
        return f"{self.nombre} ({self.codigo}) [{self.tipo}]"


class Estante(AuditableBaseModel):
    """Representa un estante o rack físico.
    
    Ahora pertenece a una Zona (en lugar de Pasillo).
    Tiene niveles que contienen ubicaciones para stock.
    """
    idestante = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    idzona = models.ForeignKey(Zona, on_delete=models.CASCADE, db_column='idzona', null=True, blank=True)
    nombre = models.CharField(max_length=100)
    codigo = models.CharField(max_length=20, blank=True, default='')
    x = models.IntegerField(default=0)
    y = models.IntegerField(default=0)
    ancho = models.IntegerField(default=20)
    alto = models.IntegerField(default=30)
    profundidad = models.IntegerField(default=20)
    lado = models.CharField(max_length=10, choices=[('izquierda', 'Izquierda'), ('derecha', 'Derecha')], default='derecha')
    cantidadniveles = models.IntegerField(default=3)
    perimetro = models.JSONField(null=True, blank=True)

    class Meta:
        app_label = 'layout'
        db_table = 'estante'
        verbose_name = 'Estante'
        verbose_name_plural = 'Estantes'
        unique_together = ('idzona', 'codigo')

    def __str__(self):
        return f"{self.codigo} — {self.nombre}"


class Nivel(AuditableBaseModel):
    """Nivel horizontal dentro de un estante."""
    idnivel = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    idestante = models.ForeignKey(Estante, on_delete=models.CASCADE, db_column='idestante')
    nombre = models.CharField(max_length=100)
    numero = models.IntegerField()
    altura = models.IntegerField(default=10)

    class Meta:
        app_label = 'layout'
        db_table = 'nivel'
        verbose_name = 'Nivel'
        verbose_name_plural = 'Niveles'
        unique_together = ('idestante', 'numero')

    def __str__(self):
        return f"Nivel {self.numero} — {self.nombre}"


class Ubicacion(AuditableBaseModel):
    """Ubicación física dentro de un nivel. Aquí se almacena el inventario."""
    idubicacion = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    idnivel = models.ForeignKey(Nivel, on_delete=models.CASCADE, db_column='idnivel')
    codigo = models.CharField(max_length=30)
    capacidadpeso = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    capacidadvolumen = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    estado_ubicacion = models.CharField(
        max_length=15, default='disponible',
        choices=[('disponible', 'Disponible'), ('ocupada', 'Ocupada'), ('reservada', 'Reservada'), ('bloqueada', 'Bloqueada')]
    )
    x = models.IntegerField(default=0)
    y = models.IntegerField(default=0)

    class Meta:
        app_label = 'layout'
        db_table = 'ubicacion'
        verbose_name = 'Ubicación'
        verbose_name_plural = 'Ubicaciones'
        unique_together = ('idnivel', 'codigo')

    def __str__(self):
        return self.codigo


class Nodo(AuditableBaseModel):
    """Nodo en el grafo de navegación. Se coloca sobre caminos (zonas tipo camino)."""
    TIPO_CHOICES = [
        ('entrada', 'Entrada'),
        ('salida', 'Salida'),
        ('esquina', 'Esquina'),
        ('interseccion', 'Intersección'),
        ('punto_recogida', 'Punto de Recogida'),
    ]
    idnodo = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    idzona = models.ForeignKey(Zona, on_delete=models.CASCADE, db_column='idzona', null=True, blank=True)
    nombre = models.CharField(max_length=100)
    tipo = models.CharField(max_length=20, choices=TIPO_CHOICES)
    coordenada_x = models.IntegerField()
    coordenada_y = models.IntegerField()
    idubicacion = models.ForeignKey(Ubicacion, on_delete=models.SET_NULL, null=True, blank=True, db_column='idubicacion')

    class Meta:
        app_label = 'layout'
        db_table = 'nodo'
        verbose_name = 'Nodo'
        verbose_name_plural = 'Nodos'

    def __str__(self):
        return f"{self.nombre} ({self.tipo}) [{self.coordenada_x}, {self.coordenada_y}]"


class Conexion(AuditableBaseModel):
    """Conexión entre dos nodos para rutas de navegación."""
    TYPE_CHOICES = [
        ('pasillo', 'Pasillo'),
        ('cruce', 'Cruce'),
        ('acceso', 'Acceso Directo'),
    ]
    idconexion = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    idnodoorigen = models.ForeignKey(Nodo, on_delete=models.CASCADE, related_name='conexiones_salida', db_column='idnodoorigen')
    idnododestino = models.ForeignKey(Nodo, on_delete=models.CASCADE, related_name='conexiones_entrada', db_column='idnododestino')
    distancia = models.DecimalField(max_digits=10, decimal_places=2)
    tipo = models.CharField(max_length=20, choices=TYPE_CHOICES, default='pasillo')
    bidireccional = models.BooleanField(default=True)

    class Meta:
        app_label = 'layout'
        db_table = 'conexion'
        verbose_name = 'Conexión'
        verbose_name_plural = 'Conexiones'
        unique_together = ('idnodoorigen', 'idnododestino')

    def __str__(self):
        return f"{self.idnodoorigen.nombre} → {self.idnododestino.nombre} ({self.distancia}m)"


class NodoRuta(AuditableBaseModel):
    """Nodo en el grafo de rutas para picking. Se coloca en puntos de acceso de estantes o manualmente."""
    TIPO_CHOICES = [
        ('acceso_estante', 'Acceso a Estante'),
        ('puerta', 'Puerta'),
        ('manual', 'Manual'),
    ]
    idnodo = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    idsucursal = models.ForeignKey('empresa.Sucursal', on_delete=models.CASCADE, db_column='idsucursal')
    idestante = models.ForeignKey(Estante, on_delete=models.CASCADE, null=True, blank=True, db_column='idestante')
    x = models.IntegerField()
    y = models.IntegerField()
    tipo = models.CharField(max_length=20, choices=TIPO_CHOICES, default='acceso_estante')

    class Meta:
        app_label = 'layout'
        db_table = 'nodo_ruta'
        verbose_name = 'Nodo de Ruta'
        verbose_name_plural = 'Nodos de Ruta'

    def __str__(self):
        return f"NodoRuta {self.tipo} [{self.x}, {self.y}]"


class AristaRuta(AuditableBaseModel):
    """Arista que conecta dos nodos de ruta. Representa un tramo transitable."""
    idarista = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    idnodo_origen = models.ForeignKey(NodoRuta, on_delete=models.CASCADE, related_name='aristas_salientes', db_column='idnodo_origen')
    idnodo_destino = models.ForeignKey(NodoRuta, on_delete=models.CASCADE, related_name='aristas_entrantes', db_column='idnodo_destino')
    peso = models.FloatField()

    class Meta:
        app_label = 'layout'
        db_table = 'arista_ruta'
        verbose_name = 'Arista de Ruta'
        verbose_name_plural = 'Aristas de Ruta'
        unique_together = ('idnodo_origen', 'idnodo_destino')

    def __str__(self):
        return f"Arista {self.idnodo_origen_id} → {self.idnodo_destino_id} ({self.peso})"


class Camino(AuditableBaseModel):
    """Camino dibujado manualmente en el mapa. Polilínea abierta que representa un pasillo."""
    idcamino = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    idsucursal = models.ForeignKey('empresa.Sucursal', on_delete=models.CASCADE, db_column='idsucursal')
    puntos = models.JSONField()
    grosor = models.IntegerField(default=2)
    color = models.CharField(max_length=7, default='#f59e0b')

    class Meta:
        app_label = 'layout'
        db_table = 'camino'
        verbose_name = 'Camino'
        verbose_name_plural = 'Caminos'

    def __str__(self):
        return f"Camino [{len(self.puntos)} pts]"
