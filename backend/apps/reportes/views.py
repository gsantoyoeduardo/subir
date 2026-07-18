"""
Vistas del módulo Reportes.

Proporciona endpoints para obtener datos agregados y filtrados
para la generación de reportes del sistema.
"""
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.picking.models import OrdenPicking, DetallePicking, Incidencia
from apps.inventario.models import Producto, Inventario
from apps.transferencia.models import Transferencia
from apps.seguridad.models import Usuario, SesionUsuario


class ReporteOrdenesView(APIView):
    """
    Reporte de órdenes de picking.

    Filtros:
      - fecha_desde: Fecha inicio (YYYY-MM-DD)
      - fecha_hasta: Fecha fin (YYYY-MM-DD)
      - estado: pendiente, en_proceso, completado, cancelado
      - idalmacen: UUID del almacén
      - idusuario: UUID del operador

    Retorna datos agrupados por estado con totales.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        fecha_desde = request.query_params.get('fecha_desde')
        fecha_hasta = request.query_params.get('fecha_hasta')
        estado = request.query_params.get('estado')
        idalmacen = request.query_params.get('idalmacen')
        idusuario = request.query_params.get('idusuario')

        qs = OrdenPicking.objects.select_related('idalmacen', 'idusuario').all()

        if fecha_desde:
            qs = qs.filter(fecha_creacion__date__gte=fecha_desde)
        if fecha_hasta:
            qs = qs.filter(fecha_creacion__date__lte=fecha_hasta)
        if estado:
            qs = qs.filter(estado=estado)
        if idalmacen:
            qs = qs.filter(idalmacen_id=idalmacen)
        if idusuario:
            qs = qs.filter(idusuario_id=idusuario)

        # Filtrar por empresa si no es admin_sistema
        user = request.user
        if user.tipo_usuario == 'admin_empresa' and hasattr(user, 'idsucursal') and user.idsucursal:
            qs = qs.filter(idalmacen__idsucursal=user.idsucursal)
        elif user.tipo_usuario == 'operador' and user.idsucursal:
            qs = qs.filter(Q(idusuario=user) | Q(idalmacen__idsucursal=user.idsucursal))

        # Totales por estado
        totales = qs.values('estado').annotate(total=Count('idordenpicking'))

        # Detalle de órdenes
        ordenes = []
        for orden in qs.order_by('-fecha_creacion')[:500]:
            detalles = DetallePicking.objects.filter(idorden=orden)
            total_solicitado = sum(d.cantidad_solicitada for d in detalles)
            total_pickeado = sum(d.cantidad_pickeada for d in detalles)
            incidencias_count = Incidencia.objects.filter(iddetalle__in=detalles).count()

            ordenes.append({
                'id': str(orden.idordenpicking),
                'numero_orden': orden.numero_orden,
                'estado': orden.estado,
                'prioridad': orden.prioridad,
                'almacen': orden.idalmacen.nombre if orden.idalmacen else '',
                'operador': f"{orden.idusuario.nombres} {orden.idusuario.apellidos}" if orden.idusuario else 'Sin asignar',
                'fecha_creacion': orden.fecha_creacion.isoformat(),
                'fecha_inicio': orden.fecha_inicio.isoformat() if orden.fecha_inicio else None,
                'fecha_completado': orden.fecha_completado.isoformat() if orden.fecha_completado else None,
                'total_productos': detalles.count(),
                'total_solicitado': float(total_solicitado),
                'total_pickeado': float(total_pickeado),
                'incidencias': incidencias_count,
            })

        return Response({
            'totales': {t['estado']: t['total'] for t in totales},
            'total_general': qs.count(),
            'ordenes': ordenes,
        })


class ReporteIncidenciasView(APIView):
    """
    Reporte de incidencias de picking.

    Filtros:
      - fecha_desde, fecha_hasta
      - tipo: faltante, danado, caducado, ubicacion_vacia, otro
      - resuelta: true/false
      - idalmacen

    Retorna incidencias agrupadas por tipo con totales.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        fecha_desde = request.query_params.get('fecha_desde')
        fecha_hasta = request.query_params.get('fecha_hasta')
        tipo = request.query_params.get('tipo')
        resuelta = request.query_params.get('resuelta')
        idalmacen = request.query_params.get('idalmacen')

        qs = Incidencia.objects.select_related(
            'iddetalle__idorden__idalmacen',
            'iddetalle__idproducto',
            'idusuario'
        ).all()

        if fecha_desde:
            qs = qs.filter(fecha_reporte__date__gte=fecha_desde)
        if fecha_hasta:
            qs = qs.filter(fecha_reporte__date__lte=fecha_hasta)
        if tipo:
            qs = qs.filter(tipo=tipo)
        if resuelta is not None:
            qs = qs.filter(resuelta=resuelta == 'true')
        if idalmacen:
            qs = qs.filter(iddetalle__idorden__idalmacen_id=idalmacen)

        user = request.user
        if user.tipo_usuario == 'admin_empresa' and hasattr(user, 'idsucursal') and user.idsucursal:
            qs = qs.filter(iddetalle__idorden__idalmacen__idsucursal=user.idsucursal)
        elif user.tipo_usuario == 'operador' and user.idsucursal:
            qs = qs.filter(Q(idusuario=user) | Q(iddetalle__idorden__idalmacen__idsucursal=user.idsucursal))

        totales = qs.values('tipo').annotate(total=Count('idincidencia'))

        incidencias = []
        for inc in qs.order_by('-fecha_reporte')[:500]:
            incidencias.append({
                'id': str(inc.idincidencia),
                'tipo': inc.tipo,
                'tipo_display': dict(Incidencia.TIPO_CHOICES).get(inc.tipo, inc.tipo),
                'descripcion': inc.descripcion,
                'cantidad': float(inc.cantidad_reportada),
                'resuelta': inc.resuelta,
                'fecha_reporte': inc.fecha_reporte.isoformat(),
                'producto': inc.iddetalle.idproducto.nombre if inc.iddetalle.idproducto else '',
                'producto_codigo': inc.iddetalle.idproducto.codigo if inc.iddetalle.idproducto else '',
                'orden_numero': inc.iddetalle.idorden.numero_orden if inc.iddetalle.idorden else '',
                'reportado_por': f"{inc.idusuario.nombres} {inc.idusuario.apellidos}" if inc.idusuario else '',
            })

        return Response({
            'totales': {t['tipo']: t['total'] for t in totales},
            'total_general': qs.count(),
            'resueltas': qs.filter(resuelta=True).count(),
            'pendientes': qs.filter(resuelta=False).count(),
            'incidencias': incidencias,
        })


