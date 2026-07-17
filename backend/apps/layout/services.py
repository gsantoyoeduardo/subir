"""
Servicio de generación automática del grafo de rutas para picking.

Coloca nodos en las caras frontal y trasera del estante (a lo largo del ancho),
uno por columna. Solo si la columna está libre (sin pared ni otro estante pegado).
Luego conecta nodos visibles entre sí con aristas.
"""

import math
from typing import List, Tuple

from django.db import transaction
from src.infrastructure.models.layout_model import Estante, NodoRuta, AristaRuta, Zona, Nivel, Ubicacion
from src.infrastructure.models.empresa_model import Sucursal


Point = Tuple[int, int]


def _point_in_polygon(pt: Point, poly: List[Point]) -> bool:
    """Ray-casting: ¿el punto está dentro del polígono?"""
    inside = False
    n = len(poly)
    for i in range(n - 1):
        xi, yi = poly[i]
        xj, yj = poly[i + 1]
        if ((yi > pt[1]) != (yj > pt[1])) and pt[0] < (xj - xi) * (pt[1] - yi) / max(yj - yi, 0.001) + xi:
            inside = not inside
    return inside


def _get_estante_polygon(estante: Estante) -> List[Point]:
    if estante.perimetro and estante.perimetro.get('puntos'):
        pts = estante.perimetro['puntos']
        if len(pts) >= 2:
            poly = [(int(p[0]), int(p[1])) for p in pts]
            if poly[0] != poly[-1]:
                poly.append(poly[0])
            return poly
    return []


def _ccw(a: Point, b: Point, c: Point) -> int:
    return (b[1] - a[1]) * (c[0] - b[0]) - (b[0] - a[0]) * (c[1] - b[1])


def _on_segment(a: Point, b: Point, c: Point) -> bool:
    return min(a[0], b[0]) <= c[0] <= max(a[0], b[0]) and min(a[1], b[1]) <= c[1] <= max(a[1], b[1])


def _segments_intersect(a: Point, b: Point, c: Point, d: Point) -> bool:
    s1 = _ccw(a, b, c)
    s2 = _ccw(a, b, d)
    s3 = _ccw(c, d, a)
    s4 = _ccw(c, d, b)
    if s1 == 0 and _on_segment(a, b, c): return True
    if s2 == 0 and _on_segment(a, b, d): return True
    if s3 == 0 and _on_segment(c, d, a): return True
    if s4 == 0 and _on_segment(c, d, b): return True
    return (s1 > 0) != (s2 > 0) and (s3 > 0) != (s4 > 0)


def _line_intersects_polygon(a: Point, b: Point, poly: List[Point]) -> bool:
    n = len(poly)
    for i in range(n - 1):
        if _segments_intersect(a, b, poly[i], poly[i + 1]):
            return True
    return False


def _line_is_clear(
    a: Point, b: Point,
    source_id, target_id,
    all_estante_polys: List[Tuple[Estante, List[Point]]],
    zonas_polys: List[List[Point]],
) -> bool:
    """Verifica que la línea a→b no pase por ningún estante ni salga de zona."""
    dx = b[0] - a[0]
    dy = b[1] - a[1]
    length = math.sqrt(dx * dx + dy * dy)
    steps = max(2, int(length / 15))
    for i in range(steps + 1):
        t = i / steps
        px = int(a[0] + dx * t)
        py = int(a[1] + dy * t)
        for e, poly in all_estante_polys:
            if e.idestante == source_id or e.idestante == target_id:
                continue
            if _point_in_polygon((px, py), poly):
                return False
        in_zone = False
        for z_poly in zonas_polys:
            if _point_in_polygon((px, py), z_poly):
                in_zone = True
                break
        if not in_zone:
            return False
    return True


def _get_outward_normal(p0: Point, p1: Point, poly: List[Point]) -> Tuple[float, float]:
    """Vector unitario perpendicular a la arista p0→p1, apuntando hacia AFUERA del polígono."""
    dx = p1[0] - p0[0]
    dy = p1[1] - p0[1]
    length = math.sqrt(dx * dx + dy * dy) or 1.0
    nx = -dy / length
    ny = dx / length
    mid_x = (p0[0] + p1[0]) // 2
    mid_y = (p0[1] + p1[1]) // 2
    test_x = int(mid_x + nx * 10)
    test_y = int(mid_y + ny * 10)
    if _point_in_polygon((test_x, test_y), poly):
        nx, ny = -nx, -ny
    return nx, ny


def _get_all_zonas(sucursal) -> List[Zona]:
    """Recorre recursivamente toda la jerarquía de zonas de la sucursal."""
    raices = list(Zona.objects.filter(idsucursal=sucursal))
    all_zonas = list(raices)
    to_visit = list(raices)
    while to_visit:
        parent = to_visit.pop(0)
        hijos = list(Zona.objects.filter(idpadre=parent))
        all_zonas.extend(hijos)
        to_visit.extend(hijos)
    return all_zonas


def _get_espacios_count(estante: Estante) -> int:
    try:
        nivel = Nivel.objects.filter(idestante=estante).first()
        if nivel:
            return Ubicacion.objects.filter(idnivel=nivel).count()
    except Exception:
        pass
    return estante.cantidadniveles or 1


