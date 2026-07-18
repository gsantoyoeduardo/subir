from django.urls import path, include
from rest_framework.routers import DefaultRouter
from src.controllers.business.layout.views import (
    TipoZonaViewSet,
    ZonaViewSet, EstanteViewSet,
    NivelViewSet, UbicacionViewSet,
    NodoViewSet, ConexionViewSet,
    NodoRutaViewSet, AristaRutaViewSet,
    CaminoViewSet,
)

router = DefaultRouter()
router.register(r'tipos-zona', TipoZonaViewSet)
router.register(r'zonas', ZonaViewSet)
router.register(r'estantes', EstanteViewSet)
router.register(r'niveles', NivelViewSet)
router.register(r'ubicaciones', UbicacionViewSet)
router.register(r'nodos', NodoViewSet)
router.register(r'conexiones', ConexionViewSet)
router.register(r'nodos-ruta', NodoRutaViewSet)
router.register(r'aristas-ruta', AristaRutaViewSet)
router.register(r'caminos', CaminoViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
