"""
Servicio de generación automática del grafo de rutas para picking.

Genera nodos de acceso en la cara frontal de cada estante
y aristas entre nodos visibles (sin obstáculo de por medio).
"""

import math
from typing import List, Tuple

from src.infrastructure.models.layout_model import Estante, NodoRuta, AristaRuta, Zona
from src.infrastructure.models.empresa_model import Sucursal


Point = Tuple[int, int]


def _bbox(points: List[Point]) -> Tuple[int, int, int, int]:
    min_x = min_y = float('inf')
    max_x = max_y = float('-inf')
    for x, y in points:
        if x < min_x: min_x = x
        if y < min_y: min_y = y
        if x > max_x: max_x = x
        if y > max_y: max_y = y
    return int(min_x), int(min_y), int(max_x), int(max_y)


def _ccw(a: Point, b: Point, c: Point) -> int:
    return (b[1] - a[1]) * (c[0] - b[0]) - (b[0] - a[0]) * (c[1] - b[1])


def _on_segment(a: Point, b: Point, c: Point) -> bool:
    return min(a[0], b[0]) <= c[0] <= max(a[0], b[0]) and min(a[1], b[1]) <= c[1] <= max(a[1], b[1])


def _segments_intersect(a: Point, b: Point, c: Point, d: Point) -> bool:
    """Verifica si los segmentos AB y CD se intersecan (excluyendo extremos compartidos)."""
    s1 = _ccw(a, b, c)
    s2 = _ccw(a, b, d)
    s3 = _ccw(c, d, a)
    s4 = _ccw(c, d, b)
    if s1 == 0 and _on_segment(a, b, c): return True
    if s2 == 0 and _on_segment(a, b, d): return True
    if s3 == 0 and _on_segment(c, d, a): return True
    if s4 == 0 and _on_segment(c, d, b): return True
    return (s1 > 0) != (s2 > 0) and (s3 > 0) != (s4 > 0)


def _line_intersects_polygon(
    a: Point, b: Point, polygon: List[Point], exclude_edges: int = 0
) -> bool:
    """Verifica si la línea AB intersecta algún borde del polígono."""
    n = len(polygon)
    for i in range(n - 1):
        if i < exclude_edges:
            continue
        c = polygon[i]
        d = polygon[i + 1]
        if _segments_intersect(a, b, c, d):
            return True
    return False


def _get_estante_polygon(estante: Estante) -> List[Point]:
    """Obtiene los puntos del perímetro del estante como lista de tuplas (x, y)."""
    if estante.perimetro and estante.perimetro.get('puntos'):
        pts = estante.perimetro['puntos']
        if len(pts) >= 2:
            return [(int(p[0]), int(p[1])) for p in pts]
    return []


def generar_grafo_rutas(idsucursal: str) -> dict:
    """
    Genera nodos de acceso y aristas para todos los estantes de una sucursal.
    
    Retorna un dict con:
    - nodos_creados: número de NodoRuta creados
    - aristas_creadas: número de AristaRuta creadas
    """
    sucursal = Sucursal.objects.get(pk=idsucursal)

    # 1. Eliminar nodos auto-generados y sus aristas
    nodos_auto = NodoRuta.objects.filter(idsucursal=sucursal, tipo='acceso_estante')
    AristaRuta.objects.filter(idnodo_origen__in=nodos_auto).delete()
    AristaRuta.objects.filter(idnodo_destino__in=nodos_auto).delete()
    nodos_auto.delete()

    # 2. Obtener zonas hijas de la sucursal y sus estantes
    zonas_suc = Zona.objects.filter(idsucursal=sucursal)
    zonas_hijas = Zona.objects.filter(idpadre__in=zonas_suc) | zonas_suc

    estantes = Estante.objects.filter(idzona__in=zonas_hijas).select_related('idzona')

    all_estante_polygons: List[Tuple[Estante, List[Point]]] = []
    for e in estantes:
        poly = _get_estante_polygon(e)
        if len(poly) >= 4:
            all_estante_polygons.append((e, poly))

    # 3. Generar nodos de acceso (1 por columna en la cara frontal)
    nodos_creados = 0
    nodos_ids = []
    for estante, poly in all_estante_polygons:
        # La cara frontal es la primera arista del perímetro
        p0 = poly[0]
        p1 = poly[1]

        # Obtener el número de columnas del estante
        num_espacios = max(1, _get_espacios_estante(estante))

        for col in range(num_espacios + 1):
            # Posición a lo largo de la arista frontal
            t = col / max(num_espacios, 1)
            x = int(p0[0] + (p1[0] - p0[0]) * t)
            y = int(p0[1] + (p1[1] - p0[1]) * t)

            # Desplazar ligeramente hacia afuera del estante
            if col == 0 and num_espacios > 0:
                # Esquina inicial: proyectar perpendicular hacia afuera
                dx = p1[0] - p0[0]
                dy = p1[1] - p0[1]
                length = math.sqrt(dx*dx + dy*dy) or 1
                # Perpendicular hacia afuera (giro -90°)
                x += int(-dy / length * 5)
                y += int(dx / length * 5)

            nodo = NodoRuta.objects.create(
                idsucursal=sucursal,
                idestante=estante,
                x=x,
                y=y,
                tipo='acceso_estante',
            )
            nodos_ids.append(nodo.idnodo)
            nodos_creados += 1

    # 4. Generar aristas entre nodos visibles
    aristas_creadas = 0
    nodos = list(NodoRuta.objects.filter(idnodo__in=nodos_ids))

    for i in range(len(nodos)):
        for j in range(i + 1, len(nodos)):
            na = nodos[i]
            nb = nodos[j]
            a = (na.x, na.y)
            b = (nb.x, nb.y)

            # Verificar visibilidad: la línea no debe cruzar ningún estante
            visible = True
            for estante, poly in all_estante_polygons:
                # Permitir que la línea toque el estante origen o destino
                exclude = 0
                if na.idestante and na.idestante_id == estante.idestante:
                    exclude = len(poly)  # Permitir tocar todo el estante origen
                elif nb.idestante and nb.idestante_id == estante.idestante:
                    exclude = len(poly)  # Permitir tocar todo el estante destino

                if _line_intersects_polygon(a, b, poly, exclude):
                    visible = False
                    break

            if visible:
                peso = math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2)
                # Evitar duplicados (unique_together)
                AristaRuta.objects.get_or_create(
                    idnodo_origen=na,
                    idnodo_destino=nb,
                    defaults={'peso': round(peso, 2)},
                )
                aristas_creadas += 1

    return {
        'nodos_creados': nodos_creados,
        'aristas_creadas': aristas_creadas,
    }


def _get_espacios_estante(estante: Estante) -> int:
    """Obtiene el número de espacios (columnas) de un estante contando sus ubicaciones."""
    from src.infrastructure.models.layout_model import Nivel, Ubicacion
    try:
        nivel = Nivel.objects.filter(idestante=estante).first()
        if nivel:
            return Ubicacion.objects.filter(idnivel=nivel).count()
    except Exception:
        pass
    return 1