def _columna_is_free(
    x: int, y: int,
    nx: float, ny: float,
    estante_actual: Estante,
    all_estante_polys: List[Tuple[Estante, List[Point]]],
    zonas_polys: List[List[Point]],
    min_dist: int = 100,
) -> bool:
    """Verifica que haya al menos min_dist px libres en la dirección (nx, ny) desde (x,y)."""
    for d in range(10, min_dist + 1, 30):
        px = x + int(nx * d)
        py = y + int(ny * d)
        for e, poly in all_estante_polys:
            if e.idestante == estante_actual.idestante:
                continue
            if _point_in_polygon((px, py), poly):
                return False
        in_zone = False
        for z_poly in zonas_polys:
            if _point_in_polygon((px, py), z_poly):
                in_zone = True
                break
        if not in_zone:
            return False
    return True


def generar_grafo_rutas(idsucursal: str) -> dict:
    sucursal = Sucursal.objects.get(pk=idsucursal)

    with transaction.atomic():
        # Limpiar todo lo anterior
        AristaRuta.objects.filter(idnodo_origen__idsucursal=sucursal).delete()
        NodoRuta.objects.filter(idsucursal=sucursal).delete()

        # Obtener TODAS las zonas a cualquier profundidad
        all_zonas = _get_all_zonas(sucursal)
        zona_ids = [z.idzona for z in all_zonas]

        # Cargar todos los estantes de todas las zonas
        estantes = Estante.objects.filter(idzona__in=zona_ids).select_related('idzona')

        # Construir polígonos de estantes y zonas
        all_estante_polys: List[Tuple[Estante, List[Point]]] = []
        for e in estantes:
            poly = _get_estante_polygon(e)
            if len(poly) >= 4:
                all_estante_polys.append((e, poly))

        zonas_polys: List[List[Point]] = []
        for z in all_zonas:
            if z.perimetro and z.perimetro.get('puntos'):
                pts = z.perimetro['puntos']
                if len(pts) >= 2:
                    poly = [(int(p[0]), int(p[1])) for p in pts]
                    if poly[0] != poly[-1]:
                        poly.append(poly[0])
                    zonas_polys.append(poly)

        # Generar nodos (colectar en lista para bulk_create)
        nodos_list: List[NodoRuta] = []
        for estante, poly in all_estante_polys:
            num_espacios = _get_espacios_count(estante)
            if num_espacios < 1:
                num_espacios = 1

            edges = []
            for i in range(len(poly) - 1):
                p0, p1 = poly[i], poly[i + 1]
                length = math.sqrt((p1[0] - p0[0]) ** 2 + (p1[1] - p0[1]) ** 2)
                edges.append((p0, p1, length))

            edges_sorted = sorted(
                enumerate(edges),
                key=lambda x: (x[1][2], x[1][0][0] + x[1][0][1]),
                reverse=True
            )
            ancho_edges = [(i, edges[i]) for i, _ in edges_sorted[:2]]
            ancho_edges.sort(key=lambda x: (x[1][0][0] + x[1][0][1]))

            for idx, (p0, p1, _) in ancho_edges:
                nx, ny = _get_outward_normal(p0, p1, poly)
                for col in range(num_espacios):
                    t = (col + 0.5) / num_espacios
                    cx = int(p0[0] + (p1[0] - p0[0]) * t)
                    cy = int(p0[1] + (p1[1] - p0[1]) * t)

                    if _columna_is_free(cx, cy, nx, ny, estante, all_estante_polys, zonas_polys):
                        nodos_list.append(NodoRuta(
                            idsucursal=sucursal,
                            idestante=estante,
                            x=int(cx + nx * 8),
                            y=int(cy + ny * 8),
                            tipo='acceso_estante',
                        ))

        # Generar nodos en cada puerta
        for z in all_zonas:
            perim = z.perimetro
            if not perim or not perim.get('puertas') or not perim.get('puntos'):
                continue
            puntos = perim['puntos']
            if len(puntos) < 2:
                continue
            z_poly = [(int(p[0]), int(p[1])) for p in puntos]
            if z_poly[0] != z_poly[-1]:
                z_poly.append(z_poly[0])
            for puerta in perim['puertas']:
                idx = puerta.get('aristaindex', 0)
                offset = puerta.get('offset', 0.5)
                if idx >= len(puntos) - 1:
                    continue
                a = puntos[idx]
                b = puntos[idx + 1]
                a_pt = (int(a[0]), int(a[1]))
                b_pt = (int(b[0]), int(b[1]))
                px = int(a_pt[0] + (b_pt[0] - a_pt[0]) * offset)
                py = int(a_pt[1] + (b_pt[1] - a_pt[1]) * offset)
                nx, ny = _get_outward_normal(a_pt, b_pt, z_poly)
                nodos_list.append(NodoRuta(
                    idsucursal=sucursal,
                    x=int(px + nx * 10),
                    y=int(py + ny * 10),
                    tipo='puerta',
                ))

        NodoRuta.objects.bulk_create(nodos_list)

    return {
        'nodos_creados': len(nodos_list),
        'aristas_creadas': 0,
    }
