"""
Modelos del módulo de Picking.

Gestiona las órdenes de picking (preparación de pedidos), sus detalles
y las incidencias que pueden ocurrir durante el proceso.
También incluye modelos para gestión de vehículos de almacén y jornadas de operarios.
"""

import uuid
from django.db import models
from src.infrastructure.models.base_model import AuditableBaseModel


class TipoVehiculo(AuditableBaseModel):
    """Tipos de vehículos de almacén (carrito, montacargas, transpaleta, etc.).

    Define las dimensiones y capacidades máximas de cada tipo de vehículo.
    """
    idtipovehiculo = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    nombre = models.CharField(max_length=100)
    descripcion = models.TextField(null=True, blank=True)
    largo_cm = models.DecimalField(max_digits=10, decimal_places=2)
    ancho_cm = models.DecimalField(max_digits=10, decimal_places=2)
    alto_cm = models.DecimalField(max_digits=10, decimal_places=2)
    capacidad_peso_kg = models.DecimalField(max_digits=10, decimal_places=2)
    capacidad_volumen_m3 = models.DecimalField(max_digits=10, decimal_places=4)
    icono = models.CharField(max_length=50, null=True, blank=True)

    class Meta:
        app_label = 'picking'
        db_table = 'tipovehiculo'
        verbose_name = 'Tipo de Vehículo'
        verbose_name_plural = 'Tipos de Vehículo'

    def __str__(self):
        return f"{self.nombre} ({self.largo_cm}x{self.ancho_cm}x{self.alto_cm}cm, máx {self.capacidad_peso_kg}kg)"


class Vehiculo(AuditableBaseModel):
    """Instancia concreta de un vehículo en una sucursal específica."""
    ESTADO_VEHICULO_CHOICES = [
        ('disponible', 'Disponible'),
        ('en_uso', 'En Uso'),
        ('mantenimiento', 'En Mantenimiento'),
    ]
    idvehiculo = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    idsucursal = models.ForeignKey('empresa.Sucursal', on_delete=models.CASCADE, db_column='idsucursal')
    idtipovehiculo = models.ForeignKey(TipoVehiculo, on_delete=models.CASCADE, db_column='idtipovehiculo')
    codigo = models.CharField(max_length=50)
    estado_vehiculo = models.CharField(max_length=20, choices=ESTADO_VEHICULO_CHOICES, default='disponible')

    class Meta:
        app_label = 'picking'
        db_table = 'vehiculo'
        verbose_name = 'Vehículo'
        verbose_name_plural = 'Vehículos'
        unique_together = ('idsucursal', 'codigo')

    def __str__(self):
        return f"{self.codigo} - {self.idtipovehiculo.nombre} ({self.estado_vehiculo})"


class JornadaOperario(AuditableBaseModel):
    """Registro de activación de un operario (similar a 'abrir caja' en un POS).

    El operario debe activar su jornada seleccionando un vehículo antes de poder
    tomar órdenes de picking.
    """
    ESTADO_CHOICES = [
        ('activa', 'Activa'),
        ('pausada', 'Pausada'),
        ('finalizada', 'Finalizada'),
    ]
    idjornada = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    idusuario = models.ForeignKey('seguridad.Usuario', on_delete=models.CASCADE, db_column='idusuario')
    idvehiculo = models.ForeignKey(Vehiculo, on_delete=models.CASCADE, db_column='idvehiculo')
    fecha_inicio = models.DateTimeField(auto_now_add=True)
    fecha_fin = models.DateTimeField(null=True, blank=True)
    estado_jornada = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='activa')

    class Meta:
        app_label = 'picking'
        db_table = 'jornadaoperario'
        verbose_name = 'Jornada de Operario'
        verbose_name_plural = 'Jornadas de Operario'

    def __str__(self):
        return f"Jornada {self.idusuario} - {self.idvehiculo} ({self.estado})"