class ReporteProductividadView(APIView):
    """
    Reporte de productividad por operador.

    Filtros:
      - fecha_desde, fecha_hasta
      - idalmacen

    Retorna métricas por operador: órdenes completadas, tiempo promedio, etc.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        fecha_desde = request.query_params.get('fecha_desde')
        fecha_hasta = request.query_params.get('fecha_hasta')
        idalmacen = request.query_params.get('idalmacen')

        qs = OrdenPicking.objects.filter(
            estado='completado',
            idusuario__isnull=False,
            fecha_completado__isnull=False,
            fecha_inicio__isnull=False
        ).select_related('idusuario', 'idalmacen')

        if fecha_desde:
            qs = qs.filter(fecha_creacion__date__gte=fecha_desde)
        if fecha_hasta:
            qs = qs.filter(fecha_creacion__date__lte=fecha_hasta)
        if idalmacen:
            qs = qs.filter(idalmacen_id=idalmacen)

        user = request.user
        if user.tipo_usuario == 'operador':
            qs = qs.filter(idusuario=user)

        # Agrupar por usuario
        operadores_data = {}
        for orden in qs:
            uid = str(orden.idusuario.idusuario)
            if uid not in operadores_data:
                operadores_data[uid] = {
                    'id': uid,
                    'nombre': f"{orden.idusuario.nombres} {orden.idusuario.apellidos}",
                    'usuario': orden.idusuario.usuario,
                    'ordenes_completadas': 0,
                    'tiempo_total_segundos': 0,
                    'productos_pickeados': 0,
                    'incidencias_reportadas': 0,
                }

            tiempo = (orden.fecha_completado - orden.fecha_inicio).total_seconds()
            detalles = DetallePicking.objects.filter(idorden=orden)
            pickeado = sum(d.cantidad_pickeada for d in detalles)
            incidencias = Incidencia.objects.filter(iddetalle__in=detalles).count()

            operadores_data[uid]['ordenes_completadas'] += 1
            operadores_data[uid]['tiempo_total_segundos'] += tiempo
            operadores_data[uid]['productos_pickeados'] += float(pickeado)
            operadores_data[uid]['incidencias_reportadas'] += incidencias

        # Calcular promedios
        operadores = []
        for op in operadores_data.values():
            completadas = op['ordenes_completadas']
            op['tiempo_promedio_segundos'] = round(op['tiempo_total_segundos'] / completadas, 1) if completadas else 0
            op['tiempo_promedio_minutos'] = round(op['tiempo_promedio_segundos'] / 60, 1)
            op['productos_pickeados'] = round(op['productos_pickeados'], 2)
            operadores.append(op)

        operadores.sort(key=lambda x: x['ordenes_completadas'], reverse=True)

        return Response({
            'total_operadores': len(operadores),
            'operadores': operadores,
        })


class ReporteInventarioView(APIView):
    """
    Reporte de inventario y stock.

    Filtros:
      - idalmacen
      - bajo_stock: true (productos con stock < stock_minimo)

    Retorna productos con su stock actual, mínimo y máximo.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        idalmacen = request.query_params.get('idalmacen')
        bajo_stock = request.query_params.get('bajo_stock')

        productos = Producto.objects.filter(estado=True)

        inventario_data = []
        for producto in productos[:500]:
            stock_items = Inventario.objects.filter(
                idproducto=producto,
                estado=True
            )

            if idalmacen:
                stock_items = stock_items.filter(idubicacion__idnivel__idestante__idzona__idalmacen=idalmacen)

            stock_total = sum(item.cantidad for item in stock_items)

            if bajo_stock == 'true' and stock_total >= producto.stock_minimo:
                continue

            inventario_data.append({
                'id': str(producto.idproducto),
                'codigo': producto.codigo,
                'nombre': producto.nombre,
                'unidad_medida': producto.unidad_medida,
                'stock_actual': float(stock_total),
                'stock_minimo': float(producto.stock_minimo),
                'stock_maximo': float(producto.stock_maximo),
                'bajo_stock': stock_total < producto.stock_minimo,
                'ubicaciones': stock_items.count(),
            })

        inventario_data.sort(key=lambda x: x['bajo_stock'], reverse=True)

        return Response({
            'total_productos': len(inventario_data),
            'productos_bajo_stock': len([p for p in inventario_data if p['bajo_stock']]),
            'productos': inventario_data,
        })


