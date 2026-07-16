from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db import transaction
from .models import Zona, Estante, Nivel, Ubicacion, Nodo, Conexion
from .serializers import (
    ZonaSerializer, ZonaTreeSerializer,
    EstanteSerializer, EstanteListSerializer,
    NivelSerializer, UbicacionSerializer,
    NodoSerializer, NodoListSerializer,
    ConexionSerializer,
)


class ZonaViewSet(viewsets.ModelViewSet):
    queryset = Zona.objects.all()
    serializer_class = ZonaSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        idpadre = self.request.query_params.get('idpadre')
        tipo = self.request.query_params.get('tipo')
        idsucursal = self.request.query_params.get('idsucursal')
        idalmacen = self.request.query_params.get('idalmacen')
        if idpadre:
            qs = qs.filter(idpadre_id=idpadre)
        if tipo:
            qs = qs.filter(tipo=tipo)
        if idsucursal:
            qs = qs.filter(idsucursal_id=idsucursal)
        if idalmacen:
            qs = qs.filter(idalmacen_id=idalmacen)
        return qs

    @action(detail=False, methods=['get'])
    def arbol(self, request):
        """Devuelve el árbol completo de zonas para una sucursal."""
        idsucursal = request.query_params.get('idsucursal')
        if not idsucursal:
            return Response({'error': 'idsucursal requerido'}, status=400)
        raiz = Zona.objects.filter(idsucursal_id=idsucursal, tipo='sucursal', estado=True).first()
        if not raiz:
            return Response([])
        serializer = ZonaTreeSerializer(raiz)
        return Response(serializer.data)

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
        qs = super().get_queryset()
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
        qs = super().get_queryset()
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
        qs = super().get_queryset()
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
        qs = super().get_queryset()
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


class RutaViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['post'])
    def batch_save(self, request):
        """Guarda layout completo en una transacción."""
        zonas_data = request.data.get('zonas', [])
        estantes_data = request.data.get('estantes', [])
        niveles_data = request.data.get('niveles', [])
        ubicaciones_data = request.data.get('ubicaciones', [])

        try:
            with transaction.atomic():
                id_map = {}

                for z in zonas_data:
                    temp_id = z.get('_tempId')
                    if z.get('idzona') and not str(z['idzona']).startswith('new-'):
                        Zona.objects.filter(idzona=z['idzona']).update(**{k: v for k, v in z.items() if k not in ('_tempId', 'idzona')})
                        real_id = z['idzona']
                    else:
                        serializer = ZonaSerializer(data={k: v for k, v in z.items() if k != '_tempId'})
                        serializer.is_valid(raise_exception=True)
                        real_id = str(serializer.save().idzona)
                    if temp_id:
                        id_map[temp_id] = real_id

                for e in estantes_data:
                    if e.get('idestante') and not str(e['idestante']).startswith('new-'):
                        Estante.objects.filter(idestante=e['idestante']).update(**{k: v for k, v in e.items() if k not in ('_tempId', 'idestante')})
                    else:
                        data = {k: v for k, v in e.items() if k != '_tempId'}
                        if data.get('idzona') and str(data['idzona']).startswith('new-'):
                            data['idzona'] = id_map.get(data['idzona'])
                        serializer = EstanteSerializer(data=data)
                        serializer.is_valid(raise_exception=True)
                        serializer.save()

                for n in niveles_data:
                    if n.get('idnivel') and not str(n['idnivel']).startswith('new-'):
                        Nivel.objects.filter(idnivel=n['idnivel']).update(**{k: v for k, v in n.items() if k not in ('_tempId', 'idnivel')})
                    else:
                        serializer = NivelSerializer(data={k: v for k, v in n.items() if k != '_tempId'})
                        serializer.is_valid(raise_exception=True)
                        serializer.save()

                for u in ubicaciones_data:
                    if u.get('idubicacion') and not str(u['idubicacion']).startswith('new-'):
                        Ubicacion.objects.filter(idubicacion=u['idubicacion']).update(**{k: v for k, v in u.items() if k not in ('_tempId', 'idubicacion')})
                    else:
                        serializer = UbicacionSerializer(data={k: v for k, v in u.items() if k != '_tempId'})
                        serializer.is_valid(raise_exception=True)
                        serializer.save()

            return Response({'status': 'ok', 'id_map': id_map})
        except Exception as e:
            return Response({'error': str(e)}, status=400)

    def create(self, request):
        origen_id = request.data.get('origen_id')
        destino_id = request.data.get('destino_id')
        if not origen_id or not destino_id:
            return Response({'error': 'origen_id y destino_id requeridos'}, status=400)
        from .dijkstra import shortest_path
        result = shortest_path(origen_id, destino_id)
        if 'error' in result:
            return Response(result, status=404)
        return Response(result)

    def list(self, request):
        origen_id = request.query_params.get('origen_id')
        destino_id = request.query_params.get('destino_id')
        if not origen_id or not destino_id:
            return Response({'error': 'origen_id y destino_id requeridos como query params'}, status=400)
        from .dijkstra import shortest_path
        result = shortest_path(origen_id, destino_id)
        if 'error' in result:
            return Response(result, status=404)
        return Response(result)
