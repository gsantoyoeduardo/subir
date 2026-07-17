"""
Servicio de cálculo de ruta óptima para picking usando el grafo NodoRuta/AristaRuta.
"""

import math
import heapq
from collections import defaultdict
from typing import List, Dict, Optional, Tuple
from src.infrastructure.models.layout_model import NodoRuta, AristaRuta, Estante, Zona, Ubicacion
from src.infrastructure.models.picking_model import OrdenPicking, DetallePicking


def _build_graph(sucursal_id: str) -> Dict[str, List[Tuple[str, float]]]:
    """Construye grafo de adyacencia desde AristaRuta para una sucursal."""
    graph = defaultdict(list)
    nodos = set(NodoRuta.objects.filter(idsucursal_id=sucursal_id, estado=True).values_list('idnodo', flat=True))
    nodo_ids = {str(n) for n in nodos}
    aristas = AristaRuta.objects.filter(
        idnodo_origen__idsucursal_id=sucursal_id,
        estado=True
    ).select_related('idnodo_origen', 'idnodo_destino')
    for a in aristas:
        oid = str(a.idnodo_origen_id)
        did = str(a.idnodo_destino_id)
        if oid in nodo_ids and did in nodo_ids:
            graph[oid].append((did, float(a.peso)))
            graph[did].append((oid, float(a.peso)))
    return graph


def _dijkstra(graph: Dict[str, List[Tuple[str, float]]], start: str, end: str) -> Optional[Tuple[float, List[str]]]:
    """Calcula la ruta más corta entre dos nodos."""
    if start not in graph or end not in graph:
        return None
    distances = {start: 0.0}
    previous = {}
    pq = [(0.0, start)]
    while pq:
        d, u = heapq.heappop(pq)
        if u == end:
            break
        if d > distances.get(u, float('inf')):
            continue
        for v, w in graph.get(u, []):
            nd = d + w
            if nd < distances.get(v, float('inf')):
                distances[v] = nd
                previous[v] = u
                heapq.heappush(pq, (nd, v))
    if end not in previous:
        return None
    path = []
    cur = end
    while cur in previous:
        path.append(cur)
        cur = previous[cur]
    path.append(start)
    path.reverse()
    return distances[end], path


def _encontrar_nodo_cercano(ubicacion_id: str, nodos: List[NodoRuta]) -> Optional[NodoRuta]:
    """Encuentra el NodoRuta más cercano a una ubicación."""
    try:
        ubicacion = Ubicacion.objects.select_related('idnivel__idestante').get(idubicacion=ubicacion_id)
        ux, uy = ubicacion.x, ubicacion.y
        mejor, mejor_dist = None, float('inf')
        for n in nodos:
            d = math.sqrt((n.x - ux) ** 2 + (n.y - uy) ** 2)
            if d < mejor_dist:
                mejor_dist = d
                mejor = n
        return mejor
    except Ubicacion.DoesNotExist:
        return None


def calcular_ruta_picking(orden_id: str) -> Dict:
    """
    Calcula la ruta óptima de picking para una orden.
    
    Retorna:
    {
        'orden_id': str,
        'sucursal_id': str,
        'pasos': [...],
        'distancia_total': float,
        'nodo_inicio': {...}
    }
    """
    try:
        orden = OrdenPicking.objects.get(idordenpicking=orden_id)
    except OrdenPicking.DoesNotExist:
        return {'error': 'Orden no encontrada'}

    detalles = DetallePicking.objects.filter(
        idorden=orden,
        estado__in=['pendiente', 'en_proceso']
    ).select_related('idubicacion')

    if not detalles:
        return {'error': 'No hay detalles pendientes en esta orden'}

    sucursal_id = str(orden.idalmacen.idsucursal_id)
    nodos = list(NodoRuta.objects.filter(idsucursal_id=sucursal_id, estado=True))

    if not nodos:
        return {'error': 'No hay grafo de rutas generado para esta sucursal'}

    # Mapear cada detalle al nodo más cercano
    detalle_nodos = []
    for d in detalles:
        nodo = _encontrar_nodo_cercano(d.idubicacion_id, nodos)
        if nodo:
            detalle_nodos.append((d, nodo))

    if not detalle_nodos:
        return {'error': 'No se encontraron nodos cercanos para los detalles'}

    # Construir grafo
    graph = _build_graph(sucursal_id)

    # Ordenar con nearest-neighbor (empezando desde el primer nodo de acceso de estante)
    if not graph:
        return {'error': 'No hay aristas en el grafo de rutas'}

    node_order = []
    remaining = [n for _, n in detalle_nodos]
    current_nodo_id = remaining[0].idnodo
    remaining_ids = {n.idnodo for n in remaining}

    # Eliminar duplicados manteniendo orden
    seen = set()
    unique_remaining = []
    for d, n in detalle_nodos:
        if n.idnodo not in seen:
            seen.add(n.idnodo)
            unique_remaining.append((d, n))
    detalle_nodos = unique_remaining
    remaining = [n for _, n in detalle_nodos]
    remaining_ids = seen

    # Nearest neighbor
    visited_ids = set()
    ordered_details = []

    # Encontrar el nodo de inicio (primer nodo de la lista)
    if remaining:
        current_nodo = remaining[0]
        current_id = current_nodo.idnodo
        visited_ids.add(current_id)
        # Agregar todos los detalles que mapean a este nodo
        for d, n in detalle_nodos:
            if n.idnodo == current_id:
                ordered_details.append((d, n, 0.0))

        # Visitar los demás con nearest-neighbor
        while len(visited_ids) < len(remaining_ids):
            best_dist = float('inf')
            best_next = None
            best_target = None
            for n in remaining:
                if n.idnodo in visited_ids:
                    continue
                result = _dijkstra(graph, str(current_id), str(n.idnodo))
                if result and result[0] < best_dist:
                    best_dist, _ = result
                    best_next = n
            if best_next is None:
                break  # No hay más nodos alcanzables
            current_id = best_next.idnodo
            visited_ids.add(current_id)
            for d, n in detalle_nodos:
                if n.idnodo == current_id:
                    ordered_details.append((d, n, best_dist))

    # Construir respuesta
    pasos = []
    distancia_total = 0.0
    for i, (detalle, nodo, dist) in enumerate(ordered_details):
        distancia_total += dist if i > 0 else 0
        pasos.append({
            'orden': i + 1,
            'iddetalle': str(detalle.iddetallepicking),
            'producto_codigo': detalle.idproducto.codigo,
            'producto_nombre': detalle.idproducto.nombre,
            'cantidad_solicitada': float(detalle.cantidad_solicitada),
            'cantidad_pickeada': float(detalle.cantidad_pickeada),
            'ubicacion_codigo': detalle.idubicacion.codigo,
            'idubicacion': str(detalle.idubicacion_id),
            'idnodo': str(nodo.idnodo),
            'nodo_x': nodo.x,
            'nodo_y': nodo.y,
            'estado': detalle.estado,
            'lote_numero': detalle.idlote.numero_lote if detalle.idlote else None,
        })

    primer_nodo = ordered_details[0][1] if ordered_details else remaining[0]

    return {
        'orden_id': str(orden.idordenpicking),
        'numero_orden': orden.numero_orden,
        'sucursal_id': sucursal_id,
        'nodo_inicio': {
            'idnodo': str(primer_nodo.idnodo),
            'x': primer_nodo.x,
            'y': primer_nodo.y,
        },
        'pasos': pasos,
        'distancia_total': round(distancia_total, 2),
        'total_pasos': len(pasos),
        'estado_orden': orden.estado,
    }
