from django.db import transaction
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from src.infrastructure.models.picking_model import (
    OrdenPicking, DetallePicking, Incidencia,
    TipoVehiculo, Vehiculo, JornadaOperario,
)
from src.infrastructure.models.inventario_model import Inventario
from src.infrastructure.models.layout_model import Ubicacion, NodoRuta, Zona, Estante, Nivel
from src.infrastructure.serializers.picking_serializer import (
    OrdenPickingSerializer, OrdenPickingListSerializer,
    DetallePickingSerializer, IncidenciaSerializer,
    TipoVehiculoSerializer, VehiculoSerializer, JornadaOperarioSerializer,
)
from src.application.picking.picking_route_service import calcular_ruta_picking
from src.application.inventario.picking_service import PickingService
from apps.layout.services import generar_grafo_rutas


class TipoVehiculoViewSet(viewsets.ModelViewSet):
    queryset = TipoVehiculo.objects.filter(estado=True)
    serializer_class = TipoVehiculoSerializer


class VehiculoViewSet(viewsets.ModelViewSet):
    queryset = Vehiculo.objects.select_related('idtipovehiculo', 'idsucursal').filter(estado=True)
    serializer_class = VehiculoSerializer

    def get_queryset(self):
        qs = Vehiculo.objects.select_related('idtipovehiculo', 'idsucursal').filter(estado=True)
        idsucursal = self.request.query_params.get('idsucursal')
        if idsucursal:
            qs = qs.filter(idsucursal_id=idsucursal)
        estado_vehiculo = self.request.query_params.get('estado_vehiculo')
        if estado_vehiculo:
            qs = qs.filter(estado_vehiculo=estado_vehiculo)
        return qs.order_by('codigo')