class OrdenPicking(AuditableBaseModel):
    """Representa una orden de picking para la preparación de pedidos.

    Relación FK:
        idalmacen -> Almacen: Almacén donde se ejecuta el picking.
        idusuario -> Usuario (opcional): Operador asignado a la orden.
        idvehiculo -> Vehiculo (opcional): Vehículo usado por el operador.
        idjornada -> JornadaOperario (opcional): Jornada durante la cual se ejecuta.

    Campos más importantes:
        numero_orden: Número único de orden (único por almacén).
        estado: Estado actual (pendiente, asignado, en_proceso, completado, cancelado).
        prioridad: Nivel de prioridad (1 = más alta).
        fecha_inicio, fecha_completado: Control de tiempos del proceso.
        notas: Observaciones generales de la orden.
    """
    ESTADO_CHOICES = [
        ('pendiente', 'Pendiente'),
        ('asignado', 'Asignado'),
        ('en_proceso', 'En Proceso'),
        ('completado', 'Completado'),
        ('cancelado', 'Cancelado'),
    ]
    idordenpicking = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    idalmacen = models.ForeignKey('empresa.Almacen', on_delete=models.CASCADE, db_column='idalmacen', related_name='ordenes_origen')
    idalmacen_destino = models.ForeignKey('empresa.Almacen', on_delete=models.SET_NULL, null=True, blank=True, db_column='idalmacen_destino', related_name='ordenes_destino')
    idusuario = models.ForeignKey('seguridad.Usuario', on_delete=models.CASCADE, null=True, blank=True, db_column='idusuario')
    idvehiculo = models.ForeignKey(Vehiculo, on_delete=models.SET_NULL, null=True, blank=True, db_column='idvehiculo')
    idjornada = models.ForeignKey(JornadaOperario, on_delete=models.SET_NULL, null=True, blank=True, db_column='idjornada')
    numero_orden = models.CharField(max_length=50)
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='pendiente')
    estrategia = models.CharField(max_length=10, choices=[('fefo', 'FEFO'), ('fifo', 'FIFO')], default='fefo')
    prioridad = models.IntegerField(default=1)
    fecha_creacion = models.DateTimeField(auto_now_add=True)
    fecha_asignacion = models.DateTimeField(null=True, blank=True)
    fecha_inicio = models.DateTimeField(null=True, blank=True)
    fecha_completado = models.DateTimeField(null=True, blank=True)
    notas = models.TextField(null=True, blank=True)

    class Meta:
        app_label = 'picking'  # Etiqueta de la aplicación Django
        db_table = 'ordenpicking'  # Nombre físico de la tabla en la base de datos
        verbose_name = 'Orden de Picking'
        verbose_name_plural = 'Órdenes de Picking'
        unique_together = ('idalmacen', 'numero_orden')  # El número de orden es único por almacén

    def __str__(self):
        return f"OP-{self.numero_orden} [{self.estado}]"


class DetallePicking(AuditableBaseModel):
    """Representa una línea o detalle dentro de una orden de picking.

    Relación FK:
        idorden -> OrdenPicking: Orden a la que pertenece el detalle.
        idproducto -> Producto: Producto a pickear.
        idubicacion -> Ubicacion: Ubicación de donde se extrae el producto.
        idlote -> Lote (opcional): Lote específico a pickear.

    Campos más importantes:
        cantidad_solicitada: Cantidad requerida por la orden.
        cantidad_pickeada: Cantidad realmente extraída.
        estado: Estado del detalle (pendiente, en_proceso, completado, con incidencia).
    """
    iddetallepicking = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    idorden = models.ForeignKey(OrdenPicking, on_delete=models.CASCADE, related_name='detalles', db_column='idorden')
    idproducto = models.ForeignKey('inventario.Producto', on_delete=models.CASCADE, db_column='idproducto')
    idubicacion = models.ForeignKey('layout.Ubicacion', on_delete=models.CASCADE, db_column='idubicacion')
    idlote = models.ForeignKey('inventario.Lote', on_delete=models.CASCADE, null=True, blank=True, db_column='idlote')
    cantidad_solicitada = models.DecimalField(max_digits=12, decimal_places=2)
    cantidad_pickeada = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    estado = models.CharField(max_length=20, choices=[('pendiente','Pendiente'),('en_proceso','En Proceso'),('completado','Completado'),('incidencia','Con Incidencia')], default='pendiente')

    class Meta:
        app_label = 'picking'
        db_table = 'detallepicking'  # Nombre físico de la tabla en la base de datos
        verbose_name = 'Detalle de Picking'
        verbose_name_plural = 'Detalles de Picking'

    def __str__(self):
        return f"Detalle #{self.iddetallepicking} — {self.cantidad_pickeada}/{self.cantidad_solicitada}"


class Incidencia(AuditableBaseModel):
    """Representa una incidencia reportada durante el proceso de picking.

    Relación FK:
        iddetalle -> DetallePicking: Detalle de picking asociado a la incidencia.
        idusuario -> Usuario: Usuario que reportó la incidencia.

    Campos más importantes:
        tipo: Tipo de incidencia (faltante, dañado, caducado, ubicación_vacía, otro).
        descripcion: Texto detallado de lo ocurrido.
        cantidad_reportada: Cantidad de producto afectada.
        resuelta: Indica si la incidencia ha sido resuelta.
    """
    TIPO_CHOICES = [
        ('faltante', 'Faltante'),
        ('danado', 'Dañado'),
        ('caducado', 'Caducado'),
        ('ubicacion_vacia', 'Ubicación Vacía'),
        ('otro', 'Otro'),
    ]
    idincidencia = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    iddetalle = models.ForeignKey(DetallePicking, on_delete=models.CASCADE, related_name='incidencias', db_column='iddetalle')
    idusuario = models.ForeignKey('seguridad.Usuario', on_delete=models.CASCADE, db_column='idusuario')
    tipo = models.CharField(max_length=30, choices=TIPO_CHOICES)
    descripcion = models.TextField()
    cantidad_reportada = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    fecha_reporte = models.DateTimeField(auto_now_add=True)
    resuelta = models.BooleanField(default=False)

    class Meta:
        app_label = 'picking'
        db_table = 'incidencia'  # Nombre físico de la tabla en la base de datos
        verbose_name = 'Incidencia'
        verbose_name_plural = 'Incidencias'

    def __str__(self):
        return f"Incidencia #{self.idincidencia} — {self.tipo}"
