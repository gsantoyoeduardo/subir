from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from src.infrastructure.models.layout_model import Zona, Estante, Nivel, Ubicacion, Nodo, Conexion
from src.infrastructure.serializers.layout_serializer import (
    ZonaSerializer, ZonaListSerializer,
    EstanteSerializer, EstanteListSerializer,
    NivelSerializer, UbicacionSerializer,
    NodoSerializer, NodoListSerializer,
    ConexionSerializer,
)
from src.application.layout.layout_service import RutaService


class ZonaViewSet(viewsets.ModelViewSet):
    queryset = Zona.objects.all()
    serializer_class = ZonaSerializer

    def get_serializer_class(self):
        if self.action == 'list':
            return ZonaListSerializer
        return ZonaSerializer

    def get_queryset(self):
        qs = Zona.objects.all()
        idpadre = self.request.query_params.get('idpadre')
        tipo = self.request.query_params.get('tipo')
        idsucursal = self.request.query_params.get('idsucursal')
        if idpadre:
            qs = qs.filter(idpadre_id=idpadre)
        if tipo:
            qs = qs.filter(tipo=tipo)
        if idsucursal:
            qs = qs.filter(idsucursal_id=idsucursal)
        return qs

    @action(detail=True, methods=['patch'], url_path='estado')
    def toggle_estado(self, request, pk=None):
        obj = self.get_object()
        obj.estado = request.data.get('estado', not obj.estado)
        obj.save(update_fields=['estado'])
        return Response({'estado': obj.estado})


class EstanteViewSet(viewsets.ModelViewSet):
    queryset = Estante.objects.all()
    serializer_class = EstanteSerializer

    def get_serializer_class(self):
        if self.action == 'list':
            return EstanteListSerializer
        return EstanteSerializer

    def get_queryset(self):
        qs = Estante.objects.all()
        idzona = self.request.query_params.get('idzona')
        if idzona:
            qs = qs.filter(idzona_id=idzona)
        return qs

    @action(detail=True, methods=['patch'], url_path='estado')
    def toggle_estado(self, request, pk=None):
        obj = self.get_object()
        obj.estado = request.data.get('estado', not obj.estado)
        obj.save(update_fields=['estado'])
        return Response({'estado': obj.estado})


class NivelViewSet(viewsets.ModelViewSet):
    queryset = Nivel.objects.all()
    serializer_class = NivelSerializer

    def get_queryset(self):
        qs = Nivel.objects.all()
        idestante = self.request.query_params.get('idestante')
        if idestante:
            qs = qs.filter(idestante_id=idestante)
        return qs

    @action(detail=True, methods=['patch'], url_path='estado')
    def toggle_estado(self, request, pk=None):
        obj = self.get_object()
        obj.estado = request.data.get('estado', not obj.estado)
        obj.save(update_fields=['estado'])
        return Response({'estado': obj.estado})


class UbicacionViewSet(viewsets.ModelViewSet):
    queryset = Ubicacion.objects.all()
    serializer_class = UbicacionSerializer

    def get_queryset(self):
        qs = Ubicacion.objects.all()
        idnivel = self.request.query_params.get('idnivel')
        if idnivel:
            qs = qs.filter(idnivel_id=idnivel)
        return qs

    @action(detail=True, methods=['patch'], url_path='estado')
    def toggle_estado(self, request, pk=None):
        obj = self.get_object()
        obj.estado = request.data.get('estado', not obj.estado)
        obj.save(update_fields=['estado'])
        return Response({'estado': obj.estado})


class NodoViewSet(viewsets.ModelViewSet):
    queryset = Nodo.objects.all()
    serializer_class = NodoSerializer

    def get_serializer_class(self):
        if self.action == 'list':
            return NodoListSerializer
        return NodoSerializer

    def get_queryset(self):
        qs = Nodo.objects.all()
        idzona = self.request.query_params.get('idzona')
        if idzona:
            qs = qs.filter(idzona_id=idzona)
        return qs

    @action(detail=True, methods=['patch'], url_path='estado')
    def toggle_estado(self, request, pk=None):
        obj = self.get_object()
        obj.estado = request.data.get('estado', not obj.estado)
        obj.save(update_fields=['estado'])
        return Response({'estado': obj.estado})


class ConexionViewSet(viewsets.ModelViewSet):
    queryset = Conexion.objects.all()
    serializer_class = ConexionSerializer

    @action(detail=True, methods=['patch'], url_path='estado')
    def toggle_estado(self, request, pk=None):
        obj = self.get_object()
        obj.estado = request.data.get('estado', not obj.estado)
        obj.save(update_fields=['estado'])
        return Response({'estado': obj.estado})
