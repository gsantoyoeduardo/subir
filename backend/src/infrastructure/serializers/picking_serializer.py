"""Serializers del módulo de Picking.

Convierte los modelos OrdenPicking, DetallePicking, Incidencia,
TipoVehiculo, Vehiculo y JornadaOperario a JSON.
Incluye serializers anidados para representar la jerarquía completa de una orden.
"""

from rest_framework import serializers
from src.infrastructure.models.picking_model import (
    OrdenPicking, DetallePicking, Incidencia,
    TipoVehiculo, Vehiculo, JornadaOperario,
)


class IncidenciaSerializer(serializers.ModelSerializer):
    """Serializer completo para el modelo Incidencia.

    Campos adicionales (read-only):
        usuario_nombre: Nombre de usuario que reportó la incidencia.
    """
    usuario_nombre = serializers.CharField(source='idusuario.usuario', read_only=True)

    class Meta:
        model = Incidencia
        fields = '__all__'


class DetallePickingSerializer(serializers.ModelSerializer):
    """Serializer completo para el modelo DetallePicking con incidencias anidadas.

    Campos adicionales (read-only):
        producto_codigo: Código del producto a pickear.
        producto_nombre: Nombre del producto a pickear.
        ubicacion_codigo: Código de la ubicación de extracción.
        lote_numero: Número de lote (puede ser nulo).

    Campos anidados:
        incidencias: Lista de IncidenciaSerializer asociadas al detalle (read-only).
    """
    producto_codigo = serializers.CharField(source='idproducto.codigo', read_only=True)
    producto_nombre = serializers.CharField(source='idproducto.nombre', read_only=True)
    ubicacion_codigo = serializers.CharField(source='idubicacion.codigo', read_only=True)
    lote_numero = serializers.CharField(source='idlote.numero_lote', read_only=True, allow_null=True)
    incidencias = IncidenciaSerializer(many=True, read_only=True)

    class Meta:
        model = DetallePicking
        fields = '__all__'


class OrdenPickingSerializer(serializers.ModelSerializer):
    """
    Serializer para el modelo OrdenPicking.
    Incluye campos calculados para mostrar información relacionada.
    """
    usuario_nombre = serializers.CharField(source='idusuario.nombre_completo', read_only=True)
    almacen_nombre = serializers.CharField(source='idalmacen.nombre', read_only=True)
    almacen_destino_nombre = serializers.CharField(source='idalmacen_destino.nombre', read_only=True, allow_null=True)
    vehiculo_codigo = serializers.CharField(source='idvehiculo.codigo', read_only=True, allow_null=True)
    vehiculo_tipo = serializers.CharField(source='idvehiculo.idtipovehiculo.nombre', read_only=True, allow_null=True)
    total_productos = serializers.SerializerMethodField()
    total_pickeado = serializers.SerializerMethodField()

    class Meta:
        model = OrdenPicking
        fields = '__all__'

    def get_total_productos(self, obj):
        return obj.detalles.count()

    def get_total_pickeado(self, obj):
        return obj.detalles.filter(estado='completado').count()


class OrdenPickingListSerializer(serializers.ModelSerializer):
    """
    Serializer simplificado para listas de órdenes de picking.
    """
    usuario_nombre = serializers.CharField(source='idusuario.nombre_completo', read_only=True)
    almacen_nombre = serializers.CharField(source='idalmacen.nombre', read_only=True)
    almacen_destino_nombre = serializers.CharField(source='idalmacen_destino.nombre', read_only=True, allow_null=True)
    vehiculo_codigo = serializers.CharField(source='idvehiculo.codigo', read_only=True, allow_null=True)
    vehiculo_tipo = serializers.CharField(source='idvehiculo.idtipovehiculo.nombre', read_only=True, allow_null=True)
    total_productos = serializers.SerializerMethodField()
    total_pickeado = serializers.SerializerMethodField()

    class Meta:
        model = OrdenPicking
        fields = [
            'idordenpicking', 'numero_orden', 'idalmacen', 'almacen_nombre',
            'idalmacen_destino', 'almacen_destino_nombre', 'idusuario', 'usuario_nombre',
            'idvehiculo', 'vehiculo_codigo', 'vehiculo_tipo', 'idjornada',
            'estado', 'estrategia', 'prioridad', 'fecha_creacion', 'fecha_asignacion',
            'fecha_inicio', 'fecha_completado', 'notas', 'total_productos', 'total_pickeado'
        ]

    def get_total_productos(self, obj):
        return obj.detalles.count()

    def get_total_pickeado(self, obj):
        return obj.detalles.filter(estado='completado').count()


