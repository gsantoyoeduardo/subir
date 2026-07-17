from django.db import transaction
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from src.infrastructure.models.picking_model import OrdenPicking, DetallePicking, Incidencia
from src.infrastructure.models.inventario_model import Inventario
from src.infrastructure.models.layout_model import Ubicacion, NodoRuta
from src.infrastructure.serializers.picking_serializer import (
    OrdenPickingSerializer, OrdenPickingListSerializer,
    DetallePickingSerializer, IncidenciaSerializer,
)
from src.application.picking.picking_route_service import calcular_ruta_picking
from src.application.inventario.picking_service import PickingService
from apps.layout.services import generar_grafo_rutas


class OrdenPickingViewSet(viewsets.ModelViewSet):
    queryset = OrdenPicking.objects.select_related('idalmacen__idsucursal').all()
    serializer_class = OrdenPickingSerializer

    def get_serializer_class(self):
        if self.action == 'list':
            return OrdenPickingListSerializer
        return OrdenPickingSerializer

    def get_queryset(self):
        qs = OrdenPicking.objects.select_related('idalmacen__idsucursal')
        idalmacen = self.request.query_params.get('idalmacen')
        if idalmacen:
            qs = qs.filter(idalmacen_id=idalmacen)
        estado = self.request.query_params.get('estado')
        if estado:
            qs = qs.filter(estado=estado)
        return qs.order_by('-prioridad', '-fecha_creacion')

    @action(detail=True, methods=['post'], url_path='iniciar')
    def iniciar(self, request, pk=None):
        orden = self.get_object()
        if orden.estado != 'pendiente':
            return Response({'error': 'Solo órdenes pendientes pueden iniciarse'}, status=status.HTTP_400_BAD_REQUEST)
        orden.estado = 'en_proceso'
        orden.fecha_inicio = timezone.now()
        orden.idusuario = request.user
        orden.save()
        return Response({'estado': orden.estado})

    @action(detail=True, methods=['post'], url_path='completar')
    def completar(self, request, pk=None):
        orden = self.get_object()
        if orden.estado != 'en_proceso':
            return Response({'error': 'Solo órdenes en proceso pueden completarse'}, status=status.HTTP_400_BAD_REQUEST)
        orden.estado = 'completado'
        orden.fecha_completado = timezone.now()
        orden.save()

        # Liberar cualquier stock reservado restante
        detalles = DetallePicking.objects.filter(idorden=orden)
        for d in detalles:
            if d.idubicacion:
                try:
                    ubicacion = Ubicacion.objects.get(idubicacion=d.idubicacion_id)
                    if ubicacion.estado_ubicacion == 'reservada':
                        ubicacion.estado_ubicacion = 'disponible'
                        ubicacion.save()
                except Ubicacion.DoesNotExist:
                    pass

        return Response({'estado': orden.estado})

    @action(detail=True, methods=['post'], url_path='cancelar')
    def cancelar(self, request, pk=None):
        orden = self.get_object()
        if orden.estado == 'completado':
            return Response({'error': 'No se puede cancelar una orden completada'}, status=status.HTTP_400_BAD_REQUEST)
        orden.estado = 'cancelado'
        orden.save()

        # Liberar stock reservado
        detalles = DetallePicking.objects.filter(idorden=orden)
        for d in detalles:
            if d.idubicacion:
                try:
                    ubicacion = Ubicacion.objects.get(idubicacion=d.idubicacion_id)
                    if ubicacion.estado_ubicacion == 'reservada':
                        ubicacion.estado_ubicacion = 'disponible'
                        ubicacion.save()
                except Ubicacion.DoesNotExist:
                    pass

        return Response({'estado': orden.estado})

    @action(detail=True, methods=['get'], url_path='detalles')
    def detalles(self, request, pk=None):
        dets = DetallePicking.objects.filter(idorden_id=pk)
        return Response(DetallePickingSerializer(dets, many=True).data)

    @action(detail=True, methods=['post'], url_path='detalles')
    def create_detalle(self, request, pk=None):
        data = request.data.copy()
        data['idorden'] = pk

        # Auto-asignar ubicación y lote usando FEFO/FIFO si no se envían explícitamente
        if not data.get('idubicacion') and data.get('idproducto'):
            try:
                cantidad = float(data.get('cantidad_solicitada', 0))
                picking_result = PickingService.calcular(data['idproducto'], cantidad, 'fefo')
                if picking_result and len(picking_result) > 0:
                    first = picking_result[0]
                    data['idubicacion'] = str(first.get('idubicacion', ''))
                    data['idlote'] = first.get('idlote') or None
                    if not data.get('cantidad_solicitada'):
                        data['cantidad_solicitada'] = float(first.get('cantidad', cantidad))
            except Exception:
                pass  # Si falla FEFO/FIFO, se intenta crear con lo que haya en data

        serializer = DetallePickingSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        detalle = serializer.save()

        # Reservar la ubicación si se asignó
        if detalle.idubicacion:
            try:
                ubicacion = Ubicacion.objects.get(idubicacion=detalle.idubicacion_id)
                if ubicacion.estado_ubicacion == 'disponible':
                    ubicacion.estado_ubicacion = 'reservada'
                    ubicacion.save()
            except Ubicacion.DoesNotExist:
                pass

        return Response(DetallePickingSerializer(detalle).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['get'], url_path='ruta')
    def ruta(self, request, pk=None):
        # Verificar si existe grafo, si no: generarlo automáticamente
        orden = self.get_object()
        sucursal_id = str(orden.idalmacen.idsucursal_id)
        if not NodoRuta.objects.filter(idsucursal_id=sucursal_id, estado=True).exists():
            try:
                generar_grafo_rutas(sucursal_id)
            except Exception as e:
                return Response({'error': f'No se pudo generar el grafo: {str(e)}'}, status=status.HTTP_400_BAD_REQUEST)

        result = calcular_ruta_picking(pk)
        if 'error' in result:
            return Response(result, status=status.HTTP_400_BAD_REQUEST)
        return Response(result)

    @action(detail=True, methods=['get'], url_path='progreso')
    def progreso(self, request, pk=None):
        orden = self.get_object()
        detalles = DetallePicking.objects.filter(idorden=orden)
        total = detalles.count()
        completados = detalles.filter(estado='completado').count()
        incidencias = detalles.filter(estado='incidencia').count()
        pendientes = detalles.filter(estado__in=['pendiente', 'en_proceso']).count()
        return Response({
            'orden_id': str(orden.idordenpicking),
            'numero_orden': orden.numero_orden,
            'estado': orden.estado,
            'total_pasos': total,
            'completados': completados,
            'incidencias': incidencias,
            'pendientes': pendientes,
            'porcentaje': round(completados / total * 100, 1) if total > 0 else 0,
            'usuario_nombre': orden.idusuario.usuario if orden.idusuario else None,
            'fecha_inicio': orden.fecha_inicio.isoformat() if orden.fecha_inicio else None,
        })

    @action(detail=False, methods=['get'], url_path='mis-asignaciones')
    def mis_asignaciones(self, request):
        qs = OrdenPicking.objects.filter(
            idusuario=request.user,
            estado__in=['pendiente', 'en_proceso']
        ).select_related('idalmacen').order_by('-prioridad', '-fecha_creacion')
        serializer = OrdenPickingListSerializer(qs, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'], url_path='en-progreso')
    def en_progreso(self, request):
        qs = OrdenPicking.objects.filter(estado='en_proceso').select_related('idusuario', 'idalmacen')
        data = []
        for orden in qs:
            detalles = DetallePicking.objects.filter(idorden=orden)
            total = detalles.count()
            completados = detalles.filter(estado='completado').count()
            data.append({
                'idordenpicking': str(orden.idordenpicking),
                'numero_orden': orden.numero_orden,
                'almacen_nombre': orden.idalmacen.nombre,
                'usuario_nombre': orden.idusuario.usuario if orden.idusuario else None,
                'prioridad': orden.prioridad,
                'fecha_inicio': orden.fecha_inicio.isoformat() if orden.fecha_inicio else None,
                'total_pasos': total,
                'completados': completados,
                'porcentaje': round(completados / total * 100, 1) if total > 0 else 0,
            })
        return Response(data)


class DetallePickingViewSet(viewsets.ModelViewSet):
    queryset = DetallePicking.objects.select_related('idorden__idalmacen__idsucursal').all()
    serializer_class = DetallePickingSerializer

    def get_queryset(self):
        qs = DetallePicking.objects.select_related('idorden__idalmacen__idsucursal')
        idorden = self.request.query_params.get('idorden')
        if idorden:
            qs = qs.filter(idorden_id=idorden)
        return qs

    @action(detail=True, methods=['post'], url_path='pick')
    def pick(self, request, pk=None):
        detalle = self.get_object()
        cantidad = request.data.get('cantidad')
        if not cantidad:
            return Response({'error': 'cantidad requerida'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            cantidad = float(cantidad)
        except (ValueError, TypeError):
            return Response({'error': 'cantidad debe ser un número'}, status=status.HTTP_400_BAD_REQUEST)
        detalle.cantidad_pickeada += cantidad
        if detalle.cantidad_pickeada >= detalle.cantidad_solicitada:
            detalle.estado = 'completado'
        else:
            detalle.estado = 'en_proceso'
        detalle.save()
        return Response(DetallePickingSerializer(detalle).data)

    @action(detail=True, methods=['post'], url_path='confirmar')
    def confirmar(self, request, pk=None):
        detalle = self.get_object()
        cantidad = request.data.get('cantidad')
        if not cantidad:
            return Response({'error': 'cantidad requerida'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            cantidad = float(cantidad)
        except (ValueError, TypeError):
            return Response({'error': 'cantidad debe ser un número'}, status=status.HTTP_400_BAD_REQUEST)

        # Descontar inventario
        try:
            inventario = Inventario.objects.filter(
                idproducto=detalle.idproducto,
                idubicacion=detalle.idubicacion,
            )
            if detalle.idlote:
                inventario = inventario.filter(idlote=detalle.idlote)
            inv = inventario.order_by('-cantidad').first()
            if inv:
                if inv.cantidad >= cantidad:
                    inv.cantidad -= cantidad
                    inv.save()
                else:
                    return Response({'error': f'Inventario insuficiente. Disponible: {inv.cantidad}'}, status=status.HTTP_400_BAD_REQUEST)
            else:
                return Response({'error': 'No se encontró inventario en esta ubicación'}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': f'Error al descontar inventario: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        detalle.cantidad_pickeada += cantidad
        if detalle.cantidad_pickeada >= detalle.cantidad_solicitada:
            detalle.estado = 'completado'
        else:
            detalle.estado = 'en_proceso'
        detalle.save()

        # Calcular progreso
        orden = detalle.idorden
        total = DetallePicking.objects.filter(idorden=orden).count()
        completados = DetallePicking.objects.filter(idorden=orden, estado='completado').count()

        return Response({
            'detalle': DetallePickingSerializer(detalle).data,
            'progreso': {
                'completados': completados,
                'total': total,
                'porcentaje': round(completados / total * 100, 1) if total > 0 else 0,
            },
        })

    @action(detail=True, methods=['post'], url_path='incidencias')
    def reportar_incidencia(self, request, pk=None):
        data = request.data.copy()
        data['iddetalle'] = pk
        data['idusuario'] = request.user.idusuario
        serializer = IncidenciaSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        detalle = self.get_object()
        detalle.estado = 'incidencia'
        detalle.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['get'], url_path='incidencias')
    def ver_incidencias(self, request, pk=None):
        incidencias = Incidencia.objects.filter(iddetalle_id=pk)
        return Response(IncidenciaSerializer(incidencias, many=True).data)


class IncidenciaViewSet(viewsets.ModelViewSet):
    queryset = Incidencia.objects.select_related('iddetalle__idorden__idalmacen__idsucursal').all()
    serializer_class = IncidenciaSerializer

    def get_queryset(self):
        return Incidencia.objects.select_related('iddetalle__idorden__idalmacen__idsucursal').all()

    @action(detail=True, methods=['post'], url_path='resolver')
    def resolver(self, request, pk=None):
        inc = self.get_object()
        inc.resuelta = True
        inc.save()
        return Response({'resuelta': inc.resuelta})
