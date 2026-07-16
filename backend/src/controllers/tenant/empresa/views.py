import uuid
from django.shortcuts import get_object_or_404
from rest_framework import serializers, viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from src.infrastructure.models.empresa_model import Empresa, Sucursal, Almacen
from src.infrastructure.serializers.empresa_serializer import (
    EmpresaSerializer,
    SucursalSerializer, SucursalListSerializer,
    AlmacenSerializer,
)


class EmpresaViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Empresa.objects.all()
    serializer_class = EmpresaSerializer


class SucursalViewSet(viewsets.ModelViewSet):
    queryset = Sucursal.objects.all()
    serializer_class = SucursalSerializer

    def get_serializer_class(self):
        if self.action == 'list':
            return SucursalListSerializer
        return SucursalSerializer

    @action(detail=True, methods=['patch'], url_path='estado')
    def toggle_estado(self, request, pk=None):
        obj = self.get_object()
        obj.estado = request.data.get('estado', not obj.estado)
        obj.save(update_fields=['estado'])
        return Response({'estado': obj.estado})

    @action(detail=True, methods=['get'], url_path='almacenes')
    def almacenes(self, request, pk=None):
        almacenes = Almacen.objects.filter(idsucursal_id=pk)
        serializer = AlmacenSerializer(almacenes, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], url_path='almacenes')
    def create_almacen(self, request, pk=None):
        sucursal = get_object_or_404(Sucursal, pk=pk)
        data = request.data.copy()
        serializer = AlmacenSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        serializer.save(idsucursal=sucursal)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class AlmacenViewSet(viewsets.ModelViewSet):
    queryset = Almacen.objects.select_related('idsucursal').all()
    serializer_class = AlmacenSerializer

    def get_queryset(self):
        qs = Almacen.objects.select_related('idsucursal')
        idsucursal = self.request.query_params.get('idsucursal')
        if idsucursal:
            qs = qs.filter(idsucursal_id=idsucursal)
        return qs

    @action(detail=True, methods=['patch'], url_path='estado')
    def toggle_estado(self, request, pk=None):
        obj = self.get_object()
        obj.estado = request.data.get('estado', not obj.estado)
        obj.save(update_fields=['estado'])
        return Response({'estado': obj.estado})
