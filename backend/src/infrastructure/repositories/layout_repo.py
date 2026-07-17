from src.infrastructure.models.layout_model import Zona, Estante, Nivel, Ubicacion, Nodo, Conexion


class ZonaRepository:
    def listar(self, **filtros):
        qs = Zona.objects.all()
        if filtros.get('idpadre'):
            qs = qs.filter(idpadre_id=filtros['idpadre'])
        if filtros.get('tipo'):
            qs = qs.filter(tipo=filtros['tipo'])
        return qs

    def obtener(self, idzona):
        return Zona.objects.get(idzona=idzona)

    def crear(self, datos):
        return Zona.objects.create(**datos)


class RutaRepository:
    def obtener_nodos(self, idzona):
        return Nodo.objects.filter(idzona_id=idzona)
