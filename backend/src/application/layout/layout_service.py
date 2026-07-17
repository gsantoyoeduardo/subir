from src.infrastructure.repositories.layout_repo import ZonaRepository, RutaRepository


zona_repo = ZonaRepository()
ruta_repo = RutaRepository()


class RutaService:
    def calcular_ruta(self, origen_id, destino_id):
        from apps.layout.dijkstra import shortest_path as sp
        return sp(origen_id, destino_id)
