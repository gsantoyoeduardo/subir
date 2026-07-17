from rest_framework import serializers
from .models import Zona, Estante, Nivel, Ubicacion, Nodo, Conexion


class UbicacionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ubicacion
        fields = '__all__'


class NivelSerializer(serializers.ModelSerializer):
    ubicaciones = UbicacionSerializer(source='ubicacion_set', many=True, read_only=True)

    class Meta:
        model = Nivel
        fields = '__all__'


class EstanteSerializer(serializers.ModelSerializer):
    niveles = NivelSerializer(source='nivel_set', many=True, read_only=True)

    class Meta:
        model = Estante
        fields = '__all__'


class EstanteListSerializer(serializers.ModelSerializer):
    niveles_count = serializers.SerializerMethodField()

    class Meta:
        model = Estante
        fields = ['idestante', 'idzona', 'nombre', 'codigo', 'x', 'y', 'ancho', 'alto', 'profundidad', 'lado', 'cantidadniveles', 'estado', 'niveles_count']

    def get_niveles_count(self, obj):
        return obj.nivel_set.count()


class ZonaSerializer(serializers.ModelSerializer):
    hijos = serializers.SerializerMethodField()
    estantes = EstanteListSerializer(source='estante_set', many=True, read_only=True)
    estantes_count = serializers.SerializerMethodField()

    class Meta:
        model = Zona
        fields = '__all__'

    def get_hijos(self, obj):
        hijos = Zona.objects.filter(idpadre=obj, estado=True)
        return ZonaSerializer(hijos, many=True).data if hijos.exists() else []

    def get_estantes_count(self, obj):
        return obj.estante_set.count()


class ZonaTreeSerializer(serializers.ModelSerializer):
    """Serializador recursivo para construir el árbol completo."""
    children = serializers.SerializerMethodField()
    estantes = EstanteListSerializer(source='estante_set', many=True, read_only=True)

    class Meta:
        model = Zona
        fields = ['idzona', 'idpadre', 'idsucursal', 'idalmacen', 'tipo', 'nombre', 'codigo', 'x', 'y', 'ancho', 'alto', 'color', 'estado', 'estantes', 'children']

    def get_children(self, obj):
        children = Zona.objects.filter(idpadre=obj, estado=True).order_by('nombre')
        return ZonaTreeSerializer(children, many=True).data if children.exists() else []


class NodoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Nodo
        fields = '__all__'


class NodoListSerializer(serializers.ModelSerializer):
    conexiones_count = serializers.SerializerMethodField()

    class Meta:
        model = Nodo
        fields = ['idnodo', 'idzona', 'nombre', 'tipo', 'coordenada_x', 'coordenada_y', 'idubicacion', 'estado', 'conexiones_count']

    def get_conexiones_count(self, obj):
        return obj.conexiones_salida.count() + obj.conexiones_entrada.count()


class ConexionSerializer(serializers.ModelSerializer):
    origen_nombre = serializers.CharField(source='idnodoorigen.nombre', read_only=True)
    destino_nombre = serializers.CharField(source='idnododestino.nombre', read_only=True)

    class Meta:
        model = Conexion
        fields = '__all__'