class JornadaOperarioViewSet(viewsets.ModelViewSet):
    queryset = JornadaOperario.objects.select_related(
        'idusuario', 'idvehiculo__idtipovehiculo', 'idvehiculo__idsucursal'
    ).all()
    serializer_class = JornadaOperarioSerializer

    @action(detail=False, methods=['get'], url_path='mi-jornada')
    def mi_jornada(self, request):
        jornada = JornadaOperario.objects.select_related(
            'idvehiculo__idtipovehiculo', 'idvehiculo__idsucursal'
        ).filter(idusuario=request.user, estado_jornada='activa').first()
        if not jornada:
            return Response({'jornada_activa': False, 'jornada': None})
        return Response({
            'jornada_activa': True,
            'jornada': JornadaOperarioSerializer(jornada).data,
        })

    @action(detail=False, methods=['post'], url_path='activar')
    def activar(self, request):
        idvehiculo = request.data.get('idvehiculo')
        if not idvehiculo:
            return Response({'error': 'idvehiculo es requerido'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            vehiculo = Vehiculo.objects.get(idvehiculo=idvehiculo, estado=True)
        except Vehiculo.DoesNotExist:
            return Response({'error': 'Vehículo no encontrado'}, status=status.HTTP_404_NOT_FOUND)

        if vehiculo.estado_vehiculo != 'disponible':
            return Response({'error': 'El vehículo no está disponible'}, status=status.HTTP_400_BAD_REQUEST)

        jornada_existente = JornadaOperario.objects.filter(
            idusuario=request.user, estado_jornada='activa'
        ).first()
        if jornada_existente:
            return Response({'error': 'Ya tienes una jornada activa'}, status=status.HTTP_400_BAD_REQUEST)

        jornada = JornadaOperario.objects.create(
            idusuario=request.user,
            idvehiculo=vehiculo,
            estado_jornada='activa',
        )
        vehiculo.estado_vehiculo = 'en_uso'
        vehiculo.save()

        return Response(JornadaOperarioSerializer(jornada).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='finalizar')
    def finalizar(self, request, pk=None):
        try:
            jornada = JornadaOperario.objects.get(idjornada=pk, idusuario=request.user)
        except JornadaOperario.DoesNotExist:
            return Response({'error': 'Jornada no encontrada'}, status=status.HTTP_404_NOT_FOUND)

        if jornada.estado_jornada == 'finalizada':
            return Response({'error': 'La jornada ya está finalizada'}, status=status.HTTP_400_BAD_REQUEST)

        jornada.estado_jornada = 'finalizada'
        jornada.fecha_fin = timezone.now()
        jornada.save()

        vehiculo = jornada.idvehiculo
        vehiculo.estado_vehiculo = 'disponible'
        vehiculo.save()

        return Response(JornadaOperarioSerializer(jornada).data)

    @action(detail=False, methods=['get'], url_path='operadores-activos')
    def operadores_activos(self, request):
        jornadas = JornadaOperario.objects.select_related(
            'idusuario', 'idvehiculo__idtipovehiculo', 'idvehiculo__idsucursal'
        ).filter(estado_jornada='activa')
        idsucursal = request.query_params.get('idsucursal')
        if idsucursal:
            jornadas = jornadas.filter(idvehiculo__idsucursal_id=idsucursal)
        data = []
        for j in jornadas:
            ordenes_activas = OrdenPicking.objects.filter(
                idusuario=j.idusuario, estado__in=['asignado', 'en_proceso']
            ).count()
            data.append({
                'idjornada': str(j.idjornada),
                'idusuario': str(j.idusuario_id),
                'usuario_nombre': f"{j.idusuario.nombres} {j.idusuario.apellidos}",
                'usuario_correo': j.idusuario.correo,
                'vehiculo_codigo': j.idvehiculo.codigo,
                'vehiculo_tipo': j.idvehiculo.idtipovehiculo.nombre,
                'sucursal_nombre': j.idvehiculo.idsucursal.nombre,
                'fecha_inicio': j.fecha_inicio.isoformat(),
                'ordenes_activas': ordenes_activas,
            })
        return Response(data)


class OrdenPickingViewSet(viewsets.ModelViewSet):
    queryset = OrdenPicking.objects.select_related('idalmacen__idsucursal').all()
    serializer_class = OrdenPickingSerializer

    def get_serializer_class(self):
        if self.action == 'list':
            return OrdenPickingListSerializer
        return OrdenPickingSerializer

    def get_queryset(self):
        qs = OrdenPicking.objects.select_related('idalmacen__idsucursal', 'idusuario', 'idvehiculo')
        idalmacen = self.request.query_params.get('idalmacen')
        if idalmacen:
            qs = qs.filter(idalmacen_id=idalmacen)
        estado = self.request.query_params.get('estado')
        if estado:
            qs = qs.filter(estado=estado)
        return qs.order_by('-prioridad', '-fecha_creacion')

    @action(detail=True, methods=['post'], url_path='asignar')
    def asignar(self, request, pk=None):
        orden = self.get_object()
        if orden.estado != 'pendiente':
            return Response({'error': 'Solo órdenes pendientes pueden asignarse'}, status=status.HTTP_400_BAD_REQUEST)

        idusuario = request.data.get('idusuario')
        if not idusuario:
            return Response({'error': 'idusuario es requerido'}, status=status.HTTP_400_BAD_REQUEST)

        jornada = JornadaOperario.objects.filter(idusuario_id=idusuario, estado_jornada='activa').first()
        if not jornada:
            return Response({'error': 'El operador no tiene una jornada activa'}, status=status.HTTP_400_BAD_REQUEST)

        from src.infrastructure.models.seguridad_model import Usuario
        try:
            usuario = Usuario.objects.get(idusuario=idusuario)
        except Usuario.DoesNotExist:
            return Response({'error': 'Operador no encontrado'}, status=status.HTTP_404_NOT_FOUND)

        orden.estado = 'asignado'
        orden.idusuario = usuario
        orden.idvehiculo = jornada.idvehiculo
        orden.idjornada = jornada
        orden.fecha_asignacion = timezone.now()
        orden.save()
        return Response(OrdenPickingListSerializer(orden).data)

    @action(detail=True, methods=['post'], url_path='iniciar')
    def iniciar(self, request, pk=None):
        orden = self.get_object()
        if orden.estado not in ('pendiente', 'asignado'):
            return Response({'error': 'Solo órdenes pendientes o asignadas pueden iniciarse'}, status=status.HTTP_400_BAD_REQUEST)

        jornada = JornadaOperario.objects.filter(idusuario=request.user, estado_jornada='activa').first()
        if not jornada:
            return Response({'error': 'Debes activar tu jornada antes de iniciar una orden'}, status=status.HTTP_400_BAD_REQUEST)

        orden.estado = 'en_proceso'
        orden.fecha_inicio = timezone.now()
        orden.idusuario = request.user
        orden.idvehiculo = jornada.idvehiculo
        orden.idjornada = jornada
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

        # Obtener la orden para usar su estrategia
        try:
            orden = OrdenPicking.objects.get(idordenpicking=pk)
            estrategia = orden.estrategia or 'fefo'
        except OrdenPicking.DoesNotExist:
            estrategia = 'fefo'

        # Si no se especifica ubicación, calcular automáticamente según estrategia
        if not data.get('idubicacion') and data.get('idproducto'):
            try:
                cantidad = float(data.get('cantidad_solicitada', 0))
                picking_result = PickingService.calcular(data['idproducto'], cantidad, estrategia)
                if picking_result and 'picking' in picking_result and len(picking_result['picking']) > 0:
                    # Crear un detalle por cada ubicación calculada
                    detalles_creados = []
                    for item in picking_result['picking']:
                        detalle_data = {
                            'idorden': pk,
                            'idproducto': data['idproducto'],
                            'idubicacion': item['ubicacion'],
                            'idlote': item.get('lote'),
                            'cantidad_solicitada': item['cantidad_pickear'],
                        }
                        serializer = DetallePickingSerializer(data=detalle_data)
                        serializer.is_valid(raise_exception=True)
                        detalle = serializer.save()
                        
                        # Reservar la ubicación
                        if detalle.idubicacion:
                            try:
                                ubicacion = Ubicacion.objects.get(idubicacion=detalle.idubicacion_id)
                                if ubicacion.estado_ubicacion == 'disponible':
                                    ubicacion.estado_ubicacion = 'reservada'
                                    ubicacion.save()
                            except Ubicacion.DoesNotExist:
                                pass
                        
                        detalles_creados.append(detalle)
                    
                    if detalles_creados:
                        return Response(
                            DetallePickingSerializer(detalles_creados, many=True).data,
                            status=status.HTTP_201_CREATED
                        )
            except Exception as e:
                pass

        # Fallback: crear un solo detalle con los datos proporcionados
        serializer = DetallePickingSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        detalle = serializer.save()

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

    @action(detail=True, methods=['get'], url_path='ruta-zonificada')
    def ruta_zonificada(self, request, pk=None):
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

        zonas_orden = []
        zona_map = {}
        for paso in result.get('pasos', []):
            ubicacion_id = paso.get('idubicacion')
            if ubicacion_id:
                try:
                    ubicacion = Ubicacion.objects.select_related(
                        'idnivel__idestante__idzona'
                    ).get(idubicacion=ubicacion_id)
                    estante = ubicacion.idnivel.idestante
                    zona = estante.idzona
                    zona_id = str(zona.idzona)
                    if zona_id not in zona_map:
                        zona_map[zona_id] = {
                            'idzona': zona_id,
                            'nombre': zona.nombre,
                            'codigo': zona.codigo,
                            'tipo': zona.tipo,
                            'color': zona.color,
                            'estantes': {},
                            'pasos': [],
                        }
                    estante_key = str(estante.idestante)
                    if estante_key not in zona_map[zona_id]['estantes']:
                        zona_map[zona_id]['estantes'][estante_key] = {
                            'idestante': estante_key,
                            'nombre': estante.nombre,
                            'codigo': estante.codigo,
                            'niveles': set(),
                        }
                    zona_map[zona_id]['estantes'][estante_key]['niveles'].add(ubicacion.idnivel.numero)
                    paso_con_zona = {**paso, 'zona_nombre': zona.nombre, 'zona_codigo': zona.codigo, 'estante_nombre': estante.nombre, 'nivel_numero': ubicacion.idnivel.numero}
                    zona_map[zona_id]['pasos'].append(paso_con_zona)
                except Ubicacion.DoesNotExist:
                    paso_con_zona = {**paso, 'zona_nombre': 'Desconocida', 'zona_codigo': '?', 'estante_nombre': '?', 'nivel_numero': '?'}
                    if 'unknown' not in zona_map:
                        zona_map['unknown'] = {'idzona': 'unknown', 'nombre': 'Sin Zona', 'codigo': '?', 'tipo': '?', 'color': '#999', 'estantes': {}, 'pasos': []}
                    zona_map['unknown']['pasos'].append(paso_con_zona)

        for zona_id in zona_map:
            for estante_key in zona_map[zona_id]['estantes']:
                zona_map[zona_id]['estantes'][estante_key]['niveles'] = sorted(zona_map[zona_id]['estantes'][estante_key]['niveles'])
            zonas_orden.append(zona_map[zona_id])

        result['zonas'] = zonas_orden
        result['total_zonas'] = len(zonas_orden)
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
            estado__in=['asignado', 'en_proceso']
        ).select_related('idalmacen', 'idvehiculo__idtipovehiculo').order_by('-prioridad', '-fecha_creacion')
        serializer = OrdenPickingListSerializer(qs, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'], url_path='disponibles')
    def disponibles(self, request):
        qs = OrdenPicking.objects.filter(
            estado='pendiente'
        ).select_related('idalmacen').order_by('-prioridad', '-fecha_creacion')
        idalmacen = request.query_params.get('idalmacen')
        if idalmacen:
            qs = qs.filter(idalmacen_id=idalmacen)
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

    @action(detail=True, methods=['get'], url_path='validar-capacidad')
    def validar_capacidad(self, request, pk=None):
        orden = self.get_object()
        idvehiculo = request.query_params.get('idvehiculo')
        if not idvehiculo:
            if orden.idvehiculo:
                vehiculo = orden.idvehiculo
            else:
                return Response({'error': 'No hay vehículo asignado'}, status=status.HTTP_400_BAD_REQUEST)
        else:
            try:
                vehiculo = Vehiculo.objects.select_related('idtipovehiculo').get(idvehiculo=idvehiculo)
            except Vehiculo.DoesNotExist:
                return Response({'error': 'Vehículo no encontrado'}, status=status.HTTP_404_NOT_FOUND)

        tipo = vehiculo.idtipovehiculo
        detalles = DetallePicking.objects.filter(
            idorden=orden, estado__in=['pendiente', 'en_proceso', 'asignado']
        ).select_related('idproducto')

        peso_total_kg = 0
        volumen_total_cm3 = 0
        for d in detalles:
            producto = d.idproducto
            peso_unit = float(producto.peso or 0)
            peso_total_kg += peso_unit * float(d.cantidad_solicitada)
            from src.infrastructure.models.inventario_model import PresentacionProducto
            presentacion = PresentacionProducto.objects.filter(idproducto=producto).first()
            if presentacion:
                vol_unit = float(presentacion.ancho_cm) * float(presentacion.alto_cm) * float(presentacion.profundo_cm)
            else:
                vol_unit = float(producto.volumen or 0) * 1000
            volumen_total_cm3 += vol_unit * float(d.cantidad_solicitada)

        volumen_total_m3 = volumen_total_cm3 / 1000000
        capacidad_peso = float(tipo.capacidad_peso_kg)
        capacidad_volumen = float(tipo.capacidad_volumen_m3)

        peso_ok = peso_total_kg <= capacidad_peso
        volumen_ok = volumen_total_m3 <= capacidad_volumen

        return Response({
            'vehiculo_codigo': vehiculo.codigo,
            'vehiculo_tipo': tipo.nombre,
            'capacidad_peso_kg': capacidad_peso,
            'capacidad_volumen_m3': capacidad_volumen,
            'peso_total_kg': round(peso_total_kg, 2),
            'volumen_total_m3': round(volumen_total_m3, 6),
            'peso_ok': peso_ok,
            'volumen_ok': volumen_ok,
            'compatible': peso_ok and volumen_ok,
            'porcentaje_peso': round(peso_total_kg / capacidad_peso * 100, 1) if capacidad_peso > 0 else 0,
            'porcentaje_volumen': round(volumen_total_m3 / capacidad_volumen * 100, 1) if capacidad_volumen > 0 else 0,
        })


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
