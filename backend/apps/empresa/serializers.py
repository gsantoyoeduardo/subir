from rest_framework import serializers
from .models import Empresa, Sucursal, Almacen
import re


class EmpresaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Empresa
        fields = '__all__'


class EmpresaListSerializer(serializers.ModelSerializer):
    sucursales_count = serializers.SerializerMethodField()

    class Meta:
        model = Empresa
        fields = ['idempresa', 'razonsocial', 'nombrecomercial', 'ruc', 'correo', 'estado', 'fechacreacion', 'sucursales_count']

    def get_sucursales_count(self, obj):
        return obj.sucursal_set.count()


class SucursalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Sucursal
        fields = '__all__'
        extra_kwargs = {
            'idempresa': {'required': False, 'allow_null': True},
            'codigo': {'required': False, 'allow_blank': True}
        }
    
    def create(self, validated_data):
        # Asignar empresa automáticamente si no está presente
        if not validated_data.get('idempresa'):
            validated_data['idempresa'] = Empresa.objects.first()
        
        # Asegurar que estado sea True por defecto
        validated_data['estado'] = True
        
        # Generar código automáticamente si no está presente
        if not validated_data.get('codigo'):
            idempresa = validated_data.get('idempresa')
            codigos = Sucursal.objects.filter(idempresa=idempresa).values_list('codigo', flat=True)
            max_num = 0
            for codigo in codigos:
                nums = re.findall(r'\d+', codigo)
                if nums:
                    num = int(nums[-1])
                    if num > max_num:
                        max_num = num
            validated_data['codigo'] = f'SUC-{max_num + 1:03d}'
        
        return super().create(validated_data)


class SucursalListSerializer(serializers.ModelSerializer):
    almacenes_count = serializers.SerializerMethodField()

    class Meta:
        model = Sucursal
        fields = ['idsucursal', 'idempresa', 'nombre', 'codigo', 'direccion', 'estado', 'fechacreacion', 'almacenes_count']

    def get_almacenes_count(self, obj):
        return obj.almacen_set.count()


class AlmacenSerializer(serializers.ModelSerializer):
    codigo = serializers.CharField(required=False, allow_blank=True, default='')
    
    class Meta:
        model = Almacen
        fields = '__all__'
    
    def create(self, validated_data):
        validated_data['estado'] = True
        
        if not validated_data.get('codigo'):
            idsucursal = validated_data.get('idsucursal')
            codigos = Almacen.objects.filter(idsucursal=idsucursal).values_list('codigo', flat=True)
            max_num = 0
            for codigo in codigos:
                nums = re.findall(r'\d+', codigo)
                if nums:
                    num = int(nums[-1])
                    if num > max_num:
                        max_num = num
            validated_data['codigo'] = f'ALM-{max_num + 1:03d}'
        
        return super().create(validated_data)