class OrdenPickingListSerializer(serializers.ModelSerializer):
    """Serializer simplificado para listar órdenes de picking.

    Campos adicionales (read-only):
        usuario_nombre: Nombre del operador asignado.
        almacen_nombre: Nombre del almacén.
        vehiculo_codigo: Código del vehículo asignado.
        vehiculo_tipo: Tipo de vehículo asignado.
        total_productos: Cantidad total de detalles en la orden.
        total_pickeado: Cantidad de detalles ya completados.

    Métodos personalizados:
        get_total_productos: Cuenta todos los detalles de la orden.
        get_total_pickeado: Cuenta los detalles con estado 'completado'.
    """
    usuario_nombre = serializers.CharField(source='idusuario.usuario', read_only=True, allow_null=True)
    almacen_nombre = serializers.CharField(source='idalmacen.nombre', read_only=True)
    vehiculo_codigo = serializers.CharField(source='idvehiculo.codigo', read_only=True, allow_null=True)
    vehiculo_tipo = serializers.CharField(source='idvehiculo.idtipovehiculo.nombre', read_only=True, allow_null=True)
    total_productos = serializers.SerializerMethodField()
    total_pickeado = serializers.SerializerMethodField()

    class Meta:
        model = OrdenPicking
        fields = ['idordenpicking', 'numero_orden', 'idalmacen', 'almacen_nombre', 'idusuario', 'usuario_nombre',
                  'idvehiculo', 'vehiculo_codigo', 'vehiculo_tipo', 'idjornada',
                  'estado', 'prioridad', 'fecha_creacion', 'fecha_asignacion', 'fecha_inicio', 'fecha_completado',
                  'notas', 'total_productos', 'total_pickeado']

    def get_total_productos(self, obj):
        return obj.detalles.count()

    def get_total_pickeado(self, obj):
        return obj.detalles.filter(estado='completado').count()


class TipoVehiculoSerializer(serializers.ModelSerializer):
    """Serializer para el modelo TipoVehiculo."""

    class Meta:
        model = TipoVehiculo
        fields = '__all__'


class VehiculoSerializer(serializers.ModelSerializer):
    """Serializer para el modelo Vehiculo con datos del tipo anidado.

    Campos adicionales (read-only):
        tipo_nombre: Nombre del tipo de vehículo.
        tipo_largo_cm, tipo_ancho_cm, tipo_alto_cm: Dimensiones del tipo.
        tipo_capacidad_peso_kg, tipo_capacidad_volumen_m3: Capacidades del tipo.
        sucursal_nombre: Nombre de la sucursal.
    """
    tipo_nombre = serializers.CharField(source='idtipovehiculo.nombre', read_only=True)
    tipo_largo_cm = serializers.DecimalField(source='idtipovehiculo.largo_cm', max_digits=10, decimal_places=2, read_only=True)
    tipo_ancho_cm = serializers.DecimalField(source='idtipovehiculo.ancho_cm', max_digits=10, decimal_places=2, read_only=True)
    tipo_alto_cm = serializers.DecimalField(source='idtipovehiculo.alto_cm', max_digits=10, decimal_places=2, read_only=True)
    tipo_capacidad_peso_kg = serializers.DecimalField(source='idtipovehiculo.capacidad_peso_kg', max_digits=10, decimal_places=2, read_only=True)
    tipo_capacidad_volumen_m3 = serializers.DecimalField(source='idtipovehiculo.capacidad_volumen_m3', max_digits=10, decimal_places=4, read_only=True)
    tipo_icono = serializers.CharField(source='idtipovehiculo.icono', read_only=True, allow_null=True)
    sucursal_nombre = serializers.CharField(source='idsucursal.nombre', read_only=True)

    class Meta:
        model = Vehiculo
        fields = '__all__'


class JornadaOperarioSerializer(serializers.ModelSerializer):
    """Serializer para el modelo JornadaOperario con datos del usuario y vehículo.

    Campos adicionales (read-only):
        usuario_nombre: Nombre completo del operario.
        vehiculo_codigo: Código del vehículo.
        vehiculo_tipo: Tipo de vehículo.
        sucursal_nombre: Nombre de la sucursal del vehículo.
    """
    usuario_nombre = serializers.SerializerMethodField()
    vehiculo_codigo = serializers.CharField(source='idvehiculo.codigo', read_only=True)
    vehiculo_tipo = serializers.CharField(source='idvehiculo.idtipovehiculo.nombre', read_only=True)
    sucursal_nombre = serializers.CharField(source='idvehiculo.idsucursal.nombre', read_only=True)
    vehiculo_detalle = VehiculoSerializer(source='idvehiculo', read_only=True)

    class Meta:
        model = JornadaOperario
        fields = '__all__'

    def get_usuario_nombre(self, obj):
        return f"{obj.idusuario.nombres} {obj.idusuario.apellidos}"