class ReporteTransferenciasView(APIView):
    """
    Reporte de transferencias entre almacenes.

    Filtros:
      - fecha_desde, fecha_hasta
      - estado: pendiente, en_transito, completado, rechazado
      - idalmacen_origen, idalmacen_destino
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        fecha_desde = request.query_params.get('fecha_desde')
        fecha_hasta = request.query_params.get('fecha_hasta')
        estado = request.query_params.get('estado')
        idalmacen_origen = request.query_params.get('idalmacen_origen')
        idalmacen_destino = request.query_params.get('idalmacen_destino')

        qs = Transferencia.objects.select_related(
            'idalmacen_origen', 'idalmacen_destino', 'idusuario'
        ).all()

        if fecha_desde:
            qs = qs.filter(fecha_creacion__date__gte=fecha_desde)
        if fecha_hasta:
            qs = qs.filter(fecha_creacion__date__lte=fecha_hasta)
        if estado:
            qs = qs.filter(estado=estado)
        if idalmacen_origen:
            qs = qs.filter(idalmacen_origen_id=idalmacen_origen)
        if idalmacen_destino:
            qs = qs.filter(idalmacen_destino_id=idalmacen_destino)

        totales = qs.values('estado').annotate(total=Count('idtransferencia'))

        transferencias = []
        for t in qs.order_by('-fecha_creacion')[:500]:
            from apps.transferencia.models import DetalleTransferencia
            detalles = DetalleTransferencia.objects.filter(idtransferencia=t)
            total_items = detalles.count()
            total_unidades = sum(d.cantidad for d in detalles)

            transferencias.append({
                'id': str(t.idtransferencia),
                'numero': t.numero_transferencia,
                'estado': t.estado,
                'estado_display': dict(Transferencia.ESTADO_CHOICES).get(t.estado, t.estado),
                'almacen_origen': t.idalmacen_origen.nombre if t.idalmacen_origen else '',
                'almacen_destino': t.idalmacen_destino.nombre if t.idalmacen_destino else '',
                'usuario': f"{t.idusuario.nombres} {t.idusuario.apellidos}" if t.idusuario else '',
                'fecha_creacion': t.fecha_creacion.isoformat(),
                'fecha_envio': t.fecha_envio.isoformat() if t.fecha_envio else None,
                'fecha_recepcion': t.fecha_recepcion.isoformat() if t.fecha_recepcion else None,
                'total_items': total_items,
                'total_unidades': float(total_unidades),
                'notas': t.notas or '',
            })

        return Response({
            'totales': {t['estado']: t['total'] for t in totales},
            'total_general': qs.count(),
            'transferencias': transferencias,
        })


class ReporteActividadUsuariosView(APIView):
    """
    Reporte de actividad de usuarios (sesiones, logins).

    Filtros:
      - fecha_desde, fecha_hasta
      - idusuario
      - tipo_usuario
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        fecha_desde = request.query_params.get('fecha_desde')
        fecha_hasta = request.query_params.get('fecha_hasta')
        idusuario = request.query_params.get('idusuario')
        tipo_usuario = request.query_params.get('tipo_usuario')

        qs = Usuario.objects.filter(is_active=True)

        if idusuario:
            qs = qs.filter(idusuario=idusuario)
        if tipo_usuario:
            qs = qs.filter(tipo_usuario=tipo_usuario)

        user = request.user
        if user.tipo_usuario == 'operador':
            qs = qs.filter(idusuario=user.idusuario)

        usuarios_data = []
        for u in qs[:200]:
            sesiones = SesionUsuario.objects.filter(idusuario=u)
            if fecha_desde:
                sesiones = sesiones.filter(fechainicio__date__gte=fecha_desde)
            if fecha_hasta:
                sesiones = sesiones.filter(fechainicio__date__lte=fecha_hasta)

            ordenes_completadas = OrdenPicking.objects.filter(
                idusuario=u, estado='completado'
            ).count()

            ordenes_pendientes = OrdenPicking.objects.filter(
                idusuario=u, estado__in=['pendiente', 'en_proceso']
            ).count()

            usuarios_data.append({
                'id': str(u.idusuario),
                'nombre': f"{u.nombres} {u.apellidos}",
                'usuario': u.usuario,
                'tipo_usuario': u.tipo_usuario,
                'correo': u.correo,
                'fechacreacion': u.fechacreacion.isoformat(),
                'ultimologin': u.ultimologin.isoformat() if u.ultimologin else None,
                'total_sesiones': sesiones.count(),
                'sesiones_activas': sesiones.filter(activa=True).count(),
                'ordenes_completadas': ordenes_completadas,
                'ordenes_pendientes': ordenes_pendientes,
            })

        return Response({
            'total_usuarios': len(usuarios_data),
            'usuarios': usuarios_data,
        })
