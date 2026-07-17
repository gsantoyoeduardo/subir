from rest_framework import serializers
from src.infrastructure.models.layout_model import TipoZona, Zona, Estante, Nivel, Ubicacion, Nodo, Conexion, NodoRuta, AristaRuta, Camino


class TipoZonaSerializer(serializers.ModelSerializer):
    class Meta:
        model = TipoZona
        fields = '__all__'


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
        fields = ['idestante', 'idzona', 'nombre', 'codigo', 'x', 'y', 'ancho', 'alto', 'profundidad', 'lado', 'perimetro', 'cantidadniveles', 'estado', 'niveles_count']

    def get_niveles_count(self, obj):
        return obj.nivel_set.count()


class ZonaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Zona
        fields = '__all__'


class ZonaListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Zona
        fields = ['idzona', 'idpadre', 'idsucursal', 'idalmacen', 'tipo', 'nombre', 'codigo', 'x', 'y', 'ancho', 'alto', 'color', 'perimetro', 'estado']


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


class NodoRutaSerializer(serializers.ModelSerializer):
    class Meta:
        model = NodoRuta
        fields = '__all__'


class AristaRutaSerializer(serializers.ModelSerializer):
    class Meta:
        model = AristaRuta
        fields = '__all__'


class CaminoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Camino
        fields = '__all__'
