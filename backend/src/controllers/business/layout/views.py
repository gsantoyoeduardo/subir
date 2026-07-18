from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from src.infrastructure.models.layout_model import TipoZona, Zona, Estante, Nivel, Ubicacion, Nodo, Conexion, NodoRuta, AristaRuta, Camino
from src.infrastructure.serializers.layout_serializer import (
    TipoZonaSerializer,
    ZonaSerializer, ZonaListSerializer,
    EstanteSerializer, EstanteListSerializer,
    NivelSerializer, UbicacionSerializer,
    NodoSerializer, NodoListSerializer,
    ConexionSerializer,
    NodoRutaSerializer, AristaRutaSerializer,
    CaminoSerializer,
)
from src.application.layout.layout_service import RutaService
from apps.layout.services import generar_grafo_rutas, unir_nodos_a_caminos


class TipoZonaViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = TipoZona.objects.all()
    serializer_class = TipoZonaSerializer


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


class NodoRutaViewSet(viewsets.ModelViewSet):
    queryset = NodoRuta.objects.all()
    serializer_class = NodoRutaSerializer
    pagination_class = None

    def get_queryset(self):
        qs = NodoRuta.objects.all()
        idsucursal = self.request.query_params.get('idsucursal')
        if idsucursal:
            qs = qs.filter(idsucursal_id=idsucursal)
        return qs

    @action(detail=False, methods=['post'], url_path='generar')
    def generar(self, request):
        idsucursal = request.data.get('idsucursal')
        if not idsucursal:
            return Response({'error': 'idsucursal es requerido'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            result = generar_grafo_rutas(idsucursal)
            return Response(result)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['post'], url_path='unir-nodos')
    def unir_nodos(self, request):
        idsucursal = request.data.get('idsucursal')
        if not idsucursal:
            return Response({'error': 'idsucursal es requerido'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            result = unir_nodos_a_caminos(idsucursal)
            return Response(result)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=True, methods=['patch'], url_path='estado')
    def toggle_estado(self, request, pk=None):
        obj = self.get_object()
        obj.estado = request.data.get('estado', not obj.estado)
        obj.save(update_fields=['estado'])
        return Response({'estado': obj.estado})


class AristaRutaViewSet(viewsets.ModelViewSet):
    queryset = AristaRuta.objects.all()
    serializer_class = AristaRutaSerializer
    pagination_class = None

    def get_queryset(self):
        qs = AristaRuta.objects.all()
        idsucursal = self.request.query_params.get('idsucursal')
        if idsucursal:
            qs = qs.filter(idnodo_origen__idsucursal_id=idsucursal)
        return qs

    @action(detail=True, methods=['patch'], url_path='estado')
    def toggle_estado(self, request, pk=None):
        obj = self.get_object()
        obj.estado = request.data.get('estado', not obj.estado)
        obj.save(update_fields=['estado'])
        return Response({'estado': obj.estado})


class CaminoViewSet(viewsets.ModelViewSet):
    queryset = Camino.objects.all()
    serializer_class = CaminoSerializer
    pagination_class = None

    def get_queryset(self):
        qs = Camino.objects.all()
        idsucursal = self.request.query_params.get('idsucursal')
        if idsucursal:
            qs = qs.filter(idsucursal_id=idsucursal)
        return qs
